const E = require('../dist/bazaar-engine'),
  fs = require('node:fs'),
  assert = require('node:assert/strict');
function verify(doc) {
  const c = E.readFlag(doc.flag);
  assert.ok(c, 'Unknown flag');
  const run = E.replay(c, doc.commands);
  assert.deepEqual(doc, run, 'Dispatch receipts differ');
  return run;
}
if (require.main === module) {
  const r = verify(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')));
  console.log(
    r.flag,
    '·',
    r.state.seals.length,
    'deliveries ·',
    r.state.won ? 'Maple Switch Whistle earned' : 'in transit',
  );
}
module.exports = verify;
