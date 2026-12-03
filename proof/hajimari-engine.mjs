import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  capture,
  parseCall,
  readTool,
  replay,
  claims,
  checks,
  verify,
  compare,
  checkedQuote,
} from "../dist/examples/hajimari/lantern.mjs";
const data = JSON.parse(
  readFileSync(
    new URL("../dist/examples/hajimari/captures.json", import.meta.url),
  ),
);
assert.equal(data.revision, "95c30bf2f45a0145d555808900312ac92a061a2f");
let accepted = 0,
  attempts = 0;
const ids = new Set();
for (const r of data.runs) {
  for (const rec of r.records) {
    const key = [r.mode, r.price, rec.id].join("/");
    assert.ok(!ids.has(key));
    ids.add(key);
    attempts++;
    const result = r.mode === "alone" ? null : replay(rec, r.price);
    if (result) {
      accepted++;
      assert.deepEqual(result.observation, rec.observation);
      assert.equal(result.call.name, rec.tool);
      assert.deepEqual({ [result.call.key]: result.call.value }, rec.arguments);
      assert.equal(typeof rec.next, "string");
    } else {
      assert.equal(rec.observation, undefined);
      assert.equal(rec.next, undefined);
    }
  }
}
assert.equal(attempts, 27);
assert.equal(accepted, 3);
assert.equal(compare(data, "agent").reply, "The sesame bun costs 3 coins.");
assert.equal(compare(data, "workflow").reply, "The plum bun costs 3 coins.");
assert.equal(compare(data, "alone").evidence, "No tool read");
const bounded = capture(data, "bounded", "plum").proposal;
assert.equal(parseCall(capture(data, "example", "plum").proposal), null);
for (const invalid of [
  bounded + "extra",
  bounded.replace("plum", "peach"),
  bounded.replace("bun:", "ferry:"),
  bounded.replace("read_tray", "unlock"),
  bounded + bounded,
])
  assert.equal(parseCall(invalid), null);
assert.throws(() => readTool({ name: "unknown" }, 3));
assert.throws(() => readTool(parseCall(bounded), 12));
for (const price of [2, 3, 4])
  assert.equal(
    checkedQuote(replay(capture(data, "bounded", "plum", price), price)),
    "The plum bun costs " + price + " coins.",
  );
const all = claims(data);
assert.equal(all.length, 7);
for (let mask = 0; mask < 8; mask++) {
  const enabled = checks.filter((_, i) => mask & (1 << i));
  const correct = all.filter(
    (card) =>
      verify(
        replay(capture(data, "bounded", "plum", card.price), card.price),
        card.fields,
        enabled,
      ).ok === card.expected,
  ).length;
  assert.equal(correct === 7, mask === 7);
}
assert.equal(verify(null, { bun: "plum", coins: 3 }).ok, false);
console.log(
  "PASS 27 native proposals, three received tool results and second turns, accepted tool arguments, rejected malformed and unapproved calls, three helper approaches, all eight checker wirings, and seven annotated answer cards.",
);
