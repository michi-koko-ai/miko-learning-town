// All price arithmetic uses integer quarter-points. A benefit is in whole points.
export const cats = ["Michi", "Koko", "Pip"];
export const masks = ["Fox", "Rabbit", "Kingfisher"];
export const markets = {
  lantern: [
    [9, 8],
    [9, 1],
  ],
  echo: [
    [1, 1, 0],
    [1, 1, 0],
    [1, 1, 0],
  ],
  moon: [
    [3, 5, 4],
    [6, 9, 8],
    [2, 5, 7],
  ],
};
export function permutations(xs) {
  if (!xs.length) return [[]];
  return xs.flatMap((x) =>
    permutations(xs.filter((y) => y !== x)).map((tail) => [x, ...tail]),
  );
}
const signature = (s) => JSON.stringify([s.prices, s.owners, s.queue]);
export function openMarket(values, epsilon, order = values.map((_, i) => i)) {
  const n = values.length;
  if (
    n < 2 ||
    n > 7 ||
    !values.every(
      (row) => row.length === n && row.every(Number.isSafeInteger),
    ) ||
    !Number.isSafeInteger(epsilon) ||
    epsilon < 0 ||
    order.length !== n ||
    new Set(order).size !== n ||
    !order.every((i) => Number.isInteger(i) && i >= 0 && i < n)
  )
    throw new Error(
      "Use a square whole-point market with 2–7 traders, a valid order, and a nonnegative increment in quarters.",
    );
  const s = {
    values,
    epsilon,
    prices: Array(n).fill(0),
    owners: Array(n).fill(null),
    queue: [...order],
    log: [],
    seen: new Map(),
    repeat: null,
  };
  s.seen.set(signature(s), 0);
  return s;
}
export function offers(s) {
  if (!s.queue.length || s.repeat) return [];
  return s.values[s.queue[0]]
    .map((v, j) => ({ j, net: v * 4 - s.prices[j] }))
    .sort((a, b) => b.net - a.net || a.j - b.j);
}
export function bid(s, j) {
  const [top, next] = offers(s);
  if (!top || top.j !== j) return false;
  const cat = s.queue.shift(),
    old = s.owners[j],
    start = s.prices[j];
  const raise = top.net - next.net + s.epsilon;
  s.prices[j] += raise;
  s.owners[j] = cat;
  if (old !== null) s.queue.push(old);
  s.log.push({
    cat,
    j,
    old,
    start,
    price: s.prices[j],
    raise,
    best: top.net,
    second: next.net,
  });
  const key = signature(s);
  if (s.queue.length && s.seen.has(key))
    s.repeat = { from: s.seen.get(key), to: s.log.length };
  else s.seen.set(key, s.log.length);
  return true;
}
export function finish(s) {
  while (offers(s).length) bid(s, offers(s)[0].j);
  return s;
}
export function receipt(s) {
  if (s.queue.length) return null;
  const earned = s.owners.reduce((sum, i, j) => sum + s.values[i][j], 0);
  const boundQ =
    s.prices.reduce((a, b) => a + b, 0) +
    s.values.reduce(
      (sum, row) => sum + Math.max(...row.map((b, j) => b * 4 - s.prices[j])),
      0,
    );
  const ranks = permutations(s.owners.map((_, i) => i))
    .map((order) => ({
      order,
      value: order.reduce((sum, j, i) => sum + s.values[i][j], 0),
    }))
    .sort((a, b) => b.value - a.value);
  return { earned, boundQ, ranks };
}
