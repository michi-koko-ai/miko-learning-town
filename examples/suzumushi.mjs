export const guests = ["plum", "peach", "ink"];
export const gates = [
  "East Gate",
  "West Bridge",
  "Tea Steps",
  "Pearl Dock",
  "Lamp Row",
];
export const ribbons = {
  plum: ["plum"],
  peach: ["peach"],
  both: ["plum", "peach"],
  quiet: [],
};
export const winds = ["festival", "river", "hill"];
export const presets = [
  { wind: "festival", ribbon: "plum", catalog: true, gap: false },
  { wind: "river", ribbon: "both", catalog: true, gap: true },
  { wind: "hill", ribbon: "peach", catalog: false, gap: false },
];
export function key(c) {
  return [c.wind, c.ribbon, +c.catalog, +c.gap].join("/");
}
export function validConfig(c) {
  return (
    c &&
    winds.includes(c.wind) &&
    Object.hasOwn(ribbons, c.ribbon) &&
    typeof c.catalog === "boolean" &&
    typeof c.gap === "boolean"
  );
}
export function sameSet(a, b) {
  return (
    Array.isArray(a) &&
    a.length === b.length &&
    new Set(a).size === a.length &&
    a.every((x) => b.includes(x))
  );
}
export function desk(s, actions) {
  const known = new Set(s.firstCatalog),
    read = {},
    receipts = {};
  let listed = false;
  if (!Array.isArray(actions) || actions.length > 8) return null;
  for (const act of actions) {
    if (
      !Array.isArray(act) ||
      Object.keys(receipts).length === s.newCatalog.length
    )
      return null;
    const [cmd, g, place] = act;
    if (cmd === "list" && act.length === 1 && !listed) {
      listed = true;
      for (const name of s.newCatalog) known.add(name);
    } else if (
      cmd === "read" &&
      act.length === 2 &&
      known.has(g) &&
      !Object.hasOwn(read, g)
    ) {
      read[g] = s.evening[g];
    } else if (
      cmd === "deliver" &&
      act.length === 3 &&
      Object.hasOwn(read, g) &&
      !Object.hasOwn(receipts, g) &&
      read[g] === place
    ) {
      receipts[g] = place;
    } else return null;
  }
  return {
    known: [...known],
    read,
    receipts,
    listed,
    done: Object.keys(receipts).length === s.newCatalog.length,
  };
}
export function fresh(config) {
  return {
    config: { ...config },
    started: false,
    listed: false,
    morning: [],
    evening: false,
    retied: false,
    selected: null,
    prediction: null,
    actions: [],
    gate: null,
  };
}
export function validRoute(book, r, floor) {
  if (
    !r ||
    !validConfig(r.config) ||
    (floor < 2 && key(r.config) !== key(presets[floor]))
  )
    return false;
  const s = book[key(r.config)],
    d = s && desk(s, r.actions);
  if (
    !d ||
    !["started", "listed", "evening", "retied"].every(
      (x) => typeof r[x] === "boolean",
    ) ||
    !Array.isArray(r.morning) ||
    !sameSet(r.morning, [...new Set(r.morning)]) ||
    !r.morning.every((x) => s.firstCatalog.includes(x))
  )
    return false;
  if (
    (r.listed && !r.started) ||
    (r.morning.length && !r.listed) ||
    (r.evening && !r.morning.length) ||
    (r.retied && (!r.evening || !r.config.gap))
  )
    return false;
  if (
    r.prediction !== null &&
    (!r.evening ||
      (r.config.gap && !r.retied) ||
      !sameSet(r.prediction, s.heard))
  )
    return false;
  if (
    (r.actions.length && r.prediction === null) ||
    (r.gate !== null && !gates.includes(r.gate))
  )
    return false;
  return r.selected === null || (r.listed && d.known.includes(r.selected));
}
export function validRecord(book, r) {
  if (!r || !validConfig(r.config)) return false;
  const s = book[key(r.config)],
    d = s && desk(s, r.actions);
  return (
    d?.done &&
    sameSet(r.prediction, s.heard) &&
    r.receipts &&
    sameSet(Object.keys(r.receipts), s.newCatalog) &&
    s.newCatalog.every((g) => r.receipts[g] === d.receipts[g])
  );
}
export function freshState() {
  return { floor: 0, active: presets.map(fresh), records: [] };
}
export function unlocked(records) {
  if (!records.some((r) => key(r.config) === key(presets[0]))) return 0;
  return records.some((r) => key(r.config) === key(presets[1])) ? 2 : 1;
}
export function restore(book, saved) {
  const state = freshState();
  for (const r of Array.isArray(saved?.records) ? saved.records : []) {
    if (
      validRecord(book, r) &&
      !state.records.some((x) => key(x.config) === key(r.config))
    )
      state.records.push(r);
  }
  state.floor =
    Number.isInteger(saved?.floor) && saved.floor >= 0
      ? Math.min(saved.floor, unlocked(state.records))
      : 0;
  state.active = presets.map((p, i) =>
    validRoute(book, saved?.active?.[i], i) ? saved.active[i] : fresh(p),
  );
  return state;
}
