import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  board,
  counter,
  interact,
  play,
  practice,
  readPractice,
  restore,
  ticket,
} from "../dist/hoshipost-engine.mjs";
const fixtures = JSON.parse(
  readFileSync(
    new URL("../dist/last-lantern-runs.json", import.meta.url),
    "utf8",
  ),
);
for (const r of fixtures.races) {
  let d = counter();
  const send = (k, a, id) => {
    const v = interact(d, k, a, id);
    d = v.desk;
    return v;
  };
  assert.deepEqual(board(d), r.openingQuery);
  send("sleep");
  send("signal", "coral");
  assert.deepEqual(d.events, r.afterOfflineSignal);
  assert.equal(d.ribbon, "blue");
  send("wake");
  assert.deepEqual(board(d), r.afterWakeQuery);
  send("update", r.first, ticket(r.first));
  assert.deepEqual(board(d), r.afterAcceptance.board);
  assert.deepEqual(d.events, r.afterAcceptance.events);
  assert.equal(send("update", r.second, ticket(r.second)).code, "rejected");
  assert.deepEqual(d.events, r.afterRejectedClaim);
  send("signal", "ink");
  assert.deepEqual(d.events, r.afterCompletion);
  assert.equal(send("update", r.first, ticket(r.first)).code, "recovered");
  assert.equal(d.receipt, r.retryResult);
  assert.deepEqual(d.events, r.afterSameIdRetry);
  assert.deepEqual(board(d), r.final);
  const actions = [
    ["query"],
    ["sleep"],
    ["signal"],
    ["claim-evidence", "recorded"],
    ["wake"],
    ["query"],
    ["first", r.first],
    ["update"],
    ["query"],
    ["rival"],
    ["ruling", "rejected"],
    ["ink"],
    ["retry", "same"],
    ["event", "Accepted/" + ticket(r.first)],
    ["event", "Completed/" + ticket(r.first)],
  ];
  for (let i = 0; i < actions.length; i++) {
    const prefix = restore(actions.slice(0, i));
    assert.notEqual(prefix.stage, "won");
    if (i < actions.length - 1)
      assert.notEqual(
        play(prefix, "event", "Completed/" + ticket(r.first)).stage,
        "won",
      );
  }
  const won = restore(actions);
  assert.equal(won.stage, "won");
  assert.deepEqual(won.desk.events, r.afterSameIdRetry);
}
const m = fixtures.mirror,
  log = [
    ["sleep"],
    ["signal", "coral"],
    ["signal", "blue"],
    ["wake"],
    ["query"],
    ["signal", "ink"],
    ["update", "Koko"],
  ];
assert.deepEqual(board(counter()), m.openingBoard);
assert.deepEqual(board(readPractice(log.slice(0, 5)).desk), m.restoredBoard);
const solved = readPractice(log);
assert.equal(solved.quickReceipt, true);
assert.equal(solved.desk.receipt, m.receipt);
assert.deepEqual(solved.desk.events, m.events);
for (const i of [0, 1, 2, 3, 4, 5, 6])
  assert.equal(readPractice(log.filter((_, j) => j !== i)).quickReceipt, false);
assert.equal(
  readPractice([...log.slice(0, 5), log[6], log[5]]).quickReceipt,
  false,
);
let paths = 0;
const choices = [
  ["query"],
  ["sleep"],
  ["wake"],
  ["signal", "coral"],
  ["signal", "ink"],
  ["update", "Michi"],
  ["update", "Koko"],
];
function visit(d, depth) {
  if (!depth) {
    paths++;
    return;
  }
  for (const [a, v] of choices) {
    const before = JSON.stringify(d),
      r = practice(d, a, v),
      n = r.desk;
    assert.equal(JSON.stringify(d), before);
    assert.ok(n.events.filter((x) => x.startsWith("Accepted/")).length <= 1);
    assert.ok(n.events.filter((x) => x.startsWith("Completed/")).length <= 1);
    if (n.receipt) {
      assert.equal(n.receipt, "STAR-1/" + n.owner);
      assert.ok(n.ink);
      assert.ok(
        n.events.indexOf("Accepted/" + n.id) <
          n.events.indexOf("Completed/" + n.id),
      );
    }
    if (
      a === "query" ||
      r.code === "rejected" ||
      r.code === "waiting" ||
      r.code === "recovered" ||
      r.code === "pending"
    )
      assert.equal(n, d);
    if (!d.awake && a === "signal") {
      assert.equal(n.ribbon, d.ribbon);
      assert.deepEqual(n.inbox, [...d.inbox, v]);
    }
    visit(n, depth - 1);
  }
}
visit(counter(), 5);
console.log(
  "PASS both reservation orders and the mirror challenge match the recorded Temporal boards, filtered events, and receipts. Checked " +
    paths +
    " five-turn interleavings, both award paths and seven mirror omissions.",
);
