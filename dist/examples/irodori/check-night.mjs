import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dispatch, meetsContract } from "./night-policy.mjs";
const study = JSON.parse(
  readFileSync(new URL("./study.json", import.meta.url), "utf8"),
);
let policies = 0,
  small = 0,
  express = 0;
for (const plate of [0, 1])
  for (let capacity = 1; capacity <= 5; capacity++)
    for (const ranker of ["proxy", "exact"])
      for (const reader of ["first", "row"]) {
        policies++;
        const c = { plate, capacity, ranker, reader },
          receipts = study.shelf.asks.map((ask) => dispatch(study, c, ask));
        for (const r of receipts) {
          const q = study.shelf.asks.find((ask) => ask.id === r.id),
            job = study.workshop[plate].jobs.find((job) => job.id === r.id);
          assert.equal(r.found, job.order.slice(0, capacity).includes(q.page));
          assert.equal(
            r.selected,
            ranker === "proxy"
              ? job.order[0]
              : job.exact_order.find((id) => r.cart.includes(id)),
          );
          if (r.grounded) assert(r.rightPage && r.found);
          if (q.row === null && r.grounded)
            assert.deepEqual(r.answer.names, ["Fox", "Crane", "Koi"]);
        }
        if (meetsContract("pocket", c, receipts)) {
          assert(
            plate === 0 &&
              capacity === 4 &&
              ranker === "exact" &&
              reader === "row",
          );
          small++;
        }
        if (meetsContract("express", c, receipts)) {
          assert(plate === 1 && capacity === 1 && reader === "row");
          express++;
        }
      }
assert.deepEqual([policies, small, express], [40, 1, 2]);
console.log(
  "PASS 40 policies, 200 evidence receipts, one small-archive recipe and two valid one-page recipes.",
);
