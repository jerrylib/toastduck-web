const ts = require("typescript")
const fs = require("node:fs")
const vm = require("node:vm")
const assert = require("node:assert/strict")
const source = fs.readFileSync("src/lib/analytics.ts","utf8")
const events = []
const ctx = {exports:{}, require:()=>({GA_MEASUREMENT_ID:"mock"}), window:{gtag:(...args)=>events.push(args)}}
vm.runInNewContext(ts.transpile(source,{module:ts.ModuleKind.CommonJS}),ctx)
ctx.exports.trackPurchase({id:"mock",total:123.45,items:[{unit_price:123.45,quantity:1}]},{currency_code:"usd"})
assert.equal(events.length,1)
const [,name,data] = events[0]
assert.equal(name,"purchase")
const amounts = [data.value,data.items[0].price]
console.log("purchase value, item price",amounts)
assert.deepEqual(amounts,[123.45,123.45])
