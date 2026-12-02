// A lantern bit records an island. A bridge bit records one directed crossing.
export const names = ["Bakery", "Reed", "Plum", "Bell", "Pond", "Pier"];
export const bridges = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [3, 4],
  [4, 3],
  [4, 5],
];
export const places = [
  [13, 53],
  [34, 28],
  [32, 82],
  [52, 55],
  [78, 50],
  [90, 76],
];
export const all = 127;
export const walks = [127, 123, 115];
export const labs = [
  {
    after: 63,
    lenses: ["old", "neighbor"],
    witness: 5,
    title: "The missing last plank",
    brief:
      "Raise only Pond → Pier. Read Yesterday and Neighbors. Tap the island that yesterday’s promise wrongly keeps lit.",
  },
  {
    after: 115,
    lenses: ["neighbor", "root"],
    witness: 3,
    title: "The plover’s circular sign",
    brief:
      "Raise both bridges into Bell from Reed and Plum. Read Neighbors and From bakery. Tap the island that Pond’s return sign still lights by mistake.",
  },
  {
    after: 123,
    lenses: ["root"],
    witness: 2,
    title: "One honest detour",
    brief:
      "Raise only Reed → Bell. Start the lights from the bakery. Tap the feeder island that still proves Bell can be reached.",
  },
];
export const jobs = [
  {
    before: 127,
    after: 123,
    target: 5,
    title: "Save the pier delivery",
    brief:
      "Reed → Bell rises. A second entrance may still carry Koko’s parcel.",
  },
  {
    before: 123,
    after: 115,
    target: 5,
    title: "Dispel the looping lights",
    brief:
      "The other entrance into Bell rises. Listen to the signs, then test which islands still have a route.",
  },
  {
    before: 123,
    after: 121,
    target: 1,
    title: "Keep the reed order",
    brief:
      "The Bakery → Plum bridge rises while Reed → Bell is already up. A guest at Reed is waiting. Which lamps actually matter to this order?",
  },
];
export const has = (mask, i) => Boolean(mask & (1 << i));
export const maskOf = (ids) => ids.reduce((m, i) => m | (1 << i), 0);
export const idsOf = (mask) =>
  names.map((_, i) => i).filter((i) => has(mask, i));
export const bridgeName = (i) => bridges[i].map((n) => names[n]).join(" → ");
export const neighbors = (lit, open) =>
  bridges.reduce(
    (dest, [from, to], i) =>
      has(open, i) && has(lit, from) ? dest | (1 << to) : dest,
    0,
  );
export function flood(seeds, open) {
  let lit = seeds,
    front = seeds;
  const waves = [];
  while (front) {
    waves.push(front);
    front = neighbors(front, open) & ~lit;
    lit |= front;
  }
  return { lit, waves };
}
export function inspect(before, after) {
  const old = flood(1, before).lit,
    root = flood(1, after).lit;
  let neighbor = old;
  while (true) {
    const remaining = 1 | neighbors(neighbor, after);
    if (remaining === neighbor) break;
    neighbor = remaining;
  }
  const suspect = flood(neighbors(old, before & ~after), before);
  return {
    old,
    neighbor,
    root,
    suspect: suspect.lit,
    waves: suspect.waves,
    survivors: (old & ~suspect.lit) | 1,
  };
}
export const canCross = (from, to, open) =>
  bridges.some(([a, b], i) => from === a && to === b && has(open, i));
export const validMap = (mask) =>
  Number.isInteger(mask) && mask >= 0 && mask <= 127;
export const validIsland = (i) =>
  Number.isInteger(i) && i >= 0 && i < names.length;
export const tool = (lit, target) => (has(lit, target) ? "dispatch" : "hold");
export function validTask(j) {
  return (
    j &&
    validMap(j.before) &&
    validMap(j.after) &&
    (j.before & j.after) === j.after &&
    validIsland(j.target)
  );
}
export function goodTrail(trail, open) {
  return (
    Array.isArray(trail) &&
    trail.length > 0 &&
    trail[0] === 0 &&
    trail.every(
      (x, i) => validIsland(x) && (i === 0 || canCross(trail[i - 1], x, open)),
    )
  );
}
export function goodWalk(record, i) {
  const open = walks[i];
  if (!record || !goodTrail(record.trail, open)) return false;
  const decision = tool(flood(1, open).lit, 5);
  return (
    record.tool === decision &&
    (decision === "hold" || record.trail.at(-1) === 5)
  );
}
export function goodLab(r, i) {
  const lab = labs[i];
  return !!(
    r &&
    lab &&
    r.after === lab.after &&
    r.witness === lab.witness &&
    Array.isArray(r.lenses) &&
    r.lenses.every((x) => ["old", "neighbor", "root"].includes(x)) &&
    lab.lenses.every((x) => r.lenses.includes(x))
  );
}
export function relight(survivors, sequence, after) {
  let lit = survivors;
  if (!Array.isArray(sequence)) return null;
  for (const i of sequence) {
    if (!validIsland(i) || has(lit, i) || !has(neighbors(lit, after), i))
      return null;
    lit |= 1 << i;
  }
  return lit;
}
export function goodRepair(r, job) {
  if (!validTask(r)) return false;
  if (job && ["before", "after", "target"].some((k) => r[k] !== job[k]))
    return false;
  const s = inspect(r.before, r.after);
  return (
    r.suspect === s.suspect &&
    relight(s.survivors, r.relit, r.after) === s.root &&
    r.tool === tool(s.root, r.target)
  );
}
export function goodTrip(trip, r) {
  if (!goodRepair(r) || !trip || !goodTrail(trip.trail, r.after)) return false;
  return (
    trip.tool === r.tool &&
    (trip.tool === "hold" || trip.trail.at(-1) === r.target)
  );
}
export function journalOk(j) {
  return (
    j?.format === "chidori-tides-1" &&
    [
      ["walks", walks, goodWalk],
      ["labs", labs, goodLab],
      ["repairs", jobs, (r, i) => goodRepair(r, jobs[i])],
    ].every(
      ([k, list, ok]) =>
        Array.isArray(j[k]) && j[k].length === list.length && j[k].every(ok),
    ) &&
    (j.studio == null || goodRepair(j.studio)) &&
    (j.trip == null || goodTrip(j.trip, j.studio))
  );
}
