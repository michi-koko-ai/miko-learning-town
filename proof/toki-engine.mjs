import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import {
  events,
  desks,
  masks,
  offsets,
  challenges,
  vectors,
  relation,
  stamp,
  validOrder,
  wall,
} from "../dist/examples/toki.mjs";
const python = process.env.TOKI_PYTHON || "python3";
const recorded = JSON.parse(fs.readFileSync("dist/toki-fixtures.json", "utf8"));
const fresh = JSON.parse(
  execFileSync(python, ["dist/examples/toki-check.py"], { encoding: "utf8" }),
);
assert.deepEqual(fresh.versions, recorded.versions);
for (const bundle of [recorded, fresh]) {
  for (let n = 0; n < 16; n++) {
    const w = bundle.wires[n],
      by = Object.fromEntries(w.spans.map((s) => [s.name, s]));
    assert.equal(w.parent, n & 1 ? "question" : null);
    assert.equal(by.stock.parent, n & 1 ? by.question.id : null);
    assert.equal(by.question.trace === by.stock.trace, !!(n & 1));
    if (n & 1) assert.equal(w.carrier.split("-")[2], by.question.id);
    else assert.equal(w.carrier, null);
    const names = ["stock", "purse", "weather"].filter((_, i) => n & (2 << i));
    assert.deepEqual(w.links, names);
    assert.deepEqual(
      by.answer.links,
      names.map((s) => by[s].id),
    );
  }
  for (const [key, answer] of [
    ["stocked", "Offer plum"],
    ["empty", "Hold order"],
  ]) {
    const run = bundle[key],
      by = new Map(run.spans.map((s) => [s.id, s]));
    assert.equal(run.final, answer);
    assert.deepEqual(run.spans.find((s) => s.name === "read_tray").result, {
      price: 2,
      stock: key === "stocked" ? 1 : 0,
    });
    assert.deepEqual(run.spans.find((s) => s.name === "read_purse").result, {
      coins: 2,
    });
    assert.equal(new Set(run.spans.map((s) => s.trace)).size, 1);
    function owner(s) {
      let a = by.get(s.parent);
      while (a && a.kind !== "agent") a = by.get(a.parent);
      return a?.name;
    }
    assert.deepEqual(
      run.spans
        .filter((s) => s.kind === "function")
        .map((s) => [s.name, owner(s)]),
      [
        ["read_purse", "Michi"],
        ["read_tray", "Koko"],
      ],
    );
    assert.deepEqual(
      run.spans
        .filter((s) => s.kind === "handoff")
        .map((s) => [owner(s), s.target]),
      [["Michi", "Koko"]],
    );
  }
}
const complete = [];
function extend(prefix) {
  if (prefix.length === 7) {
    complete.push(prefix);
    return;
  }
  for (const e of events) if (stamp(prefix, e.id)) extend([...prefix, e.id]);
}
extend([]);
assert.equal(complete.length, 3);
assert.equal(validOrder(["K1", "K2"]), false);
assert.equal(validOrder(["constructor"]), false);
assert.ok(complete.every(validOrder));
const v = vectors(),
  pairs = [];
for (const a of events)
  for (const b of events)
    if (a !== b)
      for (const mask of masks) {
        const got = relation(a.id, b.id, mask);
        pairs.push([a.id, b.id, mask, got]);
        if (mask === "none") {
          const order = complete.map((s) => s.indexOf(a.id) < s.indexOf(b.id));
          assert.equal(
            got,
            order.every(Boolean)
              ? "before"
              : order.every((x) => !x)
                ? "after"
                : "concurrent",
          );
          assert.equal(
            got === "before",
            v[a.id].every((t, i) => t <= v[b.id][i]),
          );
        }
      }
for (const o of offsets) {
  assert.match(wall(events[1], o), /^\d\d:\d\d$/);
}
const script = `from runpy import run_path
import json,sys
api=run_path("dist/examples/toki-check.py")
data=json.load(sys.stdin)
for a,b,mask,result in data["pairs"]: assert api["verdict"](a,b,mask)==result
log=data["log"]
assert "7/7" in api["check"](log,data["sdk"])
for change in [{"evidence":{"tool":"read_purse","stocked":{"coins":2},"empty":{"coins":2}}},{"order":["K1","K2"]},{"observed":{"parent":None,"links":[]}},{"answers":["after"]},{"experiment":{"left":"K1","right":"M2","mask":"none","offset":0,"verdict":"before"}}]:
 try: api["check"]({**log,**change},data["sdk"])
 except ValueError: continue
 raise AssertionError("accepted an altered record")
`;
execFileSync(python, ["-c", script], {
  input: JSON.stringify({
    sdk: fresh,
    pairs,
    log: {
      format: "toki-loft/1",
      order: complete[0],
      answers: challenges.map((q) => relation(q.left, q.right, q.mask)),
      wiring: 7,
      evidence: {
        tool: "read_tray",
        stocked: { stock: 1, price: 2 },
        empty: { stock: 0, price: 2 },
      },
      observed: { parent: "question", links: ["stock", "purse"] },
    },
  }),
});
console.log(
  "PASS all 3 legal desk interleavings, 126 ordered pair/coverage cases, vector-clock comparisons, 16 OpenTelemetry captures and both real agent handoffs. Independent checker rejected five altered records.",
);
