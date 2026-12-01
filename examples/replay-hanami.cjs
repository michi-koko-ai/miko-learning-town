/* Run: node examples/replay-hanami.cjs path/to/hanami-picnic-ledger.json */
const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  T = require('../dist/hanami-trip.js');
function verify(record) {
  if (record?.game !== 'Hanami Picnic Cart' || !Array.isArray(record.moves))
    throw Error('Choose an exported Hanami Picnic Cart ledger.');
  const state = T.replay(record.moves);
  assert.equal(state.phase, 'won', 'The recorded moves must complete all four journeys.');
  assert.deepEqual(
    record.trips,
    state.summaries,
    'The saved shop receipts must match a fresh replay.',
  );
  return state.summaries;
}
if (require.main === module) {
  if (!process.argv[2]) {
    console.error('Pass the path to your exported picnic ledger.');
    process.exitCode = 2;
  } else
    for (const trip of verify(JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))))
      console.log(
        trip.day + ' · ' + trip.outcome + ' · releases observed: ' + trip.journal.undone.length,
      );
}
module.exports = verify;
