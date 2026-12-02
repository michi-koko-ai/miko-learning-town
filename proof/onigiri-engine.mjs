import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import {
  orders,
  initial,
  plan,
  replay,
  stops,
  asProblem,
  ghost,
  delivered,
} from "../dist/examples/onigiri.mjs";
const input = [];
for (const start of stops)
  for (const from of stops)
    for (const to of stops) {
      const plum = { id: "plum", from, to };
      input.push({ start, boxes: [plum] });
      for (const f of stops)
        for (const t of stops)
          input.push({ start, boxes: [plum, { id: "kelp", from: f, to: t }] });
    }
const cases = input.map((order) => {
  const pddl = asProblem(order);
  const samples = [false, true].map((relaxed) => {
    const moves = plan(order, initial(order), relaxed),
      frames = replay(order, moves, relaxed);
    assert.ok(delivered(order, frames.at(-1).facts));
    assert.ok(frames.every((f) => f.ok));
    return { relaxed, moves, frames };
  });
  assert.ok(samples[1].moves.length <= samples[0].moves.length);
  return { pddl, samples };
});
assert.equal(cases.length, 270);
const real = replay(orders.relay, ghost),
  imaginary = replay(orders.relay, ghost, true);
assert.equal(real.length, 3);
assert.deepEqual(real.at(-1).missing, ["at mill"]);
assert.equal(real.at(-1).ok, false);
assert.deepEqual(real.at(-1).facts, real[1].facts);
assert.ok(imaginary[3].facts.includes("empty"));
assert.equal(
  imaginary[3].facts.filter((f) => f.startsWith("carrying ")).length,
  2,
);
assert.ok(delivered(orders.relay, imaginary.at(-1).facts));
assert.equal(plan(orders.relay).length, 10);
assert.equal(plan(orders.relay, initial(orders.relay), true).length, 6);
assert.throws(() => initial({ start: "moon", boxes: [] }));
assert.throws(() => replay(orders.first, ["fly kelp"]));
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "onigiri-proof-"));
try {
  const batch = path.join(temp, "orders.json");
  fs.writeFileSync(batch, JSON.stringify(cases));
  const runner = fileURLToPath(
    new URL("onigiri-reference.py", import.meta.url),
  );
  execFileSync(process.env.ONIGIRI_PYTHON || "python3", [runner, batch, temp], {
    stdio: "inherit",
  });
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
console.log(
  "PASS 270 orders, 540 shortest-plan lengths and complete transition traces. Both-lunch relay 10 real and 6 relaxed. Ghost held at move 3; real state unchanged.",
);
