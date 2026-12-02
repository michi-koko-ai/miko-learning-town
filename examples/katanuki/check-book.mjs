// Run beside the two JSON history files from the workshop.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { check, paths, firstConflict } from "./history.mjs";
import { landings, reading, validCrossing } from "./ferry-history.mjs";

const load = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const arg = process.argv[2];
if (arg === "--ferry-histories") {
  const variants = landings.flatMap((stop) =>
    stop.values.map((value) => {
      const p = reading(stop, value);
      return { ...p, expected: paths(p).length > 0 };
    }),
  );
  console.log(JSON.stringify(variants, null, 2));
} else {
  if (!arg)
    throw new Error("Pass the path to a candy passport or a ferry pass.");
  const book = JSON.parse(readFileSync(arg));
  assert.equal(book.edition, 1);
  if (Array.isArray(book.crossings)) {
    assert.equal(book.crossings.length, landings.length);
    for (const stop of landings)
      assert(
        book.crossings.some((c) => validCrossing(stop, c)),
        stop.name,
      );
    console.log("PASS three ferry landings and six readings");
  } else {
    const cases = [...load("puzzles.json"), ...load("agents.json")];
    assert.equal(book.records.length, cases.length);
    for (const p of cases) {
      const record = book.records.find((r) => r.id === p.id);
      assert(record, p.id);
      assert.equal(record.startingStock, p.start);
      assert.deepEqual(record.receipts, p.ops);
      if (paths(p).length) {
        assert(
          Array.isArray(record.order) &&
            record.order.length === p.ops.length &&
            !check(p, record.order).reason,
          p.id,
        );
        assert.equal(record.impossible, undefined);
      } else {
        assert.equal(record.impossible, true);
        assert.deepEqual(
          record.failedBranches,
          p.ops.map((op) => firstConflict(p, [op.id])),
        );
      }
    }
    console.log("PASS twelve recorded candy histories");
  }
}
