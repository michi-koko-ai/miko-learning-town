const assert = require('node:assert/strict');
const E = require('../dist/costume-engine.js');
for (const [i, job] of E.jobs.entries()) {
  const f = E.blankFitting();
  assert.equal(E.tokens(f), 120);
  E.use(f, job, 'select', job.skill);
  E.use(f, job, 'sew');
  assert.equal(f.complete, false);
  E.use(f, job, 'open');
  E.use(f, job, 'open');
  assert.equal(E.tokens(f), 340);
  const verb = E.catalog[job.skill].drawers[job.resource].verb;
  E.use(f, job, 'use', job.resource + '/' + verb);
  E.use(f, job, 'use', job.resource + '/' + verb);
  assert.equal(E.tokens(f), [450, 364, 352][i]);
  E.use(
    f,
    job,
    'pick',
    job.choices.find((v) => v !== job.answer),
  );
  E.use(f, job, 'sew');
  assert.equal(f.complete, false);
  E.use(f, job, 'pick', job.answer);
  E.use(f, job, 'sew');
  assert.equal(f.complete, true);
}
assert.equal(
  E.pattern({ name: 'cape-fit', description: 'Paint a landscape', places: E.paths }).pass,
  false,
);
assert.equal(
  E.pattern({ name: 'cape-fit', description: 'Size my cape in cm.', places: E.paths }).pass,
  true,
);
assert.equal(
  E.pattern({ name: 'cape-fit', description: E.tags.broad, places: E.paths }).pass,
  false,
);
for (const [key, h] of Object.entries(E.hosts))
  for (const path of ['.claude/skills', '.agents/skills', '.pi/skills', '.costumes']) {
    for (const control of [
      'automatic',
      'disable-model-invocation: true',
      'allow_implicit_invocation: false',
    ]) {
      for (const invoke of Object.values(E.hosts).map((h) => h.invoke)) {
        const config = { path, control, invoke },
          a = E.visit(key, config, 'auto'),
          b = E.visit(key, config, 'explicit');
        assert.equal(
          E.tourCheck({ auto: a, explicit: b }),
          h.paths.includes(path) && control === h.control && invoke === h.invoke,
        );
        assert.deepEqual([a.effect, b.effect], ['order unchanged', 'order unchanged']);
      }
    }
  }
for (let n = 0; n < 90; n++)
  assert.equal(
    E.sizeAt(n)?.size ?? null,
    n < 30 || n > 55 ? null : n <= 39 ? 'S' : n <= 46 ? 'M' : 'L',
  );
for (const v of ['42', NaN, null, 40.5, Infinity]) assert.equal(E.sizeAt(v), null);
console.log(
  'PASS all three context budgets, idempotent reads, evidence and finish checks, literal router negatives, 108 host configurations, 90 whole lengths and invalid input.',
);
