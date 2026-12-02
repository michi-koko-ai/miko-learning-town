// A unit of work is one addition of a journey leg to a running arrival time.
export function clock(minutes) {
  return (
    String(Math.floor(minutes / 60) % 24).padStart(2, "0") +
    ":" +
    String(minutes % 60).padStart(2, "0")
  );
}
export function morningLines(lines, shift) {
  if (!shift.change) return lines;
  const { line, leg, minutes } = shift.change;
  const legs = lines[line].legs.slice();
  legs[leg - 1] = minutes;
  return { ...lines, [line]: { ...lines[line], legs } };
}
export function prepare(lines, choice) {
  if (choice === "none") return { notes: {}, work: 0 };
  const line = lines[choice];
  let minute = line.origin;
  const arrivals = line.legs.map((leg) => (minute += leg));
  return {
    notes: {
      [choice]: { origin: line.origin, legs: [...line.legs], arrivals },
    },
    work: arrivals.length,
  };
}
export function calculate(lines, notes, lineId, stop, method) {
  const line = lines[lineId],
    note = notes[lineId];
  if (!Number.isInteger(stop) || stop < 1 || stop > line.legs.length)
    throw Error("Unknown platform");
  if (method === "paper") {
    if (!note || note.arrivals.length < stop) return null;
    return { minute: note.arrivals[stop - 1], work: 0, reused: stop, notes };
  }
  if (method !== "walk" && method !== "check") throw Error("Unknown method");
  let reused = 0;
  if (method === "check" && note && note.origin === line.origin) {
    while (
      reused < stop &&
      reused < note.legs.length &&
      note.legs[reused] === line.legs[reused]
    )
      reused++;
  }
  let minute = reused ? note.arrivals[reused - 1] : line.origin;
  const arrivals = reused ? note.arrivals.slice(0, reused) : [];
  for (let position = reused; position < stop; position++) {
    minute += line.legs[position];
    arrivals.push(minute);
  }
  let updated = notes;
  // If an existing entry is already valid, preserve later entries for later checks.
  if (method === "check" && (reused < stop || !note)) {
    updated = {
      ...notes,
      [lineId]: {
        origin: line.origin,
        legs: line.legs.slice(0, stop),
        arrivals,
      },
    };
  }
  return { minute, work: stop - reused, reused, notes: updated };
}
export function completes(id, night, day) {
  if (id === "festival") return day === 0;
  if (id === "fog") return night + day <= 1;
  return id === "moth" && day <= 2;
}
// Every dispatch attempt contributes work, even when the wrong platform was chosen.
export function dispatch(data, shift, state, step) {
  if (
    state.served >= shift.guests.length ||
    !step ||
    !Object.hasOwn(data.lines, step.line) ||
    !Number.isInteger(step.stop) ||
    step.stop < 1 ||
    step.stop > data.lines[step.line].stops.length ||
    !["paper", "walk", "check"].includes(step.method)
  )
    throw Error("Invalid dispatch");
  const lines = morningLines(data.lines, shift);
  const [guest, line, stop] = shift.guests[state.served];
  const result = calculate(
    lines,
    state.notes,
    step.line,
    step.stop,
    step.method,
  );
  const correct =
    result !== null &&
    step.line === line &&
    step.stop === stop &&
    result.minute ===
      lines[line].origin +
        lines[line].legs.slice(0, stop).reduce((sum, n) => sum + n, 0);
  return {
    notes: result?.notes ?? state.notes,
    day: state.day + (result?.work ?? 0),
    served: state.served + Number(correct),
    correct,
    result,
    guest,
  };
}
export function start(lines, board) {
  if (!["plum", "reed", "none"].includes(board)) throw Error("Unknown board");
  const prep = prepare(lines, board);
  return { night: prep.work, state: { notes: prep.notes, day: 0, served: 0 } };
}
export function replay(data, shift, receipt) {
  if (!receipt || !Array.isArray(receipt.steps)) return false;
  try {
    const prepared = start(data.lines, receipt.board);
    const last = receipt.steps.reduce(
      (state, step) => dispatch(data, shift, state, step),
      prepared.state,
    );
    return (
      last.served === shift.guests.length &&
      completes(shift.id, prepared.night, last.day)
    );
  } catch {
    return false;
  }
}
