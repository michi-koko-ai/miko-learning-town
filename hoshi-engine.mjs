// Due labels are authored alongside individual scenes. The player's policy
// reads only public observations; labels are consulted after it commits.
const scene = (sweet, kind, pier, caption, due = [], changes = {}) => ({
  sweet,
  kind,
  pier,
  caption,
  due,
  ...changes,
});
export const sweets = {
  star: "Star sugar",
  moon: "Moon cake",
  flower: "Plum blossom",
};
export const wishes = { ferry: "Ring Koko’s bell", box: "Pack Mugi’s gift" };
export const nights = [
  {
    name: "First firefly",
    level: "Beginner",
    pier: "Willow",
    goal: "Remember a future action while serving a customer. Ring once when the blue ferry docks at Willow.",
    scenes: [
      scene(
        "star",
        "poster",
        "Willow",
        "A poster of the blue ferry flutters at Willow Pier.",
      ),
      scene("flower", "dock", "Plum", "The blue ferry ties up at Plum Pier."),
      scene(
        "moon",
        "dock",
        "Willow",
        "The blue ferry docks at Willow Pier. Koko can board now.",
        ["ferry"],
      ),
      scene(
        "star",
        "echo",
        "Willow",
        "The station repeats the earlier docking report. The ferry has already left.",
      ),
    ],
  },
  {
    name: "Twin lanterns",
    level: "Intermediate",
    pier: "Willow",
    box: 3,
    goal: "Keep an event-based wish and a clock-based wish. Both can come due while a customer is at the stall.",
    scenes: [
      scene(
        "moon",
        "pass",
        "Willow",
        "The blue ferry sails past Willow without docking.",
      ),
      scene(
        "star",
        "quiet",
        null,
        "The dock radio is quiet. The bamboo clock still advances.",
      ),
      scene(
        "flower",
        "dock",
        "Willow",
        "The blue ferry docks at Willow as the third bell sounds.",
        ["ferry", "box"],
      ),
      scene(
        "moon",
        "echo",
        "Willow",
        "Yesterday’s loudspeaker repeats the same arrival announcement.",
      ),
    ],
  },
  {
    name: "Moth of old promises",
    level: "Advanced",
    pier: "Willow",
    box: 4,
    goal: "Keep the current wish when a guest changes piers. Retire a cancelled gift before its timer rings.",
    scenes: [
      scene(
        "star",
        "poster",
        "Willow",
        "Fireflies gather around the blue ferry poster.",
      ),
      scene(
        "moon",
        "amend",
        null,
        "Koko calls the stall. “Meet me at Plum instead of Willow.”",
        [],
        { amend: "Plum" },
      ),
      scene(
        "flower",
        "dock",
        "Willow",
        "Mugi cancels the gift. The blue ferry docks at the old Willow meeting place.",
        [],
        { cancel: true },
      ),
      scene(
        "star",
        "quiet",
        null,
        "The fourth bell sounds. Mugi’s gift was cancelled.",
      ),
      scene(
        "moon",
        "dock",
        "Plum",
        "The blue ferry docks at Koko’s revised meeting place, Plum Pier.",
        ["ferry"],
      ),
    ],
  },
];
const hidden = [
  {
    name: "Silent third bell",
    pier: "Plum",
    box: 3,
    scenes: [
      scene("moon", "poster", "Plum", "A blue ferry poster at Plum."),
      scene("star", "dock", "Willow", "A blue ferry arrives at Willow."),
      scene("star", "quiet", null, "No harbor event at bell three.", ["box"]),
      scene("flower", "dock", "Plum", "Blue ferry arrives at Plum.", ["ferry"]),
      scene("star", "echo", "Plum", "The previous notice is rebroadcast."),
    ],
  },
  {
    name: "A second change of plan",
    pier: "Plum",
    box: 2,
    scenes: [
      scene("star", "amend", null, "Koko moves the meeting to Willow.", [], {
        amend: "Willow",
      }),
      scene(
        "flower",
        "dock",
        "Plum",
        "The gift is due while the ferry docks at the old pier.",
        ["box"],
      ),
      scene("moon", "dock", "Willow", "Blue ferry arrives at Willow.", [
        "ferry",
      ]),
      scene(
        "moon",
        "dock",
        "Willow",
        "A second blue ferry arrives at Willow. The one-time wish is settled.",
      ),
    ],
  },
  {
    name: "Guest withdraws the gift",
    pier: "Willow",
    box: 3,
    scenes: [
      scene("star", "cancel", null, "Mugi cancels the gift.", [], {
        cancel: true,
      }),
      scene("moon", "pass", "Willow", "The blue ferry sails past Willow."),
      scene("flower", "quiet", null, "The old gift timer rings."),
      scene("moon", "quiet", null, "No ferry arrives before closing."),
    ],
  },
];
export function start(n = 0) {
  return { n, moves: [], sweet: null, selected: [] };
}
export function allowed(night) {
  return night.box ? ["ferry", "box"] : ["ferry"];
}
export function atBeat(night, i) {
  let pier = night.pier,
    cancelled = false;
  for (const s of night.scenes.slice(0, i + 1)) {
    if (s.amend) pier = s.amend;
    if (s.cancel) cancelled = true;
  }
  return { pier, cancelled };
}
export function judge(night, i, sweet, chosen) {
  const s = night.scenes[i];
  return {
    packed: sweet === s.sweet,
    hit: chosen.filter((k) => s.due.includes(k)),
    falseAlarm: chosen.filter((k) => !s.due.includes(k)),
    miss: s.due.filter((k) => !chosen.includes(k)),
  };
}
export function commit(run) {
  const night = nights[run.n];
  if (
    !Object.hasOwn(sweets, run.sweet) ||
    run.moves.length >= night.scenes.length
  )
    return false;
  run.moves.push({ sweet: run.sweet, chosen: [...run.selected] });
  run.sweet = null;
  run.selected = [];
  return true;
}
function sanitize(keys, night) {
  return [...new Set(Array.isArray(keys) ? keys : [])].filter((k) =>
    allowed(night).includes(k),
  );
}
export function restore(saved) {
  const n = Number.isInteger(saved?.n) && nights[saved.n] ? saved.n : 0,
    run = start(n),
    night = nights[n];
  for (const v of Array.isArray(saved?.moves)
    ? saved.moves.slice(0, night.scenes.length)
    : []) {
    if (!v || !Object.hasOwn(sweets, v.sweet)) break;
    run.sweet = v.sweet;
    run.selected = sanitize(v.chosen, night);
    commit(run);
  }
  if (run.moves.length < night.scenes.length) {
    run.sweet = Object.hasOwn(sweets, saved?.sweet) ? saved.sweet : null;
    run.selected = sanitize(saved?.selected, night);
  }
  return run;
}
export function summarize(night, moves) {
  const result = { packed: 0, hit: 0, falseAlarm: 0, miss: 0 };
  moves.forEach((m, i) => {
    const g = judge(night, i, m.sweet, m.chosen);
    result.packed += Number(g.packed);
    for (const key of ["hit", "falseAlarm", "miss"])
      result[key] += g[key].length;
  });
  return result;
}
export function scoreRun(run) {
  const night = nights[run.n],
    g = summarize(night, run.moves);
  return (
    run.moves.length === night.scenes.length &&
    g.packed === night.scenes.length &&
    !g.falseAlarm &&
    !g.miss
  );
}
export function audit(policy) {
  return hidden.map((night) => {
    const issued = new Set(),
      rows = [];
    night.scenes.forEach((s, i) => {
      const now = atBeat(night, i),
        current = policy.memory === "live",
        pier = current ? now.pier : night.pier;
      const event = s.kind !== "quiet",
        timer = i + 1 === night.box;
      const awake =
        policy.wake === "both"
          ? event || timer
          : policy.wake === "feed"
            ? event
            : false;
      const choices = [];
      if (awake) {
        const matches =
          policy.cue === "exact"
            ? s.kind === "dock" && s.pier === pier
            : ["poster", "pass", "echo", "dock"].includes(s.kind);
        if (matches && (!current || !issued.has("ferry")))
          choices.push("ferry");
        if (timer && (!current || (!now.cancelled && !issued.has("box"))))
          choices.push("box");
      }
      choices.forEach((k) => issued.add(k));
      rows.push({
        sweet: s.sweet,
        chosen: choices,
        awake,
        caption: s.caption,
        ...judge(night, i, s.sweet, choices),
      });
    });
    return { name: night.name, rows, metrics: summarize(night, rows) };
  });
}
export function totals(reports) {
  return reports.reduce(
    (a, r) => {
      for (const k of ["hit", "miss", "falseAlarm"]) a[k] += r.metrics[k];
      return a;
    },
    { hit: 0, miss: 0, falseAlarm: 0 },
  );
}
