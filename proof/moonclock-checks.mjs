import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  dispatch,
  firstShift,
  move,
  restore,
  start,
} from "../dist/examples/moonclock.mjs";
const fixture = `
import json
from collections import deque
cases=[]
for gap in range(1,9):
 for rest in range(21):
  for horizon in [1,4,8,15,40,53]:
   for clock in ['bell','reply']:
    rows=[]; q=deque(); next_ticket=0; beat=0
    while beat<horizon or q:
     if beat<horizon and beat==next_ticket:
      q.append(beat)
      next_ticket=beat+gap if clock=='bell' else -1
     if q and not 4<=beat<4+rest:
      arrival=q.popleft()
      rows.append([arrival,beat,beat+1])
      if clock=='reply':next_ticket=beat+gap
     beat+=1
    cases.append([clock,gap,rest,horizon,rows])
print(json.dumps(cases))
`;
const cases = JSON.parse(
  execFileSync("python3", ["-c", fixture], {
    encoding: "utf8",
    maxBuffer: 8e6,
  }),
);
for (const [clock, interval, rest, horizon, rows] of cases) {
  const run = dispatch({ clock, interval, rest, horizon });
  assert.deepEqual(
    run.rows.map((r) => [r.arrival, r.begin, r.finish]),
    rows,
  );
  const durations = rows.map((r) => r[2] - r[0]).sort((a, b) => a - b);
  assert.deepEqual(run.sorted, durations);
  assert.equal(run.p90, durations[Math.ceil(durations.length * 0.9) - 1]);
}
console.log(
  "PASS " +
    cases.length +
    " event-driven schedules against an independent beat-by-beat FIFO worker; complete traces and p90 match.",
);
assert.equal(dispatch().p90, 7);
assert.equal(dispatch({ clock: "reply" }).p90, 1);
assert.deepEqual(
  dispatch().rows.find((r) => r.arrival === 8),
  { arrival: 8, begin: 14, finish: 15, wait: 6, latency: 7 },
);
assert.equal(
  dispatch({ clock: "reply" }).rows.find((r) => r.arrival === 8),
  undefined,
);
assert.equal(dispatch({ rest: 4 }).p90, 3);
assert.equal(dispatch({ rest: 5 }).p90, 4);
for (const [p, v] of [
  ["interval", 0],
  ["horizon", Infinity],
  ["rest", -1],
  ["clock", "none"],
])
  assert.throws(() => dispatch({ [p]: v }));
for (let mask = 0; mask < 128; mask++) {
  const choices = Array.from({ length: 7 }, (_, i) =>
    mask & (1 << i) ? "ring" : "hold",
  );
  const s = restore(choices.map((a) => [a]));
  assert.equal(
    firstShift(choices).rows.length,
    choices.filter((c) => c === "ring").length,
  );
  assert.equal(
    move(s, "file").state.phase,
    mask === 109 ? "receipts" : "manifest",
  );
  assert.equal(move(s, "award").state, s);
}
let s = restore([
  ...["ring", "hold", "ring", "ring", "hold", "ring", "ring"].map((a) => [a]),
  ["file"],
]);
const apply = (a, v) => {
  s = move(s, a, v).state;
};
apply("pin", "7");
assert.equal(s.pins.length, 0);
apply("inspect", 8);
apply("pin", "absent");
assert.equal(s.pins.length, 0);
apply("pin", "7");
apply("pin", "7");
assert.deepEqual(s.pins, ["bell"]);
apply("clock", "reply");
apply("pin", "absent");
assert.equal(s.phase, "purpose");
apply("purpose", "bell");
assert.equal(s.phase, "purpose");
apply("purpose", "reply");
apply("rest", 4);
apply("measure");
apply("award");
assert.equal(s.phase, "repair");
apply("rest", 5);
apply("measure");
apply("award");
assert.equal(s.phase, "repair");
apply("rest", 4);
apply("award");
assert.equal(s.phase, "free");
assert.deepEqual(restore([null, {}, ["award"], ["rest", 4]]), start());
console.log(
  "PASS 128 manual admission manifests, wrong evidence, duplicate pins, earned-watch boundary, and invalid replay entries.",
);
