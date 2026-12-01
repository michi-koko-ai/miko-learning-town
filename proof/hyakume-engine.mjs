import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  acts,
  cues,
  counters,
  tickets,
  performance,
  predictions,
} from "../dist/hyakume-engine.mjs";

const program = fileURLToPath(
  new URL("../dist/examples/hundred_lantern_rehearsal.py", import.meta.url),
);
const native = JSON.parse(
  execFileSync(process.env.LANGGRAPH_PYTHON || "python3", [program], {
    encoding: "utf8",
  }),
);
const observed = [];
for (const ticket of Object.values(tickets))
  for (const counter of Object.keys(counters))
    for (const cue of Object.keys(cues)) {
      const frames = performance(ticket, cue, counter),
        end = frames.at(-1);
      observed.push({
        cue,
        counter,
        calls: end.calls,
        original_saved_desk: ticket.old,
        live_register: ticket.live,
        case_desk: end.desk,
        result: end.result,
        receipts: end.receipts,
      });
      assert.ok(frames.every((frame) => frame.receipts[0] === ticket.old));
    }
assert.deepEqual(observed, native);
assert.deepEqual(
  acts.map((a) =>
    predictions(performance(tickets[a.ticket], a.cue, a.counter).at(-1)),
  ),
  [
    { read: "no", effect: "quiet" },
    { read: "yes", effect: "new" },
    { read: "no", effect: "new" },
    { read: "no", effect: "new" },
    { read: "no", effect: "reused" },
    { read: "yes", effect: "conflict" },
  ],
);
console.log(
  "PASS 16 stage performances agree with real LangGraph checkpoints and SQLite tools on new calls, original and live desks, case state, tool response and every receipt. All six missions match.",
);
