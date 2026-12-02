import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  cats,
  question,
  parade,
  moon,
  ids,
  validRoster,
  readQuestion,
  predict,
  execute,
  compatible,
  firstNote,
  mirrors,
  partition,
  passLantern,
  masks,
  boss,
  answer,
} from "../dist/examples/kagami.mjs";

// Independent oracle: sort each column and retain every cat tied at the boundary.
const orders = cats.flatMap((a) =>
  cats
    .filter((b) => b !== a)
    .map((b) => [a, b, cats.find((c) => c !== a && c !== b)]),
);
let comparisons = 0;
for (let code = 0; code < 3 ** 6; code++) {
  const byCat = Object.fromEntries(
    cats.map((cat, i) => [
      cat,
      {
        cat,
        lanterns: Math.floor(code / 3 ** (2 * i)) % 3,
        bells: Math.floor(code / 3 ** (2 * i + 1)) % 3,
      },
    ]),
  );
  for (const order of orders) {
    const world = order.map((cat) => byCat[cat]);
    for (const rank of ["most", "fewest"])
      for (const field of ["lanterns", "bells"])
        for (const id of ids) {
          let expected;
          switch (id) {
            case "front":
              expected = [order[0]];
              break;
            case "back":
              expected = [order[2]];
              break;
            case "aoi":
              expected = ["Aoi"];
              break;
            default: {
              const col = ["column", "both"].includes(id)
                ? field === "bells"
                  ? "lanterns"
                  : "bells"
                : field;
              const sorted = [...world].sort((a, b) => a[col] - b[col]);
              const high =
                (rank === "most") !== ["direction", "both"].includes(id);
              expected = sorted
                .filter((r) => r[col] === sorted[high ? 2 : 0][col])
                .map((r) => r.cat)
                .sort();
            }
          }
          assert.deepEqual(
            predict(id, world, rank + " " + field).names,
            expected,
          );
          comparisons++;
        }
  }
}
const one = compatible([firstNote]),
  tied = passLantern(parade, "Aoi", "Mugi").world;
assert.deepEqual(one, ["meaning", "column", "front", "aoi"]);
assert.deepEqual(
  tied.map((r) => r.lanterns),
  [4, 3, 4],
);
assert.deepEqual(
  parade.map((r) => r.lanterns),
  [5, 2, 4],
);
const note = { text: question, world: tied, names: ["Rin", "Aoi"] },
  notes = [firstNote, note];
assert.deepEqual(compatible(notes), ["meaning"]);
assert.deepEqual(compatible([firstNote, { ...firstNote, names: ["Rin"] }]), []);
assert.equal(
  answer([firstNote, { ...firstNote, names: ["Rin"] }], moon, question).status,
  "conflict",
);
assert.equal(answer([firstNote], moon, "fewest bells").status, "uncertain");
assert.deepEqual(answer(notes, moon, "fewest bells").names, ["Mugi", "Rin"]);
for (const [q, expected] of [
  ["Who has the most bells?", ["Aoi"]],
  ["Who has the most lanterns?", ["Rin"]],
])
  assert.deepEqual(answer(notes, moon, q).names, expected);
for (const q of [
  null,
  "Who has the most?",
  "most cats",
  "Who has the most bells and lanterns?",
])
  assert.equal(answer(notes, moon, q).status, "ask");
assert.equal(
  readQuestion("  WHICH float carried the   fewest bells?! ").status,
  "parsed",
);
assert.equal(validRoster([parade[0], parade[0], parade[2]]), false);
assert.throws(() => execute({ op: "sum", column: "bells" }, parade), TypeError);
assert.equal(validRoster(parade.map((r) => ({ ...r, bells: 13 }))), false);
// Walk every reachable legal board and check transfer conservation and mutability.
const signature = (w) => w.map((r) => r.lanterns).join(","),
  visited = new Set([signature(parade)]),
  queue = [parade];
for (let i = 0; i < queue.length; i++) {
  const before = signature(queue[i]);
  for (const from of cats)
    for (const to of cats) {
      const result = passLantern(queue[i], from, to);
      assert.equal(
        result.ok,
        from !== to && queue[i].find((r) => r.cat === from).lanterns > 0,
      );
      assert.equal(signature(queue[i]), before);
      assert.deepEqual(
        result.world.map((r) => r.bells),
        parade.map((r) => r.bells),
      );
      assert.equal(
        result.world.reduce((n, r) => n + r.lanterns, 0),
        11,
      );
      const k = signature(result.world);
      if (!visited.has(k)) {
        visited.add(k);
        queue.push(result.world);
      }
    }
}
assert.equal(visited.size, 78);
const bit = (k) => partition(one, mirrors[k].world).bits;
assert.equal(bit("cross"), 1.5);
assert.equal(bit("trim"), 0);
for (const key of ["turn", "chime"])
  assert.ok(Math.abs(bit(key) - 0.8112781244591328) < 1e-10);
for (const mask of masks) {
  const first = boss(mask, ["cross"]);
  const result =
    first.pool.length === 1 ? first : boss(mask, ["cross", "chime"]);
  assert.deepEqual(result.pool, [mask]);
  assert.ok(result.log.length <= 2);
}
assert.equal(boss("front", ["cross", "cross"]).tokens, 1);
assert.ok(boss("front", ["trim", "chime"]).pool.length > 1);
const dir = mkdtempSync(join(tmpdir(), "kagami-cli-"));
try {
  const filename = join(dir, "town.mjs");
  symlinkSync(
    fileURLToPath(new URL("../dist/examples/kagami.mjs", import.meta.url)),
    filename,
  );
  for (const [args, status, n] of [
    [[], "answered", 1],
    [["--one-example"], "uncertain", 4],
    [["--unclear"], "ask", 1],
  ]) {
    const result = JSON.parse(
      execFileSync(process.execPath, [filename, ...args], { encoding: "utf8" }),
    );
    assert.equal(result.result.status, status);
    assert.equal(result.survivors.length, n);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(
  "PASS " +
    comparisons +
    " order, count and rule checks, " +
    visited.size +
    " relay boards, tied winners, missing fields, four masked opponents and three standalone CLI runs.",
);
