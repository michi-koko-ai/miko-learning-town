const assert = require('node:assert/strict');
const E = require('../dist/stacks-engine.js');
const { StackRibbons, StackCases, StackJudgments } = require('../dist/stacks-book.js');
assert.equal(E.lexical(['id', 'id', 'tool'], ['id', 'id']), 1);
assert.equal(E.dot([2, 3], [4, 1]), 11);
assert.deepEqual(
  StackCases.map((c) => E.catalogs(c).map((list) => list[0].id)),
  [
    ['A', 'B'],
    ['D', 'C'],
  ],
);
assert.deepEqual(
  E.fusion(StackRibbons[0]).map((r) => r.id),
  ['Q', 'P', 'S', 'R'],
);
assert.deepEqual(
  E.fusion(StackRibbons[1]).map((r) => r.id),
  ['F', 'G', 'E', 'H'],
);
assert.deepEqual(E.fusion(StackRibbons[1]).find((x) => x.id === 'H').ranks, [0, 1]);
assert.equal(E.fusion({ left: ['X'], right: ['Y'], constant: 4 })[0].score, 1 / 5);
const ranks = StackJudgments.map((c) => E.metrics(c.candidates, c.relevant));
assert.deepEqual(
  ranks.map((v) => [v.recall, v.rr]),
  [
    [0.5, 0.5],
    [0, 0],
  ],
);
assert.equal(ranks.reduce((sum, r) => sum + r.rr, 0) / ranks.length, 0.25);
assert.equal(E.metrics(['L', 'P'], ['L', 'M', 'P']).recall, 2 / 3);
assert.equal(E.metrics(['B', 'B'], ['B', 'D']).recall, 0.5);
console.log(
  'PASS six retrieval fixtures: exact overlap, vector dot products, 1-based rank fusion with missing values and tie breaking, corpus-denominator recall and cutoff reciprocal rank.',
);
