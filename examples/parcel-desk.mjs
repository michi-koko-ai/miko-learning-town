// A small delivery desk. All records are fictional and stay in the browser.
export const ticket = "K17";
const scans = {
  ferry: { locker: "Locker 7", signedBy: null },
  blank: { locker: null, signedBy: null },
  signed: { locker: null, signedBy: "Koko" },
};

export function readScan(shift, id, source = "today") {
  if (
    id !== ticket ||
    !Object.hasOwn(scans, shift) ||
    !["archive", "today"].includes(source)
  )
    throw Error("Unknown parcel");
  const fields =
    source === "archive" ? { locker: "Pier 2", signedBy: null } : scans[shift];
  return { id, source, ...fields };
}

export function dispatch(shift, id, reader = readScan) {
  if (id !== ticket) return { reads: 0, observation: null };
  return { reads: 1, observation: reader(shift, id) };
}

export function propose(observation) {
  if (observation?.id !== ticket || observation.source !== "today") return "lookup";
  if (observation.signedBy === "Koko") return "close";
  return observation.locker ? "follow" : "ask";
}

export const moves = {
  lookup: "Read today’s scan",
  follow: "Visit the scanned locker",
  ask: "Ask the depot for a scan",
  close: "Close Koko’s case",
};

export function describe(observation) {
  if (observation.signedBy) return observation.signedBy + " signed for " + observation.id + ".";
  if (observation.locker)
    return observation.locker + " holds K17. The signature is empty.";
  return "K17 has no locker scan or signature.";
}

export function snapshot(shift, observation) {
  return JSON.stringify({ shift, ticket, observation });
}

export function resume(data, shift) {
  try {
    const saved = JSON.parse(data);
    if (saved?.shift !== shift || saved.ticket !== ticket) return null;
    const scan = saved.observation;
    if (
      scan?.id !== ticket ||
      scan.source !== "today" ||
      !(scan.locker === null || typeof scan.locker === "string") ||
      !(scan.signedBy === null || typeof scan.signedBy === "string")
    )
      return null;
    return scan;
  } catch {
    return null;
  }
}

// This teaching policy is scripted. The ticket check, record lookup and save/reopen execute.
export function runDesk(shift) {
  const first = propose(null);
  const { observation } = dispatch(shift, ticket);
  const restored = resume(snapshot(shift, observation), shift);
  return [
    moves[first],
    "Harness accepted K17",
    describe(observation),
    "Runtime reopened K17 with its scan",
    moves[propose(restored)],
  ];
}
