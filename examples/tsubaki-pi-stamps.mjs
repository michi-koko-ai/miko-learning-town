// npm install @earendil-works/pi-coding-agent@0.79.3
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const { createEditToolDefinition } = await import(
  process.env.PI_AGENT_ENTRY || "@earendil-works/pi-coding-agent"
);
const blank = "Gate: Plum\nRibbon: white\n",
  dest = "notice.txt";
const ink = (oldText, newText) => ({ oldText, newText });
const plumWave = ink("Gate: Plum", "Gate: Wave"),
  waveBridge = ink("Gate: Wave", "Gate: Bridge"),
  whiteRed = ink("Ribbon: white", "Ribbon: red");
const plans = [
  { id: "pair", calls: [[plumWave, whiteRed]] },
  { id: "chain", calls: [[plumWave, waveBridge]] },
  { id: "two_calls", calls: [[plumWave], [waveBridge]] },
  { id: "stale", calls: [[plumWave], [ink("Gate: Plum", "Gate: Bridge")]] },
  { id: "one_cut", calls: [[ink("Gate: Plum", "Gate: Bridge")]] },
];
const custom = [];
const tiles = { P: plumWave, W: waveBridge, R: whiteRed };
for (const order of ["PWR", "PRW", "WPR", "WRP", "RPW", "RWP"]) {
  for (let cuts = 0; cuts < 4; cuts++) {
    const calls = [[]];
    [...order].forEach((key, i) => {
      if (i && cuts & (1 << (i - 1))) calls.push([]);
      calls.at(-1).push(tiles[key]);
    });
    custom.push({ id: "studio-" + order + "-" + cuts, calls });
  }
}
const requested = process.argv[2] === "--plan" && process.argv[3];
const studio = process.argv.includes("--studio");
const selected = requested
  ? [...plans, ...custom].filter((p) => p.id === requested)
  : studio
    ? custom
    : plans;
if (!selected.length) throw Error("Choose a plan ID printed by the workshop.");
const dir = await mkdtemp(path.join(os.tmpdir(), "tsubaki-ink-")),
  file = path.join(dir, dest),
  tool = createEditToolDefinition(dir);
try {
  const output = [];
  for (const plan of selected) {
    await writeFile(file, blank);
    const trace = [];
    for (const [i, edits] of plan.calls.entries()) {
      const before = await readFile(file, "utf8");
      let status = "written",
        message = "";
      try {
        const answer = await tool.execute("woodblock-" + i, {
          path: dest,
          edits,
        });
        message = answer.content.find((c) => c.type === "text")?.text || "";
      } catch (error) {
        status = "refused";
        message = String(error.message);
      }
      trace.push({
        edits,
        before,
        status,
        message,
        after: await readFile(file, "utf8"),
      });
    }
    output.push({
      id: plan.id,
      initial: blank,
      trace,
      final: await readFile(file, "utf8"),
    });
  }
  if (!requested && !studio) {
    assert(output[0].final.includes("Wave\nRibbon: red"));
    assert.equal(output[1].final, blank);
    assert.equal(output[1].trace[0].status, "refused");
    assert(output[2].final.startsWith("Gate: Bridge"));
    assert.equal(output[2].trace.length, 2);
    assert(output[3].final.startsWith("Gate: Wave"));
    assert.equal(output[3].trace[1].status, "refused");
    assert.equal(output[4].final, output[2].final);
  }
  if (studio) {
    assert.equal(output.length, 24);
    assert(output.some((p) => p.final === "Gate: Bridge\nRibbon: red\n"));
    assert(output.some((p) => p.final === blank));
  }
  console.log(JSON.stringify(output, null, 2));
} finally {
  await rm(dir, { recursive: true, force: true });
}
