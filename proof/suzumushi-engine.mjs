import assert from "node:assert/strict";
import fs from "node:fs";
import {
  desk,
  fresh,
  key,
  presets,
  restore,
  ribbons,
  unlocked,
  validRecord,
  validRoute,
  winds,
} from "../dist/examples/suzumushi.mjs";
const book = JSON.parse(
  fs.readFileSync(
    new URL("../dist/examples/suzumushi-native.json", import.meta.url),
  ),
).shifts;
let configurations = 0,
  orders = 0,
  rejected = 0;
const all = [];
for (const wind of winds)
  for (const ribbon of Object.keys(ribbons))
    for (const catalog of [false, true])
      for (const gap of [false, true]) {
        const config = { wind, ribbon, catalog, gap },
          shift = book[key(config)];
        const changed = shift.firstCatalog.filter(
          (g) => shift.morning[g] !== shift.evening[g],
        );
        const live = changed.filter((g) => ribbons[ribbon].includes(g));
        if (catalog && shift.newCatalog.length > shift.firstCatalog.length)
          live.push("catalog");
        assert.deepEqual([...shift.heard].sort(), gap ? [] : live.sort());
        assert.deepEqual(
          [...shift.honored.resourceSubscriptions].sort(),
          [
            "town://clock/closing",
            ...ribbons[ribbon].map((g) => "town://notices/" + g),
          ].sort(),
        );
        let example;
        function walk(history) {
          const d = desk(shift, history);
          assert(d);
          if (d.done) {
            const record = {
              config,
              prediction: shift.heard,
              actions: history,
              receipts: d.receipts,
            };
            assert.equal(validRecord(book, record), true);
            assert.deepEqual(d.receipts, shift.evening);
            orders++;
            example ||= record;
            return;
          }
          if (!d.listed) walk([...history, ["list"]]);
          for (const g of d.known) {
            if (!d.read[g]) walk([...history, ["read", g]]);
            else if (!d.receipts[g])
              walk([...history, ["deliver", g, d.read[g]]]);
          }
        }
        walk([]);
        for (const edit of [
          (x) => x.prediction.push("moth"),
          (x) => x.actions.unshift(["deliver", "plum", "East Gate"]),
          (x) => x.actions.push(["read", "plum"]),
          (x) => {
            x.receipts.peach = "East Gate";
          },
        ]) {
          const bad = structuredClone(example);
          edit(bad);
          assert(!validRecord(book, bad));
          rejected++;
        }
        if (!shift.firstCatalog.includes("ink"))
          assert.equal(desk(shift, [["read", "ink"]]), null);
        const route = {
          ...fresh(config),
          started: true,
          listed: true,
          morning: ["plum"],
          evening: true,
          retied: gap,
          selected: "plum",
          prediction: shift.heard,
          actions: example.actions,
        };
        assert(validRoute(book, route, 2));
        assert(
          !validRoute(
            book,
            { ...route, retied: false, prediction: ["imagined"] },
            2,
          ),
        );
        all.push(example);
        configurations++;
      }
const completed = restore(book, {
  floor: 2,
  records: [null, ...all, all[0]],
  active: [{ started: true }],
});
assert.equal(completed.records.length, 48);
assert.equal(unlocked(completed.records), 2);
assert.deepEqual(completed.active[0], fresh(presets[0]));
assert.equal(restore(book, { floor: 2, records: [] }).floor, 0);
console.log(
  "PASS",
  configurations,
  "native wind/filter/stream combinations,",
  orders,
  "legal delivery histories,",
  rejected,
  "altered journals, validated recovery and floor unlocks.",
);
