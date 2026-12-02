// One FIFO tool worker. Time is in whole beats. It stamps one letter per beat.
export function dispatch({
  clock = "bell",
  rest = 8,
  interval = 2,
  horizon = 40,
  admitted,
} = {}) {
  if (
    !["bell", "reply"].includes(clock) ||
    !Number.isInteger(rest) ||
    rest < 0 ||
    rest > 20 ||
    !Number.isInteger(interval) ||
    interval < 1 ||
    interval > 8 ||
    !Number.isInteger(horizon) ||
    horizon < 1 ||
    horizon > 100
  )
    throw new RangeError("Invalid timetable");
  if (
    admitted !== undefined &&
    (clock !== "bell" ||
      !Array.isArray(admitted) ||
      !admitted.every(Number.isInteger))
  )
    throw new TypeError("Manual tickets belong to the independent bell");
  let arrival = 0,
    available = 0;
  const rows = [];
  while (arrival < horizon) {
    if (!admitted || admitted.includes(arrival)) {
      let begin = Math.max(arrival, available);
      if (begin >= 4 && begin < 4 + rest) begin = 4 + rest;
      const finish = begin + 1;
      rows.push({
        arrival,
        begin,
        finish,
        wait: begin - arrival,
        latency: finish - arrival,
      });
      available = finish;
    }
    arrival = clock === "bell" ? arrival + interval : available + interval - 1;
  }
  const sorted = rows.map((r) => r.latency).sort((a, b) => a - b);
  const rank = Math.ceil(sorted.length * 0.9);
  return { rows, sorted, rank, p90: sorted[rank - 1] ?? null };
}
export const platformBeats = [0, 1, 2, 4, 5, 6, 8];
export function firstShift(choices) {
  const admitted = platformBeats.filter((_, i) => choices[i] === "ring");
  return dispatch({ admitted, interval: 1, horizon: 9 });
}
export function start() {
  return {
    phase: "platform",
    choices: [],
    clock: "bell",
    beat: 4,
    pins: [],
    rest: 8,
    records: [],
  };
}
export function move(s, action, value) {
  const stay = (message) => ({ state: s, message });
  const change = (update, message) => ({ state: { ...s, ...update }, message });
  if (s.phase === "platform" && ["ring", "hold"].includes(action)) {
    const t = platformBeats[s.choices.length],
      due = t % 2 === 0;
    const choices = [...s.choices, action];
    const message =
      action === "ring"
        ? due
          ? "Michi filed the courier who just arrived."
          : "The bell was quiet. That punch added a test request with no new courier."
        : due
          ? "A new courier arrived. Its wait will be missing from the test."
          : "Quiet beat. The waiting tickets keep their original times.";
    return change(
      {
        choices,
        phase:
          choices.length === platformBeats.length ? "manifest" : "platform",
      },
      message,
    );
  }
  if (s.phase === "manifest") {
    if (action === "reset")
      return change(
        { phase: "platform", choices: [] },
        "The five ferry bells are ready again.",
      );
    if (action === "file") {
      const issued = firstShift(s.choices).rows.map((r) => r.arrival);
      const missing = platformBeats.filter(
        (t) => t % 2 === 0 && !issued.includes(t),
      );
      const phantom = issued.filter((t) => t % 2 !== 0);
      if (missing.length || phantom.length)
        return stay(
          "Manifest mismatch. Missing arrivals: " +
            (missing.join(", ") || "none") +
            ". Tickets on quiet beats: " +
            (phantom.join(", ") || "none") +
            ". Replay and match the ferry bells.",
        );
      return change(
        { phase: "receipts" },
        "First seal earned. Compare the two station clocks at beat eight.",
      );
    }
  }
  if (s.phase === "receipts") {
    if (action === "clock" && ["bell", "reply"].includes(value))
      return change({ clock: value }, "Inspect the desk at beat eight.");
    if (
      action === "inspect" &&
      Number.isInteger(value) &&
      value >= 0 &&
      value < 40
    )
      return change({ beat: value }, "Inspecting beat " + value + ".");
    if (action === "ticket" && typeof value === "string") {
      const [clock, beat] = value.split("/");
      if (
        ["bell", "reply"].includes(clock) &&
        ["4", "6", "8", "10", "12", "14"].includes(beat)
      )
        return change(
          { clock, beat: Number(beat) },
          "Opened the " +
            (clock === "bell" ? "festival" : "reply") +
            " ledger at beat " +
            beat +
            ".",
        );
    }
    if (action === "pin") {
      if (s.beat !== 8) return stay("Find beat eight on the clock first.");
      if (s.pins.includes(s.clock))
        return stay("This receipt is pinned. Inspect the other clock.");
      const row = dispatch({ clock: s.clock }).rows.find(
        (r) => r.arrival === 8,
      );
      if (value !== (row ? String(row.latency) : "absent"))
        return stay(
          row
            ? "Count from arrival through delivery, including time waiting for the stamp."
            : "Check the reply-paced desk. Was a request issued at beat eight?",
        );
      const pins = [...s.pins, s.clock];
      return change(
        { pins, phase: pins.length === 2 ? "purpose" : "receipts" },
        pins.length === 2
          ? "Both receipts are pinned."
          : "First receipt pinned. Switch clocks and inspect the other desk.",
      );
    }
  }
  if (s.phase === "purpose" && action === "purpose") {
    if (value !== "reply")
      return stay(
        "The next lookup needs the previous keeper’s answer. A single sequential run must wait.",
      );
    return change(
      { phase: "repair" },
      "Second seal earned. Now each scheduled dispatch is a separate agent job.",
    );
  }
  if (s.phase === "repair" || s.phase === "free") {
    if (
      action === "rest" &&
      Number.isInteger(value) &&
      value >= 0 &&
      value <= 10
    )
      return change(
        { rest: value },
        "The next rehearsal will use a " + value + "-beat rest.",
      );
    if (action === "measure") {
      if (s.records.includes(s.rest))
        return stay("That rehearsal is already in the ledger.");
      return change(
        { records: [...s.records, s.rest] },
        "Recorded both clocks with a " + s.rest + "-beat rest.",
      );
    }
    if (s.phase === "repair" && action === "award") {
      if (dispatch({ rest: s.rest }).p90 > 3)
        return stay(
          "The bell-paced p90 exceeds three beats. Shorten the rest and rehearse.",
        );
      if (dispatch({ rest: s.rest + 1 }).p90 <= 3)
        return stay(
          "The platform keeper can rest longer and still meet the promise. Try one more beat.",
        );
      if (![s.rest, s.rest + 1].every((n) => s.records.includes(n)))
        return stay(
          "File the passing rehearsal and its one-beat-longer neighbor, then return to the longest passing rest.",
        );
      return change(
        { phase: "free" },
        "The Moonclock pocket watch is yours. Try another traffic pattern at the clock bench.",
      );
    }
  }
  return stay("Follow the current shift on the station board.");
}
export function restore(log) {
  if (!Array.isArray(log)) return start();
  return log.reduce(
    (s, event) => (Array.isArray(event) ? move(s, ...event).state : s),
    start(),
  );
}
if (
  typeof process !== "undefined" &&
  process.argv?.[1] &&
  import.meta.url ===
    (await import("node:url")).pathToFileURL(process.argv[1]).href
) {
  const rest = Number(process.argv[2] ?? 8),
    interval = Number(process.argv[3] ?? 2);
  for (const clock of ["bell", "reply"]) {
    const { rows, rank, p90 } = dispatch({ clock, rest, interval });
    console.log(
      clock +
        " clock: " +
        rows.length +
        " requests; nearest-rank p90 is sample " +
        rank +
        " at " +
        p90 +
        " beats.",
    );
    console.table(rows);
  }
}
