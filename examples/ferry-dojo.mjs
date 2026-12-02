import {
  initial,
  moves,
  step,
  tickets,
  turnLimit,
} from "./first-walk-ferry.mjs";

// Only the observations already available to the clerk may enter a training row.
export function observation(ticket, state) {
  if (state.board) {
    if (!state.board.open) return "boarding closed";
    return state.board.price <= ticket.purse
      ? "open within budget"
      : "open over budget";
  }
  if (state.route) return "directory says " + state.route;
  return "need a directory slip";
}

export function teach(ticket, proposals) {
  let state = initial();
  const rows = [];
  for (const proposal of proposals) {
    if (state.status !== "playing" || !moves.includes(proposal)) break;
    rows.push({
      guest: ticket.guest,
      observation: observation(ticket, state),
      proposal,
    });
    state = step(ticket, state, proposal);
  }
  return { rows, state };
}

function key(guest, seen, focus) {
  return JSON.stringify(focus === "guest" ? [guest, seen] : [seen]);
}
export function fit(rows, focus) {
  if (!["guest", "slip"].includes(focus))
    throw new Error("Choose a guest or slip notebook.");
  const counts = new Map();
  for (const row of rows) {
    if (!moves.includes(row.proposal)) throw new Error("Unrecognized proposal");
    const id = key(row.guest, row.observation, focus);
    const votes = counts.get(id) ?? new Map();
    votes.set(row.proposal, (votes.get(row.proposal) ?? 0) + 1);
    counts.set(id, votes);
  }
  return { focus, counts };
}

export function propose(model, guest, seen) {
  const votes = model.counts.get(key(guest, seen, model.focus));
  if (!votes) return { proposal: "clerk", reason: "unseen", votes: [] };
  const ranked = [...votes].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );
  if (ranked[1]?.[1] === ranked[0][1])
    return { proposal: "clerk", reason: "tie", votes: ranked };
  return { proposal: ranked[0][0], reason: "learned", votes: ranked };
}

export function apprentice(model, ticket) {
  let state = initial();
  const predictions = [];
  while (state.status === "playing") {
    const seen = observation(ticket, state);
    const prediction = propose(model, ticket.guest, seen);
    predictions.push({ seen, ...prediction });
    state = step(ticket, state, prediction.proposal);
  }
  return { state, predictions };
}

export const teachers = [tickets[0], tickets[2], tickets[1]];
export const guests = [
  {
    ...tickets[0],
    id: "hana",
    guest: "Hana",
    ferry: "Willow",
    printed: "West",
  },
  {
    ...tickets[0],
    id: "sora",
    guest: "Sora",
    ferry: "Cloud",
    price: 4,
    purse: 3,
  },
  {
    ...tickets[0],
    id: "riku",
    guest: "Riku",
    ferry: "Reed",
    pier: "West",
    open: false,
  },
  {
    ...tickets[0],
    id: "nagi",
    guest: "Nagi",
    ferry: "Reef",
    purse: 1,
    price: 1,
    shift: true,
  },
];

export function validMoves(value) {
  return (
    Array.isArray(value) &&
    value.length <= turnLimit &&
    value.every((move) => moves.includes(move))
  );
}
export function filedTrips(value) {
  const trips = {};
  for (const t of teachers) {
    const actions = value?.[t.id];
    if (validMoves(actions)) {
      const trace = teach(t, actions);
      if (
        trace.state.status === "served" &&
        trace.rows.length === actions.length
      )
        trips[t.id] = actions.slice();
    }
  }
  return trips;
}
export function examples(trips) {
  return teachers.flatMap((t) => teach(t, trips[t.id] ?? []).rows);
}
function examine(model) {
  return guests.map((ticket) => {
    const { state, predictions } = apprentice(model, ticket);
    return {
      guest: ticket.id,
      status: state.status,
      predictions,
      turns: state.turns,
    };
  });
}
export function report(trips, focus) {
  const clean = filedTrips(trips),
    model = fit(examples(clean), focus);
  const runs = examine(model);
  return { edition: "hotaru-dojo-1", focus, trips: clean, runs };
}

export function won(card) {
  return card.runs.every((item) => item.status === "served");
}

const soundTrips = {
  morning: ["locate", "East", "ride"],
  closed: ["locate", "East", "closed"],
  moved: ["locate", "West", "save"],
};
export const mothPages = [
  { title: "The fare lantern", damage: [[8, "ride"]] },
  {
    title: "The pier lantern",
    damage: [
      [7, "East"],
      [5, "ride"],
    ],
  },
];
export function mothBook(floor, patches) {
  const rows = examples(soundTrips);
  for (const [index, move] of mothPages[floor].damage)
    rows[index].proposal = move;
  for (const [key, move] of Object.entries(patches ?? {})) {
    const index = Number(key);
    if (
      Number.isInteger(index) &&
      String(index) === key &&
      rows[index] &&
      moves.includes(move)
    )
      rows[index].proposal = move;
  }
  const model = fit(rows, "slip");
  const runs = examine(model);
  return { rows, runs };
}
if (typeof process !== "undefined" && process.argv?.[1]) {
  const fs = await import("node:fs");
  const { fileURLToPath } = await import("node:url");
  if (
    fs.existsSync(process.argv[1]) &&
    fs.realpathSync(process.argv[1]) ===
      fs.realpathSync(fileURLToPath(import.meta.url))
  ) {
    try {
      if (!process.argv[2])
        throw new Error("Pass the path to your dojo notebook JSON.");
      const card = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
      const { isDeepStrictEqual } = await import("node:util");
      const replayed = report(card.trips, card.focus);
      if (!isDeepStrictEqual(card, replayed))
        throw new Error("The replay differs from this notebook.");
      console.log(
        "Verified " +
          replayed.runs.filter((r) => r.status === "served").length +
          "/4 new passengers. Every recorded proposal and tool result matches.",
      );
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
