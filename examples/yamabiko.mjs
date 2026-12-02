// A small executable model of one interruptible bakery node and two external tools.
// A task stores ordered replies. The oven and courier store their own receipts.
export const broken = ["bake", "send", "guard", "ship"];
export const repaired = ["send", "guard", "bake", "ship"];
export const original = ["wrap", ...repaired];
export const reordered = ["send", "wrap", "guard", "bake", "ship"];
export const keys = ["none", "attempt", "order", "shared"];
export const lines = {
  wrap: 'wrapped = interrupt("Wrap the bun?")',
  send: 'approved = interrupt("Send this order?")',
  guard: "if (!approved) return hold()",
  bake: "oven.bake(ticket, key)",
  ship: "courier.send(ticket, wrapped, key)",
};
export function validRecipe(recipe) {
  return (
    Array.isArray(recipe) &&
    [4, 5].includes(recipe.length) &&
    new Set(recipe).size === recipe.length &&
    repaired.every((id) => recipe.includes(id)) &&
    recipe.every((id) => Object.hasOwn(lines, id))
  );
}
export function openOrder({
  ticket = "MOON-17",
  recipe = broken,
  policy = "none",
  fault = null,
  ledger = [],
} = {}) {
  if (
    typeof ticket !== "string" ||
    !ticket ||
    !validRecipe(recipe) ||
    !keys.includes(policy) ||
    ![null, "bake", "ship"].includes(fault)
  )
    throw TypeError("Invalid shift setup.");
  return {
    ticket,
    recipe: [...recipe],
    policy,
    fault,
    crashed: false,
    ledger: structuredClone(ledger),
    answers: [],
    attempt: 1,
    pc: 0,
    slot: 0,
    locals: {},
    status: "running",
    waiting: null,
    log: [],
  };
}
function enter(s) {
  s.attempt++;
  s.pc = 0;
  s.slot = 0;
  s.locals = {};
  s.status = "running";
  s.waiting = null;
}
function stamp(s, event, more = {}) {
  s.log.push({ event, attempt: s.attempt, line: s.pc + 1, ...more });
}
function stop(s, reason) {
  s.status = "invalid";
  stamp(s, "invalid", { reason });
  return s;
}
export function receiptKey(ticket, op, policy, attempt) {
  switch (policy) {
    case "none":
      return null;
    case "attempt":
      return [ticket, op, attempt].join("/");
    case "order":
      return [ticket, op].join("/");
    case "shared":
      return op;
    default:
      throw TypeError("Unknown receipt key policy.");
  }
}
export function step(input) {
  if (input.status !== "running") return input;
  const s = structuredClone(input),
    op = s.recipe[s.pc];
  if (!op) {
    s.status = "done";
    stamp(s, "done");
    return s;
  }
  if (op === "send" || op === "wrap") {
    const slot = s.slot,
      a = s.answers[slot];
    if (!a) {
      s.waiting = { question: op, slot };
      s.status = "waiting";
      stamp(s, "wait", { op, slot });
      return s;
    }
    s.locals[op] = a.value;
    s.slot++;
    stamp(s, "read", { op, slot, origin: a.question, value: a.value });
  } else if (op === "guard") {
    if (typeof s.locals.send !== "boolean")
      return stop(s, "No approval reply has reached the guard.");
    if (!s.locals.send) {
      s.status = "held";
      stamp(s, "hold");
      return s;
    }
    stamp(s, "guard");
  } else {
    if (
      op === "ship" &&
      (!s.locals.send ||
        !s.ledger.some((r) => r.ticket === s.ticket && r.op === "bake"))
    )
      return stop(s, "The courier needs an approved order and a baked bun.");
    const key = receiptKey(s.ticket, op, s.policy, s.attempt);
    const match = key === null ? null : s.ledger.find((r) => r.key === key);
    const wrapped = op === "ship" && !!s.locals.wrap;
    if (match && (match.ticket !== s.ticket || match.wrapped !== wrapped))
      return stop(
        s,
        "The same receipt key was already used for a different order or wrapping request.",
      );
    if (!match)
      s.ledger.push({
        ticket: s.ticket,
        op,
        key,
        wrapped,
        id: s.ledger.length + 1,
      });
    stamp(s, match ? "reuse" : "effect", {
      op,
      key,
      id: match?.id ?? s.ledger.length,
    });
    if (s.fault === op && !s.crashed) {
      s.crashed = true;
      s.status = "crashed";
      stamp(s, "lost", { op });
      return s;
    }
  }
  s.pc++;
  return s;
}
export function reply(input, ticket, value, nextRecipe = input.recipe) {
  if (
    input.status !== "waiting" ||
    ticket !== input.ticket ||
    typeof value !== "boolean" ||
    !validRecipe(nextRecipe)
  )
    return input;
  const s = structuredClone(input),
    { question, slot } = s.waiting;
  s.answers.push({ question, value });
  stamp(s, "reply", { op: question, slot, value });
  s.recipe = [...nextRecipe];
  enter(s);
  stamp(s, "reenter");
  return s;
}
export function retry(input) {
  if (input.status !== "crashed") return input;
  const s = structuredClone(input);
  enter(s);
  stamp(s, "reenter");
  return s;
}
export function runUntilPause(s) {
  while (s.status === "running") s = step(s);
  return s;
}
export function runShift(
  settings = {},
  { wrap = true, send = true, changeAt = null, replacement = null } = {},
) {
  let s = openOrder(settings);
  for (let turn = 0; turn < 8; turn++) {
    s = runUntilPause(s);
    if (s.status === "crashed") {
      s = retry(s);
      continue;
    }
    if (s.status !== "waiting") return s;
    const q = s.waiting.question;
    s = reply(
      s,
      s.ticket,
      q === "wrap" ? wrap : send,
      changeAt === s.waiting.slot && replacement ? replacement : s.recipe,
    );
  }
  throw Error("Shift exceeded the supported number of turns.");
}
export function counts(s, ticket = s.ticket) {
  const forTicket = s.ledger.filter((r) => r.ticket === ticket);
  return {
    buns: forTicket.filter((r) => r.op === "bake").length,
    deliveries: forTicket.filter((r) => r.op === "ship").length,
  };
}
export function checkRecipe(recipe) {
  const waiting = runUntilPause(openOrder({ recipe })),
    accepted = runShift({ recipe }),
    declined = runShift({ recipe }, { send: false });
  const a = counts(accepted),
    d = counts(declined);
  const pass =
    waiting.status === "waiting" &&
    counts(waiting).buns === 0 &&
    accepted.status === "done" &&
    a.buns === 1 &&
    a.deliveries === 1 &&
    declined.status === "held" &&
    d.buns === 0 &&
    d.deliveries === 0;
  return { waiting, accepted, declined, pass };
}
export function nightWatch(policy, fault = "ship") {
  const results = [];
  let ledger = [];
  for (const [ticket, send] of [
    ["MOON-17", true],
    ["PLUM-18", true],
    ["TEA-19", false],
  ]) {
    const run = runShift(
      { ticket, recipe: original, policy, fault, ledger },
      { send, wrap: ticket === "MOON-17" },
    );
    results.push(run);
    ledger = run.ledger;
  }
  const matched = results.map((s, i) => {
    const n = i === 2 ? 0 : 1,
      { buns, deliveries } = counts(s);
    return s.status === (n ? "done" : "held") && buns === n && deliveries === n;
  });
  return { results, matched, pass: matched.every(Boolean) };
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { realpathSync, existsSync } = await import("node:fs"),
    { pathToFileURL } = await import("node:url");
  if (
    existsSync(process.argv[1]) &&
    pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url
  ) {
    const mode = process.argv[2] || "--night";
    if (mode === "--night") {
      const { pass, results } = nightWatch("order");
      console.log(
        JSON.stringify(
          {
            pass,
            orders: results.map((s) => ({
              ticket: s.ticket,
              status: s.status,
              ...counts(s),
            })),
          },
          null,
          2,
        ),
      );
    } else if (["--echo", "--swap", "--pin"].includes(mode)) {
      const s =
        mode === "--echo"
          ? runShift()
          : runShift(
              { recipe: original },
              {
                send: false,
                changeAt: 1,
                replacement: mode === "--swap" ? reordered : original,
              },
            );
      console.log(
        JSON.stringify(
          { status: s.status, ...counts(s), ledger: s.ledger, trace: s.log },
          null,
          2,
        ),
      );
    } else {
      console.error("Choose --echo, --swap, --pin or --night.");
      process.exitCode = 2;
    }
  }
}
