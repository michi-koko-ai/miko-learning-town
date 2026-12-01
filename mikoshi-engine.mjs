export const cats = ["Michi", "Koko", "Pip"];
const jobs = ["Paint the lantern", "Ring the bell", "Carry the parcel"];
const opening = [
  [2, 3, 8],
  [2, 12, 13],
  [9, 7, 2],
];
const parade = [
  [1, 4, 20],
  [20, 1, 4],
  [4, 20, 7],
];
export const shifts = [
  {
    id: "first",
    title: "The first lantern",
    jobs: [jobs[0]],
    bids: [[4, 2, null]],
    goal: "sum",
    lesson:
      "A manager posts a task. Workers bid with an estimate or decline. Award the lantern to the eligible cat offering the fewest minutes.",
    clue: "Pip has no brush and sends no bid. Both other cats can paint.",
  },
  {
    id: "crew",
    title: "Three ribbons, three cats",
    jobs,
    bids: opening,
    goal: "sum",
    lesson:
      "Minimize the crew’s total labor. A cat can accept one job this shift, and two jobs both want Michi. Explore what happens when you award them in order.",
    clue: "Koko takes only one extra minute to paint. Compare what it costs to give up Michi on the bell.",
  },
  {
    id: "short",
    title: "The missing bell keeper",
    jobs,
    bids: [
      [2, null, null],
      [3, null, null],
      [null, 4, 2],
    ],
    goal: "cover",
    lesson:
      "Find a group of jobs the crew cannot cover in one shift. Only workers who sent a bid can take a ribbon.",
    clue: "Compare the number of jobs you select with the number of distinct cats that can do any of them.",
  },
  {
    id: "labor",
    title: "The guild’s overtime bill",
    jobs,
    bids: parade,
    goal: "sum",
    lesson:
      "The guild pays for every minute each cat works. All cats leave together. Find the award that minimizes the sum of their work minutes.",
    clue: "One long delivery can be affordable when the other two jobs are very short.",
  },
  {
    id: "clock",
    title: "Beat the closing bell",
    jobs,
    bids: parade,
    goal: "peak",
    lesson:
      "The parade starts when the last job finishes. Use the same bids as the overtime shift and minimize elapsed time until all three receipts arrive.",
    clue: "Try sending three workers who can each finish within four minutes.",
  },
  {
    id: "rain",
    title: "The rain spirit’s shortcut",
    jobs,
    bids: opening,
    observed: [
      [2, 6, 8],
      [2, 12, 13],
      [9, 7, 2],
    ],
    goal: "audit",
    lesson:
      "Make the least-labor award from the posted bids. A rain spirit may change the road after dispatch. Read the actual finish times before signing the bill.",
    clue: "A bid is a forecast. One keeper can earn the right award and still finish later than promised.",
  },
];
export function solutions(cost) {
  const out = [];
  function visit(row, used, order, work, last) {
    if (row === cost.length) {
      out.push({ order: [...order], work, last });
      return;
    }
    for (const [w, v] of cost[row].entries()) {
      if (v === null || used.has(w)) continue;
      used.add(w);
      order.push(w);
      visit(row + 1, used, order, work + v, Math.max(last, v));
      order.pop();
      used.delete(w);
    }
  }
  visit(0, new Set(), [], 0, 0);
  return out;
}
export function quickestOpen(cost) {
  const taken = new Set();
  return cost.map((row) => {
    const bids = row
      .map((cost, cat) => ({ cost, cat }))
      .filter((x) => x.cost !== null && !taken.has(x.cat))
      .sort((a, b) => a.cost - b.cost || a.cat - b.cat);
    if (!bids.length) return null;
    taken.add(bids[0].cat);
    return bids[0].cat;
  });
}
export function shortage(cost, rows) {
  const chosen = [...new Set(rows)];
  const workers = new Set(
    chosen.flatMap((r) => cost[r].flatMap((v, c) => (v === null ? [] : [c]))),
  );
  return {
    workers: [...workers].sort(),
    proved: chosen.length > workers.size,
    needed: chosen.length,
  };
}
export function start(shift) {
  return {
    phase: "notice",
    picks: shift.jobs.map(() => null),
    time: 0,
    short: [],
  };
}
export function run(shift, s) {
  const rows = s.picks.map((cat, job) => ({
    job,
    cat,
    quoted: shift.bids[job][cat],
    actual: (shift.observed || shift.bids)[job][cat],
  }));
  return {
    rows,
    work: rows.reduce((n, r) => n + r.actual, 0),
    last: Math.max(...rows.map((r) => r.actual)),
    quoted: rows.reduce((n, r) => n + r.quoted, 0),
  };
}
export function step(shift, s, action) {
  const [verb, a, b] = Array.isArray(action) ? action : [];
  const fail = (note) => ({ state: s, note });
  const ok = (data, note = "") => ({ state: { ...s, ...data }, note });
  if (verb === "post" && s.phase === "notice")
    return ok(
      { phase: "bids" },
      "The workers have opened the notice. Read their bids.",
    );
  if (s.phase === "bids") {
    if (verb === "tie") {
      if (
        !Number.isInteger(a) ||
        !shift.jobs[a] ||
        !Number.isInteger(b) ||
        !cats[b]
      )
        return fail("Choose a cat and a posted job.");
      if (shift.bids[a][b] === null)
        return fail(cats[b] + " sent no bid for this job.");
      if (s.picks.some((c, i) => i !== a && c === b))
        return fail(cats[b] + " already has a ribbon. Untie it first.");
      const picks = [...s.picks];
      picks[a] = b;
      return ok(
        { picks },
        cats[b] + " holds the ribbon for " + shift.jobs[a].toLowerCase() + ".",
      );
    }
    if (verb === "untie" && Number.isInteger(a) && shift.jobs[a]) {
      const picks = [...s.picks];
      picks[a] = null;
      return ok({ picks }, "Ribbon returned to the guild.");
    }
    if (verb === "greedy")
      return ok(
        { picks: quickestOpen(shift.bids) },
        "Starting at the top, each job took its quickest still-free bidder.",
      );
    if (verb === "award") {
      if (s.picks.includes(null))
        return fail(
          "Every job needs its own eligible cat. If the bids cannot cover this shift, show the shortage.",
        );
      return ok(
        { phase: "race", time: 0 },
        "Awards sent. All assigned workers start together. The receipt rack is empty.",
      );
    }
    if (verb === "mark" && Number.isInteger(a) && shift.jobs[a]) {
      const short = s.short.includes(a)
        ? s.short.filter((j) => j !== a)
        : [...s.short, a];
      return ok({ short });
    }
    if (verb === "report") {
      const proof = shortage(shift.bids, s.short);
      if (!proof.proved)
        return fail(
          "These " +
            proof.needed +
            " jobs have " +
            proof.workers.length +
            " possible workers. Select jobs that outnumber their eligible cats.",
        );
      return ok(
        { phase: "sealed" },
        "The guild requests another qualified keeper for these jobs.",
      );
    }
  }
  if (verb === "tick" && s.phase === "race") {
    const { rows, last } = run(shift, s);
    const time = Math.min(
      ...rows.flatMap((r) => [r.quoted, r.actual]).filter((t) => t > s.time),
    );
    const late = rows
      .filter((r) => r.quoted === time && r.actual > time)
      .map((r) => cats[r.cat]);
    return ok(
      { time, phase: time === last ? "audit" : "race" },
      "Festival clock · minute " +
        time +
        "." +
        (late.length
          ? " The promised bell rang for " +
            late.join(", ") +
            ". Their receipt has not arrived."
          : ""),
    );
  }
  if (verb === "sign" && s.phase === "audit") {
    const result = run(shift, s);
    if (a !== result.work || b !== result.last)
      return fail(
        "Read every actual receipt. Add their minutes for total labor. The last arrival gives elapsed time.",
      );
    const field = shift.goal === "peak" ? "last" : "work",
      best = Math.min(...solutions(shift.bids).map((row) => row[field]));
    const score =
      shift.goal === "peak"
        ? Math.max(...result.rows.map((r) => r.quoted))
        : result.quoted;
    if (score !== best)
      return ok(
        { phase: "review" },
        "The arithmetic balances. The bid board has a better award for this shift’s objective.",
      );
    return ok(
      { phase: "sealed" },
      shift.goal === "audit"
        ? "You billed observed work and kept the original bid for comparison."
        : "All three records agree: the award, the arrivals and your bill.",
    );
  }
  if (verb === "retry" && s.phase === "review")
    return ok(
      { phase: "bids", time: 0 },
      "The ribbons are back on the board. Change an assignment or untie a ribbon.",
    );
  return fail("That action belongs to a different part of the shift.");
}
export function replay(shift, history) {
  let s = start(shift);
  const accepted = [];
  for (const action of Array.isArray(history) ? history : []) {
    const result = step(shift, s, action);
    if (result.state === s) continue;
    s = result.state;
    accepted.push(action);
  }
  return { state: s, history: accepted };
}
