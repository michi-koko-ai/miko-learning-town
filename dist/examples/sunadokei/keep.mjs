export const models = ["GPT-4o (Inspect)", "Claude 3.7 Sonnet (Inspect)"];
export const shelves = [
  "Under 15 min",
  "15 to under 60 min",
  "60 to under 240 min",
  "240 min and up",
];
export const width = 9,
  height = 5,
  start = 40;
export const stands = [19, 25],
  gates = [2, 4, 6];
export const floors = [
  {
    id: "two-clocks",
    name: "The two clocks",
    guardian: "Minute mouse",
    gift: "Bronze whisker",
    walls: [10, 15, 21, 32],
    gates: ["Under 15", "15 to <60", "60 to <240"],
    stands: ["Expert clock", "Agent clock"],
  },
  {
    id: "sample",
    name: "The lantern count",
    guardian: "Lantern puff",
    gift: "Amber lantern",
    walls: [11, 14, 22, 30],
    gates: ["Award", "Hold", "Promise"],
    stands: ["Wins and tries", "Ribbon rule"],
  },
  {
    id: "weights",
    name: "The tilted scale",
    guardian: "Brass tanuki",
    gift: "Jade balance",
    walls: [12, 15, 20, 31],
    gates: ["Award", "Hold", "Same weight"],
    stands: ["Run ledger", "Task ledger"],
  },
  {
    id: "horizon",
    name: "The two moon seals",
    guardian: "Moonclock tanuki",
    gift: "Moon hourglass",
    walls: [11, 13, 23, 33],
    gates: ["8 min", "30 min", "90 min"],
    stands: ["Curve chart", "Keeper’s seal"],
  },
];
export const percent = (p) => (100 * p).toFixed(1) + "%";
export function probability(curve, minutes) {
  return (
    1 / (1 + Math.exp(-(curve.intercept + curve.slope * Math.log2(minutes))))
  );
}
export function horizon(curve, target) {
  return (
    2 ** ((Math.log(target / (1 - target)) - curve.intercept) / curve.slope)
  );
}
export function neighbors(cell, walls) {
  const x = cell % width,
    y = Math.floor(cell / width);
  return [
    [x, y - 1],
    [x - 1, y],
    [x + 1, y],
    [x, y + 1],
  ]
    .filter(([a, b]) => a >= 0 && a < width && b >= 0 && b < height)
    .map(([a, b]) => b * width + a)
    .filter((i) => !walls.includes(i));
}
export function pathTo(from, to, walls) {
  if (from === to) return [];
  const parents = new Map([[from, null]]),
    queue = [from];
  for (let i = 0; i < queue.length; i++) {
    for (const next of neighbors(queue[i], walls)) {
      if (parents.has(next)) continue;
      parents.set(next, queue[i]);
      if (next === to) {
        const route = [];
        let at = to;
        while (at !== from) {
          route.push(at);
          at = parents.get(at);
        }
        return route.reverse();
      }
      queue.push(next);
    }
  }
  return null;
}
export function mission(floor, round, data) {
  const sonnet = data.models[models[1]],
    gpt = data.models[models[0]],
    middle = sonnet.bins[1],
    short = gpt.bins[0];
  if (floor === 0)
    return {
      goal: "File Koko’s illustrated delivery under the time a human expert spent on it. Step on both clocks to see what they measured.",
      clues: [
        "Michi’s reference clock reads 30 minutes for the human expert to complete this example.",
        "Koko’s agent clock reads 8 minutes of wall time on this example.",
      ],
      reason:
        "The benchmark groups a task by the expert’s 30 minutes. The agent’s own 8 minutes measure how long its attempt took.",
      right: 1,
      dial: null,
      wrong:
        "Read what each clock times. Which one describes the reference expert’s work?",
    };
  if (floor === 1)
    return {
      goal: "Does Claude 3.7 Sonnet’s observed success share on the 15–60 minute shelf earn a 75% ribbon? Collect the ledger and the ribbon rule.",
      clues: [
        middle.successes +
          " successful attempts out of " +
          middle.runs +
          " on this shelf. " +
          (middle.runs - middle.successes) +
          " attempts fell short.",
        "Award a ribbon for a measured share of at least 75%. An individual future attempt can still fail.",
      ],
      reason:
        middle.successes +
        " ÷ " +
        middle.runs +
        " = " +
        percent(middle.successes / middle.runs) +
        ". This shelf earned the sample ribbon. A new order still has an uncertain outcome.",
      right: middle.successes / middle.runs >= 0.75 ? 0 : 1,
      dial: null,
      wrong:
        "Divide successes by all attempts, then compare with 75%. A sample can earn a ribbon without guaranteeing the next delivery.",
    };
  if (floor === 2)
    return {
      goal: "GPT-4o’s shortest shelf needs 85% for a ribbon. The guild gives each distinct task one vote. Collect both ledgers, set the scale and choose a gate.",
      clues: [
        short.successes +
          " successes in " +
          short.runs +
          " runs = " +
          percent(short.successes / short.runs) +
          ". Frequently repeated tasks contribute more to this count.",
        "First average repeats within each of " +
          short.tasks +
          " matched tasks. The mean of those task rates is " +
          percent(short.equalTaskSuccess) +
          ".",
      ],
      reason:
        "Each task gets one vote. " +
        percent(short.equalTaskSuccess) +
        " falls below 85%, even though pooling all attempts gives " +
        percent(short.successes / short.runs) +
        ".",
      right: short.equalTaskSuccess >= 0.85 ? 0 : 1,
      dial: "tasks",
      wrong:
        "Use the rate from the guild’s weighting rule. A task with many runs gets extra influence if you pool every attempt.",
    };
  const target = round === 0 ? 0.5 : 0.8,
    cut = horizon(sonnet.curve, target),
    available = [8, 30, 90];
  return {
    goal:
      "Set the curve to " +
      target * 100 +
      "% predicted success for Claude 3.7 Sonnet. Lead Michi to the longest offered route within that horizon.",
    clues: [
      "Our equal-task fit crosses 50% at " +
        horizon(sonnet.curve, 0.5).toFixed(1) +
        " human-minutes and 80% at " +
        horizon(sonnet.curve, 0.8).toFixed(1) +
        ".",
      "The keeper offers 8-, 30- and 90-minute routes. The seal asks for at least " +
        target * 100 +
        "% predicted success.",
    ],
    reason:
      "At " +
      target * 100 +
      "%, the fitted horizon is " +
      cut.toFixed(1) +
      " human-minutes. The longest qualifying offered route is " +
      Math.max(...available.filter((m) => m <= cut)) +
      " minutes.",
    right: available.findLastIndex((m) => m <= cut),
    dial: String(target),
    wrong:
      "Find the duration where the curve crosses the requested reliability. Choose the longest offered route at or below that duration.",
  };
}
export function judge(m, gate, dial, collected) {
  if (collected.size < 2)
    return {
      ok: false,
      message: "The gate wants both clues. Visit the two lantern stands.",
    };
  if (m.dial !== null && dial !== m.dial)
    return {
      ok: false,
      message:
        "The dial is set to a different rule. Match the keeper’s request, then try the gate again.",
    };
  return gate === m.right
    ? { ok: true, message: m.reason }
    : { ok: false, message: m.wrong };
}
