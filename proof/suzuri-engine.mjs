import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
  symlinkSync,
  realpathSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import {
  id,
  mark,
  archive,
  chain,
  project,
  inkText,
  latestRead,
  stampBook,
  cuts,
  fold,
  evening,
  makeDesk,
  visit,
  readFile,
  changeJar,
  guestNote,
  labelOrder,
  jsonl,
  parseTeachingFile,
} from "../dist/examples/suzuri.mjs";
const codes = (a) => a.map((x) => mark(x.id)),
  short = (a, k) => codes(project(a, id(k)));
const base = archive();
assert.deepEqual(short(base, "b4"), ["a1", "a2", "b1", "b2", "b3", "b4"]);
assert.deepEqual(short(base, "c4"), ["a1", "a2", "c0", "c1", "c2", "c3", "c4"]);
assert.equal(latestRead(project(base, id("b4"))).glaze, "plum");
assert.equal(latestRead(project(base, id("c4"))).glaze, "matcha");
assert.deepEqual(project(base, null), []);
assert.throws(() => chain(base, "absent"));
assert.throws(() => chain([{ id: "one", parentId: "one" }], "one"));
const sdkArg = process.argv.indexOf("--pi-sdk"),
  sdk =
    sdkArg < 0
      ? null
      : await import(pathToFileURL(resolve(process.argv[sdkArg + 1])).href);
let sdkChecks = 0;
function compare(entries, leaf) {
  if (!sdk) return;
  const expected = project(entries, leaf).map((e) =>
    e.type === "message"
      ? e.message
      : e.type === "branch_summary"
        ? {
            role: "branchSummary",
            summary: e.summary,
            fromId: e.fromId,
            timestamp: Date.parse(e.timestamp),
          }
        : {
            role: "compactionSummary",
            summary: e.summary,
            tokensBefore: e.tokensBefore,
            timestamp: Date.parse(e.timestamp),
          },
  );
  assert.deepEqual(sdk.buildSessionContext(entries, leaf).messages, expected);
  sdkChecks++;
}
const passed = [];
let folds = 0;
for (let mask = 0; mask < 32; mask++)
  for (const cut of cuts) {
    const stamps = Object.keys(stampBook).filter((_, i) => mask & (1 << i)),
      f = fold(cut, stamps);
    const expected =
      (cut === "c1" && mask === 3) || (cut === "c2" && mask === 7);
    assert.equal(f.pass, expected);
    assert.equal(f.cost, stamps.length + f.tail.length);
    assert.deepEqual(f.entries.slice(0, -1), base);
    for (const leaf of f.entries) compare(f.entries, leaf.id);
    if (f.pass) passed.push(cut);
    folds++;
  }
assert.equal(folds, 224);
assert.deepEqual(passed, ["c1", "c2"]);
assert.equal(fold("c3", ["count", "wrap", "tray"]).paired, false);
assert.equal(fold("c2", ["count", "wrap", "lantern"]).copied, false);
const all = evening();
assert.deepEqual(short(all, "d4"), ["d4", "c4", "d2", "d3"]);
assert.deepEqual(short(all, "e1"), ["e1", "b2", "b3", "b4"]);
assert.deepEqual(codes(project(all)), short(all, "e1"));
assert.ok(codes(chain(all, id("d4"))).includes("d1"));
assert.ok(!short(all, "d4").includes("d1"));
for (const e of all) compare(all, e.id);
const prior = makeDesk(),
  read = readFile(prior),
  swapped = changeJar(read);
assert.deepEqual(countRaw(prior), [16, 3, 0]);
assert.equal(labelOrder(prior).reason, "missing");
assert.equal(latestRead(project(read.entries, read.leaf)).glaze, "yuzu");
assert.equal(labelOrder(swapped).reason, "stale");
const fresh = readFile(swapped),
  sent = labelOrder(fresh);
assert.equal(sent.ok, true);
assert.deepEqual(sent.state.receipts, [
  {
    ticket: "BELL-3",
    revision: 4,
    glaze: "sesame",
    buns: 3,
    wrap: "cedar",
    tray: "blue",
    bells: 1,
  },
]);
assert.equal(labelOrder(sent.state).state, sent.state);
function countRaw(s) {
  return [s.entries.length, s.file.revision, s.receipts.length];
}
let s = visit(sent.state, id("e1"));
assert.deepEqual(s.file, sent.state.file);
assert.deepEqual(s.receipts, sent.state.receipts);
s = readFile(s);
assert.equal(labelOrder(s).reason, "branch");
const note = guestNote(s, "  Keep <cedar> paper.  ");
assert.equal(inkText(note.entries.at(-1)), "Keep <cedar> paper.");
assert.equal(note.entries.at(-1).parentId, s.leaf);
assert.throws(() => guestNote(s, "  "));
assert.throws(() => guestNote(s, "a".repeat(161)));
for (const e of note.entries) {
  compare(note.entries, e.id);
  const f = parseTeachingFile(jsonl(note.entries, e.id));
  assert.deepEqual(f.entries, chain(note.entries, e.id));
  assert.deepEqual(project(f.entries), project(note.entries, e.id));
}
const header = '{"type":"session","version":3}';
assert.throws(() => parseTeachingFile("oops"));
assert.throws(() =>
  parseTeachingFile(header + '\n{"type":"message","id":"x","parentId":"z"}'),
);
const dir = mkdtempSync(join(tmpdir(), "suzuri-proof-"));
try {
  const module = join(dir, "reader.mjs");
  symlinkSync(
    fileURLToPath(new URL("../dist/examples/suzuri.mjs", import.meta.url)),
    module,
  );
  const run = (...args) =>
    execFileSync(process.execPath, [module, ...args], {
      encoding: "utf8",
      cwd: dir,
    });
  const file = join(dir, "branch.jsonl");
  writeFileSync(file, run("--export"));
  assert.equal(
    parseTeachingFile(readFileSync(file, "utf8")).header.cwd,
    realpathSync(dir),
  );
  assert.deepEqual(
    JSON.parse(run("--inspect", file)),
    JSON.parse(run("--show")),
  );
  assert.deepEqual(
    JSON.parse(run("--plum")).projected.map((x) => x.id),
    ["e1", "b2", "b3", "b4"],
  );
  if (sdk) {
    writeFileSync(file, jsonl(note.entries, note.leaf));
    const loaded = sdk.SessionManager.open(file, dir, dir);
    assert.equal(loaded.getLeafId(), note.leaf);
    assert.deepEqual(loaded.getEntries(), chain(note.entries, note.leaf));
    assert.deepEqual(
      loaded.buildSessionContext().messages,
      sdk.buildSessionContext(note.entries, note.leaf).messages,
    );
  }
} finally {
  rmSync(dir, { force: true, recursive: true });
}
console.log(
  "PASS " +
    folds +
    " ink budgets, both winning folds, nested and sibling compaction, stale reads, raw branch exports and four CLI modes." +
    (sdk
      ? " Matched " +
        sdkChecks +
        " selected-leaf projections to Pi and reopened an exported branch in SessionManager."
      : ""),
);
