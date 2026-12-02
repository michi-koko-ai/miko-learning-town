// A guest fixes the required branches before dispatch. Each branch produces one charm.
export const charms = ["fan", "crane"];
export const menus = {
  fan: ["fan"],
  crane: ["crane"],
  both: ["fan", "crane"],
  blank: [],
};
export const places = ["fan", "crane", "wrap"];
export const joins = ["any", "all", "selected"];
const has = (obj, key) => typeof key === "string" && Object.hasOwn(obj, key);
export function fresh(menu, join) {
  if (!has(menus, menu) || !joins.includes(join))
    throw Error("Unknown fair ticket");
  return {
    menu,
    join,
    place: "wrap",
    crane: 0,
    got: [],
    wraps: [],
    events: [],
    note: menus[menu].length
      ? "Read the ticket, then visit a requested stall."
      : "A blank ticket goes to the help desk. Ask the guest to choose a charm.",
  };
}
export function ready(s) {
  return menus[s.menu].every((k) => s.got.includes(k));
}
function gate(join, selected, delivered) {
  const needed = join === "all" ? charms : selected;
  return (
    selected.length > 0 &&
    (join === "any"
      ? delivered.length > 0
      : needed.every((k) => delivered.includes(k)))
  );
}
export function play(s, action) {
  if (s.events.length >= 60) return false;
  if (places.includes(action)) {
    s.place = action;
    s.note =
      "At the " +
      { fan: "fan stall.", crane: "crane stall.", wrap: "wrapping counter." }[
        action
      ];
  } else if (action === "work") {
    const k = s.place;
    if (!menus[s.menu].includes(k) || s.got.includes(k)) return false;
    if (k === "crane" && ++s.crane < 3) {
      s.note =
        s.crane === 1
          ? "Koko folded the crane. Its branch is still running."
          : "The painted crane is drying. The wrapper has no crane receipt yet.";
    } else {
      s.got.push(k);
      s.note = "Delivered the " + k + ". ";
      if (gate(s.join, menus[s.menu], s.got)) {
        s.wraps.push([...s.got].sort());
        s.note +=
          "Michi wrapped rake " +
          s.wraps.length +
          " with " +
          s.wraps.at(-1).join(" and ") +
          ".";
      } else s.note += "The wrapping rule kept the counter waiting.";
    }
  } else return false;
  s.events.push(action);
  return true;
}
export function replay(t) {
  if (
    !t ||
    !has(menus, t.menu) ||
    !joins.includes(t.join) ||
    !Array.isArray(t.events) ||
    t.events.length > 60
  )
    return null;
  const s = fresh(t.menu, t.join);
  for (const event of t.events) if (!play(s, event)) return null;
  return s;
}
export function verdict(s) {
  if (!ready(s)) return "working";
  if (!menus[s.menu].length) return "ask";
  if (!s.wraps.length) return "waiting";
  return s.wraps.length === 1 && s.wraps[0].length === menus[s.menu].length
    ? "one"
    : "extra";
}
export function witnessed(i, key, t) {
  const s = replay(t);
  if (!s || s.place !== "wrap") return false;
  if (i === 0 && s.menu === "fan")
    return key === "wait"
      ? s.join === "all" && verdict(s) === "waiting"
      : key === "wrap" && s.join === "selected" && verdict(s) === "one";
  if (i === 1 && s.menu === "both")
    return key === "early"
      ? s.join === "any" && verdict(s) === "extra"
      : key === "together" && s.join === "selected" && verdict(s) === "one";
  return false;
}
export const orders = {
  K12: { guest: "Koko", issue: 2, needs: ["fan", "crane"] },
  T08: { guest: "Tama", issue: 1, needs: ["fan"] },
  R03: { guest: "Ren", issue: 1, needs: [] },
};
const envelope = (ticket, issue, charm, status = "ok") => ({
  ticket,
  issue,
  charm,
  status,
});
export const mail = {
  old: envelope("K12", 1, "crane"),
  tama: envelope("T08", 1, "fan"),
  fan: envelope("K12", 2, "fan"),
  crane: envelope("K12", 2, "crane"),
  fail: envelope("K12", 2, "crane", "failed"),
  unasked: envelope("T08", 1, "crane"),
  blank: envelope("R03", 1, "fan"),
};
export const night = [
  "old",
  "tama",
  "fan",
  "fan",
  "unasked",
  "fail",
  "crane",
  "crane",
];
export const options = {
  scope: ["guest", "issue"],
  join: joins,
  failure: ["drop", "hold"],
  seal: ["again", "once"],
};
export function ruleOK(r) {
  return (
    !!r &&
    Object.entries(options).every(([key, values]) => values.includes(r[key]))
  );
}
export const reference = {
  scope: "issue",
  join: "selected",
  failure: "hold",
  seal: "once",
};
function desk() {
  return Object.fromEntries(
    Object.keys(orders).map((k) => [
      k,
      { got: [], failed: [], dropped: [], wraps: [], seen: [] },
    ]),
  );
}
function sourceFits(id, r) {
  const m = mail[id],
    o = orders[m.ticket];
  return (
    o.needs.includes(m.charm) && (r.scope === "guest" || m.issue === o.issue)
  );
}
export function target(id) {
  return sourceFits(id, reference) ? mail[id].ticket : "archive";
}
function record(board, id, r, tick) {
  const m = mail[id],
    o = orders[m.ticket],
    bin = board[m.ticket];
  if (!sourceFits(id, r))
    return "Filed in the archive. This slip does not belong to a requested branch of this ticket issue.";
  const part = m.charm;
  const token = [m.issue, part, m.status].join("/");
  if (r.seal === "once" && bin.seen.includes(token))
    return "Already recorded. The repeated slip adds no second rake.";
  bin.seen.push(token);
  if (m.status === "failed") {
    if (bin.got.includes(part))
      return "A success is already on file for this branch.";
    const list = r.failure === "hold" ? bin.failed : bin.dropped;
    if (!list.includes(part)) list.push(part);
  } else {
    if (!bin.got.includes(part)) bin.got.push(part);
    bin.failed = bin.failed.filter((x) => x !== part);
    bin.dropped = bin.dropped.filter((x) => x !== part);
  }
  const selected = o.needs.filter((x) => !bin.dropped.includes(x));
  const release =
    gate(r.join, selected, bin.got) &&
    (!bin.wraps.length || r.seal === "again");
  if (release) {
    bin.wraps.push({ tick, parts: [...bin.got].sort() });
    return (
      "Wrapped " +
      m.ticket +
      " with " +
      bin.wraps.at(-1).parts.join(" and ") +
      "."
    );
  }
  if (bin.failed.length)
    return (
      "Hold the order for a retry. Its " +
      bin.failed.join(" and ") +
      " branch failed."
    );
  if (bin.wraps.length) return "This guest already has a wrapped rake.";
  return "Receipt filed. The wrapper is waiting for the rest of this order.";
}
export function fileNight(decisions) {
  if (!Array.isArray(decisions) || decisions.length > night.length) return null;
  const board = desk(),
    log = [];
  for (const [i, choice] of decisions.entries()) {
    const id = night[i];
    if (choice !== target(id)) return null;
    log.push(record(board, id, reference, i + 1));
  }
  return { board, log, index: decisions.length };
}
export const plays = [
  { name: "One working stall", tape: ["tama"] },
  { name: "Long crane route", tape: ["fan", "crane"] },
  { name: "Crane arrives first", tape: ["crane", "fan"] },
  { name: "A previous ticket issue", tape: ["old", "fan", "crane"] },
  { name: "One helper fails, then retries", tape: ["fan", "fail", "crane"] },
  {
    name: "Two guests and two repeated slips",
    tape: ["fan", "tama", "fan", "crane", "tama", "crane"],
  },
  {
    name: "An unrequested charm and a blank ticket",
    tape: ["blank", "unasked", "tama"],
  },
];
function runTape(r, tape) {
  const board = desk(),
    trace = [];
  for (const [i, id] of tape.entries()) {
    const note = record(board, id, r, i + 1);
    trace.push({ id, note, board: structuredClone(board) });
  }
  return { board, trace };
}
function compare(trace, expected) {
  for (const [i, frame] of trace.entries())
    for (const ticket of Object.keys(orders)) {
      const actual = frame.board[ticket],
        wanted = expected[i].board[ticket];
      for (const key of ["got", "failed", "dropped", "wraps"])
        if (JSON.stringify(actual[key]) !== JSON.stringify(wanted[key]))
          return { tick: i + 1, ticket, key };
    }
  return null;
}
export function festival(r) {
  if (!ruleOK(r)) throw Error("Invalid wrapping rule");
  return plays.map(({ name, tape }) => {
    const { board, trace } = runTape(r, tape),
      issue = compare(trace, runTape(reference, tape).trace);
    return {
      name,
      pass: !issue,
      issue,
      notes: trace.map((f) => f.note),
      wraps: Object.fromEntries(
        Object.entries(board).map(([k, b]) => [k, b.wraps]),
      ),
    };
  });
}
export function manifest(proofs, files, r) {
  if (
    !Array.isArray(proofs) ||
    !["wait", "wrap"].every((k) => witnessed(0, k, proofs[0]?.[k])) ||
    !["early", "together"].every((k) => witnessed(1, k, proofs[1]?.[k])) ||
    fileNight(files)?.index !== night.length
  )
    throw Error("Missing fair receipts");
  return { edition: 1, proofs, files, rule: r, performances: festival(r) };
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
    const m = JSON.parse(await readFile(process.argv[2], "utf8"));
    if (!isDeepStrictEqual(m, manifest(m.proofs, m.files, m.rule)))
      throw Error("Changed fair evidence");
    console.log(
      "Replayed the daytime orders, eight night envelopes and seven festival cases.",
    );
  }
}
