// The shop is a deterministic teaching model. The native Pi runs are in examples/sensu/.
export const guests = [
  {
    name: "Koko",
    gate: "Pear",
    bell: "six",
    sketch: "Amber",
    pattern: "wisteria",
    voice: true,
    time: false,
  },
  {
    name: "Hana",
    gate: "Willow",
    bell: "three",
    sketch: "Pear",
    pattern: "koi",
    voice: true,
    time: true,
  },
  {
    name: "Sora",
    gate: "Maple",
    bell: "eight",
    sketch: "Willow",
    pattern: "moon",
    voice: false,
    time: true,
  },
  {
    name: "Tama",
    gate: "Plum",
    bell: "two",
    sketch: "Maple",
    pattern: "paws",
    voice: false,
    time: false,
  },
  {
    name: "Yuzu",
    gate: "Reed",
    bell: "five",
    sketch: "Plum",
    pattern: "yuzu",
    voice: true,
    time: false,
  },
  {
    name: "Aki",
    gate: "Iris",
    bell: "four",
    sketch: "Reed",
    pattern: "heron",
    voice: true,
    time: true,
  },
  {
    name: "Fuyu",
    gate: "Pine",
    bell: "one",
    sketch: "Iris",
    pattern: "snow",
    voice: false,
    time: true,
  },
  {
    name: "Momo",
    gate: "Peach",
    bell: "nine",
    sketch: "Pine",
    pattern: "star",
    voice: false,
    time: false,
  },
];
export const floors = [
  {
    title: "Lantern Mouse",
    guestIds: [0, 1],
    tale: "Two travelers want spoken directions. Hana needs the bell as well. Paint each requested detail on the fan and spend at most three lines on their model slips.",
    budget: 3,
  },
  {
    title: "Paper Bat",
    guestIds: [2, 3],
    tale: "Two sleeping kittens need printed fans. Send no model slips and end both runs at the counter. Only Sora needs the bell.",
    budget: 0,
  },
  {
    title: "Twin-Tail Fan Spirit",
    guestIds: [4, 5, 6, 7],
    tale: "The spirit mixes speaking and paper-only guests in one shift. Serve all four with one folding rule and three lines of model ink.",
    budget: 3,
  },
];
export const fields = ["gate", "bell", "pattern"];
export const routes = {
  fan: "Fan only",
  slip: "Model slip only",
  both: "Fan and model slip",
  asked: "Fan + slip when asked aloud",
  off: "Leave blank",
};
export const stops = {
  never: "Keep running",
  paper: "Finish for paper-only guests",
  always: "Always finish",
};
export const initial = {
  gate: "fan",
  bell: "fan",
  pattern: "fan",
  lookup: "never",
  paint: "never",
  seal: "final",
};
export function valid(rule) {
  return (
    Boolean(rule) &&
    fields.every(
      (k) => typeof rule[k] === "string" && Object.hasOwn(routes, rule[k]),
    ) &&
    ["lookup", "paint"].every(
      (k) => typeof rule[k] === "string" && Object.hasOwn(stops, rule[k]),
    ) &&
    ["final", "preview"].includes(rule.seal)
  );
}
export function serve(guest, rule) {
  if (!valid(rule)) throw Error("Unknown fold or finish rule.");
  const required = guest.time ? ["gate", "bell"] : ["gate"];
  const payloads = {
    lookup: { content: {}, details: {} },
    paint: { content: {}, details: {} },
  };
  for (const field of fields) {
    const to = rule[field],
      tool = payloads[field === "pattern" ? "paint" : "lookup"];
    const value =
      field === "gate" && rule.seal === "preview" ? guest.sketch : guest[field];
    if (["both", "fan", "asked"].includes(to)) tool.details[field] = value;
    if (
      ["both", "slip"].includes(to) ||
      (to === "asked" && guest.voice && required.includes(field))
    )
      tool.content[field] = value;
  }
  const fan = { ...payloads.lookup.details, ...payloads.paint.details };
  const slip = { ...payloads.lookup.content, ...payloads.paint.content };
  const finish = (key) =>
    rule[key] === "always" || (rule[key] === "paper" && !guest.voice);
  const anotherTurn = !(finish("lookup") && finish("paint"));
  // The answering policy only reads fields from the next input.
  const wire = anotherTurn ? slip : null;
  const enough = wire !== null && required.every((k) => Object.hasOwn(wire, k));
  const answer = enough
    ? "Collect at " +
      wire.gate +
      " Gate" +
      (guest.time ? " at bell " + wire.bell : "") +
      "."
    : anotherTurn
      ? "Please check the missing ticket detail."
      : null;
  const printOK = [...required, "pattern"].every((k) => fan[k] === guest[k]);
  const replyOK = guest.voice
    ? enough && required.every((k) => wire[k] === guest[k])
    : !anotherTurn;
  return {
    name: guest.name,
    payloads,
    fan,
    slip,
    wire,
    anotherTurn,
    answer,
    printOK,
    replyOK,
    lines: Object.keys(slip).length,
  };
}
export function fight(index, rule) {
  const floor = floors[index];
  if (!floor) throw Error("Unknown floor.");
  const runs = floor.guestIds.map((id) => serve(guests[id], rule));
  const ink = runs.reduce((sum, r) => sum + r.lines, 0);
  return {
    runs,
    ink,
    won: runs.every((r) => r.printOK && r.replyOK) && ink <= floor.budget,
  };
}
export function cleared(rules) {
  if (!Array.isArray(rules)) return 0;
  let count = 0;
  for (const rule of rules.slice(0, floors.length)) {
    if (!valid(rule) || !fight(count, rule).won) break;
    count++;
  }
  return count;
}

if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { readFile } = await import("node:fs/promises");
    const { isDeepStrictEqual } = await import("node:util");
    if (!process.argv[2]) throw Error("Pass your downloaded sensu-shift.json.");
    const report = JSON.parse(await readFile(process.argv[2], "utf8"));
    if (report.version !== 1 || !Number.isInteger(report.level))
      throw Error("Invalid shift.");
    const again = fight(report.level, report.rule);
    if (!isDeepStrictEqual(again, report.attempt))
      throw Error("Replay differs from the saved shift.");
    console.log(
      "Replayed " +
        again.runs.length +
        " guests at " +
        floors[report.level].title +
        " · " +
        again.ink +
        " lines · " +
        (again.won ? "cleared" : "needs repair"),
    );
  }
}
