import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  broken,
  repaired,
  original,
  reordered,
  keys,
  openOrder,
  step,
  reply,
  retry,
  runUntilPause,
  runShift,
  checkRecipe,
  counts,
  nightWatch,
  validRecipe,
} from "../dist/examples/yamabiko.mjs";
const freeze = (s) => JSON.parse(JSON.stringify(s));
const q = (ticket = "MOON-17") => runUntilPause(openOrder({ ticket }));
const paused = q(),
  before = freeze(paused);
assert.equal(paused.status, "waiting");
assert.deepEqual(counts(paused), { buns: 1, deliveries: 0 });
assert.equal(reply(paused, "PLUM-18", true), paused);
assert.equal(reply(paused, paused.ticket, "yes"), paused);
assert.equal(step(paused), paused);
const resumed = reply(freeze(paused), paused.ticket, true);
assert.deepEqual(paused, before);
assert.equal(resumed.pc, 0);
assert.equal(resumed.attempt, 2);
assert.deepEqual(counts(runUntilPause(resumed)), { buns: 2, deliveries: 1 });
assert.equal(
  counts(runUntilPause(reply(paused, paused.ticket, false))).buns,
  2,
);
const other = q("PLUM-18");
assert.equal(reply(other, "MOON-17", true), other);
assert.deepEqual(
  other.ledger.map((r) => r.ticket),
  ["PLUM-18"],
);
function permutations(a) {
  if (!a.length) return [[]];
  return a.flatMap((first, i) =>
    permutations(a.filter((_, j) => i !== j)).map((rest) => [first, ...rest]),
  );
}
const winning = [];
let orders = 0;
for (const recipe of permutations(repaired)) {
  const r = checkRecipe(recipe);
  orders++;
  const positions = Object.fromEntries(recipe.map((k, i) => [k, i]));
  const safe =
    positions.send < positions.guard &&
    positions.guard < positions.bake &&
    positions.bake < positions.ship;
  assert.equal(r.pass, safe);
  if (r.pass) winning.push(recipe);
}
assert.deepEqual(winning, [repaired]);
assert.equal(orders, 24);
assert.throws(() => openOrder({ recipe: ["send", "send", "guard", "bake"] }));
assert.equal(validRecipe(["bogus", ...repaired]), false);
let slotCases = 0;
for (const wrap of [true, false])
  for (const send of [true, false])
    for (const changed of [true, false]) {
      const s = runShift(
          { recipe: original },
          {
            wrap,
            send,
            changeAt: 1,
            replacement: changed ? reordered : original,
          },
        ),
        go = changed ? wrap : send;
      assert.equal(s.status, go ? "done" : "held");
      assert.deepEqual(counts(s), { buns: Number(go), deliveries: Number(go) });
      if (go)
        assert.equal(
          s.ledger.find((r) => r.op === "ship").wrapped,
          changed ? send : wrap,
        );
      const reads = s.log.filter((x) => x.attempt === 3 && x.event === "read");
      assert.deepEqual(
        reads.map((x) => [x.slot, x.origin, x.op, x.value]),
        [
          [0, "wrap", changed ? "send" : "wrap", wrap],
          [1, "send", changed ? "wrap" : "send", send],
        ],
      );
      slotCases++;
    }
let shifts = 0;
for (const recipe of [broken, repaired, original])
  for (const policy of keys)
    for (const fault of [null, "bake", "ship"])
      for (const send of [false, true])
        for (const wrap of [false, true]) {
          const s = runShift({ recipe, policy, fault }, { send, wrap });
          assert.equal(s.status, send ? "done" : "held");
          // The unguarded oven runs on every entry until the order is held or delivered.
          // With a guarded recipe, a lost oven reply repeats only baking; a lost courier reply repeats both.
          const guarded = recipe !== broken,
            bakeAttempts = guarded
              ? send
                ? 1 + Number(fault !== null)
                : 0
              : 2 + Number(fault === "bake" || (fault === "ship" && send));
          const shipments = send ? 1 + Number(fault === "ship") : 0,
            recognize = ["order", "shared"].includes(policy);
          assert.deepEqual(counts(s), {
            buns: recognize ? Math.min(bakeAttempts, 1) : bakeAttempts,
            deliveries: recognize ? Math.min(shipments, 1) : shipments,
          });
          assert.equal(
            s.log.filter((e) => e.event === "lost").length,
            Number((send && fault !== null) || (!guarded && fault === "bake")),
          );
          assert.equal(step(s), s);
          assert.equal(retry(s), s);
          shifts++;
        }
for (const fault of ["bake", "ship"])
  for (const policy of keys) {
    const r = nightWatch(policy, fault);
    assert.equal(r.pass, policy === "order");
    if (policy === "shared")
      assert.match(r.results[1].log.at(-1).reason, /different order/);
    if (r.pass) {
      assert.deepEqual(
        r.results[2].ledger.map((x) => x.key),
        ["MOON-17/bake", "MOON-17/ship", "PLUM-18/bake", "PLUM-18/ship"],
      );
      assert.deepEqual(counts(r.results[2]), { buns: 0, deliveries: 0 });
    }
  }
const template = openOrder({
    recipe: repaired,
    policy: "order",
    fault: "ship",
  }),
  first = runUntilPause(template);
const lost = runUntilPause(reply(first, first.ticket, true));
assert.equal(lost.status, "crashed");
assert.equal(lost.ledger.length, 2);
const recovered = runUntilPause(retry(freeze(lost)));
assert.equal(recovered.status, "done");
assert.deepEqual(lost.ledger, recovered.ledger);
assert.equal(lost.status, "crashed");
const home = mkdtempSync(join(tmpdir(), "yamabiko-cli-"));
try {
  const f = join(home, "bun.mjs");
  symlinkSync(
    fileURLToPath(new URL("../dist/examples/yamabiko.mjs", import.meta.url)),
    f,
  );
  const run = (mode) =>
    JSON.parse(execFileSync(process.execPath, [f, mode], { encoding: "utf8" }));
  assert.equal(run("--echo").buns, 2);
  assert.equal(run("--swap").deliveries, 1);
  assert.equal(run("--pin").deliveries, 0);
  assert.equal(run("--night").pass, true);
} finally {
  rmSync(home, { recursive: true, force: true });
}
console.log(
  "PASS " +
    orders +
    " instruction orders, " +
    slotCases +
    " saved-reply permutations, " +
    shifts +
    " guest/recipe/key/fault shifts, eight multi-ticket fault watches, isolated tickets, rehydration, and four standalone CLI modes.",
);
