const assert = require('node:assert/strict'),
  L = require('../dist/kite-lab.js');
const expected = { K0: [0, 1, 0, 1], K1: [1, 0, 0, 1], K2: [1, 1, 1, 1], K3: [1, 1, 1, 1] };
for (const [id, scores] of Object.entries(expected))
  assert.deepEqual(
    L.devRun(id).map((v) => v.score),
    scores,
  );
assert.deepEqual(
  L.devRun('K1', 'A').map((v) => v.score),
  [1, 1],
);
assert.deepEqual(
  L.devRun('K1', 'B').map((v) => v.score),
  [0, 0],
);
assert.equal(L.devRun('K1')[1].rule, 'rain shortcut');
assert.equal(L.devRun('K3')[2].rule, 'storm');
assert.deepEqual(L.exampleFrontier({ K0: expected.K0, K1: expected.K1 }).v2, ['K0']);
for (const branch of ['joint', 'reflect']) {
  const champion = branch === 'joint' ? 'K2' : 'K3',
    s = L.initial(branch);
  assert.throws(() => L.flyFinal(s));
  assert.throws(() => L.advance(s, ['run', 'K0', 'A']));
  assert.equal(s.counts.student, 0);
  for (const step of L.itinerary(branch)) L.advance(s, step);
  assert.throws(() => L.lock(s, 'K1'));
  L.lock(s, champion);
  const final = L.flyFinal(s);
  assert.deepEqual(
    final.map((v) => v.score),
    [1, 1, 1],
  );
  assert.equal(final[0].rule, 'storm');
  assert.deepEqual(L.flyFinal(s), final);
  final[0].score = 0;
  assert.equal(s.final[0].score, 1);
  assert.deepEqual(s.counts, { student: 16, proposal: 2, metric: 16, test: 3, testMetric: 3 });
  assert.throws(() => L.lock(s, 'K0'));
  assert.throws(() => L.advance(s, ['run', 'K0', 'full']));
}
const free = L.freeSearch();
L.trySearch(free, 'screen', 'K1', 'A');
L.trySearch(free, 'screen', 'K1', 'A');
assert.equal(free.counts.student, 6);
L.trySearch(free, 'screen', 'K1', 'B');
L.trySearch(free, 'promote', 'K1', 'B');
L.trySearch(free, 'screen', 'K2', 'A');
const cost = { ...free.counts };
assert.match(L.trySearch(free, 'screen', 'K3', 'A'), /proposal slots/);
assert.match(L.trySearch(free, 'promote', 'K2', 'A'), /remaining task-call budget/);
assert.deepEqual(free.counts, cost);
L.trySearch(free, 'lock', 'K1', 'A');
assert.deepEqual(
  free.final.map((r) => r.score),
  [1, 0, 1],
);
L.trySearch(free, 'lock', 'K1', 'A');
assert.equal(free.counts.test, 3);
console.log(
  'PASS exact development traces, ambiguous minibatch, joint and reflection routes, frozen selection, one-time championship and separate call ledgers.',
);
