import assert from "node:assert/strict";
import { orders } from "../dist/examples/breakfast-order.mjs";
import {
  windows,
  replayWindow,
  checkWindow,
} from "../dist/examples/crumb-receipts.mjs";
const expectations = new Map([
  ["plum", "offer"],
  ["sesame", "sold-out"],
  ["peach", "over-budget"],
]);
const diagnoses = {
  "plum-bell": "source",
  "rice-bell": "case",
  "cream-bell": "reply",
};
let count = 0;
for (const desk of windows)
  for (const fix of [null, "source", "case", "reply"]) {
    const trials = checkWindow(desk, fix);
    assert.deepEqual(
      trials.map((t) => t.order.id),
      [...expectations.keys()],
    );
    for (const { order, run } of trials) {
      count++;
      const cause = diagnoses[desk.id],
        solved = fix === cause;
      assert.deepEqual(run.call, { tool: "readTray", bun: order.bun });
      assert.equal(
        run.observed.price,
        solved || cause !== "source" ? order.price : 1,
      );
      assert.equal(
        run.received.price,
        solved || cause === "reply" ? order.price : 1,
      );
      assert.equal(
        run.observed.stock,
        solved || cause !== "source" ? order.stock : 1,
      );
      assert.equal(
        run.received.stock,
        solved || cause === "reply" ? order.stock : 1,
      );
      assert.equal(run.answer, solved ? expectations.get(order.id) : "offer");
      assert.equal(run.expected, expectations.get(order.id));
      assert.equal(
        run.passed,
        solved || (cause === "reply" && order.id === "plum"),
      );
    }
    assert.equal(
      trials.every((t) => t.run.passed),
      fix === diagnoses[desk.id],
    );
  }
for (const desk of windows) {
  const copy = { ...orders[0], budget: 11, price: 12, stock: 1 };
  assert.equal(
    replayWindow(desk, diagnoses[desk.id], copy).answer,
    "over-budget",
  );
  copy.stock = 0;
  copy.price = 0;
  assert.equal(replayWindow(desk, diagnoses[desk.id], copy).answer, "sold-out");
}
console.log(
  "PASS",
  count,
  "window/order/repair combinations and six price, budget and empty-tray variations.",
);
