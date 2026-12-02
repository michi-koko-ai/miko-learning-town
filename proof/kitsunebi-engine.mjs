import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  wish,
  desk,
  qualifies,
  jobs,
  guaranteed,
  duel,
  sealBook,
  limit,
} from "../dist/examples/kitsunebi/shrine.mjs";
const wishes = [
  ["issue", "issue", "bad"],
  ["issue", "wait", "wait", "wait", "prefix", "pickup"],
  ["issue", "turn", "turn", "cycle"],
];
for (const [i, trace] of wishes.entries()) {
  assert(wish(i, trace).won);
  for (let n = 0; n < trace.length; n++)
    assert(!wish(i, trace.slice(0, n)).won);
}
assert(!wish(2, ["issue", "turn", "pickup"]));
assert(!wish(1, ["issue", "wait", "wait", "prefix"]));
assert(!wish(0, [["issue"]]));
assert(!wish(1, ["wait", "wait", "wait", "issue", "prefix"]));
assert(!wish(3, []));
assert(!desk("scan", "closed", ["issue", "scan"]));
assert(!desk("atomic", "blink", Array(limit + 1).fill("turn")));
assert(!duel([["twins"]]));
const invitations = [
    ["issue", "turn", "turn"],
    ["turn", "issue", "turn", "turn"],
    ["turn", "issue", "turn", "turn", "pickup"],
    ["issue", "inspect"],
  ],
  records = {};
for (const [i, job] of jobs.entries()) {
  const moves = invitations[i],
    answer = i === 2 ? "yes" : "no";
  assert(qualifies(job, moves, answer));
  assert(!qualifies(job, [], answer));
  assert(!qualifies(job, moves, answer === "yes" ? "no" : "yes"));
  records[job.method + "/" + job.gate] = { moves, answer };
}
for (const r of JSON.parse(
  readFileSync(
    new URL("../dist/examples/kitsunebi/invite-checks.json", import.meta.url),
  ),
))
  assert.equal(guaranteed(r.method, r.gate), r.collected);
const win = [
    "twins",
    "seal",
    "twins",
    "ribbon",
    "flash",
    "claim",
    "listen",
    "beat",
    "beat",
    "refer",
  ],
  s = duel(win);
assert.equal(s.floor, 3);
assert.equal(s.hearts, 2);
assert.deepEqual(s.tickets, [2, 1]);
assert(s.referral);
assert.equal(duel(["twins", "twins", "twins"]).hearts, 0);
assert(!duel(["twins", "twins", "twins", "seal"]));
assert(!duel([...win, "refer"]));
assert.equal(duel(["seal", "twins", "flash", "claim"]).hearts, 2);
assert.equal(
  duel(["seal", "twins", "ribbon", "flash", "claim", "listen", "refer"]).floor,
  2,
);
assert.equal(sealBook(wishes, records, win).fox.final.floor, 3);
assert.throws(() => sealBook([], records));
assert.throws(() => sealBook(wishes, {}));
console.log(
  "PASS replayed all wish prefixes, invalid and duplicate actions, four required evidence types, nine model-checker predictions, boss failure, timing and victory, and both prize prerequisites.",
);
