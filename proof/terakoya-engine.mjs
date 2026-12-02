import { execFileSync } from "node:child_process";
import { mkdtempSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import {
  skills,
  parameters,
  updateBelief,
  beliefs,
  cards,
  nextCard,
  answer,
  beginRescue,
  act,
} from "../dist/examples/terakoya.mjs";
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, [a, b].join(" vs "));
close(updateBelief(0.25, true).afterEvidence, 90 / 165);
close(updateBelief(0.25, true).next, 0.6);
close(updateBelief(0.25, false).afterEvidence, 10 / 235);
for (let units = 0; units <= 100; units++) {
  const prior = units / 100;
  for (const guess of [0.05, 0.25, 0.5, 0.7]) {
    for (const correct of [true, false]) {
      const { afterEvidence, next } = updateBelief(prior, correct, {
        ...parameters,
        guess,
      });
      const known = prior * 10000,
        newToSkill = 10000 - known;
      const matches = correct ? known * 0.9 : known * 0.1,
        other = newToSkill * (correct ? guess : 1 - guess);
      close(afterEvidence, matches / (matches + other));
      close(next, (matches + 0.12 * other) / (matches + other));
    }
  }
}
const sample = (bits, hints) => {
  let book = [];
  for (let i = 0; i < 4; i++) {
    const c = nextCard(book);
    assert.equal(c.skill, skills[i]);
    const right = Boolean(bits & (1 << i)),
      assisted = Boolean(hints & (1 << i));
    const chosen = right ? c.skill : skills.find((s) => s !== c.skill);
    const after = answer(book, c.id, chosen, assisted);
    assert.equal(after.length, book.length + 1);
    if (!right) assert.equal(answer(after, nextCard(after).id, "model"), after);
    const corrected = right ? after : answer(after, c.id, c.skill);
    assert.deepEqual(beliefs(after), beliefs(corrected));
    const row = corrected.at(-1);
    assert.deepEqual(row, {
      id: c.id,
      first: chosen,
      hinted: assisted,
      caught: true,
    });
    book = corrected;
  }
  return book;
};
for (let bits = 0; bits < 16; bits++)
  for (let hints = 0; hints < 16; hints++) {
    let book = sample(bits, hints);
    const rank = skills.map((skill, i) => ({
      skill,
      estimate:
        hints & (1 << i)
          ? 0.25
          : bits & (1 << i)
            ? 0.6
            : updateBelief(0.25, false).next,
    }));
    rank.sort((a, b) => a.estimate - b.estimate);
    assert.equal(nextCard(book).skill, rank[0].skill);
    while (nextCard(book)) {
      const c = nextCard(book);
      book = answer(book, c.id, c.skill);
      assert.equal(new Set(book.map((r) => r.id)).size, book.length);
    }
    assert.equal(book.length, cards.length);
  }
for (const location of ["East rack", "Bridge rack"]) {
  let run = beginRescue(location);
  for (const [bad, good] of [
    ["guess", "lookup"],
    ["other", "own"],
    ["pretend", "scan"],
    ["forget", "store"],
    [
      location === "East rack" ? "bridge" : "east",
      location === "East rack" ? "east" : "bridge",
    ],
  ]) {
    const before = structuredClone(run),
      attempt = act(run, bad);
    assert.equal(attempt.ok, false);
    assert.deepEqual(attempt.run, before);
    assert.deepEqual(run, before);
    const result = act(JSON.parse(JSON.stringify(run)), good);
    assert.equal(result.ok, true);
    run = result.run;
    if (run.phase === "resume") {
      assert.equal(run.reply, null);
      assert.deepEqual(JSON.parse(run.stored), {
        ticket: "U4",
        rack: location,
      });
    }
  }
  assert.equal(run.calls, 1);
  assert.equal(run.receipt, "U4 · " + location);
  assert.equal(act(run, "scan").ok, false);
}
console.log(
  "PASS 808 evidence updates against a cohort calculation, 256 correct/hinted first-round combinations, fresh-case selection through all twelve catches, and both resumable umbrella rescues.",
);

const scratch = mkdtempSync(join(tmpdir(), "chalk-module-"));
try {
  const alias = join(scratch, "download.mjs");
  symlinkSync(
    fileURLToPath(new URL("../dist/examples/terakoya.mjs", import.meta.url)),
    alias,
  );
  for (const [args, next, receipt] of [
    [[], "ink-jar", "U4 · East rack"],
    [["--all-correct", "--bridge"], "firefly-path", "U4 · Bridge rack"],
    [["--hint"], "ink-jar", "U4 · East rack"],
  ]) {
    const data = JSON.parse(
      execFileSync(process.execPath, [alias, ...args], { encoding: "utf8" }),
    );
    assert.equal(data.nextCase, next);
    assert.equal(data.receipt, receipt);
    assert.equal(data.reads, 1);
    if (args.includes("--hint")) assert.equal(data.estimates.harness, 0.25);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
console.log("PASS three CLI modes through a symlinked download.");
