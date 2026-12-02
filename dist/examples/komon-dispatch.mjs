// The learner and the supervisor see different information. A route vote uses
// the consistent candidate rules. Only a paid label or the examiner uses the tutor.
export const seed = [
  { id: "plum", minutes: 2, glass: false, label: "specialist" },
  { id: "pear", minutes: 14, glass: false, label: "regular" },
];
export const pool = [
  { id: "wai", minutes: 1, glass: false },
  { id: "ivy", minutes: 3, glass: false },
  { id: "nori", minutes: 15, glass: false },
  { id: "sumi", minutes: 6, glass: false },
  { id: "aki", minutes: 8, glass: false },
  { id: "momo", minutes: 10, glass: false },
  { id: "ori", minutes: 14, glass: true },
];
export const exam = Array.from({ length: 24 }, (_, i) => ({
  id: "shift-" + (i + 1),
  minutes: 3 + Math.floor(i / 2),
  glass: i % 2 === 1,
}));
const cutoffs = [4, 6, 8, 10, 12];
export const rules = cutoffs.flatMap((cutoff) =>
  [false, true].map((glass) => ({ cutoff, glass })),
);
export function route(rule, ticket) {
  return ticket.minutes < rule.cutoff || (rule.glass && ticket.glass)
    ? "specialist"
    : "regular";
}
export function tutor(ticket) {
  return ticket.glass || ticket.minutes < 10 ? "specialist" : "regular";
}
export function labels(ids) {
  if (!Array.isArray(ids) || ids.length > 3 || new Set(ids).size !== ids.length)
    throw new Error("Choose at most three distinct training tickets.");
  return [
    ...seed,
    ...ids.map((id) => {
      const t = pool.find((t) => t.id === id);
      if (!t) throw new Error("Unknown teaching ticket.");
      return { ...t, label: tutor(t) };
    }),
  ];
}
export function fit(rows, material) {
  return rules.filter(
    (rule) =>
      (material || !rule.glass) &&
      rows.every((t) => route(rule, t) === t.label),
  );
}
export function vote(crew, ticket) {
  const specialist = crew.filter(
      (r) => route(r, ticket) === "specialist",
    ).length,
    regular = crew.length - specialist;
  return {
    regular,
    specialist,
    reply:
      regular === specialist
        ? "review"
        : regular > specialist
          ? "regular"
          : "specialist",
  };
}
export function dispatch(ticket, decision) {
  const wanted = tutor(ticket),
    reply = decision.reply;
  const events = [
    {
      role: "Model",
      detail:
        decision.regular +
        " regular and " +
        decision.specialist +
        " specialist votes.",
    },
  ];
  if (reply === "review") {
    events.push(
      { role: "Harness", detail: "Hold the proposed dispatch." },
      { role: "Tool", detail: "No packing tool called." },
      {
        role: "Runtime",
        detail: "Open a review ticket for the harbor master.",
      },
    );
    return {
      id: ticket.id,
      reply,
      wanted,
      result: "review",
      packing: null,
      excess: false,
      events,
    };
  }
  const padded = reply === "specialist",
    readyIn = padded ? 1 : 10;
  const packing = { padded, readyIn, minutesLeft: ticket.minutes - readyIn };
  const success = packing.minutesLeft >= 0 && (!ticket.glass || padded);
  events.push(
    { role: "Harness", detail: "Dispatch one allowed crew for this crate." },
    {
      role: "Tool",
      detail: padded
        ? "The padded table packs the crate in one minute."
        : ticket.glass
          ? "The ordinary table has no glass padding."
          : success
            ? "The ordinary crew packs in ten minutes, before departure."
            : "The ordinary crew would miss departure by " +
              -packing.minutesLeft +
              " minutes.",
    },
    {
      role: "Runtime",
      detail: success
        ? "File one delivery receipt."
        : "Record the exception and hold the crate.",
    },
  );
  return {
    id: ticket.id,
    reply,
    wanted,
    result: success ? "delivered" : "exception",
    packing,
    excess: reply === "specialist" && wanted === "regular",
    events,
  };
}
export function testShift(ids, material) {
  if (typeof material !== "boolean")
    throw new Error("Choose a clock or clock-and-glass feature view.");
  const rows = labels(ids),
    crew = fit(rows, material),
    receipts = exam.map((ticket) => dispatch(ticket, vote(crew, ticket)));
  return {
    edition: "komon-1",
    ids: [...ids],
    material,
    crew,
    receipts,
    correct: receipts.filter((r) => r.reply === r.wanted).length,
    delivered: receipts.filter((r) => r.result === "delivered").length,
    review: receipts.filter((r) => r.result === "review").length,
    excess: receipts.filter((r) => r.excess).length,
  };
}
export function marketShift(crew, glassPerFour) {
  if (![1, 3].includes(glassPerFour))
    throw new Error("Choose a morning or lantern market.");
  const loads = Array.from({ length: 48 }, (_, i) => ({
    id: "market-" + glassPerFour + "-" + i,
    minutes: 3 + Math.floor(i / 4),
    glass: i % 4 < glassPerFour,
  }));
  const receipts = loads.map((t) => dispatch(t, vote(crew, t)));
  return {
    glass: 12 * glassPerFour,
    correct: receipts.filter((r) => r.reply === r.wanted).length,
    review: receipts.filter((r) => r.result === "review").length,
  };
}
export function recommend(rows, remaining, material, strategy) {
  if (!remaining.length) return null;
  if (strategy === "arrival") return remaining[0];
  if (strategy === "coverage" && !rows.some((r) => r.glass)) {
    const firstGlass = remaining.find((t) => t.glass);
    if (firstGlass) return firstGlass;
  }
  const crew = fit(rows, material);
  let winner = null,
    score = 0;
  for (const t of remaining) {
    const v = vote(crew, t),
      value = Math.min(v.regular, v.specialist);
    if (value > score) {
      score = value;
      winner = t;
    }
  }
  return winner;
}
export function race(material, strategy) {
  const ids = [];
  while (ids.length < 3) {
    const t = recommend(
      labels(ids),
      pool.filter((c) => !ids.includes(c.id)),
      material,
      strategy,
    );
    if (!t) break;
    ids.push(t.id);
  }
  return testShift(ids, material);
}
export function makeCard(minutes, glass) {
  if (
    !Number.isInteger(minutes) ||
    minutes < 1 ||
    minutes > 16 ||
    typeof glass !== "boolean"
  )
    throw new Error("Use 1 to 16 minutes and choose a cargo type.");
  return { id: "made", minutes, glass };
}
function divide(crew, t) {
  const regular = [],
    specialist = [];
  for (const r of crew)
    (route(r, t) === "regular" ? regular : specialist).push(r);
  return { regular, specialist };
}
export function groups(rack) {
  const buckets = new Map();
  for (const r of rules) {
    const key = rack.map((t) => route(r, t)).join(",");
    const members = buckets.get(key) ?? [];
    members.push(r);
    buckets.set(key, members);
  }
  return [...buckets.values()];
}
export function solve(crew, rack) {
  if (crew.length <= 1) return { depth: 0, id: null };
  let depth = Infinity,
    id = null;
  for (const t of rack) {
    const { regular, specialist } = divide(crew, t);
    if (!regular.length || !specialist.length) continue;
    const rest = rack.filter((c) => c.id !== t.id),
      d =
        1 + Math.max(solve(regular, rest).depth, solve(specialist, rest).depth);
    if (d < depth) {
      depth = d;
      id = t.id;
    }
  }
  return { depth, id };
}
export function auditRack(card) {
  const rack = [...pool, makeCard(card.minutes, card.glass)],
    buckets = groups(rack),
    depth = solve(rules, rack).depth;
  if (!Number.isFinite(depth))
    return {
      depth,
      twins: buckets
        .filter((g) => g.length > 1)
        .map((group) => ({
          group,
          answers: rack.map((t) => ({ id: t.id, reply: route(group[0], t) })),
        })),
      paths: [],
    };
  const paths = rules.map((secret) => {
    let crew = rules,
      available = rack;
    const questions = [];
    while (crew.length > 1) {
      const { id } = solve(crew, available),
        t = available.find((x) => x.id === id),
        reply = route(secret, t);
      questions.push({ id, reply });
      crew = crew.filter((r) => route(r, t) === reply);
      available = available.filter((x) => x.id !== id);
    }
    return { secret, questions, survivor: crew[0] };
  });
  return { depth, twins: [], paths };
}
// The heron gives the answer with the hardest remaining identification task.
// All its answers are consistent with every rule still on its board.
export function duel(card, history) {
  const rack = [...pool, makeCard(card.minutes, card.glass)],
    turns = [];
  let crew = [...rules],
    available = rack;
  if (!Array.isArray(history) || history.length > 4)
    throw new Error("Four questions fit on this scroll.");
  for (const id of history) {
    const t = available.find((t) => t.id === id);
    if (!t || crew.length < 2) throw new Error("This question is unavailable.");
    available = available.filter((c) => c.id !== id);
    const parts = divide(crew, t);
    const outcomes = Object.entries(parts)
      .filter(([, g]) => g.length)
      .map(([reply, g]) => ({ reply, g, depth: solve(g, available).depth }));
    outcomes.sort((a, b) =>
      a.depth === b.depth ? b.g.length - a.g.length : b.depth - a.depth,
    );
    crew = outcomes[0].g;
    turns.push({ id, reply: outcomes[0].reply, left: crew.length });
  }
  return {
    turns,
    crew,
    available,
    status:
      crew.length === 1
        ? "identified"
        : turns.length === 4
          ? "spent"
          : "playing",
  };
}
if (typeof process !== "undefined" && process.argv?.[1]) {
  const { existsSync, realpathSync, readFileSync } = await import("node:fs");
  const { pathToFileURL } = await import("node:url");
  if (
    import.meta.main ||
    (existsSync(process.argv[1]) &&
      import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href)
  ) {
    try {
      if (!process.argv[2])
        throw new Error("Pass your komon-shift.json receipt.");
      const saved = JSON.parse(readFileSync(process.argv[2], "utf8"));
      const { isDeepStrictEqual } = await import("node:util");
      if (!isDeepStrictEqual(saved, testShift(saved.ids, saved.material)))
        throw new Error("The receipt differs from the replay.");
      console.log(
        "Verified all 24 dispatches, including " +
          saved.correct +
          " correct routes and " +
          saved.delivered +
          " deliveries.",
      );
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
