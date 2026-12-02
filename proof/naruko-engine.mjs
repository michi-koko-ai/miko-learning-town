import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  routes,
  rules,
  fire,
  key,
  atBeat,
  workshop,
  board,
  stamps,
  commissions,
  outcome,
  review,
  raceJobs,
  raceRun,
} from "../dist/examples/naruko.mjs";
const grid = JSON.parse(
  readFileSync(new URL("../dist/examples/naruko-sdk.json", import.meta.url)),
);
assert.equal(grid.sdk, "0.26.1");
const seen = new Set();
for (const route of routes)
  for (let outer = 1; outer <= 4; outer++)
    for (let inner = 1; inner <= 4; inner++)
      for (const rule of rules) {
        const c = { route, outer, inner, rule },
          k = key(c),
          r = fire(c);
        seen.add(k);
        assert.deepEqual(r, grid.records[k], k);
        for (let beat = 0; beat <= r.events.length; beat++) {
          const view = atBeat(c, r, beat),
            prefix = r.events.slice(0, beat);
          assert.equal(view.bells, Number(prefix.includes("cast")));
          assert.equal(
            view.outer + view.inner,
            prefix.filter((e) => e.startsWith("turn ")).length,
          );
          assert.ok(view.outer <= outer && view.inner <= inner);
          if (route === "baton") assert.equal(view.inner, 0);
        }
      }
assert.equal(seen.size, 80);
assert.equal(Object.keys(grid.records).length, 80);
for (const r of routes)
  for (const n of [1, 2, 3, 4])
    assert.deepEqual(raceRun(r, n), grid.purses[r + "/" + n]);
assert.equal(Object.keys(grid.purses).length, 8);
assert.deepEqual(raceRun("box", 3).bells, ["K1"]);
assert.equal(raceRun("box", 3).signer, null);
assert.equal(raceRun("box", 4).signer, "Michi");
assert.deepEqual(
  stamps.map((s) => board("baton")[s]),
  ["outer", "off", "tool", "tool", "tool", "outer", "off"],
);
assert.deepEqual(
  stamps.map((s) => board("box")[s]),
  ["outer", "inner", "tool", "tool", "tool", "inner", "outer"],
);
for (const coins of [-1, 0, 5, 1.5])
  assert.throws(() => raceRun("baton", coins));
assert.throws(() => fire({ ...workshop("box"), outer: 0 }));
const journal = {
  version: 1,
  orders: routes.map((route) => ({ route, run: fire(workshop(route)) })),
  boards: routes.map(board),
  cases: commissions.map(({ config }) => {
    const run = fire(config);
    return { config, run, prediction: outcome(run) };
  }),
  race: raceJobs.map(([route, coins]) => ({
    route,
    coins,
    run: raceRun(route, coins),
  })),
};
assert.match(review(journal), /Verified/);
for (const tamper of [
  (j) => (j.orders[0].run.signer = "Michi"),
  (j) => (j.boards[0]["intake Koko"] = "outer"),
  (j) => j.cases[0].run.bells.pop(),
  (j) => (j.cases[1].prediction.status = "turn cap"),
  (j) => (j.race[1].coins = 4),
]) {
  const copy = structuredClone(journal);
  tamper(copy);
  assert.throws(() => review(copy));
}
console.log(
  "PASS 128 route settings, 80 distinct SDK records, eight shared purses, every event cursor, two stamp boards and five rejected journal edits.",
);
