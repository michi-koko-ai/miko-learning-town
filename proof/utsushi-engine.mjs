import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  checkClipping,
  stack,
  trace,
  inspect,
  plateTypes,
  plateGraph,
  orders,
  pressReport,
  completedOrder,
  checkDispatch,
  dispatches,
  replay,
} from "../dist/examples/utsushi.mjs";
assert.equal(checkClipping(0, ["article", "announcement"], 1), true);
assert.equal(checkClipping(0, ["article", "announcement"], 2), false);
assert.equal(checkClipping(1, ["article"], 1), true);
assert.equal(checkClipping(1, ["article", "announcement"], 1), false);
const cases = [];
for (const a of plateTypes)
  for (const b of plateTypes) {
    const cards = plateGraph([a, b]);
    for (let mask = 0; mask < 8; mask++) {
      const ids = ["michi", "suzu", "poster"].filter((_, i) => mask & (1 << i));
      cases.push({
        cards,
        ids,
        people: inspect(cards, ids)
          .witnesses.map((x) => x.witness)
          .sort(),
      });
    }
  }
for (let copies = 0; copies <= 6; copies++) {
  const cards = stack(copies);
  for (let mask = 0; mask < 2 ** cards.length; mask++) {
    const ids = cards.filter((_, i) => mask & (1 << i)).map((c) => c.id);
    assert.deepEqual(
      inspect(cards, ids).witnesses,
      ids.length ? [{ witness: "Michi", platform: "East" }] : [],
    );
  }
}
const sql = `import sqlite3,json,sys
db=sqlite3.connect(":memory:")
db.execute("CREATE TABLE cards(id PRIMARY KEY, platform, method, observer, copied, consulted)")
for case in json.load(sys.stdin):
 db.execute("DELETE FROM cards")
 db.executemany("INSERT INTO cards VALUES(?,?,?,?,?,?)",[[c.get(k) for k in ("id","platform","kind","by","from","consulted")] for c in case["cards"]])
 rows=db.execute("""WITH RECURSIVE walk(id,claim) AS (
 SELECT id,platform FROM cards WHERE id IN (SELECT value FROM json_each(?))
 UNION SELECT parent.id,w.claim FROM walk w JOIN cards AS child ON child.id=w.id JOIN cards AS parent ON child.copied=parent.id AND parent.platform=w.claim WHERE child.method='copy'
 ) SELECT DISTINCT c.observer FROM walk w JOIN cards c ON c.id=w.id WHERE c.method='seen' ORDER BY c.observer""",(json.dumps(case["ids"]),))
 assert [r[0] for r in rows]==case["people"],case
`;
execFileSync("python3", ["-c", sql], { input: JSON.stringify(cases) });
assert.deepEqual(trace(plateGraph(["copy", "copy"]), "poster"), {
  path: ["poster", "michi", "suzu", "michi"],
  reason: "cycle",
});
assert.equal(trace(plateGraph(["unknown", "map"]), "poster").reason, "unknown");
assert.equal(
  trace([{ id: "x", platform: "East", kind: "copy", from: "y" }], "x").reason,
  "missing",
);
assert.equal(
  trace(
    [
      { id: "x", platform: "East", kind: "copy", from: "y" },
      { id: "y", platform: "West", by: "Michi", kind: "seen" },
    ],
    "x",
  ).reason,
  "different claim",
);
const duplicate = [
  { id: "a", platform: "West", kind: "seen", by: "Suzu" },
  { id: "b", platform: "West", kind: "seen", by: "Suzu" },
];
assert.equal(inspect(duplicate, ["a", "b"]).witnesses.length, 1);
assert.deepEqual(
  await Promise.all(
    dispatches.map(async (d) => (await checkDispatch(d)).reason || "verified"),
  ),
  ["train", "service", "seal", "verified"],
);
for (const prop of ["train", "service", "platform"]) {
  const sheet = structuredClone(dispatches[3]);
  sheet.data[prop] += "!";
  assert.equal((await checkDispatch(sheet)).reason, "seal");
}
assert.equal(
  (await checkDispatch({ ...dispatches[3], seal: "not base64!" })).reason,
  "seal",
);
const ticket = {
  version: 1,
  impressions: 2,
  walk: ["board", "press", "window"],
  root: "window",
  headcount: 1,
  pins: ["window", "suzu"],
  dispatch: dispatches[3],
  answer: "West",
  orders: orders.map((o, i) => {
    const receipt = pressReport(o.plates);
    const prediction = receipt.witnesses.length;
    assert.ok(completedOrder(i, o.plates, prediction));
    return { plates: o.plates, prediction, receipt };
  }),
};
assert.deepEqual(await replay(ticket), {
  platform: "West",
  impressions: 5,
  originals: 1,
  orders: 4,
});
for (const change of [
  (x) => (x.headcount = 3),
  (x) => (x.root = "board"),
  (x) => (x.pins = ["press", "suzu"]),
  (x) => (x.dispatch = dispatches[1]),
  (x) => (x.dispatch = dispatches[2]),
  (x) => (x.answer = "East"),
  (x) => x.orders[1].receipt.witnesses.push("Suzu"),
  (x) => x.orders[2].receipt.routes[0].path.pop(),
]) {
  const bad = structuredClone(ticket);
  change(bad);
  await assert.rejects(replay(bad));
}
console.log(
  "PASS 72 graph/search combinations compared with independent SQLite traversal, all print-pile subsets from three through nine notices, 4 dispatches, 3 signed-field edits, cycles, missing and mismatched claims, duplicate observers and 8 altered-ticket replays.",
);
