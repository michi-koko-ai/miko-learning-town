// CPU and memory are logical capacities. Numbers in these festival shifts are integers.
export const workers = ["Michi", "Koko"];
export const mills = {
  morning: {
    cap: [9, 18],
    costs: [
      [1, 4],
      [3, 1],
    ],
  },
  rain: {
    cap: [12, 12],
    costs: [
      [1, 6],
      [2, 1],
    ],
  },
};
export function share(mill, counts, who) {
  const [cpu, ram] = mill.costs[who].map((x) => x * counts[who]);
  const [C, R] = mill.cap;
  return cpu * R >= ram * C
    ? { used: cpu, total: C, kind: "CPU", rank: cpu * R }
    : { used: ram, total: R, kind: "RAM", rank: ram * C };
}
export function board(mill, counts) {
  return mill.cap.map(
    (cap, j) =>
      cap - counts.reduce((sum, count, i) => sum + count * mill.costs[i][j], 0),
  );
}
export function nextWorker(mill, counts, policy) {
  if (policy === "turns") return (counts[0] + counts[1]) % 2 === 0 ? 1 : 0;
  const [michiWeight, kokoWeight] = mill.weights || [1, 1];
  // The fractions have a common denominator. Compare share / weight exactly.
  return share(mill, counts, 0).rank * kokoWeight <
    share(mill, counts, 1).rank * michiWeight
    ? 0
    : 1;
}
export function attempt(mill, counts, policy, who) {
  const correct = nextWorker(mill, counts, policy);
  if (who !== correct) return { kind: "turn", who: correct, counts };
  const left = board(mill, counts);
  const short = mill.costs[who].map((v, j) => Math.max(0, v - left[j]));
  if (short.some(Boolean)) return { kind: "held", who, short, counts };
  const after = [...counts];
  after[who]++;
  return { kind: "started", who, counts: after };
}
export function run(mill, policy = "share", deadline = Infinity) {
  let counts = [0, 0];
  const steps = [];
  while (steps.length < deadline) {
    const who = nextWorker(mill, counts, policy),
      res = attempt(mill, counts, policy, who);
    steps.push(res);
    counts = res.counts;
    if (res.kind === "held") break;
  }
  return { steps, counts, free: board(mill, counts) };
}
export const bundles = [
  [3, 3],
  [1, 1],
];
export function rooms(bank, dry) {
  const press = dry ? [4, 4] : [4, 1],
    fold = [1, 4];
  return bank === "east" ? [press, fold] : [fold, press];
}
// Each complete print uses two distinct nodes. Rejected proposals spend nothing.
export function place(free, seats) {
  if (seats.length !== 2 || seats.some((s) => s !== 0 && s !== 1))
    return { kind: "choose", free };
  if (seats[0] === seats[1]) return { kind: "spread", free };
  for (const [i, seat] of seats.entries()) {
    const short = bundles[i].map((v, j) => Math.max(0, v - free[seat][j]));
    if (short.some(Boolean)) return { kind: "short", i, seat, short, free };
  }
  const after = free.map((row) => [...row]);
  seats.forEach((seat, i) =>
    bundles[i].forEach((v, j) => (after[seat][j] -= v)),
  );
  return { kind: "printed", free: after };
}
export function possibilities(free) {
  return [
    [0, 1],
    [1, 0],
  ].filter((s) => place(free, s).kind === "printed");
}

export function charterMill(upgrade, weight) {
  if (!["cpu", "ram"].includes(upgrade) || ![1, 2, 3].includes(weight))
    throw new Error("Unknown charter");
  return {
    cap: upgrade === "ram" ? [9, 18] : [11, 16],
    costs: mills.morning.costs,
    weights: [weight, 1],
  };
}
