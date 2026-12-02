// A tiny typed instruction set. The interpreter only reads a ticket and returns quantities.
export const tiles = {
  guests: { label: "Guests", unit: "guests", symbol: "G" },
  rate: { label: "Stars per guest", unit: "stars/guest", symbol: "R" },
  stock: { label: "Pantry stars", unit: "stars", symbol: "S" },
  bag: { label: "Stars per bag", unit: "stars/bag", symbol: "B" },
  twelve: { label: "Literal 12 stars", unit: "stars", symbol: "12" },
  times: {
    label: "Multiply",
    symbol: "×",
    expects: ["guests", "stars/guest"],
    unit: "stars",
    calc: (a, b) => a * b,
    expr: (a, b) => "(" + a + " × " + b + ")",
  },
  plus: {
    label: "Add",
    symbol: "+",
    expects: ["stars", "stars"],
    unit: "stars",
    calc: (a, b) => a + b,
    expr: (a, b) => "(" + a + " + " + b + ")",
  },
  short: {
    label: "Take from pantry",
    symbol: "−",
    expects: ["stars", "stars"],
    unit: "stars",
    calc: (need, stock) => Math.max(0, need - stock),
    expr: (a, b) => "max(0, " + a + " − " + b + ")",
  },
  down: {
    label: "Round bags down",
    symbol: "⌊÷⌋",
    expects: ["stars", "stars/bag"],
    unit: "bags",
    calc: (a, b) => Math.floor(a / b),
    expr: (a, b) => "floor(" + a + " ÷ " + b + ")",
  },
  up: {
    label: "Round bags up",
    symbol: "⌈÷⌉",
    expects: ["stars", "stars/bag"],
    unit: "bags",
    calc: (a, b) => Math.ceil(a / b),
    expr: (a, b) => "ceil(" + a + " ÷ " + b + ")",
  },
};
export const totalRecipe = ["guests", "rate", "times"];
export const shortageRecipe = [...totalRecipe, "stock", "short"];
export const bagRecipe = [...shortageRecipe, "bag", "up"];
// Passes three shop tickets by exploiting their pantry sizes while ignoring attendance.
export const shortcutRecipe = [
  "twelve",
  "twelve",
  "plus",
  "stock",
  "stock",
  "plus",
  "stock",
  "plus",
  "short",
  "bag",
  "down",
];
export const downRecipe = [...shortageRecipe, "bag", "down"];
export const tickets = {
  matsuri: { name: "Lantern crew", guests: 4, rate: 3, stock: 2, bag: 5 },
  bridge: { name: "Bridge dancers", guests: 5, rate: 3, stock: 2, bag: 5 },
  pantry: { name: "Tea-room cats", guests: 2, rate: 2, stock: 9, bag: 4 },
  drums: { name: "Taiko drummers", guests: 6, rate: 2, stock: 5, bag: 4 },
};
export const seals = ["bridge", "pantry", "drums"];
export function compile(program, expected) {
  const stack = [];
  let formula = "";
  const fail = (index, reason) => ({ ok: false, index, reason, formula: "" });
  if (!Array.isArray(program) || program.length > 15)
    return fail(0, "The slate holds at most fifteen tiles.");
  for (const [i, id] of program.entries()) {
    if (typeof id !== "string" || !Object.hasOwn(tiles, id))
      return fail(i, "Unknown tile. Choose one from the counter.");
    const t = tiles[id];
    if (!t.expects) {
      stack.push({ unit: t.unit, expr: id === "twelve" ? "12" : id });
      continue;
    }
    if (stack.length < 2)
      return fail(
        i,
        t.label + " needs two quantities. Put its two input tiles first.",
      );
    const right = stack.pop(),
      left = stack.pop();
    const units = [left.unit, right.unit],
      reversed =
        id === "times" &&
        units[0] === t.expects[1] &&
        units[1] === t.expects[0];
    if (!reversed && !units.every((u, j) => u === t.expects[j]))
      return fail(
        i,
        t.label +
          " needs " +
          t.expects.join(" and ") +
          ". The two quantities here are " +
          units.join(" and ") +
          ".",
      );
    stack.push({ unit: t.unit, expr: t.expr(left.expr, right.expr) });
  }
  if (stack.length !== 1)
    return fail(
      program.length,
      stack.length
        ? "The slate still holds " +
            stack.length +
            " quantities. Combine them into one answer."
        : "The slate is empty. Add a ticket value to begin.",
    );
  if (stack[0].unit !== expected)
    return fail(
      program.length,
      "This ticket asks for " +
        expected +
        ". The recipe returns " +
        stack[0].unit +
        ".",
    );
  formula = stack[0].expr;
  return { ok: true, formula, unit: expected };
}
export function execute(program, ticket, expected = "bags") {
  const checked = compile(program, expected),
    trace = [];
  if (!checked.ok) return { status: "rejected", checked, trace };
  const stack = [];
  for (const [index, id] of program.entries()) {
    const tile = tiles[id];
    let value;
    if (tile.expects) {
      const right = stack.pop(),
        left = stack.pop();
      value = tile.calc(left, right);
    } else if (id === "twelve") value = 12;
    else {
      value = ticket?.[id];
      if (value == null)
        return { status: "missing", field: id, checked, trace };
      if (
        !Number.isSafeInteger(value) ||
        value < 0 ||
        (id === "bag" && value === 0)
      )
        return {
          status: "invalid",
          reason:
            id === "bag"
              ? "Bag size must be a positive whole number."
              : "Ticket quantities must be nonnegative whole numbers.",
          checked,
          trace,
        };
    }
    if (!Number.isSafeInteger(value))
      return {
        status: "invalid",
        reason: "The count is too large for this slate.",
        checked,
        trace,
      };
    stack.push(value);
    trace.push({ index, id, value, unit: tile.unit, stack: [...stack] });
  }
  return { status: "done", value: stack[0], unit: expected, checked, trace };
}
// Allocate physical stock first, then full purchased bags. A spare bag fails the minimum order.
export function pack(ticket, bags) {
  for (const k of ["guests", "rate", "stock", "bag"]) {
    if (!Number.isSafeInteger(ticket[k]) || ticket[k] < 0)
      throw RangeError("Incomplete ticket");
  }
  if (!Number.isSafeInteger(bags) || bags < 0 || ticket.bag === 0)
    throw RangeError("Invalid bag count");
  const requested = ticket.guests * ticket.rate;
  const pantryUsed = Math.min(requested, ticket.stock),
    missingBefore = requested - pantryUsed;
  const loose = bags * ticket.bag;
  if (!Number.isSafeInteger(requested) || !Number.isSafeInteger(loose))
    throw RangeError("The order is too large for this slate.");
  const filled = pantryUsed + Math.min(missingBefore, loose);
  const short = requested - filled,
    spare = loose - Math.min(missingBefore, loose);
  return {
    requested,
    pantryUsed,
    bags,
    filled,
    short,
    spare,
    accepted: short === 0 && (bags === 0 || spare < ticket.bag),
  };
}
export function delivery(program, ticket) {
  const run = execute(program, ticket, "bags");
  if (run.status !== "done") return { run, tray: null };
  const field = ["guests", "rate", "stock", "bag"].find(
    (k) => ticket?.[k] == null,
  );
  if (field) return { run, tray: null, packing: { status: "missing", field } };
  try {
    return { run, tray: pack(ticket, run.value) };
  } catch (e) {
    if (!(e instanceof RangeError)) throw e;
    return {
      run,
      tray: null,
      packing: { status: "invalid", reason: e.message },
    };
  }
}
export function puzzleCheck(program, kind) {
  const pool = Object.values(tickets);
  return pool.every((t) => {
    const r = execute(program, t, "stars");
    const need = t.guests * t.rate;
    return (
      r.status === "done" &&
      r.value === (kind === "total" ? need : Math.max(0, need - t.stock))
    );
  });
}
export function counterexample(guests) {
  const ticket = { ...tickets.matsuri, guests };
  const floor = delivery(downRecipe, ticket),
    ceil = delivery(bagRecipe, ticket);
  return {
    ticket,
    floor,
    ceil,
    separates: floor.tray.accepted !== ceil.tray.accepted,
  };
}
// Replay individual candy moves so that every filled slot and spare star survives reload.
export function pourState(guests, opened = false, moves = []) {
  const pair = counterexample(guests),
    t = pair.ticket,
    initial = pair.floor.tray;
  const counts = Array.from({ length: guests }, (_, g) =>
    Math.max(0, Math.min(t.rate, initial.filled - g * t.rate)),
  );
  let bagLeft = opened && pair.separates ? t.bag : 0;
  const accepted = [];
  for (const g of Array.isArray(moves) ? moves.slice(0, t.bag) : []) {
    if (
      bagLeft &&
      Number.isInteger(g) &&
      g >= 0 &&
      g < counts.length &&
      counts[g] < t.rate
    ) {
      counts[g]++;
      bagLeft--;
      accepted.push(g);
    }
  }
  const empty = counts.reduce((n, c) => n + t.rate - c, 0);
  return {
    guests,
    opened: opened && pair.separates,
    moves: accepted,
    counts,
    bagLeft,
    empty,
    won: pair.separates && empty === 0,
  };
}
export function consult(ticket, reply) {
  if (ticket.guests != null) return { status: "known", ticket };
  if (reply == null) return { status: "held", ticket, receipt: null };
  if (!Number.isSafeInteger(reply) || reply < 0)
    return { status: "invalid", ticket, receipt: null };
  return { status: "answered", ticket: { ...ticket, guests: reply } };
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { existsSync, realpathSync } = await import("node:fs"),
    { pathToFileURL } = await import("node:url");
  if (
    existsSync(process.argv[1]) &&
    pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url
  ) {
    const args = process.argv.slice(2),
      program = args.includes("--round-down") ? downRecipe : bagRecipe;
    let ticket = { ...tickets.bridge },
      consultation = null;
    if (args.includes("--missing") || args.includes("--ask")) {
      ticket.guests = null;
      consultation = consult(ticket, args.includes("--ask") ? 5 : null);
      ticket = consultation.ticket;
    }
    const { run, tray } = delivery(program, ticket);
    console.log(
      JSON.stringify(
        {
          ticket,
          program,
          consultation,
          status: run.status,
          trace: run.trace,
          tray,
        },
        null,
        2,
      ),
    );
  }
}
