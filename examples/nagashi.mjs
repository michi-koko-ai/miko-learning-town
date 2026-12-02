// The planner emits references. The dispatcher resolves a reference only after its producer finishes.
export const names = {
  ticket: "Read ticket",
  rinse: "Rinse noodles",
  garnish: "Pick topping",
  chill: "Chill noodles",
  serve: "Serve bowl",
  ask: "Ask diner",
  backup: "Fetch yuzu",
};
const types = {
  ticket: "order",
  rinse: "rinsed noodles",
  garnish: "topping",
  chill: "cold noodles",
  serve: "bowl",
  ask: "reply",
  backup: "topping",
};
export const sockets = [
  {
    key: "order",
    job: "garnish",
    input: "order",
    type: "order",
    source: "ticket",
  },
  {
    key: "rinse",
    job: "chill",
    input: "batch",
    type: "rinsed noodles",
    source: "rinse",
  },
  {
    key: "noodles",
    job: "serve",
    input: "noodles",
    type: "cold noodles",
    source: "chill",
  },
  {
    key: "topping",
    job: "serve",
    input: "topping",
    type: "topping",
    source: "garnish",
  },
];
export const wiring = Object.fromEntries(sockets.map((s) => [s.key, s.source]));
const ids = ["ticket", "rinse", "garnish", "chill", "serve"];
export function compile(wires) {
  const inputs = Object.fromEntries(ids.map((id) => [id, {}]));
  for (const s of sockets) {
    const ref = wires[s.key];
    if (!ids.includes(ref))
      throw Error(names[s.job] + " needs a source for " + s.input + ".");
    inputs[s.job][s.input] = ref;
  }
  const seen = new Set(),
    path = new Set();
  function walk(id) {
    if (path.has(id))
      throw Error(
        "Cycle at " +
          names[id] +
          ". A tool cannot wait on its own downstream result.",
      );
    if (seen.has(id)) return;
    path.add(id);
    Object.values(inputs[id]).forEach(walk);
    path.delete(id);
    seen.add(id);
  }
  ids.forEach(walk);
  for (const s of sockets) {
    const ref = wires[s.key];
    if (types[ref] !== s.type)
      throw Error(
        names[s.job] +
          " needs " +
          s.type +
          ". " +
          names[ref] +
          " returns " +
          types[ref] +
          ".",
      );
  }
  return inputs;
}
function node(id, duration, release, refs) {
  return {
    id,
    duration,
    release,
    refs,
    status: "pending",
    start: null,
    end: null,
    worker: null,
    args: null,
    out: null,
  };
}
export function kitchen(options = {}, wires = wiring) {
  const config = {
    workers: 2,
    mode: "ready",
    stock: "full",
    guest: "approved",
    flavour: "plum",
    rinseTicks: 3,
    short: false,
    ...options,
  };
  if (
    ![1, 2].includes(config.workers) ||
    !["ready", "stream", "batch"].includes(config.mode) ||
    !["full", "empty"].includes(config.stock) ||
    !["approved", "ask", "decline"].includes(config.guest) ||
    !["plum", "shiso"].includes(config.flavour) ||
    !Number.isInteger(config.rinseTicks) ||
    config.rinseTicks < 1 ||
    config.rinseTicks > 6
  )
    throw Error("Unknown shift settings");
  if (config.short && config.stock !== "full")
    throw Error("The two-call tutorial requires a stocked topping.");
  const refs = compile(wires),
    durations = [2, config.rinseTicks, 2, 2, 1],
    nodes = {};
  ids.forEach((id, i) => {
    if (config.short && id !== "ticket" && id !== "garnish") return;
    const release =
      config.mode === "stream" ? i : config.mode === "batch" ? 4 : 0;
    nodes[id] = node(id, durations[i], release, refs[id]);
  });
  return {
    config,
    time: 0,
    nodes,
    log: [],
    outcome: null,
    receipt: null,
    revised: false,
  };
}
export function availability(s, id, worker) {
  const n = s.nodes[id];
  if (!n) return "Unknown tool.";
  if (s.outcome) return "This shift is closed.";
  if (n.status !== "pending") return names[id] + " is " + n.status + ".";
  if (s.time < n.release) return "The planner has not sent this call yet.";
  for (const ref of Object.values(n.refs))
    if (s.nodes[ref]?.status !== "done")
      return "Wait for " + names[ref] + " to return a usable result.";
  const busy = Object.values(s.nodes)
    .filter((t) => t.status === "running")
    .map((t) => t.worker);
  if (
    worker !== undefined &&
    (!Number.isInteger(worker) ||
      worker < 0 ||
      worker >= s.config.workers ||
      busy.includes(worker))
  )
    return "That cook is busy or off shift.";
  return busy.length >= s.config.workers
    ? "All cooks are busy. Ring the bell to advance their work."
    : "";
}
export function launch(s, id, worker) {
  const reason = availability(s, id, worker);
  if (reason) return { ok: false, note: reason };
  const n = s.nodes[id],
    tasks = Object.values(s.nodes);
  const assigned =
    worker ??
    Array.from({ length: s.config.workers }, (_, i) => i).find(
      (i) => !tasks.some((t) => t.status === "running" && t.worker === i),
    );
  n.worker = assigned;
  n.start = s.time;
  n.end = s.time + n.duration;
  n.status = "running";
  n.args = Object.fromEntries(
    Object.entries(n.refs).map(([key, ref]) => [key, s.nodes[ref].out]),
  );
  s.log.push({
    time: s.time,
    event: "start",
    id,
    worker: assigned,
    refs: { ...n.refs },
  });
  return {
    ok: true,
    note:
      names[id] +
      " started on " +
      (assigned === 0 ? "Michi’s" : "Koko’s") +
      " flume.",
  };
}
function output(s, n) {
  const a = n.args,
    c = s.config;
  switch (n.id) {
    case "ticket":
      return {
        kind: "order",
        order: "N7",
        wanted: c.flavour,
        permitsYuzu: c.guest === "approved",
      };
    case "rinse":
      return { kind: "rinsed noodles", batch: "B2" };
    case "chill":
      return { kind: "cold noodles", batch: a.batch.batch };
    case "garnish":
      return c.stock === "empty"
        ? { kind: "sold out", wanted: a.order.wanted, available: "yuzu" }
        : { kind: "topping", order: a.order.order, flavour: a.order.wanted };
    case "ask":
      return {
        kind: "reply",
        approved: c.guest !== "decline",
        order: a.order.order,
      };
    case "backup":
      if (!a.order.permitsYuzu && !a.permission?.approved)
        throw Error("Missing permission");
      return { kind: "topping", order: a.order.order, flavour: "yuzu" };
    case "serve":
      return {
        kind: "bowl",
        order: a.topping.order,
        batch: a.noodles.batch,
        flavour: a.topping.flavour,
      };
  }
}
export function tick(s) {
  if (s.outcome) return { ok: false, note: "This shift is closed." };
  s.time++;
  for (const n of Object.values(s.nodes)) {
    if (n.status !== "running" || n.end !== s.time) continue;
    n.out = output(s, n);
    n.status = n.out.kind === "sold out" ? "failed" : "done";
    s.log.push({
      time: s.time,
      event: n.status,
      id: n.id,
      worker: n.worker,
      out: n.out,
    });
    if (n.id === "serve") {
      s.receipt = n.out;
      s.outcome = "served";
    }
    if (s.config.short && n.id === "garnish" && n.status === "done")
      s.outcome = "topped";
    if (n.id === "ask" && !n.out.approved) s.outcome = "handed back";
  }
  if (s.outcome === "handed back")
    for (const n of Object.values(s.nodes))
      if (n.status === "running") {
        n.status = "cancelled";
        n.end = s.time;
        s.log.push({
          time: s.time,
          event: "cancelled",
          id: n.id,
          worker: n.worker,
        });
      }
  return { ok: true, note: "Bell " + s.time + " rang." };
}
export function revise(s, choice) {
  if (
    s.outcome ||
    s.revised ||
    s.nodes.garnish.status !== "failed" ||
    !s.nodes.serve
  )
    return { ok: false, note: "Wait for the sold-out reply before revising." };
  if (!["switch", "ask"].includes(choice))
    return { ok: false, note: "Choose a change to the plan." };
  if (choice === "switch" && !s.nodes.ticket.out.permitsYuzu)
    return {
      ok: false,
      note: "The ticket gives no permission for yuzu. Ask the diner first.",
    };
  const refs = { order: "ticket" };
  if (choice === "ask") {
    s.nodes.ask = node("ask", 1, s.time, { order: "ticket" });
    refs.permission = "ask";
  }
  s.nodes.backup = node("backup", 2, s.time, refs);
  s.nodes.serve.refs.topping = "backup";
  s.revised = true;
  s.log.push({
    time: s.time,
    event: "replan",
    id: "serve",
    from: "garnish",
    to: "backup",
    consent: choice,
  });
  return {
    ok: true,
    note: "The bowl now waits for Fetch yuzu. Completed noodle work stays in the run.",
  };
}
export function move(s, cmd) {
  if (cmd === "tick") return tick(s);
  if (cmd === "switch" || cmd === "ask-diner")
    return revise(s, cmd === "switch" ? "switch" : "ask");
  const match =
    typeof cmd === "string" && /^start:([a-z]+)(?::([01]))?$/.exec(cmd);
  return match
    ? launch(s, match[1], match[2] === undefined ? undefined : Number(match[2]))
    : { ok: false, note: "Unknown move." };
}
export function simulate(options = {}, wires = wiring) {
  const s = kitchen(options, wires);
  while (!s.outcome && s.time < 80) {
    if (s.nodes.garnish.status === "failed" && !s.revised && !s.config.short)
      revise(s, s.nodes.ticket.out.permitsYuzu ? "switch" : "ask");
    for (const id of Object.keys(s.nodes))
      if (!availability(s, id)) launch(s, id);
    tick(s);
  }
  return s;
}
export function work(s) {
  return Object.values(s.nodes).reduce(
    (n, t) =>
      n +
      (t.start !== null ? Math.max(0, Math.min(s.time, t.end) - t.start) : 0),
    0,
  );
}
export function trace(s) {
  return Object.values(s.nodes)
    .filter((n) => n.start !== null)
    .sort((a, b) => a.start - b.start || a.worker - b.worker)
    .map(({ id, start, end, worker, refs, out }) => ({
      id,
      start,
      end,
      worker,
      refs,
      out,
    }));
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { realpath } = await import("node:fs/promises"),
    { pathToFileURL } = await import("node:url");
  const entry = await realpath(process.argv[1]).catch(() => null);
  if (entry && pathToFileURL(entry).href === import.meta.url) {
    const s = simulate(
      process.argv.includes("--sold-out")
        ? { stock: "empty", guest: "ask" }
        : { mode: "stream" },
    );
    console.log(
      JSON.stringify(
        {
          bells: s.time,
          work: work(s),
          outcome: s.outcome,
          receipt: s.receipt,
          trace: trace(s),
        },
        null,
        2,
      ),
    );
  }
}
