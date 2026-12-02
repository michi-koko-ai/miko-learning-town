import assert from "node:assert/strict";
import fs from "node:fs";
import {
  act,
  beds,
  frost,
  mothGarden,
  opening,
  replay,
  retention,
} from "../dist/asagao-engine.mjs";

const recorded = JSON.parse(
  fs.readFileSync(new URL("../dist/asagao-runs.json", import.meta.url)),
);
for (const row of recorded.rows) {
  for (const edition of ["paper", "pinned"])
    assert.ok(
      Math.abs(retention(edition, row.age, row.strength) - row[edition]) <
        1e-14,
    );
}
assert.equal(recorded.rows.length, 21);
const events = [
  ["plant"],
  ["skip"],
  ["shake"],
  ["rewind"],
  ["recall"],
  ["shake"],
  ["west"],
  ["open"],
  ["west"],
  ["east"],
];
const guide = replay(events);
assert.equal(guide.step, "trial");
assert.equal(guide.strength, 2);
assert.equal(replay(events.slice(0, 3)).step, "wilt");
assert.equal(replay(events.slice(0, 7)).step, "order");
assert.equal(replay(events.slice(0, 9)).step, "deliver");
assert.equal(replay([["east"], ["moth-night"]]).step, opening().step);
assert.equal(act(guide, "moth-night").mothDay, 0);
assert.equal(frost("paper", 0, 1, 99).kept, true);
assert.throws(() => retention("other", 1, 1));
assert.throws(() => frost("paper", 2, 1, 100));
const witnesses = new Set(recorded.witnesses.map((pair) => pair.join("/")));
const found = [];
for (let age = 0; age <= 6; age++) {
  for (let ticket = 0; ticket <= 99; ticket++) {
    const round = act(act(guide, "age", age), "weather", ticket);
    const result = beds(age, ticket);
    const isWitness = witnesses.has([age, ticket].join("/"));
    const same = result[0].every((cell, j) => cell.kept === result[1][j].kept);
    const wanted = isWitness ? "reverse" : same ? "same" : "neither";
    for (const guess of ["reverse", "same", "neither"]) {
      const after = act(round, "predict", guess);
      assert.equal(after.report.correct, guess === wanted);
      assert.equal(after.won, guess === "reverse" && isWitness);
    }
    if (isWitness) found.push([age, ticket]);
  }
}
assert.deepEqual(found, recorded.witnesses);
assert.equal(found.length, 100);
const mirror = act(act(guide, "age", 2), "predict", "reverse");
assert.equal(mirror.won, true);
assert.equal(act(mirror, "moth-judge", "final-only").mothPin, false);
let trip = mirror;
for (let day = 1; day <= 3; day++) trip = act(trip, "moth-night");
assert.equal(act(trip, "moth-night").mothDay, 3);
assert.equal(act(trip, "moth-judge", "both").mothPin, false);
assert.equal(act(trip, "moth-judge", "final-only").mothPin, true);
assert.deepEqual(
  mothGarden(3).map(({ chance, ...rest }) => rest),
  recorded.moth,
);
console.log(
  "PASS both policies match the 21 Python rows, all 2,100 predictions across 700 gardens, 100 opposite-bloom tickets, three flight rows and reward gates.",
);
