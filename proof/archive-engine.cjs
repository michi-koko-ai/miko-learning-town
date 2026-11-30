const A = require('../dist/archive-engine.js'),
  assert = require('node:assert/strict');
assert.equal(A.ledger.length, 12);
assert.equal(new Set(A.ledger.map((l) => l.id)).size, 12);
assert.deepEqual(
  A.lensCases.map((c) =>
    ['normal', 'curated'].flatMap((e) => ['original', 'careful'].map((r) => A.lens(c, e, r).right)),
  ),
  [
    [false, false, true, true],
    [false, true, false, true],
    [false, false, false, true],
  ],
);
const baseline = A.run(A.initial);
assert.deepEqual(
  [baseline.right, baseline.covered, baseline.oracle, baseline.foreign, baseline.future],
  [2, 1, 3, 0, 1],
);
let passed = 0,
  policies = 0;
for (const scope of ['guest', 'all'])
  for (const cutoff of ['asof', 'all'])
    for (const depth of ['one', 'all'])
      for (const reader of ['careful', 'skim', 'guess']) {
        const policy = { scope, cutoff, depth, reader },
          r = A.run(policy);
        policies++;
        for (const [i, score] of r.scores.entries()) {
          const q = A.cases[i],
            notes = A.records(score.normal.ids);
          assert.equal(score.normal.right, q.answer === score.normal.answer);
          if (q.id === 'locker') assert.equal(score.normal.covered, null);
          else
            assert.equal(
              score.normal.covered,
              q.gold.every((id) => score.normal.ids.includes(id)),
            );
          if (scope === 'guest') assert.ok(notes.every((n) => n.owner === q.owner));
          if (cutoff === 'asof') assert.ok(notes.every((n) => n.date <= q.cutoff));
          assert.deepEqual(score.oracle.ids, q.gold);
        }
        if (
          r.right === 6 &&
          r.covered === 5 &&
          r.oracle === 6 &&
          r.abstained &&
          !r.future &&
          !r.foreign
        ) {
          assert.deepEqual(policy, A.good);
          passed++;
        }
      }
assert.equal(passed, 1);
const broad = A.run({ ...A.good, scope: 'all' });
assert.equal(broad.right, 6);
assert.equal(broad.foreign, 1);
assert.equal(broad.scores[5].normal.answer, 'amber');
assert.equal(A.run({ ...A.good, reader: 'guess' }).abstained, false);
console.log(
  'PASS ' +
    policies +
    ' configurations × six cases, comparison interventions, guest/date boundaries, abstention denominators and all baseline receipts.',
);
