// Each ticket arrives at bell zero. Each replica serves its queue in order.
export const names = ["Mint", "Apricot", "Plum"];
export const policies = {
  board: "Last bell",
  private: "My own dispatches",
  shared: "All dispatches",
  work: "Queued work",
};
const job = (pair, clerk, cost = 1) => ({ pair, clerk, cost });
export const shifts = [
  {
    name: "One late bell",
    initial: [[], [], []],
    jobs: Array.from({ length: 4 }, () => job([0, 1], 0)),
  },
  {
    name: "Two couriers",
    initial: [[], [], []],
    jobs: [
      job([0, 1], 0),
      job([0, 1], 1),
      job([0, 1], 0),
      job([0, 2], 1),
      job([0, 1], 0),
    ],
  },
  {
    name: "The steam spirit",
    initial: [[6], [1, 1], [3]],
    jobs: [
      job([0, 1], 0),
      job([1, 2], 1, 2),
      job([0, 2], 0),
      job([0, 1], 1, 2),
    ],
  },
];
const sum = (values) => values.reduce((total, item) => total + item, 0);
export function score(shift, assignments, policy) {
  if (!Object.hasOwn(policies, policy)) throw Error("Unknown routing rule");
  const ticket = shift.jobs[assignments.length];
  if (!ticket) throw Error("All tickets already have a kitchen");
  const counts = shift.initial.map((q) =>
    policy === "work" ? sum(q) : q.length,
  );
  assignments.forEach((worker, i) => {
    const earlier = shift.jobs[i];
    if (
      policy === "board" ||
      (policy === "private" && earlier.clerk !== ticket.clerk)
    )
      return;
    counts[worker] += policy === "work" ? earlier.cost : 1;
  });
  return counts;
}
export function pick(shift, assignments, policy) {
  const [left, right] = shift.jobs[assignments.length].pair;
  const counts = score(shift, assignments, policy);
  return counts[left] <= counts[right] ? left : right;
}
export function trace(shift, assignments) {
  const queues = shift.initial.map((q) => [...q]);
  const receipts = assignments.map((worker, i) => {
    const ticket = shift.jobs[i];
    if (!ticket || !ticket.pair.includes(worker))
      throw Error("Ticket sent outside its sampled pair");
    const wait = sum(queues[worker]);
    queues[worker].push(ticket.cost);
    return { ticket: i + 1, worker, wait, finish: wait + ticket.cost };
  });
  return {
    queues,
    receipts,
    lastBell: Math.max(...queues.map(sum)),
    waiting: sum(receipts.map((r) => r.wait)),
  };
}
export function kitchensAt(queues, bell) {
  return queues.map((queue) => {
    let elapsed = bell;
    const remaining = [];
    for (const cost of queue) {
      const served = Math.min(cost, elapsed);
      elapsed -= served;
      if (cost > served) remaining.push(cost - served);
    }
    return remaining;
  });
}
export function run(shift, policy) {
  const picks = [];
  while (picks.length < shift.jobs.length)
    picks.push(pick(shift, picks, policy));
  return { picks, ...trace(shift, picks) };
}
export function festival(costs, seed) {
  if (
    costs.length < 2 ||
    costs.length > 10 ||
    costs.some((x) => !Number.isInteger(x) || x < 1 || x > 9)
  )
    throw Error("Use 2–10 whole ticket sizes from 1 to 9");
  if (!Number.isInteger(seed) || seed < 1 || seed > 9999)
    throw Error("Use a seed from 1 to 9999");
  let state = seed;
  const next = (n) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  };
  return {
    name: "Festival " + seed,
    initial: [[], [], []],
    jobs: costs.map((cost, i) => {
      const a = next(3),
        b = (a + 1 + next(2)) % 3;
      return job([a, b], i % 2, cost);
    }),
  };
}
export function record(shift, picks) {
  return {
    format: "tenbin-1",
    shift,
    picks: [...picks],
    result: trace(shift, picks),
  };
}
export function replay(data) {
  const s = data?.shift,
    ticks = (x) => Number.isInteger(x) && x >= 1 && x <= 9;
  if (
    data?.format !== "tenbin-1" ||
    !Array.isArray(s?.initial) ||
    s.initial.length !== 3 ||
    !s.initial.every(
      (q) => Array.isArray(q) && q.length <= 10 && q.every(ticks),
    ) ||
    !Array.isArray(s.jobs) ||
    s.jobs.length < 1 ||
    s.jobs.length > 10 ||
    !s.jobs.every(
      (j) =>
        j &&
        ticks(j.cost) &&
        [0, 1].includes(j.clerk) &&
        Array.isArray(j.pair) &&
        j.pair.length === 2 &&
        j.pair[0] !== j.pair[1] &&
        j.pair.every((k) => [0, 1, 2].includes(k)),
    ) ||
    !Array.isArray(data.picks) ||
    data.picks.length !== s.jobs.length
  )
    throw Error("Invalid or incomplete festival record");
  return trace(s, data.picks);
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url"),
    fs = await import("node:fs");
  if (
    pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url
  ) {
    const [arg, file] = process.argv.slice(2);
    if (arg === "--replay" && file)
      console.log(
        JSON.stringify(
          replay(JSON.parse(fs.readFileSync(file, "utf8"))),
          null,
          2,
        ),
      );
    else if (!arg || arg === "--compare")
      for (const shift of shifts)
        for (const policy of Object.keys(policies)) {
          const r = run(shift, policy);
          console.log(
            shift.name,
            policies[policy],
            r.picks.map((i) => names[i]).join(" → "),
            "last bell",
            r.lastBell,
            "total wait",
            r.waiting,
          );
        }
    else {
      console.error("Use --compare or --replay FILE");
      process.exitCode = 2;
    }
  }
}
