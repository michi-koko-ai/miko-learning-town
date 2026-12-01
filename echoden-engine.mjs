// The browser and the downloadable experiment use the same deterministic room rules.
export const moves = {
  wind: "Wind the bell",
  ring: "Ring softly",
  pour: "Pour moon tea",
  offer: "Offer the cup",
  ask: "Ask the keeper",
};
const bell = ["wind", "ring"];
const tea = ["pour", "offer"];
function room(name, foe, coat, crest, echo, beats, rite) {
  return { name, foe, coat, crest, echo, beats, rite };
}
export const mentor = room("Kinako", "slime", "Amber", "Sun", "Clear", 2, bell);
export const practice = [
  room("Pip", "kitsune", "Amber", "Sun", "Clear", 2, bell),
  room("Tama", "moth", "Amber", "Moon", "Clear", 3, tea),
  room("Yuzu", "tanuki", "Lilac", "Moon", "Hollow", 3, tea),
  room("Ume", "nekomata", "Lilac", "Sun", "Clear", 2, bell),
];
export const mirror = room(
  "The Gilded Moth",
  "moth",
  "Amber",
  "Sun",
  "Hollow",
  3,
  tea,
);
export const lanterns = [
  room("Yuki", "nekomata", "Pearl", "Sun", "Clear", 2, bell),
  room("Shiro", "kitsune", "Pearl", "Sun", "Hollow", 3, tea),
  room("Kon", "slime", "Lilac", "Moon", "Clear", 3, tea),
  room("Suzu", "tanuki", "Amber", "Sun", "Clear", 3, bell),
  room("The Fog Dragon", "dragon", "Pearl", "Cloud", "Hollow", 2, tea),
];
export const fields = {
  coat: ["Amber", "Lilac"],
  crest: ["Sun", "Moon"],
  echo: ["Clear", "Hollow"],
};
export const any = { coat: "Any", crest: "Any", echo: "Any" };
export function initial(room) {
  return {
    left: room.beats,
    position: 0,
    status: "playing",
    hint: [],
    events: [],
  };
}
export function advance(room, previous, action) {
  if (previous.status !== "playing" || !Object.hasOwn(moves, action))
    return previous;
  const next = { ...previous, left: previous.left - 1 };
  let effect;
  if (action === "ask") {
    next.hint = [...room.rite];
    effect = "Keeper shows " + room.rite.map((a) => moves[a]).join(" → ") + ".";
  } else if (action === room.rite[next.position]) {
    next.position++;
    effect =
      next.position === room.rite.length
        ? "Spirit settles. The lantern opens!"
        : "The first note glows.";
    if (next.position === room.rite.length) next.status = "settled";
  } else {
    effect = "The spirit startles and slips behind the screen.";
    next.status = "startled";
  }
  if (next.left === 0 && next.status === "playing") {
    next.status = "timeout";
    effect += " The door closes before the charm is complete.";
  }
  next.events = [...previous.events, { action, effect }];
  return next;
}
export function recordSkill(state) {
  if (state.status !== "settled") return null;
  return {
    source: mentor.name,
    actions: state.events
      .filter((e) => e.action !== "ask")
      .map((e) => e.action),
  };
}
export function matches(room, gate) {
  return Object.keys(any).every(
    (k) => gate[k] === "Any" || gate[k] === room[k],
  );
}
export function run(room, skill, gate) {
  const recalled = Boolean(skill && matches(room, gate));
  let state = initial(room);
  while (state.status === "playing") {
    const instructions = recalled ? skill.actions : state.hint;
    const action = instructions[state.position] ?? "ask";
    state = advance(room, state, action);
    if (!Object.hasOwn(moves, action)) throw Error("Unknown move in the charm");
  }
  return { ...state, recalled };
}
export function pair(room, skill, gate) {
  const off = run(room, null, any),
    on = run(room, skill, gate);
  const delta =
    Number(on.status === "settled") - Number(off.status === "settled");
  return {
    room,
    off,
    on,
    change: delta === 1 ? "Rescue" : delta === -1 ? "Setback" : "Tie",
  };
}
export function score(rooms, skill, gate) {
  const pairs = rooms.map((r) => pair(r, skill, gate));
  const count = (f) => pairs.filter(f).length;
  return {
    pairs,
    off: count((p) => p.off.status === "settled"),
    on: count((p) => p.on.status === "settled"),
    rescues: count((p) => p.change === "Rescue"),
    setbacks: count((p) => p.change === "Setback"),
  };
}

// Running the downloaded file in Node replays the same rooms without a browser.
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  const { realpathSync } = await import("node:fs");
  if (import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
    const args = process.argv.slice(2);
    if (
      args.length &&
      (args.length !== 2 ||
        args[0] !== "--fog-beats" ||
        !["1", "2", "3", "4"].includes(args[1]))
    ) {
      console.error("Usage: node echoden-engine.mjs [--fog-beats 1|2|3|4]");
      process.exitCode = 1;
    } else {
      const skill = recordSkill(
        bell.reduce((state, a) => advance(mentor, state, a), initial(mentor)),
      );
      const seal = { ...any, crest: "Sun", echo: "Clear" };
      const rooms = lanterns.map((r) =>
        r === lanterns.at(-1) && args.length
          ? { ...r, beats: Number(args[1]) }
          : r,
      );
      for (const [label, deck, gate] of [
        ["Practice · recall everywhere", practice, any],
        ["New rooms · sealed recall", rooms, seal],
      ]) {
        const report = score(deck, skill, gate);
        console.log(label);
        for (const p of report.pairs)
          console.log(
            p.room.name +
              " | " +
              p.off.status +
              " → " +
              p.on.status +
              " | " +
              p.change,
          );
        console.log(
          "Empty book " +
            report.off +
            "/" +
            deck.length +
            " · Skill book " +
            report.on +
            "/" +
            deck.length,
        );
      }
    }
  }
}
