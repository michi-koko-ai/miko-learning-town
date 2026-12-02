import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, symlinkSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import {
  bagRecipe,
  downRecipe,
  shortcutRecipe,
  shortageRecipe,
  totalRecipe,
  tickets,
  compile,
  execute,
  delivery,
  pack,
  consult,
  counterexample,
  pourState,
  puzzleCheck,
} from "../dist/examples/konpeito.mjs";
function handPack(t) {
  let loose = t.stock,
    bought = 0;
  for (let guest = 0; guest < t.guests; guest++) {
    for (let i = 0; i < t.rate; i++) {
      if (!loose) {
        bought++;
        loose += t.bag;
      }
      loose--;
    }
  }
  return bought;
}
let checked = 0;
for (let guests = 1; guests <= 8; guests++)
  for (let rate = 1; rate <= 5; rate++)
    for (let stock = 0; stock <= 25; stock++)
      for (let bag = 1; bag <= 8; bag++) {
        const t = { guests, rate, stock, bag },
          expected = handPack(t),
          { run, tray } = delivery(bagRecipe, t);
        assert.equal(run.status, "done");
        assert.equal(run.value, expected);
        assert.equal(tray.accepted, true);
        assert.equal(tray.filled, guests * rate);
        assert.equal(pack(t, expected + 1).accepted, false);
        if (expected) assert.equal(pack(t, expected - 1).accepted, false);
        assert.deepEqual(
          run.trace.map((r) => r.value),
          [
            guests,
            rate,
            guests * rate,
            stock,
            Math.max(0, guests * rate - stock),
            bag,
            expected,
          ],
        );
        const down = delivery(downRecipe, t);
        assert.equal(down.tray.accepted, down.run.value === expected);
        checked++;
      }
assert.equal(puzzleCheck(["twelve"], "total"), false);
assert.equal(puzzleCheck(totalRecipe, "total"), true);
assert.equal(puzzleCheck(shortageRecipe, "short"), true);
assert.equal(
  execute(["rate", "guests", "times"], tickets.bridge, "stars").value,
  15,
);
for (const [p, unit] of [
  [[], "bags"],
  [["plus"], "stars"],
  [["guests", "rate", "plus"], "stars"],
  [["stock", "stock"], "stars"],
  [["__proto__"], "stars"],
  [["guests"], "bags"],
  [Array(16).fill("stock"), "stars"],
  [[null], "bags"],
]) {
  const r = execute(p, tickets.bridge, unit);
  assert.equal(r.status, "rejected");
  assert.equal(r.trace.length, 0);
}
const missing = { ...tickets.bridge, guests: null };
assert.equal(execute(bagRecipe, missing).status, "missing");
assert.equal(
  execute(bagRecipe, { ...tickets.bridge, bag: 0 }).status,
  "invalid",
);
assert.equal(
  execute(totalRecipe, { guests: Number.MAX_SAFE_INTEGER, rate: 2 }, "stars")
    .status,
  "invalid",
);
assert.throws(
  () => pack({ guests: 1, rate: 1, stock: 0, bag: 4 }, Number.MAX_SAFE_INTEGER),
  RangeError,
);
assert.equal(
  delivery(["twelve", "bag", "up"], missing).packing.field,
  "guests",
);
assert.equal(consult(missing, null).status, "held");
assert.equal(consult(missing, -1).status, "invalid");
assert.equal(consult(missing, 0).ticket.guests, 0);
assert.equal(consult(tickets.matsuri, 7).ticket.guests, 4);
for (const guests of [5, 7]) {
  const r = consult(missing, guests);
  assert.equal(delivery(bagRecipe, r.ticket).run.value, guests === 5 ? 3 : 4);
  assert.equal(missing.guests, null);
}
assert.equal(counterexample(4).separates, false);
assert.equal(counterexample(5).floor.tray.short, 3);
for (let guests = 1; guests <= 8; guests++) {
  const x = counterexample(guests);
  if (!x.separates) {
    assert.equal(pourState(guests, true).opened, false);
    continue;
  }
  const t = x.ticket,
    start = pourState(guests),
    open = pourState(guests, true);
  assert.equal(start.opened, false);
  assert.equal(start.empty, x.floor.tray.short);
  for (const reverse of [false, true]) {
    const moves = [],
      order = Array.from({ length: guests }, (_, i) => i);
    if (reverse) order.reverse();
    for (const g of order)
      for (let k = open.counts[g]; k < t.rate; k++) moves.push(g);
    for (let k = 0; k <= moves.length; k++) {
      const d = pourState(guests, true, moves.slice(0, k));
      assert.equal(d.empty, start.empty - k);
      assert.equal(d.bagLeft, t.bag - k);
      assert.equal(d.won, k === moves.length);
      assert.deepEqual(
        pourState(guests, d.opened, JSON.parse(JSON.stringify(d.moves))),
        d,
      );
    }
  }
}
console.log(
  "PASS conserved each poured star and replayed an interrupted Comet duel in either guest order.",
);
assert.ok(
  ["bridge", "drums", "pantry"].every(
    (k) => delivery(shortcutRecipe, tickets[k]).tray.accepted,
  ),
);
assert.equal(
  delivery(shortcutRecipe, { ...tickets.bridge, guests: 7 }).tray.short,
  4,
);
assert.equal(
  delivery(shortcutRecipe, { ...tickets.bridge, guests: null }).packing.field,
  "guests",
);
const scratch = mkdtempSync(join(tmpdir(), "sugar-interpreter-"));
try {
  const entry = join(scratch, "linked.mjs");
  symlinkSync(
    fileURLToPath(new URL("../dist/examples/konpeito.mjs", import.meta.url)),
    entry,
  );
  for (const [args, status, count] of [
    [[], "done", 3],
    [["--round-down"], "done", 2],
    [["--missing"], "missing", null],
    [["--ask"], "done", 3],
  ]) {
    const j = JSON.parse(
      execFileSync(process.execPath, [entry, ...args], { encoding: "utf8" }),
    );
    assert.equal(j.status, status);
    assert.equal(j.tray?.bags ?? null, count);
  }
} finally {
  rmSync(scratch, { force: true, recursive: true });
}
console.log(
  "PASS",
  checked,
  "ticket combinations against individual star allocation, minimum whole bags, seven-step trace, invalid programs, missing and observed counts, overflow and four symlinked CLI runs.",
);
