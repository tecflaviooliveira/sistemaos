import {spawn} from 'node:child_process'
import {chromium} from 'file:///C:/Users/DEFAUL~2/AppData/Local/Temp/osaudit23/node_modules/playwright-core/index.mjs'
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
if(process.env.MOBILE){
 await p.setViewportSize({width:360,height:844})
 await p.route('**/app.js?*',r=>r.fulfill({path:'assets/app.js',contentType:'text/javascript'}))
 await p.route('**/style.css?*',r=>r.fulfill({path:'assets/style.css',contentType:'text/css'}))
 await p.addInitScript(()=>{window.mobileApi=async(route,body)=>{const res=await fetch(route,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});return res.json()}})
}
const charges=(await read()).state.charges
const visit=charges.find(c=>c.visitId===visits[0].id)
await act('payment',{method:'Pix'},visit.id)
for(const c of [charges.find(c=>c.orderId && c.status==='Pago'),visit]){
 if(process.env.MOBILE){
  await p.goto(url+'/#finance');await p.reload()
  await p.locator('[data-action="show-receipt"][data-id="'+c.id+'"]').click()
 }else await p.goto(url+'/imprimir/cobranca/'+c.id)
 await p.locator('[data-action="send-payment"]').click()
 assert.equal(await p.locator('[data-action="print"]').count(),0)
 await p.locator('[data-action="save-share-pdf"]').waitFor()
 const dl=p.waitForEvent('download')
 await p.locator('[data-action="save-share-pdf"]').click()
 const file=await dl
 const bytes=await (await import('node:fs/promises')).readFile(await file.path())
 assert.equal(bytes.toString('ascii',0,5),'%PDF-')
 assert.equal(file.suggestedFilename(),'Recibo-'+c.number+'.pdf')
 let sent
 if(process.env.MOBILE){
  await p.evaluate(()=>{window.Android={sharePdf:(data,name)=>{window.sent={data,name};return true}}})
  await p.locator('[data-action="open-share-options"]').click()
 }else await p.route('**/api/desktop/whatsapp-web',r=>{
  const body=r.request().postDataJSON()
  sent={name:body.pdfName,data:body.pdfBase64}
  return r.fulfill({json:{dragReady:true}})
 })
 await p.locator('[data-action="share-whatsapp"]').click()
 await p.waitForSelector('[data-action="share-whatsapp"]:enabled')
 if(process.env.MOBILE)sent=await p.evaluate(()=>window.sent)
 assert.equal(sent.name,file.suggestedFilename())
 assert.equal(sent.data,bytes.toString('base64'))
 console.log('Compartilhamento simulado OK')

}
}finally{await b?.close();proc.kill()}

