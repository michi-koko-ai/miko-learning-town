import assert from "node:assert/strict";
import fs from "node:fs";
import {
  bellCards,
  ticket,
  deliverTicket,
  initialDesk,
  restoreDesk,
  redirectDesk,
  firstEvidence,
} from "../dist/ribbon-engine.mjs";
const a = JSON.parse(
  fs.readFileSync(
    new URL("../dist/examples/ribbon-runs.json", import.meta.url),
  ),
);
assert.equal(a.pi, "0.79.3");
assert.equal(a.codex, "codex-cli 0.160.0");
const ids = new Set();
for (const r of a.runs) {
  const key = [r.layout, r.queue, r.gate, r.timing].join("/");
  assert.ok(!ids.has(key));
  ids.add(key);
  const expected =
    r.timing === "reading" &&
    (r.gate === "checked" || (r.layout === "split" && r.queue === "steer"))
      ? "Maple"
      : "Willow";
  assert.deepEqual(r.ledger, [
    { receipt: "R1", desk: expected, rev: expected === "Maple" ? 2 : 1 },
  ]);
  const idx = (kind) => r.events.findIndex((e) => e.kind === kind);
  assert.ok(idx("queued") < idx("injected"));
  assert.ok(idx("receipt") >= 0);
  const firstAware = r.events.findIndex(
    (e) => e.kind === "model" && e.detail.includes("saw correction"),
  );
  assert.ok(firstAware > idx("injected"));
  assert.equal(r.decisions.at(-1).sawNote, true);
  assert.equal(
    r.decisions[0].proposal,
    r.layout === "batch" ? "read_slip + dispatch" : "read_slip",
  );
  if (r.queue === "follow") assert.equal(firstEvidence(r), "parcel");
  if (r.timing === "dispatched") assert.ok(idx("receipt") < idx("queued"));
  if (r.timing === "reading" && r.layout === "batch") {
    assert.equal(idx("queued") < idx("turn_end"), true);
    assert.ok(
      idx(r.gate === "checked" ? "rejected" : "receipt") < idx("injected"),
    );
  }
}
assert.equal(ids.size, 16);
for (const c of bellCards) {
  const wire = ticket(c, "turn/steer", c.intended);
  assert.deepEqual(
    Object.keys(wire.params).sort(),
    [...a.contracts[wire.method].required].sort(),
  );
  const intr = ticket(c, "turn/interrupt", c.intended);
  assert.deepEqual(
    Object.keys(intr.params).sort(),
    [...a.contracts[intr.method].required].sort(),
  );
  assert.ok(!deliverTicket(c, intr).satisfied);
}
assert.equal(
  deliverTicket(bellCards[0], ticket(bellCards[0], "turn/steer", "turn-7"))
    .satisfied,
  true,
);
assert.equal(
  deliverTicket(bellCards[1], ticket(bellCards[1], "turn/steer", "turn-7"))
    .status,
  "rejected",
);
assert.deepEqual(
  deliverTicket(bellCards[1], ticket(bellCards[1], "turn/steer", "turn-8")),
  { status: "accepted", changed: "turn-8", satisfied: false },
);
assert.equal(
  deliverTicket(bellCards[2], ticket(bellCards[2], "turn/steer", "turn-9"))
    .status,
  "rejected",
);
for (const mode of ["code", "conversation", "both"]) {
  const d = restoreDesk(initialDesk(), mode);
  assert.equal(d.tally, 2);
  assert.equal(d.receipt, "R1 · Willow");
  assert.equal(d.label, mode === "conversation" ? "Mappel" : "Maple");
  assert.equal(
    d.conversation,
    mode === "code" ? "Maple authorized" : "Order opened",
  );
  assert.equal(Boolean(redirectDesk(d, "R1").desk.redirect), mode === "code");
}
const ok = redirectDesk(restoreDesk(initialDesk(), "code"), "R1").desk;
assert.deepEqual(redirectDesk(ok, "R1").desk, ok);
assert.ok(
  !redirectDesk(restoreDesk(initialDesk(), "code"), "R2").desk.redirect,
);
console.log(
  "PASS all 16 distinct native Pi receipts, injection order, decision visibility, generated Codex contract fields, stale/idle/wrong-recipient packets, three rewind scopes and one separate forwarding effect.",
);
