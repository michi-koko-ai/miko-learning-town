import assert from "node:assert/strict";
import {
  menus,
  joins,
  replay,
  play,
  fresh,
  verdict,
  witnessed,
  fileNight,
  options,
  festival,
  reference,
  manifest,
} from "../dist/examples/kumade.mjs";
function ticket(menu, join, order = menus[menu]) {
  const events = order.flatMap((stall) =>
    stall === "fan" ? ["fan", "work"] : ["crane", "work", "work", "work"],
  );
  return { menu, join, events: [...events, "wrap"] };
}
for (const [menu, needed] of Object.entries(menus))
  for (const join of joins) {
    for (const route of [needed, [...needed].reverse()]) {
      const t = ticket(menu, join, route),
        s = replay(t);
      const expected =
        needed.length === 0
          ? "ask"
          : join === "any" && needed.length === 2
            ? "extra"
            : join === "all" && needed.length === 1
              ? "waiting"
              : "one";
      assert.equal(verdict(s), expected);
      assert.deepEqual(s.got, route);
      if (expected === "one") assert.deepEqual(s.wraps, [[...needed].sort()]);
      if (expected === "extra")
        assert.deepEqual(s.wraps, [[route[0]], [...needed].sort()]);
    }
  }
const fan = fresh("fan", "selected");
assert(!play(fan, "work"));
assert(play(fan, "crane"));
assert(!play(fan, "work"));
assert(!replay({ menu: "fan", join: "all", events: ["crane", "work"] }));
for (let i = fan.events.length; i < 60; i++) assert(play(fan, "fan"));
assert(!play(fan, "work"));
assert(!replay({ menu: "fan", join: "all", events: Array(61).fill("wrap") }));
const files = ["archive", "T08", "K12", "K12", "archive", "K12", "K12", "K12"];
assert.equal(fileNight(["K12"]), null);
assert.equal(fileNight(null), null);
for (let i = 0; i <= 8; i++) {
  const { board, index } = fileNight(files.slice(0, i));
  assert.equal(index, i);
  assert.equal(board.K12.wraps.length, Number(i >= 7));
  assert.equal(board.T08.wraps.length, Number(i >= 2));
  assert.deepEqual(board.K12.failed, i === 6 ? ["crane"] : []);
  assert.deepEqual(board.R03.wraps, []);
}
const times = [
  [0, 1],
  [2, 0],
  [2, 0],
  [3, 0],
  [3, 0],
  [4, 2],
  [0, 3],
];
for (const [i, row] of festival(reference).entries()) {
  assert(row.pass);
  assert.deepEqual(row.wraps.R03, []);
  const [k, t] = times[i];
  assert.deepEqual(
    row.wraps.K12,
    k ? [{ tick: k, parts: ["crane", "fan"] }] : [],
  );
  assert.deepEqual(row.wraps.T08, t ? [{ tick: t, parts: ["fan"] }] : []);
}
let count = 0;
for (const scope of options.scope)
  for (const join of joins)
    for (const failure of options.failure)
      for (const seal of options.seal) {
        const r = { scope, join, failure, seal },
          result = festival(r);
        assert.equal(result.length, 7);
        if (result.every((x) => x.pass)) {
          count++;
          assert.deepEqual(r, reference);
        } else assert(result.some((x) => Number.isInteger(x.issue?.tick)));
      }
assert.equal(count, 1);
const proofs = [
  { wait: ticket("fan", "all"), wrap: ticket("fan", "selected") },
  {
    early: ticket("both", "any"),
    together: ticket("both", "selected", ["crane", "fan"]),
  },
];
assert(witnessed(1, "together", proofs[1].together));
assert(!witnessed(0, "wrap", { menu: "fan", join: "selected", events: [] }));
assert.equal(manifest(proofs, files, reference).performances.length, 7);
assert.throws(() => manifest(proofs, [], reference));
assert.throws(() => manifest([{}, {}], files, reference));
console.log(
  "PASS four menus, arrival orders, all 24 policy combinations, seven hand-calculated wrapping schedules, eight post states, progress evidence and action bounds.",
);
