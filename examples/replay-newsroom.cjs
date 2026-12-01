const fs = require('node:fs'),
  assert = require('node:assert/strict');
const E = require('../dist/news-engine.js');
function verify(data) {
  assert.ok(Array.isArray(data.throws), 'Missing delivery log');
  const replay = E.bundle(
    data.run.order,
    data.throws.map((t) => t.spring),
  );
  assert.deepEqual(
    data,
    replay,
    'Event tape, model context, press ledger or delivery differs from a clean run.',
  );
  return replay;
}
if (require.main === module) {
  try {
    if (process.argv[2] === '--run') {
      const order = E.readTicket(process.argv[3] || '');
      if (!order) throw Error('Supply a valid edition ticket, for example n1-11120.');
      console.log(JSON.stringify(E.bundle(order), null, 2));
    } else {
      if (!process.argv[2])
        throw Error('Usage: node examples/replay-newsroom.cjs moonbeam-edition.json');
      const data = verify(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')));
      console.log(
        'Verified ' +
          data.run.events.length +
          ' harness events, ' +
          data.run.ledger.length +
          ' press receipts and ' +
          data.delivered +
          ' delivered copies.',
      );
    }
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
module.exports = verify;
