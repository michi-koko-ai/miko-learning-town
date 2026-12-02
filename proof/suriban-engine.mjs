import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  rehearsal,
  tickets,
  demonstrate,
  fit,
  environment,
  race,
  report,
  classify,
  bundles,
  audit,
  crossValidate,
} from "../dist/examples/suriban.mjs";
const expected = {
  copy: { order: 4, shop: 4, labels: 4 },
  familiar: { order: 0, shop: 4, labels: 4 },
  away: { order: 0, shop: 0, labels: 4 },
};
assert.deepEqual(report(), expected);
const src = fileURLToPath(
  new URL("../dist/examples/suriban.mjs", import.meta.url),
);
assert.deepEqual(JSON.parse(execFileSync(process.execPath, [src])), expected);
const executableFolds = JSON.parse(
  execFileSync(process.execPath, [src, "--folds"]),
);
const foldExpected = {
  print: { order: 32, shop: 32, labels: 32 },
  order: { order: 0, shop: 32, labels: 32 },
  shop: { order: 0, shop: 0, labels: 32 },
};
for (const by of Object.keys(foldExpected)) {
  const result = crossValidate(by);
  assert.deepEqual(result, executableFolds[by]);
  assert.deepEqual(result.totals, foldExpected[by]);
  assert.equal(new Set(result.folds.flatMap((f) => f.prints)).size, 32);
  const groups = new Map();
  for (const [idx, f] of result.folds.entries()) {
    assert.deepEqual(
      [f.train, f.exam, f.repeated, f.knownShop],
      [24, 8, by === "print" ? 8 : 0, by === "shop" ? 0 : 8],
    );
    for (const print of f.prints) {
      const [site, day, goal] = print.split("-"),
        id =
          by === "shop"
            ? site
            : by === "order"
              ? [site, day, goal].join("-")
              : print;
      if (groups.has(id)) assert.equal(groups.get(id), idx);
      groups.set(id, idx);
    }
  }
}
assert.throws(() => crossValidate("bogus"));
assert.equal(rehearsal.length, 4);
const training = rehearsal.map(demonstrate);
const p = fit(training),
  shop = tickets.away.at(-1),
  env = environment(shop),
  observed = env.observe();
assert.equal(p.labels(observed), "moon");
assert.equal(p.shop(observed), null);
assert.deepEqual(Object.keys(observed).sort(), [
  "controls",
  "order",
  "request",
  "shop",
]);
assert.equal(
  observed.controls.some((c) => "target" in c),
  false,
);
observed.controls[0].symbol = "mud";
assert.notEqual(env.observe().controls[0].symbol, "mud");
env.act("moon");
assert.deepEqual(env.ledger(), { lookups: 0, reserved: 1 });
assert.throws(() => env.act("mud"));
let shifts = 0;
for (const [shift, rows] of Object.entries(tickets))
  for (const blankSigns of [false, true])
    for (const reverse of [false, true]) {
      const result = race(rows, { blankSigns, reverse });
      assert.deepEqual(result.tally, {
        ...expected[shift],
        labels: blankSigns ? 0 : 4,
      });
      for (const heat of result.heats) {
        assert.equal(classify(heat.ticket), shift);
        for (const [k, r] of Object.entries(heat.runners)) {
          const correct =
            k === "labels"
              ? !blankSigns
              : k === "order"
                ? shift === "copy"
                : shift !== "away";
          assert.equal(r.pass, correct);
          assert.deepEqual(r.ledger, {
            lookups: Number(correct && heat.ticket.intent === "find"),
            reserved: Number(correct && heat.ticket.intent === "reserve"),
          });
        }
      }
      shifts++;
    }
let audits = 0;
for (const goal of ["familiar", "away"])
  for (let mask = 0; mask < 64; mask++) {
    const chosen = bundles.filter((_, i) => mask & (1 << i));
    const ok =
      chosen.length === 2 &&
      chosen.every((b) => b.shift === goal) &&
      new Set(chosen.map((b) => b.shop)).size === 2;
    assert.equal(
      audit(
        chosen.map((x) => x.id),
        goal,
      ).pass,
      ok,
    );
    audits++;
  }
assert.equal(shifts, 12);
assert.equal(audits, 128);
console.log(
  "PASS 12 complete races, 144 independent agent ledgers, 128 exam selections, 12 balanced cross-validation folds, duplicate identities, covered signs, reversed controls and both Node reports.",
);
