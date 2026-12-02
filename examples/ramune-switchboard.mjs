// Run "node ramune-switchboard.mjs" to reproduce the counter receipts.
export const locations = ["desk", "icebox", "pantry", "pier", "cart"];
export const labels = {
  desk: "Read order ticket",
  icebox: "Look in the icebox",
  pantry: "Look in the pantry",
  pier: "Ask at the pier",
  cart: "Visit the melon cart",
  handoff: "Ask the innkeeper",
};
export const cases = {
  blue: {
    label: "Blue crate",
    id: "R12",
    kind: "blue",
    home: "icebox",
    note: "Blue crate. The blue cord leads to the icebox.",
  },
  red: {
    label: "Red crate",
    id: "R27",
    kind: "red",
    home: "pantry",
    note: "Red crate. The red cord leads to the pantry.",
  },
  moved: {
    label: "Festival crate",
    id: "R41",
    kind: "forwarded",
    home: "cart",
    note: "A boat keeper collected the crate. Ask beside the ferry bell.",
  },
  missing: {
    label: "Rainy-day crate",
    id: "R58",
    kind: "forwarded",
    home: null,
    note: "A boat keeper collected the crate. Ask beside the ferry bell.",
  },
};
export const defaultWire = { blue: "icebox", red: "pantry" };
export const draftFacts = { fruit: "yuzu", price: 3 };
export function checkSign(draft) {
  return draft.fruit === draftFacts.fruit && draft.price === draftFacts.price;
}
export function start(key, mode, wire = defaultWire) {
  return { key, mode, wire: { ...wire }, left: 3, status: "open", trace: [] };
}
export function readPlace(key, place) {
  const order = cases[key];
  if (place === "desk")
    return { code: order.kind, text: order.id + " · " + order.note };
  if (place === order.home)
    return {
      tag: order.id,
      text:
        "Crate tag " +
        order.id +
        " matches the order. Michi signs the receipt.",
    };
  if (place === "pier" && order.kind === "forwarded")
    return {
      text: "The pier keeper saw the melon seller wheel the crate away.",
    };
  if (place === "cart" && key === "missing")
    return {
      tag: "R50",
      text: "The cart carries R50. Nobody here can confirm the location of R58.",
    };
  return { text: "No matching crate at this stop." };
}
export function wiredMove(run) {
  if (run.status !== "open") return null;
  if (!run.trace.length) return "desk";
  const code = run.trace.at(-1).observation.code;
  return code === "blue" || code === "red" ? run.wire[code] : "handoff";
}
export function advance(run, proposal) {
  if (run.status !== "open") return run;
  const scripted = run.mode === "wire";
  const action = scripted ? wiredMove(run) : proposal;
  if (!locations.includes(action) && action !== "handoff") return run;
  if (action === "handoff") return { ...run, status: "handoff" };
  const observation = readPlace(run.key, action);
  const left = run.left - 1;
  const status =
    observation.tag === cases[run.key].id
      ? "found"
      : left === 0
        ? "budget"
        : "open";
  return {
    ...run,
    left,
    status,
    trace: [
      ...run.trace,
      {
        action,
        owner: scripted ? "Route table" : "Scout proposal",
        observation,
      },
    ],
  };
}
export function executeWire(key, wire) {
  let r = start(key, "wire", wire);
  while (r.status === "open") r = advance(r);
  return r;
}
export function actions(run) {
  return run.trace.map((step) => step.action);
}
export function sameReceipts(a, b) {
  return (
    a.key === b.key &&
    a.status === b.status &&
    JSON.stringify(
      a.trace.map(({ action, observation }) => [action, observation]),
    ) ===
      JSON.stringify(
        b.trace.map(({ action, observation }) => [action, observation]),
      )
  );
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1] &&
  process.argv[1] !== "-"
) {
  const { realpath } = await import("node:fs/promises"),
    { pathToFileURL } = await import("node:url");
  if (import.meta.url === pathToFileURL(await realpath(process.argv[1])).href)
    console.log(
      JSON.stringify(
        Object.keys(cases).map((k) => executeWire(k, defaultWire)),
        null,
        2,
      ),
    );
}
