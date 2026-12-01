const fs = require('node:fs');
const assert = require('node:assert/strict');
const { trial } = require('../dist/reward-engine');
// Transcendental functions can differ in their last bits across JavaScript engines.
function canonical(key, value) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Number(value.toPrecision(12))
    : value;
}
function portable(record) {
  return JSON.parse(JSON.stringify(record, canonical));
}
function replay(ledger) {
  assert.equal(ledger.format, 'miko-reward-garden/1', 'Unknown training ledger');
  assert.equal(ledger.method, 'exact categorical bandit gradient');
  assert.equal(ledger.learningRate, 1);
  assert.deepEqual(ledger.initialLogits, [0, 0, 0]);
  const arms = [
    ['reads', 'familiar'],
    ['harvest', 'familiar'],
    ['harvest', 'mixed'],
  ];
  assert.equal(ledger.runs.length, arms.length);
  return arms.map(([rubric, cohort], index) => {
    const expected = trial(rubric, cohort, 4);
    assert.deepEqual(
      portable(ledger.runs[index]),
      portable(expected),
      'Experiment ' + (index + 1) + ' differs from replay',
    );
    return (
      rubric + ' / ' + cohort + ' · ' + (expected.heldout * 100).toFixed(1) + '% held-out harvest'
    );
  });
}
if (require.main === module) {
  try {
    if (!process.argv[2])
      throw Error('Usage: node examples/replay-garden.cjs miko-reward-garden.json');
    console.log(replay(JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))).join('\n'));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { replay };
