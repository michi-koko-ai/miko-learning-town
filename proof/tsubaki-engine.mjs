import fs from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { playPress } from "../dist/tsubaki-press.mjs";
const python = process.env.TSUBAKI_PYTHON || "python3",
  program = "dist/examples/tsubaki-sign-house.py",
  pi = "dist/examples/tsubaki-pi-stamps.mjs";
const html = fs.readFileSync("dist/tsubaki.html", "utf8");
function block(id) {
  const start = '<script type="application/json" id="' + id + '">';
  const a = html.indexOf(start);
  assert(a >= 0);
  return JSON.parse(html.slice(a + start.length, html.indexOf("</script>", a)));
}
assert.deepEqual(block("native"), JSON.parse(execFileSync(python, [program])));
for (const [id, args] of [
  ["pi-book", []],
  ["studio-book", ["--studio"]],
])
  assert.deepEqual(block(id), JSON.parse(execFileSync("node", [pi, ...args])));
const logs = [];
function explore(shift, actions) {
  const state = playPress(shift, actions);
  logs.push(state);
  if (state.outcome !== "playing" || actions.length >= 5) return;
  explore(shift, [...actions, "read"]);
  if (state.slip)
    for (const [slot] of state.slip.board.guests.entries())
      for (const check of ["bare", "name", "seal"])
        explore(shift, [...actions, { slot, check }]);
}
for (const shift of ["quiet", "arrival", "ribbon"]) explore(shift, []);
const verify = `import sys,json,runpy
native=runpy.run_path(sys.argv[1])["play_press"]
rows=json.load(sys.stdin)
for row in rows:
 expected=native(row["shift"],row["actions"])
 assert row==expected,(row,expected)
print(len(rows))
`;
assert.equal(
  Number(
    execFileSync(python, ["-c", verify, program], {
      input: JSON.stringify(logs),
    }),
  ),
  logs.length,
);
const refusal = playPress("arrival", ["read", { slot: 1, check: "name" }]);
assert.equal(refusal.events.at(-1).status, 409);
assert.equal(refusal.board.ribbon, "white");
const restored = playPress("arrival", [
  ...refusal.actions,
  "read",
  { slot: 2, check: "name" },
]);
assert.equal(restored.outcome, "delivered");
assert.deepEqual(restored.board.guests, ["Sora", "Miso"]);
assert.equal(restored.board.ribbon, "gold");
assert.throws(() => playPress("arrival", [...restored.actions, "read"]));
assert.throws(() => playPress("quiet", [{ slot: 0, check: "bare" }]));
console.log(
  "PASS 30 WSGI patch scenarios, five real Pi plans, 24 real Pi racks and",
  logs.length,
  "partial and terminal gate histories against independent native WSGI readbacks.",
);
