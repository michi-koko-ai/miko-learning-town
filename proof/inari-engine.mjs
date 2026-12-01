import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  argument,
  audit,
  grade,
  modes,
  punches,
  simulate,
  tickets,
} from "../dist/inari-engine.mjs";
const program = fileURLToPath(
  new URL("../dist/examples/inari_mask_counter.py", import.meta.url),
);
const native = JSON.parse(
  execFileSync(process.env.MCP_PYTHON || "python3", [program], {
    encoding: "utf8",
  }),
);
assert.equal(native.rows.length, 60);
const protocols = { legacy: "2025-11-25", auto: "2026-07-28" };
const seen = new Set();
for (const punch of Object.keys(punches))
  for (const mode of Object.keys(modes)) {
    const rows = native.rows.filter(
      (r) => r.mode === mode && r.punch === punch,
    );
    assert.equal(rows.length, tickets.length);
    for (const [i, t] of tickets.entries()) {
      const r = rows[i],
        frames = simulate(t, argument(t), mode, punch),
        end = frames.at(-1);
      assert.equal(protocols[mode], r.protocol);
      assert.deepEqual(t.open, r.open);
      assert.equal(t.named || null, r.supplied);
      assert.equal(Boolean(t.flex), r.explicitly_flexible);
      assert.deepEqual(
        [
          end.trace,
          end.receipts,
          end.vouchers,
          end.entries,
          end.questions,
          end.response,
        ],
        [
          r.trace,
          r.receipts,
          r.vouchers,
          r.tool_entries,
          r.questions.length,
          r.response,
        ],
      );
      assert.equal(grade(t, argument(t), end), "");
      seen.add([i, mode, punch].join("/"));
    }
  }
assert.equal(seen.size, 60);
assert.equal(
  audit("commit").every((r) => r.balanced),
  true,
);
for (const p of ["entry", "answer"])
  assert.ok(audit(p).some((r) => !r.balanced));
for (const [i, t] of tickets.entries())
  for (const arg of ["flex", "blank", "River", "Hill"]) {
    const end = simulate(t, arg).at(-1);
    assert.equal(
      Boolean(grade(t, arg, end)),
      arg !== argument(t),
      i + " " + arg,
    );
  }
console.log(
  "PASS 60 browser simulations matched MCP SDK " +
    native.mcp +
    " on negotiated revision, trace, starts, questions, reservations, vouchers and response. All 40 evidence grades checked.",
);
