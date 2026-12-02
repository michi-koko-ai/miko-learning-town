export const guests = ["ume", "sora"],
  configs = ["both/all", "one/all", "both/each", "one/each"];
export const placeNames = [
  "Guest order",
  "Cord job",
  "Tag job",
  "Tied cord",
  "Written tag",
  "Sent parcel",
];
export const actionNames = {
  fork: "Give both jobs",
  send_cord: "Give the cord job",
  send_tag: "Give the tag job",
  tie: "Michi ties the cord",
  label: "Koko writes the tag",
  wrap: "Wrap with both",
  post_cord: "Send with the cord",
  post_tag: "Send with the tag",
};
export const first = "100000",
  last = "000001";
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
  return (
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((k) => Object.hasOwn(b, k) && same(a[k], b[k]))
  );
}
export function pairs(cords, tags, rule = "same") {
  return cords
    .flatMap((c) =>
      tags.filter((t) => rule === "any" || c === t).map((t) => c + "/" + t),
    )
    .sort();
}
export function desk(lines) {
  const made = [],
    cord = [],
    tag = [],
    delivered = [];
  let held = false;
  for (const line of lines) {
    const [verb, a, b, ...other] = line.split("/");
    if (!guests.includes(a) || other.length) throw Error("Unknown guest.");
    if (verb === "cord" || verb === "tag") {
      if (b !== undefined || made.includes(line))
        throw Error("A guest gets each piece once.");
      made.push(line);
      (verb === "cord" ? cord : tag).push(a);
      continue;
    }
    if (!cord.includes(a) || !tag.includes(b))
      throw Error("The two pieces must be on the worktables.");
    if (verb === "hold" && a !== b) {
      held = true;
      continue;
    }
    if (verb !== "wrap" || a !== b) throw Error("The guest IDs must match.");
    cord.splice(cord.indexOf(a), 1);
    tag.splice(tag.indexOf(b), 1);
    delivered.push(a);
  }
  return {
    made,
    cord,
    tag,
    delivered,
    held,
    complete: held && delivered.length === 2,
  };
}
export function edges(key) {
  if (!configs.includes(key)) throw Error("Unknown workshop.");
  const [split, join] = key.split("/");
  return {
    ...(split === "both"
      ? { fork: [[0], [1, 2]] }
      : { send_cord: [[0], [1]], send_tag: [[0], [2]] }),
    tie: [[1], [3]],
    label: [[2], [4]],
    ...(join === "all"
      ? { wrap: [[3, 4], [5]] }
      : { post_cord: [[3], [5]], post_tag: [[4], [5]] }),
  };
}
export function moves(key, pos) {
  const result = {};
  for (const [name, [take, give]] of Object.entries(edges(key))) {
    if (!take.every((i) => Number(pos[i]) > 0)) continue;
    const tokens = Array.from(pos, Number);
    for (const i of take) tokens[i]--;
    for (const i of give) tokens[i]++;
    result[name] = tokens.join("");
  }
  return result;
}
export function follow(key, steps) {
  let pos = first;
  for (const a of steps) {
    pos = moves(key, pos)[a];
    if (!pos) throw Error("That transition needs more tickets.");
  }
  return pos;
}
export function atlas(key) {
  const graph = {},
    pending = [first],
    used = new Set();
  for (let i = 0; i < pending.length; i++) {
    const here = pending[i],
      next = moves(key, here);
    graph[here] = next;
    for (const [action, dest] of Object.entries(next)) {
      used.add(action);
      if (!pending.includes(dest)) pending.push(dest);
    }
  }
  const finished = new Set(pending.filter((k) => k === last));
  for (let before = -1; before !== finished.size; ) {
    before = finished.size;
    for (const k of pending)
      if (Object.values(graph[k]).some((n) => finished.has(n))) finished.add(k);
  }
  return {
    moves: graph,
    finish_from_all: finished.size === pending.length,
    proper: pending.every((k) => k[5] === "0" || k === last),
    dead: Object.keys(edges(key))
      .filter((n) => !used.has(n))
      .sort(),
  };
}
export const faultKeys = ["one/all", "both/each"];
export function witnessed(i, steps) {
  const k = faultKeys[i],
    s = follow(k, steps);
  return i === 0
    ? !Object.keys(moves(k, s)).length && s !== last
    : s[5] !== "0" && s !== last;
}
export function repairOk(r, i) {
  try {
    return (
      !!r && witnessed(i, r.fault) && follow("both/all", r.repair) === last
    );
  } catch {
    return false;
  }
}
// Match LangGraph's supersteps for this acyclic fixture. Siblings read the same
// incoming state. Results become visible together when the step closes.
export function shift(key) {
  if (!configs.includes(key)) throw Error("Unknown shift.");
  const [split, join] = key.split("/"),
    finished = new Set();
  let todo = ["issue"],
    marks = [],
    receipts = [];
  const frames = [{ ran: [], marks: [], receipts: [] }];
  while (todo.length) {
    const next = new Set(),
      writes = [];
    for (const node of todo) {
      if (node === "issue") {
        next.add("address");
        if (split === "both") next.add("thread");
      }
      if (node === "thread") next.add("tie");
      if (node === "tie") writes.push("cord");
      if (node === "address") writes.push("tag");
      if (node === "wrap") receipts = [...receipts, [...marks]];
      finished.add(node);
    }
    const workers = todo.filter((n) => n === "tie" || n === "address");
    if (
      workers.length &&
      (join === "each" || (finished.has("tie") && finished.has("address")))
    )
      next.add("wrap");
    marks = [...marks, ...writes].sort();
    frames.push({ ran: [...todo].sort(), marks, receipts });
    todo = [...next];
  }
  return frames;
}
export function audit(key) {
  const frames = shift(key),
    slips = frames.at(-1).receipts;
  return {
    key,
    count: slips.length,
    last: slips.at(-1) || [],
    contract: same(slips, [["cord", "tag"]]),
    frames,
  };
}
export const seals = ["any", "ume", "same"];
const maskNames = (m) => guests.filter((_, i) => m & (1 << i));
export function seal(rule, c, t) {
  if (
    !seals.includes(rule) ||
    ![c, t].every((m) => Number.isInteger(m) && m >= 0 && m <= 3)
  )
    throw Error("Unknown seal experiment.");
  const at = (a, b) => {
    const left = maskNames(a),
      right = maskNames(b),
      wanted = pairs(left, right);
    let offered = pairs(left, right, rule === "any" ? "any" : "same");
    if (rule === "ume") offered = offered.filter((x) => x === "ume/ume");
    return { offered, wanted };
  };
  let unsafe = 0,
    missed = 0;
  for (let a = 0; a < 4; a++)
    for (let b = 0; b < 4; b++) {
      const { offered, wanted } = at(a, b);
      if (offered.some((x) => !wanted.includes(x))) unsafe++;
      if (wanted.some((x) => !offered.includes(x))) missed++;
    }
  return { rule, c, t, ...at(c, t), unsafe, missed };
}
export function sealOk(r, i) {
  if (!r || r.rule !== seals[i]) return false;
  try {
    if (!same(r, seal(r.rule, r.c, r.t))) return false;
  } catch {
    return false;
  }
  return i === 0
    ? r.offered.some((x) => !r.wanted.includes(x))
    : i === 1
      ? r.wanted.some((x) => !r.offered.includes(x))
      : r.unsafe === 0 && r.missed === 0;
}
export function review(j) {
  const d = desk(j.desk);
  if (j.version !== 1 || !d.complete || !same(d.delivered, j.delivered))
    throw Error("Incomplete guest orders.");
  if (
    !Array.isArray(j.repairs) ||
    j.repairs.length !== 2 ||
    !j.repairs.every(repairOk)
  )
    throw Error("A knot repair is missing.");
  if (
    !Array.isArray(j.audits) ||
    j.audits.length !== 4 ||
    !j.audits.every((r, i) => same(r, audit(configs[i])))
  )
    throw Error("A forecast disagrees with the shift.");
  if (
    j.seals !== undefined &&
    (!Array.isArray(j.seals) || j.seals.length > 3 || !j.seals.every(sealOk))
  )
    throw Error("A seal trial disagrees.");
  return "Verified the matching guest orders, both knot repairs and four shifts.";
}
