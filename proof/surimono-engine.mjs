import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  makeShift,
  act,
  replay,
  seal,
  night,
  shiftTicket,
} from "../dist/examples/surimono.mjs";
const rows = JSON.parse(
  readFileSync(new URL("../dist/examples/surimono-pi.json", import.meta.url)),
);
for (const r of rows) {
  const s = makeShift(2, r.preflight);
  s.jobs[0].receiptCheck = r.receiptCheck;
  if (r.stopAt === "before-print") act(s, "bell");
  act(s, "step");
  if (r.stopAt === "after-print") act(s, "bell");
  if (s.jobs[0].phase !== "done") act(s, "step");
  assert.deepEqual(
    s.cards.map((c) => c.receipt),
    r.receiptIds,
  );
  assert.equal(
    s.jobs[0].tool,
    r.events.at(-1) === "tool success" ? "success" : "error",
  );
  assert.equal(
    s.jobs[0].turn,
    r.transcript.at(-1) === "assistant aborted" ? "interrupted" : "completed",
  );
}
const e = (verbs, index = 0) => verbs.split(" ").map((v) => [v, index]);
const evidence = {
  late: { guard: false, events: e("step bell step read") },
  targeted: {
    guard: false,
    events: [...e("bell step"), ...e("step step", 1), ...e("read")],
  },
  escaped: { guard: false, events: e("bell step step read") },
  repaired: { guard: true, events: e("bell step read") },
};
for (const [name, p] of Object.entries(evidence)) {
  assert(seal(name, p));
  assert(!seal(name, { ...p, events: p.events.slice(0, -1) }));
  assert(
    !seal(name, { ...p, events: [...p.events.slice(0, -1), ["read", 1]] }),
  );
}
assert(!replay(1, false, [["bell", 8]]));
assert(!replay(0, false, Array(49).fill(["read", 0])));
const gold = { checkTray: true, matchOrder: true, waitIdle: true },
  desk = { rule: gold, caseIndex: 3, exhibit: "INK-P18" };
assert(seal("desk", desk));
assert(!seal("desk", { ...desk, exhibit: "INK-P17" }));
assert.deepEqual(shiftTicket(gold, { desk }).evidence, {});
for (const checkTray of [false, true])
  for (const matchOrder of [false, true])
    for (const waitIdle of [false, true]) {
      const r = { checkTray, matchOrder, waitIdle };
      assert.equal(
        night(r).every((j) => j.correct),
        checkTray && matchOrder && waitIdle,
      );
    }
const interleave = (a, b) =>
  !a.length
    ? [b]
    : !b.length
      ? [a]
      : [
          ...interleave(a.slice(1), b).map((s) => [a[0], ...s]),
          ...interleave(a, b.slice(1)).map((s) => [b[0], ...s]),
        ];
let n = 0;
for (const x of ["bell step", "step bell step", "step step"])
  for (const y of ["bell step", "step bell step", "step step"])
    for (const events of interleave(e(x), e(y, 1))) {
      const s = replay(1, false, events);
      assert(s);
      assert.deepEqual(
        s.jobs.map((j) => j.phase),
        ["done", "done"],
      );
      for (const [i, pattern] of [x, y].entries())
        assert.equal(
          s.cards.filter((c) => c.order === s.jobs[i].id).length,
          Number(!pattern.startsWith("bell")),
        );
      n++;
    }
console.log(
  "PASS all 12 Pi traces, " +
    n +
    " two-order interleavings, eight rules over seven guests, terminal receipts, invalid journals and every reward gate.",
);
