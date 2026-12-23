import {advance,openBase} from './sync.mjs';
const endpoint='https://www.googleapis.com/drive/v3/files';
const valid=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{10,200}$/.test(id);
const cacheName='agenda-inicio-v1';
async function cache(mode,value) {
  let db;
  try {
    db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open(cacheName,1);
      req.onupgradeneeded=()=>req.result.createObjectStore('base');
      req.onsuccess=()=>resolve(req.result);
      req.onerror=req.onblocked=()=>reject(new Error('Armazenamento indisponível'));
    });
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('base',mode==='get'?'readonly':'readwrite');
      const store=tx.objectStore('base');
      const req=mode==='get'?store.get('last'):mode==='clear'?store.clear():store.put(value,'last');
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=tx.onerror=()=>reject(tx.error);
    });
  } catch {return null;} finally {db?.close();}
}
export const clearCache=()=>cache('clear');
async function get(token,url){
  const ctrl=new AbortController();
  const timeout=setTimeout(()=>ctrl.abort(),30000);
  try {
    const response=await fetch(url,{signal:ctrl.signal,cache:'no-store',headers:{Authorization:'Bearer '+token}});
    if(!response.ok)throw Object.assign(new Error('Drive indisponível. Confira a conexão e a conta Google.'),{status:response.status});
    return await response.json();
  } catch(e) {
    if(e.name==='AbortError')throw new Error('O Drive demorou a responder. Confira sua conexão e tente novamente.');
    throw e;
  } finally {clearTimeout(timeout);}
}
async function list(token,query){
  const out=[];
  let pageToken='';
  do {
    const params=new URLSearchParams({q:query+" and trashed=false and 'me' in owners",fields:'nextPageToken,incompleteSearch,files(id,name,version,ownedByMe,shared,trashed,parents)',pageSize:'1000'});
    if(pageToken)params.set('pageToken',pageToken);
    const page=await get(token,endpoint+'?'+params);
    if(!Array.isArray(page.files)||page.incompleteSearch)throw new Error('Busca incompleta no Drive. Tente novamente.');
    out.push(...page.files);
    pageToken=page.nextPageToken;
  }while(pageToken);
  return out;
}
export async function startup(initial,store,progress){
  const {token,email}=initial;
  const code=initial.code?.trim();
  progress(14,'Localizando a base no Google Drive');
  const saved=Promise.race([cache('get'),new Promise(resolve=>setTimeout(()=>resolve(null),2500))]);
  const roots=await list(token,"name='Assistencia-0.json'");
  if(!roots.length)throw new Error('Base não encontrada. Confira a conta Google e a sincronização com Android no computador.');
  if(!code&&roots.length>1)throw new Error('Há várias bases no Drive. Informe o código de vínculo exibido no computador.');
  const root=code?roots.find(f=>f.id===code):roots[0];
  if(!root||!valid(root.id))throw new Error('Confira o código de vínculo e a conta Google.');
  const folder=root.parents?.[0];
  if(root.shared||!root.ownedByMe||!valid(folder))throw new Error('Confira a pasta privada da assistência no Drive.');
  progress(28,'Verificando a última sincronização');
  const [items,previous]=await Promise.all([
    list(token,"'"+folder+"' in parents and name contains 'Assistencia-'").catch(e=>{if(e.status===401)throw e;return null;}),
    saved,store.folder(folder)
  ]);
  const check=head=>{
    if(head.folder!==folder)throw new Error('A base está fora da pasta original no Drive.');
    return head;
  };
  if(!items){
    progress(null,'Atualizando pelo histórico do Drive');
    return check(await openBase(store,root.id));
  }
  const files=new Map(),byRev=new Map();
  for(const f of items){
    const match=/^Assistencia-(\d+)\.json$/.exec(f.name);
    if(!match||!valid(f.id)||!f.ownedByMe||f.shared||f.trashed||!f.parents?.includes(folder)||!f.version)continue;
    files.set(f.id,f);
    const rev=Number(match[1]);
    byRev.set(rev,byRev.has(rev)?null:f.id);
  }
  const reusable=previous?.email===email&&previous?.head?.root===root.id&&previous.head.folder===folder&&
    Array.isArray(previous.head.state?.orders)&&valid(previous.head.next)&&Array.isArray(previous.chain)&&previous.chain.length===previous.head.rev+1&&
    previous.chain[0]?.[0]===root.id&&previous.chain.every(pair=>Array.isArray(pair)&&pair[1]&&files.get(pair[0])?.version===pair[1]);
  let base;
  if(reusable)base=previous.head;
  else {
    progress(36,'Carregando os dados da loja');
    base=check(await store.read(root.id));
    if(base.root!==root.id||base.rev!==0||!valid(base.next)||!Array.isArray(base.state?.orders))throw new Error('Código de base inválido.');
  }
  const chain=reusable?previous.chain:[[root.id,root.version]];
  const pending=new Map();
  let rev=base.rev;
  const count=Math.max(1,files.size-1-rev);
  progress(45,'Sincronizando ordens e visitas');
  // Prefetch only private revisions in this folder. advance still checks every link in order.
  const prefetch=id=>{
    if(id&&files.has(id)&&!pending.has(id))pending.set(id,get(token,endpoint+'/'+id+'?alt=media').catch(error=>({error})));
  };
  const reader={async read(id,optional){
    let entry;
    if(files.has(id)){
      prefetch(id);
      if(byRev.get(rev+1)===id)for(let n=2;n<=5;n++)prefetch(byRev.get(rev+n));
      entry=await pending.get(id);
      pending.delete(id);
      if(entry?.error)throw entry.error;
    }else entry=await store.read(id,optional);
    if(entry){
      chain.push([id,files.get(id)?.version]);
      rev++;
      progress(45+Math.min(47,Math.round(47*(rev-base.rev)/count)),'Sincronizando alterações · '+(rev-base.rev));
    }
    return entry;
  }};
  const head=await advance(reader,base);
  if(!reusable||head.rev!==base.rev)void cache('put',{email,head,chain});
  progress(97,'Abrindo a visão geral');
  return head;
}
