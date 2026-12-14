const assert = require('node:assert/strict')
const code = require('./workflow.json').nodes.find(n => n.name === 'validate').parameters.jsCode
const validate = new Function('$', code)
const sample = { vendor_name: 'Demo Shop', invoice_number: 'INV-42', invoice_date: '2025-01-10', subtotal: 45000, tax_amount: 5000, total_amount: 50000 }
function check(changes, rows = []) {
  const inputs = {
    'Information Extractor': {first: () => ({json: {output: {...sample, ...changes}}})},
    'Read Existing Invoices': {all: () => rows.map(json => ({json}))}
  }
  return validate(name => inputs[name])[0].json
}
assert.equal(check({}).is_valid, true)
assert.match(check({total_amount:50001, subtotal:45001}).validation_notes, /approval limit/)
assert.match(check({}, [{...sample, vendor_name:'demo shop'}]).validation_notes, /duplicate/)
assert.match(check({subtotal:40000}).validation_notes, /does not equal/)
assert.match(check({invoice_date:'2999-01-01'}).validation_notes, /future/)
assert.match(check({vendor_gstin:'bad'}).validation_notes, /GSTIN/)
assert.match(check({invoice_number:''}).validation_notes, /Missing invoice/)
assert.match(check({total_amount:0}).validation_notes, /Invalid total/)
console.log('Passed 8 invoice validation cases.')
