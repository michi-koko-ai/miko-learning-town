export function effect(op, n) {
  if (op.kind === "read") return [String(n), n];
  if (op.kind === "refill") return ["added", n + 1];
  return n > 0 ? ["bag", n - 1] : ["empty", 0];
}
export function check(p, ids) {
  let stock = p.start;
  const done = new Set();
  for (const id of ids) {
    const op = p.ops.find((o) => o.id === id);
    if (!op || done.has(id))
      return { reason: "That slip is already on the rail." };
    const before = p.ops.find((o) => o.end < op.call && !done.has(o.id));
    if (before)
      return {
        reason:
          before.id +
          " finished at " +
          before.end +
          " before " +
          op.id +
          " called at " +
          op.call +
          ". Place " +
          before.id +
          " first.",
      };
    const [out, next] = effect(op, stock);
    if (out !== op.out)
      return {
        reason:
          "With " +
          stock +
          " on the tray, " +
          op.id +
          " would return “" +
          out +
          "”. This slip actually says “" +
          op.out +
          "”.",
      };
    done.add(id);
    stock = next;
  }
  return { stock };
}
export function paths(p, ids = []) {
  const checked = check(p, ids);
  if (checked.reason) return [];
  if (ids.length === p.ops.length) return [ids];
  return p.ops
    .filter((o) => !ids.includes(o.id))
    .flatMap((o) => paths(p, [...ids, o.id]));
}
export function firstConflict(p, ids) {
  const checked = check(p, ids);
  if (checked.reason) return ids.join(" → ") + ". " + checked.reason;
  for (const op of p.ops) {
    if (!ids.includes(op.id)) {
      const reason = firstConflict(p, [...ids, op.id]);
      if (reason) return reason;
    }
  }
  return "";
}
