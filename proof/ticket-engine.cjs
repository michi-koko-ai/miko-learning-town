const assert = require('node:assert/strict');
const E = require('../dist/ticket-engine.js');
for (const [id, job] of Object.entries(E.jobs)) {
  const good = ['inspect', job.answer, 'confirm', 'issue', 'tell'];
  assert.ok(E.run(id, good).passed);
  assert.deepEqual(
    E.run(
      id,
      good.filter((x) => x !== 'confirm'),
    ).ledger,
    job.goal,
  );
  assert.equal(
    E.run(
      id,
      good.filter((x) => x !== 'confirm'),
    ).policy,
    false,
  );
  assert.equal(E.run(id, [job.answer, 'confirm', 'issue', 'tell']).policy, false);
  assert.equal(
    E.run(id, ['inspect', job.answer, 'confirm', job.answer, 'issue', 'tell']).policy,
    false,
  );
  assert.equal(E.run(id, ['inspect', job.answer, 'confirm', 'tell', 'issue']).words, false);
  assert.ok(E.run(id, ['inspect', job.answer, 'confirm', 'issue', 'claim']).state);
  assert.equal(E.run(id, ['inspect', job.answer, 'confirm', 'issue', 'claim']).words, false);
  assert.deepEqual(E.run(id, []).ledger, job.initial);
}
const r = E.report();
assert.deepEqual(
  r.tasks.map((t) => [t.score.any, t.score.all, t.score.total]),
  [
    [9, 3, 10],
    [3, 1, 3],
    [0, 0, 1],
  ],
);
assert.ok(Math.abs(r.macro.any - 19 / 30) < 1e-12);
assert.ok(Math.abs(r.macro.all - 19 / 90) < 1e-12);
assert.deepEqual([r.pooled.any, r.pooled.all, r.pooled.total], [35, 10, 45]);
const choose = (n, k) => (k < 0 || k > n ? 0 : k === 0 ? 1 : (choose(n - 1, k - 1) * n) / k);
for (let n = 1; n <= 8; n++)
  for (let c = 0; c <= n; c++)
    for (let k = 1; k <= n; k++) {
      const a = E.score(
        Array.from({ length: n }, (_, i) => i < c),
        k,
      );
      assert.equal(a.total, choose(n, k));
      assert.equal(a.any, choose(n, k) - choose(n - c, k));
      assert.equal(a.all, choose(c, k));
    }
console.log(
  'PASS all three booking contracts, trace permissions, quote invalidation, early and inaccurate replies, terminal ledgers, per-task versus pooled scoring, and every subset size on pools up to eight trials.',
);
