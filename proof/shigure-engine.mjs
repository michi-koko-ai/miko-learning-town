import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  audit,
  defaults,
  frameParts,
  initial,
  melody,
  play,
  policies,
  readFrame,
} from "../dist/shigure-engine.mjs";
import { move, startCase } from "../dist/picnic-bench.mjs";

for (const [day, destination] of ["bookshop", "ferry", "askBaker"].entries()) {
  let s = startCase(day);
  for (const [right, wrong] of [
    ["match", "nice"],
    ["propose", "guess"],
    ["scope", "all"],
    ["run", "draft"],
    ["save", "empty"],
    [destination, destination === "ferry" ? "bookshop" : "ferry"],
    [day === 2 ? "handoff" : "close", day === 2 ? "close" : "handoff"],
  ]) {
    assert.equal(move(s, wrong).state, s);
    s = move(s, right).state;
  }
  assert.equal(s.stage, 7);
  assert.ok(
    s.receipt.includes(
      day === 2 ? "unknown" : destination === "ferry" ? "Ferry" : "Bookshop",
    ),
  );
}
assert.equal(frameParts(1)[0].at(-1), 0xe9);
assert.equal(readFrame(1, 1).event, null);
assert.ok(!readFrame(1, 1).text.includes("�"));
assert.ok(readFrame(1, 2).text.includes("雨"));
assert.equal(readFrame(1, 2).event, null);
assert.deepEqual(readFrame(1, 3).event, { id: 1, name: "bell", label: "雨" });

function finishStage(s) {
  while (s.phase !== "end") {
    if (s.phase === "feed") s = play(s, "pull");
    else if (s.phase === "ready") s = play(s, melody[s.next - 1]);
    else throw Error(s.phase);
  }
  return s;
}
assert.equal(finishStage(initial("ribbon")).status, "charm");
for (const [name, cursor, expected] of [
  ["wire", "received", "charm"],
  ["gap", "received", "retry"],
  ["gap", "applied", "charm"],
  ["echo", "applied", "retry"],
]) {
  let s = play(initial(name), "storm");
  assert.equal(play(s, "pulse").phase, "resume");
  s = finishStage(play(s, cursor));
  assert.equal(s.sealed, true);
  assert.equal(s.status, expected);
}
const reconnect = (ch) => play(play(initial(ch), "storm"), "applied");
assert.equal(
  finishStage(play(play(reconnect("echo"), "pull"), "receipt")).status,
  "charm",
);
assert.equal(play(reconnect("archive"), "keeper").sealed, false);
assert.equal(finishStage(play(reconnect("archive"), "skip")).status, "retry");
const rows = JSON.parse(
  execFileSync(
    "python3",
    [
      fileURLToPath(
        new URL("../dist/examples/shigure_score.py", import.meta.url),
      ),
      "--all",
    ],
    { maxBuffer: 8e6, encoding: "utf8" },
  ),
);
let configs = [{}];
for (const [key, choices] of Object.entries(policies))
  configs = configs.flatMap((p) =>
    Object.keys(choices).map((v) => ({ ...p, [key]: v })),
  );
assert.equal(configs.length, 48);
assert.deepEqual(configs.map(audit), rows);
assert.deepEqual(audit(defaults).totals, {
  exact: 6,
  damaged: 2,
  handoff: 0,
  invalid: 0,
});
assert.equal(
  audit({ ...defaults, cursor: "applied", write: "atomic" }).totals.exact,
  8,
);
assert.deepEqual(
  audit({
    ...defaults,
    cursor: "applied",
    write: "atomic",
    repeat: "unique",
    retention: "short",
    gap: "handoff",
  }).totals,
  { exact: 2, damaged: 0, handoff: 6, invalid: 0 },
);
console.log(
  "PASS 3 lunchbox cases and 21 wrong-action checks, UTF-8/frame boundaries, five drum chapters, seal/score distinction, all 48 policies × 8 interruptions match reopened SQLite records.",
);
