import {mutate} from './win/model.mjs'
import assert from 'node:assert/strict'
const s={visits:[{id:'a'},{id:'b',status:'Realizada',finalizedAt:'2026-01-01'},{id:'c'}],charges:[{visitId:'b',status:'Pago'},{orderId:'b'}],orders:[]}
mutate(s,'delete-visit',{id:'a'})
assert.equal(s.charges.length,2)
mutate(s,'delete-visit',{id:'b'})
assert.deepEqual(s.visits,[{id:'c'}])
assert.deepEqual(s.charges,[{orderId:'b'}])
assert.throws(()=>mutate(s,'delete-visit',{id:'x'}))
console.log('OK')
