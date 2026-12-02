import assert from "node:assert/strict";
import fs from "node:fs";
import {
  bid,
  finish,
  markets,
  offers,
  openMarket,
  receipt,
} from "../dist/examples/mask-exchange.mjs";
const recorded = JSON.parse(
  fs.readFileSync(new URL("../dist/mask-exchange-runs.json", import.meta.url)),
);
let runs = 0;
for (const [key, cases] of Object.entries(recorded.cases)) {
  for (const output of cases) {
    const s = openMarket(markets[key], output.epsilonQ, output.order);
    for (const [who, job, price, previous] of output.trace) {
      assert.equal(s.queue[0], who);
      const alt = (job + 1) % s.values.length;
      assert.equal(bid(s, alt), false);
      assert.equal(bid(s, job), true);
      assert.equal(s.prices[job], price);
      assert.equal(s.log.at(-1).old, previous);
      const assigned = s.owners.filter((i) => i !== null);
      assert.equal(new Set([...assigned, ...s.queue]).size, s.values.length);
      assert.equal(assigned.length + s.queue.length, s.values.length);
    }
    assert.deepEqual(
      s.repeat ? [s.repeat.from, s.repeat.to] : null,
      output.cycle,
    );
    assert.equal(offers(s).length, 0);
    assert.equal(receipt(s)?.earned ?? null, output.score);
    if (!s.repeat) assert.equal(receipt(s).ranks[0].value, output.optimum);
    runs++;
  }
}
for (let pattern = 0; pattern < 512; pattern++) {
  const rows = Array.from({ length: 3 }, (_, i) =>
    Array.from({ length: 3 }, (_, j) => (pattern >> (i * 3 + j)) & 1),
  );
  const s = finish(openMarket(rows, 1)),
    r = receipt(s);
  assert.equal(r.earned, r.ranks[0].value);
  assert.ok(r.boundQ >= 4 * r.earned && r.boundQ <= 4 * r.earned + 3);
}
console.log(
  "PASS",
  runs,
  "complete native SciPy fixture traces, illegal-bid rejection, ownership, cycles, and 512 exact three-worker markets.",
);
