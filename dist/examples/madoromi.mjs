// One training episode runs inside the star slide. A camera may end the sample.
export const actions = ["glide", "picnic", "wait"],
  places = ["Launch", "Middle cloud", "Summit", "Picnic"];
export const takes = [
  {
    name: "Film the summit delivery",
    brief:
      "Glide to the middle cloud, then to the summit. Count the stars Koko actually earns on the second hop.",
    contract: 0,
    film: 0,
    actions: ["glide", "glide"],
  },
  {
    name: "The clock sheep blinks",
    brief:
      "The camera has one frame. Glide to the middle cloud. Is the guest’s order still open?",
    contract: 0,
    film: 1,
    actions: ["glide"],
  },
  {
    name: "A one-beat ribbon order",
    brief:
      "The guest gives Koko one beat to finish. Film the same glide to Middle cloud and inspect the order.",
    contract: 1,
    film: 0,
    actions: ["glide"],
  },
  {
    name: "Summit on the last frame",
    brief:
      "Take two glides. The second frame catches the summit delivery just as the camera runs out of film.",
    contract: 0,
    film: 2,
    actions: ["glide", "glide"],
  },
];
export const cuts = [
  {
    take: 1,
    name: "Rescue the missing ending",
    brief:
      "Leave the order open. Set the camera to one frame. Recover the observation the collector should use to teach the first glide.",
  },
  {
    take: 2,
    name: "An expired ribbon",
    brief:
      "Give the order one beat and leave the camera running. Develop the last frame and decide whether this order has any future reward.",
  },
  {
    take: 3,
    name: "Two stamps on one frame",
    brief:
      "Film the whole summit run on a two-frame reel. Both the order and the film can end together. Develop the final glide.",
  },
];
export const jobs = [
  {
    full: 1,
    short: 2,
    horizon: 0,
    name: "Tempt the clock sheep",
    brief:
      "Keep one complete summit film. Find the fewest one-frame films that send the merged-stamp learner to the picnic. Leave the delivery untimed.",
  },
  {
    full: 3,
    short: 3,
    horizon: 0,
    name: "Win the summit back",
    brief:
      "Keep three one-frame films. Find the fewest complete summit films that win the merged-stamp learner back. Leave the delivery untimed.",
  },
  {
    full: 1,
    short: 0,
    horizon: 1,
    name: "One beat until closing",
    brief:
      "Keep one summit film, one picnic and zero short films. Set a one-beat delivery. See which courier uses the time remaining to choose a reachable reward.",
  },
];
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const integer = (x, min, max) =>
  Number.isInteger(x) && x >= min && x <= max;
export const setsOK = (c, f) => integer(c, 0, 4) && integer(f, 0, 4);
export const place = (obs) => (Array.isArray(obs) ? obs[0] : obs);
export const ended = (f) => Boolean(f && (f.terminated || f.truncated));
export const obsName = (o) =>
  places[place(o)] + (Array.isArray(o) ? " · " + o[1] + " beats left" : "");
export function ride(commands, contract = 0, film = 0) {
  let p = 0,
    left = contract;
  const frames = [],
    observation = () => (contract ? [p, left] : p);
  for (const action of commands) {
    const previous = observation();
    let reward = 0;
    if (action === "glide") {
      p++;
      if (p === 2) reward = 6;
    } else if (action === "picnic") {
      p = 3;
      reward = 2;
    } else if (action !== "wait") throw Error("Unknown move");
    if (contract) left--;
    const frame = {
      previous,
      action,
      observation: observation(),
      reward,
      terminated: p >= 2 || Boolean(contract && left === 0),
      truncated: film > 0 && frames.length + 1 >= film,
    };
    frames.push(frame);
    if (ended(frame)) break;
  }
  return frames;
}
export function clip(c, f, commands) {
  return {
    contract: c,
    film: f,
    actions: commands.slice(),
    frames: ride(commands, c, f),
  };
}
export function validClip(r, limit = 16) {
  if (
    !r ||
    !setsOK(r.contract, r.film) ||
    !Array.isArray(r.actions) ||
    r.actions.length > limit ||
    !r.actions.every((x) => actions.includes(x))
  )
    return false;
  const frames = ride(r.actions, r.contract, r.film);
  return frames.length === r.actions.length && same(frames, r.frames);
}
export function goodTake(r, i) {
  const t = takes[i];
  return (
    validClip(r) &&
    r.contract === t.contract &&
    r.film === t.film &&
    same(r.actions, t.actions) &&
    same(r.stamps, [r.frames.at(-1).terminated, r.frames.at(-1).truncated])
  );
}
export function packet(c, f) {
  const frames = ride(["glide", "glide"], c, f),
    last = frames.at(-1);
  return {
    contract: c,
    film: f,
    frames,
    returned: c ? [0, c] : 0,
    final: last.observation,
    reward: last.reward,
    terminated: last.terminated,
    truncated: last.truncated,
  };
}
export function target(c, f) {
  const p = packet(c, f),
    v = p.terminated ? 0 : 6;
  return {
    source: "final",
    continue: !p.terminated,
    value: round(p.reward + 0.8 * v),
  };
}
export function goodCut(r, i) {
  if (!r) return false;
  const t = takes[cuts[i].take];
  return (
    r.contract === t.contract &&
    r.film === t.film &&
    same(r.packet, packet(t.contract, t.film)) &&
    same(r.answer, target(t.contract, t.film))
  );
}
const round = (x) => Math.round(x * 1e6) / 1e6;
function fit(records, merge) {
  let table;
  for (let sweep = 0; sweep < 3; sweep++) {
    const bins = Array.from({ length: 2 }, () => [[], [], []]);
    for (const event of records) {
      const next = place(event.observation),
        qs = table?.[next]?.filter((x) => x !== null) || [];
      const stop = event.terminated || (merge && event.truncated);
      const y = event.reward + (stop || !qs.length ? 0 : 0.8 * Math.max(...qs));
      bins[place(event.previous)][actions.indexOf(event.action)].push(y);
    }
    table = bins.map((row) =>
      row.map((group) =>
        group.length ? group.reduce((a, b) => a + b, 0) / group.length : null,
      ),
    );
  }
  return table.map((row) => row.map((v) => (v === null ? null : round(v))));
}
function best(row) {
  return actions[
    row.indexOf(Math.max(...row.map((x) => (x === null ? -Infinity : x))))
  ];
}
export function timeValues(p, left) {
  if (p >= 2 || left === 0) return [0, 0, 0];
  const later = (q) => Math.max(...timeValues(q, left - 1));
  return [p === 1 ? 6 : round(0.8 * later(1)), 2, round(0.8 * later(p))];
}
export function screening(full, short, horizon, extra = null) {
  const records = ride(["picnic"]);
  for (let i = 0; i < full; i++) records.push(...ride(["glide", "glide"]));
  for (let i = 0; i < short; i++) records.push(...ride(["glide"], 0, 1));
  if (extra) records.push(...extra.frames);
  const tables = [fit(records, false), fit(records, true)];
  const paths = [0, 1, 2].map((actor) => {
    const commands = [];
    let frames = [],
      p = 0;
    while (commands.length < 4 && !ended(frames.at(-1))) {
      const row =
        actor < 2
          ? tables[actor][p]
          : horizon
            ? timeValues(p, horizon - commands.length)
            : [p === 1 ? 6 : 4.8, 2, p === 1 ? 4.8 : 3.84];
      commands.push(best(row));
      frames = ride(commands, horizon, 0);
      p = place(frames.at(-1).observation);
    }
    return frames;
  });
  return { tables, paths };
}
export const outcome = (screen) => screen.paths.map((path) => path[0].action);
export function goodShow(r, job = null, extra = null) {
  if (
    !r ||
    !integer(r.full, 1, 5) ||
    !integer(r.short, 0, 5) ||
    !integer(r.horizon, 0, 3)
  )
    return false;
  if (job && ["full", "short", "horizon"].some((k) => r[k] !== job[k]))
    return false;
  const result = screening(r.full, r.short, r.horizon, extra);
  return same(r.result, result) && same(r.prediction, outcome(result));
}
export function goodStudio(r) {
  return (
    r &&
    validClip(r.clip, 8) &&
    r.clip.contract === 0 &&
    ended(r.clip.frames.at(-1)) &&
    goodShow(r.show, null, r.clip)
  );
}
export function goodJournal(j) {
  return (
    j?.format === "madoromi-film-1" &&
    [
      ["takes", takes, goodTake],
      ["cuts", cuts, goodCut],
      ["shows", jobs, (r, i) => goodShow(r, jobs[i])],
    ].every(
      ([key, cases, ok]) =>
        Array.isArray(j[key]) &&
        j[key].length === cases.length &&
        j[key].every(ok),
    ) &&
    (j.studio == null || goodStudio(j.studio))
  );
}
