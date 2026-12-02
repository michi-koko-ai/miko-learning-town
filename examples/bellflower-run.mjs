/* A deterministic world and three couriers. The policies receive only tool observations. */
export const shops = {
  bakery: { name: "Bakery", door: "playhouse.html#bakery" },
  school: { name: "Taiyaki School", door: "delivery.html#counter" },
  archive: { name: "Bell Archive", door: "catacomb.html#links" },
  bridge: { name: "Willow Footbridge", door: "index.html#play/q14" },
};
export const tickets = [
  { id: "B01", title: "The morning bun", first: "school", final: "school" },
  {
    id: "B02",
    title: "A different doorstep",
    first: "archive",
    final: "archive",
  },
  {
    id: "B03",
    title: "The forwarding slip",
    first: "school",
    final: "archive",
  },
  { id: "B04", title: "The lantern keeper", first: "archive", final: "bridge" },
  { id: "B05", title: "The smudged address", first: "school", final: null },
];
export const policies = {
  fixed: "Printed route",
  first: "Plan after pickup",
  feedback: "Read every reply",
};
export function begin(job, budget = 5) {
  if (!Number.isSafeInteger(budget) || budget < 1)
    throw RangeError("A delivery needs a positive tool budget");
  return {
    id: job.id,
    budget,
    events: [],
    authorized: null,
    revision: 0,
    receipt: null,
    caseNumber: null,
    status: "running",
  };
}
export function call(job, run, tool, where) {
  if (run.status !== "running") return run;
  if (!Object.hasOwn(shops, where)) return run;
  const next = { ...run, events: [...run.events] };
  const event = { tool, where };
  if (tool === "collect" && where === "bakery" && run.revision === 0) {
    next.revision = 1;
    next.authorized = job.first;
    Object.assign(event, {
      kind: "order",
      to: job.first,
      revision: 1,
      note:
        job.id +
        " · Bakery packed one bellflower bun for " +
        shops[job.first].name +
        ". This signed slip authorizes the first offer.",
    });
  } else if (tool === "offer" && where !== "bakery" && run.revision > 0) {
    if (where !== run.authorized) {
      Object.assign(event, {
        kind: "unmatched",
        note:
          shops[where].name +
          " cannot accept this slip. Koko keeps the bun. Check the last signed address.",
      });
    } else if (run.revision === 1 && job.final !== job.first) {
      next.revision = 2;
      next.authorized = job.final;
      if (job.final)
        Object.assign(event, {
          kind: "forward",
          to: job.final,
          revision: 2,
          note:
            "Keeper moved · New slip r2 names " +
            shops[job.final].name +
            ". The bun is still in Koko’s bag.",
        });
      else
        Object.assign(event, {
          kind: "unknown",
          revision: 2,
          note: "The keeper left. The forwarding line is smudged. There is no verified destination. The bakery can take an investigation ticket.",
        });
    } else {
      next.receipt = job.id + "-R" + run.revision;
      next.status = "delivered";
      Object.assign(event, {
        kind: "receipt",
        to: where,
        revision: run.revision,
        note:
          shops[where].name +
          " signed " +
          next.receipt +
          " for one bun. Koko’s bag is empty.",
      });
    }
  } else if (
    tool === "ask" &&
    where === "bakery" &&
    run.revision === 2 &&
    !run.authorized
  ) {
    next.caseNumber = job.id + "-HELP";
    next.status = "referred";
    Object.assign(event, {
      kind: "case",
      note:
        "Baker opened " +
        next.caseNumber +
        ". The bun is back in the bakery. The keeper’s address is still unknown.",
    });
  } else return run;
  next.events.push(event);
  if (next.status === "running" && next.events.length === next.budget)
    next.status = "exhausted";
  return next;
}
// A visible forwarding slip takes precedence over the older pickup slip. An unsuccessful
// offer at a different desk leaves the most recent signed instruction intact.
export function propose(events) {
  const observation = events
    .filter((e) =>
      ["order", "forward", "unknown", "receipt", "case"].includes(e.kind),
    )
    .at(-1);
  if (!observation) return { tool: "collect", where: "bakery" };
  if (observation.kind === "unknown") return { tool: "ask", where: "bakery" };
  if (observation.kind === "order" || observation.kind === "forward")
    return { tool: "offer", where: observation.to };
  return null;
}
export function replay(job, actions, budget = 5) {
  let run = begin(job, budget);
  for (const action of Array.isArray(actions) ? actions.slice(0, budget) : []) {
    const next = call(job, run, action?.tool, action?.where);
    if (next === run) break;
    run = next;
  }
  return run;
}
export function simulate(job, policy, budget) {
  let run = begin(job, budget);
  while (run.status === "running") {
    const n = run.events.length;
    const step =
      policy === "feedback"
        ? propose(run.events)
        : n === 0
          ? { tool: "collect", where: "bakery" }
          : n === 1
            ? {
                tool: "offer",
                where: policy === "fixed" ? "school" : run.events[0].to,
              }
            : null;
    if (!step) break;
    run = call(job, run, step.tool, step.where);
  }
  return run;
}
export function compare(policy, budget) {
  if (!Object.hasOwn(policies, policy) || ![2, 3].includes(budget))
    throw Error(
      "Choose one of the three named couriers and a two- or three-call budget",
    );
  const results = [];
  for (const first of ["school", "archive"]) {
    for (const final of [
      first,
      first === "school" ? "archive" : "school",
      "bridge",
      null,
    ]) {
      const job = { id: "C" + (results.length + 1), first, final };
      results.push({ job, run: simulate(job, policy, budget) });
    }
  }
  return {
    results,
    delivered: results.filter((r) => r.run.receipt).length,
    referred: results.filter((r) => r.run.caseNumber).length,
    calls: results.reduce((sum, r) => sum + r.run.events.length, 0),
  };
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1] &&
  process.argv[1] !== "-"
) {
  const { realpath } = await import("node:fs/promises"),
    { pathToFileURL } = await import("node:url");
  if (import.meta.url === pathToFileURL(await realpath(process.argv[1])).href) {
    const [policy = "feedback", budget = "3"] = process.argv.slice(2);
    console.log(JSON.stringify(compare(policy, Number(budget)), null, 2));
  }
}
