const E = require('../dist/bento-rush.js');
const assert = require('node:assert/strict');
function verify(receipt) {
  assert.equal(receipt.version, 1);
  const g = E.replay(receipt.flag, receipt.commands);
  assert.ok(g.won, 'The chef is still on duty');
  assert.deepEqual(receipt, E.receipt(g, receipt.commands));
  return g;
}
if (require.main === module) {
  if (!process.argv[2]) {
    console.error('Usage: node examples/replay-bento.cjs receipt.json');
    process.exitCode = 2;
  } else {
    const g = verify(JSON.parse(require('node:fs').readFileSync(process.argv[2], 'utf8')));
    console.log(
      'Verified ' +
        g.flag +
        ' · ' +
        g.receipts.length +
        ' attempt receipts · ' +
        g.time +
        ' kitchen ticks',
    );
  }
}
module.exports = verify;
