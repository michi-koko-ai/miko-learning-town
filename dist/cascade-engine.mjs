// Twenty evenly spaced sample tickets make the small model's probabilities visible.
export const trays = [
  { name: "Peach morning", red: 12, redSeals: 2, blueSeals: 6 },
  { name: "Moon festival", red: 8, redSeals: 6, blueSeals: 2 },
];
export function fork(tray) {
  return {
    local: tray.red / 20,
    aligned: tray.redSeals / (tray.redSeals + tray.blueSeals),
  };
}
export function drop(tray, ticket, setting) {
  if (!Number.isInteger(ticket) || ticket < 0 || ticket >= 20)
    throw RangeError("Use a ticket between 0 and 19.");
  // The permutation shows both lanes early while visiting each ticket exactly once.
  const i = (ticket * 7) % 20;
  if (setting === "raw") {
    const red = i < tray.red;
    const sealed = red ? i < tray.redSeals : i - tray.red < tray.blueSeals;
    return {
      lane: red ? "red" : "blue",
      bin: sealed ? (red ? "red" : "blue") : "spill",
    };
  }
  if (!Number.isInteger(setting) || setting < 0 || setting > 20)
    throw RangeError("Choose a fork notch from 0 to 20.");
  const lane = i < setting ? "red" : "blue";
  return { lane, bin: lane };
}
export function rack(tray, count, setting) {
  const tally = { red: 0, blue: 0, spill: 0 };
  for (let i = 0; i < count; i++) tally[drop(tray, i, setting).bin]++;
  return tally;
}

export function press(archive, prompt, allowed = Object.keys(archive.labels)) {
  const recorded = archive.rows[prompt];
  if (!recorded) throw RangeError("Unknown model prompt");
  const root = { edges: [], future: 0 };
  for (const guest of new Set(allowed)) {
    const ids = archive.labels[guest];
    if (!Array.isArray(ids)) throw RangeError("Unknown guest");
    let node = root;
    for (let i = 0; i < ids.length; i++) {
      let edge = node.edges.find((x) => x.id === ids[i]);
      if (!edge) {
        const measurement = recorded.branches[ids.slice(0, i).join(",")].find(
          (e) => e.id === ids[i],
        );
        edge = { ...measurement, node: { edges: [], future: 0 } };
        node.edges.push(edge);
      }
      node = edge.node;
    }
    node.guest = guest;
  }
  function sum(node) {
    node.edges.sort((a, b) => a.id - b.id);
    node.future = node.guest
      ? 1
      : node.edges.reduce((s, e) => s + e.p * sum(e.node), 0);
    return node.future;
  }
  sum(root);
  return root;
}
export function odds(node, mode) {
  if (!["local", "aligned"].includes(mode)) throw RangeError("Unknown sampler");
  const weights = node.edges.map(
    (e) => e.p * (mode === "aligned" ? e.node.future : 1),
  );
  const total = weights.reduce((a, b) => a + b, 0);
  return node.edges.map((edge, i) => ({ ...edge, share: weights[i] / total }));
}
export function labelShares(tree, mode) {
  const result = {};
  function visit(node, p) {
    if (node.guest) result[node.guest] = p;
    else for (const e of odds(node, mode)) visit(e.node, p * e.share);
  }
  visit(tree, 1);
  return result;
}
export function printLabel(tree, mode, mark) {
  if (!Number.isFinite(mark) || mark < 0 || mark >= 1)
    throw RangeError("The wheel mark must be in [0,1).");
  if (!tree.edges.length) return { guest: null, steps: [] };
  let node = tree;
  const steps = [];
  while (!node.guest) {
    const edges = odds(node, mode);
    // Hold later wheel marks at 1/2 so only the first wheel changes between experiments.
    const ticket = steps.length ? 0.5 : mark;
    let end = 0;
    const e =
      edges.find((e) => {
        end += e.share;
        return ticket < end;
      }) || edges.at(-1);
    steps.push({
      id: e.id,
      piece: e.piece,
      share: e.share,
      p: e.p,
      future: e.node.future,
      ticket,
    });
    node = e.node;
  }
  return { guest: node.guest, steps };
}

export const claimTags = ["K-41", "K-42", "K-43"];
const register = {
  "K-41": { guest: "Blue Jay", status: "ready" },
  "K-42": { guest: "Red Fox", status: "ready" },
  "K-43": { guest: null, status: "cancelled" },
};
export function lookUp(tag) {
  const row = register[tag];
  return row ? { tag, ...row } : null;
}
export function verifyLabel(tag, slip, text) {
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return "unreadable";
  }
  if (
    !body ||
    Array.isArray(body) ||
    Object.keys(body).length !== 1 ||
    typeof body.guest !== "string"
  )
    return "bad shape";
  if (!slip || slip.tag !== tag) return "need slip";
  const actual = lookUp(tag);
  if (actual?.status !== "ready") return "hold";
  if (body.guest !== actual.guest) return "wrong guest";
  return "delivered";
}

// Sample the original model until a token leaves the permitted trie or completes a label.
// Tokens outside the trie share one rejection bucket; their identities do not affect acceptance.
export function rejectionTray(tree, count, seed = 41) {
  let state = seed >>> 0;
  const histogram = {};
  let rejects = 0,
    draws = 0;
  for (let trial = 0; trial < count; trial++) {
    let node = tree;
    while (!node.guest) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      const u = state / 2 ** 32;
      draws++;
      let end = 0;
      const edge = node.edges.find((e) => {
        end += e.p;
        return u < end;
      });
      if (!edge) {
        rejects++;
        break;
      }
      node = edge.node;
    }
    if (node.guest) histogram[node.guest] = (histogram[node.guest] || 0) + 1;
  }
  return { count, draws, rejects, accepted: count - rejects, histogram };
}
