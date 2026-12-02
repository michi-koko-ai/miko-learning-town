import assert from "node:assert/strict";
import {
  replay,
  validRoom,
  unload,
  regatta,
  verifiedDock,
  ticket,
} from "../dist/examples/bunko.mjs";

const path = (...events) =>
  events.map((e) => (Array.isArray(e) ? e : [e, null]));
const routes = [
  path(
    "write",
    ["walk", "west"],
    "read",
    ["own", true],
    "read",
    "copy",
    "read",
  ),
  path(
    "read",
    ["walk", "west"],
    "read",
    ["seen", true],
    "read",
    "forward",
    "other",
    ["walk", "east"],
    "read",
    ["walk", "station"],
    "read",
  ),
  path(
    "pack",
    "handoff",
    "read",
    "restore",
    "read",
    "forward",
    ["book", "ribbon"],
    "read",
    ["guest", "michi"],
    ["book", "route"],
    "read",
  ),
];
const at = (i, n) => replay(i, routes[i].slice(0, n));
for (const [i, events] of routes.entries()) {
  assert(validRoom(i, events));
  assert(!validRoom(i, events.slice(0, -1)));
}
assert.equal(at(0, 3).receipt.value, "Willow");
assert.equal(at(0, 5).receipt.status, "pending");
assert.equal(at(0, 7).receipt.value, "Maple");
assert.equal(at(0, 7).cost, 3);
assert.equal(at(1, 3).receipt.value, "Maple");
assert.equal(at(1, 5).receipt.min, 3);
assert.equal(at(1, 6).cost, 6);
assert.equal(at(1, 9).receipt.value, "Lotus");
assert.equal(at(1, 9).shelves.station.route.at(-1), "Pine");
assert.equal(at(2, 3).receipt.min, 0);
assert.equal(at(2, 6).receipt.source, "station");
assert.equal(at(2, 8).receipt.min, 0);
assert.equal(at(2, 11).sessions.koko.saw.route, 2);
for (const [i, events] of [
  [0, path(["seen", true])],
  [2, path("pack", "pack")],
  [2, path("pack", "handoff", ["guest", "michi"], "restore")],
  [1, path("copy")],
  [0, path("forward")],
  [0, [["read", "spoof"]]],
])
  assert.equal(replay(i, events), null);
assert.equal(
  replay(2, [...routes[2].slice(0, 5), ["book", "ribbon"], ["forward", null]]),
  null,
);
assert.equal(replay(0, Array(101).fill(["read", null])), null);

const tape = ["stub", "label", "label", "poem", "route"],
  oldRule = { label: false, stub: false },
  rule = { label: true, stub: true };
const proof = { rule, oldRule, tape, oldTape: ["stub"] };
for (const p of [
  oldRule,
  { label: true, stub: false },
  { label: false, stub: true },
  rule,
]) {
  const rows = regatta(p);
  assert.equal(rows.length, 24);
  assert(rows.every((x) => x.complete));
  assert.equal(new Set(rows.map((x) => x.order.join())).size, 24);
  const okay = rows.filter((x) => !x.errors.length).length;
  assert.equal(okay, p.label && p.stub ? 24 : p.stub ? 12 : p.label ? 8 : 4);
}
const run = unload(rule, tape);
assert.deepEqual(run.frames[3].pending, ["stub", "label"]);
assert.deepEqual(run.frames[3].visible, ["poem"]);
assert.deepEqual(run.frames[4].released, ["route", "label", "stub"]);
assert.deepEqual(run.frames[2].released, []);
assert(verifiedDock(proof));
assert(!verifiedDock({ ...proof, oldTape: ["poem"] }));
assert(!verifiedDock({ ...proof, tape: ["stub", "label", "poem", "route"] }));
assert(
  !verifiedDock({ ...proof, tape: ["route", "label", "stub", "poem", "poem"] }),
);
assert.equal(ticket(rule, tape, routes, proof).heron, proof);
assert.equal(ticket(rule, tape, [routes[1], routes[2]], proof).heron, null);
console.log(
  "PASS three witnessed crossings, scoped resume, lag, costs, dependency policies, pending and duplicate packets, and contiguous earned rewards.",
);
