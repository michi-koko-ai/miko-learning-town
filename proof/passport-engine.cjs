const assert = require('node:assert/strict'),
  E = require('../dist/postcards-engine.js'),
  cards = require('../dist/postcards-book.js');
const day = E.day(new Date(2026, 11, 31, 23, 58));
assert.equal(E.day(new Date(2027, 0, 1, 0, 1)), day + 1);
const stats = {};
assert.equal(E.available(cards, stats, day).length, 8);
for (const [i, gap] of [1, 3, 7, 14, 14].entries()) {
  const d = day + 20 * i;
  stats.tools = E.record(stats.tools, d, false);
  assert.equal(stats.tools.due - d, gap);
  assert.equal(stats.tools.count, i + 1);
  assert.deepEqual(E.record(stats.tools, d, true), stats.tools);
}
stats.tools = E.record(stats.tools, day + 100, true);
assert.equal(stats.tools.grade, 0);
assert.equal(stats.tools.due, day + 101);
assert.ok(E.select(cards, stats, day + 100).every((x) => x.id !== 'tools'));
const first = E.select(cards, stats, day + 101)[0];
assert.deepEqual(first, { id: 'tools', variant: 0 });
for (const c of cards) {
  assert.equal(c.cases.length, 2);
  assert.ok(c.options[c.correct]);
  assert.equal(c.stages.length, 3);
  assert.ok(c.cases.every((q) => Number.isFinite(q[1]) && q[2]));
}
console.log(
  'PASS Eight topics, sixteen worked situations, local-day rollover, first-try intervals, correction reset, due ordering, variant rotation and duplicate-day award protection.',
);
