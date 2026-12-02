// Standalone workshop for a festival game about choosing which tool to learn from.
export const hooks = ["cotton", "reed"];
export const floors = [
  {
    name: "Bubble Snail",
    turns: 1,
    arms: [{ fixed: 11 / 20 }, { a: 1, b: 1 }],
  },
  { name: "Ribbon Newt", turns: 2, arms: [{ fixed: 11 / 20 }, { a: 1, b: 1 }] },
  {
    name: "Moon Axolotl",
    turns: 3,
    arms: [
      { a: 2, b: 2 },
      { a: 1, b: 1 },
    ],
  },
];
export function chance(arm) {
  return arm.fixed ?? arm.a / (arm.a + arm.b);
}
export function describe(arm) {
  return arm.fixed !== undefined
    ? "known " + Math.round(100 * arm.fixed) + "%"
    : "Beta(" +
        arm.a +
        ", " +
        arm.b +
        ") · " +
        (100 * chance(arm)).toFixed(1) +
        "%";
}
export function after(arms, choice, caught) {
  if (![0, 1].includes(choice)) throw Error("Choose one hook.");
  if (arms[choice].fixed !== undefined) return arms;
  return arms.map((arm, i) =>
    i !== choice
      ? arm
      : { a: arm.a + Number(caught), b: arm.b + Number(!caught) },
  );
}
function branchValues(arms, left, recurse) {
  return arms.map((arm, i) => {
    const p = chance(arm);
    return (
      p * (1 + recurse(after(arms, i, true), left - 1)) +
      (1 - p) * recurse(after(arms, i, false), left - 1)
    );
  });
}
export function best(arms, left, memo = new Map()) {
  if (!Number.isInteger(left) || left < 0 || left > 8)
    throw Error("Choose zero to eight turns.");
  if (!left) return { value: 0, choices: [] };
  const id = JSON.stringify([arms, left]);
  if (memo.has(id)) return memo.get(id);
  const choices = branchValues(arms, left, (a, n) => best(a, n, memo).value);
  const result = { value: Math.max(...choices), choices };
  memo.set(id, result);
  return result;
}
export function legalPlan(id, plan) {
  const floor = Number.isInteger(id) ? floors[id] : undefined;
  return Boolean(
    floor &&
      Array.isArray(plan) &&
      plan.length === 2 ** floor.turns - 1 &&
      plan.every((c) => c === 0 || c === 1),
  );
}
// Level-order tree: after a catch visit 2*i+1, after a slip visit 2*i+2.
export function trial(id, plan) {
  if (!legalPlan(id, plan)) throw Error("Incomplete hook plan.");
  const f = floors[id],
    nodes = [],
    memo = new Map();
  function walk(arms, left, i, path) {
    if (!left) return 0;
    const action = plan[i],
      p = chance(arms[action]),
      optimal = best(arms, left, memo);
    nodes[i] = {
      path,
      arms,
      action,
      p,
      choices: optimal.choices,
      optimal: optimal.value,
      gap: optimal.value - optimal.choices[action],
    };
    return (
      p *
        (1 + walk(after(arms, action, true), left - 1, 2 * i + 1, path + "C")) +
      (1 - p) *
        walk(after(arms, action, false), left - 1, 2 * i + 2, path + "S")
    );
  }
  const value = walk(f.arms, f.turns, 0, ""),
    target = nodes[0].optimal;
  return { value, target, nodes, won: Math.abs(value - target) < 1e-10 };
}
export function cleared(plans) {
  if (!Array.isArray(plans)) return 0;
  let n = 0;
  for (const plan of plans.slice(0, 3)) {
    if (!legalPlan(n, plan) || !trial(n, plan).won) break;
    n++;
  }
  return n;
}
function generator(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let x = Math.imul(state ^ (state >>> 15), 1 | state);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return (((x ^ (x >>> 14)) >>> 0) + 0.5) / 4294967296;
  };
}
function beta(a, b, random) {
  // Independent integer-shape gamma draws give a beta sample when normalized.
  const gamma = (n) => {
    let sum = 0;
    for (let i = 0; i < n; i++) sum -= Math.log(random());
    return sum;
  };
  const yes = gamma(a);
  return yes / (yes + gamma(b));
}
export function validSeed(seed) {
  return Number.isInteger(seed) && seed >= 1 && seed <= 1000000;
}
export function fish(seed, casts) {
  if (
    !validSeed(seed) ||
    !Array.isArray(casts) ||
    casts.length > 2 ||
    casts.some(
      (c) => ![0, 1].includes(c.hook) || ![0, 1, 2].includes(c.balloon),
    )
  )
    throw Error("Invalid pool ticket.");
  const random = generator(seed),
    rates = [11 / 20, beta(1, 1, random)];
  let arms = floors[1].arms;
  const receipts = casts.map((c) => {
    const draws = [random(), random()],
      caught = draws[c.hook] < rates[c.hook];
    const before = arms;
    arms = after(arms, c.hook, caught);
    return { ...c, caught, before, arms };
  });
  return {
    receipts,
    arms,
    left: 2 - receipts.length,
    catches: receipts.filter((r) => r.caught).length,
  };
}

export const policies = {
  greedy: "Best catch rate",
  ucb: "Upper confidence bound",
  window: "Recent-window UCB",
  posterior: "Thompson sampling",
};
export const toolNames = ["Buoy register", "Dock runner"];
export function choose(history, policy, random) {
  if (!Object.hasOwn(policies, policy)) throw Error("Unknown router.");
  const recent = policy === "window" ? history.slice(-12) : history;
  const pulls = [0, 0],
    hits = [0, 0];
  for (const r of recent) {
    pulls[r.tool]++;
    hits[r.tool] += Number(r.accepted);
  }
  const scores = pulls.map((n, i) => {
    if (policy === "posterior")
      return beta(hits[i] + 1, n - hits[i] + 1, random);
    if (!n) return Infinity;
    const bonus =
      policy === "greedy"
        ? 0
        : Math.sqrt((2 * Math.log(Math.max(2, recent.length + 1))) / n);
    return hits[i] / n + bonus;
  });
  return {
    tool: scores[1] > scores[0] ? 1 : 0,
    pulls,
    hits,
    scores: scores.map((s) => (Number.isFinite(s) ? s : null)),
  };
}
const gateNames = ["Pear", "Willow", "Reed", "Peach"];
function ferryReply(query, gate, fresh) {
  return {
    ticket: query.ticket,
    edition: query.edition - Number(!fresh),
    gate: gateNames[fresh ? gate : (gate + 1) % 4],
  };
}
function current(query, reply) {
  return (
    reply.ticket === query.ticket &&
    reply.edition === query.edition &&
    gateNames.includes(reply.gate)
  );
}
// Execute the learner's contingent plan. The program receives only the checked
// result of its selected lookup before branching to the next tool.
export function pilot(seed, level, plan) {
  if (!validSeed(seed) || !legalPlan(level, plan))
    throw Error("Invalid pilot ticket.");
  const model = floors[level],
    random = generator(seed),
    channel = generator(seed ^ 0x9e3a1a),
    gates = generator(seed ^ 0x50c864);
  const rates = model.arms.map(
    (arm) => arm.fixed ?? beta(arm.a, arm.b, random),
  );
  let index = 0;
  const trace = [];
  for (let t = 0; t < model.turns; t++) {
    const tool = plan[index],
      query = { ticket: "P-" + (t + 1), edition: 12 + t },
      gate = Math.floor(gates() * 4),
      signals = [channel(), channel()];
    const reply = ferryReply(query, gate, signals[tool] < rates[tool]);
    const accepted = current(query, reply),
      next = index * 2 + (accepted ? 1 : 2);
    trace.push({
      index,
      tool,
      query,
      reply,
      accepted,
      next: t + 1 === model.turns ? null : next,
    });
    index = next;
  }
  return trace;
}
function harbor(seed, weather) {
  const sea = generator(seed),
    board = generator(seed ^ 0x56c04a);
  return Array.from({ length: 80 }, (_, i) => {
    const rates =
      weather === "turning" && i >= 40 ? [0.22, 0.81] : [0.69, 0.39];
    const query = { ticket: "F-" + (i + 1), edition: 100 + i },
      gate = Math.floor(board() * 4),
      signals = [sea(), sea()];
    // Only the selected lookup executes. A stale reply carries an older edition.
    function lookup(tool) {
      return ferryReply(query, gate, signals[tool] < rates[tool]);
    }
    return { query, rates, lookup };
  });
}
export function sail(seed, weather, policy, count = 80) {
  if (
    !validSeed(seed) ||
    !["calm", "turning"].includes(weather) ||
    !Object.hasOwn(policies, policy) ||
    !Number.isInteger(count) ||
    count < 0 ||
    count > 80
  )
    throw Error("Invalid ferry shift.");
  const draws = generator(seed ^ 0xbbe927),
    receipts = [],
    audit = [];
  for (const day of harbor(seed, weather).slice(0, count)) {
    const decision = choose(receipts, policy, draws),
      tool = decision.tool;
    const reply = day.lookup(tool);
    const accepted = current(day.query, reply);
    receipts.push({
      query: day.query,
      ...decision,
      reply,
      accepted,
      answer: accepted
        ? "Board at " + reply.gate + " Gate."
        : "Ask the harbor master for a current slip.",
    });
    audit.push(Math.max(...day.rates) - day.rates[tool]);
  }
  return {
    receipts,
    catches: receipts.filter((r) => r.accepted).length,
    regret: audit.reduce((x, y) => x + y, 0),
  };
}
export function race(weather, start, seeds = 64) {
  if (
    !validSeed(start) ||
    !Number.isInteger(seeds) ||
    seeds < 1 ||
    seeds > 256 ||
    start + seeds - 1 > 1000000
  )
    throw Error("Invalid festival set.");
  return Object.keys(policies).map((policy) => {
    let catches = 0,
      regret = 0;
    for (let i = 0; i < seeds; i++) {
      const run = sail(start + i, weather, policy);
      catches += run.catches;
      regret += run.regret;
    }
    return { policy, catches: catches / seeds, regret: regret / seeds };
  });
}
export function replay(report) {
  if (report?.version !== 1) throw Error("Unknown ferry ticket.");
  return sail(report.seed, report.weather, report.policy, report.count);
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  if (pathToFileURL(process.argv[1]).href === import.meta.url) {
    const { readFile } = await import("node:fs/promises"),
      { isDeepStrictEqual } = await import("node:util");
    const report = JSON.parse(await readFile(process.argv[2], "utf8")),
      run = replay(report);
    if (!isDeepStrictEqual(run, report.run))
      throw Error("Changed shift receipt.");
    console.log(
      "Replayed " +
        run.receipts.length +
        " tool calls, " +
        run.catches +
        " verified ferries.",
    );
  }
}
