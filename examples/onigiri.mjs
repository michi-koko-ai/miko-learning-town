// The game's deterministic planning problem. All actions cost one turn.
export const stops = ["mill", "arch", "cafe"];
export const links = [
  ["mill", "arch"],
  ["arch", "mill"],
  ["arch", "cafe"],
  ["cafe", "arch"],
];
export const names = {
  mill: "Rice Mill",
  arch: "Red Arch",
  cafe: "Hillside Café",
  plum: "Plum",
  kelp: "Kelp",
};
export const orders = {
  first: {
    id: "Lunch bell",
    start: "mill",
    boxes: [{ id: "plum", from: "mill", to: "arch" }],
  },
  relay: {
    id: "Double lunch",
    start: "mill",
    boxes: [
      { id: "plum", from: "mill", to: "cafe" },
      { id: "kelp", from: "mill", to: "cafe" },
    ],
  },
};
export function validate(order) {
  if (
    !order ||
    !stops.includes(order.start) ||
    !Array.isArray(order.boxes) ||
    order.boxes.length < 1 ||
    order.boxes.length > 2 ||
    new Set(order.boxes.map((b) => b?.id)).size !== order.boxes.length ||
    order.boxes.some(
      (b) =>
        !b ||
        !["plum", "kelp"].includes(b.id) ||
        !stops.includes(b.from) ||
        !stops.includes(b.to),
    )
  )
    throw Error(
      "Choose a station and one or two distinct lunchboxes with registered stops.",
    );
}
export function initial(order) {
  validate(order);
  return [
    "at " + order.start,
    "empty",
    ...order.boxes.map((b) => "on-counter " + b.id + " " + b.from),
  ].sort();
}
const op = (verb, args, need, add, drop) => ({
  id: [verb, ...args].join(" "),
  verb,
  args,
  need,
  add,
  drop,
});
export function actions(order) {
  validate(order);
  const cards = links.map(([a, b]) =>
    op("ride", [a, b], ["at " + a], ["at " + b], ["at " + a]),
  );
  for (const { id, to } of order.boxes) {
    for (const stop of stops)
      cards.push(
        op(
          "lift",
          [id, stop],
          ["at " + stop, "on-counter " + id + " " + stop, "empty"],
          ["carrying " + id],
          ["on-counter " + id + " " + stop, "empty"],
        ),
      );
    cards.push(
      op(
        "serve",
        [id, to],
        ["at " + to, "carrying " + id],
        ["delivered " + id, "empty"],
        ["carrying " + id],
      ),
    );
  }
  return cards;
}
export function step(facts, act, relaxed = false) {
  const missing = act.need.filter((f) => !facts.includes(f)).sort();
  if (missing.length)
    return { ok: false, missing, facts: [...facts], added: [], removed: [] };
  const state = new Set(facts);
  if (!relaxed) for (const f of act.drop) state.delete(f);
  for (const f of act.add) state.add(f);
  return {
    ok: true,
    missing: [],
    facts: [...state].sort(),
    added: [...state].filter((f) => !facts.includes(f)).sort(),
    removed: facts.filter((f) => !state.has(f)).sort(),
  };
}
export const delivered = (order, facts) =>
  order.boxes.every((b) => facts.includes("delivered " + b.id));
// Breadth-first search gives a shortest plan here because every action costs one.
export function plan(order, facts = initial(order), relaxed = false) {
  const cards = actions(order),
    queue = [{ facts, path: [] }],
    seen = new Set([facts.slice().sort().join("|")]);
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    if (delivered(order, node.facts)) return node.path;
    for (const a of cards) {
      const next = step(node.facts, a, relaxed);
      if (!next.ok) continue;
      const key = next.facts.join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ facts: next.facts, path: [...node.path, a.id] });
    }
  }
  return null;
}
export const ghost = [
  "ride mill arch",
  "ride arch cafe",
  "lift plum mill",
  "lift kelp mill",
  "serve plum cafe",
  "serve kelp cafe",
];
export function replay(order, ids, relaxed = false) {
  let facts = initial(order);
  const cards = actions(order),
    frames = [];
  for (const id of ids) {
    const act = cards.find((a) => a.id === id);
    if (!act) throw Error("Unknown action: " + id);
    const frame = step(facts, act, relaxed);
    frames.push({ action: id, ...frame });
    facts = frame.facts;
    if (!frame.ok) break;
  }
  return frames;
}
export function asProblem(order) {
  validate(order);
  const init = [
    ...initial(order),
    ...links.map(([a, b]) => "rail " + a + " " + b),
    ...order.boxes.map((b) => "wants " + b.id + " " + b.to),
  ];
  const terms = (xs) => xs.map((x) => "(" + x + ")").join(" ");
  return (
    "(define (problem lunch-order) (:domain basket-line)\n (:objects mill arch cafe - stop " +
    order.boxes.map((b) => b.id).join(" ") +
    " - parcel)\n (:init " +
    terms(init) +
    ")\n (:goal (and " +
    terms(order.boxes.map((b) => "delivered " + b.id)) +
    ")))\n"
  );
}
export function label(id) {
  const [verb, a, b] = id.split(" ");
  return verb === "ride"
    ? "Ride to " + names[b]
    : verb === "lift"
      ? "Load " + names[a] + " at " + names[b]
      : "Serve " + names[a] + " at " + names[b];
}
export function describe(f) {
  const [v, a, b] = f.split(" ");
  if (v === "at") return "Michi at " + names[a];
  if (v === "empty") return "Basket empty";
  if (v === "carrying") return names[a] + " in basket";
  if (v === "delivered") return names[a] + " served";
  return names[a] + " on " + names[b] + " counter";
}
