import assert from "node:assert/strict";
import {
  cases,
  start,
  move,
  replay,
  evidence,
  ruleOK,
  tour,
  playbill,
} from "../dist/examples/ayatori.mjs";
const call = ["lookup", "send-slip", "ring", "finish", "finish"];
const empty = ["lookup", "send-blank", "ring", "finish"];
const graph = ["wire-bell", "lookup", "send-slip", "ring", "finish"];
const loop = ["send-blank", "back", "send-blank"];
const handoff = ["lookup", "send-slip", "ring", "finish"];
const trace = (i, events) => ({ caseId: i, events });
const proofs = [
  { returned: trace("plum", call) },
  { empty: trace("mint", empty), delivered: trace("mint", graph) },
  { loop: trace("plum", loop), handoff: trace("mint", handoff) },
];
for (const caseId of ["plum", "mint"]) {
  const slip = caseId === "plum" ? "PLUM-A17" : "MINT-A71";
  const nested = replay("call", caseId, call);
  assert.deepEqual(nested.ledger, [slip]);
  assert.equal(nested.owner, "Michi");
  assert.equal(nested.sourceResult, "ready");
  assert(nested.returned);
  assert.equal(evidence("call", caseId, call.slice(0, -1)), null);
  assert.equal(evidence("graph", caseId, graph), "delivered");
  assert.equal(evidence("graph", caseId, empty), "empty");
  assert.equal(replay("graph", caseId, graph).owner, "keeper");
  assert.equal(evidence("swarm", caseId, loop), "loop");
  assert.equal(replay("swarm", caseId, loop).visits, 3);
  assert.equal(evidence("swarm", caseId, handoff), "handoff");
  const wrong = replay("call", caseId, [
    "lookup",
    "send-other",
    "ring",
    "finish",
    "finish",
  ]);
  assert.equal(wrong.sourceResult, "unconfirmed");
  assert.deepEqual(wrong.ledger, []);
  const twice = replay("graph", caseId, [
    "lookup",
    "send-slip",
    "ring",
    "ring",
    "finish",
  ]);
  assert.equal(twice.ringCalls, 2);
  assert.deepEqual(twice.ledger, [slip]);
  const detour = replay("graph", caseId, [
    "wire-curtain",
    "lookup",
    "send-slip",
  ]);
  assert.equal(detour.owner, "Michi");
  assert.equal(detour.visits, 1);
  assert(!detour.ledger.length);
  const withPrior = replay("call", caseId, [
    "lookup",
    "send-slip",
    "ring",
    "finish",
    "send-blank",
    "finish",
    "finish",
  ]);
  assert.equal(withPrior.sourceResult, "unconfirmed");
  assert.equal(evidence("call", caseId, withPrior.events), null);
}
assert.equal(replay("call", "plum", ["ring"]), null);
assert.equal(replay("graph", "plum", ["lookup", "wire-bell"]), null);
assert.equal(replay("graph", "plum", ["finish"]), null);
assert.equal(replay("swarm", "mint", ["finish", "ring"]), null);
assert.equal(replay("swarm", "mint", Array(41).fill("lookup")), null);
assert(!ruleOK({ pack: "anything" }));
let winner = 0;
for (const pack of ["receipt", "greeting"])
  for (const mismatch of ["return", "close"])
    for (const existing of ["inspect", "repeat"]) {
      const rule = { pack, mismatch, existing },
        rows = tour(rule);
      assert.equal(rows.length, 6);
      for (const r of rows) assert.notEqual(r.status, "open");
      if (rows.every((x) => x.pass)) {
        winner++;
        assert.deepEqual(rule, {
          pack: "receipt",
          mismatch: "return",
          existing: "inspect",
        });
      }
      const again = rows.find((x) => x.id === "again");
      assert.equal(again.pass, existing === "inspect");
      assert.equal(rows.find((x) => x.id === "missing").ledger.length, 0);
    }
assert.equal(winner, 1);
const rule = { pack: "receipt", mismatch: "return", existing: "inspect" };
assert.equal(
  playbill(proofs, rule).performances.filter((x) => x.pass).length,
  6,
);
const altered = structuredClone(proofs);
altered[1].empty.events = graph;
assert.throws(() => playbill(altered, rule));
const state = start("call", cases[0].id);
assert(!move(state, "back"));
assert.deepEqual(state.events, []);
console.log(
  "PASS nested returns, recipient ownership, fixed graph edges, two guests, wrong and missing slips, repeat rings, evidence gates and eight touring rules across six cases.",
);
