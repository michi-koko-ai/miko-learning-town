import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { fitPractice, routeRehearsal } from "../dist/ajisai-studio.mjs";
const python = process.env.AJISAI_PYTHON || "python3",
  native = "dist/examples/ajisai.py";
const book = JSON.parse(execFileSync(python, [native]));
const embedded = fs
  .readFileSync("dist/ajisai.html", "utf8")
  .match(/<script id="archive" type="application\/json">([\s\S]*?)<\/script>/);
assert.deepEqual(JSON.parse(embedded[1]), book);
const field = JSON.parse(
  execFileSync(
    python,
    [
      "-c",
      `import runpy,itertools,json
fit=runpy.run_path("dist/examples/ajisai.py")["fit_bins"]
out=[]
for totals in [(8,8,8),(8,4,8)]:
 for hits in itertools.product(*(range(t+1) for t in totals)):
  bins=list(zip(hits,totals))
  out.append([bins,fit(bins)])
print(json.dumps(out))`,
    ],
    { maxBuffer: 1024 * 1024 },
  ),
);
for (const [bins, expected] of field) {
  const fitted = fitPractice(bins);
  assert.deepEqual(fitted.scores, expected);
  assert.equal(
    fitted.pools.reduce((n, p) => n + p.total, 0),
    bins.reduce((n, b) => n + b[1], 0),
  );
  for (const n of [0.5, 0.58, 0.6, 0.75, 0.9]) {
    const receipt = routeRehearsal(bins, "rain", n, book.decks.rain);
    assert.equal(receipt.tickets.length, 24);
    for (const [i, r] of receipt.tickets.entries()) {
      const card = book.decks.rain[i],
        auto = expected[Math.floor(i / 8)] >= n;
      assert.equal(r.action, auto ? "automatic" : "clerk");
      assert.equal(r.gate, auto ? card.proposed : card.actual);
    }
  }
}
assert.equal(field.length, 1134);
let cases = 0;
for (const [venue, modes] of Object.entries(book.results))
  for (const [mode, info] of Object.entries(modes))
    for (const [cut, stats] of Object.entries(info.cuts)) {
      const cards = book.decks[venue].filter(
        (c) => (mode === "raw" ? c.score : book.mapped[c.score]) >= Number(cut),
      );
      assert.equal(cards.length, stats.automatic);
      assert.equal(
        cards.filter((c) => c.actual !== c.proposed).length,
        stats.wrong,
      );
      assert.equal(24 - cards.length, stats.clerk);
      if (!cards.length) assert.equal(stats.risk, null);
      cases++;
    }
assert.equal(cases, 32);
console.log(
  "PASS 1,134 score ladders against scikit-learn, all 136,080 custom test ticket decisions, 32 baseline policies and the complete embedded practice archive.",
);
