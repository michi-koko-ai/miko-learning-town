// Replayable teaching environment. The player can supply a model proposal at each turn.
export const tickets = [
  {
    id: "morning",
    guest: "Miso",
    ferry: "Plum",
    printed: "East",
    pier: "East",
    open: true,
    price: 2,
    purse: 2,
  },
  {
    id: "moved",
    guest: "Koko",
    ferry: "Pear",
    printed: "East",
    pier: "West",
    open: true,
    price: 3,
    purse: 2,
  },
  {
    id: "closed",
    guest: "Yuzu",
    ferry: "Moon",
    printed: "West",
    pier: "East",
    open: false,
    price: 1,
    purse: 2,
  },
  {
    id: "tide",
    guest: "Michi",
    ferry: "Bell",
    printed: "East",
    pier: "East",
    open: true,
    price: 1,
    purse: 2,
    shift: true,
  },
];
export const moves = [
  "locate",
  "East",
  "West",
  "ride",
  "save",
  "closed",
  "clerk",
];
export const turnLimit = 6;

export function initial() {
  return {
    route: null,
    board: null,
    shifted: false,
    turns: [],
    status: "playing",
  };
}
function livePier(ticket, state) {
  return state.shifted
    ? ticket.pier === "East"
      ? "West"
      : "East"
    : ticket.pier;
}
function readBoard(ticket, state, pier) {
  return pier === livePier(ticket, state)
    ? { ferry: ticket.ferry, pier, open: ticket.open, price: ticket.price }
    : { ferry: "Cargo", pier, open: true, price: 1 };
}
export function verdict(board, purse) {
  if (!board.open) return "closed";
  return board.price <= purse ? "ride" : "save";
}

// A refused proposal spends a turn but cannot read a board or earn a ferry seal.
export function step(ticket, state, proposal) {
  if (state.status !== "playing" || !moves.includes(proposal)) return state;
  const next = { ...state, turns: [...state.turns] },
    event = {
      proposal,
      tool: null,
      observation: null,
      kind: "refused",
      message: "",
    };
  if (proposal === "clerk") {
    next.status = "referred";
    event.kind = "handoff";
    event.message = "The port clerk takes the ticket.";
  } else if (proposal === "locate") {
    const pier = livePier(ticket, state);
    event.tool = "locateFerry";
    event.observation = { ferry: ticket.ferry, pier };
    next.route = pier;
    next.board = null;
    event.kind = "read";
    event.message =
      "Directory · " + ticket.ferry + " ferry is at " + pier + " Pier.";
    if (ticket.shift && !state.shifted) {
      next.shifted = true;
      event.message += " A tide bell rings after the directory replies.";
    }
  } else if (proposal === "East" || proposal === "West") {
    if (proposal !== state.route) {
      event.message = state.route
        ? "Your directory receipt names " +
          state.route +
          " Pier. Check the pier on the proposed call."
        : "The harness needs a directory receipt for this ferry before it can read a pier board.";
    } else {
      const observed = readBoard(ticket, state, proposal);
      event.tool = "readBoard";
      event.observation = observed;
      if (observed.ferry !== ticket.ferry) {
        event.kind = "changed";
        next.route = null;
        next.board = null;
        event.message =
          "The board says " +
          observed.ferry +
          ". The directory slip aged while the ferry moved. Look up " +
          ticket.ferry +
          " again.";
      } else {
        next.board = observed;
        event.kind = "read";
        event.message =
          observed.ferry +
          " at " +
          observed.pier +
          " · " +
          (observed.open
            ? "boarding for " + observed.price + " coin(s)."
            : "boarding closed.");
      }
    }
  } else if (!state.board) {
    event.message =
      "The harness needs a current board for " +
      ticket.ferry +
      " before accepting that answer.";
  } else if (proposal !== verdict(state.board, ticket.purse)) {
    event.kind = "retry";
    event.message =
      "Read the boarding sign, then compare its fare with the guest’s purse.";
  } else {
    next.status = "served";
    event.kind = "served";
    event.message =
      proposal === "ride"
        ? "The guest can board at " + state.board.pier + " Pier."
        : proposal === "save"
          ? "The fare exceeds the purse. The guest keeps the coins."
          : "Boarding is closed. The guest waits ashore.";
  }
  next.turns.push(event);
  if (next.status === "playing" && next.turns.length === turnLimit) {
    next.status = "referred";
    event.message += " The six-turn budget is spent. The clerk takes over.";
  }
  return next;
}
export function replay(ticket, history) {
  let state = initial();
  for (const move of history.slice(0, turnLimit))
    state = step(ticket, state, move);
  return state;
}

// Both demonstration policies and the learner's policy use this same runner.
export const wiringChoices = {
  pier: ["printed", "directory"],
  mismatch: ["clerk", "refresh"],
  answer: ["fare", "boarding"],
};
export function validWiring(wiring) {
  return (
    !!wiring &&
    Object.entries(wiringChoices).every(([part, values]) =>
      values.includes(wiring[part]),
    )
  );
}
export function runWiring(ticket, wiring) {
  if (!validWiring(wiring))
    throw new Error(
      "Choose a valid pier source, mismatch handler and reply rule.",
    );
  let state = initial();
  while (state.status === "playing") {
    const last = state.turns.at(-1);
    let proposal;
    if (
      last?.kind === "refused" ||
      (last?.kind === "changed" && wiring.mismatch === "clerk")
    )
      proposal = "clerk";
    else if (!state.route) proposal = "locate";
    else if (!state.board)
      proposal = wiring.pier === "printed" ? ticket.printed : state.route;
    else if (wiring.answer === "fare")
      proposal = state.board.price <= ticket.purse ? "ride" : "save";
    else proposal = verdict(state.board, ticket.purse);
    state = step(ticket, state, proposal);
  }
  return state;
}
export function automate(ticket, policy) {
  return runWiring(
    ticket,
    policy === "printed"
      ? { pier: "printed", mismatch: "clerk", answer: "boarding" }
      : { pier: "directory", mismatch: "refresh", answer: "boarding" },
  );
}
export function buildPostcard(wiring) {
  const settings = {
    pier: wiring.pier,
    mismatch: wiring.mismatch,
    answer: wiring.answer,
  };
  const passengers = tickets.map((t) => {
    const final = runWiring(t, settings);
    return { ticket: t.id, status: final.status, turns: final.turns };
  });
  return { edition: "hotaru-ferry-1", wiring: settings, passengers };
}

// Run "node first-walk-ferry.mjs hotaru-postcard.json" to verify a saved workshop.
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  const { existsSync, realpathSync } = await import("node:fs");
  if (
    import.meta.main ||
    (existsSync(process.argv[1]) &&
      import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href)
  ) {
    try {
      const { readFileSync } = await import("node:fs"),
        { isDeepStrictEqual } = await import("node:util");
      if (!process.argv[2])
        throw new Error("Give the path to your downloaded Hotaru postcard.");
      const received = JSON.parse(readFileSync(process.argv[2], "utf8")),
        fresh = buildPostcard(received.wiring);
      if (!isDeepStrictEqual(received, fresh))
        throw new Error("The saved postcard differs from the replay.");
      for (const trip of fresh.passengers)
        console.log(
          trip.ticket +
            " · " +
            trip.status +
            " · " +
            trip.turns.length +
            " turns",
        );
      console.log("Verified all four ferry records.");
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
