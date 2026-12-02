// A small finite world with deterministic Markov options. Each tick executes one primitive action.
export const gamma = 0.8;
export const charmNames = {
  straight: "Cedar March",
  reactive: "Weather Reader",
  bypass: "Dry Stones",
};
export const floors = [
  {
    id: "paper",
    end: 4,
    wet: false,
    title: "The paper gate",
    rank: "Beginner",
  },
  {
    id: "rain",
    end: 5,
    wet: true,
    title: "The rain-reader stair",
    rank: "Intermediate",
  },
  {
    id: "drum",
    end: 6,
    wet: true,
    ward: true,
    title: "The drum sprite’s crossing",
    rank: "Advanced",
  },
];
export function start(world) {
  return {
    x: 0,
    y: 0,
    pass: false,
    hearts: 3,
    lamps: [],
    active: null,
    segments: [],
    ticks: [],
    status: "walking",
    world: { end: world.end, wet: world.wet, ward: !!world.ward },
  };
}
export function observe(s) {
  return {
    x: s.x,
    y: s.y,
    end: s.world.end,
    pass: s.pass,
    signal: s.x < 2 ? "hidden" : s.world.wet ? "flood" : "clear",
  };
}
export function available(s, charm) {
  if (
    s.status !== "walking" ||
    s.active ||
    !s.pass ||
    (s.x === s.world.end && s.y === 0)
  )
    return false;
  if (charm === "bypass") return s.x === 2 && s.y === 0;
  return (charm === "straight" || charm === "reactive") && s.y === 0;
}
export function primitive(charm, v) {
  if (charm === "bypass" || (charm === "reactive" && v.signal === "flood")) {
    if (v.y === 1) return v.x < 4 ? "east" : "down";
    if (v.x === 2) return "up";
  }
  return "east";
}
export function wind(s, charm) {
  if (!available(s, charm)) return s;
  return {
    ...s,
    active: { charm, startX: s.x, startY: s.y, offset: s.ticks.length },
  };
}
export function backed(rewards, continuation, discount = gamma) {
  return rewards.reduceRight(
    (future, r) => r + discount * future,
    continuation,
  );
}
function close(s, reason) {
  const a = s.active,
    actions = s.ticks.slice(a.offset);
  return {
    ...s,
    active: null,
    segments: [
      ...s.segments,
      {
        charm: a.charm,
        reason,
        startX: a.startX,
        startY: a.startY,
        endX: s.x,
        endY: s.y,
        k: actions.length,
        rewards: actions.map((t) => t.reward),
      },
    ],
  };
}
export function interrupt(s) {
  return s.active && s.ticks.length > s.active.offset
    ? close(s, "interrupted")
    : s;
}
export function ticket(s) {
  if (s.pass || s.status !== "walking" || s.x !== 0) return s;
  return {
    ...s,
    pass: true,
    ticks: [...s.ticks, { action: "take pass", x: s.x, y: s.y, reward: 0 }],
  };
}
export function step(s) {
  if (!s.active || s.status !== "walking") return s;
  const v = observe(s),
    a = primitive(s.active.charm, v);
  const blocked =
    a === "east" && s.x === 2 && s.y === 0 && v.signal === "flood";
  const x = s.x + (a === "east" && !blocked ? 1 : 0);
  const y = a === "up" ? 1 : a === "down" ? 0 : s.y;
  const hearts = s.hearts - (blocked ? 1 : 0);
  const lamp = y === 1 && [3, 4].includes(x) && !s.lamps.includes(x);
  let n = {
    ...s,
    x,
    y,
    hearts,
    lamps: lamp ? [...s.lamps, x] : s.lamps,
    ticks: [
      ...s.ticks,
      { action: a, x, y, reward: blocked ? -3 : -1, blocked },
    ],
  };
  if (!hearts) return close({ ...n, status: "camp" }, "camp");
  if (x === s.world.end && !y) return close(n, "at bell");
  return n;
}
export function ring(s) {
  if (
    s.active ||
    s.status !== "walking" ||
    s.x !== s.world.end ||
    s.y !== 0 ||
    (s.world.ward && s.lamps.length < 2)
  )
    return s;
  return {
    ...s,
    status: "delivered",
    ticks: [...s.ticks, { action: "ring bell", x: s.x, y: s.y, reward: 16 }],
  };
}
export const strategies = {
  commit: "Stay with Cedar March",
  reader: "Read the weather each step",
  switch: "Interrupt at a flood sign",
};
export function race(end, wet, strategy) {
  if (
    !Object.hasOwn(strategies, strategy) ||
    !Number.isInteger(end) ||
    end < 4 ||
    end > 7
  )
    throw Error(
      "Choose a known courier and a corridor of four to seven stones",
    );
  let s = ticket(start({ end, wet }));
  s = wind(s, strategy === "reader" ? "reactive" : "straight");
  while (s.active) {
    if (
      strategy === "switch" &&
      s.active.charm === "straight" &&
      s.x === 2 &&
      observe(s).signal === "flood"
    ) {
      s = wind(interrupt(s), "bypass");
    }
    s = step(s);
  }
  return ring(s);
}
export function score(strategy) {
  const rows = [];
  for (const end of [4, 5, 6, 7])
    for (const wet of [false, true]) {
      const s = race(end, wet, strategy);
      const foot = s.ticks.filter(
        (t) => !["take pass", "ring bell"].includes(t.action),
      );
      rows.push({
        end,
        wet,
        status: s.status,
        decisions: s.segments.length,
        moves: foot.length,
        returnAtLaunch: backed(
          foot.map((t) => t.reward),
          s.status === "delivered" ? 16 : 0,
        ),
        segments: s.segments,
      });
    }
  return {
    strategy,
    rows,
    delivered: rows.filter((r) => r.status === "delivered").length,
    decisions: rows.reduce((n, r) => n + r.decisions, 0),
    moves: rows.reduce((n, r) => n + r.moves, 0),
  };
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1] &&
  process.argv[1] !== "-"
) {
  const { realpath } = await import("node:fs/promises"),
    { pathToFileURL } = await import("node:url");
  if (pathToFileURL(await realpath(process.argv[1])).href === import.meta.url)
    console.log(JSON.stringify(score(process.argv[2] || "reader"), null, 2));
}
