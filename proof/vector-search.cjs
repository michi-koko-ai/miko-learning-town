const V = require('../dist/vector-search.js'),
  assert = require('node:assert/strict');
const q = [0, 0],
  ids = V.exact(q, V.points),
  oracle = ids.slice(0, 1);
assert.deepEqual(ids, ['N', 'C', 'A', 'B', 'E']);
assert.equal(V.distance(V.d2(q, V.points.N)), '0.01');
assert.equal(V.similarity([1, 0], [3, 4], 'dot'), 3);
assert.equal(V.similarity([1, 0], [3, 4], 'cosine'), 0.6);
assert.equal(V.similarity([1, 0], [0.8, 0], 'cosine'), 1);
assert.throws(() => V.similarity(q, q, 'cosine'));
assert.deepEqual(V.ivf(1).candidates, ['P']);
assert.deepEqual(V.ivf(2).candidates, ['X', 'P']);
assert.equal(V.distance(V.d2(V.iq, V.records.X)), '0.0121');
const one = V.layer(q, 1),
  wide = V.layer(q, 3);
assert.deepEqual(one.expanded, ['E', 'A', 'C']);
assert.deepEqual(one.candidates, ['C']);
assert.deepEqual(wide.expanded, ['E', 'A', 'C', 'B', 'N']);
assert.deepEqual(wide.candidates, ['N', 'C', 'A']);
assert.deepEqual(one.steps[0].skipped, ['B']);
const scores = { C: 98, N: 85, A: 51 };
assert.equal(V.recall(one.candidates, oracle), 0);
assert.equal(V.recall(wide.candidates, oracle), 1);
assert.equal(V.recall(V.rerank(wide.candidates, scores).slice(0, 1), oracle), 0);
assert.deepEqual(
  ids.slice(0, 1).filter((id) => V.colors[id] === 'red'),
  [],
);
assert.deepEqual(
  ids.slice(0, 2).filter((id) => V.colors[id] === 'red'),
  ['C'],
);
const row = { tenant: 'Garden', revision: 8, model: 'fern', text: 'Tea closes at six' },
  mem = { m17: row },
  hit = { id: 'm17', tenant: 'Garden', revision: 7, model: 'fern' };
assert.deepEqual(V.fetchMemory(hit, mem, 'Garden'), { state: 'stale', id: 'm17' });
assert.equal(V.fetchMemory({ ...hit, revision: 8 }, mem, 'Garden').text, row.text);
assert.deepEqual(V.fetchMemory(hit, mem, 'Other'), { state: 'unavailable' });
assert.deepEqual(V.fetchMemory(hit, { m17: { ...row, deleted: true } }, 'Garden'), {
  state: 'unavailable',
});
console.log(
  'PASS metric reversal, exact oracle, IVF boundary, narrow/wide layer search, candidate gate, filtered oracle, stale revision and tombstone.',
);
