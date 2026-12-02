import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  cases,
  defaults,
  simulate,
  judge,
  replay,
} from "../dist/examples/komorebi.mjs";
const cards = [],
  bossWinners = [];
for (const sequenceMemory of [false, true])
  for (const selectorMemory of [false, true])
    for (const reuseTicket of [false, true]) {
      const policy = { sequenceMemory, selectorMemory, reuseTicket };
      if (
        [cases.maple, cases.dusk].every((o) =>
          Object.values(judge(simulate(o, policy))).every(Boolean),
        )
      )
        bossWinners.push(policy);
      for (let length = 1; length <= 8; length++)
        for (let n = 0; n < 2 ** length; n++) {
          const weather = n
            .toString(2)
            .padStart(length, "0")
            .replaceAll("0", "C")
            .replaceAll("1", "O");
          for (const kind of ["bridge", "choice"])
            cards.push({
              format: "komorebi-1",
              order: { id: "TEST", kind, weather },
              policy,
            });
        }
    }
assert.deepEqual(bossWinners, [
  { sequenceMemory: false, selectorMemory: false, reuseTicket: true },
]);
assert.equal(simulate(cases.gate, defaults)[1].root, "SUCCESS");
assert.deepEqual(
  simulate(cases.gate, { ...defaults, sequenceMemory: false })[1].events,
  ["permit:closed", "bridge:invalid"],
);
const takeover = simulate(cases.ferry, {
  sequenceMemory: false,
  selectorMemory: false,
  reuseTicket: true,
});
assert.deepEqual(takeover[1].events, [
  "permit:open",
  "bridge:step1",
  "ferry:invalid",
]);
assert.equal(takeover.at(-1).charges, 1);
const bounce = simulate(cases.maple, {
  sequenceMemory: false,
  selectorMemory: false,
  reuseTicket: false,
});
assert.equal(bounce.at(-1).charges, 2);
assert.throws(() => simulate({ ...cases.gate, weather: "O*" }, defaults));
assert.throws(() => replay({ format: "other" }));
const py = process.env.KOMOREBI_PYTHON || "python3";
const version = execFileSync(
  py,
  ["-c", "import importlib.metadata as m;print(m.version('py_trees'))"],
  { encoding: "utf8" },
).trim();
assert.equal(version, "2.6.0");
const reader = fileURLToPath(
  new URL("../dist/examples/komorebi.py", import.meta.url),
);
const dir = mkdtempSync(path.join(tmpdir(), "komorebi-reference-"));
try {
  const batch = path.join(dir, "cards.json");
  writeFileSync(batch, JSON.stringify(cards));
  const reference = JSON.parse(
    execFileSync(py, [reader, "--batch", batch], {
      encoding: "utf8",
      maxBuffer: 40 * 1024 * 1024,
    }),
  );
  assert.equal(reference.length, cards.length);
  for (const [i, card] of cards.entries())
    assert.deepEqual(
      replay({ ...card, frames: ["untrusted"] }),
      reference[i],
      JSON.stringify(card),
    );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(
  "PASS " +
    cards.length +
    " cards matched py_trees " +
    version +
    " bell-by-bell, including permit reads, travel steps, interruption order, receipt effects and terminal states. Exactly one wiring passed both leaf-spirit contracts.",
);
