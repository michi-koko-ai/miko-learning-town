import assert from "node:assert/strict";
import fs from "node:fs";
import {
  orders,
  clients,
  modes,
  scenarios,
  record,
  classify,
  commission,
} from "../dist/examples/suzunari/bells.mjs";
const data = JSON.parse(
  fs.readFileSync(
    new URL("../dist/examples/suzunari/traces.json", import.meta.url),
  ),
);
assert.equal(data.pi.length, 19);
assert.equal(data.openai.length, 20);
for (const mode of Object.keys(modes)) {
  for (const fault of Object.keys(scenarios))
    for (const budget of [1, 2]) {
      const r = record(data, mode, fault, budget);
      const stopped =
        mode !== "pi" &&
        (fault === "unknown" ||
          (mode === "raise" && ["offline", "argument"].includes(fault)));
      assert.equal(
        r.final,
        stopped
          ? "run stopped"
          : fault === "empty"
            ? "sold out"
            : budget === 1 && ["unknown", "argument", "offline"].includes(fault)
              ? "unknown"
              : "one bun",
      );
      const firstInvocations = ["unknown", "argument"].includes(fault) ? 0 : 1;
      const secondInvocations =
        r.final === "one bun" && fault !== "normal" ? 1 : 0;
      assert.equal(r.executions, firstInvocations + secondInvocations);
      assert.equal(r.turns, r.results.length + 1);
      if (stopped)
        assert.equal(
          r.stopped.name,
          fault === "offline" ? "UserError" : "ModelBehaviorError",
        );
      if (r.final === "sold out") assert.equal(classify(r.results[0]), "empty");
    }
}
for (const fault of ["unknown", "argument", "offline"])
  for (const name of ["findTray", "readTray"])
    for (const bun of ["plum", "plums"]) {
      const call = name + "(" + bun + ")",
        r = record(data, "pi", fault, 2, call),
        valid = call === "readTray(plum)";
      assert.equal(r.calls[1], call);
      assert.equal(classify(r.results[0]), "unknown");
      assert.equal(classify(r.results[1]), valid ? "stocked" : "unknown");
      assert.deepEqual(r.invocationsAfter, [
        Number(fault === "offline"),
        Number(fault === "offline") + Number(valid),
      ]);
    }
for (const [i, c] of clients.entries())
  for (const mode of Object.keys(modes))
    for (const budget of [1, 2]) {
      const expected =
        mode === ["pi", "raise", "default"][i] && (i === 1 || budget === 2);
      assert.equal(
        commission(data, c, mode, budget).every((x) => x.passed),
        expected,
      );
    }
assert.equal(new Set(orders.map((o) => o.id)).size, 6);
console.log(
  "PASS 30 standard harness/fault/budget combinations, all 12 playable repair calls, all 18 two-policy work-order designs and six distinct rewards.",
);
