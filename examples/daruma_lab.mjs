/* Daruma Stamp Dojo. Browser and Node use the same four-class softmax classifier. */
export function unpack(raw) {
  const splits = {};
  for (const name of ["train", "practice", "exam"]) {
    splits[name] = raw[name].flatMap((group, label) =>
      group.map(([row, ink]) => ({
        row,
        label,
        ink,
        x: Float64Array.from([...ink], (c) => (c.charCodeAt(0) - 65) / 16),
      })),
    );
  }
  return splits;
}
function shuffle(records, seed) {
  const order = records.slice();
  for (let i = order.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
export function probabilities(weights, x) {
  const scores = new Float64Array(4);
  for (let c = 0; c < 4; c++) {
    const offset = c * 65;
    let score = weights[offset + 64];
    for (let i = 0; i < 64; i++) score += weights[offset + i] * x[i];
    scores[c] = score;
  }
  const largest = Math.max(...scores);
  const values = scores.map((score) => Math.exp(score - largest));
  const sum = values.reduce((a, b) => a + b, 0);
  return values.map((v) => v / sum);
}
export function predict(weights, x) {
  const scores = probabilities(weights, x);
  return scores.indexOf(Math.max(...scores));
}
function learn(weights, record, probs, rate) {
  for (let c = 0; c < 4; c++) {
    const delta = rate * ((record.label === c ? 1 : 0) - probs[c]),
      start = c * 65;
    for (let i = 0; i < 64; i++) weights[start + i] += delta * record.x[i];
    weights[start + 64] += delta;
  }
}
function train(weights, examples, replay) {
  const result = weights.slice();
  let step = 0;
  for (let epoch = 0; epoch < 6; epoch++) {
    for (const record of shuffle(examples, 271 + epoch)) {
      const p = probabilities(result, record.x);
      if (replay.length) {
        const old = replay[step % replay.length],
          oldP = probabilities(result, old.x);
        // Two gradients evaluated at the same parameters form one mean minibatch update.
        learn(result, record, p, 0.025);
        learn(result, old, oldP, 0.025);
      } else learn(result, record, p, 0.05);
      step++;
    }
  }
  return result;
}
export function grade(weights, records) {
  const matrix = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  for (const r of records) matrix[r.label][predict(weights, r.x)]++;
  const count = matrix.map((row) => row.reduce((a, b) => a + b, 0));
  return { matrix, count, correct: matrix.map((row, i) => row[i]) };
}
export function reachesGate(score) {
  return score.correct.every((n, i) => n / score.count[i] >= 0.75);
}
export function createDojo(raw) {
  const data = unpack(raw),
    old = data.train.filter((r) => r.label < 2),
    fresh = data.train.filter((r) => r.label >= 2);
  const morning = train(new Float64Array(260), old, []);
  // Accessible drawers contain eight old TRAINING stamps. No validation or exam IDs may enter rehearsal.
  const drawer = [0, 1].flatMap((c) =>
    old.filter((r) => r.label === c).slice(0, 4),
  );
  function evening(ids) {
    if (
      !Array.isArray(ids) ||
      ids.length > 4 ||
      new Set(ids).size !== ids.length ||
      ids.some((n) => !Number.isInteger(n) || n < 0 || n >= drawer.length)
    )
      throw Error("Choose up to four different drawer stamps");
    const cards = ids
      .slice()
      .sort((a, b) => a - b)
      .map((n) => drawer[n]);
    return train(morning, fresh, cards);
  }
  const plain = evening([]);
  return { data, drawer, morning, plain, evening };
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  const { readFile, realpath } = await import("node:fs/promises");
  if (import.meta.url === pathToFileURL(await realpath(process.argv[1])).href) {
    const raw = JSON.parse(
      await readFile(new URL("daruma-digits.json", import.meta.url), "utf8"),
    );
    const dojo = createDojo(raw);
    const ids = process.argv.slice(2).map(Number),
      weights = dojo.evening(ids);
    console.log(
      JSON.stringify(
        {
          cards: ids,
          before: grade(dojo.morning, dojo.data.practice),
          withoutReplay: grade(dojo.plain, dojo.data.practice),
          practice: grade(weights, dojo.data.practice),
          exam: grade(weights, dojo.data.exam),
        },
        null,
        2,
      ),
    );
  }
}
