// Fixed, normalized model of hypothetical three-step inspection routes.
export const tree = {
  root: [
    ["market", 55],
    ["pier", 30],
    ["roof", 15],
  ],
  market: [
    ["awning", 45],
    ["stall", 32],
    ["alley", 23],
  ],
  pier: [
    ["wharf", 78],
    ["reed", 22],
  ],
  roof: [
    ["attic", 99],
    ["eave", 1],
  ],
  awning: [
    ["apple", 40],
    ["lily", 35],
    ["lemon", 25],
  ],
  stall: [
    ["plum", 85],
    ["radish", 15],
  ],
  alley: [
    ["barrel", 60],
    ["basket", 40],
  ],
  wharf: [
    ["ferry", 90],
    ["oar", 10],
  ],
  reed: [
    ["pond", 60],
    ["mud", 40],
  ],
  attic: [
    ["crane", 98],
    ["kite", 2],
  ],
  eave: [["tile", 100]],
};
export const names = {
  root: "Lantern gate",
  market: "Flower market",
  pier: "Ferry pier",
  roof: "Tiled rooftops",
  awning: "Red awning",
  stall: "Plum stall",
  alley: "Barrel lane",
  wharf: "Boat landing",
  reed: "Reed bend",
  attic: "Attic window",
  eave: "North eaves",
  apple: "Apple crate",
  lily: "Lily crate",
  lemon: "Lemon crate",
  plum: "Plum basket",
  radish: "Radish bin",
  barrel: "Oak cask",
  basket: "Wicker basket",
  ferry: "Ferry locker",
  oar: "Oar chest",
  pond: "Pond bench",
  mud: "Clay jar",
  crane: "Attic chest",
  kite: "Kite box",
  tile: "Tile cupboard",
};
const seals = {
  apple: ["K05", "blossom"],
  lily: ["K02", "lily"],
  lemon: ["K80", "sun"],
  plum: ["K17", "heron"],
  radish: ["K28", "leaf"],
  barrel: ["K67", "wave"],
  basket: ["K68", "star"],
  ferry: ["K71", "crane"],
  oar: ["K19", "moon"],
  pond: ["K30", "reed"],
  mud: ["K31", "reed"],
  crane: ["K17", "crane"],
  kite: ["K22", "kite"],
  tile: ["K40", "cloud"],
};
export const goal = Object.freeze({ ticket: "K17", seal: "crane" });
export const gate = () => ({ id: "root", path: [], weight: 100, logScore: 0 });
export const probability = (node) => Math.exp(node.logScore);
export const rank = (paths) =>
  [...paths].sort(
    (a, b) => b.logScore - a.logScore || a.id.localeCompare(b.id, "en"),
  );
export function proposals(roofWeight = 15) {
  if (!Number.isInteger(roofWeight) || roofWeight < 1 || roofWeight > 69)
    throw RangeError(
      "Rooftops need 1 to 69 percent; the pier keeps 30 percent.",
    );
  return [
    ["market", 70 - roofWeight],
    ["pier", 30],
    ["roof", roofWeight],
  ];
}
export function children(parent, roofWeight = 15) {
  if (!Object.hasOwn(tree, parent.id)) return [];
  return (parent.id === "root" ? proposals(roofWeight) : tree[parent.id]).map(
    ([id, weight]) => ({
      id,
      path: [...parent.path, id],
      weight,
      logScore: parent.logScore + Math.log(weight / 100),
    }),
  );
}
export function beamStep(frontier, width, reserve = null, roofWeight = 15) {
  if (width !== Infinity && (!Number.isInteger(width) || width < 1))
    throw RangeError("Choose a positive whole beam width");
  if (!frontier.length || frontier.some((p) => !Object.hasOwn(tree, p.id)))
    throw Error("Choose a full row of unfinished routes");
  const candidates = rank(frontier.flatMap((p) => children(p, roofWeight)));
  let kept = candidates.slice(0, width);
  if (reserve) {
    if (!["market", "pier", "roof"].includes(reserve))
      throw Error("Unknown district hint");
    const guided = candidates.find((p) => p.path[0] === reserve);
    if (guided && !kept.includes(guided))
      kept = rank([...kept.slice(0, -1), guided]);
  }
  return {
    parents: frontier,
    candidates,
    kept,
    cut: candidates.filter((p) => !kept.includes(p)),
  };
}
export function runBeam(width, reserve = null, roofWeight = 15) {
  let frontier = [gate()],
    expansions = 0;
  const frames = [];
  while (frontier.some((p) => Object.hasOwn(tree, p.id))) {
    expansions += frontier.length;
    const row = beamStep(frontier, width, reserve, roofWeight);
    frames.push(row);
    frontier = row.kept;
  }
  return { frames, final: frontier, expansions };
}
export function inspect(frontier, id) {
  if (!Object.hasOwn(seals, id) || !frontier.some((p) => p.id === id))
    throw Error("Inspect a complete route visible on this landing.");
  const [ticket, seal] = seals[id];
  return { site: id, ticket, seal };
}
export const matches = (slip, order = goal) =>
  !!slip && slip.ticket === order.ticket && slip.seal === order.seal;
export function deliver(slip, receipts, order = goal) {
  if (!slip || !Object.hasOwn(seals, slip.site))
    throw Error("Open the parcel tag before dispatch.");
  const [ticket, seal] = seals[slip.site];
  if (ticket !== slip.ticket || seal !== slip.seal || !matches(slip, order))
    throw Error(
      "Delivery held. Match both the ticket and the seal to Koko’s order.",
    );
  const old = receipts.find((r) => r.order === order.ticket);
  if (old) {
    if (old.site !== slip.site || old.seal !== slip.seal)
      throw Error("The existing receipt belongs to another parcel.");
    return receipts;
  }
  return [
    ...receipts,
    {
      order: order.ticket,
      site: slip.site,
      seal: slip.seal,
      receipt: "K17/night-gate/1",
    },
  ];
}
export const startWatch = () => ({
  open: [gate()],
  finished: [],
  expanded: [],
});
export function expandWatch(state, id) {
  const parent = state.open.find((p) => p.id === id);
  if (!parent) throw Error("That lantern is outside the open frontier.");
  const next = children(parent);
  return {
    open: rank([
      ...state.open.filter((p) => p.id !== id),
      ...next.filter((p) => Object.hasOwn(tree, p.id)),
    ]),
    finished: rank([
      ...state.finished,
      ...next.filter((p) => !Object.hasOwn(tree, p.id)),
    ]),
    expanded: [...state.expanded, id],
  };
}
// Every future edge is at most 1. An unfinished prefix is an upper bound on each of its completions.
export function certificate(state) {
  const best = state.finished[0],
    bound = state.open[0];
  return {
    best,
    bound,
    proven: !!best && (!bound || best.logScore >= bound.logScore),
  };
}
export function bestFirst() {
  let state = startWatch();
  const steps = [];
  while (!certificate(state).proven && state.open.length) {
    state = expandWatch(state, state.open[0].id);
    steps.push(state);
  }
  return { steps, state, proof: certificate(state) };
}
// Separate variable-length scoring puzzle. Each detour step continues with probability .99.
export function mirror(extensions) {
  if (!Number.isInteger(extensions) || extensions < 0 || extensions > 4)
    throw RangeError("Choose zero to four moon tiles");
  const length = extensions + 1,
    logScore = Math.log(0.4) + extensions * Math.log(0.99);
  return {
    length,
    raw: Math.exp(logScore),
    normalized: Math.exp(logScore / length),
    short: 0.6,
  };
}
// A separate rehearsal ledger lets the same harness run under different search policies.
export function runCourier(width, district = null, roofWeight = 15) {
  const plan = runBeam(width, district, roofWeight),
    observations = [];
  const trace = [
    {
      action: "plan",
      expanded: plan.expansions,
      candidates: plan.final.map((p) => p.id),
    },
  ];
  let receipts = [];
  for (const candidate of plan.final) {
    const slip = inspect(plan.final, candidate.id);
    observations.push(slip);
    trace.push({ action: "inspect", slip, matched: matches(slip) });
    if (matches(slip)) {
      receipts = deliver(slip, receipts);
      trace.push({ action: "dispatch", receipt: receipts[0] });
      return { outcome: "delivered", observations, receipts, trace };
    }
  }
  trace.push({
    action: "ask",
    question: "Which district did the courier visit?",
  });
  return { outcome: "ask", observations, receipts, trace };
}
export function summary() {
  const widths = [1, 2, 3, 4, Infinity];
  const guided = runBeam(2, "roof"),
    watch = bestFirst();
  return {
    runs: widths.map((width) => {
      const r = runBeam(width);
      return {
        width: Number.isFinite(width) ? width : "all",
        expanded: r.expansions,
        winner: r.final[0].id,
        probability: probability(r.final[0]),
        matching: r.final
          .filter((p) => matches(inspect(r.final, p.id)))
          .map((p) => p.id),
      };
    }),
    guided: {
      width: 2,
      district: "roof",
      final: guided.final.map((p) => p.id),
      expansions: guided.expansions,
    },
    mirror: mirror(4),
    certificate: {
      expanded: watch.state.expanded,
      winner: watch.proof.best.id,
      upperBound: probability(watch.proof.bound),
    },
  };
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
    let output;
    if (process.argv[2] === "--courier") {
      const policies = {
        narrow: [2, null],
        guided: [2, "roof"],
        wide: [4, null],
      };
      const name = process.argv[3] || "narrow";
      if (!Object.hasOwn(policies, name))
        throw Error("Choose narrow, guided or wide");
      output = runCourier(...policies[name]);
    } else output = summary();
    console.log(JSON.stringify(output, null, 2));
  }
}
