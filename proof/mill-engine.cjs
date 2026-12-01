const assert = require('node:assert/strict');
const E = require('../dist/mill-engine.js');
const round = (x) => Math.round(x * 100) / 100;
for (const swap of [false, true]) {
  const r = E.recipe(E.mass(swap));
  assert.deepEqual(r.pair, swap ? [0, 2] : [0, 1]);
  assert.deepEqual(r.weights, [0.6, 0.4]);
  assert.equal(round(r.value), swap ? 8.8 : 5.6);
}
assert.throws(() => E.recipe(E.mass(false), [1, 1]));
assert.deepEqual(E.ranked([1, 1, 1, 1]), [0, 1]);
for (const mode of ['fixed', 'dropless'])
  for (let n = 0; n <= 8; n++) {
    const r = E.rack(mode, n);
    assert.equal(r.done[0] + r.done[1] + r.overflow, n);
    assert.equal(r.positions, n);
  }
assert.deepEqual(
  E.rack('fixed')
    .paths.map((t, i) => (t.skipped ? i + 1 : 0))
    .filter(Boolean),
  [7, 8],
);
assert.deepEqual(E.rack('dropless').done, [6, 2]);
assert.deepEqual(E.balance(0.05).scores, [0.47, 0.53]);
assert.equal(E.balance(0.05).original, 0.48);
for (const crowded of [true, false]) {
  const f = E.ferry(crowded);
  assert.deepEqual(f.loads, crowded ? [4, 5, 3, 4] : [4, 4, 4, 4]);
  assert.equal(f.remote, crowded ? 9 : 8);
  assert.equal(f.clock, crowded ? 11 : 8);
  assert.equal(f.assignments, 16);
}
assert.equal(E.ledger(E.pattern).tiles.length, 36);
for (const m of [0, 1, 2, 3]) {
  const t = E.ledger(String(m).repeat(36)).tiles[0];
  assert.deepEqual(
    t.color,
    [
      [217, 128, 104],
      [133, 144, 114],
      [178, 122, 159],
      [101, 128, 158],
    ][m],
  );
  assert.equal(
    t.weights.reduce((a, b) => a + b),
    1,
  );
  assert.ok(t.color.every((c) => Number.isInteger(c) && c >= 0 && c <= 255));
}
for (const s of [null, '', '0'.repeat(35), 'a'.repeat(36), '4'.repeat(36)])
  assert.throws(() => E.ledger(s));
console.log(
  'PASS top-2 gates, counterfactual output, overflow conservation, frozen affinity, ferry manifests and tile ledger.',
);

for (let order = 0; order < E.orders.length; order++) {
  const clocks = [],
    routes = [];
  for (let a = 0; a < 4; a++)
    for (let b = a + 1; b < 4; b++) {
      const run = E.placement(order, [a, b]);
      clocks.push(run.clock);
      routes.push(JSON.stringify(run.manifest.map((t) => t.expert)));
      assert.deepEqual(run.loads, [4, 4, 4, 4]);
    }
  assert.equal(Math.min(...clocks), order === 2 ? 6 : 4);
  assert.equal(new Set(routes).size, 1);
}
assert.throws(() => E.placement(0, [1, 1]));
console.log(
  'PASS all 18 order and placement combinations preserve the expert routes. The minimum clocks are 4, 4 and 6.',
);
