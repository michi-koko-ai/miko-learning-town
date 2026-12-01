// A finite set of equally weighted festival nights. The agent gets only observations it requests.
export const actions = {
  west: "West gate",
  east: "East gate",
  path: "Garden path",
  flag: "Read lantern",
  map: "Read festival map",
};
const rules = ["straight", "mirror"];
const colors = ["peach", "mint"];
const pathFor = (map, flag) =>
  map === "west-only" || (map === "straight") === (flag === "peach")
    ? "west"
    : "east";
const night = (map, flag, flipped = false) => {
  const target = pathFor(map, flag);
  return {
    map,
    flag,
    target: flipped ? (target === "west" ? "east" : "west") : target,
  };
};
const paired = rules.flatMap((m) => colors.map((c) => night(m, c)));
const noisy = (matches, total) =>
  paired.flatMap((w) =>
    Array.from({ length: total }, (_, i) => night(w.map, w.flag, i >= matches)),
  );

export const festivals = [
  {
    id: "dawn",
    name: "Peach Lantern",
    rank: "Beginner",
    badge: "Peach charm",
    problem:
      "Two gates welcome lunch deliveries. Only one is open. Koko can always take the slower garden path.",
    goal: "Give an agent a different action for each tool result.",
    legend: "The map is straight all day. Peach means west. Mint means east.",
    use: "A delivery helper reads the shop status, then chooses its next stop.",
    example:
      "On a mint night, reading the lantern costs 1 and the east gate earns 10. The purse ends with 9 shells.",
    toll: { flag: 1 },
    deck: colors.map((c) => night("straight", c)),
  },
  {
    id: "mirror",
    name: "Mirror Market",
    rank: "Intermediate",
    badge: "Mirror charm",
    problem:
      "The festival fox flips the meaning of the lantern on half the nights. Neither clue alone tells Koko which gate opened.",
    goal: "Plan two tool calls ahead when the first clue becomes useful only after a second call.",
    legend:
      "Straight map: peach → west and mint → east. Mirror map: swap those gates. All four combinations are equally likely.",
    use: "A support agent needs both a device’s model and its error code to choose the right repair.",
    example:
      "Peach appears on two nights. Their open gates differ. If the map also reads mirror, east is certain. Two reads and a match earn 8.",
    toll: { map: 1, flag: 1 },
    deck: paired,
  },
  {
    id: "parade",
    name: "Parade Shortcut",
    rank: "Advanced",
    badge: "Parade fan",
    problem:
      "On half the nights the parade sends every delivery west. On the others the usual straight or mirror legend applies.",
    goal: "Choose the first tool so one branch can stop early. Charge only for the reads each branch actually makes.",
    legend:
      "West-only map → west whatever the color. The remaining nights split evenly between straight and mirror. Both lantern colors appear equally often.",
    use: "A triage agent checks for a known service outage first. Only individual cases need a second diagnostic call.",
    example:
      "On west-only, read the map and go west for 9. On a mirror night, read the color too for 8. Half at each cost gives 8.5 shells on average.",
    toll: { map: 1, flag: 1 },
    deck: [
      ...paired,
      ...colors.flatMap((c) => [night("west-only", c), night("west-only", c)]),
    ],
  },
  {
    id: "mist",
    name: "Silver Mist",
    rank: "Expert",
    badge: "Mist bell",
    problem:
      "Mist sometimes makes even the complete signal point to a closed gate. The garden path still pays 3 shells every night.",
    goal: "Use calibrated tool accuracy and actual tolls to choose between observation and a guaranteed fallback.",
    legend:
      "For each map and color, three of four nights follow the legend. One goes the other way. Each read costs 1 shell.",
    use: "An agent choosing a noisy availability check must price both a wrong dispatch and the check itself.",
    example:
      "Three correct trips at +10 and one wrong at −8 average +5.5 before tolls. Two reads leave +3.5. A single unlucky night can still lose 10.",
    toll: { map: 1, flag: 1 },
    deck: noisy(3, 4),
  },
  {
    id: "toll",
    name: "The Toll Keeper",
    rank: "Expert encore",
    badge: "Silver ferry pass",
    problem:
      "The same mist rolls in, but the fox raises the lantern toll to 2. Does yesterday’s champion plan still earn its keep?",
    goal: "Re-evaluate a previously successful policy when an observation’s cost changes.",
    legend:
      "Three of four nights for each pair still match. The map costs 1 shell. The lantern now costs 2.",
    use: "A tool price or latency change can make a simpler fallback preferable without any change in model accuracy.",
    example:
      "The old plan now earns 5.5 − 3 = 2.5 on average. Walking the garden path earns 3 across the same nights.",
    toll: { map: 1, flag: 2 },
    deck: noisy(3, 4),
  },
];
export const root = "gate";
export const terminals = ["west", "east", "path"];
export const fee = (action, state) => state.toll[action] ?? 0;
export const payoff = (move, night) =>
  move === "path" ? 3 : move === night.target ? 10 : -8;

export function choices(f, trail) {
  return [
    ...Object.keys(f.toll).filter((k) => !trail.some(([key]) => key === k)),
    ...terminals,
  ];
}
export const keyOf = (trail) =>
  [root, ...trail.map(([k, v]) => k + "=" + v)].join("/");
function split(deck, key) {
  const branches = new Map();
  for (const w of deck) {
    if (!branches.has(w[key])) branches.set(w[key], []);
    branches.get(w[key]).push(w);
  }
  return branches;
}
function visit(f, plan, trail, deck, cost, rows) {
  const key = keyOf(trail),
    legal = choices(f, trail);
  const move = legal.includes(plan[key]) ? plan[key] : null;
  const row = { key, trail, deckCount: deck.length, move, legal, cost };
  rows.push(row);
  if (!move) return null;
  if (terminals.includes(move))
    return deck.reduce((sum, w) => sum + payoff(move, w) - cost, 0);
  let total = 0,
    complete = true;
  for (const [v, group] of split(deck, move)) {
    const result = visit(
      f,
      plan,
      [...trail, [move, v]],
      group,
      cost + fee(move, f),
      rows,
    );
    if (result === null) complete = false;
    else total += result;
  }
  return complete ? total : null;
}
export function score(f, plan) {
  const rows = [];
  const total = visit(f, plan, [], f.deck, 0, rows);
  return { rows, total, mean: total === null ? null : total / f.deck.length };
}
// Finite-horizon lookahead. Integer totals include the cost on each night that reaches a call.
export function solve(
  f,
  remaining = Object.keys(f.toll).length,
  deck = f.deck,
  trail = [],
) {
  const candidates = {};
  for (const act of choices(f, trail)) {
    if (terminals.includes(act))
      candidates[act] = deck.reduce((s, w) => s + payoff(act, w), 0);
    else if (remaining > 0) {
      let value = -fee(act, f) * deck.length;
      for (const [v, group] of split(deck, act))
        value += solve(f, remaining - 1, group, [...trail, [act, v]]).total;
      candidates[act] = value;
    }
  }
  const total = Math.max(...Object.values(candidates));
  return {
    total,
    mean: total / deck.length,
    candidates,
    best: Object.keys(candidates).filter((k) => candidates[k] === total),
  };
}
export function itinerary(f, plan, i) {
  const w = f.deck[i],
    trail = [],
    steps = [];
  let cost = 0;
  while (true) {
    const key = keyOf(trail),
      move = plan[key];
    if (!choices(f, trail).includes(move)) return { steps, complete: false };
    if (terminals.includes(move)) {
      const gross = payoff(move, w);
      steps.push({
        key,
        move,
        result: w.target,
        cost,
        gross,
        net: gross - cost,
      });
      return { steps, complete: true };
    }
    cost += fee(move, f);
    steps.push({ key, move, result: w[move], cost });
    trail.push([move, w[move]]);
  }
}
export function amend(plan, key, move) {
  if (plan[key] === move) return plan;
  const next = Object.fromEntries(
    Object.entries(plan).filter(([k]) => k !== key && !k.startsWith(key + "/")),
  );
  if (move) next[key] = move;
  return next;
}
