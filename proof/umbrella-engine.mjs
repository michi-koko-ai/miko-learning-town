import assert from "node:assert/strict";
import {
  bestSafe,
  cards,
  fits,
  move,
  newTicket,
  possible,
  restore,
  simulate,
  tickets,
} from "../dist/umbrella-engine.mjs";
assert.equal(cards.length, 4);
assert.deepEqual(fits(possible(tickets[0])), ["moon"]);
assert.equal(possible(tickets[1], { charm: "fish" }).length, 2);
assert.equal(possible(tickets[1], { route: "pair" }).length, 2);
assert.deepEqual(fits(possible(tickets[1], { charm: "fish" })), [
  "moon",
  "maple",
]);
assert.deepEqual(fits(possible(tickets[1], { route: "pair" })), ["maple"]);
assert.equal(possible(tickets[2], { route: "unknown" }).length, 4);
for (const [i, ops] of [
  ["read", "moon"],
  ["read", "charm", "listen", "route", "listen", "maple"],
  ["read", "route", "listen", "hold"],
].entries()) {
  let r = newTicket(i);
  for (const op of ops) {
    assert.equal(move(r, op), "");
    const copy = restore(JSON.parse(JSON.stringify(r)));
    assert.deepEqual(copy, r);
    r = copy;
  }
  assert.ok(r.done);
}
const unresolved = newTicket(1);
for (const op of ["read", "route"]) assert.equal(move(unresolved, op), "");
assert.match(move(unresolved, "maple"), /waiting/);
assert.equal(unresolved.done, null);
assert.equal(restore({ index: 1, inspected: true, done: "maple" }).done, null);
assert.equal(bestSafe("festival"), 24);
assert.equal(bestSafe("fog"), 8);
for (const shift of ["festival", "fog"]) {
  const q = simulate(shift, { clear: "use", mixed: "route", fallback: "hold" });
  assert.equal(q.rows.length, 10);
  assert.equal(q.wrong, 0);
  assert.equal(q.questions, 8);
  assert.equal(q.total, shift === "festival" ? 24 : 4);
  const h = simulate(shift, { clear: "use", mixed: "hold", fallback: "moon" });
  assert.equal(h.total, 8);
  assert.equal(h.wrong, 0);
  const decor = simulate(shift, {
    clear: "use",
    mixed: "charm",
    fallback: "moon",
  });
  assert.equal(decor.wrong, 4);
  assert.equal(decor.questions, 8);
}
console.log(
  "PASS · ticket-scoped pause and restore, two equally sized card splits, three resolved practice cases, two scored rosters and unsafe fallback",
);
