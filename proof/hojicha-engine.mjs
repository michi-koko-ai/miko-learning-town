import assert from "node:assert/strict";
import fs from "node:fs";
import {
  audit,
  dispatch,
  start,
  frame,
  runOrder,
  practiceCount,
} from "../dist/hojicha-engine.mjs";
const { orders } = JSON.parse(
  fs.readFileSync(
    new URL("../dist/examples/hojicha-traces.json", import.meta.url),
  ),
);
assert.equal(orders.length, 14);
assert.equal(new Set(orders.map((o) => o.id)).size, 14);
const optimal = {
  id: "exact",
  observed: "accept",
  history: "all",
  mixed: "client",
};
for (const o of orders) {
  const r = runOrder(o, optimal);
  assert.ok(r.served, o.id);
  assert.equal(
    r.state.local,
    o.trace.filter((e) => e.event === "local_read").length,
  );
  assert.equal(
    r.state.posts,
    o.trace.filter((e) => ["send_result", "auto_result"].includes(e.event))
      .length,
  );
  assert.equal(r.message, o.trace.at(-1).value);
  const post = o.trace.find((e) => e.event === "send_result");
  if (post)
    assert.equal(post.id, o.trace.find((e) => e.event === "client_call").id);
  assert.ok(!dispatch(o, r.state, "serve").ok);
}
const night = orders.slice(practiceCount);
let settings = 0;
for (const id of ["exact", "name"])
  for (const observed of ["accept", "rerun"])
    for (const history of ["all", "last", "bare"])
      for (const mixed of ["client", "both"]) {
        const rule = { id, observed, history, mixed };
        const result = audit(night, rule);
        settings++;
        for (const [i, r] of result.runs.entries()) {
          const type = night[i].kind;
          const expected = {
            openai: id === "exact",
            hosted: observed === "accept",
            google: observed === "accept",
            pause: history !== "bare" && observed === "accept",
            double: history === "all" && observed === "accept",
            mixed:
              mixed === "client" && id === "exact" && observed === "accept",
          }[type];
          assert.equal(r.served, expected, JSON.stringify([rule, r.id]));
        }
        const t = result.totals;
        assert.equal(
          t.served + t.tag + t.owner + t.resume + t.mixed,
          night.length,
        );
      }
assert.equal(settings, 24);
const o = orders[4],
  initial = start(o);
assert.equal(frame(o, initial).event, "client_call");
const cooked = dispatch(o, initial, "cook");
assert.equal(initial.local, 0);
assert.equal(cooked.state.local, 1);
for (const tag of ["read_order", "call_tin", "srvtoolu_gate0", "both"])
  assert.ok(!dispatch(o, cooked.state, "post:" + tag).ok);
const done = audit(night, optimal);
assert.deepEqual(done.totals, {
  served: 8,
  tag: 0,
  owner: 0,
  resume: 0,
  mixed: 0,
  local: 5,
});
assert.equal(audit(night, { ...optimal, history: "last" }).totals.served, 7);
console.log(
  "PASS 14 recorded service routes, exact callbacks and receipts, mixed return IDs, repeated pause and terminal orders.",
);
console.log(
  "PASS all 24 rulebooks × eight night orders against independent ownership conditions. Complete history serves 8/8 with five local reads; last-page-only serves 7/8.",
);
