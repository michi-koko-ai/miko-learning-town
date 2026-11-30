const E = require('../dist/tram-engine.js'),
  assert = require('node:assert/strict');
assert.equal(
  new Set([...E.practice, ...E.calibration, ...E.held].map((row) => row.request)).size,
  12,
);
assert.equal(new Set([...E.practice, ...E.calibration, ...E.held].map((row) => row.id)).size, 12);
assert.equal(E.route({ route: 70 }, 70), 'express');
assert.equal(E.route({ route: 69 }, 70), 'local');
for (let threshold = 0; threshold <= 100; threshold++) {
  const r = E.run(threshold),
    strong = E.held.filter((row) => row.route >= threshold).length;
  assert.equal(r.routed.express, strong);
  assert.equal(r.routed.cost, 4 + 50 * strong + 10 * (4 - strong));
  assert.equal(r.cascaded.cost, 98);
  assert.equal(r.routed.weak + r.routed.express, 4);
  assert.equal(r.routed.risk, r.routed.weak ? r.routed.weakErrors / r.routed.weak : null);
}
const r = E.run(70);
assert.deepEqual(
  [r.routed.correct, r.routed.express, r.routed.weakErrors, r.routed.cost],
  [3, 2, 1, 124],
);
assert.deepEqual(
  [r.cascaded.correct, r.cascaded.express, r.cascaded.weakErrors, r.cascaded.cost],
  [3, 1, 1, 98],
);
assert.deepEqual(
  r.curve.map((x) => x.risk),
  [null, 1, 1 / 2, 1 / 3, 1 / 2],
);
assert.deepEqual(r.curve.at(-1).ids, ['H4', 'H3', 'H2', 'H1']);
assert.equal(E.summarize([]).coverage, null);
assert.equal(E.practice[2].accepted.includes(E.practice[2].express), false);
const winners = [];
for (let mask = 0; mask < 16; mask++) {
  const tally = E.summarize(E.practice.map((row, i) => E.relay(row, Boolean(mask & (1 << i)))));
  if (tally.correct === 4 && tally.cost <= 148) winners.push(mask);
}
assert.deepEqual(winners, [10]);
console.log(
  'PASS all 101 routing thresholds, four distinct calibration and held-out prompts, itemized costs, empty coverage, confident misses, the four risk points and all 16 practice cascade policies.',
);
