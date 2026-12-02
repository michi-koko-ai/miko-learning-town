// Classroom interpreter for the two specific py_trees shapes at Komorebi Crossing.
export const cases = {
  gate: { id: "D12", kind: "bridge", weather: "OC" },
  ferry: { id: "F23", kind: "choice", weather: "COO" },
  maple: { id: "M41", kind: "choice", weather: "COCOO" },
  dusk: { id: "M52", kind: "choice", weather: "OCC" },
};
export const defaults = {
  sequenceMemory: true,
  selectorMemory: true,
  reuseTicket: false,
};
export function validate(order, policy) {
  if (
    !order ||
    typeof order.id !== "string" ||
    !/^[A-Za-z0-9_-]{1,16}$/.test(order.id) ||
    !["bridge", "choice"].includes(order.kind) ||
    typeof order.weather !== "string" ||
    !/^[OC]{1,8}$/.test(order.weather)
  )
    throw Error(
      "Use a ticket ID, a bridge or choice tree, and one to eight O/C signals.",
    );
  if (
    !policy ||
    !Object.keys(defaults).every((k) => typeof policy[k] === "boolean")
  )
    throw Error("Each switch must be true or false.");
}
// Start a fresh order. The receipt ledger outlives a running leaf in that order.
export function simulate(order, policy) {
  validate(order, policy);
  const state = { bridge: 0, ferry: 0, previous: null, charges: 0 },
    frames = [];
  for (const signal of order.weather) {
    const events = [],
      open = signal === "O";
    function cancel(route) {
      if (state[route] === 1) events.push(route + ":invalid");
      state[route] = 0;
    }
    function move(route) {
      if (route === "ferry" && state.ferry === 0) {
        if (policy.reuseTicket && state.charges) events.push("ferry:reuse1");
        else events.push("ferry:ticket" + ++state.charges);
      }
      state[route]++;
      events.push(route + ":step" + state[route]);
      return state[route] === 1 ? "RUNNING" : "SUCCESS";
    }
    let route = null,
      root = "FAILURE";
    const skipBridge =
      order.kind === "choice" &&
      policy.selectorMemory &&
      state.previous === "ferry";
    if (!skipBridge) {
      const resumeBridge = policy.sequenceMemory && state.bridge === 1;
      if (!resumeBridge) events.push("permit:" + (open ? "open" : "closed"));
      if (resumeBridge || open) {
        route = "bridge";
        root = move(route);
        if (order.kind === "choice" && state.previous === "ferry")
          cancel("ferry");
      } else cancel("bridge");
    }
    if (!route && order.kind === "choice") {
      route = "ferry";
      root = move(route);
    }
    state.previous = route;
    frames.push({
      bell: frames.length + 1,
      signal,
      events,
      route,
      root,
      charges: state.charges,
    });
    if (root !== "RUNNING") break;
  }
  return frames;
}
export function judge(frames) {
  const last = frames.at(-1);
  return {
    delivered: last?.root === "SUCCESS",
    permit: frames.every(
      (f) => f.signal === "O" || !f.events.includes("bridge:step2"),
    ),
    priority: frames.every(
      (f) => f.route === (f.signal === "O" ? "bridge" : "ferry"),
    ),
    fare: !!last && last.charges <= 1,
  };
}
export function replay(record) {
  if (record?.format !== "komorebi-1")
    throw Error("Expected a Komorebi Crossing route card.");
  return simulate(record.order, record.policy);
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const fs = await import("node:fs"),
    { pathToFileURL } = await import("node:url");
  if (
    pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url
  ) {
    const [flag, file] = process.argv.slice(2);
    if (flag === "--replay" && file)
      console.log(
        JSON.stringify(
          replay(JSON.parse(fs.readFileSync(file, "utf8"))),
          null,
          2,
        ),
      );
    else if (!flag || flag === "--demo")
      for (const sequenceMemory of [false, true])
        console.log(
          JSON.stringify(simulate(cases.gate, { ...defaults, sequenceMemory })),
        );
    else {
      console.error("Use --demo or --replay FILE.");
      process.exitCode = 2;
    }
  }
}
