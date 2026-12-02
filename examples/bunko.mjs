export const docks = ["west", "station", "east"];
export const names = {
  west: "West boat",
  station: "Station",
  east: "East boat",
  route: "Pickup pier",
  ribbon: "Ribbon colour",
  koko: "Koko",
  michi: "Michi",
};
const routes = ["Willow", "Maple", "Lotus", "Pine"];
function blank() {
  return { wrote: { route: 0, ribbon: 0 }, saw: { route: 0, ribbon: 0 } };
}
export function openCanal(room) {
  if (!Number.isInteger(room) || room < 0 || room > 2)
    throw Error("Unknown canal lesson");
  const levels = room === 0 ? [1, 1, 1] : room === 1 ? [2, 3, 3] : [1, 2, 1];
  const shelves = Object.fromEntries(
    docks.map((d, i) => [
      d,
      { route: routes.slice(0, levels[i]), ribbon: ["Gold"] },
    ]),
  );
  const sessions = { koko: blank(), michi: blank() };
  if (room) sessions.koko.wrote.route = 2;
  return {
    room,
    dock: ["station", "east", "west"][room],
    book: "route",
    guest: "koko",
    own: room > 0,
    seen: room === 2,
    sessions,
    shelves,
    checkpoint: null,
    handoff: false,
    restored: false,
    observations: [],
    progress: 0,
    cost: 0,
    note: "Open the pickup book to see its current page.",
    receipt: null,
  };
}
export function required(s) {
  const m = s.sessions[s.guest];
  return Math.max(s.own ? m.wrote[s.book] : 0, s.seen ? m.saw[s.book] : 0);
}
function advance(s, name) {
  const steps = [
    ["write", "stale", "wait", "copy", "maple"],
    ["lotus", "backward", "held", "forward", "newPage", "legal", "latest"],
    [
      "pack",
      "handoff",
      "cold",
      "restore",
      "held",
      "recovered",
      "ribbon",
      "newGuest",
    ],
  ][s.room];
  if (steps[s.progress] === name) s.progress++;
}
export const tasks = [
  [
    "At the station, stamp Maple as Koko’s new pier.",
    "Visit West boat and read the pickup page before its copy arrives.",
    "Carry your write receipt, then ask West for the page again.",
    "Deliver the next pickup page from the station to West.",
    "Read West again. Can this copy now support Koko’s answer?",
  ],
  [
    "Read East’s Lotus page. Koko’s own last edit was Maple.",
    "Cross to West and read with only your own-write receipt.",
    "Keep the highest page seen too, then read West again.",
    "Ask the station to answer the pending read.",
    "Let the other clerk add Pine at the station.",
    "Read East. Can Lotus still meet your bookmark?",
    "Visit the station and read the newest page directly.",
  ],
  [
    "Pack Koko’s thread checkpoint with her saved pickup bookmark.",
    "Change clerks. The replacement starts with an empty working memory.",
    "Read the pickup book on West before restoring the checkpoint.",
    "Restore Koko’s saved checkpoint.",
    "Read West again. Its pickup book is one page behind.",
    "Forward the pending pickup lookup to the station.",
    "Stay on West, choose the ribbon book, and read its first page.",
    "Try a fresh Michi thread. Read the pickup page on West.",
  ],
];
export function take(s, verb, arg = null) {
  if (!s || s.observations.length >= 100) return false;
  if (["walk", "book", "guest"].includes(verb)) {
    const choices = {
      walk: docks,
      book: ["route", "ribbon"],
      guest: ["koko", "michi"],
    };
    if (!choices[verb].includes(arg) || (s.room !== 2 && verb !== "walk"))
      return false;
    s[{ walk: "dock", book: "book", guest: "guest" }[verb]] = arg;
    s.receipt = null;
    s.note =
      verb === "walk"
        ? "Koko visits " + names[arg] + "."
        : verb === "book"
          ? "Opened " + names[arg] + "."
          : "Now following " + names[arg] + "’s thread.";
  } else if (verb === "own" || verb === "seen") {
    if (
      typeof arg !== "boolean" ||
      s.room === 2 ||
      (s.room === 0 && verb === "seen")
    )
      return false;
    s[verb] = arg;
    s.receipt = null;
    s.note =
      (arg ? "Carrying " : "Set aside ") +
      (verb === "own"
        ? "the last write receipt."
        : "the highest read receipt.");
  } else if (arg !== null) return false;
  else if (verb === "write" || verb === "other") {
    const sbook = s.shelves.station.route,
      own = verb === "write";
    if (
      own
        ? s.room !== 0 || s.dock !== "station" || sbook.length !== 1
        : s.room !== 1 || sbook.length !== 3
    )
      return false;
    sbook.push(routes[sbook.length]);
    if (own) s.sessions.koko.wrote.route = sbook.length;
    s.receipt = null;
    s.note =
      (own ? "Koko stamped " : "Michi added ") +
      sbook.at(-1) +
      " · pickup page " +
      sbook.length +
      " at the station.";
    advance(s, own ? "write" : "newPage");
  } else if (verb === "copy") {
    if (s.room !== 0 || s.dock === "station") return false;
    const from = s.shelves.station[s.book],
      to = s.shelves[s.dock][s.book];
    if (to.length >= from.length) return false;
    to.push(from[to.length]);
    s.receipt = null;
    s.note =
      "The courier shelved " +
      to.at(-1) +
      " · page " +
      to.length +
      " on " +
      names[s.dock] +
      ".";
    if (s.dock === "west" && s.book === "route" && to.length === 2)
      advance(s, "copy");
  } else if (verb === "pack" || verb === "handoff" || verb === "restore") {
    if (s.room !== 2 || s.guest !== "koko") return false;
    if (verb === "pack") {
      if (s.handoff || s.checkpoint) return false;
      s.checkpoint = {
        guest: s.guest,
        memory: structuredClone(s.sessions.koko),
      };
      s.note = "Packed thread Koko with pickup write receipt 2.";
    }
    if (verb === "handoff") {
      if (s.handoff || !s.checkpoint) return false;
      s.handoff = true;
      s.sessions.koko = blank();
      s.note =
        "A new clerk opened Koko’s case. The checkpoint and the station’s ledger both survived.";
    }
    if (verb === "restore") {
      if (!s.handoff || !s.checkpoint || s.restored) return false;
      s.sessions.koko = structuredClone(s.checkpoint.memory);
      s.restored = true;
      s.note = "Restored Koko’s pickup minimum from her checkpoint.";
    }
    s.receipt = null;
    advance(s, verb);
  } else if (verb === "read" || verb === "forward") {
    if (verb === "forward" && s.receipt?.status !== "pending") return false;
    const source = verb === "forward" ? "station" : s.dock,
      book = s.shelves[source][s.book],
      rev = book.length,
      min = required(s),
      pending = rev < min;
    s.cost += verb === "forward" ? 3 : 1;
    s.receipt = {
      status: pending ? "pending" : "served",
      source,
      book: s.book,
      guest: s.guest,
      rev,
      min,
      value: pending ? null : book.at(-1),
    };
    if (!pending)
      s.sessions[s.guest].saw[s.book] = Math.max(
        s.sessions[s.guest].saw[s.book],
        rev,
      );
    s.note = pending
      ? names[source] +
        " has page " +
        rev +
        ". This thread needs at least " +
        min +
        ". Wait for a copy or forward the lookup."
      : names[source] +
        " returned " +
        book.at(-1) +
        " · " +
        names[s.book] +
        " page " +
        rev +
        " for " +
        names[s.guest] +
        ".";
    if (s.room === 0 && source === "west") {
      if (rev === 1 && !pending) advance(s, "stale");
      if (pending && min === 2) advance(s, "wait");
      if (!pending && rev === 2 && min === 2) advance(s, "maple");
    }
    if (s.room === 1) {
      if (source === "east" && rev === 3 && !pending) {
        if (s.shelves.station.route.length === 4 && min === 3)
          advance(s, "legal");
        else advance(s, "lotus");
      }
      if (source === "west" && rev === 2) {
        if (!s.seen && !pending && min === 2) advance(s, "backward");
        if (pending && min === 3) advance(s, "held");
      }
      if (verb === "forward" && rev === 3) advance(s, "forward");
      if (source === "station" && s.dock === "station" && rev === 4)
        advance(s, "latest");
    }
    if (s.room === 2 && s.dock === "west") {
      if (s.guest === "koko" && s.book === "route") {
        if (!s.restored && s.handoff && min === 0 && rev === 1)
          advance(s, "cold");
        if (s.restored && pending && min === 2) advance(s, "held");
        if (verb === "forward" && rev === 2 && min === 2)
          advance(s, "recovered");
      }
      if (s.book === "ribbon" && s.guest === "koko" && min === 0)
        advance(s, "ribbon");
      if (s.book === "route" && s.guest === "michi" && min === 0 && rev === 1)
        advance(s, "newGuest");
    }
  } else return false;
  s.observations.push([verb, arg]);
  return true;
}
export function replay(room, events) {
  if (
    !Number.isInteger(room) ||
    room < 0 ||
    room > 2 ||
    !Array.isArray(events) ||
    events.length > 100
  )
    return null;
  const s = openCanal(room);
  for (const e of events) {
    if (!Array.isArray(e) || e.length !== 2 || !take(s, ...e)) return null;
  }
  return s;
}
export const parcels = {
  route: { name: "Maple route", needs: null },
  label: { name: "Pickup label", needs: "route" },
  stub: { name: "Print stub", needs: "label" },
  poem: { name: "Plum poem", needs: null },
};
export function policyOK(p) {
  return p && typeof p.label === "boolean" && typeof p.stub === "boolean";
}
export function unload(p, items) {
  if (
    !policyOK(p) ||
    !Array.isArray(items) ||
    items.length > 20 ||
    items.some((k) => !Object.hasOwn(parcels, k))
  )
    throw Error("Invalid delivery tape");
  const visible = [],
    pending = [],
    errors = [],
    frames = [];
  for (const id of items) {
    if (!visible.includes(id) && !pending.includes(id)) pending.push(id);
    const released = [];
    while (true) {
      const at = pending.findIndex(
        (k) => !parcels[k].needs || !p[k] || visible.includes(parcels[k].needs),
      );
      if (at < 0) break;
      const [k] = pending.splice(at, 1);
      if (parcels[k].needs && !visible.includes(parcels[k].needs))
        errors.push(k);
      visible.push(k);
      released.push(k);
    }
    frames.push({
      arrived: id,
      visible: [...visible],
      pending: [...pending],
      released,
    });
  }
  return { visible, pending, errors, frames };
}
function permutations(list) {
  if (!list.length) return [[]];
  return list.flatMap((k, i) =>
    permutations(list.filter((_, j) => i !== j)).map((rest) => [k, ...rest]),
  );
}
export function regatta(p) {
  return permutations(Object.keys(parcels)).map((order) => {
    const run = unload(p, order);
    return { order, errors: run.errors, complete: run.visible.length === 4 };
  });
}
export function validRoom(i, events) {
  const s = replay(i, events);
  return !!s && s.progress === tasks[i].length;
}
export function verifiedDock(proof) {
  if (
    !proof ||
    !policyOK(proof.oldRule) ||
    !policyOK(proof.rule) ||
    !Array.isArray(proof.oldTape) ||
    !Array.isArray(proof.tape)
  )
    return false;
  try {
    const old = unload(proof.oldRule, proof.oldTape),
      now = unload(proof.rule, proof.tape);
    return (
      old.errors.length > 0 &&
      now.errors.length === 0 &&
      now.visible.length === 4 &&
      now.frames.some(
        (f) => f.visible.includes("poem") && f.pending.length > 0,
      ) &&
      new Set(proof.tape).size < proof.tape.length &&
      regatta(proof.rule).every((r) => !r.errors.length)
    );
  } catch {
    return false;
  }
}
export function ticket(p, tape, proofs, dockProof) {
  const earned = [];
  for (let i = 0; i < 3; i++) {
    if (!validRoom(i, proofs?.[i])) break;
    earned.push(proofs[i]);
  }
  return {
    version: 1,
    policy: p,
    tape,
    quay: unload(p, tape),
    regatta: regatta(p),
    routes: earned,
    heron: earned.length === 3 && verifiedDock(dockProof) ? dockProof : null,
  };
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { readFile } = await import("node:fs/promises"),
      { isDeepStrictEqual } = await import("node:util");
    const t = JSON.parse(await readFile(process.argv[2], "utf8"));
    if (!isDeepStrictEqual(t, ticket(t.policy, t.tape, t.routes, t.heron)))
      throw Error("Changed bookboat evidence");
    console.log(
      "Checked route evidence, visible and waiting packets, and all 24 arrival orders.",
    );
  }
}
