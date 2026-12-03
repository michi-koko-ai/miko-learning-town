import assert from "node:assert/strict";
import { orders, fresh, step } from "./print-floor.mjs";
for (const job of orders) {
  let s = fresh(job.id);
  const act = (...actions) => {
    for (const a of actions) s = step(s, a);
  };
  act("stamp");
  assert.equal(s.done, false);
  act(job.edition === "saved" ? "easel" : "archive", "read", "press", "stamp");
  assert.equal(s.done, false);
  act(job.edition === "saved" ? "archive" : "easel", "read");
  if (!job.readable) {
    assert.equal(s.receipt.edition, "saved");
    act("ask");
  }
  act("press", "stamp");
  if (job.changes) {
    assert.match(s.feedback, /changed/);
    act("easel", "read", "press", "stamp");
  }
  assert.ok(s.done);
  assert.equal(s.receipt.edition, job.edition);
  console.log(job.name, s.receipt.source, s.receipt.text);
}

const { gradePolicy } = await import("./read-policy.mjs");
const picks = ["disk", "editor", "ask"];
for (const saved of picks)
  for (const open of picks)
    for (const closed of picks) {
      const all = gradePolicy({ saved, open, closed }).every((row) => row.ok);
      assert.equal(
        all,
        saved === "disk" && open === "editor" && closed === "ask",
      );
    }
console.log("All 27 policy wirings tested against five invitations.");
