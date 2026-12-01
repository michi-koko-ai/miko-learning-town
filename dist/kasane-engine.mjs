// Only bind() sees demonstrations. Watching the guards never writes a note.
export const bindings = {
  shared: "Shared ribbon",
  family: "Family notebook",
  layered: "Shared ribbon + family exceptions",
};
export const moves = { bell: "Ring the bell", fan: "Unfold the fan" };
export function recall(notes, family, cue) {
  for (const scope of [family, "town"]) {
    const note = notes.find((n) => n.scope === scope && n.cue === cue);
    if (note)
      return {
        move: note.move,
        source: scope === "town" ? "shared ribbon" : family + " note",
      };
  }
  return { move: "bell", source: "empty-book fallback" };
}
export function bind(notes, floor, mode) {
  if (!Object.hasOwn(bindings, mode)) throw Error("Unknown binding");
  const next = notes.map((n) => ({ ...n }));
  for (const { cue, move } of floor.lessons) {
    let scope = mode === "family" ? floor.id : "town";
    if (mode === "layered") {
      const shared = next.find((n) => n.scope === "town" && n.cue === cue);
      if (shared?.move === move) continue;
      if (shared) scope = floor.id;
    }
    const slot = next.find((n) => n.scope === scope && n.cue === cue);
    if (slot) slot.move = move;
    else next.push({ scope, cue, move });
  }
  return next;
}
export function watch(notes, floor) {
  return floor.watch.map(([name, cue]) => {
    const choice = recall(notes, floor.id, cue),
      expected = floor.rule[cue];
    return { name, cue, ...choice, expected, ok: choice.move === expected };
  });
}
export function journey(floors, order, plan) {
  const ordered = order.map((id) => floors.find((f) => f.id === id));
  if (
    ordered.some((f) => !f) ||
    new Set(order).size !== floors.length ||
    order.length !== floors.length ||
    plan.length > order.length
  )
    throw Error("Invalid route");
  let notes = [];
  const checkpoint = () =>
    ordered.map((f) => watch(notes, f).filter((p) => p.ok).length);
  const matrix = [checkpoint()];
  for (const [i, mode] of plan.entries()) {
    notes = bind(notes, ordered[i], mode);
    matrix.push(checkpoint());
  }
  const report = { order: [...order], plan: [...plan], matrix, notes };
  if (plan.length === order.length) {
    const n = order.length,
      last = matrix.at(-1),
      counts = ordered.map((f) => f.watch.length);
    const mean = (s) => s.reduce((a, b) => a + b, 0) / s.length;
    const old = last
      .slice(0, -1)
      .map((score, i) => (score - matrix[i + 1][i]) / counts[i]);
    const ahead = last
      .slice(1)
      .map((_, i) => (matrix[i + 1][i + 1] - matrix[0][i + 1]) / counts[i + 1]);
    report.metrics = {
      accuracy: mean(last.map((v, i) => v / counts[i])),
      backward: mean(old),
      forward: mean(ahead),
      old,
      ahead,
    };
  }
  return report;
}
export function routes(ids) {
  if (!ids.length) return [[]];
  return ids.flatMap((id) =>
    routes(ids.filter((x) => x !== id)).map((rest) => [id, ...rest]),
  );
}
