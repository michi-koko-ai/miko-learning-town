export const routes = ["baton", "box"],
  rules = ["off", "Michi", "Koko", "both"];
export const stations = ["intake", "kiln", "pack"];
export const bins = ["outer", "inner", "tool", "off"];
export const stamps = [
  "intake Michi",
  "intake Koko",
  "mold",
  "cast",
  "serial",
  "release Koko",
  "release Michi",
];
export const names = {
  "intake Michi": "Michi admits the order",
  "intake Koko": "Koko admits a new order",
  mold: "Check the mold",
  cast: "Cast the bell",
  serial: "Read the serial",
  "release Koko": "Check Koko’s slip",
  "release Michi": "Check Michi’s receipt",
  "turn Michi": "Michi spends one turn",
  "turn Koko": "Koko spends one turn",
  "ribbon refused": "Ribbon missing",
  "purse empty": "Shared purse empty",
};
export const binNames = {
  outer: "Festival ticket",
  inner: "Koko’s inner ticket",
  tool: "Kiln tool",
  off: "Unused here",
};
export const workshop = (route) => ({ route, outer: 4, inner: 4, rule: "off" });
export const commissions = [
  {
    title: "The bell with no receipt",
    brief:
      "Give the baton team exactly two festival turns. Leave ribbon inspection off. Predict what survives when its ticket stops.",
    config: { route: "baton", outer: 2, inner: 1, rule: "off" },
  },
  {
    title: "Two beats on each ticket",
    brief:
      "Michi must sign. Give each run exactly two turns. Leave ribbon inspection off. Can four model calls fit?",
    config: { route: "box", outer: 2, inner: 2, rule: "off" },
  },
  {
    title: "One beat inside the box",
    brief:
      "Keep Michi’s festival ticket at two turns and lend Koko just one. Leave ribbon inspection off. What reaches the rack?",
    config: { route: "box", outer: 2, inner: 1, rule: "off" },
  },
  {
    title: "A ribbon for the guest",
    brief:
      "Use a box and two turns per ticket. The workshop sends a plain internal slip. Require the ribbon when Michi releases the guest’s receipt.",
    config: { route: "box", outer: 2, inner: 2, rule: "Michi" },
  },
];
export function validConfig(c) {
  return (
    !!c &&
    routes.includes(c.route) &&
    [c.outer, c.inner].every((v) => Number.isInteger(v) && v >= 1 && v <= 4) &&
    rules.includes(c.rule)
  );
}
export function key(c) {
  if (!validConfig(c)) throw Error("Invalid forge settings.");
  return [c.route, c.outer, c.route === "box" ? c.inner : 1, c.rule].join("/");
}
export function board(route) {
  return Object.fromEntries(
    stamps.map((s) => [
      s,
      ["mold", "cast", "serial"].includes(s)
        ? "tool"
        : s === "intake Michi"
          ? "outer"
          : route === "box"
            ? s === "release Michi"
              ? "outer"
              : "inner"
            : s === "release Koko"
              ? "outer"
              : "off",
    ]),
  );
}
export function fire(c, coins = null) {
  if (coins !== null && (!Number.isInteger(coins) || coins < 1 || coins > 4))
    throw Error("Expected one to four shared chimes.");
  if (!validConfig(c)) throw Error("Invalid forge settings.");
  const events = ["intake Michi"],
    bells = [],
    budget = { outer: c.outer, inner: c.inner };
  const done = (status, signer = null, receipt = null) => ({
    events,
    bells,
    status,
    signer,
    receipt,
  });
  const spend = (who, lane) => {
    if (!budget[lane]) return false;
    if (coins === 0) {
      events.push("purse empty");
      return false;
    }
    if (coins !== null) coins--;
    budget[lane]--;
    events.push("turn " + who);
    return true;
  };
  spend("Michi", "outer");
  const helper = c.route === "box",
    lane = helper ? "inner" : "outer";
  if (helper) events.push("intake Koko");
  if (!spend("Koko", lane))
    return done(events.at(-1) === "purse empty" ? "purse empty" : "turn cap");
  events.push("mold", "cast", "serial");
  bells.push("K1");
  if (!spend("Koko", lane))
    return done(events.at(-1) === "purse empty" ? "purse empty" : "turn cap");
  events.push("release Koko");
  if (c.rule === "both" || c.rule === "Koko") {
    events.push("ribbon refused");
    return done("ribbon refused");
  }
  if (!helper) return done("delivered", "Koko", "Plain slip K1");
  if (!spend("Michi", "outer"))
    return done(events.at(-1) === "purse empty" ? "purse empty" : "turn cap");
  events.push("release Michi");
  return done("delivered", "Michi", "Ribbon receipt K1");
}
export const raceJobs = [
  ["baton", 3],
  ["box", 3],
  ["box", 4],
];
export function raceRun(route, coins) {
  return fire(
    { route, outer: route === "baton" ? 3 : 2, inner: 2, rule: "off" },
    coins,
  );
}
export function raceMatches(record, i) {
  const job = raceJobs[i];
  return (
    !!job &&
    record?.route === job[0] &&
    record.coins === job[1] &&
    same(record.run, raceRun(...job))
  );
}
export function atBeat(c, run, cursor) {
  const events = run.events.slice(0, cursor),
    nested = c.route === "box";
  const turns = events.filter((e) => e.startsWith("turn "));
  const inner = nested ? turns.filter((e) => e === "turn Koko").length : 0;
  const open =
    events.includes("intake Koko") && !events.includes("release Koko");
  return {
    events,
    outer: turns.length - inner,
    inner,
    open,
    bells: events.includes("cast") ? 1 : 0,
    who:
      events.at(-1) === "cast"
        ? "Kiln"
        : open
          ? "Koko"
          : !nested && events.includes("turn Michi")
            ? "Koko"
            : "Michi",
  };
}
export function matches(i, c) {
  return (
    validConfig(c) &&
    i >= 0 &&
    i < commissions.length &&
    key(c) === key(commissions[i].config)
  );
}
export const outcome = (r) => ({
  status: r.status,
  bells: r.bells.length,
  signer: r.signer,
});
export function same(a, b) {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]))
  );
}
export function review(j) {
  if (
    j?.version !== 1 ||
    !Array.isArray(j.orders) ||
    j.orders.length !== 2 ||
    !Array.isArray(j.boards) ||
    j.boards.length !== 2 ||
    !Array.isArray(j.cases) ||
    j.cases.length !== 4
  )
    throw Error("An incomplete forge journal.");
  for (const [i, route] of routes.entries()) {
    if (
      !same(j.orders[i], { route, run: fire(workshop(route)) }) ||
      !same(j.boards[i], board(route))
    )
      throw Error("A route or stamp disagrees.");
  }
  j.cases.forEach((c, i) => {
    if (!matches(i, c.config)) throw Error("Wrong commission settings.");
    const run = fire(c.config);
    if (!same(c.run, run) || !same(c.prediction, outcome(run)))
      throw Error("A predicted or recorded run disagrees.");
  });
  if (
    j.race !== undefined &&
    (!Array.isArray(j.race) || j.race.length > 3 || !j.race.every(raceMatches))
  )
    throw Error("The shared purse disagrees.");
  return "Verified two orders, two stamp boards and four bell commissions.";
}
