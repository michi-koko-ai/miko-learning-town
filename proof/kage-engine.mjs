import assert from "node:assert/strict";
import {
  cues,
  props,
  startGains,
  samples,
  fit,
  gradient,
  model,
  trial,
  firstBook,
  scenes,
  strip,
  inspectCue,
  executeCue,
  rehearsal,
  measure,
} from "../dist/examples/kage.mjs";

function softmax(scores) {
  const positive = scores.map((score) => Math.exp(score - Math.max(...scores)));
  const total = positive.reduce((a, b) => a + b);
  return positive.map((value) => value / total);
}
function close(x, y, tolerance = 1e-10) {
  assert.ok(Math.abs(x - y) < tolerance, `${x} differs from ${y}`);
}
// Explicitly multiply each causal attention row by the sequence of token indicators.
function reference(tokens, [position, match, output]) {
  const query = tokens.at(-1);
  const first = tokens.map((_, j) =>
    softmax(tokens.slice(0, j + 1).map((_, i) => (i === j - 1 ? position : 0))),
  );
  const keys = first.map((row) =>
    row.reduce((sum, w, i) => sum + w * Number(tokens[i] === query), 0),
  );
  const second = softmax(keys.map((key) => match * key));
  const scores = props.map(
    (prop) =>
      output *
      second.reduce((sum, w, i) => sum + w * Number(tokens[i] === prop), 0),
  );
  return { first, keys, second, probs: softmax(scores) };
}
const rolls = samples(),
  train = rolls.filter((r) => r.train),
  test = rolls.filter((r) => !r.train);
assert.equal(new Set(rolls.map((r) => r.tokens.join("-"))).size, 324);
assert.deepEqual([train.length, test.length], [216, 108]);
for (const r of rolls) assert.equal(r.train, r.tokens[0] !== "Wave");
for (const set of [train, test])
  for (const prop of props)
    for (const noise of props)
      assert.equal(
        set.filter((r) => r.answer === prop && r.tokens[7] === noise).length,
        set.length / 9,
      );
const gains = fit(),
  flatP = [0, gains[1], gains[2]],
  flatM = [gains[0], 0, gains[2]];
assert.deepEqual(gains, fit(30, fit(30, fit(30))));
let matrixChecks = 0;
for (const tokens of [
  ...rolls.map((r) => r.tokens),
  ...scenes().map((s) => strip(s.book, "Moon")),
  ["Moon"],
])
  for (const g of [startGains, gains, flatP, flatM]) {
    const t = model(tokens, g),
      r = reference(tokens, g);
    for (let i = 0; i < tokens.length; i++) {
      close(t.keys[i], r.keys[i]);
      close(t.prev[i], r.first[i][i - 1] ?? 0);
      close(t.attention[i], r.second[i]);
    }
    t.probabilities.forEach((p, j) => close(p, r.probs[j]));
    matrixChecks++;
  }
for (const g of [startGains, gains, flatP, flatM])
  for (const r of rolls.filter((_, i) => i % 13 === 0)) {
    const analytic = gradient(r, g);
    for (let i = 0; i < 3; i++) {
      const delta = 1e-5,
        up = [...g],
        down = [...g];
      up[i] += delta;
      down[i] -= delta;
      const loss = (gg) =>
        -Math.log(reference(r.tokens, gg).probs[props.indexOf(r.answer)]);
      close(analytic[i], (loss(up) - loss(down)) / (2 * delta), 1e-8);
    }
  }
const losses = [0, 30, 60, 90].map((n) => measure(train, fit(n)).loss);
assert.ok(losses.every((x, i) => !i || x < losses[i - 1]));
const report = trial(gains);
assert.deepEqual(
  [
    trial(startGains).held.correct,
    report.training.correct,
    report.held.correct,
    report.flatPosition.correct,
    report.flatMatch.correct,
  ],
  [36, 216, 108, 60, 36],
);
const book = firstBook(),
  original = model(strip(book, "Moon"), gains);
[book[0].prop, book[1].prop] = [book[1].prop, book[0].prop];
const edited = model(strip(book, "Moon"), gains);
assert.deepEqual([original.prop, edited.prop], ["Bell", "Curtain"]);
close(original.probabilities[0], edited.probabilities[2]);
const show = scenes(),
  input = (book) => ({ book, cue: cues[0], gains, ticket: "M1" });
const empty = Object.freeze([]);
for (const [i, status] of ["missing", "disagree", "conflict"].entries()) {
  const result = executeCue(empty, input(show[i].book));
  assert.equal(result.status, status);
  assert.equal(result.receipt, null);
  assert.equal(result.ledger, empty);
}
assert.equal(
  inspectCue(show[1].book, "Moon", gains).prediction.prop,
  "Curtain",
);
const played = executeCue(empty, input(show[3].book));
assert.equal(played.status, "played");
assert.equal(played.ledger.length, 1);
assert.equal(played.receipt.slot, 1);
const ledger = Object.freeze(played.ledger);
const repeat = executeCue(ledger, input(show[0].book));
assert.equal(repeat.status, "replayed");
assert.equal(repeat.ledger, ledger);
assert.equal(repeat.receipt, played.receipt);
assert.equal(
  executeCue(ledger, { ...input(book), cue: "Leaf" }).status,
  "ticket mismatch",
);
assert.equal(
  executeCue(ledger, { ...input(show[0].book), show: "Matinee" }).ledger.length,
  2,
);
assert.throws(() => executeCue(ledger, { ...input(book), ticket: " " }));
assert.throws(() => model(["Bell"], gains));
assert.deepEqual(
  rehearsal(gains).map((x) => [x.status, x.effects]),
  [
    ["missing", 0],
    ["disagree", 0],
    ["conflict", 0],
    ["played", 1],
    ["replayed", 1],
  ],
);
console.log(
  "PASS",
  matrixChecks,
  "independent matrix comparisons, 300 finite-difference derivatives, balanced disjoint rolls, declining training loss, held-out 108/108, flattened 60/108 and 36/108, signed-score checks and one retained stage effect.",
);
