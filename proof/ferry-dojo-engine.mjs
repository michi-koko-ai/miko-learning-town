import assert from "node:assert/strict";
import {
  teachers,
  guests,
  teach,
  fit,
  propose,
  apprentice,
  examples,
  report,
  won,
  filedTrips,
  mothBook,
} from "../dist/examples/ferry-dojo.mjs";
const sample = {
  morning: ["locate", "East", "ride"],
  closed: ["locate", "East", "closed"],
};
const full = { ...sample, moved: ["locate", "West", "save"] };
assert.deepEqual(
  examples(sample).map((r) => [r.observation, r.proposal]),
  [
    ["need a directory slip", "locate"],
    ["directory says East", "East"],
    ["open within budget", "ride"],
    ["need a directory slip", "locate"],
    ["directory says East", "East"],
    ["boarding closed", "closed"],
  ],
);
assert.deepEqual(
  filedTrips({
    morning: ["ride"],
    closed: "garbage",
    moved: [...full.moved, "clerk"],
  }),
  {},
);
assert.deepEqual(filedTrips({ morning: ["ride", "locate", "East", "ride"] }), {
  morning: ["ride", "locate", "East", "ride"],
});
assert.equal(examples(full).length, 9);
for (const [trips, focus, expected] of [
  [sample, "guest", 0],
  [sample, "slip", 1],
  [full, "guest", 0],
  [full, "slip", 4],
]) {
  const card = report(trips, focus);
  assert.equal(card.runs.filter((r) => r.status === "served").length, expected);
  for (const run of card.runs)
    assert.equal(run.turns.length, run.predictions.length);
}
const short = report(sample, "slip");
assert.deepEqual(
  short.runs.map((r) => r.predictions.at(-1).seen),
  [
    "open within budget",
    "open over budget",
    "directory says West",
    "directory says West",
  ],
);
const model = fit(examples(full), "slip");
const named = fit(examples(full), "guest");
let n = 0;
for (const guest of ["Moss", "Sun", "Star"])
  for (const pier of ["East", "West"])
    for (const printed of ["East", "West"])
      for (const open of [true, false])
        for (const price of [1, 3])
          for (const shift of [true, false]) {
            const ticket = {
              ...guests[0],
              guest,
              pier,
              printed,
              open,
              price,
              shift,
            };
            const run = apprentice(model, ticket);
            const other = pier === "East" ? "West" : "East";
            const expected = [
              ...(shift ? ["locate", pier, "locate", other] : ["locate", pier]),
              !open ? "closed" : price > 2 ? "save" : "ride",
            ];
            assert.deepEqual(
              run.state.turns.map((t) => t.proposal),
              expected,
            );
            assert.equal(run.state.status, "served");
            assert(run.predictions.every((x) => x.reason === "learned"));
            assert.equal(
              apprentice(named, ticket).predictions[0].reason,
              "unseen",
            );
            n++;
          }
const rows = teach(teachers[0], sample.morning).rows;
const tie = fit([...rows, { ...rows[2], proposal: "closed" }], "slip");
assert.equal(propose(tie, "Ume", "open within budget").reason, "tie");
const bad = report(
  { ...full, moved: ["locate", "West", "ride", "save"] },
  "slip",
);
assert.equal(bad.runs[1].predictions.at(-1).reason, "tie");
for (const [floor, patches, expected] of [
  [0, {}, 3],
  [0, { 8: "save" }, 4],
  [1, {}, 2],
  [1, { 0: "clerk" }, 2],
  [1, { 0: "clerk", 1: "clerk" }, 0],
  [1, { 7: "West" }, 3],
  [1, { 7: "West", 5: "closed" }, 4],
]) {
  const book = mothBook(floor, patches);
  assert.equal(book.runs.filter((r) => r.status === "served").length, expected);
}
const wrong = mothBook(1, {}).runs[2];
assert.equal(wrong.turns.length, 6);
assert.equal(wrong.status, "referred");
assert.equal(wrong.predictions.at(-1).seen, "directory says West");
assert.equal(won(mothBook(1, { 5: "closed" })), false);
assert.deepEqual(
  examples(full).map((r) => r.proposal),
  [
    "locate",
    "East",
    "ride",
    "locate",
    "East",
    "closed",
    "locate",
    "West",
    "save",
  ],
);
console.log(
  "PASS",
  n,
  "new ferry configurations with independent expected action sequences, both representations, exact training rows, missing coverage, tie handoff, corrupted and terminal saves, six-turn limit and both damaged books.",
);
