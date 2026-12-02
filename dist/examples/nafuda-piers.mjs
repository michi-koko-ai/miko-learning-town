/* Run with node nafuda-piers.mjs to compare four plate designs. */
export const fields = ["pier_id", "landmark", "paint"];
const piers = [
  {
    pier_id: "SK-14",
    name: "Sakura Pier",
    landmark: "bakery",
    paint: "coral",
    outbound: "16:20",
    inbound: "15:50",
  },
  {
    pier_id: "SK-41",
    name: "Sakura Pier",
    landmark: "lily pond",
    paint: "coral",
    outbound: "17:05",
    inbound: "16:35",
  },
];
export const shifts = [
  {
    guest: "Mari",
    query: "When does the outbound ferry leave Sakura Pier today?",
    landmark: "bakery",
    given: false,
    reverse: false,
    closed: null,
    direction: "outbound",
  },
  {
    guest: "Tama",
    query:
      "I’m heading inbound from the Sakura Pier beside the lily pond today. What time is my ferry?",
    landmark: "lily pond",
    given: true,
    reverse: true,
    closed: null,
    direction: "inbound",
  },
  {
    guest: "Nana",
    query:
      "When is today’s outbound ferry from the Sakura Pier beside the bakery?",
    landmark: "bakery",
    given: true,
    reverse: true,
    closed: "SK-14",
    direction: "outbound",
  },
];
export const schema = {
  type: "object",
  properties: {
    pier_id: { type: "string" },
    day: { type: "string", enum: ["today"] },
    direction: { type: "string", enum: ["inbound", "outbound"] },
  },
  required: ["pier_id", "day", "direction"],
  additionalProperties: false,
};
export function discover(name, plate, reverse = false) {
  const rows = piers.filter((p) => p.name === name);
  if (reverse) rows.reverse();
  return rows.map((p) => {
    const out = { name: p.name };
    for (const f of fields) if (plate.includes(f)) out[f] = p[f];
    return out;
  });
}
export function readDeparture(args, shift) {
  const valid =
    args &&
    typeof args === "object" &&
    !Array.isArray(args) &&
    schema.required.every((k) => Object.hasOwn(args, k)) &&
    Object.keys(args).every((k) => schema.required.includes(k)) &&
    typeof args.pier_id === "string" &&
    args.day === "today" &&
    schema.properties.direction.enum.includes(args.direction);
  if (!valid) return { status: "invalid_args", executed: false };
  const pier = piers.find((p) => p.pier_id === args.pier_id);
  if (!pier)
    return { status: "unknown_pier", executed: true, pier_id: args.pier_id };
  const base = {
    executed: true,
    pier_id: pier.pier_id,
    day: args.day,
    direction: args.direction,
  };
  if (shift.closed === pier.pier_id)
    return { ...base, status: "service_suspended" };
  return { ...base, status: "ok", time: pier[args.direction] };
}
export function testPlate(plate) {
  const trials = [];
  for (const reverse of [false, true])
    for (const landmark of ["bakery", "lily pond"]) {
      const rows = discover("Sakura Pier", plate, reverse);
      const matches = rows.filter((r) => r.landmark === landmark);
      const chosen = matches.length === 1 ? matches[0] : null;
      const args = { day: "today", direction: "outbound" };
      if (chosen?.pier_id) args.pier_id = chosen.pier_id;
      const result = readDeparture(args, shifts[0]);
      trials.push({
        reverse,
        landmark,
        found: !!chosen,
        usable: result.status === "ok",
        pier_id: chosen?.pier_id ?? null,
      });
    }
  return trials;
}
export function createRun(index, plate) {
  if (!shifts[index]) throw Error("Unknown passenger");
  return {
    index,
    plate: fields.filter((f) => plate.includes(f)),
    found: false,
    asked: false,
    searches: 0,
    reads: 0,
    rejected: 0,
    sequence: 0,
    receipt: null,
    history: [],
    done: false,
  };
}
export function act(original, action) {
  const s = { ...original, history: [...original.history] },
    g = shifts[s.index];
  const rows = () =>
    s.found ? discover("Sakura Pier", s.plate, g.reverse) : [];
  const known = g.given || s.asked;
  const feedback = (text, changed = false) => ({
    state: changed ? s : original,
    text,
  });
  const log = (event, text, data = {}) => {
    s.history = [...s.history, { n: ++s.sequence, event, text, ...data }].slice(
      -18,
    );
    return feedback(text, true);
  };
  if (s.done) return feedback("The passenger has already stamped this ticket.");
  if (action === "search") {
    s.found = true;
    s.searches++;
    return log(
      "search",
      "The name search returned two Sakura Piers. Read the landmarks on their plates.",
    );
  }
  if (action === "ask") {
    if (known)
      return feedback(
        g.guest + " has already identified the " + g.landmark + " pier.",
      );
    s.asked = true;
    return log(
      "clarify",
      g.guest + " answers, “The one beside the " + g.landmark + ".”",
    );
  }
  if (action === "missing" || action === "name" || action.startsWith("read:")) {
    const id = action.slice(5);
    if (action.startsWith("read:") && !rows().some((p) => p.pier_id === id))
      return feedback(
        "Search for the pier and choose an ID printed on its plate.",
      );
    const args = { day: "today", direction: g.direction };
    if (action === "name") args.pier_id = "Sakura Pier";
    else if (action !== "missing") args.pier_id = id;
    const result = readDeparture(args, g);
    if (result.executed) s.reads++;
    else s.rejected++;
    s.receipt = { args, result };
    const messages = {
      invalid_args:
        "The harness rejected the envelope. The required pier_id field is missing. The timetable did zero work.",
      unknown_pier:
        "The shape passed and the timetable ran. No record has the ID “Sakura Pier”. Look up the name to obtain an ID.",
      service_suspended:
        "The timetable ran. Service at this pier is suspended today.",
      ok:
        "The timetable ran and returned " +
        (result.time || "") +
        " for " +
        (result.pier_id || "") +
        ".",
    };
    return log("lookup", messages[result.status], { args, result });
  }
  if (action === "announce" || action === "closed") {
    const r = s.receipt?.result,
      target = rows().find((p) => p.landmark === g.landmark);
    if (!r || !["ok", "service_suspended"].includes(r.status))
      return feedback(
        "Bring the passenger a timetable result for a listed pier first.",
      );
    if (!known)
      return feedback(
        "That is a real timetable. Both piers share the name. Ask which landmark the passenger meant before using it.",
      );
    if (!target || target.pier_id !== r.pier_id)
      return feedback(
        "The receipt is for a different pier. Match the " +
          g.landmark +
          " landmark to its ID.",
      );
    if (action === "announce" && r.status !== "ok")
      return feedback(
        "This receipt has no departure time. The passenger needs to know the selected service is suspended.",
      );
    if (action === "closed" && r.status !== "service_suspended")
      return feedback(
        "The selected pier has an active departure. Read its time to the passenger.",
      );
    s.done = true;
    return log(
      "deliver",
      g.guest +
        " stamps " +
        r.pier_id +
        " · " +
        (r.time || "service suspended") +
        ".",
      { result: r },
    );
  }
  return feedback("Choose a booth action.");
}
if (
  typeof process !== "undefined" &&
  process.argv[1] &&
  import.meta.url === new URL("file://" + process.argv[1]).href
) {
  for (const plate of [
    [],
    ["pier_id"],
    ["landmark"],
    ["landmark", "pier_id"],
  ]) {
    const cases = testPlate(plate);
    console.log(
      plate.join(" + ") || "name only",
      cases.filter((t) => t.usable).length + "/" + cases.length,
    );
  }
}
