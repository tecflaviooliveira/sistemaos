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
const data=(await read()).state
const charge=data.charges.find(c=>c.orderId && c.status==='Pendente')
assert(charge)
await p.route('**/api/state*',async r=>{
 const response=await r.fetch(), json=await response.json()
 json.state.orders.find(o=>o.id===charge.orderId).finalizedAt='2020-01-05T12:00:00Z'
 await r.fulfill({response,json})
})
async function metrics(){
 await p.goto(url+'/');await p.reload()
 await p.locator('.cash-eye').first().waitFor()
 const values=await p.locator('.cash-value').allTextContents()
 return values.map(v=>Number(v.replace(/\D/g,'')))
}
const before=await metrics()
assert.equal(before[2],data.charges.filter(c=>c.status==='Pendente').reduce((sum,c)=>sum+c.total,0))
await p.goto(url+'/#orders');await p.reload()
const row=p.locator('tr[data-id="'+charge.orderId+'"]')
await row.locator('[data-action="advance-order"]').click()
await row.locator('.stage-5').waitFor()
const after=await metrics()
assert.deepEqual(after,[before[0],before[1]+charge.total,before[2]-charge.total])
console.log(before,after,charge.total)
}finally{await b?.close();proc.kill()}
