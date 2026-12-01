const assert = require('node:assert/strict');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const { spawnSync } = require('node:child_process');
const E = require('../examples/starlit-engine.cjs');
const { practice, exam } = require('../src/starlit/shifts.json');
const good = { seal: 'exact', key: 'order', recovery: 'retry' };
const winners = [];
for (const seal of E.options.seal)
  for (const key of E.options.key)
    for (const recovery of E.options.recovery) {
      const policy = { seal, key, recovery };
      const scores = exam.map(({ board, expected }) => {
        const db = E.native(':memory:');
        try {
          E.open(db, board, policy);
          return E.grade(E.finish(db), expected);
        } finally {
          db.close();
        }
      });
      if (scores.every((s) => s.pass)) winners.push(policy);
    }
assert.deepEqual(winners, [good]);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'starlit-reopen-'));
for (const [idx, board] of practice.slice(0, 2).entries()) {
  const file = path.join(tmp, idx + '.sqlite'),
    engine = require.resolve('../examples/starlit-engine.cjs');
  const db = E.native(file);
  E.open(db, board, good);
  let s = E.read(db);
  while (s.phase !== 'away') s = E.step(db);
  assert.equal(s.slips.length, idx === 0 ? 1 : 0);
  assert.deepEqual(s.replies, []);
  assert.equal(s.trace.at(-1).note, 'Reply lost. The worker has no receipt.');
  db.close();
  const result = spawnSync(
    process.execPath,
    [
      '-e',
      'const E=require(process.argv[1]);const db=E.native(process.argv[2]);console.log(JSON.stringify(E.finish(db)));db.close()',
      engine,
      file,
    ],
    { encoding: 'utf8' },
  );
  assert.equal(result.status, 0, result.stderr);
  const out = JSON.parse(result.stdout);
  assert.deepEqual(
    out.slips.map((x) => x.seats),
    [1],
  );
  assert.equal(out.replies[0].slip, out.slips[0].id);
  const reopened = E.native(file);
  assert.throws(
    () => E.open(reopened, { ...board, name: 'a different shift' }, good),
    /different shift/,
  );
  reopened.close();
}
console.log(
  'PASS Every one of 27 helper designs ran seven frozen SQLite shifts. One satisfied all reply, seat and receipt checks. Separate processes resumed the two identical timeouts with one seat recorded in each.',
);
