import assert from "node:assert/strict";
import {
  pool,
  exam,
  rules,
  labels,
  fit,
  vote,
  dispatch,
  testShift,
  marketShift,
  race,
  makeCard,
  groups,
  solve,
  duel,
} from "../dist/examples/komon-dispatch.mjs";
const taught = (...ids) => labels(ids),
  t = (id) => pool.find((x) => x.id === id);
const rubric = (x) => (x.glass || x.minutes <= 9 ? "specialist" : "regular");
const predicts = (r, x) =>
  x.minutes >= r.cutoff && !(x.glass && r.glass) ? "regular" : "specialist";
let tries = 0,
  perfect = 0;
function check(ids) {
  for (const material of [false, true]) {
    const rows = taught(...ids),
      independent = rules.filter(
        (r) =>
          (material || !r.glass) &&
          rows.every((x) => predicts(r, x) === rubric(x)),
      ),
      card = testShift(ids, material);
    assert.deepEqual(card.crew, independent);
    assert.equal(rows.length, ids.length + 2);
    let correct = 0;
    for (const [i, x] of exam.entries()) {
      const tally = independent.reduce(
        (n, r) => n + (predicts(r, x) === "regular" ? 1 : -1),
        0,
      );
      const reply = tally > 0 ? "regular" : tally < 0 ? "specialist" : "review",
        r = card.receipts[i];
      assert.equal(r.reply, reply);
      assert.equal(r.wanted, rubric(x));
      assert.deepEqual(
        r.events.map((e) => e.role),
        ["Model", "Harness", "Tool", "Runtime"],
      );
      assert.equal(r.id, x.id);
      if (reply === r.wanted) correct++;
      assert.equal(
        r.result,
        reply === "review"
          ? "review"
          : reply === "regular" && (x.glass || x.minutes < 10)
            ? "exception"
            : "delivered",
      );
      if (reply === "review") assert.equal(r.packing, null);
      else {
        assert.equal(r.packing.padded, reply === "specialist");
        assert.equal(
          r.packing.minutesLeft,
          x.minutes - (reply === "regular" ? 10 : 1),
        );
      }
    }
    assert.equal(card.correct, correct);
    assert.equal(
      card.excess,
      card.receipts.filter(
        (x) => x.reply === "specialist" && x.wanted === "regular",
      ).length,
    );
    tries++;
    if (correct === 24) perfect++;
  }
  if (ids.length < 3)
    for (const x of pool.filter((x) => !ids.includes(x.id)))
      check([...ids, x.id]);
}
check([]);
assert.equal(tries, 520);
assert.equal(perfect, 26);
assert.throws(() => labels(["ori", "ori"]));
assert.throws(() => labels(["exam-1"]));
assert.throws(() => labels(["wai", "ivy", "nori", "ori"]));
assert.deepEqual(vote(fit(labels([]), false), t("aki")), {
  regular: 3,
  specialist: 2,
  reply: "regular",
});
assert.deepEqual(fit(labels(["aki", "momo", "ori"]), true), [
  { cutoff: 10, glass: true },
]);
assert.deepEqual(
  [false, true].flatMap((m) =>
    ["arrival", "disagreement", "coverage"].map((s) => race(m, s).correct),
  ),
  [15, 19, 0, 19, 22, 22],
);
const clock = fit(labels(["aki", "momo"]), false);
assert.deepEqual(
  [1, 3].map((g) => marketShift(clock, g).correct),
  [43, 33],
);
assert.deepEqual(
  [1, 3].map(
    (g) => marketShift(fit(labels(["aki", "momo", "ori"]), true), g).correct,
  ),
  [48, 48],
);
assert.deepEqual(
  [1, 3].map((g) => marketShift([], g).review),
  [48, 48],
);
const extra = dispatch(
  { id: "one", minutes: 14, glass: false },
  { reply: "specialist", regular: 0, specialist: 1 },
);
assert.equal(extra.result, "delivered");
assert.equal(extra.excess, true);
const bad = makeCard(7, false),
  good = makeCard(4, false);
assert.equal(groups(pool).length, 8);
assert.equal(solve(rules, pool).depth, Infinity);
for (let minutes = 1; minutes <= 16; minutes++)
  for (const glass of [false, true]) {
    const card = makeCard(minutes, glass),
      rack = [...pool, card],
      unique = minutes === 4 || minutes === 5;
    assert.equal(groups(rack).length, unique ? (glass ? 9 : 10) : 8);
    assert.equal(solve(rules, rack).depth, unique && !glass ? 4 : Infinity);
  }
for (const secret of rules) {
  let crew = rules.slice(),
    left = [...pool, good],
    count = 0;
  while (crew.length > 1) {
    const choice = solve(crew, left),
      card = left.find((x) => x.id === choice.id);
    assert(card);
    const answer = predicts(secret, card);
    crew = crew.filter((r) => predicts(r, card) === answer);
    left = left.filter((x) => x !== card);
    count++;
  }
  assert(count <= 4);
  assert.deepEqual(crew, [secret]);
}
let h = [];
while (duel(good, h).status === "playing") {
  const d = duel(good, h);
  h.push(solve(d.crew, d.available).id);
}
const final = duel(good, h);
assert.equal(final.status, "identified");
assert.equal(h.length, 4);
const lost = duel(bad, ["wai", "ivy", "nori", "ori"]);
assert.equal(lost.status, "spent");
assert(lost.crew.length > 1);
assert.throws(() => duel(good, ["aki", "aki"]));
assert.throws(() => makeCard(0, false));
console.log(
  "PASS 520 label histories and feature views, 12,480 dispatch receipts checked independently, 26 perfect runs, six acquisition races, matched market shifts, all 32 synthesized cards, 10 fixed expert rules, minimax and spent-budget duels.",
);
console.log("Winning adversarial route", h, final.crew[0]);
