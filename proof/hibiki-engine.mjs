import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  scores,
  openers,
  keys,
  jobs,
  cards,
  cadences,
  perform,
  setRecord,
  groups,
  spool,
  spoolOk,
  fold,
  run,
  runScore,
  forecast,
  review,
  unique,
  synth,
  wav,
  sampleRate,
  beatSeconds,
} from "../dist/examples/hibiki.mjs";
const native = JSON.parse(
  readFileSync(new URL("../dist/examples/hibiki-native.json", import.meta.url)),
);
assert.deepEqual([native.langgraph, native.sqlite_saver], ["1.2.24", "3.1.3"]);
let frames = 0;
for (const k of keys) {
  const r = run(k);
  assert.deepEqual(r, native.cases[k], k);
  frames += r.frames.length;
}
assert.equal(keys.length, 27);
assert.equal(frames, 117);
const ids = [1, 2, 1];
assert.deepEqual(run("echo/batch/100").stage, {
  tool: "check_tickets",
  played: [],
});
assert.deepEqual(run("echo/batch/100").morning, {
  tool: "play_encore",
  played: [1, 2],
});
assert.deepEqual(run("echo/batch/1").frames.at(-1).snapshot, ids);
assert.deepEqual(run("parade/seen/2").frames.at(-1).writes, [3]);
let tapes = 0,
  partitions = 0;
function explore(actions) {
  if (actions.length) {
    const { deliveries, notes } = perform(actions);
    tapes++;
    for (let mask = 0; mask < 2 ** (actions.length - 1); mask++) {
      const chunks = groups(deliveries, mask);
      partitions++;
      assert.deepEqual(chunks.flat(), deliveries);
      for (const rule of ["append", "seen"]) {
        const result = chunks.reduce((a, b) => fold(rule, a, b), []);
        assert.deepEqual(result, fold(rule, [], deliveries));
        if (rule === "seen") assert.equal(result.length, notes.length);
      }
    }
    for (const cadence of cadences) {
      const final = runScore(deliveries, "seen", cadence);
      assert.deepEqual(final.stage, final.morning);
      assert.deepEqual(final.morning.played, unique(deliveries));
    }
  }
  if (actions.length < 5)
    for (const note of actions.length ? ["don", "ka", "echo"] : ["don", "ka"])
      explore([...actions, note]);
}
explore([]);
assert.throws(() => perform(["echo"]));
assert.throws(() => perform(Array(17).fill("don")));
assert.throws(() => groups(ids, 4));
const record = {
  version: 1,
  sets: openers.map((a) => setRecord(a, perform(a).notes)),
  spools: cards.map(([p, r]) => spool(p, r, 1)),
  shifts: jobs.map((key) => ({
    key,
    prediction: forecast(run(key)),
    run: run(key),
  })),
  composition: ["ka", "don", "echo", "ka"],
  studio: {
    rule: "batch",
    cadence: 100,
    run: runScore([1, 2, 1, 3], "batch", 100),
  },
};
assert.ok(record.spools.every(spoolOk));
assert.match(review(record), /Verified/);
for (const change of [
  (j) => j.sets[0].deliveries.pop(),
  (j) => (j.spools[0].mask = 0),
  (j) => (j.shifts[0].run.morning.tool = "check_tickets"),
  (j) => j.studio.run.frames.at(-1).recovered.pop(),
  (j) => (j.composition[0] = "echo"),
]) {
  const copy = structuredClone(record);
  change(copy);
  assert.throws(() => review(copy));
}
const sound = synth(["don", "ka", "don"]),
  samples = Math.round(sampleRate * beatSeconds),
  file = Buffer.from(wav(["don", "ka", "don"]));
assert.equal(sound.length, 3 * samples);
assert.equal(file.subarray(0, 4).toString(), "RIFF");
assert.equal(file.readUInt32LE(24), sampleRate);
assert.equal(file.readUInt32LE(40), sound.length * 2);
assert.equal(file.length, 44 + sound.length * 2);
for (let i = 0; i < sound.length; i++) {
  assert.ok(Math.abs(sound[i]) <= 1);
  assert.equal(file.readInt16LE(44 + 2 * i), Math.round(32767 * sound[i]) || 0);
}
assert.ok(sound.some((x) => Math.abs(x) > 0.2));
assert.deepEqual(sound.slice(0, samples), sound.slice(2 * samples));
assert.notDeepEqual(sound.slice(0, samples), sound.slice(samples, 2 * samples));
console.log(
  "PASS 27 native sessions, " +
    frames +
    " checkpoints, " +
    tapes +
    " original tapes, " +
    partitions +
    " partitions, per-sample WAV correspondence and five tamper rejections.",
);
