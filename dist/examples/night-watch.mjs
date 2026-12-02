// The two cats' itineraries are fixed. The dispatcher decides when each move starts.
export const jobs = [
  {
    id: "M1",
    cat: "Michi",
    from: "A",
    to: "B",
    name: "Carry the lantern to the bridge",
  },
  { id: "K0", cat: "Koko", from: "C", to: "C", name: "Read the plum manifest" },
  {
    id: "M2",
    cat: "Michi",
    from: "B",
    to: "D",
    name: "Wheel the cart into the bay",
  },
  { id: "K1", cat: "Koko", from: "C", to: "B", name: "Enter the bridge" },
  {
    id: "K2",
    cat: "Koko",
    from: "B",
    to: "A",
    name: "Deliver the plum parcel",
  },
  { id: "M3", cat: "Michi", from: "D", to: "B", name: "Bring the cart back" },
  { id: "M4", cat: "Michi", from: "B", to: "C", name: "Light the plum gate" },
];
export const standard = {
  scan: 4,
  cart: 6,
  bay: true,
  gate: true,
  barrier: false,
};
export function validConfig(c) {
  return (
    c &&
    ["scan", "cart"].every(
      (k) => Number.isInteger(c[k]) && c[k] >= 1 && c[k] <= 8,
    ) &&
    ["bay", "gate", "barrier"].every((k) => typeof c[k] === "boolean")
  );
}
export function requirements(c) {
  return {
    M1: [],
    K0: [],
    M2: c.barrier ? ["M1", "K0"] : ["M1"],
    K1: c.bay ? ["K0", "M2"] : ["K0"],
    K2: ["K1"],
    M3: c.gate ? ["M2", "K2"] : ["M2"],
    M4: ["M3", "K1"],
  };
}
// Finish every action due at a bell before considering newly ready work.
export function shift(c = standard) {
  if (!validConfig(c))
    throw new Error(
      "Choose durations of one to eight bells and three boolean wires.",
    );
  const deps = requirements(c),
    positions = { Michi: "A", Koko: "C" },
    done = new Set(),
    active = new Map(),
    frames = [];
  let bell = 0;
  for (;;) {
    const finished = [],
      started = [];
    let conflict = null;
    for (const job of jobs) {
      if (active.get(job.id) !== bell) continue;
      active.delete(job.id);
      done.add(job.id);
      finished.push(job.id);
      positions[job.cat] = job.to;
    }
    for (const job of jobs) {
      if (
        done.has(job.id) ||
        active.has(job.id) ||
        !deps[job.id].every((id) => done.has(id))
      )
        continue;
      const other = job.cat === "Koko" ? "Michi" : "Koko";
      const held = new Set([positions[other]]);
      for (const mover of jobs)
        if (mover.cat === other && active.has(mover.id)) held.add(mover.to);
      const tile = [job.from, job.to].find((t) => held.has(t));
      if (tile) {
        conflict = { job: job.id, tile, owner: other };
        break;
      }
      const duration = job.id === "K0" ? c.scan : job.id === "M2" ? c.cart : 1;
      active.set(job.id, bell + duration);
      started.push(job.id);
    }
    frames.push({
      bell,
      finished,
      started,
      running: [...active.keys()],
      positions: { ...positions },
      conflict,
    });
    if (conflict || done.size === jobs.length) return frames;
    if (!active.size) throw new Error("The itinerary has unreachable work.");
    bell = Math.min(...active.values());
  }
}
export function receipt(c, through) {
  const frames = shift(c);
  if (!Number.isInteger(through) || through < 0 || through >= frames.length)
    throw new Error("Unknown bell in replay.");
  return {
    format: "yomichi-night-watch/1",
    config: { ...c },
    frames: frames.slice(0, through + 1),
  };
}
