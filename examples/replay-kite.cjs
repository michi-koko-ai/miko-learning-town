const E = require('../dist/kite-derby.js'),
  assert = require('node:assert/strict');
function verify(r) {
  assert.equal(r.version, 1);
  const g = E.replay(r.design, r.commands);
  assert.ok(g.won, 'Finish the championship');
  assert.deepEqual(r, E.receipt(g, r.commands));
  return g;
}
if (require.main === module) {
  try {
    const g = verify(JSON.parse(require('node:fs').readFileSync(process.argv[2], 'utf8')));
    console.log(
      'Verified ' +
        g.flag +
        ' · ' +
        g.stamps.length +
        ' weather receipts · champion ' +
        g.lab.selected,
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
module.exports = verify;
