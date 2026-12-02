export const width = 7,
  height = 5,
  bakery = 31,
  tea = 6,
  bank = 26,
  bridge = 19;
export const directions = ["North", "East", "South", "West"];
const deltas = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
export function label(cell) {
  return (
    String.fromCharCode(65 + (cell % width)) + (Math.floor(cell / width) + 1)
  );
}
export function step(cell, action, east) {
  if (
    !Number.isInteger(cell) ||
    cell < 0 ||
    cell >= 35 ||
    !Number.isInteger(action) ||
    action < 0 ||
    action > 3 ||
    typeof east !== "boolean"
  )
    throw Error("Unknown bridge move");
  const x = (cell % width) + deltas[action][0],
    y = Math.floor(cell / width) + deltas[action][1];
  const blocked =
    x < 0 ||
    x >= width ||
    y < 0 ||
    y >= height ||
    (y === 2 && x !== 0 && !(east && x === 5));
  const next = blocked ? cell : y * width + x;
  return { next, reward: Number(!blocked && next === tea) };
}
export function mapModel(east) {
  return Array.from({ length: 35 }, (_, s) =>
    directions.map((_, a) => step(s, a, east)),
  );
}
export function pathFrom(start, model) {
  const queue = [{ s: start, route: [] }],
    seen = new Set([start]);
  for (const { s, route } of queue) {
    if (s === tea) return route;
    for (const [a, row] of model[s].entries())
      if (!seen.has(row.next)) {
        seen.add(row.next);
        queue.push({ s: row.next, route: [...route, a] });
      }
  }
  return null;
}
export const cases = [
  { name: "Dawn shortcut", old: false, live: true, budget: 8, start: 31 },
  { name: "Evening closure", old: true, live: false, budget: 18, start: 31 },
  { name: "West market", old: false, live: false, budget: 13, start: 31 },
  { name: "Open footbridge", old: true, live: true, budget: 7, start: 31 },
  { name: "Kappa’s riverbank", old: false, live: true, budget: 4, start: 26 },
  { name: "Moth’s west stall", old: false, live: false, budget: 12, start: 24 },
  { name: "Lantern pickup", old: true, live: false, budget: 16, start: 25 },
];
export function serve(job, probe, repair) {
  if (typeof probe !== "boolean" || typeof repair !== "boolean")
    throw Error("Choose a routing rule");
  const model = mapModel(job.old);
  let s = job.start,
    route = pathFrom(s, model),
    log = [];
  const original = route.length;
  const hypothetical = probe && original > job.budget && !job.old;
  if (hypothetical) route = pathFrom(s, mapModel(true));
  for (let t = 0; t < job.budget && route?.length; t++) {
    const a = route[0];
    route = route.slice(1);
    const expected = model[s][a],
      actual = step(s, a, job.live);
    log.push({
      from: s,
      action: a,
      predicted: expected.next,
      actual: actual.next,
      delivered: actual.reward,
    });
    model[s][a] = actual;
    const rejectedProbe =
      hypothetical && s === bank && a === 0 && actual.next === s;
    s = actual.next;
    if (actual.reward) break;
    if (expected.next !== s || rejectedProbe) {
      if (!repair) break;
      route = pathFrom(s, model);
    }
  }
  return {
    name: job.name,
    original,
    hypothetical,
    served: s === tea,
    calls: log.length,
    log,
  };
}
export function fleet(probe, repair) {
  return cases.map((c) => serve(c, probe, repair));
}
export const starts = [tea - 1, bakery, bank];
export function freshWalk(room) {
  return {
    room,
    real: starts[room],
    paper: starts[room],
    east: room !== 2,
    model: mapModel(room !== 2),
    turned: false,
    before: false,
    stale: false,
    crossed: false,
    confirmed: false,
    ink: false,
    delivered: false,
    latest: null,
  };
}
export function applyWalk(st, kind, a) {
  if (st.delivered) return false;
  if (kind === "bell") {
    if (st.room !== 2 || !st.before || st.turned) return false;
    st.east = true;
    st.turned = true;
    st.paper = bank;
    st.latest = { kind };
    return true;
  }
  if (kind === "fold") {
    st.paper = st.room === 2 ? bank : st.real;
    st.latest = { kind };
    return true;
  }
  if (
    !["paper", "real"].includes(kind) ||
    !Number.isInteger(a) ||
    a < 0 ||
    a > 3
  )
    return false;
  const paper = kind === "paper";
  const s = paper ? st.paper : st.real;
  if (s === tea) return false;
  const forecast = st.model[s][a],
    out = paper ? forecast : step(s, a, st.east);
  if (paper) {
    st.paper = out.next;
    if (st.paper === tea) st.ink = true;
  } else {
    st.real = out.next;
    st.model[s][a] = out;
    st.delivered = out.reward === 1;
  }
  if (st.room === 2 && s === bank && a === 0) {
    if (!paper && !st.turned && out.next === bank) st.before = true;
    if (paper && st.turned && out.next === bank) st.stale = true;
    if (!paper && st.turned && st.stale && out.next === bridge)
      st.crossed = true;
    if (paper && st.crossed && out.next === bridge) st.confirmed = true;
  }
  st.latest = {
    kind,
    from: s,
    action: a,
    predicted: forecast.next,
    actual: out.next,
    reward: out.reward,
  };
  return true;
}
export function replay(room, events) {
  if (
    !Number.isInteger(room) ||
    room < 0 ||
    room > 2 ||
    !Array.isArray(events) ||
    events.length > 120
  )
    return null;
  const st = freshWalk(room);
  for (const e of events) {
    if (!Array.isArray(e) || e.length !== 2 || !applyWalk(st, e[0], e[1]))
      return null;
  }
  return st;
}
export function validSeal(i, proof) {
  if (!proof) return false;
  if (i === 2) {
    if (typeof proof.probe !== "boolean" || typeof proof.repair !== "boolean")
      return false;
    const runs = fleet(proof.probe, proof.repair);
    const event =
      Number.isInteger(proof.caseIndex) &&
      Number.isInteger(proof.receiptIndex) &&
      runs[proof.caseIndex]?.log[proof.receiptIndex];
    return (
      !!event && event.actual !== event.predicted && runs.every((r) => r.served)
    );
  }
  const st = replay(i + 1, proof.events);
  return !!st && st.delivered && (i === 0 ? st.ink : st.confirmed);
}
export const modes = {
  real: "Real steps only",
  dyna: "Dyna-Q",
  seen_bonus: "Seen moves + bonus",
  default: "Untried moves, no bonus",
  plus: "Dyna-Q+",
};
export const shifts = {
  shortcut: "East bridge opens",
  closure: "East bridge closes",
  steady: "West bridge stays open",
};
export function optionsOK(o) {
  return (
    o &&
    Object.hasOwn(shifts, o.change) &&
    Number.isInteger(o.seed) &&
    o.seed >= 1 &&
    o.seed <= 999 &&
    [0, 5, 12, 24].includes(o.backups) &&
    [0, 0.001, 0.003, 0.006].includes(o.bonus)
  );
}
function rng(seed) {
  let x = seed >>> 0;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}
export function train(mode, o) {
  if (!Object.hasOwn(modes, mode) || !optionsOK(o))
    throw Error("Unknown training setup");
  const pr = rng(o.seed + 11939),
    mr = rng(o.seed + 20983),
    q = Array.from({ length: 35 }, () => [0, 0, 0, 0]),
    model = new Map(),
    visited = [];
  const maps = [mapModel(false), mapModel(true)],
    plus = ["default", "plus"].includes(mode),
    incentive = ["plus", "seen_bonus"].includes(mode);
  let s = bakery,
    before = 0,
    after = 0,
    firstUse = null,
    stale = 0,
    defaults = 0,
    wrong = 0,
    plans = 0;
  function update(i, a, n, r) {
    q[i][a] += 0.3 * (r + (n === tea ? 0 : 0.95 * Math.max(...q[n])) - q[i][a]);
  }
  for (let t = 1; t <= 1600; t++) {
    const east =
        o.change === "shortcut"
          ? t > 800
          : o.change === "closure"
            ? t <= 800
            : false,
      live = maps[Number(east)];
    const exploratory = pr() < 0.1,
      vals = q[s],
      best = Math.max(...vals),
      choices = exploratory
        ? [0, 1, 2, 3]
        : [0, 1, 2, 3].filter((a) => vals[a] === best);
    const a = choices[Math.floor(pr() * choices.length)],
      { next: n, reward: r } = live[s][a];
    if (
      o.change === "shortcut" &&
      t > 800 &&
      firstUse === null &&
      n === bridge &&
      n !== s
    )
      firstUse = t - 800;
    update(s, a, n, r);
    if (!model.has(s)) {
      visited.push(s);
      model.set(s, {
        ids: plus ? [0, 1, 2, 3] : [],
        rows: plus ? Array.from({ length: 4 }, () => [s, 0, 0]) : [],
      });
    }
    const local = model.get(s);
    if (!local.rows[a]) local.ids.push(a);
    local.rows[a] = [n, r, t];
    for (let j = 0; mode !== "real" && j < o.backups; j++) {
      const state = visited[Math.floor(mr() * visited.length)],
        mem = model.get(state),
        ac = mem.ids[Math.floor(mr() * mem.ids.length)],
        [sn, sr, last] = mem.rows[ac];
      const check = live[state][ac],
        miss = check.next !== sn || check.reward !== sr;
      if (last === 0) {
        defaults++;
        wrong += Number(miss);
      } else stale += Number(miss);
      update(
        state,
        ac,
        sn,
        sr + (incentive ? o.bonus * Math.sqrt(t - last) : 0),
      );
      plans++;
    }
    if (t > 800) after += r;
    else before += r;
    s = r ? bakery : n;
  }
  return {
    before,
    after,
    first_use: firstUse,
    stale_simulations: stale,
    untested_simulations: defaults,
    wrong_defaults: wrong,
    planning: plans,
  };
}
export function race(o) {
  return Object.fromEntries(
    Object.keys(modes).map((mode) => [mode, train(mode, o)]),
  );
}
export function studyTicket(o, probe, repair) {
  return {
    version: 1,
    options: { ...o },
    probe,
    repair,
    fleet: fleet(probe, repair),
    race: race(o),
  };
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { readFile } = await import("node:fs/promises"),
      { isDeepStrictEqual } = await import("node:util");
    const r = JSON.parse(await readFile(process.argv[2], "utf8"));
    if (!isDeepStrictEqual(r, studyTicket(r.options, r.probe, r.repair)))
      throw Error("Changed courier ticket");
    console.log("Seven dispatches and five learning runs verified.");
  }
}
