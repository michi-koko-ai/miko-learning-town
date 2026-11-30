const assert = require('node:assert/strict'),
  E = require('../dist/oven-engine.js');
const sum = (a) => a.reduce((n, v) => n + v, 0);
let rows = 0;
const distributions = [];
for (let x = 0; x <= 10; x++)
  for (let y = 0; y <= 10 - x; y++) distributions.push([x, y, 10 - x - y]);
for (const p of distributions)
  for (const q of distributions) {
    const r = E.residual(p, q),
      z = sum(r);
    let rejected = 0;
    const accepted = q.map((mass, i) => {
      if (!mass) return 0;
      const a = Math.min(1, p[i] / mass);
      rejected += mass * (1 - a);
      assert.equal(E.accept(p, q, i, 0), a > 0);
      if (a < 1) assert.equal(E.accept(p, q, i, a), false);
      return mass * a;
    });
    for (let i = 0; i < 3; i++) {
      const total = accepted[i] + (z ? (rejected * r[i]) / z : 0);
      assert.ok(Math.abs(total - p[i]) < 1e-9);
    }
    rows++;
  }
assert.equal(E.draw([0, 0, 0], 0), null);
assert.equal(E.draw([2, 1, 0], 2 / 3), 1);
for (const c of E.sampling) {
  for (const [i, p] of c.p.entries()) {
    assert.equal(sum(p), 10);
    assert.equal(sum(c.q[i]), 10);
    assert.ok(c.q[i][c.draft[i]] > 0);
  }
  assert.equal(sum(c.bonus), 10);
}
for (const [i, expected] of [
  [0, [54, 27, 28]],
  [1, [36, 75, 87]],
])
  for (const [j, d] of [0, 2, 3].entries()) {
    const run = E.clock(E.shifts[i], d);
    assert.equal(run.time, expected[j]);
    assert.equal(sum(run.blocks.map((b) => b.emitted)), 9);
  }
console.log(
  'PASS ' +
    rows +
    ' target/draft distribution pairs recover every target marginal, including zero weights and equal distributions. Six clock traces generate nine tokens at the expected costs.',
);
