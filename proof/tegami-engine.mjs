import assert from "node:assert/strict";
import {
  slips,
  bindings,
  good,
  makeRun,
  pack,
  inspect,
  spool,
  chunks,
  googleStamp,
} from "../dist/examples/tegami.mjs";
import { reference } from "../dist/examples/tegami-pi.mjs";
const cases = [];
for (const provider of ["openai", "anthropic"])
  for (const first of Object.keys(slips))
    for (const second of Object.keys(slips)) {
      if (first === second) continue;
      for (const arrival of ["ordered", "reverse"])
        cases.push(makeRun(provider, first, second, arrival));
    }
for (const first of Object.keys(slips))
  for (const stream of ["early", "late", "absent"])
    cases.push(
      makeRun(
        "google",
        first,
        first === "K17" ? "M22" : "K17",
        "ordered",
        stream,
      ),
    );
let count = 0,
  goodCount = 0;
for (const run of cases) {
  const native = await reference(run);
  assert.deepEqual(pack(run), native);
  assert.ok(inspect(run, native, bindings(run, "id")).ok);
  for (const join of ["id", "position"])
    for (const memory of ["keep", "overwrite"])
      for (const layout of ["native", "text"]) {
        const candidate = pack(run, { join, memory, layout }),
          result = inspect(run, candidate, bindings(run, join));
        const matching =
          run.provider === "google" ||
          run.arrival === "ordered" ||
          join === "id";
        const survives =
          run.provider === "anthropic" ||
          memory === "keep" ||
          (run.provider === "google" && run.stream === "absent");
        assert.equal(
          result.ok,
          layout === "native" && matching && survives,
          JSON.stringify({ run, join, memory, layout, result }),
        );
        count++;
        if (result.ok) goodCount++;
      }
}
const swapped = makeRun(),
  wrong = pack(swapped, { ...good, join: "position" });
assert.equal(inspect(swapped, wrong).shape, true);
assert.deepEqual(
  inspect(swapped, wrong).mail.map((m) => m.actual),
  ["Pier 2", "Locker 3"],
);
const twins = makeRun("openai", "K17", "S14", "reverse"),
  twinsPacket = pack(twins, { ...good, join: "position" });
assert.equal(inspect(twins, twinsPacket).matched, true);
assert.equal(inspect(twins, twinsPacket).provenance, null);
assert.equal(
  inspect(twins, twinsPacket, bindings(twins, "position")).ok,
  false,
);
const duplicate = pack(swapped);
duplicate.at(-1).call_id = duplicate.at(-2).call_id;
assert.equal(inspect(swapped, duplicate).matched, false);
const g = makeRun("google");
assert.deepEqual(spool(chunks(g), "keep"), [
  googleStamp,
  googleStamp,
  googleStamp,
]);
assert.deepEqual(spool(chunks(g), "overwrite"), [googleStamp, null, null]);
const misplaced = pack(g);
misplaced[2].parts[0].thoughtSignature = misplaced[1].parts[0].thoughtSignature;
delete misplaced[1].parts[0].thoughtSignature;
assert.equal(inspect(g, misplaced).matched, true);
assert.equal(inspect(g, misplaced).continuity, false);
assert.throws(() => makeRun("google", "K17", "K17"));
assert.throws(() => makeRun("x"));
assert.throws(() => pack(g, { ...good, join: "size" }));
console.log(
  "PASS",
  cases.length,
  "distinct classroom histories matched Pi 0.79.3 exactly;",
  count,
  "wiring runs;",
  goodCount,
  "passed. Checked duplicate and swapped IDs, late and absent seals, misplaced metadata, tool errors and invalid settings.",
);
