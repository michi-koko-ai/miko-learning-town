// Each card describes a possible request. Only the route affects canopy fit.
export const canopies = { moon: "Moonfold", maple: "Maplewing" };
export const plans = {
  gate: { name: "Narrow moon gate", fit: "moon" },
  pair: { name: "Two-cat picnic", fit: "maple" },
};
export const cards = Object.entries(plans).flatMap(([route, plan]) =>
  ["fish", "flower"].map((charm) => ({ route, charm, fit: plan.fit })),
);
export const tickets = [
  {
    id: "UM-11",
    guest: "Mugi",
    mark: "gate",
    route: "gate",
    charm: "flower",
    speaks: true,
    note: "“One loan, please. I’m going through the narrow moon gate.”",
    goal: "Use a fact that already settles the action. The lucky charm on Mugi’s bag is still a mystery.",
  },
  {
    id: "UM-12",
    guest: "Koko",
    mark: null,
    route: "pair",
    charm: "fish",
    speaks: true,
    note: "“An umbrella for this afternoon, please!”",
    goal: "Choose a question whose reply changes which umbrella fits. A stock lookup can show both sizes.",
  },
  {
    id: "UM-13",
    guest: "Ame the frog",
    mark: null,
    route: "gate",
    charm: "flower",
    speaks: false,
    note: "“The ferry captain is choosing our outing. Can you help me get ready?”",
    goal: "Handle a missing answer. Keep the ticket open when the guest still cannot tell you which route they will take.",
  },
];
export function possible(ticket, answers = {}) {
  return cards.filter(
    (c) =>
      (!ticket.mark || c.route === ticket.mark) &&
      (!answers.route ||
        answers.route === "unknown" ||
        c.route === answers.route) &&
      (!answers.charm || c.charm === answers.charm),
  );
}
export function fits(pool) {
  return [...new Set(pool.map((c) => c.fit))];
}
export function reply(ticket, field) {
  return field === "route"
    ? ticket.speaks
      ? ticket.route
      : "unknown"
    : ticket.charm;
}
export function newTicket(index = 0) {
  return { index, inspected: false, asked: [], pending: null, done: null };
}
export function observations(run) {
  return Object.fromEntries(
    run.asked.map((k) => [k, reply(tickets[run.index], k)]),
  );
}
export function move(run, op) {
  const guest = tickets[run.index];
  if (run.done) return "This counter slip is complete.";
  if (op === "read" && !run.inspected) {
    run.inspected = true;
    return "";
  }
  if (!run.inspected)
    return "Read the rack first so your model sees what each canopy can do.";
  if (op === "listen" && run.pending) {
    run.asked.push(run.pending);
    run.pending = null;
    return "";
  }
  if (run.pending)
    return "A question is waiting on this ticket. Open the guest’s reply.";
  if (["route", "charm"].includes(op) && !run.asked.includes(op)) {
    run.pending = op;
    return "";
  }
  const answers = observations(run),
    viable = fits(possible(guest, answers));
  if (op === "hold") {
    if (viable.length === 1)
      return "The evidence already supports one canopy. Ring its loan bell.";
    if (answers.route !== "unknown")
      return "The guest is here. Ask about their outing before parking the ticket.";
  } else if (Object.hasOwn(canopies, op)) {
    if (viable.length !== 1)
      return "Two different loans still fit the evidence. A guess could send two cats into the rain. Ask about the outing.";
    if (viable[0] !== op)
      return (
        plans[guest.route].name +
        " requires " +
        canopies[viable[0]] +
        ". Check the rack tags."
      );
  } else return "Choose a move on this ticket.";
  run.done = op;
  return "";
}
// Restore by replaying permitted moves against the current rules.
export function restore(data) {
  if (!Number.isInteger(data?.index) || !tickets[data.index])
    return newTicket();
  const run = newTicket(data.index);
  if (data.inspected !== true) return run;
  move(run, "read");
  for (const field of Array.isArray(data.asked) ? data.asked.slice(0, 2) : []) {
    if (["route", "charm"].includes(field) && !move(run, field))
      move(run, "listen");
  }
  if (["route", "charm"].includes(data.pending)) move(run, data.pending);
  if (["moon", "maple", "hold"].includes(data.done)) move(run, data.done);
  return run;
}
export const shifts = {
  festival: { name: "Lantern festival", known: 6 },
  fog: { name: "Fog ferry", known: 1 },
};
function manifest(shift) {
  // Two clear tickets, followed by eight unmarked tickets with alternating routes.
  return Array.from({ length: 10 }, (_, i) => {
    const c = cards[(Math.floor(i / 2) % 2) + (i % 2) * 2];
    return {
      ...c,
      mark: i < 2 ? c.route : null,
      speaks: i < 2 || i - 2 < shifts[shift].known,
      id: "F" + (i + 1),
    };
  });
}
export function simulate(shift, rule) {
  const rows = manifest(shift).map((t) => {
    const field = t.mark ? rule.clear : rule.mixed,
      isQuestion = ["route", "charm"].includes(field);
    let hint = isQuestion ? reply(t, field) : null;
    const possibilities = fits(
      possible(t, isQuestion ? { [field]: hint } : {}),
    );
    const action =
      field === "hold"
        ? "hold"
        : possibilities.length === 1
          ? possibilities[0]
          : rule.fallback;
    const wrong = action !== "hold" && action !== t.fit;
    const points =
      (action === "hold" ? 0 : wrong ? -8 : 4) - (isQuestion ? 1 : 0);
    return {
      id: t.id,
      mark: t.mark,
      field,
      hint,
      action,
      wrong,
      points,
      fit: t.fit,
    };
  });
  return {
    rows,
    total: rows.reduce((v, r) => v + r.points, 0),
    wrong: rows.filter((r) => r.wrong).length,
    questions: rows.filter((r) => r.hint !== null).length,
    loans: rows.filter((r) => r.action !== "hold").length,
  };
}
export function bestSafe(shift) {
  const totals = [];
  for (const clear of ["use", "route", "hold"])
    for (const mixed of ["use", "route", "charm", "hold"])
      for (const fallback of ["hold", "moon", "maple"]) {
        const r = simulate(shift, { clear, mixed, fallback });
        if (!r.wrong) totals.push(r.total);
      }
  return Math.max(...totals);
}
