import assert from "node:assert/strict";
import {
  compile,
  wiring,
  kitchen,
  launch,
  tick,
  revise,
  simulate,
  work,
  trace,
} from "../dist/examples/nagashi.mjs";
const ids = ["ticket", "rinse", "garnish", "chill", "serve"];
const pres = [[], [], [0], [1], [2, 3]];
// Shortest schedule by breadth-first search. Enumerate every feasible subset to start
// on this bell, including waiting. Zero means unstarted and -1 means completed.
function earliest(workers, mode, rinse) {
  const spans = [2, rinse, 2, 2, 1],
    releases = ids.map((_, i) =>
      mode === "ready" ? 0 : mode === "batch" ? 4 : i,
    );
  let states = [[0, 0, 0, 0, 0]];
  for (let time = 0; time < 32; time++) {
    const next = new Map();
    for (const s of states) {
      if (s[4] === -1) return time;
      const busy = s.filter((v) => v > 0).length;
      const ready = ids
        .map((_, i) => i)
        .filter(
          (i) =>
            s[i] === 0 &&
            releases[i] <= time &&
            pres[i].every((p) => s[p] === -1),
        );
      for (let mask = 0; mask < 2 ** ready.length; mask++) {
        const start = ready.filter((_, j) => (mask & (1 << j)) !== 0);
        if (start.length + busy > workers) continue;
        const active = [...s];
        for (const j of start) active[j] = spans[j];
        const n = active.map((t) => (t === 1 ? -1 : t > 1 ? t - 1 : t));
        next.set(n.join(","), n);
      }
    }
    states = [...next.values()];
  }
  throw Error("Bowl unreachable");
}
let valid = 0,
  variants = 0;
for (const order of ids)
  for (const rinse of ids)
    for (const noodles of ids)
      for (const topping of ids) {
        const choice = { order, rinse, noodles, topping };
        try {
          compile(choice);
          valid++;
        } catch (e) {
          assert.match(e.message, /Cycle|needs/);
        }
        variants++;
      }
assert.equal(valid, 1);
assert.equal(variants, 625);
assert.throws(() => compile({ ...wiring, order: "mystery" }), /source/);
assert.throws(() => compile({ ...wiring, order: "serve" }), /Cycle/);
assert.throws(() => compile({ ...wiring, order: "rinse" }), /rinsed noodles/);
let runs = 0,
  schedules = 0;
for (const workers of [1, 2])
  for (const mode of ["ready", "stream", "batch"])
    for (let rinseTicks = 1; rinseTicks <= 6; rinseTicks++) {
      const target = earliest(workers, mode, rinseTicks);
      schedules++;
      for (const stock of ["full", "empty"])
        for (const guest of ["approved", "ask", "decline"])
          for (const flavour of ["plum", "shiso"]) {
            const s = simulate({
                workers,
                mode,
                rinseTicks,
                stock,
                guest,
                flavour,
              }),
              events = trace(s);
            assert.ok(s.outcome);
            assert.ok(
              !Object.values(s.nodes).some((n) => n.status === "running"),
            );
            for (const t of Object.values(s.nodes).filter(
              (n) => n.start !== null,
            )) {
              assert.ok(t.release <= t.start);
              assert.ok(t.end <= s.time);
              const event = s.log.find(
                (e) => e.id === t.id && e.event === "start",
              );
              assert.ok(event);
              for (const [arg, ref] of Object.entries(event.refs)) {
                const parent = s.nodes[ref];
                assert.equal(parent.status, "done");
                assert.ok(
                  parent.end <= t.start,
                  "started before input returned",
                );
                assert.equal(t.args[arg], parent.out);
              }
            }
            for (let t = 0; t < s.time; t++) {
              const active = events.filter((e) => e.start <= t && t < e.end);
              assert.equal(
                new Set(active.map((e) => e.worker)).size,
                active.length,
              );
              assert.ok(active.length <= workers);
            }
            assert.equal(
              work(s),
              events.reduce((total, e) => total + e.end - e.start, 0),
            );
            if (stock === "full") {
              assert.equal(s.time, target);
              assert.equal(work(s), 7 + rinseTicks);
              assert.equal(s.receipt.flavour, flavour);
            }
            if (stock === "empty" && guest === "decline") {
              assert.equal(s.outcome, "handed back");
              assert.equal(s.receipt, null);
              assert.equal(s.nodes.serve.start, null);
            }
            if (stock === "empty" && guest !== "decline") {
              assert.equal(s.receipt.flavour, "yuzu");
              assert.equal(s.nodes.serve.refs.topping, "backup");
              assert.ok(s.revised);
            }
            assert.equal(
              s.log.filter((e) => e.id === "serve" && e.event === "done")
                .length,
              s.receipt ? 1 : 0,
            );
            assert.equal(tick(s).ok, false);
            assert.equal(launch(s, "serve").ok, false);
            if (stock === "empty")
              assert.equal(s.log.filter((e) => e.event === "replan").length, 1);
            runs++;
          }
    }
const failed = kitchen({ stock: "empty", guest: "ask" });
assert.equal(launch(failed, "garnish").ok, false);
assert.equal(launch(failed, "ticket", 0).ok, true);
assert.equal(launch(failed, "rinse", 0).ok, false);
assert.equal(launch(failed, "rinse", 1).ok, true);
tick(failed);
tick(failed);
launch(failed, "garnish");
tick(failed);
launch(failed, "chill");
tick(failed);
assert.equal(launch(failed, "serve").ok, false);
assert.equal(revise(failed, "switch").ok, false);
assert.equal(revise(failed, "ask").ok, true);
assert.equal(revise(failed, "ask").ok, false);
assert.equal(launch(failed, "backup").ok, false);
assert.equal(launch(failed, "ask").ok, true);
tick(failed);
launch(failed, "backup");
tick(failed);
tick(failed);
launch(failed, "serve");
tick(failed);
assert.deepEqual(failed.receipt, {
  kind: "bowl",
  order: "N7",
  batch: "B2",
  flavour: "yuzu",
});
assert.equal(failed.time, 8);
const stopped = simulate({ stock: "empty", guest: "decline", rinseTicks: 6 });
assert.equal(stopped.nodes.rinse.status, "cancelled");
assert.equal(stopped.nodes.rinse.end, 5);
assert.equal(simulate({ short: true }).outcome, "topped");
assert.throws(() => kitchen({ short: true, stock: "empty" }));
console.log(
  "PASS",
  variants,
  "candidate wirings,",
  schedules,
  "independent shortest-schedule searches,",
  runs,
  "runtime configurations, actual reference binding, worker exclusivity, permission, cancellation and joins.",
);
