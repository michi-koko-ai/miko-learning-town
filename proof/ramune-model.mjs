import assert from "node:assert/strict";
import {
  actions,
  advance,
  cases,
  checkSign,
  defaultWire,
  executeWire,
  labels,
  locations,
  readPlace,
  sameReceipts,
  start,
} from "../dist/examples/ramune-switchboard.mjs";
assert.ok(checkSign({ price: 3, fruit: "yuzu" }));
assert.equal(checkSign({ price: 4, fruit: "yuzu" }), false);
const target = { blue: "icebox", red: "pantry", moved: "cart", missing: null };
for (const blue of ["icebox", "pantry"])
  for (const red of ["icebox", "pantry"]) {
    const wire = { blue, red };
    for (const [key, home] of Object.entries(target)) {
      const r = executeWire(key, wire);
      assert.equal(r.status, wire[key] === home ? "found" : "handoff");
      assert.deepEqual(
        actions(r),
        key in wire ? ["desk", wire[key]] : ["desk"],
      );
      assert.ok(r.trace.every((t) => t.owner === "Route table"));
      assert.strictEqual(advance(r, "cart"), r);
    }
  }
let sequences = 0;
for (const key of Object.keys(cases))
  for (const a of locations)
    for (const b of locations)
      for (const c of locations) {
        const proposal = [a, b, c];
        let r = start(key, "scout"),
          used = [];
        for (const name of proposal) {
          const previous = r;
          r = advance(r, name);
          if (previous.status !== "open") {
            assert.strictEqual(r, previous);
            continue;
          }
          used.push(name);
        }
        const at = proposal.indexOf(target[key]);
        assert.deepEqual(
          actions(r),
          at < 0 ? proposal : proposal.slice(0, at + 1),
        );
        assert.equal(r.status, at < 0 ? "budget" : "found");
        assert.equal(r.left, 3 - used.length);
        assert.ok(r.trace.every((t) => t.owner === "Scout proposal"));
        assert.ok(Object.values(labels).length >= locations.length);
        sequences++;
      }
const pair = executeWire("blue", defaultWire);
const scout = advance(advance(start("blue", "scout"), "desk"), "icebox");
assert.ok(sameReceipts(pair, scout));
assert.ok(!sameReceipts(pair, executeWire("red", defaultWire)));
assert.notEqual(pair.trace[1].owner, scout.trace[1].owner);
assert.deepEqual(advance(start("moved", "scout"), "handoff").trace, []);
const first = start("missing", "scout");
assert.equal(advance(first, "invented"), first);
assert.equal(readPlace("missing", "cart").tag, "R50");
console.log(
  "PASS all sixteen code-table/ticket combinations and " +
    sequences +
    " three-proposal scout sequences, authorization, receipts, budget, terminal replay and identical observed traces with different decision owners.",
);
