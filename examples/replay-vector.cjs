const E = require('../dist/terrace-atlas.js'),
  assert = require('node:assert/strict');
function verify(r) {
  assert.equal(r.version, 1);
  const g = E.replay(r.design, r.commands);
  assert.ok(g.won);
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
        g.wards.length +
        ' moon seals · ' +
        g.footprints.length +
        ' footsteps',
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
module.exports = verify;
