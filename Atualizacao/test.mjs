import assert from 'node:assert/strict'
for (const path of ['./win/model.mjs','./assets/model.mjs']){
 const {sampleData,mutate,migrateOrderStages}=await import(path)
 const state=sampleData()
 migrateOrderStages(state)
 assert(!state.orders.some(o=>o.stage===3))
 const o=state.orders.find(o=>o.stage===0),part=state.stock.find(s=>s.amount>1)
 const amount=part.amount
 o.budget=[{stockId:part.id,price:1000,quantity:1}]
 o.labor=2000
 const step=stage=>mutate(state,'advance-order',{id:o.id,record:{stage}})
 step(7)
 assert.equal(part.amount,amount)
 step(9)
 assert.throws(()=>step(9))
 step(5)
 assert.equal(o.stage,5)
 assert.equal(part.amount,amount-1)
 assert.deepEqual(state.charges.filter(c=>c.orderId===o.id).map(c=>c.total),[3000])
 assert.throws(()=>mutate(state,'manual-stage',{id:o.id,record:{stage:3}}))
 console.log(path,'OK')
}
