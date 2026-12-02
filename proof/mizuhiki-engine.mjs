import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  configs,
  first,
  last,
  desk,
  atlas,
  shift,
  audit,
  seal,
  follow,
  repairOk,
  review,
} from "../dist/examples/mizuhiki.mjs";
const native = JSON.parse(
  readFileSync(
    new URL("../dist/examples/mizuhiki-native.json", import.meta.url),
  ),
);
const reachable = [6, 5, 10, 6];
let transitions = 0;
for (const [i, key] of configs.entries()) {
  const a = atlas(key);
  assert.deepEqual(a, native.nets[key]);
  assert.equal(Object.keys(a.moves).length, reachable[i]);
  transitions += Object.values(a.moves).reduce(
    (n, m) => n + Object.keys(m).length,
    0,
  );
  assert.deepEqual(shift(key), native.shifts[key]);
  assert.deepEqual(
    [a.finish_from_all, a.proper, a.dead],
    [
      [true, true, []],
      [false, true, ["wrap"]],
      [false, false, []],
      [true, true, []],
    ][i],
  );
}
for (let c = 0; c < 4; c++)
  for (let t = 0; t < 4; t++)
    for (const r of ["any", "same"])
      assert.deepEqual(
        seal(r, c, t).offered,
        native.pairs[c + "/" + t + "/" + r],
      );
assert.equal(seal("any", 1, 2).unsafe, 7);
assert.equal(seal("ume", 2, 2).missed, 4);
assert.equal(seal("same", 3, 3).missed, 0);
assert.deepEqual(audit("both/each").frames.at(-1).receipts, [
  ["tag"],
  ["cord", "tag"],
]);
assert.equal(audit("one/all").count, 0);
assert.equal(audit("one/each").contract, false);
const deskLog = [
  "cord/ume",
  "tag/sora",
  "hold/ume/sora",
  "tag/ume",
  "cord/sora",
  "wrap/sora/sora",
  "wrap/ume/ume",
];
const d = desk(deskLog);
assert.ok(d.complete);
assert.deepEqual(d.delivered, ["sora", "ume"]);
assert.deepEqual(d.cord, []);
assert.deepEqual(d.tag, []);
assert.throws(() => desk(["cord/ume", "tag/sora", "wrap/ume/sora"]));
assert.throws(() => desk(["cord/ume", "cord/ume"]));
const full = ["fork", "tie", "label", "wrap"],
  redFirst = ["fork", "label", "tie", "wrap"];
assert.equal(follow("both/all", full), last);
assert.equal(follow("both/all", redFirst), last);
assert.equal(follow("one/all", []), first);
assert.throws(() => follow("one/all", ["wrap"]));
const repairs = [
  { fault: ["send_tag", "label"], repair: full },
  { fault: ["fork", "tie", "post_cord"], repair: redFirst },
];
assert.ok(repairs.every(repairOk));
const journal = {
  version: 1,
  desk: deskLog,
  delivered: d.delivered,
  repairs,
  audits: configs.map(audit),
  seals: [seal("any", 1, 2), seal("ume", 2, 2), seal("same", 3, 3)],
};
assert.match(review(journal), /Verified/);
for (const change of [
  (j) => (j.desk[6] = "wrap/ume/sora"),
  (j) => (j.repairs[0].fault = []),
  (j) => j.repairs[1].repair.pop(),
  (j) => j.audits[2].frames.at(-1).receipts.shift(),
  (j) => (j.seals[1].missed = 0),
]) {
  const copy = structuredClone(journal);
  change(copy);
  assert.throws(() => review(copy));
}
console.log(
  "PASS 27 reachable markings, " +
    transitions +
    " native transitions, 32 guest-tray comparisons, four LangGraph histories, 48 seal tests and five rejected journal edits.",
);
