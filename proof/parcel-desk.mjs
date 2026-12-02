import assert from "node:assert/strict";
import {
  readScan,
  dispatch,
  propose,
  moves,
  snapshot,
  resume,
  runDesk,
} from "../dist/examples/parcel-desk.mjs";
for (const [shift, expected] of [
  ["ferry", "follow"],
  ["blank", "ask"],
  ["signed", "close"],
]) {
  let calls = 0;
  const reader = (...args) => {
    calls++;
    return readScan(...args);
  };
  assert.deepEqual(dispatch(shift, "K71", reader), {
    reads: 0,
    observation: null,
  });
  assert.equal(calls, 0);
  const { observation } = dispatch(shift, "K17", reader);
  assert.equal(calls, 1);
  assert.equal(propose(null), "lookup");
  assert.equal(propose({...observation,id:"K71"}), "lookup");
  assert.equal(propose({...observation,locker:null,signedBy:"Michi"}), "ask");
  assert.equal(propose(readScan(shift, "K17", "archive")), "lookup");
  assert.equal(propose(observation), expected);
  const bytes = snapshot(shift, observation);
  assert.deepEqual(resume(bytes, shift), observation);
  for (const other of ["ferry", "blank", "signed"].filter((s) => shift !== s))
    assert.equal(resume(bytes, other), null);
  assert.equal(resume(snapshot(shift, null), shift), null);
  assert.equal(resume("torn file", shift), null);
  assert.equal(
    resume(snapshot(shift, readScan(shift, "K17", "archive")), shift),
    null,
  );
  assert.equal(runDesk(shift).at(-1), moves[expected]);
  assert.equal(runDesk(shift).length, 5);
}
console.log(
  "PASS three parcel policies, stale-source recovery, zero unauthorized reads, own-shift recovery and one integrated trace per outcome.",
);
