import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ids,
  desks,
  expected,
  run,
  inspect,
  grade,
  visitor,
  validProbes,
} from "../dist/guild-engine.mjs";
const changes = {
  ferry: ["move", "close"],
  ticket: ["lost", "second"],
  scouts: ["reverse", "echo"],
  memory: ["outsider", "amend", "erase"],
};
const decisions = {
  ferry: [false, true],
  ticket: [true, false],
  scouts: [false, true],
  memory: [true, false],
};
let count = 0;
for (const id of ids) {
  const cases = changes[id],
    d = desks[id];
  for (let w = 0; w < 3; w++) {
    for (const p of ["base", "paint", ...cases]) {
      for (let a = 0; a < d.agents.length; a++) {
        const observed = run(id, w, p, a);
        const healthyInCase = a < 2 || p !== cases[a - 2];
        assert.equal(
          observed.effect === expected(id, w, p),
          healthyInCase,
          id + " " + w + " " + p + " " + a,
        );
        assert.equal(grade(id, w, p, a, "effect"), healthyInCase);
        assert.equal(grade(id, w, p, a, "message"), true);
        assert.ok(observed.trace.length);
        count++;
      }
    }
    for (const rule of ["steps", "message"])
      assert.equal(inspect(id, w, cases, rule).pass, false);
    assert.ok(inspect(id, w, cases, "steps").rejectedGood >= 1);
    const success = inspect(id, w, cases, "effect");
    assert.ok(success.pass);
    assert.equal(success.caught, cases.length);
    assert.equal(success.rejectedGood, 0);
    for (const p of cases)
      assert.equal(
        inspect(
          id,
          w,
          cases.map((q) => (q === p ? "paint" : q)),
          "effect",
        ).caught,
        cases.length - 1,
      );
  }
  assert.deepEqual(validProbes(id, ["invalid", ...cases, ...cases]), cases);
  for (let n = 0; n < 2; n++) {
    const v = visitor(id, n);
    assert.equal(v.accept, decisions[id][n]);
    assert.ok(v.world > 0);
    assert.equal(v.goal === v.seen.effect, v.accept);
  }
}
const rows = JSON.parse(
  readFileSync(
    new URL("../dist/examples/guild-receipts.json", import.meta.url),
  ),
).rows;
assert.deepEqual(
  rows.map((r) => [...Object.values(r.scores), r.correct]),
  [
    [1, 1, 1, true],
    [0, 0, 1, true],
    [0, 1, 1, true],
    [0, 1, 1, false],
    [0, 1, 1, true],
    [1, 1, 1, false],
  ],
);
assert.deepEqual(rows[3].calls, rows[4].calls);
assert.equal(rows[3].receipt.West, 2);
assert.equal(rows[4].receipt.West, 1);
assert.equal(rows[5].receipt.West, undefined);
console.log(
  "PASS " +
    count +
    " deterministically executed world/helper pairs, four targeted fault sets, two healthy policies per desk, three graders, eight new visitor cases and six native receiver records.",
);
