import {spawn} from 'node:child_process';
import {timezone} from './model.mjs';

// Compare wall-clock minutes in the same time zone used by the agenda.
const clock = new Intl.DateTimeFormat('sv-SE',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function wallMinute(date,time) {
  return Date.parse(date+'T'+time+':00Z')/60000;
}
function clean(text) {
  return String(text||'').replace(/[\x00-\x1f\x7f]/g,' ').trim();
}
export function dueVisits(state,now) {
  const parts=Object.fromEntries(clock.formatToParts(now).map(p=>[p.type,p.value]));
  const minute=wallMinute(parts.year+'-'+parts.month+'-'+parts.day,parts.hour+':'+parts.minute);
  const due=[];
  for(const v of state.visits||[]) {
    if(v.status!=='Agendada') continue;
    const left=wallMinute(v.date,v.time)-minute;
    if(!Number.isFinite(left)||left<0||left>120) continue;
    const slot=Math.ceil(left/30)*30;
    const key=JSON.stringify([v.id,v.date,v.time,slot]);
    const client=clean(state.clients.find(c=>c.id===v.clientId)?.name)||'Cliente';
    due.push({key,left,text:v.time+' · '+client.slice(0,50)+' · '+clean(v.technician).slice(0,32)});
  }
  return due.sort((a,b)=>a.left-b.left);
}
export function startVisitReminders(db,exe,notify=(title,message,failed)=>{
  const child=spawn(exe,[title,message],{windowsHide:true,stdio:'ignore'});
  child.once('error',failed);
  child.once('exit',code=>{if(code!==0)failed();});
},schedule=true) {
  db.exec('CREATE TABLE IF NOT EXISTS visit_reminders (slot TEXT PRIMARY KEY, sent INTEGER NOT NULL)');
  const load=db.prepare('SELECT version,data FROM workspace WHERE id=1');
  const version=db.prepare('SELECT version FROM workspace WHERE id=1');
  const claim=db.prepare('INSERT OR IGNORE INTO visit_reminders VALUES(?,?)');
  const retry=db.prepare('DELETE FROM visit_reminders WHERE slot=?');
  const prune=db.prepare('DELETE FROM visit_reminders WHERE sent<?');
  let cache,lastPrune=0;
  function tick(now=new Date()) {
    try {
      if(+now-lastPrune>3600000) {prune.run(+now-172800000);lastPrune=+now;}
      if(!cache || version.get()?.version!==cache.version) {
        const row=load.get();
        if(!row)return;
        const {visits,clients}=JSON.parse(row.data);
        cache={version:row.version,visits,clients};
      }
      const batch=dueVisits(cache,now).filter(v=>claim.run(v.key,+now).changes);
      if(!batch.length)return;
      const title=batch.length>1 ? batch.length+' visitas técnicas agendadas' :
        batch[0].left===0 ? 'Visita técnica agora' : 'Visita técnica em '+batch[0].left+' min';
      const message=batch.length===1?batch[0].text:batch.slice(0,3).map(v=>v.text.slice(0,46)).join('\n')+(batch.length>3?'\nConfira as demais na agenda.':'');
      const failed=()=>{for(const v of batch)retry.run(v.key);};
      try { notify(title,message,failed); } catch(error) {failed();throw error;}
    } catch {console.warn('Falha ao verificar lembretes da agenda.');}
  }
  if(schedule){tick();setInterval(tick,20000).unref();}
  return tick;
}
