export const days = ["Eve", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const teas = ["barley", "yuzu", "plum"];
export const base = [
  {
    id: "A",
    tea: "barley",
    logged: 1,
    begin: 1,
    end: 8,
    note: "Michi books barley for the club from Monday onward.",
  },
  {
    id: "B",
    tea: "plum",
    logged: 2,
    begin: 6,
    end: 8,
    note: "On Tuesday Michi reserves plum, beginning Saturday.",
  },
  {
    id: "C",
    tea: "yuzu",
    logged: 4,
    begin: 3,
    end: 6,
    note: "Thursday’s late letter says yuzu for Wednesday through Friday.",
  },
  {
    id: "D",
    tea: "barley",
    logged: 5,
    begin: 3,
    end: 4,
    note: "Friday’s correction puts barley back on Wednesday alone.",
  },
];
export const rounds = [
  [
    {
      day: 2,
      known: 2,
      title: "Serve Tuesday’s club",
      prompt:
        "Michi has mailed two notes. A promises barley from Monday. B promises plum starting Saturday. For Tuesday, pin A and tap the barley jar.",
    },
    {
      day: 6,
      known: 2,
      title: "Reserve Saturday’s pot",
      prompt:
        "It is still Tuesday. Michi wants a label for Saturday. Look for the note that already covers that future breakfast.",
    },
    {
      day: 1,
      known: 0,
      title: "Answer before opening day",
      prompt:
        "A guest asks on the eve of opening what Monday’s tea will be. Check which notes had reached Koko by then.",
    },
  ],
  [
    {
      day: 3,
      known: 3,
      title: "Reopen Wednesday’s order",
      prompt:
        "Stand at Wednesday’s counter. What could Koko have served for that day using the mail she had then?",
    },
    {
      day: 3,
      known: 4,
      title: "Open Thursday’s late letter",
      prompt:
        "The service day is still Wednesday. A new letter arrived Thursday. Prepare the best-supported Wednesday order using Thursday’s mail.",
    },
    {
      day: 3,
      known: 5,
      title: "Unseal Friday’s correction",
      prompt:
        "Michi corrects just one date. Find the newest receipt that covers Wednesday, even if the cup looks familiar.",
    },
    {
      day: 4,
      known: 5,
      title: "Check the next morning",
      prompt:
        "Keep Friday’s mail on the desk. Which note now covers Thursday’s tea? Look closely at the last day on the correction.",
    },
  ],
];
export const rules = ["arrived", "begun", "unexpired", "newest"];
export const full = 15;
export function isDraft(x) {
  return (
    x &&
    teas.includes(x.tea) &&
    Number.isInteger(x.begin) &&
    Number.isInteger(x.end) &&
    x.begin >= 1 &&
    x.end <= 8 &&
    x.begin < x.end
  );
}
export function letter(draft, index) {
  return {
    id: "E" + (index + 1),
    tea: draft.tea,
    logged: 7,
    begin: draft.begin,
    end: draft.end,
    note: "Sunday amendment " + (index + 1) + " from Michi.",
  };
}
// A later entry at the same desk day wins ties. End dates are exclusive.
export function reference(notes, day, known) {
  let answer = null;
  for (const r of notes)
    if (r.logged <= known && r.begin <= day && day < r.end) answer = r;
  return answer ? { id: answer.id, tea: answer.tea } : { id: null, tea: null };
}
export function windowLabel(r) {
  return r.end === 8 && (r.id === "A" || r.id === "B")
    ? days[r.begin] + " onward"
    : r.end === r.begin + 1
      ? days[r.begin] + " only"
      : days[r.begin] + "–" + days[r.end - 1];
}
export function queryPlan(mask) {
  if (!Number.isInteger(mask) || mask < 0 || mask > 15)
    throw new Error("Choose four query settings.");
  const clauses = [];
  if (mask & 1) clauses.push("logged <= :known");
  if (mask & 2) clauses.push("begins <= :day");
  if (mask & 4) clauses.push(":day < ends");
  const order = mask & 8 ? "DESC" : "ASC";
  return (
    "SELECT id, tea FROM letters" +
    (clauses.length ? " WHERE " + clauses.join(" AND ") : "") +
    " ORDER BY logged " +
    order +
    ", seq " +
    order +
    " LIMIT 1"
  );
}
export function makeLedger(sqlite, extras = []) {
  const db = new sqlite.oo1.DB(":memory:", "c");
  db.exec(
    "CREATE TABLE letters(seq INTEGER PRIMARY KEY, id TEXT UNIQUE NOT NULL, tea TEXT NOT NULL, logged INTEGER NOT NULL, begins INTEGER NOT NULL, ends INTEGER NOT NULL CHECK(ends > begins))",
  );
  function append(r) {
    db.exec({
      sql: "INSERT INTO letters(id,tea,logged,begins,ends) VALUES(?,?,?,?,?)",
      bind: [r.id, r.tea, r.logged, r.begin, r.end],
    });
  }
  for (const r of [...base, ...extras]) append(r);
  function lookup(day, known, mask = full) {
    const bind = {};
    if (mask & 1) bind[":known"] = known;
    if (mask & 6) bind[":day"] = day;
    const res = db.exec({
      sql: queryPlan(mask),
      bind,
      rowMode: "object",
      returnValue: "resultRows",
    });
    return res[0] || { id: null, tea: null };
  }
  function audit(notes, mask) {
    let passed = 0,
      first = null;
    for (let known = 0; known < 8; known++)
      for (let day = 0; day < 8; day++) {
        const expected = reference(notes, day, known),
          got = lookup(day, known, mask);
        if (expected.id === got.id) passed++;
        else if (!first) first = { day, known, expected, got };
      }
    return { passed, first };
  }
  return {
    append,
    lookup,
    audit,
    bytes: () => sqlite.capi.sqlite3_js_db_export(db.pointer),
    version: sqlite.version.libVersion,
  };
}

// A scripted model proposes the call. The harness validates it before opening the drawer.
export function runMemoryTool(args, lookup) {
  if (!Object.hasOwn(args, "known_by"))
    return { status: "clarify", message: "Which mailbox day should Koko use?" };
  if (
    ![args.service_day, args.known_by].every(
      (d) => Number.isInteger(d) && d >= 0 && d < 8,
    )
  )
    return {
      status: "invalid",
      message: "Both dates must be days on the club calendar.",
    };
  const { tea, id } = lookup(args.service_day, args.known_by);
  return { status: id ? "observed" : "empty", tea, source: id };
}
