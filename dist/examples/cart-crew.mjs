// Exact, deterministic one-turn cooperative game. No model weights are needed.
export const jobs = ["rest", "plum", "moon"];
export const names = { rest: "Rest", plum: "Plum cart", moon: "Moon cart" };
export const cats = ["Michi", "Koko"];
export const shifts = [
  {
    title: "Two small carts",
    concept: "Difference reward",
    goal: "to measure how many bells Koko added to a two-agent run.",
    order: "Deliver both carts in one bell. Each needs one cat.",
    rule: "Plum pays 6 bells. Moon pays 4. A cart pays once.",
    reward: "Plum pin",
  },
  {
    title: "The giant lantern",
    concept: "Cooperation",
    goal: "to test how two agents can each be essential to one delivery.",
    order: "Deliver the giant moon lantern. Its cart needs both cats.",
    rule: "Plum pays 6 bells with one cat. The heavy Moon pays 12 with two.",
    reward: "Moon pin",
  },
  {
    title: "The echo tanuki",
    concept: "Counterfactual advantage",
    goal: "to judge one action against the alternatives this agent would actually choose.",
    order: "Recreate the tanuki’s recorded shift. Both cats went to Plum.",
    rule: "Plum pays 6 bells. Moon pays 4. A duplicate helper earns no extra delivery.",
    reward: "Twin-bell charm",
  },
];
// Tickets in Koko's draw bag give exact probabilities of Rest, Plum and Moon.
export const bags = [
  [1, 1, 2],
  [1, 2, 1],
];
export function score(shift, michi, koko) {
  if (!shifts[shift] || !jobs.includes(michi) || !jobs.includes(koko))
    throw new RangeError("Unknown shift or cat action");
  const crew = [michi, koko],
    heavy = shift === 1;
  const plum = crew.includes("plum") ? 6 : 0;
  const moon =
    crew.filter((j) => j === "moon").length >= (heavy ? 2 : 1)
      ? heavy
        ? 12
        : 4
      : 0;
  return { plum, moon, total: plum + moon };
}
export function replace(crew, cat, job) {
  return crew.map((j, i) => (cats[i] === cat ? job : j));
}
export function policyBaseline(shift, crew, weights) {
  if (
    !Array.isArray(weights) ||
    weights.length !== jobs.length ||
    weights.some((w) => !Number.isFinite(w) || w < 0) ||
    weights.every((w) => w === 0)
  )
    throw new RangeError(
      "Supply three nonnegative weights with positive total mass",
    );
  const count = weights.reduce((a, b) => a + b, 0);
  return (
    jobs.reduce(
      (sum, job, i) => sum + score(shift, crew[0], job).total * weights[i],
      0,
    ) / count
  );
}
// Exact expected softmax policy-gradient update for the final, one-step yard.
// Each possible ribbon is an outcome with probability pi[a].
export function trainingStep(policy, centered = true) {
  if (
    !Array.isArray(policy) ||
    policy.length !== jobs.length ||
    policy.some((p) => !Number.isFinite(p) || p <= 0) ||
    Math.abs(policy.reduce((a, b) => a + b, 0) - 1) > 1e-9
  )
    throw new RangeError(
      "Expected three positive probabilities summing to one",
    );
  const returns = jobs.map((job) => score(2, "plum", job).total);
  const mean = returns.reduce((sum, value, i) => sum + value * policy[i], 0);
  const perDraw = returns.map((value, a) =>
    policy.map(
      (p, i) => ((i === a ? 1 : 0) - p) * (value - (centered ? mean : 0)),
    ),
  );
  const gradient = policy.map((_, i) =>
    perDraw.reduce((total, g, a) => total + policy[a] * g[i], 0),
  );
  const spread = perDraw.reduce(
    (total, g, a) =>
      total +
      policy[a] * g.reduce((sq, v, i) => sq + (v - gradient[i]) ** 2, 0),
    0,
  );
  const logits = policy.map((p, i) => Math.log(p) + 0.25 * gradient[i]);
  const mass = logits.map((z) => Math.exp(z - Math.max(...logits))),
    sum = mass.reduce((a, b) => a + b, 0);
  return { policy, mean, gradient, spread, next: mass.map((x) => x / sum) };
}
export function trainedPolicy(steps) {
  let p = bags[1].map((n) => n / 4);
  for (let i = 0; i < steps; i++) p = trainingStep(p).next;
  return p;
}
export function start(shift = 0) {
  return {
    shift,
    crew: ["rest", "rest"],
    phase: "yard",
    trials: [],
    last: null,
    bag: 0,
    updates: 0,
  };
}
function eligible(s) {
  if (s.shift === 0) return s.crew.includes("plum") && s.crew.includes("moon");
  return s.crew.every((j) => j === (s.shift === 1 ? "moon" : "plum"));
}
function needed(s) {
  if (s.shift === 0) return ["Koko/rest"];
  if (s.shift === 1) return ["Koko/rest", "Michi/rest"];
  return ["Koko/rest", "Koko/moon"];
}
export function prediction(s) {
  const pay = score(s.shift, ...s.crew).total;
  if (s.shift === 0) return pay - score(0, s.crew[0], "rest").total;
  if (s.shift === 1)
    return (
      pay -
      score(1, "rest", s.crew[1]).total +
      (pay - score(1, s.crew[0], "rest").total)
    );
  const base = policyBaseline(s.shift, s.crew, bags[s.bag]);
  return s.phase === "mean" ? base : pay - base;
}
export function move(s, action, a, b) {
  const same = (text) => ({ state: s, text });
  if (s.phase === "graduate" && action === "train" && s.updates < 8)
    return {
      state: { ...s, updates: s.updates + 1 },
      text: "Koko updated her three action probabilities.",
    };
  if (s.phase === "graduate" && action === "restart-training")
    return {
      state: { ...s, updates: 0 },
      text: "Koko’s practice bag is back at its original probabilities.",
    };
  if (s.phase === "yard") {
    if (action === "place" && cats.includes(a) && jobs.includes(b))
      return {
        state: { ...s, crew: replace(s.crew, a, b) },
        text: a + " takes " + names[b] + ".",
      };
    if (action === "ring") {
      const pay = score(s.shift, ...s.crew);
      if (!eligible(s))
        return same(
          "That crew earned " + pay.total + " bells. " + shifts[s.shift].order,
        );
      return {
        state: { ...s, phase: "rewind" },
        text:
          "Original delivery signed for " +
          pay.total +
          " bells. Replay one cat and keep the other cat fixed.",
      };
    }
  }
  if (
    ["rewind", "credit", "mean", "advantage"].includes(s.phase) &&
    action === "try" &&
    cats.includes(a) &&
    jobs.includes(b)
  ) {
    if (s.shift !== 1 && a !== "Koko")
      return same("This shift asks about Koko. Keep Michi fixed.");
    const id = a + "/" + b,
      trials = s.trials.includes(id) ? s.trials : [...s.trials, id];
    const ready = needed(s).every((k) => trials.includes(k));
    const phase =
      s.phase === "rewind" && ready
        ? s.shift === 2
          ? "mean"
          : "credit"
        : s.phase;
    const crew = replace(s.crew, a, b);
    return {
      state: { ...s, phase, trials, last: id },
      text:
        "Replay · Michi at " +
        names[crew[0]] +
        ", Koko at " +
        names[crew[1]] +
        ". The crew earned " +
        score(s.shift, ...crew).total +
        " bells.",
    };
  }
  if (
    action === "predict" &&
    ["credit", "mean", "advantage"].includes(s.phase)
  ) {
    if (a !== prediction(s)) {
      const hint =
        s.phase === "mean"
          ? "Count one score for each of the four ribbons and divide by four."
          : s.phase === "advantage"
            ? "Subtract the bag average from the signed delivery of 6."
            : s.shift === 1
              ? "Calculate each cat’s difference from its own rest replay, then add the two differences."
              : "Subtract the replay with Koko resting from the original delivery.";
      return same("Check the receipts. " + hint);
    }
    if (s.phase === "mean")
      return {
        state: { ...s, phase: "advantage" },
        text:
          "Correct. This bag averages " +
          a +
          " bells. Compare Koko’s recorded choice with that average.",
      };
    if (s.phase === "advantage" && s.bag === 0)
      return {
        state: { ...s, phase: "swap" },
        text: "Correct. Koko’s Plum choice earned two fewer bells than this bag averages.",
      };
    return {
      state: { ...s, phase: "won" },
      text: shifts[s.shift].reward + " earned.",
    };
  }
  if (action === "swap" && s.phase === "swap")
    return {
      state: { ...s, bag: 1, phase: "mean" },
      text: "One Moon ribbon became a Plum ribbon. The actual delivery and counterfactual returns stay fixed.",
    };
  if (action === "next" && s.phase === "won")
    return s.shift === 2
      ? {
          state: { ...s, phase: "graduate" },
          text: "The echo tanuki returns your twin-bell charm.",
        }
      : { state: start(s.shift + 1), text: "The next festival shift is open." };
  return same("Finish the current step to ring that bell.");
}
export function restore(log) {
  let state = start();
  if (Array.isArray(log))
    for (const step of log) {
      if (Array.isArray(step)) state = move(state, ...step).state;
    }
  return state;
}
if (
  typeof process !== "undefined" &&
  process.argv?.[1] &&
  import.meta.url ===
    (await import("node:url")).pathToFileURL(process.argv[1]).href
) {
  const crew = ["plum", "plum"];
  for (const job of jobs)
    console.log(
      "Michi at Plum; Koko at " +
        names[job] +
        " → " +
        score(2, crew[0], job).total +
        " bells",
    );
  for (const bag of bags) {
    const mean = policyBaseline(2, crew, bag);
    console.log(
      "Ribbon counts " +
        bag.join("/") +
        " → average " +
        mean +
        ", recorded advantage " +
        (score(2, ...crew).total - mean),
    );
  }
  for (const step of [0, 1, 8]) {
    const row = trainingStep(trainedPolicy(step));
    console.log(
      "Update " +
        step +
        " · Koko chooses Moon " +
        (100 * row.policy[2]).toFixed(1) +
        "% · average " +
        row.mean.toFixed(2) +
        " bells",
    );
  }
}
