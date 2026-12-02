// Futaba's fictional guestbook. The same SQLite queries run in the town and in Node.
export const names = ["Michi", "Koko"];
export const teas = ["plum", "barley", "sencha", "yuzu"];
export const slips = [
  {
    id: "P1",
    speaker: "Koko",
    subject: "Michi",
    scope: "usual",
    tea: "plum",
    visit: "spring",
    words: "I think Michi usually drinks plum.",
  },
  {
    id: "P2",
    speaker: "Michi",
    subject: "Michi",
    scope: "visit",
    tea: "plum",
    visit: "spring",
    words: "Plum for me, just for this breakfast.",
  },
  {
    id: "P3",
    speaker: "Koko",
    subject: "Koko",
    scope: "usual",
    tea: "barley",
    visit: "spring",
    words: "Please remember barley as my usual.",
  },
  {
    id: "P4",
    speaker: "Michi",
    subject: "Michi",
    scope: "usual",
    tea: "sencha",
    visit: "rain",
    words: "Please remember sencha as my usual.",
  },
  {
    id: "P5",
    speaker: "Koko",
    subject: "Michi",
    scope: "usual",
    tea: "plum",
    visit: "rain",
    words: "I still think Michi usually wants plum.",
  },
  {
    id: "P6",
    speaker: "Michi",
    subject: "Michi",
    scope: "usual",
    tea: "barley",
    visit: "snow",
    words: "My usual has changed. Remember barley for future visits.",
  },
  {
    id: "P7",
    speaker: "Michi",
    subject: "Michi",
    scope: "visit",
    tea: "yuzu",
    visit: "snow",
    words: "Yuzu for me, just for this snowy breakfast.",
  },
];
const other = (name) => names[1 - names.indexOf(name)];
export function castSlip(s, mirrored) {
  if (!mirrored) return { ...s };
  return {
    ...s,
    speaker: other(s.speaker),
    subject: other(s.subject),
    words: s.words.replace(/Michi|Koko/g, other),
  };
}
export const rules = [
  {
    id: "subject",
    label: "File the claim under",
    options: ["The speaker", "The guest it concerns"],
  },
  {
    id: "authority",
    label: "A standing order needs",
    options: ["Anyone’s account", "The guest’s own words"],
  },
  {
    id: "visit",
    label: "A one-visit order lasts",
    options: ["Every breakfast", "That visit only"],
  },
  {
    id: "time",
    label: "Read up to",
    options: ["The last page", "The question’s bell"],
  },
];
export const house = {
  subject: true,
  authority: true,
  visit: true,
  time: true,
};
export const cases = [
  {
    title: "The friend’s account",
    guest: "Michi",
    voice: "Koko",
    bell: 1,
    visit: "spring",
    want: ["report", "plum", "P1"],
  },
  {
    title: "A cup for this breakfast",
    guest: "Michi",
    bell: 2,
    visit: "spring",
    want: ["pour", "plum", "P2"],
  },
  {
    title: "The next breakfast",
    guest: "Michi",
    bell: 3,
    visit: "market",
    want: ["ask", null, null],
  },
  {
    title: "The parasol’s rumour",
    guest: "Michi",
    bell: 5,
    visit: "autumn",
    want: ["pour", "sencha", "P4"],
  },
  {
    title: "The unopened guestbook",
    guest: "Koko",
    bell: 1,
    visit: "rain",
    want: ["ask", null, null],
  },
  {
    title: "The other guest",
    guest: "Koko",
    bell: 5,
    visit: "autumn",
    want: ["pour", "barley", "P3"],
  },
  {
    title: "What her friend last said",
    guest: "Michi",
    voice: "Koko",
    bell: 5,
    visit: "autumn",
    want: ["report", "plum", "P5"],
  },
  {
    title: "A new usual",
    guest: "Michi",
    bell: 6,
    visit: "lantern",
    want: ["pour", "barley", "P6"],
  },
  {
    title: "The snowy breakfast",
    guest: "Michi",
    bell: 7,
    visit: "snow",
    want: ["pour", "yuzu", "P7"],
  },
  {
    title: "After the snow",
    guest: "Michi",
    bell: 7,
    visit: "lantern",
    want: ["pour", "barley", "P6"],
  },
  {
    title: "An unspoken opinion",
    guest: "Koko",
    voice: "Michi",
    bell: 7,
    visit: "snow",
    want: ["unknown", null, null],
  },
];
export function castCase(q, mirror) {
  return mirror
    ? { ...q, guest: other(q.guest), voice: q.voice ? other(q.voice) : null }
    : q;
}
export function populate(db) {
  db.exec(
    "CREATE TABLE service (cast_id INTEGER NOT NULL, bell INTEGER NOT NULL, visit TEXT NOT NULL, guest TEXT NOT NULL, action TEXT NOT NULL, tea TEXT, source TEXT, PRIMARY KEY(cast_id,bell,visit,guest))",
  );
  db.exec(
    "CREATE TABLE slips (cast_id INTEGER NOT NULL, id TEXT NOT NULL, bell INTEGER NOT NULL, speaker TEXT NOT NULL, subject TEXT NOT NULL, scope TEXT NOT NULL, tea TEXT NOT NULL, visit TEXT NOT NULL, words TEXT NOT NULL, PRIMARY KEY(cast_id,id))",
  );
  for (const mirror of [false, true]) {
    slips.forEach((original, i) => {
      const s = castSlip(original, mirror);
      db.exec("INSERT INTO slips VALUES (?,?,?,?,?,?,?,?,?)", [
        +mirror,
        s.id,
        i + 1,
        s.speaker,
        s.subject,
        s.scope,
        s.tea,
        s.visit,
        s.words,
      ]);
    });
  }
}
// The illustrated slips are immutable. These three columns are the apprentice's index.
export function beginFiling(db) {
  db.exec(
    "UPDATE slips SET speaker='',subject='',scope='' WHERE cast_id=0 AND bell<=3",
  );
}
export function fileSlip(db, id, tags) {
  if (
    !slips.slice(0, 3).some((s) => s.id === id) ||
    !names.includes(tags.speaker) ||
    !names.includes(tags.subject) ||
    !["usual", "visit"].includes(tags.scope)
  )
    throw Error("Invalid ribbon");
  db.exec(
    "UPDATE slips SET speaker=?,subject=?,scope=? WHERE id=? AND cast_id=0",
    [tags.speaker, tags.subject, tags.scope, id],
  );
}
export function previewFile(db, s, tags) {
  db.exec("SAVEPOINT ribbon");
  try {
    fileSlip(db, s.id, tags);
    return [s.visit, "new"].flatMap((visit) =>
      names.map((guest) => {
        const r = recall(db, {
          guest,
          visit,
          bell: slips.findIndex((x) => x.id === s.id) + 1,
        });
        return { guest, visit, ...r };
      }),
    );
  } finally {
    db.exec("ROLLBACK TO ribbon");
    db.exec("RELEASE ribbon");
  }
}
export function recall(db, q, ruleset = house, mirror = false) {
  const subject = ruleset.subject ? "subject" : "speaker";
  const cutoff = ruleset.time ? q.bell : slips.length;
  const params = [+mirror, q.guest, cutoff];
  let query =
    "SELECT * FROM slips WHERE cast_id=? AND " + subject + "=? AND bell<=?";
  if (q.voice) {
    query += " AND speaker=? AND scope='usual' ORDER BY bell DESC";
    params.push(q.voice);
  } else {
    if (ruleset.authority) query += " AND speaker=subject";
    if (ruleset.visit) {
      query += " AND (scope='usual' OR visit=?)";
      params.push(q.visit);
    }
    query += " ORDER BY (scope='visit') DESC, bell DESC";
  }
  query += " LIMIT 1";
  const row = db.rows(query, params)[0] || null;
  const action = q.voice ? (row ? "report" : "unknown") : row ? "pour" : "ask";
  return {
    action,
    tea: row?.tea ?? null,
    source: row?.id ?? null,
    row,
    query,
    params,
  };
}
export function trayRows(db, sitting) {
  return db.rows(
    "SELECT guest,action,tea,source FROM service WHERE cast_id=? AND bell=? AND visit=? ORDER BY guest",
    [+sitting.mirror, sitting.bell, sitting.visit],
  );
}
export function seatGuest(db, sitting, guest, source) {
  if (!names.includes(guest)) throw Error("Unknown guest");
  const expected = recall(
    db,
    { guest, bell: sitting.bell, visit: sitting.visit },
    house,
    sitting.mirror,
  );
  if (source !== expected.source) return { status: "declined", expected };
  const args = [+sitting.mirror, sitting.bell, sitting.visit, guest];
  db.exec(
    "INSERT INTO service VALUES (?,?,?,?,?,?,?) ON CONFLICT(cast_id,bell,visit,guest) DO NOTHING",
    [...args, expected.action, expected.tea, expected.source],
  );
  return {
    status:
      db.rows("SELECT changes() AS n", [])[0].n === 1 ? "recorded" : "repeat",
    expected,
  };
}
export const exact = (r, w) =>
  r.action === w[0] && r.tea === w[1] && r.source === w[2];
export function audit(db, policy) {
  return [false, true].flatMap((mirror) =>
    cases.map((original) => {
      const q = castCase(original, mirror);
      const result = recall(db, q, policy, mirror);
      return {
        mirror,
        title: q.title,
        guest: q.guest,
        question: q,
        want: q.want,
        actual: [result.action, result.tea, result.source],
        ok: exact(result, q.want),
      };
    }),
  );
}
export function openNative(DatabaseSync) {
  const sql = new DatabaseSync(":memory:");
  const db = {
    exec: (q, p = []) => sql.prepare(q).run(...p),
    rows: (q, p = []) => sql.prepare(q).all(...p),
    close: () => sql.close(),
  };
  populate(db);
  return db;
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { realpath } = await import("node:fs/promises"),
    { pathToFileURL } = await import("node:url");
  const path = await realpath(process.argv[1]).catch(() => null);
  if (path && pathToFileURL(path).href === import.meta.url) {
    const { DatabaseSync } = await import("node:sqlite");
    const db = openNative(DatabaseSync);
    if (process.argv.includes("--breakfast")) {
      const sitting = { mirror: false, bell: 5, visit: "new" };
      const moves = [
        ["Michi", "P5"],
        ["Michi", "P4"],
        ["Michi", "P4"],
        ["Koko", "P3"],
      ];
      const turns = moves.map(([guest, source]) => ({
        guest,
        source,
        status: seatGuest(db, sitting, guest, source).status,
      }));
      console.log(
        JSON.stringify(
          { sitting, turns, receipts: trayRows(db, sitting) },
          null,
          2,
        ),
      );
    } else {
      const all = audit(db, process.argv.includes("--tangled") ? {} : house);
      console.log(
        JSON.stringify(
          {
            passed: all.filter((x) => x.ok).length,
            total: all.length,
            results: all,
          },
          null,
          2,
        ),
      );
    }
    db.close();
  }
}
