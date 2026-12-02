import assert from "node:assert/strict";
import { start, act, replay, mastered } from "./engine.mjs";
const pair = ["propose", "dispatch"];
const records = {
  first: ["delegate", ...pair, ...pair, ...pair, ...pair, "ring"],
  mist: [
    "delegate",
    ...pair,
    ...pair,
    "propose",
    "ask",
    ...pair,
    ...pair,
    "ring",
  ],
  echo: [
    "delegate",
    ...pair,
    ...pair,
    ...pair,
    "propose",
    "dispatch",
    "take",
    "drive:fork",
    "drive:lower",
    "drive:bloom",
    "ring",
  ],
};
for (const [id, commands] of Object.entries(records)) {
  const state = replay(id, commands);
  assert(mastered(state), id);
  console.log(id, state.place, state.steps, state.log.at(-1).msg);
}
const held = replay("echo", records.echo);
assert(held.blockedStale);
const withdrew = replay(
  "echo",
  records.echo.filter((_, i) => i !== 8),
);
assert(withdrew.withdrewStale && mastered(withdrew));
const unknown = start("mist");
for (const c of ["delegate", ...pair, ...pair, "propose"]) act(unknown, c);
assert.equal(unknown.pending, null);
assert.match(unknown.log.at(-1).msg, /diverge/);
const guessed = replay(
  "mist",
  ["delegate", ...pair, ...pair, ...pair, ...pair, "ring"],
  "guess",
);
assert.equal(guessed.mistakenDrops, 1);
assert(!mastered(guessed));
const manual = start("first");
act(manual, "propose");
act(manual, "dispatch");
assert.equal(manual.place, "depot");
act(manual, "drive:moon");
assert.equal(manual.place, "depot");
console.log(
  "PASS manual ownership, track adjacency, unresolved fork, mistaken drop, revision check and withdrawal.",
);
