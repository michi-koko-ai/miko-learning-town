const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  E = require('../dist/dome-duel'),
  B = require('../dist/dome-belief');
function audit(receipt) {
  assert.equal(receipt.format, 'starbell/1');
  const g = E.replay(receipt.chart, receipt.commands);
  assert.deepEqual(E.receipt(g, receipt.commands), receipt);
  assert.equal(g.won, true);
  assert.deepEqual(g.clearPlan.branches, { high: 'Moon', low: 'Star' });
  assert.equal(g.fogPlan.action, 'Moon');
  assert.deepEqual(g.clearPlan.net, [27, 5]);
  assert.deepEqual(g.fogPlan.net, [14, 5]);
  const samples = g.events.filter((v) => v.action === 'receipt filed');
  assert.deepEqual(samples.map((s) => s.bin).sort(), ['error', 'fresh', 'repeat']);
  assert.equal(g.belief.samples.length, 2);
  assert.equal(g.outcomes.length, 2);
  return {
    chart: g.flag,
    clearExpected: B.show(g.clearPlan.net),
    fogExpected: B.show(g.fogPlan.net),
    firstSound: g.first.sound,
    trainingRing: B.show(g.belief.moon),
    melody: E.melody(g),
  };
}
if (require.main === module) {
  if (!process.argv[2]) throw Error('Pass the exported replay JSON filename');
  console.log(audit(JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))));
}
module.exports = audit;
