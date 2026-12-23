import {spawn} from 'node:child_process'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const port=17792,url='http://127.0.0.1:'+port
let proc=spawn(process.execPath,['win/server.mjs'],{stdio:'inherit',windowsHide:true,env:{...process.env,PORT:port,BANCADA_DB:'data/'+Date.now()+'.sqlite'}})
let b,p
try{
b=await chromium.launch({channel:'chrome'})
p=await b.newPage({viewport:{width:1280,height:800}})
p.setDefaultTimeout(3500)
p.on('pageerror',e=>console.log('ERROR',e.message))
let api=async(route,data)=>{
 let res=await p.request.post(url+'/api/'+route,{data,headers:{Origin:url}})
 let v=await res.json();assert.ok(res.ok(),JSON.stringify(v).slice(0,90));return v
}
await api('auth/setup',{username:'TesteSistema',password:'TesteLocal123!'})
let read=async()=>await (await p.request.get(url+'/api/state')).json()
let act=async(command,record,id)=>(await api('actions',{version:(await read()).version,command,id,record})).result
let equipmentId=(await read()).state.equipment[0].id

let clientId=(await read()).state.equipment[0].clientId
let visits=[]
for(let i=0;i<3;i++){
 const record={clientId,equipmentId:i===0?equipmentId:'',technician:'Teste',date:'2026-12-22',time:'1'+i+':00',address:'Teste',status:'Agendada',labor:5000}
 const id=await act(i===2?'visit':'finish-visit',record)
 visits.push((await read()).state.visits.find(v=>v.id===id))
}
await p.goto(url+'/#agenda')
for(const [i,v] of visits.entries()){

 const row=p.locator('tr.visit-row[data-id="'+v.id+'"]')
 assert.equal(await row.locator('button').count(),0)
 assert.equal(await row.locator('a').innerText(),'Ver rota')
 await row.locator('a').evaluate(a=>a.addEventListener('click',e=>e.preventDefault(),{once:true}))
 await row.locator('a').click()
 assert.equal(await p.locator('#dialog[open]').count(),0)
 for(const n of [0,1,2,3,4,5,6]){
  if(n===6)await row.press('Enter')
  else if(n===5)await row.locator('td').nth(n).click({position:{x:2,y:3}})
  else await row.locator('td').nth(n).click()
  await p.locator('#dialog[open]').waitFor()
  if(i===2)assert.equal(await p.locator('#dialog form[data-form=visit]').count(),1)
  else{
   assert.equal(await p.locator('#dialog-title').innerText(),'OS-'+v.number+' · Visita técnica')
   for(let a of ['visit-save','visit-send','visit-preview'])assert.ok(await p.locator('#dialog [data-action='+a+']').isEnabled())
  }
  await p.keyboard.press('Escape')
 }
 console.log('OK',v.number||'agendada')
}
}catch(e){console.log(e.message.slice(0,450),await p?.locator('#dialog').innerText({timeout:500}).catch(()=>''));process.exitCode=1}finally{await b?.close();proc.kill()}

