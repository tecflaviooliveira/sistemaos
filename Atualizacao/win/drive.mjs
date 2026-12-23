import {driveStore,syncDesktop} from './sync.mjs';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { backup, DatabaseSync } from 'node:sqlite';
import { decryptSecret, refreshGoogleToken } from './integrations.mjs';

const filesUrl = 'https://www.googleapis.com/drive/v3/files';
const scope = 'https://www.googleapis.com/auth/drive.file';
export { scope as driveScope };

async function google(url, token, options = {}) {
  const res = await fetch(url, { signal: AbortSignal.timeout(300000), ...options,
    headers: { Authorization: 'Bearer ' + token, ...options.headers } });
  if (!res.ok) throw Object.assign(new Error('Google Drive retornou HTTP ' + res.status), { status: res.status });
  return res.json();
}

export async function googleDriveEmail(token) {
  const result = await google('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', token, {
    signal: AbortSignal.timeout(15000)
  });
  if (!result.user?.emailAddress) throw new Error('O Google Drive não informou o e-mail da conta.');
  return result.user.emailAddress;
}

export function driveSync(db, readState, scheduled = true) {
  db.exec(`CREATE TABLE IF NOT EXISTS drive_files (key TEXT PRIMARY KEY, remote_id TEXT NOT NULL, sent INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS drive_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);`);
  const get = key => db.prepare('SELECT value FROM drive_meta WHERE key=?').get(key)?.value || '';
  const set = (key, value) => db.prepare('INSERT OR REPLACE INTO drive_meta VALUES (?,?)').run(key, value);
  const connection = () => db.prepare("SELECT credential, account_email FROM provider_connections WHERE provider='drive'").get();
  let running = false;
  let syncedVersion = -1;
  const status = () => {
    const row = connection();
    return { connected: !!row, email: row?.account_email || '', running, mobileCode:get('mobileCode'), mobileError:get('mobileError'), lastBackup: get('backup'), error: get('error') };
  };
  function reset() {
    syncedVersion = -1;
    db.exec('DELETE FROM drive_files; DELETE FROM drive_meta');
  }

  async function send(key, metadata, content, token) {
    let entry = db.prepare('SELECT * FROM drive_files WHERE key=?').get(key);
    if (entry?.sent) return entry.remote_id;
    if (!entry) {
      const { ids } = await google(filesUrl + '/generateIds?count=1&space=drive', token);
      db.prepare('INSERT INTO drive_files(key,remote_id) VALUES (?,?)').run(key, ids[0]);
      entry = { remote_id: ids[0] };
    }
    const info = JSON.stringify({ ...metadata, id: entry.remote_id });
    try {
      if (!content) {
        await google(filesUrl, token, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: info });
      } else {
        const boundary = randomUUID();
        const head = Buffer.from('--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + info +
          '\r\n--' + boundary + '\r\nContent-Type: ' + metadata.mimeType + '\r\n\r\n');
        const tail = Buffer.from('\r\n--' + boundary + '--\r\n');
        const stream = async function* () { yield head; yield* content.chunks(); yield tail; };
        await google('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', token, {
          method: 'POST', duplex: 'half', headers: { 'Content-Type': 'multipart/related; boundary=' + boundary,
            'Content-Length': String(head.length + content.size + tail.length) }, body: Readable.from(stream()) });
      }
    } catch (error) {
      if (error.status !== 409) throw error;
      await google(filesUrl + '/' + entry.remote_id + '?fields=id', token);
    }
    db.prepare('UPDATE drive_files SET sent=1 WHERE key=?').run(key);
    return entry.remote_id;
  }

  async function snapshot(folder, token, manual, day) {
    const temp = await mkdtemp(join(tmpdir(), 'mundo-backup-'));
    const file = join(temp, 'bancada.sqlite');
    try {
      await backup(db, file);
      const copy = new DatabaseSync(file);
      try {
        copy.exec('PRAGMA journal_mode=DELETE; DELETE FROM app_sessions; DELETE FROM oauth_attempts; DELETE FROM provider_connections; DELETE FROM drive_meta; DELETE FROM drive_files; VACUUM;');
      } finally { copy.close(); }
      const now = new Date().toISOString();
      await send('backup:' + (manual ? now : day), { name: 'Bancada-' + now.replaceAll(':', '-') + '.sqlite',
        parents: [folder], mimeType: 'application/octet-stream' }, { size: (await stat(file)).size, chunks: () => createReadStream(file) }, token);
      set('backup', now);
      set('day', day);
    } finally { await rm(temp, { recursive: true, force: true }); }
  }

  async function run(manual = false, enableMobile = false) {
    const row = connection();
    if (!row || running) return false;
    running = true;
    try {
      const now = new Date();
      const due = new Date(now);
      if (due.getHours() < 22) due.setDate(due.getDate() - 1);
      const day = [due.getFullYear(), due.getMonth() + 1, due.getDate()].join('-');
      const needsBackup = manual || get('day') !== day;
      if (row) {
        try {
          const { access_token } = await refreshGoogleToken({refreshToken:decryptSecret(row.credential),
            clientId:process.env.GOOGLE_OAUTH_CLIENT_ID,clientSecret:process.env.GOOGLE_OAUTH_CLIENT_SECRET});
          const store=driveStore(access_token);
          const commit=(version,state)=>{
            if (!db.prepare('UPDATE workspace SET version=version+1,data=? WHERE id=1 AND version=?').run(JSON.stringify(state),version).changes)
              throw new Error('Base em uso. Nova tentativa em um minuto.');
          };
          const remember=(key,id)=>db.prepare('INSERT OR REPLACE INTO drive_files VALUES (?,?,1)').run(key,id);
          const cached=get('mobileHead');
          const folder = (cached ? JSON.parse(cached).folder : await discover(access_token,store,readState,commit,set,remember,db.prepare("SELECT remote_id FROM drive_files WHERE key='mobileFolder'").get()?.remote_id))
            || await send('mobileFolder',{name:'Assistência Técnica - sincronização privada',mimeType:'application/vnd.google-apps.folder'},null,access_token);
          await syncDesktop(store,readState,get,set,commit,folder);
          set('mobileCode',JSON.parse(get('mobileHead')).root);
          set('mobileError','');
        } catch (error) {
          set('mobileError',error.message);
          throw error;
        }
      }
      const currentVersion = db.prepare('SELECT version FROM workspace WHERE id=1').get().version;
      if (!needsBackup && row.account_email && syncedVersion === currentVersion) return true;
      const pending = [];
      for (const order of readState().state.orders) {
        const attachments = [...(order.photos || []).map(data => ({ data })), ...(order.pdf ? [order.pdf] : [])];
        for (const { data, name } of attachments) {
          const match = /^data:(image\/(?:jpeg|png|webp)|application\/pdf);base64,/.exec(data);
          if (!match) continue;
          const digest = createHash('sha256').update(data).digest('hex');
          const key = order.id + ':' + digest;
          if (db.prepare('SELECT sent FROM drive_files WHERE key=?').get(key)?.sent) continue;
          pending.push({ key, name: 'OS-' + order.number + '-' + (name || digest.slice(0, 12) + '.' + match[1].split('/')[1]),
            mimeType: match[1], encoded: data.slice(match[0].length) });
        }
      }
      if (!needsBackup && row.account_email && !pending.length) {
        syncedVersion = currentVersion;
        set('error', '');
        return true;
      }
      const { access_token: token } = await refreshGoogleToken({ refreshToken: decryptSecret(row.credential),
        clientId: process.env.GOOGLE_OAUTH_CLIENT_ID, clientSecret: process.env.GOOGLE_OAUTH_CLIENT_SECRET });
      if (!row.account_email) {
        const email = await googleDriveEmail(token);
        db.prepare("UPDATE provider_connections SET account_email=? WHERE provider='drive'").run(email);
      }
      if (!needsBackup && !pending.length) {
        syncedVersion = currentVersion;
        set('error', '');
        return true;
      }
      if(!db.prepare("SELECT 1 FROM drive_files WHERE key='folder'").get()){
        const existing=(await list(token,"mimeType='"+folderType+"' and name='"+backupName+"'")).filter(f=>!f.shared);
        if(existing.length===1) db.prepare("INSERT OR IGNORE INTO drive_files VALUES ('folder',?,1)").run(existing[0].id);
      }
      const folder = await send('folder', { name: 'Assistencia tecnica', mimeType: 'application/vnd.google-apps.folder' }, null, token);
      await driveStore(token).folder(folder);
      if (needsBackup) await snapshot(folder, token, manual, day);
      const previous=pending.length ? await list(token,"'"+folder+"' in parents and name contains 'OS-'") : [];
      for (const file of pending) {
        const bytes = Buffer.from(file.encoded, 'base64');
        const digest=createHash('md5').update(bytes).digest('hex');
        const saved=previous.find(f=>!f.shared&&f.name===file.name&&f.md5Checksum===digest);
        if(saved){
          db.prepare('INSERT OR REPLACE INTO drive_files VALUES (?,?,1)').run(file.key,saved.id);
          continue;
        }
        await send(file.key, { name: file.name, parents: [folder], mimeType: file.mimeType }, { size: bytes.length, chunks: () => [bytes] }, token);
      }
      syncedVersion = currentVersion;
      set('error', '');
      return true;
    } catch (error) {
      set('error', error.message);
      return false;
    } finally { running = false; }
  }
  if (scheduled) setImmediate(()=>void run());
  if (scheduled) setInterval(() => { void run(); }, 60000).unref();
  return { run, status, reset };
}

import {openBase} from './sync.mjs';
import {writeFile} from 'node:fs/promises';
import {emptyData,migrateOrderStages} from './model.mjs';

const folderType='application/vnd.google-apps.folder';
const privateName='Assistência Técnica - sincronização privada';
const backupName='Assistencia tecnica';
async function list(token, query) {
  const result=[];
  let pageToken='';
  do {
    const params=new URLSearchParams({q:"trashed=false and 'me' in owners and ("+query+")",
      fields:'nextPageToken,incompleteSearch,files(id,name,parents,shared,createdTime,md5Checksum)',pageSize:'1000'});
    if(pageToken) params.set('pageToken',pageToken);
    const page=await google(filesUrl+'?'+params,token);
    if(!Array.isArray(page.files) || page.incompleteSearch) throw new Error('Busca incompleta no Drive. Tente novamente.');
    result.push(...(page.files||[]));
    pageToken=page.nextPageToken;
  } while(pageToken);
  return result.sort((a,b)=>b.createdTime.localeCompare(a.createdTime));
}

function checked(state){
  if(!state || state.demo || !Number.isSafeInteger(state.sequence) ||
    Object.keys(emptyData()).some(k=>Array.isArray(emptyData()[k])&&!Array.isArray(state[k])))
    throw new Error('Formato da base do Drive incompatível.');
  return state;
}
function adopt(readState,commit,state){
  checked(state);
  const {version,state:local}=readState();
  if(JSON.stringify(local)===JSON.stringify(state)) return;
  if(local.demo || local.sequence!==1000 || Object.keys(emptyData()).some(k=>
    !['branding','activities'].includes(k)&&Array.isArray(local[k])&&local[k].length))
    throw new Error('Há dados locais diferentes dos dados do Drive. Sincronização pausada para preservar as duas bases.');
  commit(version,state);
}

async function restoreBackup(token,item){
  const tmp=await mkdtemp(join(tmpdir(),'assist-restore-'));
  const path=join(tmp,'backup.sqlite');
  try {
    const response=await fetch(filesUrl+'/'+item.id+'?alt=media',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(300000)});
    if(!response.ok) throw new Error('Não foi possível baixar o backup.');
    const bytes=Buffer.from(await response.arrayBuffer());
    if(createHash('md5').update(bytes).digest('hex')!==item.md5Checksum) throw new Error('Backup incompleto.');
    await writeFile(path,bytes);
    const source=new DatabaseSync(path,{readOnly:true});
    try {
      source.exec('PRAGMA trusted_schema=OFF');
      const state=checked(JSON.parse(source.prepare('SELECT data FROM workspace WHERE id=1').get().data));
      if(state.orders.some(o=>o.stageVersion!==2||!o.createdAt)) migrateOrderStages(state);
      return state;
    } finally {source.close();}
  } finally {await rm(tmp,{recursive:true,force:true});}
}

export async function prepareInstallation(token, readState) {
  const snapshot = readState();
  const plan = { version: snapshot.version, files: [], meta: [] };
  await discover(token, driveStore(token), () => snapshot,
    (_, state) => { plan.state = state; },
    (key, value) => plan.meta.push([key, value]),
    (key, id) => plan.files.push([key, id]));
  return plan;
}

export async function discover(token,store,readState,commit,set,remember,pendingFolder){
  const roots=await list(token,"name='Assistencia-0.json'");
  if(roots.length>1) throw new Error('Mais de uma base encontrada no Drive. Confira as pastas de sincronização antes de continuar.');
  if(roots.length){
    const head=await openBase(store,roots[0].id);
    if(!roots[0].parents?.includes(head.folder)) throw new Error('Base fora da pasta original.');
    adopt(readState,commit,head.state);
    remember('mobileFolder',head.folder);
    set('mobileHead',JSON.stringify(head));
    set('mobileCode',head.root);
    return head.folder;
  }
  const folders=await list(token,"mimeType='"+folderType+"' and (name='"+privateName+"' or name='"+backupName+"')");
  if(folders.some(f=>f.name===privateName && f.id!==pendingFolder)) throw new Error('Pasta de sincronização sem base acessível. Verifique o Drive.');
  const backups=folders.filter(f=>!f.shared&&f.name===backupName);
  const candidates=(await list(token,"name contains 'Bancada-'")).filter(f=>!f.shared&&/^Bancada-.*\.sqlite$/.test(f.name)&&backups.some(b=>f.parents?.includes(b.id)));
  if(candidates.length){
    if(new Set(candidates.map(f=>f.parents[0])).size>1) throw new Error('Há backups em várias pastas. Confira o Drive.');
    const item=candidates[0];
    adopt(readState,commit,await restoreBackup(token,item));
    remember('folder',item.parents[0]);
  } else if(backups.length===1) remember('folder',backups[0].id);
  return '';
}

