import assert from "node:assert/strict";
import {
  bags,
  jobs,
  move,
  policyBaseline,
  prediction,
  score,
  start,
  restore,
  trainedPolicy,
  trainingStep,
} from "../dist/examples/cart-crew.mjs";
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + " != " + b);
const expected = [
    [0, 6, 4],
    [6, 6, 10],
    [4, 10, 4],
  ],
  heavy = [
    [0, 6, 0],
    [6, 6, 6],
    [0, 6, 12],
  ];
for (let level = 0; level < 3; level++)
  for (const [i, a] of jobs.entries())
    for (const [j, b] of jobs.entries()) {
      assert.equal(
        score(level, a, b).total,
        (level === 1 ? heavy : expected)[i][j],
      );
      const st = { ...start(level), crew: [a, b] };
      const admissible =
        level === 0
          ? expected[i][j] === 10
          : level === 1
            ? i === 2 && j === 2
            : i === 1 && j === 1;
      assert.equal(
        move(st, "ring").state.phase,
        admissible ? "rewind" : "yard",
      );
    }
for (const [michi, koko, credit] of [
  ["moon", "plum", 6],
  ["plum", "moon", 4],
]) {
  const original = restore([
    ["place", "Michi", michi],
    ["place", "Koko", koko],
    ["ring"],
  ]);
  assert.equal(move(original, "predict", credit).state, original);
  assert.equal(move(original, "try", "Michi", "rest").state, original);
  const replay = move(original, "try", "Koko", "rest").state;
  assert.deepEqual(replay.crew, [michi, koko]);
  assert.equal(prediction(replay), credit);
  assert.equal(move(replay, "predict", 10).state, replay);
  assert.equal(move(replay, "predict", credit).state.phase, "won");
}
let s = move({ ...start(1), crew: ["moon", "moon"] }, "ring").state;
s = move(s, "try", "Koko", "rest").state;
assert.equal(move(s, "try", "Koko", "rest").state.phase, "rewind");
s = move(s, "try", "Michi", "rest").state;
assert.equal(prediction(s), 24);
assert.deepEqual(
  restore([{}, ["place", "Michi", "bad"], ["predict", 24], ["next"], null]),
  start(),
);
const expectedMean = (z) => {
  const weights = z.map(Math.exp),
    sum = weights.reduce((a, b) => a + b, 0);
  return weights.reduce((v, w, i) => v + (w / sum) * [6, 6, 10][i], 0);
};
for (let n = 0; n <= 8; n++) {
  const policy = trainedPolicy(n),
    z = policy.map(Math.log);
  const raw = trainingStep(policy, false),
    base = trainingStep(policy, true);
  close(base.mean, expectedMean(z));
  close(base.mean, policyBaseline(2, ["plum", "plum"], policy));
  close(
    policy.reduce((a, b) => a + b, 0),
    1,
  );
  assert.ok(base.spread < raw.spread);
  for (let i = 0; i < 3; i++) {
    const eps = 1e-5,
      plus = [...z],
      minus = [...z];
    plus[i] += eps;
    minus[i] -= eps;
    close(
      base.gradient[i],
      (expectedMean(plus) - expectedMean(minus)) / (2 * eps),
    );
    close(raw.gradient[i], base.gradient[i]);
    close(base.next[i], raw.next[i]);
  }
  if (n < 8) assert.ok(trainingStep(base.next).mean > base.mean);
}
assert.equal(policyBaseline(2, ["plum", "plum"], bags[0]), 8);
assert.equal(policyBaseline(2, ["plum", "plum"], bags[1]), 7);
close(trainingStep(trainedPolicy(0), false).spread, 35.625);
close(trainingStep(trainedPolicy(0)).spread, 1.5);
assert.throws(() => policyBaseline(2, ["plum", "plum"], [0, 0, 0]), RangeError);
assert.throws(() => trainingStep([1, 0, 0]), RangeError);
console.log(
  "PASS All 27 joint actions, both first-shift assignments, isolated replays, evidence gates, two policy bags and restart handling.",
);
console.log(
  "PASS Independent finite differences on all 27 gradient components across nine policies. Raw and centered expected gradients agree. Conditional spread, improving expected returns and normalized probabilities verified.",
);
