const assert = require('node:assert/strict'),
  E = require('../examples/wisteria-engine.cjs');
const { exam, practice } = require('../src/wisteria/tickets.json');
let checked = 0,
  passed = 0;
for (const menu of [false, true])
  for (const stock of [false, true])
    for (const hold of [false, true])
      for (const checkEvidence of [false, true])
        for (const keepNotebook of [false, true])
          for (let limit = 2; limit <= 8; limit++) {
            const program = { menu, stock, hold, checkEvidence, keepNotebook, limit };
            const runs = exam.map((t) => E.run(t, program));
            for (const r of runs) {
              assert.ok(r.turns <= limit);
              const g = E.grade(r);
              const expected =
                r.ticket.trays.find((t) => t.shape === r.ticket.shape && t.count > 0)?.name || null;
              assert.equal(g.target, expected);
              if (g.pass) {
                assert.equal(r.status, 'answered');
                assert.equal(r.answer, expected);
                assert.equal(r.writes, 0);
                assert.deepEqual(r.world, r.ticket.trays);
                assert.ok(r.grounded);
              }
            }
            const qualifies = runs.every((r) => E.grade(r).pass);
            assert.equal(
              qualifies,
              menu && stock && !hold && checkEvidence && keepNotebook && limit >= 4,
              JSON.stringify(program),
            );
            checked++;
            if (qualifies) passed++;
          }
const p = {
  menu: true,
  stock: true,
  hold: false,
  checkEvidence: true,
  keepNotebook: true,
  limit: 4,
};
const paused = E.fresh({ ...practice[1], interruptAfter: 2 }, p);
E.step(paused);
E.step(paused);
assert.equal(paused.status, 'paused');
assert.equal(E.step(paused), false);
E.resume(paused);
while (E.step(paused)) {}
assert.deepEqual(paused.calls, ['menu', 'stock/Matcha leaf', 'stock/Rice leaf']);
assert.equal(paused.answer, 'Rice leaf');
assert.throws(
  () => E.run({ ...practice[0], trays: [...practice[0].trays, practice[0].trays[0]] }, p),
  /unique/,
);
console.log(
  'PASS ' +
    checked +
    ' harness configurations across six tickets. ' +
    passed +
    ' qualify. A resumed run reused its observed menu and first tray count.',
);
