export const stops = ["Rail booth", "Lunch stall", "Village map", "Bell gate"];
export const orders = [
  {
    id: "picnic",
    title: "Koko’s first outing",
    budget: 6,
    deadline: 8,
    goal: "Choose an outing within both limits and collect the most hearts.",
    request:
      "I have six coins and eight bells. Find my happiest outing. I can take any train, lunch and destination.",
    hint: "Try Local train → Plum picnic → Observatory. Count all three prices, times and heart scores.",
  },
  {
    id: "express",
    title: "The earlier train bell",
    budget: 6,
    deadline: 5,
    goal: "Update the deadline while preserving Koko’s original budget.",
    request:
      "The last bell moved! I have five bells now. I still have six coins. Can I carry my plum picnic?",
    hint: "The express saves two bells. Change the destination as well and test the revised ticket.",
  },
  {
    id: "bell",
    title: "The tanuki’s four-bell challenge",
    budget: 6,
    deadline: 4,
    goal: "Recognize an impossible outing and ask before changing a guest’s limit.",
    request:
      "Now I must leave in four bells. My six-coin limit still holds. Please tell me if one rule needs to change.",
    hint: "At the gate, check what the fastest affordable outing takes. The very fastest outing may cost too much.",
  },
];

export function readStall(menu, index, depth = 3) {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= menu.length ||
    !Number.isInteger(depth) ||
    depth < 1 ||
    depth > menu[index].length
  )
    throw new RangeError("Choose a listed stall and page size.");
  return {
    options: menu[index].slice(0, depth),
    more: depth < menu[index].length,
  };
}
export function inspect(menu, choices, budget, deadline) {
  if (
    choices.length !== menu.length ||
    choices.some((i, g) => !Number.isInteger(i) || !menu[g][i])
  )
    return null;
  const items = choices.map((i, g) => menu[g][i]);
  const sum = (key) => items.reduce((n, o) => n + o[key], 0);
  const coins = sum("coins"),
    bells = sum("bells");
  return {
    items,
    coins,
    bells,
    hearts: sum("hearts"),
    fits: coins <= budget && bells <= deadline,
  };
}
function candidates(menu, budget, deadline) {
  const plans = [];
  for (const [i] of menu[0].entries())
    for (const [j] of menu[1].entries())
      for (const [k] of menu[2].entries()) {
        const indices = [i, j, k];
        plans.push({ indices, ...inspect(menu, indices, budget, deadline) });
      }
  return plans;
}
export function search(menu, budget, deadline, depth) {
  const visible = menu.map((_, i) => readStall(menu, i, depth).options);
  const eligible = candidates(visible, budget, deadline).filter(
    (plan) => plan.fits,
  );
  const best = eligible.length
    ? Math.max(...eligible.map((p) => p.hearts))
    : null;
  return {
    feasible: eligible.length,
    best,
    winners: eligible.filter((p) => p.hearts === best),
    complete: menu.every((row) => row.length === depth),
  };
}
export function fastestAffordable(menu, budget) {
  const affordable = candidates(menu, budget, Infinity).filter(
    (plan) => plan.fits,
  );
  return affordable.reduce(
    (best, p) => (!best || p.bells < best.bells ? p : best),
    null,
  );
}

// A deterministic decision policy can be replaced at this boundary with a model adapter.
export function runClerk(menu, order, depth, strategy) {
  if (!["favorite", "first", "rank"].includes(strategy))
    throw new RangeError("Unknown proposal rule");
  const observations = menu.map((_, i) => readStall(menu, i, depth));
  const visible = observations.map((record) => record.options);
  const plans = candidates(visible, order.budget, order.deadline);
  const eligible =
    strategy === "favorite" ? plans : plans.filter((plan) => plan.fits);
  const proposed =
    strategy === "first"
      ? eligible[0]
      : eligible.reduce(
          (best, p) => (!best || p.hearts > best.hearts ? p : best),
          null,
        );
  if (!proposed)
    return {
      observations,
      plan: null,
      status: observations.some((record) => record.more) ? "incomplete" : "ask",
    };
  // The dispatch check uses the guest's saved limits and the original menu.
  const checked = inspect(menu, proposed.indices, order.budget, order.deadline);
  return {
    observations,
    plan: checked,
    status: checked.fits ? "offer" : "blocked",
  };
}
