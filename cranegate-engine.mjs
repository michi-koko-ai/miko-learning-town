// Each cat gets one observation and one decision. A rejected write leaves
// enough state to try two recovery strategies on the same proposed action.
export const cats = ["Michi", "Koko"];
export const floors = [
  {
    title: "The last moon seat",
    room: "Ticket loft",
    kind: "seat",
    guard: "blind",
    problem:
      "Two passengers can read “one seat free” before either reservation reaches the desk.",
    goal: "Make both cats read first, then issue both tickets. Find the promise the desk can no longer keep.",
  },
  {
    title: "The stamped turnstile",
    room: "Moon platform",
    kind: "seat",
    guard: "resource",
    problem:
      "The second cat can carry a ticket slip that was true one bell ago.",
    goal: "Catch a stale proposal at the counter. Reread the seat and find a new plan for the passenger.",
  },
  {
    title: "The twin-lantern keeper",
    room: "Clocktower roof",
    kind: "lamps",
    guard: "resource",
    problem:
      "Each keeper may put one lantern to sleep if the other stays lit. The night train needs at least one light.",
    goal: "Catch the crane dimming both lamps, then build a gate that keeps the bridge lit in every two-cat turn order.",
  },
];
export function start(floor = 0, guard = floors[floor].guard) {
  return {
    floor,
    guard,
    rev: 1,
    seat: null,
    lights: [true, true],
    versions: [1, 1],
    workers: cats.map(() => ({ phase: "read", seen: null })),
    receipts: [],
    events: [],
    moves: [],
  };
}
const isSeat = (s) => floors[s.floor].kind === "seat";
function revision(s, i) {
  return isSeat(s) || s.guard === "bridge" ? s.rev : s.versions[i];
}
const snapshot = (s, i) => ({
  tag: revision(s, i),
  seat: s.seat,
  lights: [...s.lights],
});
const valid = (s, i, seen) =>
  isSeat(s) ? seen.seat === null : seen.lights[1 - i];
export const lamps = (s) => s.lights.filter(Boolean).length;
export const settled = (s) => s.workers.every((w) => w.phase === "done");
export const sound = (s) =>
  isSeat(s) ? s.receipts.length <= 1 : lamps(s) >= 1;
export const hasConflict = (s) => s.events.some((e) => e.code === 412);
export function move(s, i, action = "wind") {
  if (!Number.isInteger(i) || !s.workers[i]) return false;
  const w = s.workers[i],
    name = cats[i];
  if (
    w.phase === "done" ||
    (w.phase === "recover"
      ? !["replan", "retag"].includes(action)
      : action !== "wind")
  )
    return false;
  s.moves.push([i, action]);
  const event = (role, detail, code = null) =>
    s.events.push({ cat: i, role, detail, code });
  if (w.phase === "read") {
    w.seen = snapshot(s, i);
    w.phase = "act";
    event(
      "Read tool",
      isSeat(s)
        ? "Seat slip v" +
            w.seen.tag +
            " · " +
            (s.seat === null ? "free" : "held by " + cats[s.seat])
        : "Lantern slip v" + w.seen.tag + " · " + lamps(s) + " lit",
      200,
    );
    return true;
  }
  if (w.phase === "recover") {
    const fresh = snapshot(s, i);
    if (action === "replan") {
      w.seen = fresh;
      w.phase = "act";
      event(
        "Runtime → model",
        "Read again at v" +
          fresh.tag +
          ". Reconsider the request using the new observation.",
        200,
      );
      return true;
    }
    w.seen.tag = fresh.tag;
    event(
      "Harness",
      "Copied the new tag v" +
        fresh.tag +
        " onto the old plan. The decision still uses the earlier facts.",
    );
  }
  if (!valid(s, i, w.seen)) {
    w.phase = "done";
    event(
      "Model stops",
      isSeat(s)
        ? "The seat belongs to " + cats[w.seen.seat] + ". Join the waitlist."
        : "The other lantern is dark. Leave this one lit.",
    );
    return true;
  }
  if (s.guard !== "blind" && w.seen.tag !== revision(s, i)) {
    w.phase = "recover";
    event(
      "Write tool",
      "Slip v" +
        w.seen.tag +
        " conflicts with current v" +
        revision(s, i) +
        ". No change and no receipt.",
      412,
    );
    return true;
  }
  s.rev++;
  if (isSeat(s)) s.seat = i;
  else {
    s.lights[i] = false;
    s.versions[i]++;
  }
  s.receipts.push(name);
  w.phase = "done";
  event(
    "Write tool",
    isSeat(s)
      ? "Receipt for " + name + " · seat now v" + s.rev + "."
      : "Dim receipt for " + name + " · " + lamps(s) + " lit.",
    200,
  );
  return true;
}
export function restore(v) {
  const floor = Number.isInteger(v?.floor) && floors[v.floor] ? v.floor : 0;
  const guard =
    floor === 2 && v?.guard === "bridge" ? "bridge" : floors[floor].guard;
  const s = start(floor, guard);
  for (const step of Array.isArray(v?.moves) ? v.moves.slice(0, 12) : []) {
    if (!Array.isArray(step) || !move(s, step[0], step[1])) break;
  }
  return s;
}
export function trial(floor, guard, path, recovery = "replan") {
  const s = start(floor, guard);
  for (const i of path) move(s, i);
  for (const [i, w] of s.workers.entries())
    if (w.phase === "recover") {
      move(s, i, recovery);
      if (w.phase === "act") move(s, i);
    }
  return s;
}
// Choose the two positions of Michi's turns. Koko takes the others.
export const orders = [];
for (let a = 0; a < 3; a++)
  for (let b = a + 1; b < 4; b++)
    orders.push(
      Array.from({ length: 4 }, (_, i) => (i === a || i === b ? 0 : 1)),
    );
export function checkAll(floor, guard, recovery) {
  return orders.map((path) => ({
    path,
    run: trial(floor, guard, path, recovery),
  }));
}
