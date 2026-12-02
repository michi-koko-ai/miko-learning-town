import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  base,
  teas,
  windowLabel,
  queryPlan,
  reference,
  letter,
  isDraft,
  runMemoryTool,
  full,
} from "../dist/examples/koyomi.mjs";
assert.equal(windowLabel(base[0]), "Mon onward");
assert.equal(
  windowLabel(letter({ begin: 7, end: 8, tea: "plum" }, 0)),
  "Sun only",
);
assert.equal(
  windowLabel(letter({ begin: 5, end: 8, tea: "plum" }, 0)),
  "Fri–Sun",
);
const cases = [
  [],
  [
    { tea: "plum", begin: 5, end: 6 },
    { tea: "plum", begin: 5, end: 6 },
  ],
];
for (let begin = 1; begin <= 7; begin++)
  for (let end = begin + 1; end <= 8; end++)
    for (const tea of teas) cases.push([{ tea, begin, end }]);
assert.equal(isDraft({ tea: "plum", begin: 7, end: 7 }), false);
assert.throws(() => queryPlan(16));
let calls = 0;
const read = (d, k) => {
  calls++;
  return reference(base, d, k);
};
assert.equal(runMemoryTool({ service_day: 3 }, read).status, "clarify");
assert.equal(
  runMemoryTool({ service_day: 3, known_by: 9 }, read).status,
  "invalid",
);
assert.equal(calls, 0);
assert.deepEqual(runMemoryTool({ service_day: 3, known_by: 4 }, read), {
  status: "observed",
  tea: "yuzu",
  source: "C",
});
assert.equal(calls, 1);
const fixtures = cases.map((ds) => {
  const notes = [...base, ...ds.map(letter)];
  return {
    ds,
    grid: Array.from({ length: 8 }, (_, k) =>
      Array.from({ length: 8 }, (_, d) => reference(notes, d, k).id),
    ),
  };
});
const script = `import json,sys,sqlite3,runpy
data=json.load(sys.stdin)
api=runpy.run_path("dist/examples/koyomi-check.py")
db=sqlite3.connect(":memory:")
db.execute("CREATE TABLE letters(seq INTEGER PRIMARY KEY,id TEXT,tea TEXT,logged INT,begins INT,ends INT)")
passed=[]
for i,case in enumerate(data["fixtures"]):
 rows=list(api["BASE"])+[(f"E{j+1}",d["tea"],7,d["begin"],d["end"]) for j,d in enumerate(case["ds"])]
 db.execute("DELETE FROM letters");db.executemany("INSERT INTO letters(id,tea,logged,begins,ends) VALUES(?,?,?,?,?)",rows)
 grid=api["grid"](rows)
 for mask,sql in enumerate(data["queries"]):
  if i and mask!=15:continue
  score=0
  for k in range(8):
   for d in range(8):
    got=db.execute(sql,{"known":k,"day":d}).fetchone() or (None,None)
    score+=got==grid[k][d]
    if mask==15:assert got[0]==case["grid"][k][d]
  if i==0:passed.append(score)
  if mask==15:assert score==64
assert [i for i,x in enumerate(passed) if x==64]==[15]
print("PASS 16 query policies over 64 date pairs. Only the complete policy matched all receipts. All 84 single amendments and a same-flavor same-day pair agreed across JavaScript lookup, native SQLite and chronological replay.")
`;
execFileSync("python3", ["-c", script], {
  input: JSON.stringify({
    fixtures,
    queries: Array.from({ length: full + 1 }, (_, i) => queryPlan(i)),
  }),
  stdio: ["pipe", "inherit", "inherit"],
});
