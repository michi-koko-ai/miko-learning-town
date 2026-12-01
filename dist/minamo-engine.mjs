// Eight strokes and discounts in tenths let every return use exact integer units.
export const unit = 100_000_000;
export const docks = [
  "Parcel pier",
  "Firefly arch",
  "Willow bridge",
  "Tea house",
];
export const objectives = {
  base: "Delivery",
  ring: "Arch bonus",
  shaped: "Guiding light",
};
export const standard = {
  start: 0,
  horizon: 6,
  discount: 10,
  bonus: 14,
  terminal: "clear",
};
export function valid(c) {
  return (
    c &&
    [0, 1].includes(c.start) &&
    [4, 6, 8].includes(c.horizon) &&
    [8, 9, 10].includes(c.discount) &&
    [0, 4, 14].includes(c.bonus) &&
    ["clear", "carry"].includes(c.terminal)
  );
}
function weight(c, time) {
  return c.discount ** time * 10 ** (8 - time);
}
export function row(c, moves = "") {
  let pos = c.start,
    base = 0,
    ring = 0,
    shaped = 0;
  const slips = [];
  for (const direction of moves) {
    const t = slips.length,
      from = pos;
    if (
      (direction !== "E" && direction !== "W") ||
      from === 3 ||
      t === c.horizon
    )
      return null;
    pos += direction === "E" ? 1 : -1;
    if (pos < 0 || pos > 3) return null;
    const finished = pos === 3,
      ended = finished || t + 1 === c.horizon;
    const prior = from - 3,
      after = ended && c.terminal === "clear" ? 0 : pos - 3;
    const fare = finished ? 9 : -1,
      arch = pos === 1 ? c.bonus : 0;
    const w = weight(c, t),
      next = weight(c, t + 1);
    base += fare * w;
    ring += (fare + arch) * w;
    shaped += fare * w + next * after - w * prior;
    slips.push({
      from,
      pos,
      move: direction,
      fare,
      arch,
      prior,
      after,
      lightTenths: c.discount * after - 10 * prior,
    });
  }
  return {
    moves,
    pos,
    won: pos === 3,
    ended: pos === 3 || moves.length === c.horizon,
    base,
    ring,
    shaped,
    slips,
  };
}
function routes(c, moves, rows) {
  const r = row(c, moves);
  if (!r) return;
  if (r.ended) {
    rows.push(r);
    return;
  }
  // Paddle west first to give ties a reproducible replay.
  routes(c, moves + "W", rows);
  routes(c, moves + "E", rows);
}
export function regatta(c) {
  if (!valid(c)) throw new RangeError("Unknown river settings");
  const rows = [];
  routes(c, "", rows);
  const best = {};
  for (const k of Object.keys(objectives)) {
    const top = Math.max(...rows.map((r) => r[k]));
    best[k] = {
      points: top,
      moves: rows.filter((r) => r[k] === top).map((r) => r.moves),
    };
  }
  let changed = 0,
    witness = null,
    min = Infinity,
    max = -Infinity;
  rows.forEach((a, i) => {
    const offset = a.shaped - a.base;
    min = Math.min(min, offset);
    max = Math.max(max, offset);
    for (const b of rows.slice(i + 1)) {
      if (Math.sign(a.base - b.base) !== Math.sign(a.shaped - b.shaped)) {
        changed++;
        witness ??= [a.moves, b.moves];
      }
    }
  });
  return { rows, best, min, max, changed, witness };
}
export function points(value) {
  return String(Number((value / unit).toFixed(8)));
}
