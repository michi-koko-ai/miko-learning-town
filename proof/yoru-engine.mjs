import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  advance,
  counters,
  emptyDesks,
  explore,
  moves,
  parse,
  canRing,
  quiet,
  quietRoute,
  replay,
  start,
  tasks,
  canonical,
  applyAt,
} from "../dist/examples/yoru-quay.mjs";
import { runCrew, routes } from "../dist/examples/yoru-crew.mjs";
function audit(mode, count) {
  const visited = new Set(),
    early = [new Set(), new Set(), new Set()],
    lag = new Set();
  let schedules = 0;
  function walk(s, fired) {
    const key = canonical(s);
    visited.add(key);
    const complete = fired.length === count;
    assert.equal(quiet(s), complete);
    const predictions = [
      !s.desks.bell.jobs.length,
      emptyDesks(s),
      canRing(s.desks.bell),
    ];
    predictions.forEach((p, i) => {
      if (p && !complete) early[i].add(key);
    });
    if (complete && !predictions[2]) lag.add(key);
    // Every outstanding send must have exactly one custodian.
    for (const name of counters) {
      const d = s.desks[name];
      assert.equal(new Set(d.owed).size, d.owed.length);
      for (const id of d.owed) {
        const claims =
          s.river.filter((k) => k === "work-" + id || k === "ack-" + id)
            .length + counters.filter((n) => s.desks[n].parent === id).length;
        assert.equal(claims, 1);
      }
      if (name !== "bell" && (d.jobs.length || d.owed.length))
        assert.ok(d.parent);
      let here = name;
      const chain = new Set();
      while (s.desks[here].parent) {
        assert.ok(!chain.has(here));
        chain.add(here);
        here = tasks[s.desks[here].parent].from;
      }
      if (chain.size) assert.equal(here, "bell");
    }
    const options = moves(s);
    if (!options.length) {
      assert.equal(fired.length, count);
      assert.ok(predictions[2]);
      schedules++;
      return;
    }
    for (const action of options) {
      const { kind, id } = parse(action);
      if (kind === "run") assert.ok(!fired.includes(id));
      walk(advance(s, action, mode), kind === "run" ? [...fired, id] : fired);
    }
  }
  walk(start(), []);
  const summary = explore(mode);
  assert.equal(summary.states, visited.size);
  assert.equal(summary.schedules, schedules);
  assert.deepEqual(
    Object.values(summary.rules).map((r) => r.early),
    early.map((e) => e.size),
  );
  assert.equal(summary.rules.ribbons.waiting, lag.size);
  return {
    states: visited.size,
    schedules,
    early: early.map((r) => r.size),
    lag: lag.size,
  };
}
assert.deepEqual(audit("single", 2), {
  states: 5,
  schedules: 1,
  early: [2, 1, 0],
  lag: 1,
});
assert.deepEqual(audit("cross", 5), {
  states: 107,
  schedules: 3018,
  early: [93, 20, 0],
  lag: 12,
});
const distant = replay(["run-start"]),
  finished = replay(quietRoute);
assert.deepEqual(distant.desks.bell, finished.desks.bell);
assert.equal(quiet(distant), false);
assert.equal(quiet(finished), true);
assert.throws(() => advance(start(), "ack-mill"));
assert.throws(() => applyAt("bell", start().desks.bell, "work-shrine"));
for (const key of Object.keys(routes)) {
  const r = await runCrew(key);
  assert.equal(r.workers, 3);
  assert.equal(r.receipts.length, 13);
  let state = start();
  for (const receipt of r.receipts) {
    state = advance(state, receipt.move);
    assert.deepEqual(receipt.desks, state.desks);
    assert.deepEqual(receipt.river, state.river);
    assert.equal(receipt.applicationQuiet, quiet(state));
    assert.equal(receipt.keeperMayClose, canRing(state.desks.bell));
  }
  assert.equal(r.receipts.at(-1).keeperMayClose, true);
  if (key === "cross") {
    const extra = r.receipts.find((x) => x.move === "work-bridge");
    assert.deepEqual(extra.sent, ["ack-bridge"]);
    assert.equal(extra.desks.koko.parent, "mill");
    assert.ok(extra.desks.koko.jobs.includes("bridge"));
  } else {
    assert.equal(
      r.receipts.find((x) => x.move === "ack-bridge").desks.michi.parent,
      null,
    );
    assert.equal(
      r.receipts.find((x) => x.move === "work-ferry").desks.michi.parent,
      "ferry",
    );
  }
}
const directory = fileURLToPath(new URL("../dist/examples/", import.meta.url));
execFileSync("python3", [
  "-c",
  `import sys,zipfile,pathlib,tempfile,subprocess,json
d=pathlib.Path(sys.argv[1])
with zipfile.ZipFile(d/'yoru-workers.zip') as z:
 assert sorted(z.namelist())==['yoru-crew.mjs','yoru-quay.mjs','yoru-worker.mjs']
 for name in z.namelist(): assert z.read(name)==(d/name).read_bytes()
 with tempfile.TemporaryDirectory() as root:
  root=pathlib.Path(root)
  z.extractall(root/'kit')
  (root/'linked-kit').symlink_to(root/'kit',target_is_directory=True)
  for flags in [[],['--rejoin'],['--atlas']]:
   got=subprocess.check_output(['node',str(root/'linked-kit'/'yoru-crew.mjs'),*flags])
   assert json.loads(got) and got==subprocess.check_output(['node',str(d/'yoru-crew.mjs'),*flags])`,
  directory,
]);
console.log(
  "PASS independent work-count oracle, all 3,018 schedules, per-message custody and rooted parent chains, 107 configurations, both real three-worker receipts and byte-exact teaching kit.",
);

const { rainDrill, resend, receiveCopy } = await import(
  "../dist/examples/yoru-quay.mjs"
);
let drift = rainDrill();
drift = resend(drift, "N7/mill");
drift = receiveCopy(receiveCopy(drift));
assert.equal(drift.due, "N8/mill");
drift = resend(drift, "N8/mill");
drift = receiveCopy(drift);
assert.equal(drift.due, null);
assert.equal(drift.last, "applied");
drift = receiveCopy(drift);
assert.equal(drift.last, "duplicate");
assert.deepEqual(drift.applied, ["N8/mill"]);
console.log(
  "PASS dropped original, stale-night retransmission and idempotent duplicate receipt.",
);
