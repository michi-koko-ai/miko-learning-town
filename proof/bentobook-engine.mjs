import assert from "node:assert/strict";
import { bells, recipe, runAgent } from "../dist/examples/bento_agent.mjs";
const full = {
  source: "register",
  memory: "revision",
  handoff: "envelope",
  key: "order",
};
const all = (parts) =>
  bells.flatMap((pair, l) => pair.map((_, b) => runAgent(parts, l, b)));
const snapshot = JSON.stringify(bells);
for (const handoff of ["envelope", "reference"]) {
  assert.ok(all({ ...full, handoff }).every((r) => r.passed));
  const two = runAgent({ ...full, handoff }, 3, 1);
  assert.deepEqual(
    two.parcels.map((p) => p.id),
    ["F31", "F32"],
  );
  assert.deepEqual(
    two.events.filter((e) => e.kind === "replay").map((e) => e.text),
    [
      "Returned existing receipt P1 for deliver/F31.",
      "Returned existing receipt P2 for deliver/F32.",
    ],
  );
}
const parcel = runAgent(full, 2),
  pointer = runAgent({ ...full, handoff: "reference" }, 2);
assert.ok(
  pointer.wireBytes < parcel.wireBytes && pointer.reads === parcel.reads + 1,
);
assert.deepEqual(pointer.parcels, parcel.parcels);
assert.deepEqual(runAgent(full, 0, 1).held, ["B18"]);
assert.equal(runAgent({ ...full, memory: "arrival" }, 1, 0).parcels.length, 0);
assert.equal(
  runAgent({ ...full, memory: "arrival" }, 1, 1).parcels[0].item,
  "peach",
);
assert.equal(runAgent({ ...full, handoff: "greeting" }, 2).parcels.length, 0);
assert.equal(runAgent({ ...full, key: "attempt" }, 3).parcels.length, 2);
assert.equal(runAgent({ ...full, key: "contents" }, 3, 0).passed, true);
const clash = runAgent({ ...full, key: "contents" }, 3, 1);
assert.equal(clash.passed, false);
assert.equal(clash.parcels.length, 1);
assert.ok(clash.events.some((e) => e.kind === "conflict"));
let designs = 0,
  working = 0;
for (const source of ["poster", "register"])
  for (const memory of ["slip", "arrival", "revision"])
    for (const handoff of ["greeting", "envelope", "reference"])
      for (const key of ["attempt", "contents", "order"]) {
        const r = all({ source, memory, handoff, key });
        designs++;
        if (r.every((x) => x.passed)) working++;
      }
assert.equal(designs, 54);
assert.equal(working, 2);
assert.equal(all(recipe).filter((x) => x.passed).length, 0);
assert.equal(JSON.stringify(bells), snapshot);
console.log(
  "PASS 54 configurations, 432 scenario runs, two successful designs; held order, scoped resume, late stale revision, handoff byte/read trade-off, lost receipt and genuine second delivery.",
);
