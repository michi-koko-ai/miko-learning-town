const assert = require('node:assert/strict');
const E = require('../examples/tsukimi-runbook.cjs');
const episodes = Object.fromEntries(E.examples.map((s) => [s.id, E.demonstrate(s)]));
const canonical = E.comparisons();
assert.deepEqual(
  canonical.map((r) => [r.returned, r.calls, r.mist.status, r.mist.trace.length]),
  [
    [0, 4, 'blocked', 1],
    [2, 8, 'blocked', 2],
    [4, 10, 'referred', 0],
  ],
);
const ids = [...E.examples, ...E.visitors, E.guest].map((s) => s.ticket);
assert.equal(new Set(ids).size, ids.length);
const c = canonical[2].config;
const book = E.learn(episodes, c);
assert.deepEqual(
  book.moon.steps.map((x) => [x.tool, x.from]),
  [
    ['find', 'ticket'],
    ['seal', 'found'],
    ['return', 'found'],
  ],
);
assert.deepEqual(book.moon.examples, ['moon1', 'moon2']);
const s = E.examples[2];
const manual = E.play(s, [
  { tool: 'find', arg: 'M-31' },
  { tool: 'seal', arg: 'Iris' },
  { tool: 'return', arg: 'Plum' },
  { tool: 'seal', arg: 'Plum' },
  { tool: 'return', arg: 'Plum' },
]);
assert.deepEqual(
  manual.trace.map((e) => e.ok),
  [true, false, false, true, true],
);
assert.deepEqual(E.learn({ ...episodes, moon1: manual }, c).moon, book.moon);
assert.ok(!E.learn({ ...episodes, moon1: E.play(s, ['find']) }, c).moon);
const a = { shift: E.examples[0], state: episodes.willow1 },
  b = { shift: E.examples[1], state: episodes.willow2 };
assert.throws(() => E.induce([a, a], c), /distinct/);
assert.throws(() => E.induce([a, { ...b, state: E.play(b.shift, []) }], c), /two shifts/);
const bad = { ...b, state: { ...b.state, trace: [...b.state.trace, b.state.trace[1]] } };
assert.throws(() => E.induce([a, bad], c), /align/);
assert.deepEqual(
  ['original', 'sora', 'willow', 'reply'].map((k) => E.spriteTrial(episodes, k).returned),
  [0, 1, 0, 2],
);
const fixed = E.spriteTrial(episodes, 'reply');
assert.equal(fixed.receipts[1].trace.at(-1).arg, 'Clover');
const custom = {
  id: 'my-umbrella',
  desk: 'moon',
  ticket: 'Moon<&',
  cubby: 'Moss "Fern"',
  item: 'umbrella',
};
assert.equal(E.dispatch(book, c, custom).trace.at(-1).output, 'Receipt Moon<& · Moss "Fern"');
console.log(
  'PASS literal, bound and scoped transfer on four unseen tickets, separate unknown-site abstention, rejected calls excluded from induction, complete distinct demonstrations, live argument binding and a two-guest repair counterexample.',
);
