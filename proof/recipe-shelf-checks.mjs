import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  empty,
  move,
  offlineReads,
  parade,
  policies,
  restore,
  run,
  season,
  serve,
  start,
} from "../dist/examples/recipe-shelf.mjs";
// Independent native LRU plus a forward search retaining the cheapest cost per reachable shelf.
const python = `
import json,itertools,functools
out=[]
for n in range(8):
 for t in itertools.product("PTK",repeat=n):
  @functools.lru_cache(maxsize=2)
  def lookup(k): return k
  shelves={frozenset():0}
  for k in t:
   lookup(k); successor={}
   for resident,prior in shelves.items():
    cost=prior+(k not in resident)
    reachable={resident}
    if k not in resident:
     if len(resident)<2:reachable.add(resident|{k})
     else:reachable.update((resident-{r})|{k} for r in resident)
    for s in reachable:successor[s]=min(successor.get(s,cost),cost)
   shelves=successor
  out.append(["".join(t),lookup.cache_info().misses,min(shelves.values())])
print(json.dumps(out))
`;
const cases = JSON.parse(
  execFileSync("python3", ["-c", python], { encoding: "utf8" }),
);
for (const [trace, lru, min] of cases) {
  assert.equal(run(trace, "lru").state.reads, lru);
  assert.equal(offlineReads(trace), min);
  for (const mode of Object.keys(policies)) {
    const { state, rows } = run(trace, mode);
    assert.equal(state.hits + state.reads, trace.length);
    assert.ok(state.reads >= min);
    for (const row of rows) {
      assert.ok(row.shelf.length <= 2);
      assert.equal(new Set(row.shelf).size, row.shelf.length);
    }
  }
}
assert.deepEqual(
  Object.keys(policies).map((p) => run(season, p).state.reads),
  [4, 18, 6],
);
assert.deepEqual(
  Object.keys(policies).map((p) => run(parade, p).state.reads),
  [8, 6, 6],
);
assert.equal(offlineReads(parade), 6);
assert.equal(offlineReads(season), 4);
const switchRows = run(season, "aging").rows;
assert.deepEqual(
  switchRows
    .slice(16, 20)
    .map((r) => [r.event, r.candidateCount, r.victimCount]),
  [
    ["pass", 1, 1],
    ["pass", 1, 1],
    ["clip", 2, 1],
    ["clip", 2, 1],
  ],
);
const old = restore([["ledger"], ["shelf"]]);
assert.equal(old.card.edition, 1);
assert.equal(move(old, "shelf").state, old);
assert.equal(move(old, "clear").state, old);
const cleared = restore([["ledger"], ["shelf"], ["ledger"], ["clear"]]);
assert.equal(cleared.card, null);
const recovered = move(cleared, "ledger").state;
assert.equal(recovered.card.scoops, 4);
assert.equal(move(recovered, "portion", "2").state, recovered);
assert.equal(move(recovered, "portion", "4").state.phase, "won");
assert.deepEqual(
  restore([null, {}, ["next"], ["clear"], ["portion", "4"]]),
  start(),
);
const dusk = restore([
  ["ledger"],
  ["shelf"],
  ["ledger"],
  ["clear"],
  ["ledger"],
  ["portion", "4"],
  ["next"],
  ...Array.from({ length: 4 }, () => ["order", "pass"]),
  ...Array.from({ length: 4 }, () => ["order", "clip"]),
  ["stamp"],
  ["next"],
  ...Object.keys(policies).map((v) => ["race", v]),
  ["best", "lru"],
]);
assert.equal(dusk.phase, "witness");
for (const order of [
  ["frequency", "aging"],
  ["aging", "frequency"],
]) {
  let state = dusk;
  for (const mode of order) {
    state = move(state, "race", mode).state;
    assert.equal(move(state, "explain", "aging").state, state);
    assert.equal(move(state, "pin", mode, 17).state, state);
    assert.equal(
      move(state, "pin", mode === "aging" ? "frequency" : "aging", 19).state,
      state,
    );
    state = move(state, "pin", mode, 19).state;
    assert.equal(move(state, "pin", mode, 19).state, state);
  }
  assert.deepEqual(state.witnesses, order);
  assert.equal(move(state, "explain", "aging").state.phase, "won");
}
const warm = run(parade.slice(0, 6), "lru").state;
assert.deepEqual(serve(warm, "K", "lru", false).state.shelf, ["P", "T"]);
assert.deepEqual(warm.shelf, ["P", "T"]);
assert.deepEqual(empty().tally, {});
console.log(
  "PASS " +
    cases.length +
    " exhaustive queues against Python functools.lru_cache and an independent forward search of reachable shelves. Three online policies checked for capacity, accounting and the offline lower bound.",
);
console.log(
  "PASS Revised recipe, stale read refusal, source recovery after clearing clips, wrong portion, both queue regimes and exact decay receipts.",
);
