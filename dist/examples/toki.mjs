// The complete teaching trace has two workers and two matched messages.
export const desks = { M: "Michi", K: "Koko" };
export const events = [
  { id: "M1", text: "Read the two-coin ticket", time: 601 },
  { id: "K1", text: "Light the oven", time: 602 },
  { id: "M2", text: "Mail tray question Q17", time: 602 },
  { id: "K2", text: "Open question Q17", time: 603 },
  { id: "K3", text: "Mail stock slip S17", time: 604 },
  { id: "M3", text: "Open stock slip S17", time: 606 },
  { id: "M4", text: "Offer the two-coin bun", time: 607 },
];
export const mail = [
  { id: "Q17", from: "M2", to: "K2" },
  { id: "S17", from: "K3", to: "M3" },
];
const ids = events.map((e) => e.id);
export const masks = ["none", "Q17", "S17"];
export const offsets = [-6, 0, 6];
export function dependencies(mask = "none") {
  if (!masks.includes(mask)) throw new Error("Unknown trace view");
  const edges = Object.fromEntries(ids.map((id) => [id, []]));
  for (const desk of Object.keys(desks)) {
    const row = ids.filter((id) => id[0] === desk);
    for (let i = 1; i < row.length; i++) edges[row[i]].push(row[i - 1]);
  }
  for (const m of mail) if (m.id !== mask) edges[m.to].push(m.from);
  return edges;
}
export function path(from, to, mask = "none") {
  const edges = dependencies(mask);
  if (!edges[from] || !edges[to]) throw new Error("Unknown stamp");
  const queue = [[to]],
    seen = new Set([to]);
  for (const trail of queue) {
    const head = trail[0];
    if (head === from) return trail;
    for (const id of edges[head])
      if (!seen.has(id)) {
        queue.push([id, ...trail]);
        seen.add(id);
      }
  }
  return [];
}
export function relation(left, right, mask = "none") {
  if (left === right) throw new Error("Choose two different stamps");
  if (path(left, right, mask).length) return "before";
  if (path(right, left, mask).length) return "after";
  return mask === "none" ? "concurrent" : "unknown";
}
export function vectors() {
  const clocks = {},
    edges = dependencies();
  for (const id of ids) {
    const vector = [0, 1].map((i) =>
      Math.max(0, ...edges[id].map((p) => clocks[p][i])),
    );
    vector[id[0] === "M" ? 0 : 1]++;
    clocks[id] = vector;
  }
  return clocks;
}
export function stamp(order, id) {
  const required = dependencies()[id];
  if (!ids.includes(id) || order.includes(id)) return false;
  return required.every((p) => order.includes(p));
}
export function wall(event, offset = -6) {
  const minutes = event.time + (event.id[0] === "K" ? offset : 0);
  return (
    String(Math.floor(minutes / 60)).padStart(2, "0") +
    ":" +
    String(minutes % 60).padStart(2, "0")
  );
}
export const challenges = [
  {
    left: "M2",
    right: "K2",
    mask: "none",
    question:
      "The opening stamp says 09:57. The sending stamp says 10:02. Which action came first?",
  },
  {
    left: "K1",
    right: "M2",
    mask: "none",
    question:
      "Did lighting the oven and mailing the question have to happen in one order? Both workers’ logs and message pairs are present.",
  },
  {
    left: "M4",
    right: "K2",
    mask: "none",
    question:
      "Follow the question through the stock reply. Could the final offer have preceded opening the question?",
  },
  {
    left: "M2",
    right: "K2",
    mask: "Q17",
    question:
      "The collector lost the question’s matching seal. Using only these surviving records, what order can you establish?",
  },
];
export function validOrder(order) {
  if (!Array.isArray(order) || order.length > ids.length) return false;
  return order.every((id, i) => stamp(order.slice(0, i), id));
}
