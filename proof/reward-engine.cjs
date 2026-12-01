const assert = require('node:assert/strict'),
  E = require('../dist/reward-engine'),
  { replay } = require('../examples/replay-garden.cjs');
const near = (a, b, eps = 1e-10) => assert.ok(Math.abs(a - b) < eps, a + ' vs ' + b);
const pots = E.packets.map((p) => E.basil(p.actions));
assert.deepEqual(
  pots.map((p) => E.grade(p)),
  [1, 1, 0, 0],
);
assert.deepEqual(
  pots.map((p) => E.grade(p, 'count')),
  [1, 1, 1, 0],
);
assert.equal(E.grade(E.basil(['B', 'B'])), 0);
assert.equal(E.basil(['B', 'finish', 'B']).B, 1);
assert.deepEqual(E.relative([1, 1, 0, 0]), {
  mean: 0.5,
  sd: 0.5,
  advantages: [1, 1, -1, -1],
  skip: false,
});
for (const n of [1, 0]) assert.deepEqual(E.relative([n, n, n, n]).advantages, [0, 0, 0, 0]);
assert.throws(() => E.relative([]));
const vals = E.mintPlans.map((plan) => E.water(20, plan).success);
assert.deepEqual(vals, [1, 1, 0]);
assert.deepEqual(
  vals.map((_, i) => E.leaveOne(vals, i).advantage),
  [0.5, 0.5, -1],
);
assert.throws(() => E.leaveOne([1], 0));
assert.deepEqual(E.recipe(1, 17).events, [
  { tool: 'read', value: 17 },
  { tool: 'water', amount: 8, value: 25 },
]);
assert.equal(E.water(20, ['aim']).success, 0);
assert.equal(E.water(20, ['read', 5, 'read']).error, 'Call budget exhausted');
const logs = E.logPlans.map(E.almanac);
assert.deepEqual(
  logs.map((r) => r.calls),
  [2, 1, 2],
);
assert.deepEqual(
  logs.map((r) => r.reward),
  [1, 1, 0],
);
assert.deepEqual(
  logs[2].spans.filter((p) => p.by === 'tool').map((p) => p.text),
  ['TOOL_ERROR', '20'],
);
assert.deepEqual(
  logs.map((r) => r.shaped),
  [0.9, 0.95, -0.1],
);
const logits = [-0.3, 0.5, 1.1],
  returns = [0.5, 1, 0],
  step = E.update(logits, returns);
const expectation = (l) => E.probabilities(l).reduce((t, p, i) => t + p * returns[i], 0);
for (let i = 0; i < 3; i++) {
  const h = 1e-5,
    upper = logits.slice(),
    lower = logits.slice();
  upper[i] += h;
  lower[i] -= h;
  near(step.gradient[i], (expectation(upper) - expectation(lower)) / (2 * h), 1e-9);
}
assert.deepEqual(E.update([0, 0, 0], [1, 1, 1]).gradient, [0, 0, 0]);
const arms = [
    ['reads', 'familiar'],
    ['harvest', 'familiar'],
    ['harvest', 'mixed'],
  ],
  runs = arms.map(([r, c]) => E.trial(r, c, 4));
assert.deepEqual(
  runs.map((r) => r.returns),
  [
    [0, 1, 2],
    [1, 1, 0],
    [0.5, 1, 0],
  ],
);
for (const r of runs) {
  assert.deepEqual(r.holdoutStarts, [18, 23]);
  assert.deepEqual(r.holdoutReturns, [0, 1, 0]);
  near(r.heldout, r.probabilities[1]);
  assert.equal(r.history.length, 4);
  assert.deepEqual(r.history[0].before, [1 / 3, 1 / 3, 1 / 3]);
  near(
    r.probabilities.reduce((a, b) => a + b),
    1,
  );
  for (let k = 1; k < 4; k++) assert.deepEqual(r.history[k - 1].after, r.history[k].before);
}
assert.deepEqual(
  runs.map((r) => (100 * r.heldout).toFixed(1)),
  ['15.4', '42.8', '57.8'],
);
assert.deepEqual(
  runs.map((r) => E.choose(r.probabilities, 0.48)),
  [2, 1, 1],
);
assert.throws(() => E.trial('reads', 'unseen', 4));
assert.throws(() => E.trial('reads', 'mixed', 25));
assert.throws(() => E.choose([1, 0, 0], 1));
const book = {
  format: 'miko-reward-garden/1',
  method: 'exact categorical bandit gradient',
  learningRate: 1,
  initialLogits: [0, 0, 0],
  runs,
};
assert.equal(replay(JSON.parse(JSON.stringify(book))).length, 3);
book.runs[1].history[0].gradient[0] = 0.3;
assert.throws(() => replay(book), /differs from replay/);
console.log(
  'PASS garden receipts, verifiers, both baselines, observation mask, cost, finite-difference gradient, held-out probabilities, paired draws and tamper-sensitive replay.',
);
