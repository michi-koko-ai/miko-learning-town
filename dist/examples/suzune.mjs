// Suzune Bell Counter. All model scores are fixed teaching fixtures in percent.
export const shelves = ["Plum", "Moon", "Wave"];
export const charms = ["✿", "☾", "≈"];
export const calibration = [
  { item: "Straw hat", scores: [20, 25, 55], label: 2 },
  { item: "Red ribbon", scores: [90, 6, 4], label: 0 },
  { item: "Pocket mirror", scores: [37, 45, 18], label: 1 },
  { item: "Paper fan", scores: [12, 18, 70], label: 2 },
  { item: "Silk pouch", scores: [80, 12, 8], label: 0 },
  { item: "Wooden comb", scores: [35, 41, 24], label: 0 },
  { item: "Tiny scarf", scores: [10, 75, 15], label: 1 },
  { item: "Rice mold", scores: [15, 25, 60], label: 2 },
  { item: "Bell string", scores: [65, 22, 13], label: 0 },
];
export const tickets = [
  {
    item: "Peach purse",
    scores: [73, 18, 9],
    label: 0,
    clue: "The claim tag carries a plum blossom.",
  },
  {
    item: "Indigo pouch",
    scores: [48, 45, 7],
    label: 1,
    clue: "Koko unfolds the tag. A little crescent moon is sewn into its corner.",
  },
  {
    item: "Folded fan",
    scores: [34, 33, 33],
    label: 2,
    clue: "The clerk opens the full register. The fan belongs at Wave.",
  },
];
export const shifts = {
  Day: [
    tickets[0],
    tickets[1],
    { item: "Coin case", scores: [11, 22, 67], label: 2 },
    { item: "Sun hat", scores: [18, 71, 11], label: 1 },
    { item: "Toy fish", scores: [46, 8, 46], label: 0 },
  ],
  Night: [
    { item: "Lantern string", scores: [71, 20, 9], label: 0 },
    { item: "Shell purse", scores: [49, 46, 5], label: 1 },
    { item: "Paper fox", scores: [12, 19, 69], label: 2 },
    { item: "Rain hood", scores: [10, 24, 66], label: 1 },
    tickets[2],
  ],
};
export function ranked(records = calibration) {
  return records
    .map((t) => ({ ...t, miss: 100 - t.scores[t.label] }))
    .sort((a, b) => a.miss - b.miss);
}
export function calibrate(coverage, records = calibration) {
  const sorted = ranked(records);
  const rank = Math.ceil(((records.length + 1) * coverage) / 100);
  const all = rank > records.length;
  return { rank, all, cutoff: all ? 0 : 100 - sorted[rank - 1].miss };
}
export function candidates(scores, cutoff) {
  return scores.flatMap((p, i) => (p >= cutoff ? [i] : []));
}
export function route(set) {
  if (set.length === 0) return "clerk";
  return set.length === 1 ? "send" : "ask";
}
export function audit(records, cutoff) {
  const rows = records.map((t) => {
    const set = candidates(t.scores, cutoff);
    return {
      item: t.item,
      label: t.label,
      set,
      covered: set.includes(t.label),
      action: route(set),
    };
  });
  return {
    rows,
    total: rows.length,
    covered: rows.filter((r) => r.covered).length,
    solo: rows.filter((r) => r.action === "send").length,
    wrongSolo: rows.filter((r) => r.action === "send" && !r.covered).length,
    asks: rows.filter((r) => r.action === "ask").length,
    manual: rows.filter((r) => r.action === "clerk").length,
  };
}
// Hold out each of ten distinct-score tickets in turn. Each trial recalibrates on the other nine.
export function mysteryDraws(target) {
  const drawer = [
    ...calibration,
    { item: "Kite spool", scores: [50, 32, 18], label: 0 },
  ];
  return drawer.map((ticket, i) => {
    const others = drawer.filter((_, j) => i !== j);
    const { cutoff } = calibrate(target, others);
    const set = candidates(ticket.scores, cutoff);
    return {
      item: ticket.item,
      label: ticket.label,
      score: ticket.scores[ticket.label],
      set,
      cutoff,
      covered: set.includes(ticket.label),
    };
  });
}
// Run the same fixtures from the terminal: node suzune.mjs
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    for (const target of [70, 80, 90, 95]) {
      const { rank, cutoff } = calibrate(target);
      console.log(
        "Target " +
          target +
          "% · rank " +
          rank +
          " · minimum score " +
          cutoff +
          "%",
      );
      console.log(
        "Hidden-ticket draws covered: " +
          mysteryDraws(target).filter((draw) => draw.covered).length +
          " / 10",
      );
      console.table(
        Object.entries(shifts).map(([shift, records]) => {
          const { rows, ...metrics } = audit(records, cutoff);
          return { shift, ...metrics };
        }),
      );
    }
  }
}
