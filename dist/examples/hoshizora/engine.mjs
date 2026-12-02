export const places = {
  depot: { title: "Cat depot", x: 11, y: 48, links: ["bridge"] },
  bridge: { title: "Shared bridge", x: 40, y: 47, links: ["depot", "fork"] },
  fork: {
    title: "Lantern junction",
    x: 62,
    y: 47,
    links: ["bridge", "upper", "lower"],
  },
  upper: { title: "Moon curve", x: 75, y: 36, links: ["fork", "moon"] },
  lower: { title: "Bloom curve", x: 74, y: 62, links: ["fork", "bloom"] },
  moon: { title: "Moon tower", x: 86, y: 27, links: ["upper"] },
  bloom: { title: "Bloom shrine", x: 88, y: 73, links: ["lower"] },
};
export const rides = {
  first: {
    name: "The first lantern",
    grade: "Beginner",
    note: "Koko wants the Moon tower.",
    target: "moon",
    known: true,
    learn:
      "A model proposes a move. A harness decides who may drive. Let the helper move the cart at least once, then stop at Moon.",
  },
  mist: {
    name: "Two glowing stations",
    grade: "Intermediate",
    note: "Koko asks for the station with the glowing roof. Both roofs glow.",
    target: "bloom",
    known: false,
    learn:
      "Follow the shared route while both goals fit. At the fork ask which station she means before opening either gate.",
  },
  echo: {
    name: "The echo conductor",
    grade: "Advanced",
    note: "Koko asks for Moon. She may send a correction while a move is waiting.",
    target: "moon",
    known: true,
    learn:
      "Take the lever back and cancel a queued move when the guest changes her mind. Draw a new route from the current curve.",
  },
};
export const title = (id) => places[id].title;
export function start(id) {
  if (!Object.hasOwn(rides, id)) throw Error("Choose a ride.");
  const trip = rides[id];
  return {
    id,
    place: "depot",
    owner: "player",
    target: trip.target,
    known: trip.known,
    revision: 1,
    pending: null,
    note: trip.note,
    changed: false,
    clarifiedAtFork: false,
    agentSteps: 0,
    steps: 0,
    blockedStale: false,
    withdrewStale: false,
    retookAfterChange: false,
    delivered: false,
    mistakenDrops: 0,
    log: [],
  };
}
function nextToward(from, to) {
  if (from === to) return null;
  const queue = [[from]],
    seen = new Set([from]);
  for (let i = 0; i < queue.length; i++) {
    const path = queue[i];
    for (const n of places[path.at(-1)].links) {
      if (seen.has(n)) continue;
      const route = [...path, n];
      if (n === to) return route[1];
      seen.add(n);
      queue.push(route);
    }
  }
}
export function proposal(s, policy = "shared") {
  const goals = s.known ? [s.target] : ["moon", "bloom"];
  const options = [...new Set(goals.map((g) => nextToward(s.place, g)))];
  if (options.length === 1)
    return {
      to: options[0],
      why: options[0]
        ? goals.length === 2
          ? "Both routes share this track."
          : "This track leads to the named station."
        : "The cart has reached the named stop.",
    };
  if (policy === "guess")
    return {
      to: nextToward(s.place, "moon"),
      why: "The helper guessed Moon before resolving the fork.",
    };
  return {
    to: null,
    why: "The routes diverge. Ask Koko before choosing a branch.",
  };
}
export function act(s, command, policy = "shared") {
  if (s.delivered) return "This lantern already has a delivery receipt.";
  let msg;
  if (command === "delegate") {
    s.owner = "helper";
    msg = "Michi holds the lever. You can take it back between any two moves.";
  } else if (command === "take") {
    if (s.owner === "helper" && s.changed) s.retookAfterChange = true;
    if (s.pending && s.pending.revision !== s.revision) s.withdrewStale = true;
    s.owner = "player";
    s.pending = null;
    msg = "You hold the lever. Any waiting move has been withdrawn.";
  } else if (command === "ask") {
    if (!s.known && s.place === "fork") s.clarifiedAtFork = true;
    if (!s.known) s.revision++;
    s.known = true;
    s.note = "Koko confirms her destination · " + title(s.target) + ".";
    msg = "Koko points to " + title(s.target) + ".";
  } else if (command === "propose" || command === "guess") {
    const p = proposal(s, command === "guess" ? "guess" : policy);
    s.pending = p.to ? { from: s.place, to: p.to, revision: s.revision } : null;
    msg = p.to ? "Proposed " + title(p.to) + ". " + p.why : p.why;
    if (
      s.id === "echo" &&
      s.place === "upper" &&
      p.to === "moon" &&
      !s.changed
    ) {
      s.changed = true;
      s.target = "bloom";
      s.revision++;
      s.note = "New message from Koko · Take me to Bloom shrine instead.";
      msg += " A new ticket arrived before dispatch. " + s.note;
    }
  } else if (command === "dispatch") {
    const p = s.pending;
    if (!p) msg = "No proposed move is waiting.";
    else if (s.owner !== "helper")
      msg = "Manual control is on. Give Michi the lever to run a proposal.";
    else if (p.revision !== s.revision || p.from !== s.place) {
      s.pending = null;
      s.blockedStale = true;
      msg =
        "Harness held the old ticket. The cart stays at " +
        title(s.place) +
        ".";
    } else {
      s.place = p.to;
      s.steps++;
      s.agentSteps++;
      s.pending = null;
      msg = "The movement tool reached " + title(s.place) + ".";
    }
  } else if (command.startsWith("drive:")) {
    const n = command.slice(6);
    if (s.owner !== "player") msg = "Take back the lever before driving.";
    else if (!places[s.place].links.includes(n))
      msg = "Choose a connected stop.";
    else {
      s.place = n;
      s.steps++;
      s.pending = null;
      msg = "You drove to " + title(n) + ".";
    }
  } else if (command === "ring") {
    if (!["moon", "bloom"].includes(s.place))
      msg = "The bell works at the two stations.";
    else if (s.place !== s.target) {
      s.mistakenDrops++;
      msg = "Koko keeps her lantern. She wanted the other station.";
    } else {
      s.delivered = true;
      msg =
        "Koko lights the lantern at " +
        title(s.place) +
        ". One delivery receipt.";
    }
  } else throw Error("Unknown lever command.");
  s.log.push({
    command,
    place: s.place,
    revision: s.revision,
    owner: s.owner,
    msg,
  });
  return msg;
}
export function mastered(s) {
  if (!s.delivered || s.agentSteps === 0 || s.mistakenDrops) return false;
  if (s.id === "mist") return s.clarifiedAtFork;
  if (s.id === "echo")
    return (
      s.changed && (s.blockedStale || s.withdrewStale) && s.retookAfterChange
    );
  return true;
}
export function replay(id, commands, policy = "shared") {
  const s = start(id);
  for (const cmd of commands) act(s, cmd, policy);
  return s;
}

export function validTicket(record) {
  if (
    !Object.hasOwn(rides, record?.id) ||
    !Array.isArray(record.commands) ||
    record.commands.at(-1) !== "ring"
  )
    return false;
  try {
    const state = replay(record.id, record.commands);
    return state.log.length === record.commands.length && mastered(state);
  } catch {
    return false;
  }
}
