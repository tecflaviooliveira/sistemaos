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
await p.goto(url+'/')
await p.locator('[data-action="new-order"]').first().waitFor()
assert.equal(await p.locator('#order-display,.dashboard-grid').count(),0)
assert.equal(await p.getByText('Ordens de serviço recentes').count(),0)
const eyes=p.locator('.cash-card>.cash-eye')
assert.equal(await eyes.count(),3)
for(const eye of await eyes.all()){
 const box=await eye.boundingBox()
 assert.equal(box.width,44)
 assert.equal((await eye.locator('svg').boundingBox()).width,30)
 assert.ok(box.x+box.width<=p.viewportSize().width)
}

assert.equal(await p.locator('.cash-value:visible').count(),0)
await eyes.first().click()
assert.equal(await p.locator('.cash-value:visible').count(),1)
await eyes.first().click()
assert.equal(await p.locator('.cash-value:visible').count(),0)
await p.locator('.cash-card .metric').first().click()
await p.locator('.cash-card').nth(3).waitFor()
assert.equal(await p.locator('.cash-value:visible').count(),0)
await p.locator('.cash-eye').first().click()
assert.equal(await p.locator('.cash-value:visible').count(),1)
await p.goto(url+'/#stock');await p.reload()
await p.locator('[data-action="edit-stock"]').first().click()
const price=p.locator('dialog [name=price]')
await price.waitFor()
assert(await price.evaluate(e=>e.inert))
await p.locator('dialog .cash-input .cash-eye').first().click()
assert(!(await price.evaluate(e=>e.inert)))
await p.locator('dialog .cash-input .cash-eye').first().click()
assert(await price.evaluate(e=>e.inert))
console.log('Olhos OK')

await p.goto(url+'/#orders');await p.reload()
const id=(await read()).state.orders.find(o=>o.stage===0).id
await act('stage',{stage:1},id)
await p.reload()
const row=p.locator('tr[data-id="'+id+'"]')
assert.match(await row.innerText(),/Equipamento em análise técnica/i)
const btn=row.locator('[data-action="advance-order"]')
for(const [label,stage] of [['Aprovar',7],['Fechar',9],['Concluído',5]]){
 assert.equal((await btn.innerText()).trim(),label)
 await btn.click()
 await row.locator('.stage-'+stage).waitFor()
 assert.equal((await read()).state.orders.find(o=>o.id===id).stage,stage)
 console.log(label,stage)
}
assert.equal(await btn.count(),0)
await p.goto(url+'/#agenda');await p.reload()
const r=process.env.MOBILE?p.locator('tr').filter({has:p.locator('[data-action=record-menu][data-id="'+visits[2].id+'"]')}):p.locator('tr[data-id="'+visits[2].id+'"]')
await r.locator('[data-action="record-menu"]').click()
await r.locator('[data-action="delete-visit-prompt"]').click()
await p.locator('[data-action="delete-visit"]').click()
await r.waitFor({state:'detached'})
console.log('visita OK')
}finally{await b?.close();proc.kill()}





