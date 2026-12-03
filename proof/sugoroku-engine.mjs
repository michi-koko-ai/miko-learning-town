import assert from "node:assert/strict";
import fs from "node:fs";
import {
  squares,
  orders,
  nextStep,
  step,
  futureGoals,
  checkCopy,
  trainNotebook,
  lookupRoute,
  compare,
  races,
  succeeded,
} from "../dist/examples/sugoroku/routes.mjs";
const d = JSON.parse(
  fs.readFileSync(
    new URL("../dist/examples/sugoroku/training.json", import.meta.url),
  ),
);
assert.deepEqual(d.cells, squares);
assert.equal(d.records.length, 24);
function distances(start) {
  const frontier = [start],
    out = new Map([[start, 0]]);
  for (const s of frontier)
    for (let a = 0; a < 4; a++) {
      const t = step(s, a);
      if (!out.has(t)) {
        frontier.push(t);
        out.set(t, out.get(s) + 1);
      }
    }
  return out;
}
const eligible = squares.flatMap((s) =>
  [...distances(s)].filter(([, n]) => n >= 1 && n <= 6).map(([g]) => [s, g]),
);
assert.equal(eligible.length, 236);
for (const r of d.records)
  for (const key of ["original", "future"]) {
    assert.match(r[key].actions, /^[0123]{256}$/);
    assert.equal(r[key].eligible, eligible.length);
    assert.equal(
      eligible.filter(
        ([s, g]) => lookupRoute(r[key].actions, s, g).at(-1) === g,
      ).length,
      r[key].wins,
    );
  }
const fixture = d.records.find((r) => r.seed === 3 && r.episodes === 60);
assert.equal(fixture.updates, 1244);
assert.deepEqual(
  races.map((r) => compare(fixture, r.start, r.goal).outcome),
  ["future", "original"],
);
const trip = { start: 0, goal: 3, moves: [] };
for (const a of [1, 1, 1]) trip.moves.push(nextStep(trip, a));
const before = JSON.stringify(trip);
assert.deepEqual(futureGoals(trip, 1), [2, 3]);
assert.equal(checkCopy(orders[1], trip, 0, 2, 0), "");
assert.ok(checkCopy(orders[1], trip, 1, 1, 0));
assert.ok(checkCopy(orders[1], trip, 0, 2, 1));
assert.ok(checkCopy(orders[1], trip, 0, 1, 1));
assert.equal(JSON.stringify(trip), before);
let replayable = 0;
function visit(route) {
  if (succeeded(route)) {
    if (route.moves.some((m) => m.to === 18)) {
      replayable++;
      assert.equal(
        lookupRoute(trainNotebook(route, true), route.start, 18).at(-1),
        18,
      );
      assert.notEqual(
        lookupRoute(trainNotebook(route, false), route.start, 18).at(-1),
        18,
      );
    }
    return;
  }
  if (route.moves.length === 6) return;
  for (let a = 0; a < 4; a++)
    visit({ ...route, moves: [...route.moves, nextStep(route, a)] });
}
visit({ start: 9, goal: 17, moves: [] });
assert.ok(replayable > 0);
console.log(
  "PASS 48 exported policies × 236 eligible pairs; both opposite winners, 1,244 paired updates, future-goal constraints, immutable original and",
  replayable,
  "eligible player trajectories through the mailbox.",
);
