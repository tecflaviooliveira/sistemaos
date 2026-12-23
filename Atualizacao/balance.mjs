import assert from 'node:assert/strict'
for(const d of ['win','assets']){
 const {sampleData,mutate}=await import('./'+d+'/model.mjs')
 const state=sampleData()
 const o=state.orders.find(o=>o.stage===4)
 const id=o.id
 const original={id:'paid',orderId:id,total:1000,status:'Pago',method:'Pix',paidAt:'2020-01-05T12:00:00Z'}
 state.charges.push({...original},{id:'balance',orderId:id,total:500,status:'Pendente'})
 const finish=()=>mutate(state,'advance-order',{id,record:{stage:5}})
 finish()
 assert.throws(finish)
 assert.deepEqual(state.charges.find(c=>c.id==='paid'),original)
 const balance=state.charges.find(c=>c.id==='balance')
 assert.equal(balance.status,'Pago')
 assert.ok(balance.paidAt)
 assert.equal(state.charges.filter(c=>c.orderId===id).length,2)
 console.log(d,'OK')
}
