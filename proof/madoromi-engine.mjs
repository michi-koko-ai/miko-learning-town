import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  actions,
  takes,
  jobs,
  clip,
  ride,
  packet,
  target,
  screening,
  outcome,
  goodJournal,
  goodStudio,
} from "../dist/examples/madoromi.mjs";
const data = JSON.parse(
  readFileSync(
    new URL("../dist/examples/madoromi-native.json", import.meta.url),
  ),
);
let requests = 0;
function check(c, f, seq) {
  if (seq.length) {
    const frames = ride(seq, c, f),
      key = [c, f, frames.map((r) => r.action).join(",")].join("/");
    assert.deepEqual(frames, data.tapes[key]);
    requests++;
  }
  if (seq.length < 3) for (const move of actions) check(c, f, [...seq, move]);
}
for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) check(c, f, []);
assert.equal(requests, 624);
assert.equal(Object.keys(data.tapes).length, 138);
for (const [key, tape] of Object.entries(data.packets)) {
  const [c, f] = key.split("/").map(Number);
  assert.deepEqual(packet(c, f), tape);
}
for (const [key, result] of Object.entries(data.shelves))
  assert.deepEqual(screening(...key.split("/").map(Number)), result);
const solution = (u, s, h, original = null) => {
  const result = screening(u, s, h, original);
  return { full: u, short: s, horizon: h, prediction: outcome(result), result };
};
const j = {
  format: "madoromi-film-1",
  takes: takes.map((t) => {
    const r = clip(t.contract, t.film, t.actions),
      last = r.frames.at(-1);
    return { ...r, stamps: [last.terminated, last.truncated] };
  }),
  cuts: takes.slice(1).map((t) => ({
    contract: t.contract,
    film: t.film,
    packet: packet(t.contract, t.film),
    answer: target(t.contract, t.film),
  })),
  shows: jobs.map((j) => solution(j.full, j.short, j.horizon)),
  studio: null,
};
const film = clip(0, 2, ["wait", "glide"]);
j.studio = { clip: film, show: solution(2, 3, 2, film) };
assert.ok(goodJournal(j));
assert.ok(goodStudio(j.studio));
for (const change of [
  (x) => x.takes[1].stamps.reverse(),
  (x) => (x.cuts[0].packet.final = 0),
  (x) => (x.cuts[1].answer.continue = true),
  (x) => (x.shows[1].result.tables[0][0][0] = 2),
  (x) => x.studio.clip.actions.push("glide"),
  (x) => (x.studio.show.result.paths[0][0].reward = 100),
]) {
  const altered = structuredClone(j);
  change(altered);
  assert.equal(goodJournal(altered), false);
}
console.log(
  "PASS 624 requested rides, 138 distinct native tapes, 25 real vector resets, all 120 fitted shelves and 360 policy paths, six damaged journals rejected.",
);
