import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  slips,
  names,
  rules,
  house,
  openNative,
  castSlip,
  castCase,
  cases,
  recall,
  audit,
  beginFiling,
  fileSlip,
  previewFile,
  seatGuest,
  trayRows,
} from "../dist/examples/futaba.mjs";

const db = openNative(DatabaseSync);
let checked = 0;
for (let mask = 0; mask < 16; mask++) {
  const p = Object.fromEntries(
    rules.map((rule, i) => [rule.id, Boolean(mask & (1 << i))]),
  );
  const evaluated = audit(db, p);
  assert.equal(evaluated.length, 22);
  assert.equal(
    evaluated.every((x) => x.ok),
    mask === 15,
  );
  assert.deepEqual(
    evaluated.slice(0, 11).map((x) => x.ok),
    evaluated.slice(11).map((x) => x.ok),
  );
  for (const mirror of [false, true]) {
    const history = slips.map((x) => castSlip(x, mirror));
    for (const guest of names)
      for (let bell = 0; bell <= 7; bell++)
        for (const visit of ["spring", "rain", "snow", "new"])
          for (const voice of [null, ...names]) {
            const q = { guest, bell, visit, voice };
            // Independently interpret the rules from newest to oldest, resolving the visit override separately.
            const seen = (p.time ? history.slice(0, bell) : history)
              .toReversed()
              .filter((s) => (p.subject ? s.subject : s.speaker) === guest);
            let expected;
            if (voice)
              expected = seen.find(
                (s) => s.speaker === voice && s.scope === "usual",
              );
            else {
              const permitted = seen.filter(
                (s) => !p.authority || s.speaker === s.subject,
              );
              expected =
                permitted.find(
                  (s) => s.scope === "visit" && (!p.visit || s.visit === visit),
                ) || permitted.find((s) => s.scope === "usual");
            }
            const row = recall(db, q, p, mirror);
            assert.deepEqual(
              [row.action, row.tea, row.source],
              [
                voice
                  ? expected
                    ? "report"
                    : "unknown"
                  : expected
                    ? "pour"
                    : "ask",
                expected?.tea ?? null,
                expected?.id ?? null,
              ],
            );
            checked++;
          }
  }
}
assert.equal(audit(db, {}).filter((x) => x.ok).length, 4);
beginFiling(db);
assert.equal(recall(db, cases[0]).action, "unknown");
const wrong = { ...slips[0], subject: "Koko" };
const simulated = previewFile(db, slips[0], wrong);
assert.deepEqual(
  simulated.find((r) => r.guest === "Koko" && r.visit === "new").source,
  "P1",
);
assert.equal(
  recall(db, { guest: "Koko", visit: "new", bell: 1 }).action,
  "ask",
);
for (const s of slips.slice(0, 3)) fileSlip(db, s.id, s);
for (const mirror of [false, true])
  for (const c of cases) {
    const row = recall(db, castCase(c, mirror), house, mirror);
    assert.deepEqual([row.action, row.tea, row.source], c.want);
  }
assert.equal(
  recall(db, { guest: "Michi", voice: "Koko", bell: 5, visit: "new" }).row
    .words,
  slips[4].words,
);
let seats = 0;
for (const mirror of [false, true])
  for (let bell = 0; bell <= 7; bell++)
    for (const visit of ["spring", "snow", "rain", "new"]) {
      const sit = { mirror, bell, visit };
      assert.equal(trayRows(db, sit).length, 0);
      for (const guest of names) {
        const expected = recall(db, { bell, visit, guest }, house, mirror);
        for (const source of [null, ...slips.map((s) => s.id)]) {
          if (source !== expected.source)
            assert.equal(seatGuest(db, sit, guest, source).status, "declined");
        }
        assert.equal(
          seatGuest(db, sit, guest, expected.source).status,
          "recorded",
        );
        assert.equal(
          seatGuest(db, sit, guest, expected.source).status,
          "repeat",
        );
        const receipt = trayRows(db, sit).find((r) => r.guest === guest);
        assert.deepEqual(
          [receipt.action, receipt.tea, receipt.source],
          [expected.action, expected.tea, expected.source],
        );
        seats++;
      }
      assert.equal(trayRows(db, sit).length, 2);
    }
assert.equal(seats, 128);
db.close();
console.log(
  "PASS",
  checked,
  "SQL lookups against an independent array reader, all 16 policies, both name swaps, 22 authored receipts, tentative filing rollback and restored source attribution and 128 independently served guest seats with retries.",
);
