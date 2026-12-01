// Controllers see receipts and the public clock. Only the mill reads order.kind.
export const detectors = {
  call: "Repeated call",
  pair: "Repeated call and observation",
  cycle: "Repeated one- or two-step sequence",
  rack: "No new finished tile",
  rank: "No new tile or press stage",
};
export const responses = {
  repair: "Try the spare belt, then hand off",
  handoff: "Hand off on the first alarm",
};
export const waits = {
  poll: "Keep taking turns",
  join: "Wait on a live kiln ticket",
  fit: "Check the kiln ticket against closing time",
};
export const control = {
  step: "Run one agent turn",
  switch: "Engage the spare belt",
  wait: "Wait on the kiln ticket",
  hand: "Hand over to the keeper",
};
export function start() {
  return {
    tick: 0,
    calls: 0,
    rack: 0,
    phase: 0,
    gate: "center",
    spare: false,
    handle: null,
    status: "running",
    events: [],
  };
}
function meter(s) {
  return s.rack * 3 + s.phase;
}
export function step(order, s, act) {
  if (
    s.status !== "running" ||
    typeof act !== "string" ||
    !Object.hasOwn(control, act) ||
    (act === "switch" && s.spare) ||
    (act === "wait" && (!s.handle || s.handle.due <= s.tick))
  )
    return null;
  const n = {
    ...s,
    handle: s.handle ? { ...s.handle } : null,
    calls: s.calls + 1,
    events: [...s.events],
  };
  let cost = 1,
    tool,
    observation;
  if (act === "hand") {
    tool = "handoff";
    observation = "Keeper received the open order";
    n.status = "handed";
  } else if (act === "switch") {
    cost = 2;
    tool = "engage_spare";
    observation = "Spare belt engaged";
    if (s.tick + cost <= order.deadline) n.spare = true;
    else observation = "Closing bell before belt engagement";
  } else if (act === "wait") {
    cost = Math.min(s.handle.due, order.deadline) - s.tick;
    tool = "wait_for_kiln";
    observation =
      s.tick + cost === s.handle.due
        ? "Kiln signalled ready"
        : "Closing bell before kiln signal";
  } else if (order.kind === "kiln" && s.tick < order.due) {
    tool = "poll_kiln";
    n.handle = { id: "kiln-" + order.id, due: order.due };
    observation = "Live kiln ticket, due at tick " + order.due;
  } else if (order.kind === "broken" || (order.kind === "jam" && !s.spare)) {
    tool = "turn_wheel";
    observation = "Axle slips. No tile seated";
  } else if (order.kind === "cycle" && !s.spare) {
    n.gate = s.gate === "east" ? "west" : "east";
    tool = "set_" + n.gate;
    observation = "Gate " + n.gate + ". Hopper unchanged";
  } else if (order.kind === "press") {
    tool = ["lift_tile", "align_tile", "seat_tile"][s.phase];
    n.phase = (s.phase + 1) % 3;
    if (!n.phase) n.rack++;
    observation = n.phase
      ? "Tile " + (s.rack + 1) + (n.phase === 1 ? " raised" : " aligned")
      : "Tile " + n.rack + " seated";
  } else {
    tool = "turn_wheel";
    n.rack++;
    observation = "Tile " + n.rack + " seated";
  }
  n.tick = Math.min(order.deadline, s.tick + cost);
  if (n.status === "running") {
    if (n.rack === order.tiles) n.status = "served";
    else if (n.tick >= order.deadline) n.status = "clock";
    else if (n.calls >= order.limit) n.status = "limit";
  }
  n.events.push({
    act,
    tool,
    observation,
    tick: n.tick,
    rack: n.rack,
    rank: meter(n),
  });
  return n;
}
function repeat(events, width, patience, match) {
  if (events.length < width * patience) return false;
  const sample = events.slice(-width * patience).map(match);
  return sample.slice(width).every((x, i) => x === sample[i % width]);
}
export function alarm(s, detector, patience) {
  // Observe only the current uninterrupted run of agent turns.
  const startIndex = s.events.findLastIndex((e) => e.act !== "step") + 1,
    es = s.events.slice(startIndex);
  const call = (e) => e.tool,
    pair = (e) => e.tool + "|" + e.observation;
  if (detector === "call") return repeat(es, 1, patience, call);
  if (detector === "pair") return repeat(es, 1, patience, pair);
  if (detector === "cycle")
    return repeat(es, 1, patience, pair) || repeat(es, 2, patience, pair);
  if (es.length < patience) return false;
  const field = detector === "rack" ? "rack" : "rank",
    before = s.events[s.events.length - patience - 1]?.[field] ?? 0;
  return es.slice(-patience).every((e) => e[field] === before);
}
export function decide(publicOrder, s, rule) {
  if (s.handle && s.handle.due > s.tick && rule.wait !== "poll") {
    if (
      rule.wait === "fit" &&
      (s.handle.due + publicOrder.tiles - s.rack > publicOrder.deadline ||
        s.calls + 1 + publicOrder.tiles - s.rack > publicOrder.limit)
    )
      return "hand";
    return "wait";
  }
  if (alarm(s, rule.detector, rule.patience))
    return rule.response === "repair" && !s.spare ? "switch" : "hand";
  return "step";
}
export function run(order, rule) {
  const bounds = {
    tiles: order.tiles,
    deadline: order.deadline,
    limit: order.limit,
  };
  let s = start();
  while (s.status === "running") s = step(order, s, decide(bounds, s, rule));
  return s;
}
export function audit(orders, rule) {
  const runs = orders.map((order) => ({ id: order.id, ...run(order, rule) })),
    totals = {
      served: 0,
      appropriate: 0,
      early: 0,
      expired: 0,
      decisions: 0,
      ticks: 0,
    };
  for (const [i, r] of runs.entries()) {
    const o = orders[i];
    if (r.status === "served") totals.served++;
    else if (r.status === "handed") {
      if (
        o.kind === "broken" ||
        (o.kind === "kiln" && o.due + o.tiles > o.deadline)
      )
        totals.appropriate++;
      else totals.early++;
    } else totals.expired++;
    totals.decisions += r.calls;
    totals.ticks += r.tick;
  }
  return { rule: { ...rule }, runs, totals };
}
