const files = 'https://www.googleapis.com/drive/v3/files';
const valid = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{10,200}$/.test(id);
export function driveStore(token) {
  async function request(url, options = {}) {
    const controller=new AbortController();
    const timer=options.method ? null : setTimeout(()=>controller.abort(),30000);
    try {
    const res = await fetch(url, { ...options, signal:controller.signal, headers: { ...options.headers, Authorization: 'Bearer ' + token } });
    if (!res.ok) throw Object.assign(new Error(({401:'Entre novamente na conta Google.',403:'Acesso ao Drive negado.',404:'Base indisponível. Confira a conta Google e o código.',409:'Outro aparelho salvou primeiro. Atualize a tela.'})[res.status] || 'Google Drive HTTP ' + res.status), {status:res.status});
    return await res.json();
    } catch(error) {
      if(error.name==='AbortError')throw new Error('O Drive demorou a responder. Confira sua conexão e tente novamente.');
      throw error;
    } finally {clearTimeout(timer);}
  }
  return {
    async allocate() { return (await request(files + '/generateIds?count=1&space=drive')).ids[0]; },
    async read(id, optional = false) {
      if (!valid(id)) throw new Error('Código de vínculo inválido.');
      let info;
      try { info = await request(files + '/' + id + '?fields=ownedByMe,trashed,shared'); }
      catch (e) { if (optional && e.status === 404) return null; throw e; }
      if (!info.ownedByMe || info.trashed || info.shared) throw new Error('Use a conta proprietária e mantenha a base privada.');
      return request(files + '/' + id + '?alt=media');
    },
    async put(id, data, parent) {
      if (!valid(id) || !valid(data.next)) throw new Error('Identificador inválido.');
      const boundary = crypto.randomUUID();
      const metadata = {id, name:'Assistencia-' + data.rev + '.json',mimeType:'application/json',parents:[parent]};
      const part = x => '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(x) + '\r\n';
      await request('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method:'POST',headers:{'Content-Type':'multipart/related; boundary=' + boundary},
        body:part(metadata)+part(data)+'--'+boundary+'--\r\n'
      });
    },
    async folder(id) {
      if (!valid(id)) throw new Error('Pasta inválida.');
      const f = await request(files+'/'+id+'?fields=ownedByMe,shared,trashed');
      if (!f.ownedByMe || f.shared || f.trashed) throw new Error('A pasta da sincronização precisa ser privada e pertencer à mesma conta Google.');
    }
  };
}

// Each revision reserves a unique Drive ID for its successor. A second
// writer receives 409 rather than replacing an already committed change.
export function delta(before, after) {
  const changes = {};
  for (const key of Object.keys(before)) {
    const a = before[key], b = after[key];
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    if (Array.isArray(a) && key !== 'activities' && [...a,...b].every(x=>x.id)) {
      const old = new Map(a.map(x=>[x.id,JSON.stringify(x)]));
      changes[key] = {ids:b.map(x=>x.id),rows:b.filter(x=>old.get(x.id)!==JSON.stringify(x))};
    } else changes[key] = {value:b};
  }
  return changes;
}
export function apply(state, changes) {
  const out = {...state};
  for(const [key,c] of Object.entries(changes)) {
    if (!Object.hasOwn(state,key)) throw new Error('Alteração inválida.');
    if ('value' in c) out[key]=c.value;
    else {
      const rows = new Map([...state[key],...c.rows].map(x=>[x.id,x]));
      out[key]=c.ids.map(id=>{if(!rows.has(id)) throw new Error('Registro ausente.'); return rows.get(id);});
    }
  }
  return out;
}
export async function advance(store, head) {
  let current = head;
  for (;;) {
    const entry = await store.read(current.next,true);
    if (!entry) return current;
    if (entry.root !== head.root || entry.rev !== current.rev+1 || !valid(entry.next)) throw new Error('Sequência de alterações inválida.');
    current = {...current, next:entry.next,rev:entry.rev,state:apply(current.state,entry.changes)};
  }
}
export async function publish(store, head, state) {
  await store.folder(head.folder);
  const entry = {root:head.root, rev:head.rev+1, next:await store.allocate(),changes:delta(head.state,state)};
  await store.put(head.next,entry,head.folder);
  return {...head,rev:entry.rev,next:entry.next,state};
}
export async function openBase(store,root) {
  const first = await store.read(root);
  if(first.root!==root || first.rev!==0 || !valid(first.next) || !first.state?.orders) throw new Error('Código de base inválido.');
  await store.folder(first.folder);
  return advance(store,first);
}
export function reconcile(base,local,remote) {
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const conflict=()=>{throw new Error('O mesmo registro mudou nos dois aparelhos. As duas versões foram preservadas. Sincronização pausada para revisão.');};
  function pick(b,l,r) {
    if(same(b,l)) return r;
    if(same(b,r)||same(l,r)) return l;
    conflict();
  }
  const merged={};
  for(const k of Object.keys(base)) {
    const [b,l,r]=[base[k],local[k],remote[k]];
    if(!Array.isArray(b)||k==='activities'||![...b,...l,...r].every(x=>x.id)) merged[k]=pick(b,l,r);
    else {
      const maps=[b,l,r].map(a=>new Map(a.map(x=>[x.id,x])));
      const ids=new Set([...maps[2].keys(),...maps[1].keys()]);
      merged[k]=[...ids].map(id=>pick(...maps.map(m=>m.get(id)))).filter(Boolean);
    }
  }
  if (local.sequence!==base.sequence && remote.sequence!==base.sequence && !same(local.orders,remote.orders)) conflict();
  if(merged.equipment.some(e=>!merged.clients.some(c=>c.id===e.clientId)) || merged.orders.some(o=>!merged.equipment.some(e=>e.id===o.equipmentId))) conflict();
  const services=new Set();
  for(const c of merged.charges || []) {
    const key=c.visitId?'visit:'+c.visitId:c.orderId?'order:'+c.orderId+(c.id.startsWith('charge-extra-'+c.orderId+'-')?':'+c.id:''):null;
    if(key && services.has(key)) conflict();
    if(key) services.add(key);
  }
  return merged;
}

export async function syncDesktop(store,readState,get,set,commit,folder) {
  const saved=get('mobileHead');
  if(!saved) {
    await store.folder(folder);
    const initial={folder,root:await store.allocate(),next:await store.allocate(),rev:0,state:readState().state};
    await store.put(initial.root,initial,folder);
    set('mobileHead',JSON.stringify(initial));
    set('mobileCode',initial.root);
    return;
  }
  const base=JSON.parse(saved);
  await store.folder(base.folder);
  const remote=await advance(store,base);
  const local=readState();
  const merged=remote.rev===base.rev ? local.state : reconcile(base.state,local.state,remote.state);
  if(JSON.stringify(merged)!==JSON.stringify(local.state)) commit(local.version,merged);
  // Persist the downloaded revision first so a failed upload can be retried.
  if(remote.rev!==base.rev) set('mobileHead',JSON.stringify(remote));
  if(JSON.stringify(merged)!==JSON.stringify(remote.state))
    set('mobileHead',JSON.stringify(await publish(store,remote,merged)));
}
