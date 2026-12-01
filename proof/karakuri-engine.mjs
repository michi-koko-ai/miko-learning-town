import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  audit,
  cabinets,
  cases,
  compatible,
  good,
  rack,
  run,
  signature,
  split,
  tickets,
} from "../dist/karakuri-engine.mjs";
const database = fileURLToPath(
  new URL("../dist/examples/karakuri_courier.py", import.meta.url),
);
export const unpack = (p) => ({
  policy: p,
  tickets: Object.fromEntries(
    audit(p).map(({ id, world, goal, pass }) => [id, { world, goal, pass }]),
  ),
});
const native = JSON.parse(
  execFileSync("python3", [database, "--all"], { encoding: "utf8" }),
);
assert.equal(rack.length, 16);
assert.equal(native.length, 16);
assert.deepEqual(native, rack.map(unpack));
for (const [id, c] of Object.entries(cases)) {
  const before = run(tickets[c.ticket], { ...good, ...c.fault });
  assert.equal(before.pass, id === "intact");
  assert.ok(before.events.some((e) => e.code === c.mark));
  assert.ok(run(tickets[c.fresh], good).pass);
}
assert.deepEqual(split(rack, "fan"), {
  "returned · F12": 4,
  "handoff · no-read": 4,
  "handoff · mismatch": 8,
});
let readings = {};
for (const [k, n] of [
  ["fan", 4],
  ["drum", 2],
  ["twin", 1],
]) {
  readings[k] = signature(run(tickets[k], cabinets.kingfisher.policy));
  assert.equal(compatible(readings).length, n);
}
const masked = compatible({ fan: "handoff · no-read" });
assert.equal(masked.length, 4);
for (const key of Object.keys(tickets))
  assert.deepEqual(split(masked, key), { "handoff · no-read": 4 });
assert.equal(
  run(tickets.lamp, { ...good, verify: "paint" }).world.value,
  "L24",
);
console.log(
  "PASS 16 configurations × 8 tickets match a separate SQLite register, reopened checkpoint and final receipt. Five diagnoses, fresh repairs, 4→2→1 survivor path and four indistinguishable configurations verified.",
);
