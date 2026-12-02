// A two-entry result cache in front of a read-only recipe tool.
// Edition numbers are supplied by a trusted manifest with each guest's request.
export const dishes = {
  P: "Plum",
  T: "Tea",
  K: "Koi",
  Y: "Yuzu",
  S: "Sesame",
  M: "Melon",
};
export const policies = {
  lru: "Always clip",
  frequency: "Lifetime tally",
  aging: "Fading tally",
};
export const parade = "PTPTPTKYSMPTPT";
export const season = "PTPTPTPTPTPTPTPTKYKYKYKYKYKYKYKY";
const baseScoops = { P: 2, T: 1, K: 3, Y: 4, S: 2, M: 3 };
export function recipe(id, edition) {
  if (!Object.hasOwn(dishes, id) || ![1, 2].includes(edition))
    throw new RangeError("Unknown recipe edition");
  return { id, edition, scoops: baseScoops[id] + (edition === 2 ? 2 : 0) };
}
export function empty() {
  return { shelf: [], tally: {}, reads: 0, hits: 0, turn: 0 };
}
export function serve(state, id, policy, manual) {
  if (!Object.hasOwn(dishes, id) || !Object.hasOwn(policies, policy))
    throw new RangeError("Unknown order or shelf policy");
  // The long traces use a single verified edition, so dish ID suffices there.
  const tally = { ...state.tally },
    turn = state.turn + 1;
  tally[id] = (tally[id] || 0) + 1;
  const shelf = [...state.shelf],
    at = shelf.indexOf(id),
    hit = at >= 0;
  const victim = shelf.length === 2 ? shelf[0] : null;
  let event,
    removed = null;
  const candidateCount = tally[id],
    victimCount = victim ? tally[victim] || 0 : 0;
  if (hit) {
    shelf.splice(at, 1);
    shelf.push(id);
    event = "hit";
  } else {
    const admit =
      manual !== undefined
        ? manual
        : !victim || policy === "lru" || candidateCount > victimCount;
    if (admit) {
      if (victim) removed = shelf.shift();
      shelf.push(id);
      event = "clip";
    } else event = "pass";
  }
  const faded = policy === "aging" && turn % 4 === 0;
  if (faded)
    for (const key of Object.keys(tally))
      tally[key] = Math.floor(tally[key] / 2);
  return {
    state: {
      shelf,
      tally,
      turn,
      reads: state.reads + Number(!hit),
      hits: state.hits + Number(hit),
    },
    row: {
      turn,
      id,
      event,
      removed,
      victim,
      candidateCount,
      victimCount,
      faded,
      shelf: [...shelf],
    },
  };
}
export function run(trace, policy) {
  let state = empty();
  const rows = [];
  for (const id of trace) {
    const next = serve(state, id, policy);
    state = next.state;
    rows.push(next.row);
  }
  return { state, rows };
}
// A comparator that knows the whole queue. A miss may be served without caching it.
export function offlineReads(trace) {
  if ([...trace].some((k) => !Object.hasOwn(dishes, k)))
    throw new RangeError("Unknown order");
  const memo = new Map();
  function cost(i, slots) {
    if (i === trace.length) return 0;
    const key = i + "|" + [...slots].sort().join("");
    if (memo.has(key)) return memo.get(key);
    const id = trace[i];
    let value;
    if (slots.includes(id)) value = cost(i + 1, slots);
    else {
      const choices = [slots];
      if (slots.length < 2) choices.push([...slots, id]);
      else
        for (const item of slots)
          choices.push([...slots.filter((x) => x !== item), id]);
      value = 1 + Math.min(...choices.map((next) => cost(i + 1, next)));
    }
    memo.set(key, value);
    return value;
  }
  return cost(0, []);
}
export const morning = [
  {
    id: "P",
    edition: 1,
    mode: "ledger",
    tip: "The shelf is empty. Read Koko’s ledger and clip the Plum card.",
  },
  {
    id: "P",
    edition: 1,
    mode: "shelf",
    tip: "The next guest wants the same edition. Reuse the matching card.",
  },
  {
    id: "P",
    edition: 2,
    mode: "ledger",
    tip: "The bell announces a changed recipe. Find the current number of scoops.",
  },
  {
    id: "P",
    edition: 2,
    mode: "clear",
    tip: "Michi closes the counter. Clear the shelf and see what the ledger keeps.",
  },
  {
    id: "P",
    edition: 2,
    mode: "ledger",
    tip: "A new shift asks for Plum. Recover the current recipe after clearing the shelf.",
  },
];
export function start() {
  return {
    chapter: 0,
    step: 0,
    card: null,
    reads: 0,
    hits: 0,
    rail: null,
    phase: "play",
    samples: {},
    guest: 0,
  };
}
export function move(s, action, v, guest) {
  const no = (text) => ({ state: s, text });
  if (s.phase === "prize") return no("The brass clip is in your passport.");
  if (action === "next" && s.phase === "won") {
    if (s.chapter === 0)
      return {
        state: {
          ...s,
          chapter: 1,
          phase: "play",
          rail: run(parade.slice(0, 6), "lru").state,
          guest: 6,
        },
        text: "Six guests warmed up the two clips. Here come the paper cranes.",
      };
    if (s.chapter === 1)
      return {
        state: {
          ...s,
          chapter: 2,
          phase: "race",
          samples: {},
          witnesses: [],
          view: null,
        },
        text: "The lunch queue changes from Plum and Tea to Koi and Yuzu. Race the three rules on the same queue.",
      };
    return {
      state: { ...s, phase: "prize" },
      text: "Koko awards the brass recipe clip.",
    };
  }
  if (s.phase === "won") return no("Collect your shift pin to continue.");
  if (s.chapter === 0 && s.phase === "portion") {
    if (action !== "portion" || v !== String(s.card.scoops))
      return no(
        "Use the current card’s scoop count. The first card belongs to an older edition.",
      );
    return {
      state: { ...s, phase: "won" },
      text: "Morning pin earned. Koko served four scoops from Plum edition 2.",
    };
  }
  if (s.chapter === 0) {
    const order = morning[s.step],
      current = recipe(order.id, order.edition);
    if (action !== order.mode) {
      if (action === "shelf" && s.card && s.card.edition !== order.edition)
        return no(
          "That card says edition " +
            s.card.edition +
            " and " +
            s.card.scoops +
            " scoops. The guest needs edition " +
            order.edition +
            ". Fetch the updated recipe.",
        );
      return no(order.tip);
    }
    const card =
      action === "clear" ? null : action === "ledger" ? current : s.card;
    const next = s.step + 1;
    return {
      state: {
        ...s,
        card,
        reads: s.reads + Number(action === "ledger"),
        hits: s.hits + Number(action === "shelf"),
        step: next,
        phase: next === morning.length ? "portion" : "play",
      },
      text:
        action === "clear"
          ? "Both clips are empty. The ledger still holds Plum edition 2."
          : dishes[card.id] +
            " edition " +
            card.edition +
            " returned " +
            card.scoops +
            " scoops from the " +
            (action === "shelf" ? "shelf." : "ledger."),
    };
  }
  if (s.chapter === 1) {
    if (
      s.phase === "play" &&
      action === "order" &&
      ["clip", "pass"].includes(v)
    ) {
      const id = parade[s.guest];
      const opening = s.rail;
      const next = serve(opening, id, "lru", v === "clip");
      const guest = s.guest + 1;
      const result = next.row;
      return {
        state: {
          ...s,
          rail: next.state,
          guest,
          phase: guest === parade.length ? "audit" : "play",
        },
        text:
          dishes[id] +
          (result.event === "hit"
            ? " was ready on its clip."
            : result.event === "pass"
              ? " was served from the ledger. The clips stayed as they were."
              : " came from the ledger and took a clip" +
                (result.removed ? " from " + dishes[result.removed] : "") +
                "."),
      };
    }
    if (s.phase === "audit" && action === "replay")
      return {
        state: {
          ...s,
          rail: run(parade.slice(0, 6), "lru").state,
          guest: 6,
          phase: "play",
        },
        text: "The same warmup and crane queue are ready.",
      };
    if (s.phase === "audit" && action === "stamp") {
      const minimum = offlineReads(parade);
      if (s.rail.reads !== minimum)
        return no(
          "Your rail needed " +
            s.rail.reads +
            " ledger reads. The known queue permits " +
            minimum +
            ". Replay and save the two returning guests’ cards.",
        );
      return {
        state: { ...s, phase: "won" },
        text: "Parade pin earned. All guests were served at the minimum number of ledger reads for this queue.",
      };
    }
  }
  if (s.chapter === 2 && action === "race" && Object.hasOwn(policies, v)) {
    const reads = run(season, v).state.reads;
    const samples = { ...s.samples, [v]: reads };
    return {
      state: {
        ...s,
        samples,
        view: v,
        phase:
          Object.keys(samples).length === 3
            ? ["explain", "witness"].includes(s.phase)
              ? s.phase
              : "choose"
            : "race",
      },
      text:
        policies[v] +
        " served all " +
        season.length +
        " guests with " +
        reads +
        " ledger reads.",
    };
  }
  if (s.phase === "choose" && action === "best" && Object.hasOwn(policies, v)) {
    if (s.samples[v] !== Math.min(...Object.values(s.samples)))
      return no(
        "Compare ledger reads for all three rules on this changing queue.",
      );
    return {
      state: { ...s, phase: "witness" },
      text: "Correct. Always clipping brings the two new regulars onto the rail on their first visits.",
    };
  }
  if (s.phase === "witness" && action === "pin") {
    if (guest !== 19)
      return no("Find guest 19, Koi’s second visit after the crowd switched.");
    if (v !== s.view || !["frequency", "aging"].includes(v))
      return no(
        "Use the lifetime and fading tally receipts so you can compare their admission decisions.",
      );
    if (s.witnesses.includes(v))
      return no("That receipt is already pinned. Inspect the other tally.");
    const witnesses = [...s.witnesses, v];
    return {
      state: {
        ...s,
        witnesses,
        phase: witnesses.length === 2 ? "explain" : "witness",
      },
      text:
        witnesses.length === 2
          ? "Both receipts are pinned. Compare their counts to explain the two decisions."
          : "One receipt pinned. Inspect guest 19 under the other tally.",
    };
  }
  if (s.phase === "explain" && action === "explain") {
    if (v !== "aging")
      return no(
        "Every rule can still reach the same ledger. Look at what happens to yesterday’s counts.",
      );
    return {
      state: { ...s, phase: "won" },
      text: "Dusk pin earned. Halving tallies helps a changing crowd displace the old regulars.",
    };
  }
  return no("Finish the current guest’s order first.");
}
export function restore(log) {
  let s = start();
  if (Array.isArray(log))
    for (const t of log) if (Array.isArray(t)) s = move(s, ...t).state;
  return s;
}
if (
  typeof process !== "undefined" &&
  process.argv?.[1] &&
  import.meta.url ===
    (await import("node:url")).pathToFileURL(process.argv[1]).href
) {
  const trace = process.argv[2] || season;
  if (!/^[PTKYSM]{1,64}$/.test(trace)) {
    console.error("Use 1–64 orders from P T K Y S M.");
    process.exitCode = 1;
  } else {
    for (const id of Object.keys(policies))
      console.log(
        policies[id] + ": " + run(trace, id).state.reads + " ledger reads",
      );
    console.log("Future-aware minimum: " + offlineReads(trace));
  }
}
