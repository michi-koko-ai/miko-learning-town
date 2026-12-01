const assert = require('node:assert/strict');
const T = require('../dist/hanami-trip.js'),
  L = require('../dist/hanami-ledgers.js');
const s = T.begin();
let replies = [];
while (s.phase !== 'won') {
  if (s.phase === 'summary') {
    assert.ok(T.apply(s, 'next'));
    continue;
  }
  const [location, , , command] = T.tasks[s.phase];
  if (s.at !== location) {
    assert.equal(T.apply(s, command), false);
    assert.ok(T.apply(s, 'walk', location));
  }
  assert.ok(T.apply(s, command));
  replies.push([s.day, s.last.status]);
  if (s.phase === 'diagnose') assert.deepEqual(s.world.journal.confirmed, []);
}
assert.deepEqual(
  s.summaries.map((x) => x.outcome),
  ['booked', 'cancelled', 'cancelled', 'cancelled'],
);
for (const x of s.summaries.slice(1)) {
  assert.equal(x.shops.bento.orders.fig.state, 'held');
  assert.equal(L.occupied(x.shops.bento), 1);
  assert.deepEqual(x.journal.undone, x.journal.planned.slice().reverse());
}
assert.equal(s.summaries[0].shops.ferry.orders['picnic-ferry'].qty, 2);
assert.ok(replies.some(([d, r]) => d === 3 && r === 'order_closed'));
assert.deepEqual(T.replay(s.moves), s);
console.log(
  'PASS Four cart journeys, location-gated operations, plan-before-send, preserved Fig order, paired timeouts, cancelled-before-arrival handling and persisted replay.',
);
