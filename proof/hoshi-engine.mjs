import assert from "node:assert/strict";
import {
  nights,
  start,
  restore,
  atBeat,
  commit,
  scoreRun,
  judge,
  summarize,
  audit,
  totals,
} from "../dist/hoshi-engine.mjs";
for (const [n, night] of nights.entries()) {
  let r = start(n);
  assert.equal(commit(r), false);
  for (const [i, s] of night.scenes.entries()) {
    r.sweet = s.sweet;
    r.selected = [...s.due];
    assert.deepEqual(restore(r), r);
    assert.ok(commit(r));
    r = restore(r);
    assert.equal(scoreRun(r), i === night.scenes.length - 1);
  }
  assert.equal(commit(r), false);
  assert.equal(summarize(night, r.moves).packed, night.scenes.length);
}
assert.deepEqual(atBeat(nights[2], 0), { pier: "Willow", cancelled: false });
assert.deepEqual(atBeat(nights[2], 2), { pier: "Plum", cancelled: true });
assert.deepEqual(judge(nights[1], 2, "moon", ["ferry"]), {
  packed: false,
  hit: ["ferry"],
  falseAlarm: [],
  miss: ["box"],
});
assert.deepEqual(judge(nights[0], 3, "star", ["ferry"]).falseAlarm, ["ferry"]);
assert.deepEqual(
  restore({
    n: 0,
    moves: [
      { sweet: "star", chosen: ["box", "ferry", "ferry"] },
      { sweet: "nope" },
    ],
    selected: ["huh"],
  }),
  {
    n: 0,
    moves: [{ sweet: "star", chosen: ["ferry"] }],
    sweet: null,
    selected: [],
  },
);
let winners = 0;
for (const wake of ["chat", "feed", "both"])
  for (const cue of ["word", "exact"])
    for (const memory of ["first", "live"]) {
      const r = audit({ wake, cue, memory }),
        g = totals(r);
      assert.equal(r.length, 3);
      assert.equal(r.flatMap((x) => x.rows).length, 13);
      assert.equal(g.hit + g.miss, 4);
      if (!g.falseAlarm && !g.miss) {
        winners++;
        assert.deepEqual([wake, cue, memory], ["both", "exact", "live"]);
      }
    }
assert.equal(winners, 1);
assert.deepEqual(
  totals(audit({ wake: "feed", cue: "exact", memory: "live" })),
  { hit: 3, miss: 1, falseAlarm: 0 },
);
assert.deepEqual(
  totals(audit({ wake: "both", cue: "word", memory: "first" })),
  { hit: 4, miss: 0, falseAlarm: 7 },
);
console.log(
  "PASS · three manual shifts, double cue, poster and duplicate suppression, amendment and cancellation, partial move restoration and all 12 watcher policies on 13 bells.",
);
