import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  advance,
  initial,
  recordSkill,
  practice,
  mentor,
  mirror,
  lanterns,
  fields,
  any,
  pair,
  score,
} from "../dist/echoden-engine.mjs";
const wrong = advance(mentor, initial(mentor), "ring");
assert.equal(wrong.status, "startled");
assert.equal(recordSkill(wrong), null);
assert.equal(advance(mentor, wrong, "wind"), wrong);
const trained = advance(
  mentor,
  advance(mentor, initial(mentor), "wind"),
  "ring",
);
const skill = recordSkill(trained);
assert.deepEqual(skill, { source: "Kinako", actions: ["wind", "ring"] });
const broad = score(practice, skill, any);
assert.deepEqual(
  broad.pairs.map((p) => p.change),
  ["Rescue", "Setback", "Setback", "Rescue"],
);
assert.deepEqual(
  [broad.off, broad.on, broad.rescues, broad.setbacks],
  [2, 2, 2, 2],
);
const crest = { ...any, crest: "Sun" };
const strict = { ...crest, echo: "Clear" };
assert.equal(score(practice, skill, crest).on, 4);
assert.equal(pair(mirror, skill, crest).change, "Setback");
assert.equal(pair(mirror, skill, strict).change, "Tie");
const exam = score(lanterns, skill, strict);
assert.deepEqual(
  [exam.off, exam.on, exam.rescues, exam.setbacks],
  [3, 4, 1, 0],
);
for (const coat of ["Any", ...fields.coat])
  for (const crest of ["Any", ...fields.crest])
    for (const echo of ["Any", ...fields.echo]) {
      for (const p of score([...practice, mirror, ...lanterns], skill, {
        coat,
        crest,
        echo,
      }).pairs) {
        for (const trace of [p.on, p.off]) {
          assert.ok(trace.events.length <= p.room.beats);
          assert.equal(trace.left + trace.events.length, p.room.beats);
          assert.equal(trace.status === "settled", trace.position === 2);
        }
      }
    }
for (const beats of [1, 2, 3, 4]) {
  const p = pair({ ...lanterns.at(-1), beats }, skill, strict);
  assert.equal(p.off.status, beats >= 3 ? "settled" : "timeout");
  assert.equal(p.off.left, Math.max(0, beats - 3));
  assert.deepEqual(p.off, p.on);
}
const cli = new URL("../dist/echoden-engine.mjs", import.meta.url);
for (const [args, summary] of [
  [[], "3/5 · Skill book 4/5"],
  [["--fog-beats", "3"], "4/5 · Skill book 5/5"],
])
  assert.ok(
    execFileSync(process.execPath, [cli.pathname, ...args], {
      encoding: "utf8",
    }).includes(summary),
  );
console.log(
  "PASS learned actions, terminal states, all 27 recall rules on ten rooms, three-way paired outcomes, four budget interventions and CLI parity.",
);
