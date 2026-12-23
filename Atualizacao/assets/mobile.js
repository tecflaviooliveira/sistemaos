import {driveStore,advance,publish} from './sync.mjs';
import {startup,clearCache} from './startup.mjs';
import {migrateOrderStages,ensureServiceCharges,mutate,localDate,stages,technologies,priorities,itemTypes,paymentMethods} from './model.mjs';
let initial,store,user,head,firstRead=true;
function progress(value,text){
  const bar=document.querySelector('#init-progress');
  if(!bar)return;
  if(value===null)bar.removeAttribute('value');else bar.value=value;
  document.querySelector('#init-label').textContent=text;
}
let lastVisitSchedule;
function syncVisitReminders(state) {
  if (!window.Android?.scheduleVisits) return;
  const clients=new Map(state.clients.map(c=>[c.id,c.name]));
  const machines=new Map(state.equipment.map(m=>[m.id,[m.brand,m.model].filter(Boolean).join(' ')]));
  const payload=JSON.stringify(state.visits.filter(v=>v.status==='Agendada').map(v=>({
    id:v.id,date:v.date,time:v.time,client:clients.get(v.clientId)||'Cliente',
    equipment:machines.get(v.equipmentId)||'',technician:v.technician||''
  })));
  if(payload===lastVisitSchedule) return;
  try {
    window.Android.scheduleVisits(payload);
    lastVisitSchedule=payload;
  } catch {
    console.warn('Não foi possível atualizar os lembretes de visita.');
  }
}

async function connect(){
  head=await startup(initial,store,progress);
  Android.link(head.root);
  syncVisitReminders(head.state);
}
const meta=()=>({stages,technologies,priorities,itemTypes,paymentMethods,today:localDate(),publicOrigin:'',driveAvailable:true});
let queue=Promise.resolve();
window.mobileApi=(route,body)=>{
  const task=queue.then(async()=>{
    if(route==='/api/auth/logout'){ await clearCache(); try { window.Android.scheduleVisits?.("[]"); } catch {} Android.logout(); return new Promise(()=>{}); }
    if(!head) await connect();
    if(route==='/api/auth/status') {
      const branding=head.state.branding?.find(item=>item.id==='primary');
      return {initialized:true,user,logo:branding?.logo??'',companyName:branding?.companyName??''};
    }
    if(route.startsWith('/api/state')||route==='/api/actions') {
      if(!firstRead || route!=='/api/state'||body)head=await advance(store,head);
      firstRead=false;
      let result;
      if(body){
        if(body.version!==head.rev) throw Object.assign(new Error('Dados alterados. Reabra o formulário.'),{status:409});
        const state=JSON.parse(JSON.stringify(head.state));
        result=mutate(state,body.command,body);
        head=await publish(store,head,state);
      }
      syncVisitReminders(head.state);
      const view={...head.state,orders:head.state.orders.map(o=>({...o})),charges:head.state.charges.map(c=>({...c}))};
      migrateOrderStages(view);
      ensureServiceCharges(view);
      return {version:head.rev,state:view,meta:meta(),user,result};
    }
    throw new Error('Esta opção está disponível no computador.');
  });
  queue=task.catch(()=>{});
  return task;
};
try {
  progress(6,'Verificando a conta Google');
  initial=await (await fetch('/session')).json();
  if(!initial.token||!initial.email)throw Object.assign(new Error('Sessão expirada.'),{status:401});
  store=driveStore(initial.token);
  user={username:initial.email,role:'admin'};
  await connect();
  progress(100,'Abrindo a visão geral');
  await import('./app.js');
} catch(e) {
  if(e.status===401){await clearCache();Android.expired();}
  else Android.failure(e.message||'Não foi possível iniciar. Verifique sua conexão.');
}
