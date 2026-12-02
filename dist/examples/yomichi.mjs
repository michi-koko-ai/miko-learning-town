// The bridge is a four-vertex graph. Waiting consumes one bell.
export const neighbors = { A: ["B"], B: ["A", "C", "D"], C: ["B"], D: ["B"] };
export const places = {
  A: "Amber gate",
  B: "Bridge",
  C: "Plum gate",
  D: "Lantern bay",
};
export const cats = ["Michi", "Koko"];
export const floors = [
  {
    name: "The sleepy lookout",
    start: ["A", "D"],
    goals: ["C", "B"],
    closed: [],
    limit: 4,
    prize: "Little wick",
  },
  {
    name: "The mirror spirit",
    start: ["A", "C"],
    goals: ["C", "A"],
    closed: [],
    limit: 6,
    prize: "Mirror shard",
  },
  {
    name: "The lantern keeper",
    start: ["A", "C"],
    goals: ["C", "A"],
    closed: [2],
    limit: 7,
    prize: "Twin lanterns",
  },
];
const at = (path, t) => path[Math.min(t, path.length - 1)];

export function conflict(before, after, bell) {
  if (after[0] === after[1]) return { kind: "tile", bell, tile: after[0] };
  if (after[0] === before[1] && after[1] === before[0])
    return { kind: "swap", bell, from: [...before], to: [...after] };
  return null;
}
export function step(spec, before, after, bell) {
  if (bell > spec.limit) return { kind: "timeout", bell };
  for (let i = 0; i < 2; i++) {
    const from = before[i],
      to = after[i];
    if (from === spec.goals[i] && from !== to)
      return { kind: "home", cat: i, bell };
    if (from !== to && !neighbors[from]?.includes(to))
      return { kind: "jump", cat: i, bell };
    if (to === "D" && spec.closed.includes(bell))
      return { kind: "shutter", cat: i, bell };
  }
  return conflict(before, after, bell);
}
export function firstConflict(paths) {
  for (let t = 1; t < Math.max(...paths.map((p) => p.length)); t++) {
    const hit = conflict(
      paths.map((p) => at(p, t - 1)),
      paths.map((p) => at(p, t)),
      t,
    );
    if (hit) return hit;
  }
  return null;
}
export function split(hit) {
  return cats.map((_, cat) =>
    hit.kind === "tile"
      ? { cat, bell: hit.bell, to: hit.tile }
      : { cat, bell: hit.bell, from: hit.from[cat], to: hit.to[cat] },
  );
}
function denied(rule, cat, from, to, t) {
  return (
    rule.cat === cat &&
    rule.bell === t &&
    rule.to === to &&
    (!rule.from || rule.from === from)
  );
}
// Breadth-first search in (tile, bell). The goal is occupied after check-in.
function solo(spec, cat, rules) {
  const start = spec.start[cat],
    goal = spec.goals[cat];
  const seen = new Set(["0/" + start]),
    frontier = [[start]];
  for (let n = 0; n < frontier.length; n++) {
    const path = frontier[n],
      from = path.at(-1),
      t = path.length - 1;
    if (from === goal) {
      const futureBlocked =
        rules.some((r) => r.bell > t && denied(r, cat, goal, goal, r.bell)) ||
        (goal === "D" && spec.closed.some((b) => b > t && b <= spec.limit));
      if (!futureBlocked) return path;
      continue;
    }
    if (t >= spec.limit) continue;
    for (const to of [...neighbors[from], from]) {
      const next = t + 1,
        key = next + "/" + to;
      if (
        seen.has(key) ||
        (to === "D" && spec.closed.includes(next)) ||
        rules.some((r) => denied(r, cat, from, to, next))
      )
        continue;
      seen.add(key);
      frontier.push([...path, to]);
    }
  }
  return null;
}
export function cost(paths) {
  return paths.reduce((sum, path) => sum + path.length - 1, 0);
}
export function makespan(paths) {
  return Math.max(...paths.map((path) => path.length - 1));
}
export function jointTimeline(paths) {
  return Array.from({ length: makespan(paths) + 1 }, (_, t) =>
    paths.map((p) => at(p, t)),
  );
}
// Fix the first cat's entire shortest route. Reserve vertices and reverse edges for the second.
export function priorityPlan(spec, first) {
  const lead = solo(spec, first, []),
    follower = 1 - first,
    paths = [null, null];
  if (!lead) return paths;
  paths[first] = lead;
  const reservations = [];
  for (let t = 1; t <= spec.limit; t++) {
    const from = at(lead, t - 1),
      to = at(lead, t);
    reservations.push({ cat: follower, bell: t, to });
    if (from !== to)
      reservations.push({ cat: follower, bell: t, from: to, to: from });
  }
  paths[follower] = solo(spec, follower, reservations);
  return paths;
}
// Standard two-way conflict splitting. The board specifies a finite horizon.
export function search(spec) {
  const paths = cats.map((_, i) => solo(spec, i, []));
  const explored = [];
  if (paths.some((p) => !p)) return { explored, solution: null };
  const open = [{ id: 0, rules: [], paths }],
    seen = new Set([""]);
  let nextId = 1;
  while (open.length) {
    open.sort((a, b) => cost(a.paths) - cost(b.paths) || a.id - b.id);
    const node = open.shift();
    node.hit = firstConflict(node.paths);
    node.children = [];
    explored.push(node);
    if (!node.hit) return { explored, solution: node.paths };
    for (const rule of split(node.hit)) {
      const rules = [...node.rules, rule];
      const key = rules
        .map((r) => [r.cat, r.bell, r.from || "", r.to].join("/"))
        .sort()
        .join("|");
      const child = { rule, id: null, path: null };
      node.children.push(child);
      if (seen.has(key)) continue;
      seen.add(key);
      child.path = solo(spec, rule.cat, rules);
      if (!child.path) continue;
      const plans = node.paths.slice();
      plans[rule.cat] = child.path;
      child.id = nextId++;
      open.push({ id: child.id, rules, paths: plans });
    }
  }
  return { explored, solution: null };
}
// The lantern hint searches joint positions for a route with the fewest remaining bells.
export function hint(spec, positions, bell) {
  const initial = [positions],
    queue = [initial],
    visited = new Set([bell + "/" + positions.join("")]);
  for (let i = 0; i < queue.length; i++) {
    const history = queue[i],
      current = history.at(-1),
      t = bell + history.length - 1;
    if (current.every((v, cat) => v === spec.goals[cat])) return history;
    if (t >= spec.limit) continue;
    for (const x of [...neighbors[current[0]], current[0]])
      for (const y of [...neighbors[current[1]], current[1]]) {
        const dest = [x, y],
          key = t + 1 + "/" + dest.join("");
        if (visited.has(key) || step(spec, current, dest, t + 1)) continue;
        visited.add(key);
        queue.push([...history, dest]);
      }
  }
  return null;
}
export function inspect(spec, history) {
  if (
    !Array.isArray(history) ||
    !history.length ||
    history.length > spec.limit + 1 ||
    history.some(
      (row) =>
        !Array.isArray(row) ||
        row.length !== 2 ||
        row.some((t) => !Object.hasOwn(places, t)),
    ) ||
    history[0].some((t, i) => t !== spec.start[i])
  )
    return { ok: false, reason: "history" };
  for (let t = 1; t < history.length; t++) {
    const invalid = step(spec, history[t - 1], history[t], t);
    if (invalid) return { ok: false, reason: invalid.kind, bell: t };
  }
  const arrivals = spec.goals.map((g, i) =>
    history.findIndex((row) => row[i] === g),
  );
  const done = arrivals.every((t) => t >= 0);
  return {
    ok: true,
    done,
    arrivals,
    bells: history.length - 1,
    sum: done ? arrivals[0] + arrivals[1] : null,
  };
}
export function readReceipt(data) {
  if (!data || typeof data !== "object")
    throw Error("A cavern route file is required.");
  let spec;
  if (data.mode === "workshop") {
    if (
      !Number.isInteger(data.closure) ||
      data.closure < 0 ||
      data.closure > 3 ||
      !Number.isInteger(data.limit) ||
      data.limit < 3 ||
      data.limit > 7
    )
      throw Error("Workshop settings are outside the four-tile board.");
    spec = {
      ...floors[1],
      closed: data.closure ? [data.closure] : [],
      limit: data.limit,
    };
    const optimal = search(spec).solution;
    if (!optimal)
      return {
        ok: data.history === null,
        done: data.history === null,
        routeFits: false,
      };
  } else {
    if (!Number.isInteger(data.floor) || !floors[data.floor])
      throw Error("Choose a receipt from a cavern floor.");
    spec = floors[data.floor];
  }
  return inspect(spec, data.history);
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  const { realpathSync } = await import("node:fs");
  if (pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url) {
    const { readFileSync } = await import("node:fs");
    if (process.argv[2]) {
      const result = readReceipt(
        JSON.parse(readFileSync(process.argv[2], "utf8")),
      );
      console.log(JSON.stringify(result, null, 2));
      if (!result.ok || !result.done) process.exitCode = 1;
    } else
      for (const spec of floors) {
        const result = search(spec);
        console.log(
          spec.name,
          JSON.stringify(result.solution),
          cost(result.solution),
          "arrival bells",
        );
      }
  }
}
