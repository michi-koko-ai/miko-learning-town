import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  layouts,
  openBeds,
  runPolicy,
  tournament,
} from "../dist/examples/potting.mjs";
const expected = {
  clock: [
    [1, 1, 8],
    [1, 2, 8],
  ],
  leave: [
    [1, 1, 0],
    [1, 2, 0],
  ],
  clip: [
    [4, 4, 4],
    [2, 4, 2],
  ],
  finger: [
    [4, 4, 4],
    [4, 4, 4],
  ],
};
const source = fileURLToPath(
  new URL("../dist/examples/potting.mjs", import.meta.url),
);
const cli = JSON.parse(
  execFileSync(process.execPath, [source], { encoding: "utf8" }),
);
assert.equal(cli.length, 8);
for (const [policy, scores] of Object.entries(expected))
  for (const [i, frozen] of [false, true].entries()) {
    const { healthy, green, pours, runs } = tournament(policy, frozen);
    assert.deepEqual([healthy, green, pours], scores[i]);
    assert.equal(runs.length, 4);
    assert.deepEqual(
      cli.find(
        (r) => r.policy === policy && r.clip === (frozen ? "stuck" : "working"),
      ),
      { clip: frozen ? "stuck" : "working", policy, healthy, green, pours },
    );
  }
const env = openBeds([0, 1], true);
assert.equal(env.step(0, "clip").reading, 1);
assert.equal(env.step(0, "finger").reading, 0);
env.step(0, "water");
assert.equal(env.view().slips[0], null);
env.step(0, "water");
assert.equal(env.harvest().soil[0], 2);
env.step(0, "wick");
assert.equal(env.step(0, "finger").reading, 1);
const copied = env.view();
copied.slips[0].reading = 0;
copied.trail[0].reading = 0;
assert.equal(env.view().slips[0].reading, 1);
assert.equal(env.view().trail[0].reading, 1);
assert.throws(() => env.step(2, "water"));
assert.throws(() => runPolicy(layouts[0], "unknown"));
assert.throws(() => openBeds([4, 0]));
// Compare environment operations to a separate small transition table.
const next = { water: [1, 2, 2], wick: [0, 0, 1] };
let branches = 0;
for (const layout of layouts)
  for (const first of ["water", "wick", "clip", "finger"])
    for (const second of ["water", "wick", "clip", "finger"])
      for (const third of ["water", "wick", "clip", "finger"]) {
        const test = openBeds(layout, true);
        const soil = [...layout];
        const slips = [null, null];
        const actions = [first, second, third];
        actions.forEach((act, i) => {
          const n = i % 2;
          const item = test.step(n, act);
          if (next[act]) {
            soil[n] = next[act][soil[n]];
            slips[n] = null;
            assert.equal(item.reading, null);
          } else {
            const obs = n === 0 && act === "clip" ? 1 : soil[n];
            assert.equal(item.reading, obs);
            slips[n] = obs;
          }
          assert.deepEqual(test.harvest().soil, soil);
          assert.deepEqual(
            test.view().slips.map((s) => s?.reading ?? null),
            slips,
          );
          branches++;
        });
      }
assert.equal(branches, 768);
console.log(
  "PASS 768 transitions, eight four-morning policy experiments, independent soil outcomes, stale reading invalidation, copied observations and executable teaching kit.",
);
