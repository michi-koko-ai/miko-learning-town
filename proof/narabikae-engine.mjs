import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  boards,
  cards,
  cutoffs,
  blanks,
  letter,
  dispatch,
  candidates,
  decision,
  shift,
  validRule,
  verifyDossier,
  earned,
  replay,
} from "../dist/examples/narabikae.mjs";

const data = JSON.parse(
  await readFile(
    new URL("../dist/examples/narabikae-records.json", import.meta.url),
  ),
);
assert.equal(data.letters.length, 36);
assert.equal(data.words.length, 54);
assert.equal(data.revision, "422de227b90002f443a21a58b1087f6ee7632731");
for (const [rows, ids] of [
  [data.letters, [330, 389]],
  [data.words, [3695, 4319]],
]) {
  assert.equal(
    new Set(rows.map((r) => JSON.stringify([r.key, r.first, r.badge, r.few])))
      .size,
    rows.length,
  );
  for (const r of rows) {
    assert.deepEqual(r.ids, ids);
    assert.ok(r.tokens > 0 && Number.isInteger(r.tokens));
    assert.ok(r.mass.every((p) => p > 0 && p <= r.freeMass));
    assert.ok(r.mass[0] + r.mass[1] <= 1 && r.freeMass <= 1);
    assert.ok(Number.isInteger(r.freeId));
    assert.ok(typeof r.freeToken === "string");
  }
}
const practice = Object.entries(data.guests).filter(
  ([, g]) => g.expected && g.panel === "practice",
);
let correct = 0;
for (const [key, guest] of practice)
  for (const [i, card] of cards.entries()) {
    const r = letter(data, key, i);
    assert.equal(r.signs[0].tool, card.first);
    assert.equal(r.signs.find((s) => s.tool === "gate").badge, card.badge);
    assert.equal(r.choice, r.row.mass[0] >= r.row.mass[1] ? "A" : "B");
    assert.equal(r.signs.find((s) => s.badge === r.choice).tool, r.tool);
    correct += Number(r.tool === guest.expected);
  }
assert.equal(correct, 12);
assert.deepEqual(candidates(data, "platform", [0, 2]), ["B"]);
assert.deepEqual(candidates(data, "coins", [0, 1]), ["bottom"]);
assert.ok(candidates(data, "platform", [0, 1]).length > 1);
const first = { cards: [0, 2], claim: "B" },
  second = { cards: [0, 1], claim: "bottom" },
  rule = { few: true, blank: "empty", threshold: 0 },
  third = { rule, helped: "amount", missed: "last" };
assert.equal(earned(data, [first, second, third]), 3);
assert.equal(earned(data, [first, second, { ...third, missed: "amount" }]), 2);
assert.equal(earned(data, [first, { ...second, cards: [0, 1, 2] }, third]), 1);
assert.equal(earned(data, [{ ...first, cards: [2, 0] }]), 0);
assert.equal(verifyDossier(data, 2, { ...third, helped: "dock" }), false);
for (const r of [
  null,
  { few: false, blank: "bad", threshold: 0 },
  { few: "true", blank: "empty", threshold: 1 },
  { ...rule, threshold: -1 },
])
  assert.ok(!validRule(r));
let compared = 0;
for (const panel of ["practice", "transfer"])
  for (const few of [true, false])
    for (const blank of blanks)
      for (const threshold of cutoffs)
        for (const [index, board] of boards.entries()) {
          const policy = { few, blank, threshold },
            s = shift(data, panel, policy, index);
          assert.equal(s.tickets.length, panel === "practice" ? 8 : 16);
          assert.equal(
            s.correct + s.wrong + s.incomplete + s.referred,
            s.tickets.length,
          );
          assert.equal(s.automatic + s.referred, s.tickets.length);
          for (const r of s.tickets) {
            const e = data.words.find((a) => a.key === r.key && a.few === few),
              n = data.words.find((a) => a.key === blank && a.few === few);
            const ratio =
              e.mass[0] / e.mass[1] / (n ? n.mass[0] / n.mass[1] : 1);
            const score = Math.log(ratio);
            assert.ok(Math.abs(score - r.score) < 1e-12);
            const needed =
              Math.abs(score) <= threshold ? null : ratio > 1 ? "gate" : "fare";
            assert.equal(r.tool, needed);
            assert.equal(r.value, needed ? board[needed] : null);
            assert.equal(
              r.outcome,
              !needed
                ? "refer"
                : r.expected === null
                  ? "incomplete"
                  : r.expected === needed
                    ? "correct"
                    : "wrong",
            );
            compared++;
          }
        }
assert.equal(compared, 4032);
assert.equal(decision(data, "platform", rule).tool, "gate");
assert.equal(dispatch("gate", 1).value, "Willow Gate");
assert.deepEqual(
  ["none", "empty", "dots", "hello"].map(
    (blank) => shift(data, "transfer", { ...rule, blank }).correct,
  ),
  [6, 10, 11, 9],
);
const s = shift(data, "transfer", rule);
assert.deepEqual([s.correct, s.wrong, s.incomplete, s.referred], [10, 2, 4, 0]);
assert.deepEqual(
  replay(data, {
    version: 1,
    revision: data.revision,
    panel: "transfer",
    rule,
    board: 0,
  }),
  s,
);
assert.throws(() => replay(data, { version: 1, revision: "other" }));
assert.throws(() => dispatch("time", 0));
console.log(
  "PASS 90 unique native distributions, 24 letter decisions, all 56 policies on both panels and three boards, 4,032 individual receipts, dungeon evidence and replay.",
);
