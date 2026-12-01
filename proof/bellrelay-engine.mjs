import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  rounds,
  simulate,
  festival,
  tickets,
  qualifies,
  fanout,
  nightShift,
} from "../dist/bellrelay-engine.mjs";
const P = (delay, route = "hill", verify = true) => ({ delay, route, verify });
assert.deepEqual(simulate(rounds[1].job, P(2)).result, {
  kind: "served",
  t: 4,
  name: "hill",
  edition: 8,
});
assert.equal(simulate(rounds[1].job, P(2)).work, 6);
assert.equal(simulate(rounds[0].job, P(2)).lanes.length, 1);
assert.equal(qualifies(1, P(0), simulate(rounds[1].job, P(0))), false);
const old = simulate(rounds[2].job, P(2, "hill", false));
assert.equal(old.result.kind, "wrong");
assert.equal(old.result.t, 3);
assert.equal(old.lanes[0].status, "recalled");
const correct = simulate(rounds[2].job, P(2));
assert.equal(correct.result.t, 6);
assert.equal(correct.lanes[1].status, "old");
let checked = 0;
for (const delay of [null, 0, 1, 2, 3, 4, 5, 6, 7])
  for (const route of ["canal", "hill"])
    for (const verify of [false, true]) {
      const policy = P(delay, route, verify),
        f = festival(policy);
      for (const [i, j] of tickets.entries()) {
        const r = f.runs[i];
        const starts =
          delay !== null && delay < j.gate && delay < j.main.duration;
        const eligible = [{ d: j.main.duration, e: j.edition }];
        if (starts && (!verify || j[route].edition === j.edition))
          eligible.push({ d: delay + j[route].duration, e: j[route].edition });
        const win = eligible
          .filter((a) => a.d <= j.gate)
          .sort((a, b) => a.d - b.d)[0];
        assert.equal(r.result.t, win?.d ?? j.gate);
        assert.equal(
          r.result.kind,
          !win ? "late" : win.e === j.edition ? "served" : "wrong",
        );
        assert.equal(r.lanes.length, starts ? 2 : 1);
        assert.equal(
          r.work,
          Math.min(j.main.duration, r.t) +
            (starts ? Math.min(j[route].duration, r.t - delay) : 0),
        );
        checked++;
      }
      assert.equal(f.pass, delay === 3 && route === "hill" && verify);
    }
assert.deepEqual(festival(P(3)).score, {
  valid: 99,
  wrong: 0,
  late: 1,
  spares: 8,
  work: 253,
  p95: 5,
});
assert.deepEqual(festival(P(null)).score, {
  valid: 94,
  wrong: 0,
  late: 6,
  spares: 0,
  work: 251,
  p95: 8,
});
assert.deepEqual(festival(P(0)).score, {
  valid: 99,
  wrong: 0,
  late: 1,
  spares: 100,
  work: 418,
  p95: 2,
});
for (const a of [true, false])
  for (const b of [true, false])
    for (const c of [true, false]) {
      const n = nightShift([a, b, c]);
      assert.equal(n.pass, (!a || b) && c);
      assert.equal(n.results.B.served, !a || b);
      assert.equal(n.results.C.t, c ? 9 : 12);
      assert.ok(n.history.every((h) => h.active.length <= 2));
      assert.equal(
        n.work,
        n.history.slice(0, -1).reduce((sum, h) => sum + h.active.length, 0),
      );
    }
assert.equal(Math.round(1000 * fanout(20, 0.01).independent), 182);
assert.equal(fanout(100, 0.01).shared, 0.01);
const rows = JSON.parse(
  readFileSync(new URL("../dist/examples/bell-relay.json", import.meta.url)),
).cases;
assert.deepEqual(
  rows.map((r) => r.handlers),
  [
    ["returned", "unused"],
    ["cancelled", "returned"],
    ["cancelled", "returned"],
    ["returned", "returned"],
    ["cancelled", "cancelled"],
  ],
);
assert.deepEqual(
  rows.map((r) => r.decision),
  ["edition 9", "edition 9", "edition 8", "edition 9", "deadline"],
);
console.log(
  "PASS " +
    checked +
    " ticket/policy runs, three learning races, launch ties, accepted and rejected editions, work conservation, all eight shared-pool schedules and five live RPC records.",
);
