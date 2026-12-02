// Each equally weighted row is one possible market. The policy sees only quotes it has opened.
export const names = ["Swallow", "Leaf", "Wave"];
export function market(kind = "independent", swallowFee = 2, fallback = 5) {
  if (
    !["single", "independent", "linked"].includes(kind) ||
    !Number.isInteger(swallowFee) ||
    swallowFee < 0 ||
    swallowFee > 8 ||
    !Number.isInteger(fallback) ||
    fallback < 0 ||
    fallback > 20
  )
    throw Error("Unknown market, fee or fallback");
  let rows, fees;
  if (kind === "linked") {
    rows = [
      [0, 16, 0],
      [1, 0, 16],
    ];
    fees = [swallowFee, 5, 5];
  } else if (kind === "single") {
    rows = [[0], [14]];
    fees = [swallowFee];
  } else {
    rows = [];
    for (const swallow of [0, 14])
      for (const leaf of [6, 10])
        for (const wave of [0, 0, 0, 20]) rows.push([swallow, leaf, wave]);
    fees = [swallowFee, 1, 4];
  }
  return { kind, rows, fees, fallback };
}
export const story = [
  {
    title: "One sealed envelope",
    line: "Koko can book a 5-bell bakery offer now. Swallow might save 14 bells or none, equally often. Asking costs 2 bells. Try the lookup, then book your best offer.",
    kind: "single",
    fee: 2,
    base: 5,
    day: 1,
  },
  {
    title: "An empty reply",
    line: "The same odds apply today. A disappointing quote can teach a good agent when to stop. Koko keeps the bakery offer even after a lookup.",
    kind: "single",
    fee: 2,
    base: 5,
    day: 0,
  },
  {
    title: "The three courier windows",
    line: "Now choose which courier to ask first. Look at the fees and possible savings. Each window draws independently. An unopened quote cannot be booked.",
    kind: "independent",
    fee: 2,
    base: 5,
    day: 4,
  },
  {
    title: "Tanuki Tollkeeper",
    line: "The tanuki raises Swallow’s fee from 2 to 5 bells. Inspect the new break-even values and decide whether yesterday’s route still pays.",
    kind: "independent",
    fee: 5,
    base: 5,
    day: 8,
  },
  {
    title: "The shared ferry",
    line: "Swallow also reports the ferry direction. Its tiny quote tells you which of the other windows can offer 16. Use the timetable to plan before you pay.",
    kind: "linked",
    fee: 1,
    base: 3,
    day: 0,
  },
  {
    title: "The return crossing",
    line: "Same timetable, another crossing. The first reply can change which courier Michi should ask next. Book once to earn the Swallow Postmark.",
    kind: "linked",
    fee: 1,
    base: 3,
    day: 1,
  },
];
export function matches(m, observed) {
  return m.rows.filter((row) =>
    observed.every(({ i, value }) => row[i] === value),
  );
}
function available(m, observed) {
  return m.fees
    .map((_, i) => i)
    .filter((i) => !observed.some((r) => r.i === i));
}
function best(m, observed) {
  return Math.max(m.fallback, ...observed.map((r) => r.value));
}
function counts(rows, i) {
  const tally = new Map();
  for (const row of rows) tally.set(row[i], (tally.get(row[i]) || 0) + 1);
  return [...tally];
}
export function outcomes(m, i, observed = []) {
  const rows = matches(m, observed);
  return counts(rows, i).map(([value, count]) => ({
    value,
    count,
    total: rows.length,
  }));
}
// Solve E[max(X-z,0)] = fee by lowering z through the observed support.
export function threshold(m, i) {
  const grouped = counts(m.rows, i).sort((a, b) => b[0] - a[0]);
  let mass = 0,
    total = 0;
  for (let j = 0; j < grouped.length; j++) {
    const [value, n] = grouped[j];
    mass += n;
    total += value * n;
    const z = (total - m.fees[i] * m.rows.length) / mass;
    if (j === grouped.length - 1 || z >= grouped[j + 1][0]) return z;
  }
}
export function indexMove(m, obs) {
  let pick = "book",
    cut = best(m, obs);
  for (const i of available(m, obs)) {
    const z = threshold(m, i);
    if (z > cut) {
      pick = i;
      cut = z;
    }
  }
  return pick;
}
// Values exclude fees already paid. This finite solver also handles dependent windows.
export function solve(m, obs = []) {
  const possible = matches(m, obs);
  if (!possible.length) throw Error("Impossible observation");
  const options = [{ move: "book", value: best(m, obs) }];
  for (const i of available(m, obs)) {
    let value = -m.fees[i];
    for (const [v, count] of counts(possible, i))
      value +=
        (count / possible.length) * solve(m, [...obs, { i, value: v }]).value;
    options.push({ move: i, value });
  }
  const value = Math.max(...options.map((o) => o.value));
  return {
    value,
    options,
    moves: options
      .filter((o) => Math.abs(o.value - value) < 1e-9)
      .map((o) => o.move),
  };
}
export const fresh = () => ({ observed: [], receipt: null });
export function totalFee(m, obs) {
  return obs.reduce((sum, r) => sum + m.fees[r.i], 0);
}
export function act(m, day, run, move) {
  if (!Number.isInteger(day) || !m.rows[day]) throw Error("Unknown market day");
  if (run.receipt) return run;
  if (move === "book") {
    const value = best(m, run.observed),
      source = run.observed.find(
        (r) => r.value === value && value > m.fallback,
      );
    const fees = totalFee(m, run.observed);
    return {
      ...run,
      receipt: {
        courier: source ? names[source.i] : "Bakery",
        value,
        fees,
        net: value - fees,
      },
    };
  }
  if (!available(m, run.observed).includes(move)) return run;
  return {
    observed: [...run.observed, { i: move, value: m.rows[day][move] }],
    receipt: null,
  };
}
export function replay(m, day, moves) {
  let run = fresh(),
    regret = 0;
  const trace = [];
  for (const move of moves) {
    if (run.receipt) break;
    const before = solve(m, run.observed),
      offer = before.options.find((o) => o.move === move);
    if (!offer) throw Error("Illegal saved move");
    const gap = before.value - offer.value;
    regret += gap;
    run = act(m, day, run, move);
    trace.push({
      move,
      gap,
      result: move === "book" ? run.receipt.net : run.observed.at(-1).value,
    });
  }
  return { ...run, regret, trace };
}
export function simulate(m, policy) {
  return m.rows.map((_, day) => {
    let run = fresh();
    const moves = [];
    while (!run.receipt) {
      const move =
        policy === "index"
          ? indexMove(m, run.observed)
          : policy === "all"
            ? (available(m, run.observed)[0] ?? "book")
            : policy === "stop"
              ? "book"
              : solve(m, run.observed).moves[0];
      moves.push(move);
      run = act(m, day, run, move);
    }
    return { moves, ...run.receipt };
  });
}
export function dispatchTrial(m, branches) {
  if (
    m.kind !== "linked" ||
    !Array.isArray(branches) ||
    branches.length !== 2 ||
    branches.some((x) => !["book", 1, 2].includes(x))
  )
    throw Error("Choose both onward routes");
  const trips = m.rows.map((row, day) => {
    const next = branches[row[0]],
      moves = next === "book" ? [0, "book"] : [0, next, "book"];
    return { signal: row[0], next, ...replay(m, day, moves).receipt };
  });
  const mean = trips.reduce((s, t) => s + t.net, 0) / trips.length;
  return { trips, mean, optimal: Math.abs(mean - solve(m).value) < 1e-8 };
}
export function comparison(m) {
  return Object.fromEntries(
    ["stop", "all", "index", "conditional"].map((policy) => {
      const runs = simulate(m, policy);
      return [policy, runs.reduce((sum, r) => sum + r.net, 0) / runs.length];
    }),
  );
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { realpath } = await import("node:fs/promises"),
    { pathToFileURL } = await import("node:url");
  const entry = await realpath(process.argv[1]).catch(() => null);
  if (entry && pathToFileURL(entry).href === import.meta.url) {
    const m = process.argv.includes("--linked")
      ? market("linked", 1, 3)
      : market();
    console.log(
      JSON.stringify(
        {
          kind: m.kind,
          thresholds: m.fees.map((_, i) => threshold(m, i)),
          meanNet: comparison(m),
          example: simulate(m, "conditional")[0],
        },
        null,
        2,
      ),
    );
  }
}
