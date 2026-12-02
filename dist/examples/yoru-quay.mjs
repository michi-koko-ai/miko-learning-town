// Dijkstra–Scholten teaching model. Each fresh task has one original work message.
export const counters = ["bell", "michi", "koko"];
export const names = {
  bell: "Bell keeper",
  michi: "Michi’s shrine",
  koko: "Koko’s mill",
};
export const tasks = {
  start: { title: "Open the night shift", worker: "bell", from: null },
  shrine: { title: "Light the shrine", worker: "michi", from: "bell" },
  mill: { title: "Light the mill", worker: "koko", from: "bell" },
  bridge: { title: "Check the bridge", worker: "koko", from: "michi" },
  ferry: { title: "Check the ferry", worker: "michi", from: "koko" },
};
const branches = {
  start: ["shrine", "mill"],
  shrine: ["bridge"],
  mill: ["ferry"],
  bridge: [],
  ferry: [],
};
export const note = (kind, id) => kind + "-" + id;
export function parse(key) {
  if (typeof key !== "string") throw Error("Choose a quay move");
  const [kind, id, ...rest] = key.split("-");
  if (
    rest.length ||
    !["run", "work", "ack"].includes(kind) ||
    !Object.hasOwn(tasks, id)
  )
    throw Error("Unknown quay move");
  if (kind !== "run" && id === "start")
    throw Error("Opening the shift is local");
  return { kind, id };
}
export function ends(key) {
  const { kind, id } = parse(key),
    { from, worker } = tasks[id];
  return kind === "ack"
    ? [worker, from]
    : kind === "work"
      ? [from, worker]
      : [worker, worker];
}
export function describe(key) {
  const { kind, id } = parse(key),
    t = tasks[id],
    [from, to] = ends(key);
  return kind === "run"
    ? names[to] + " · " + t.title
    : (kind === "work" ? "Work crane" : "Return ribbon") +
        " · " +
        id +
        " · " +
        names[from] +
        " → " +
        names[to];
}
export function newCounter(name) {
  return { jobs: name === "bell" ? ["start"] : [], owed: [], parent: null };
}
export function start() {
  return {
    desks: Object.fromEntries(counters.map((n) => [n, newCounter(n)])),
    river: [],
  };
}
function remove(list, id) {
  const i = list.indexOf(id);
  if (i < 0) throw Error("That ticket is no longer here");
  list.splice(i, 1);
}
export function applyAt(name, previous, key, chapter = "cross") {
  if (!["single", "cross"].includes(chapter))
    throw Error("Unknown night shift");
  const { kind, id } = parse(key),
    dst = ends(key)[1];
  if (dst !== name) throw Error("Ticket addressed to another counter");
  const desk = {
      jobs: [...previous.jobs],
      owed: [...previous.owed],
      parent: previous.parent,
    },
    sent = [];
  if (kind === "run") {
    remove(desk.jobs, id);
    const children =
      chapter === "single" ? (id === "start" ? ["shrine"] : []) : branches[id];
    for (const child of children) {
      desk.owed.push(child);
      sent.push(note("work", child));
    }
  } else if (kind === "work") {
    desk.jobs.push(id);
    if (name !== "bell" && desk.parent === null) desk.parent = id;
    else sent.push(note("ack", id));
  } else remove(desk.owed, id);
  if (
    desk.parent !== null &&
    desk.jobs.length === 0 &&
    desk.owed.length === 0
  ) {
    sent.push(note("ack", desk.parent));
    desk.parent = null;
  }
  return { desk, sent };
}
export function moves(s) {
  return [
    ...counters.flatMap((n) => s.desks[n].jobs.map((t) => note("run", t))),
    ...s.river,
  ];
}
export function advance(s, key, chapter = "cross") {
  const { kind } = parse(key),
    dst = ends(key)[1],
    river = [...s.river];
  if (kind !== "run") remove(river, key);
  const { desk, sent } = applyAt(dst, s.desks[dst], key, chapter);
  return { desks: { ...s.desks, [dst]: desk }, river: river.concat(sent) };
}
export const emptyDesks = (s) =>
  counters.every((n) => s.desks[n].jobs.length === 0);
export const quiet = (s) =>
  emptyDesks(s) && s.river.every((k) => parse(k).kind !== "work");
export const canRing = (desk) =>
  desk.jobs.length === 0 && desk.owed.length === 0;
export const policies = {
  keeper: {
    label: "Keeper’s desk is empty",
    accept: (s) => s.desks.bell.jobs.length === 0,
  },
  desks: { label: "Every desk is empty", accept: emptyDesks },
  ribbons: {
    label: "Keeper idle, all ribbons returned",
    accept: (s) => canRing(s.desks.bell),
  },
};
export const crossed = ["run-start", "work-shrine", "work-mill", "run-shrine"];
export const quietRoute = [
  ...crossed,
  "work-bridge",
  "run-mill",
  "run-bridge",
  "work-ferry",
  "run-ferry",
];
export const returnRoute = [
  "ack-bridge",
  "ack-ferry",
  "ack-shrine",
  "ack-mill",
];
export const rejoinRoute = [
  "run-start",
  "work-shrine",
  "run-shrine",
  "work-bridge",
  "run-bridge",
  "ack-bridge",
  "ack-shrine",
  "work-mill",
  "run-mill",
  "work-ferry",
  "run-ferry",
  "ack-ferry",
  "ack-mill",
];
export const replay = (keys, chapter = "cross") =>
  keys.reduce((s, k) => advance(s, k, chapter), start());
export function canonical(s) {
  return JSON.stringify([
    counters.map((n) => {
      const d = s.desks[n];
      return [[...d.jobs].sort(), [...d.owed].sort(), d.parent];
    }),
    [...s.river].sort(),
  ]);
}
export function explore(chapter = "cross") {
  const records = new Map(),
    pending = [{ s: start(), path: [] }];
  const rules = Object.fromEntries(
    Object.keys(policies).map((k) => [
      k,
      { early: 0, waiting: 0, witness: null },
    ]),
  );
  let terminal = 0,
    idleWithWork = 0;
  for (let i = 0; i < pending.length; i++) {
    const { s, path } = pending[i],
      key = canonical(s);
    if (records.has(key)) continue;
    const next = moves(s),
      isQuiet = quiet(s);
    if (!next.length) terminal++;
    if (emptyDesks(s) && !isQuiet) idleWithWork++;
    for (const [name, rule] of Object.entries(policies)) {
      const pass = rule.accept(s);
      if (pass && !isQuiet) {
        rules[name].early++;
        rules[name].witness ??= path;
      }
      if (!pass && isQuiet) rules[name].waiting++;
    }
    const children = next.map((k) => {
      const child = advance(s, k, chapter);
      pending.push({ s: child, path: path.concat(k) });
      return canonical(child);
    });
    records.set(key, children);
  }
  const counts = new Map();
  function schedules(key) {
    if (counts.has(key)) return counts.get(key);
    const next = records.get(key),
      sum = next.length ? next.reduce((v, k) => v + schedules(k), 0) : 1;
    counts.set(key, sum);
    return sum;
  }
  return {
    states: records.size,
    schedules: schedules(canonical(start())),
    terminal,
    idleWithWork,
    rules,
  };
}

// A separate delivery-fault drill. The outbox retains a copy of each emitted ribbon.
export const ribbonsOnFile = ["N7/mill", "N8/mill"];
export function rainDrill() {
  return { due: "N8/mill", applied: [], couriers: [], last: null };
}
export function resend(drill, id) {
  if (!ribbonsOnFile.includes(id))
    throw Error("Choose a ribbon retained by the mill");
  return { ...drill, couriers: [...drill.couriers, id, id] };
}
export function receiveCopy(drill) {
  if (!drill.couriers.length) throw Error("No ribbon is crossing");
  const [id, ...couriers] = drill.couriers;
  if (drill.applied.includes(id))
    return { ...drill, couriers, last: "duplicate" };
  if (drill.due !== id) return { ...drill, couriers, last: "other night" };
  return {
    due: null,
    applied: [...drill.applied, id],
    couriers,
    last: "applied",
  };
}
