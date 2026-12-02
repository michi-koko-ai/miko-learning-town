import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  bridges,
  has,
  idsOf,
  neighbors,
  flood,
  inspect,
  relight,
  tool,
  jobs,
  journalOk,
  goodRepair,
  goodTrail,
  goodTrip,
} from "../dist/examples/chidori.mjs";
const atlas = JSON.parse(
  readFileSync(new URL("../dist/examples/chidori-atlas.json", import.meta.url)),
);
let changes = 0,
  errors = 0,
  decisions = 0;
function record(t) {
  const r = inspect(t.before, t.after);
  const seq = [];
  let lit = r.survivors;
  while (lit !== r.root) {
    const next = idsOf(neighbors(lit, t.after) & ~lit);
    assert.ok(next.length);
    seq.push(...next);
    for (const k of next) lit |= 1 << k;
  }
  return {
    before: t.before,
    after: t.after,
    target: t.target,
    suspect: r.suspect,
    relit: seq,
    tool: tool(lit, t.target),
  };
}
for (let before = 0; before < 128; before++) {
  assert.equal(flood(1, before).lit, atlas.grounded[before]);
  for (let after = 0; after < 128; after++) {
    if (after & ~before) continue;
    const r = inspect(before, after);
    assert.equal(r.root, atlas.grounded[after]);
    assert.equal(r.old, atlas.grounded[before]);
    assert.equal(r.old & r.suspect, r.suspect);
    if (r.neighbor !== r.root) errors++;
    changes++;
    for (let target = 0; target < 6; target++) {
      const j = record({ before, after, target });
      assert.ok(goodRepair(j));
      assert.equal(
        j.tool,
        has(atlas.grounded[after], target) ? "dispatch" : "hold",
      );
      decisions++;
    }
  }
}
assert.equal(changes, 2187);
assert.equal(errors, 117);
assert.equal(changes, atlas.changes);
assert.equal(errors, atlas.unsupported);
const studio = record({ before: 95, after: 94, target: 4 });
const j = {
  format: "chidori-tides-1",
  walks: [
    { trail: [0, 1, 3, 4, 5], tool: "dispatch" },
    { trail: [0, 2, 3, 4, 5], tool: "dispatch" },
    { trail: [0], tool: "hold" },
  ],
  labs: [
    { after: 63, lenses: ["old", "neighbor"], witness: 5 },
    { after: 115, lenses: ["neighbor", "root"], witness: 3 },
    { after: 123, lenses: ["root"], witness: 2 },
  ],
  repairs: jobs.map(record),
  studio,
  trip: { trail: [0, 2, 3, 4], tool: "dispatch" },
};
assert.ok(journalOk(j));
assert.ok(goodTrip(j.trip, studio));
assert.equal(goodTrail([0, 0], 127), false);
assert.equal(relight(1, [5], 127), null);
for (const alter of [
  (r) => r.walks[1].trail.splice(1, 1, 1),
  (r) => (r.labs[1].witness = 4),
  (r) => (r.repairs[0].suspect = 0),
  (r) => (r.repairs[1].tool = "dispatch"),
  (r) => r.studio.relit.reverse(),
  (r) => r.trip.trail.pop(),
]) {
  const bad = structuredClone(j);
  alter(bad);
  assert.equal(journalOk(bad), false);
}
console.log(
  "PASS",
  atlas.grounded.length,
  "SQLite maps,",
  changes,
  "tides,",
  decisions,
  "destination receipts, 117 unsupported neighbor maps and six altered journals.",
);
