import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import {
  audit,
  protocols,
  respond,
  enumerate,
  compatible,
  alternatives,
  outcome,
  scoreBoard,
  nextQuestion,
} from "../dist/yoriai-engine.mjs";
const file = (name) =>
  fileURLToPath(new URL("../dist/examples/" + name, import.meta.url));
const { practice, audit: shows } = JSON.parse(
  fs.readFileSync(file("yoriai-shows.json")),
);
for (const s of [...practice, ...shows]) {
  const actual = enumerate(s.spec).find((w) =>
    w.values.every((v, i) => v === s.sealed[i]),
  );
  assert.equal(actual.answer, s.answer, s.id);
}
const [, three, echo, last] = practice;
const ask = (s, i, k) => respond(s.spec, i, k, s.sealed[s.spec.owners[i]]);
const votes = [0, 1, 2].map((i) => ask(three, i, "vote"));
assert.deepEqual(
  votes.map((m) => m.value),
  ["plum", "plum", "plum"],
);
assert.equal(compatible(three.spec, votes).length, 27);
const receipts = [0, 1, 2].map((i) => ask(three, i, "slip"));
assert.deepEqual(scoreBoard(three.spec, receipts), [4, 7, 0]);
assert.deepEqual(alternatives(compatible(three.spec, receipts)), ["reed"]);
const copies = [0, 1, 2].map((i) => ask(echo, i, "slip"));
assert.equal(outcome(scoreBoard(echo.spec, copies, true)), "plum");
assert.equal(outcome(scoreBoard(echo.spec, copies)), "reed");
assert.deepEqual(nextQuestion(last.spec, enumerate(last.spec)), {
  source: 1,
  depth: 1,
});
for (const venue of last.spec.tickets[1].options) {
  const message = respond(last.spec, 1, "slip", venue);
  assert.equal(alternatives(compatible(last.spec, [message])).length, 1);
}
const all = protocols.flatMap((m) =>
  [0, 1, 2, 3].map((b) => audit(shows, m, b)),
);
const native = JSON.parse(
  execFileSync("python3", [file("yoriai_council.py"), "--all"], {
    maxBuffer: 4e6,
  }),
);
assert.deepEqual(native, all);
assert.deepEqual(all.at(-1).counts, {
  right: 8,
  certified: 8,
  wrong: 0,
  deferred: 0,
  replies: 14,
});
console.log(
  "12 sealed show labels checked; 27 worlds survive three identical votes; duplicate slip flips a naive award; minimax covers both decisive answers.",
);
console.log(
  "Three JSON-lines Python scout processes per show matched the browser engine on all 128 show/protocol/budget runs.",
);
for (const m of protocols)
  console.log(m, JSON.stringify(audit(shows, m, 3).counts));
