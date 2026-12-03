export function mix(query, keys, values) {
  if (!keys.length || keys.length !== values.length || !query.length)
    throw Error("Provide a query with matching key and value rows.");
  const scale = 1 / Math.sqrt(query.length);
  const scores = keys.map(
    (key) => key.reduce((dot, n, i) => dot + n * query[i], 0) * scale,
  );
  const peak = Math.max(...scores),
    exps = scores.map((s) => Math.exp(s - peak)),
    sum = exps.reduce((a, b) => a + b, 0);
  const weights = exps.map((e) => e / sum);
  return {
    weights,
    output: values[0].map((_, j) =>
      weights.reduce((total, w, i) => total + w * values[i][j], 0),
    ),
  };
}
export const gates = [
    [1, 0],
    [0, 1],
  ],
  lanterns = [
    [4, 0],
    [0, 4],
  ];
export const qGold = [Math.SQRT2 * Math.log(3), 0],
  qBlue = [0, Math.SQRT2 * Math.log(3)];
export const requests = [
  {
    name: "Michi’s amber ferry",
    q: qGold,
    v: lanterns,
    goal: "Mix the two stored lantern colors using Michi’s attention weights.",
  },
  {
    name: "Koko’s blue ferry",
    q: qBlue,
    v: lanterns,
    goal: "Use a different query on exactly the same keys and values.",
  },
  {
    name: "The firefly that flew away",
    q: qBlue,
    v: [
      [4, 0],
      [4, 0],
    ],
    goal: "Explain why changing the query cannot bring back a color absent from both value rows.",
  },
];
export function fitsBoat(index, amber, blue) {
  if (
    !Number.isInteger(amber) ||
    !Number.isInteger(blue) ||
    amber < 0 ||
    blue < 0 ||
    amber + blue !== 4
  )
    return false;
  const order = requests[index],
    { output } = mix(order.q, gates, order.v);
  return (
    Math.abs(output[0] - amber) < 1e-6 && Math.abs(output[1] - blue) < 1e-6
  );
}
export function causalRows(total, count) {
  if (
    !Number.isInteger(count) ||
    !Number.isInteger(total) ||
    count < 1 ||
    total < count
  )
    throw Error("The suffix must fit in the sequence.");
  const start = total - count;
  return Array.from({ length: count }, (_, row) =>
    Array.from({ length: total }, (_, column) => column <= start + row),
  );
}
export function storageBytes({ positions, kvHeads, width, bytes }) {
  return 2 * positions * kvHeads * width * bytes;
}
export function groupMap(queries, kvHeads) {
  if (!Number.isInteger(queries / kvHeads) || kvHeads < 1 || queries < 1)
    throw Error("Query heads must split evenly across the KV heads.");
  return Array.from({ length: queries }, (_, i) =>
    Math.floor(i / (queries / kvHeads)),
  );
}
