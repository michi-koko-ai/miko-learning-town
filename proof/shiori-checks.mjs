import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  act,
  coverage,
  editionRows,
  floors,
  readers,
  request,
  restore,
  start,
} from "../dist/examples/shiori-register.mjs";

const folder = await mkdtemp(join(tmpdir(), "shiori-native-"));
try {
  // Pass the installed Pi package root to check the actual reader without an LLM account.
  const piRoot = process.argv[2] && resolve(process.argv[2]);
  const pi =
    piRoot &&
    (
      await import(pathToFileURL(join(piRoot, "dist/core/tools/read.js")))
    ).createReadToolDefinition(folder);
  const version =
    piRoot &&
    JSON.parse(await readFile(join(piRoot, "package.json"), "utf8")).version;
  let cases = 0,
    windows = 0;
  for (const [f, floor] of floors.entries()) {
    for (const edition of floor.change ? [1, 2] : [1]) {
      const rows = editionRows(floor, edition);
      await writeFile(join(folder, "register.txt"), rows.join("\n"));
      for (const page of [0, 1, 2]) {
        const offset = page * 3 + 1,
          expected = rows.slice(offset - 1, offset + 2).join("\n");
        const parse = (id) =>
          JSON.parse(request(id, page).match(/^[^(]+\((.*)\)$/)[1]);
        const cmd = parse("codex").cmd;
        assert.equal(
          cmd,
          "sed -n '" + offset + "," + (offset + 2) + "p' register.txt",
        );
        assert.equal(
          execFileSync(
            "sed",
            ["-n", offset + "," + (offset + 2) + "p", "register.txt"],
            { cwd: folder, encoding: "utf8" },
          ).trimEnd(),
          expected,
        );
        assert.deepEqual(parse("claude"), {
          file_path: "/town/register.txt",
          offset,
          limit: 3,
        });
        if (pi) {
          const result = await pi.execute("read-" + offset, parse("pi"));
          const text = result.content[0].text;
          assert.equal(text.split("\n\n")[0], expected);
          if (page < 2)
            assert.ok(text.includes("offset=" + (offset + 3)), text);
        }
        windows++;
      }
    }
    for (let mask = 0; mask < 8; mask++) {
      let state = { ...start(), floor: f };
      if (f === 2) state = act(state, "read", 0).state;
      for (const page of [0, 1, 2])
        if (mask & (1 << page)) state = act(state, "read", page).state;
      for (const pin of [0, ...coverage(state)]) {
        const pinned = pin ? act(state, "pin", pin).state : state;
        for (const answer of ["Pier", "Bakery", "Loft", "Missing"]) {
          const win =
            f === 0
              ? pin === 5 && answer === "Pier"
              : f === 1
                ? pin === 8 && answer === "Bakery"
                : mask === 7 && answer === "Missing";
          assert.equal(
            act(pinned, "answer", answer).state.cleared,
            win,
            JSON.stringify({ f, mask, pin, answer }),
          );
          cases++;
        }
      }
    }
  }
  assert.deepEqual(
    restore([
      {},
      null,
      ["next"],
      ["read", -1],
      ["read", 1, "bad"],
      ["pin", 9],
      ["answer", "Pier"],
    ]),
    start(),
  );
  console.log(
    "PASS " +
      cases +
      " combinations of current coverage, pinned line and answer across all three floors.",
  );
  console.log(
    "PASS " +
      windows +
      " bounded shell reads, Claude SDK request shapes and " +
      Object.keys(readers).length +
      " reader views." +
      (pi
        ? " Pi " +
          version +
          " executed all " +
          windows +
          " text reads and returned the expected rows and continuation hints."
        : ""),
  );
} finally {
  await rm(folder, { recursive: true, force: true });
}
