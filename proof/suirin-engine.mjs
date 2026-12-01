import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  start,
  step,
  alarm,
  decide,
  detectors,
  responses,
  waits,
  audit,
} from "../dist/suirin-engine.mjs";
const file = (n) =>
  fileURLToPath(new URL("../dist/examples/" + n, import.meta.url));
const { practice, night } = JSON.parse(
  fs.readFileSync(file("suirin-orders.json")),
);
const take = (o, actions) =>
  actions.reduce((s, a) => {
    const n = step(o, s, a);
    assert.ok(n, a);
    return n;
  }, start());
const turn = (o, n) => take(o, Array(n).fill("step"));
const [feed, jam, cycle, press, kiln, late] = practice;
assert.equal(alarm(turn(feed, 2), "call", 2), true);
assert.equal(alarm(turn(feed, 2), "pair", 2), false);
assert.equal(turn(feed, 4).status, "served");
assert.equal(step(feed, turn(feed, 4), "step"), null);
assert.equal(alarm(turn(jam, 2), "pair", 2), true);
assert.equal(alarm(turn(cycle, 3), "cycle", 2), false);
assert.equal(alarm(turn(cycle, 4), "cycle", 2), true);
assert.equal(alarm(turn(press, 2), "rack", 2), true);
assert.equal(alarm(turn(press, 2), "rank", 2), false);
assert.equal(turn(press, 6).status, "served");
assert.equal(step(kiln, start(), "wait"), null);
const rule = { detector: "rank", patience: 2, response: "repair", wait: "fit" };
assert.equal(
  decide(
    { tiles: late.tiles, limit: late.limit, deadline: late.deadline },
    turn(late, 1),
    rule,
  ),
  "hand",
);
assert.equal(
  take(kiln, ["step", "wait", "step", "step", "step"]).status,
  "served",
);
assert.equal(take(late, ["step", "wait"]).status, "clock");
assert.equal(turn(kiln, 5).status, "limit");
assert.equal(alarm(take(jam, ["step", "step", "switch"]), "rank", 2), false);
const expected = [];
for (const detector of Object.keys(detectors))
  for (const patience of [2, 3, 4])
    for (const response of Object.keys(responses))
      for (const wait of Object.keys(waits))
        expected.push(audit(night, { detector, patience, response, wait }));
const native = JSON.parse(
  execFileSync("python3", [file("suirin_wheel.py"), "--all"], {
    maxBuffer: 12e6,
  }),
);
assert.deepEqual(native, expected);
assert.equal(expected.length, 90);
assert.deepEqual(audit(night, rule).totals, {
  served: 6,
  appropriate: 2,
  early: 0,
  expired: 0,
  decisions: 40,
  ticks: 47,
});
for (const [d, count] of Object.entries({
  call: 3,
  pair: 4,
  cycle: 5,
  rack: 5,
  rank: 6,
}))
  assert.equal(audit(night, { ...rule, detector: d }).totals.served, count);
console.log(
  "PASS progress, repeat signatures, oscillation, partial press, verified timers, budgets, alarm reset and terminal transitions. All 90 policies and 720 night orders agree with the filesystem Python mill, including every receipt and total.",
);
