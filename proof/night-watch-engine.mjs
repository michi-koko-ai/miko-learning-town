import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { standard, shift, receipt } from "../dist/examples/night-watch.mjs";

const run = (c) => shift({ ...standard, ...c });
assert.equal(run({}).at(-1).bell, 11);
assert.equal(run({ barrier: true }).at(-1).bell, 14);
assert.deepEqual(run({ bay: false }).at(-1).conflict, {
  job: "K1",
  owner: "Michi",
  tile: "B",
});
assert.equal(run({ bay: false, cart: 1, scan: 8 }).at(-1).conflict, null);
assert.equal(run({ gate: false }).at(-1).conflict.job, "M3");
assert.throws(() => receipt(standard, 99));
assert.throws(() => shift({ ...standard, cart: 0 }));
const logs = [];
for (let cart = 1; cart <= 8; cart++)
  for (let scan = 1; scan <= 8; scan++) {
    for (const bay of [false, true])
      for (const gate of [false, true])
        for (const barrier of [false, true]) {
          const config = { cart, scan, bay, gate, barrier },
            trace = shift(config),
            end = trace.at(-1);
          if (bay && gate) {
            assert.equal(end.conflict, null);
            assert.equal(
              end.bell,
              (barrier ? Math.max(1, scan) + cart : Math.max(scan, 1 + cart)) +
                4,
            );
            assert.deepEqual(end.positions, { Michi: "C", Koko: "A" });
          }
          if (end.conflict) assert.ok(!end.started.includes(end.conflict.job));
          logs.push(receipt(config, trace.length - 1));
        }
  }
logs.push(receipt(standard, 2));
const python = `import sys,json,runpy
checker=runpy.run_path("dist/examples/night-watch-check.py")["check"]
logs=json.load(sys.stdin)
for log in logs: checker(log)
logs[-1]["frames"][-1]["finished"]=["M2"]
try: checker(logs[-1])
except ValueError: pass
else: raise AssertionError("accepted a false completion receipt")
print("Independent graphlib replay matched 512 wiring/timing combinations and one partial shift; rejected a forged arrival.")`;
const result = spawnSync("python3", ["-c", python], {
  input: JSON.stringify(logs),
  encoding: "utf8",
});
assert.equal(result.status, 0, result.stderr);
console.log(result.stdout.trim());
