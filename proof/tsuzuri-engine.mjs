import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  stocks,
  editions,
  jobs,
  opening,
  scroll,
  logits,
  predict,
  stitch,
  scan,
  runCase,
  trial,
  verdict,
  mothBench,
  mothReceipt,
  review,
} from "../dist/examples/tsuzuri-agent.mjs";
const data = async (f) =>
  JSON.parse(await readFile(new URL(f, import.meta.url), "utf8"));
const book = await data("../dist/examples/tsuzuri-weights.json"),
  native = await data("tsuzuri-reference.json");
let worst = 0;
for (const edition of editions)
  for (const r of native.cases[edition]) {
    const got = logits(
      book,
      edition,
      r.tokens.map((i) => book.vocab[i]),
    );
    assert.equal(got.length, r.logits.length);
    got.forEach((v, i) => (worst = Math.max(worst, Math.abs(v - r.logits[i]))));
  }
assert.ok(worst < 0.00004, "browser-to-PyTorch logit error " + worst);
assert.equal(predict(book, "last", opening).word, "SERVE");
assert.equal(predict(book, "bound", opening).word, "CHECK");
let checked = 0;
for (const [i, stock] of stocks.entries()) {
  const tape = scroll(stock);
  const targets = native.masks[i].flatMap((v, k) => (v ? [k] : []));
  assert.deepEqual(targets, [5, 9]);
  for (let t = 0; t < tape.length; t++)
    for (const offset of [-1, 0, 1]) {
      const row = t + offset,
        result = stitch(book, stock, [t], offset);
      if (row < 0 || row > 9) assert.equal(result.mean, null);
      else {
        const scores = native.cases.bound[10 * i + row].logits;
        const max = Math.max(...scores);
        const expected =
          max +
          Math.log(scores.reduce((n, s) => n + Math.exp(s - max), 0)) -
          scores[book.vocab.indexOf(tape[t])];
        assert.ok(Math.abs(result.mean - expected) < 0.00004);
      }
      checked++;
    }
  assert.equal(stitch(book, stock, targets, -1).correct, true);
  assert.equal(stitch(book, stock, [5, 7, 9], -1).correct, false);
  assert.equal(stitch(book, stock, targets, 0).correct, false);
}
for (const edition of editions)
  for (const allowed of [true, false])
    for (const stock of stocks) {
      let reads = 0;
      const r = runCase(book, edition, allowed, () => {
        reads++;
        return stock;
      });
      assert.equal(r.reads, reads);
      assert.equal(reads, edition === "bound" && allowed ? 1 : 0);
      assert.equal(
        r.status,
        edition === "last" ? "early" : allowed ? "grounded" : "denied",
      );
    }
for (const covered of [false, true]) {
  const loose = mothBench(book, covered, true),
    stitched = mothBench(book, covered, false);
  assert.deepEqual(
    loose.map((r) => r.reply),
    stitched.map((r) => r.reply),
  );
  assert.deepEqual(
    stitched.map((r) => r.reply),
    covered ? ["ASK", "ASK"] : ["SERVE", "ASK"],
  );
  assert.ok(
    loose.every(
      (r, i) => r.targets.length === 3 && r.loss !== stitched[i].loss,
    ),
  );
}
const ticket = {
  version: 1,
  orders: stocks.map((s) => scan(book, "bound", s, true)),
  scrolls: stocks.map((stock) => ({
    stock,
    marked: [5, 9],
    offset: -1,
    loss: stitch(book, stock, [5, 9], -1).mean,
  })),
  rescue: mothReceipt(book),
  trials: jobs.map((j) => {
    const given = trial(book, j.edition, j.allowed, "given"),
      live = trial(book, j.edition, j.allowed, "live");
    assert.ok(given.every((r) => r.match));
    return {
      edition: j.edition,
      allowed: j.allowed,
      given,
      live,
      decision: verdict(live),
    };
  }),
};
assert.match(review(book, ticket), /Verified 2 live/);
for (const mutate of [
  (t) => (t.orders[0].reads = 0),
  (t) => (t.orders[1].stock = "IN"),
  (t) => t.orders.reverse(),
  (t) => t.scrolls[0].marked.push(7),
  (t) => (t.scrolls[0].offset = 0),
  (t) => (t.scrolls[1].loss = null),
  (t) => (t.rescue[0].visible = "[UNK]"),
  (t) => (t.trials[0].live[0].call = "CHECK"),
  (t) => (t.trials[1].given[0].reply = "ASK"),
  (t) => (t.trials[2].decision = "retrain"),
]) {
  const bad = structuredClone(ticket);
  mutate(bad);
  assert.throws(() => review(book, bad));
}
assert.throws(() => stitch(book, "IN", [5, 5], -1));
assert.throws(() => runCase(book, "bound", true, () => "guessed"));
console.log(
  "PASS 40 native PyTorch prefixes, maximum logit difference " +
    worst +
    "; " +
    checked +
    " target alignments; eight native-callback access cases; three paired trials and ten altered journal checks.",
);
