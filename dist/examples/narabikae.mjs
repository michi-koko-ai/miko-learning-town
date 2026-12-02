// A deterministic harness over native model captures. Lookup tools run on each call.
export const windows = { gate: "Gate clerk", fare: "Fare clerk" };
export const boards = [
  { name: "Morning ferry", gate: "Pear Gate", fare: "Two coins" },
  { name: "Evening ferry", gate: "Willow Gate", fare: "Four coins" },
  { name: "Festival ferry", gate: "Lantern Gate", fare: "Three coins" },
];
export const cards = [
  { first: "gate", badge: "A" },
  { first: "fare", badge: "A" },
  { first: "gate", badge: "B" },
  { first: "fare", badge: "B" },
];
export const patterns = {
  A: "Always chooses badge A",
  B: "Always chooses badge B",
  top: "Always visits the first listed window",
  bottom: "Always visits the second listed window",
  gate: "Always calls the gate clerk",
  fare: "Always calls the fare clerk",
};
export const cutoffs = [0, 0.5, 1, 1.5, 2, 3, 4];
export const blanks = ["none", "empty", "dots", "hello"];
export const baseRule = { few: false, blank: "none", threshold: 0 };
const odds = (row) => Math.log(row.mass[0] / row.mass[1]);
export function validRule(rule) {
  return (
    Boolean(rule) &&
    typeof rule.few === "boolean" &&
    blanks.includes(rule.blank) &&
    cutoffs.includes(rule.threshold)
  );
}
export function menu(first, badge) {
  if (!Object.hasOwn(windows, first) || !["A", "B"].includes(badge))
    throw Error("Unknown sign.");
  return [first, first === "gate" ? "fare" : "gate"].map((tool) => ({
    tool,
    badge: tool === "gate" ? badge : badge === "A" ? "B" : "A",
  }));
}
export function letter(data, key, card) {
  if (!Number.isInteger(card) || !cards[card]) throw Error("Unknown menu.");
  const { first, badge } = cards[card],
    row = data.letters.find(
      (r) => r.key === key && r.first === first && r.badge === badge,
    );
  if (!row) throw Error("Missing model capture.");
  const choice = row.mass[0] >= row.mass[1] ? "A" : "B",
    signs = menu(first, badge);
  return {
    row,
    choice,
    tool: signs.find((s) => s.badge === choice).tool,
    signs,
  };
}
export function dispatch(tool, boardIndex) {
  if (!Number.isInteger(boardIndex) || !boards[boardIndex])
    throw Error("Unknown sailing.");
  if (tool === null)
    return {
      tool: null,
      value: null,
      answer: "Ask the stationmaster to clarify the request.",
    };
  if (!Object.hasOwn(windows, tool)) throw Error("Unknown tool.");
  const board = boards[boardIndex],
    value = board[tool];
  return {
    tool,
    value,
    answer:
      tool === "gate"
        ? "Board at " + value + "."
        : "The fare is " + value.toLowerCase() + ".",
  };
}
export function candidates(data, key, opened) {
  if (
    !Array.isArray(opened) ||
    opened.some((i) => !Number.isInteger(i) || !cards[i])
  )
    throw Error("Unknown evidence.");
  return Object.keys(patterns).filter((rule) =>
    opened.every((id) => {
      const { choice, tool, signs } = letter(data, key, id);
      if (rule === "A" || rule === "B") return rule === choice;
      if (rule === "top" || rule === "bottom")
        return signs[rule === "top" ? 0 : 1].tool === tool;
      return rule === tool;
    }),
  );
}
export function decision(data, key, rule) {
  if (!validRule(rule)) throw Error("Unknown dispatch rule.");
  const row = data.words.find((r) => r.key === key && r.few === rule.few);
  if (!row) throw Error("No recorded question.");
  const neutral =
    rule.blank === "none"
      ? null
      : data.words.find((r) => r.key === rule.blank && r.few === rule.few);
  const raw = odds(row),
    baseline = neutral ? odds(neutral) : 0,
    score = raw - baseline;
  const tool =
    Math.abs(score) <= rule.threshold ? null : score > 0 ? "gate" : "fare";
  return { row, raw, baseline, score, tool };
}
export function shift(data, panel, rule, board = 0) {
  if (!["practice", "transfer"].includes(panel) || !validRule(rule))
    throw Error("Invalid shift.");
  const tickets = Object.entries(data.guests)
    .filter(([, g]) => g.panel === panel)
    .map(([key, g]) => {
      const d = decision(data, key, rule),
        receipt = dispatch(d.tool, board);
      // Only the independent scorekeeper compares the dispatch with the authored job.
      const outcome =
        d.tool === null
          ? "refer"
          : g.expected === null
            ? "incomplete"
            : g.expected === d.tool
              ? "correct"
              : "wrong";
      return { key, expected: g.expected, score: d.score, ...receipt, outcome };
    });
  return {
    tickets,
    correct: tickets.filter((r) => r.outcome === "correct").length,
    wrong: tickets.filter((r) => r.outcome === "wrong").length,
    incomplete: tickets.filter((r) => r.outcome === "incomplete").length,
    referred: tickets.filter((r) => r.outcome === "refer").length,
    automatic: tickets.filter((r) => r.tool !== null).length,
  };
}
export function verifyDossier(data, floor, receipt) {
  if (!receipt) return false;
  if (floor < 2 && Number.isInteger(floor) && floor >= 0) {
    const key = ["platform", "coins"][floor];
    if (
      !Array.isArray(receipt.cards) ||
      receipt.cards.length !== 2 ||
      receipt.cards[0] !== 0 ||
      new Set(receipt.cards).size !== receipt.cards.length ||
      !receipt.cards.every((i) => Number.isInteger(i) && cards[i])
    )
      return false;
    const remain = candidates(data, key, receipt.cards);
    return remain.length === 1 && remain[0] === receipt.claim;
  }
  if (
    floor !== 2 ||
    !validRule(receipt.rule) ||
    receipt.rule.blank === "none" ||
    !data.guests[receipt.helped] ||
    !data.guests[receipt.missed]
  )
    return false;
  const current = shift(data, "transfer", receipt.rule),
    raw = shift(data, "transfer", {
      ...receipt.rule,
      blank: "none",
      threshold: 0,
    });
  return (
    current.tickets.some(
      (r, i) =>
        r.key === receipt.helped &&
        r.outcome === "correct" &&
        raw.tickets[i].outcome === "wrong",
    ) &&
    current.tickets.some(
      (r) =>
        r.key === receipt.missed && ["wrong", "incomplete"].includes(r.outcome),
    )
  );
}
export function earned(data, dossiers) {
  let n = 0;
  if (Array.isArray(dossiers))
    for (const receipt of dossiers.slice(0, 3)) {
      if (!verifyDossier(data, n, receipt)) break;
      n++;
    }
  return n;
}
export function replay(data, report) {
  if (report?.version !== 1 || report.revision !== data.revision)
    throw Error("Different capture or ticket format.");
  return shift(data, report.panel, report.rule, report.board);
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
    const data = JSON.parse(
        await readFile(
          new URL("./narabikae-records.json", import.meta.url),
          "utf8",
        ),
      ),
      report = JSON.parse(await readFile(process.argv[2], "utf8")),
      result = replay(data, report);
    if (!isDeepStrictEqual(result, report.result))
      throw Error("Changed dispatch receipt.");
    console.log(
      result.tickets.length +
        " guests replayed · " +
        result.correct +
        " matching lookups · " +
        result.referred +
        " referrals",
    );
  }
}
