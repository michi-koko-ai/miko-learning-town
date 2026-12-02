// Firefly Noren Inn. No dependencies. Run: node noren-memory.mjs
export const sides = ["left", "right"];
export const rules = ["bare", "first", "majority", "belief"];
export const rooms = [
  [
    { side: "left", cues: ["left", null, null] },
    { side: "right", cues: ["right", null, null] },
  ],
  [
    { side: "right", cues: ["right", "left", "right"] },
    { side: "left", cues: ["right", "right", "left"] },
  ],
];

export function odds(tally, leftPrior = 1) {
  // Cancel opposite flashes before constructing the left and right weights.
  return {
    left: leftPrior * 3 ** Math.max(0, tally),
    right: 3 ** Math.max(0, -tally),
  };
}

export function remember(rule, state, cue) {
  if (!sides.includes(cue) || rule === "bare") return state;
  if (rule === "first") return state === 0 ? (cue === "left" ? 1 : -1) : state;
  return state + (cue === "left" ? 1 : -1);
}

export function choose(rule, state, leftPrior = 1) {
  // Ties open the left door. State is the signed memory, never the hidden room.
  if (rule === "bare") return "left";
  if (rule === "belief") {
    const belief = odds(state, leftPrior);
    return belief.left >= belief.right ? "left" : "right";
  }
  return state >= 0 ? "left" : "right";
}

export function observe(floor, trial, step) {
  if (step >= 3) return { place: "fork", cue: null };
  return { place: "mat", cue: rooms[floor][trial].cues[step] };
}

export function walk(rule, cues) {
  return cues.reduce((state, cue) => remember(rule, state, cue), 0);
}

export function drawGuest(leftPrior, random = Math.random) {
  const guest = random() < leftPrior / (leftPrior + 1) ? "left" : "right";
  const other = guest === "left" ? "right" : "left";
  const flashes = Array.from({ length: 3 }, () =>
    random() < 0.75 ? guest : other,
  );
  return { guest, flashes, leftPrior, shown: 0, opened: null };
}

export function settle(shift, door) {
  return (door === shift.guest ? 6 : 0) - shift.shown;
}

export function audit(rule, leftPrior = 1) {
  if (!rules.includes(rule) || ![1, 7].includes(leftPrior))
    throw new Error("Unknown register or rule");
  const rows = sides.map((side) => ({ side, found: 0, total: 0 }));
  // Enumerate three independent four-face lanterns. Faces 0, 1 and 2 tell the truth.
  for (const row of rows) {
    const weight = row.side === "left" ? leftPrior : 1;
    for (let roll = 0; roll < 64; roll++) {
      const cues = [1, 4, 16].map((place) =>
        Math.floor(roll / place) % 4 < 3
          ? row.side
          : sides.find((s) => s !== row.side),
      );
      const opening = choose(rule, walk(rule, cues), leftPrior);
      row.total += weight;
      if (opening === row.side) row.found += weight;
    }
  }
  return {
    rule,
    leftPrior,
    rows,
    correct: rows[0].found + rows[1].found,
    total: rows[0].total + rows[1].total,
  };
}

if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1] &&
  process.argv[1] !== "-"
) {
  const { realpath } = await import("node:fs/promises");
  const { pathToFileURL } = await import("node:url");
  if (import.meta.url === pathToFileURL(await realpath(process.argv[1])).href)
    console.log(
      JSON.stringify(
        [1, 7].flatMap((p) => rules.map((r) => audit(r, p))),
        null,
        2,
      ),
    );
}
