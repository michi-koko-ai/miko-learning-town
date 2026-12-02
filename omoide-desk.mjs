export const drawers = [
  [
    "working",
    "Room slate",
    "What is in this turn?",
    "Room K17 asks for a late breakfast today.",
  ],
  [
    "episodic",
    "Rain diary",
    "What happened once?",
    "A delivery reached the ferry during Monday’s storm.",
  ],
  [
    "semantic",
    "Guest book",
    "What fact applies?",
    "Michi says her usual breakfast is rice.",
  ],
  [
    "procedural",
    "House scroll",
    "How do we act?",
    "Check the kettle before promising a cup.",
  ],
];
const kinds = drawers.map((d) => d[0]);
const first = ["tag", "diary", "usual", "scroll"];
const changes = ["sunday", "new-usual"];
export const orders = [
  {
    question: "“Which tea did I drink on the rainy visit?”",
    why: "Koko asks about a particular event on K08.",
    kind: "episodic",
    answer: "plum",
  },
  {
    question: "“What did I ask for on this stay only?”",
    why: "The room tag belongs to the open stay K17.",
    kind: "working",
    answer: "plum",
  },
  {
    question:
      "“If I book again without a special request, which tea is my usual?”",
    why: "A future stay needs Koko’s standing request.",
    kind: "semantic",
    answer: "barley",
  },
];
export function openDesk(sqlite, schema) {
  const db = new sqlite.oo1.DB(":memory:", "c");
  try {
    db.exec(schema);
  } catch (error) {
    db.close();
    throw error;
  }
  const run = (sql, bind = []) => db.exec({ sql, bind });
  const rows = (sql, bind = []) =>
    db.exec({ sql, bind, rowMode: "object", returnValue: "resultRows" });
  const one = (sql, bind = []) => rows(sql, bind)[0];
  const s = {
    chapter: "file",
    index: 0,
    drawer: null,
    priority: "profile",
    missing: "ask",
    tested: null,
    transfer: false,
    mat: null,
    diagnosed: false,
  };
  const recipe = () => s.priority + "-" + s.missing;
  const active = () => one("SELECT recipe FROM house").recipe;
  const slip = () =>
    one("SELECT * FROM slips WHERE id=?", [
      (s.chapter === "amend" ? changes : first)[s.index],
    ]);
  const scores = (cohort) =>
    rows(
      "SELECT * FROM trial_results WHERE recipe=? AND cohort=? ORDER BY visit",
      [recipe(), cohort],
    );
  const file = (id, kind) =>
    run("INSERT INTO memory(slip,drawer) VALUES(?,?)", [id, kind]);
  function readTrace(kind) {
    const queries = {
      working: [
        "SELECT title,note,tea,visit AS source FROM working WHERE visit=? AND guest=?",
        ["K17", "Koko"],
      ],
      episodic: [
        "SELECT title,note,tea,visit AS source FROM records WHERE drawer=? AND guest=? AND visit=?",
        ["episodic", "Koko", "K08"],
      ],
      semantic: [
        "SELECT title,note,tea,id AS source FROM preferences WHERE guest=?",
        ["Koko"],
      ],
      procedural: [
        "SELECT h.recipe AS source,r.use_request,r.ask_if_missing FROM house h JOIN recipes r ON r.id=h.recipe WHERE singleton=1",
        [],
      ],
    };
    const [sql, bind] = queries[kind];
    const record = one(sql, bind);
    if (kind === "procedural" && record) {
      record.title = "House tea scroll";
      record.note =
        (record.use_request
          ? "Prefer today’s request, then the guest profile."
          : "Read the guest’s usual tea.") +
        " Check the kettle. " +
        (record.ask_if_missing
          ? "Ask when the chosen tea is unavailable."
          : "Pour plum if it is available as a substitute.");
    }
    return { sql, bind, record };
  }
  const read = (kind) => readTrace(kind).record;
  function count(kind) {
    return kind === "working"
      ? one("SELECT count(*) AS n FROM working").n
      : one("SELECT count(*) AS n FROM memory WHERE drawer=?", [kind]).n;
  }
  function newChapter(chapter) {
    s.chapter = chapter;
    s.index = 0;
    s.drawer = null;
  }
  const ok = (msg) => ({ ok: true, msg }),
    no = (msg) => ({ ok: false, msg });
  function move(cmd) {
    if (typeof cmd !== "string") return no("");
    if (
      s.chapter === "file" ||
      (s.chapter === "amend" && s.index < changes.length)
    ) {
      const card = slip();
      if (!kinds.includes(cmd) || !card)
        return no("Pick the drawer that will answer a later question.");
      if (cmd !== card.kind) {
        const why = {
          working: "The words “this stay only” bind this request to room K17.",
          episodic:
            "This happened on one dated visit. Keep the event so the night clerk can recall it.",
          semantic:
            "The guest states a usual preference that applies across stays.",
          procedural:
            "This is an instruction for deciding what to do when a guest orders.",
        };
        return no(why[card.kind] + " Try a different drawer.");
      }
      file(card.id, cmd);
      s.index++;
      if (s.chapter === "file" && s.index === first.length)
        newChapter("recall");
      return ok(
        card.title + " filed in " + drawers.find((d) => d[0] === cmd)[1] + ".",
      );
    }
    if (s.chapter === "recall") {
      const order = orders[s.index];
      if (order && kinds.includes(cmd)) {
        s.drawer = cmd;
        return ok(
          "Michi opened " +
            drawers.find((d) => d[0] === cmd)[1] +
            ". Read the source before serving.",
        );
      }
      if (order && cmd.startsWith("cup-")) {
        if (!s.drawer)
          return no("Open a drawer to bring one record into this turn.");
        const record = read(s.drawer);
        if (s.drawer !== order.kind)
          return no("That record answers a different question. " + order.why);
        if (record?.tea !== cmd.slice(4))
          return no("Read the tea named on the retrieved record.");
        s.index++;
        s.drawer = null;
        return ok("Receipt signed using " + record.source + ". " + order.why);
      }
      if (!order && cmd === "checkout") {
        db.transaction(() => {
          run("UPDATE visits SET open=0 WHERE id='K17'");
          run(
            "UPDATE visits SET profile_cut=(SELECT MAX(seq) FROM memory) WHERE id IN (SELECT visit FROM trials)",
          );
        });
        newChapter("recipe");
        return ok(
          "K17 checked out. The active room slate is empty. The diary and guest book can still answer their questions.",
        );
      }
    }
    if (s.chapter === "recipe") {
      if (!s.diagnosed) {
        const practice = scores("practice");
        if (/^mat-[A-D]$/.test(cmd)) {
          s.mat = cmd.slice(4);
          const row = practice.find((r) => r.visit === s.mat);
          return ok(
            "Table " +
              row.visit +
              " received " +
              row.action +
              ". Compare the ticket with the delivery.",
          );
        }
        if (cmd === "flag") {
          const row = practice.find((r) => r.visit === s.mat);
          if (!row)
            return no(
              "Walk the kettle spirit to a table and open its order first.",
            );
          if (row.passed)
            return no(
              "The expected action and delivery agree at table " +
                row.visit +
                ". Try a ticket with a stay-only request.",
            );
          s.diagnosed = true;
          return ok(
            "Mismatch caught. The old scroll used barley at table B even though Koko requested plum. Now change the rule.",
          );
        }
        return no(
          "Follow the old scroll to a table and find the mismatched breakfast first.",
        );
      }
      if (["profile", "stay", "ask", "pour"].includes(cmd)) {
        if (cmd === "profile" || cmd === "stay") s.priority = cmd;
        else s.missing = cmd;
        s.tested = null;
        s.transfer = false;
        return ok("Recipe set. Run it against the four practice breakfasts.");
      }
      if (cmd === "taste") {
        s.tested = recipe();
        s.transfer = false;
        return ok(
          "The kettle spirit ran all four breakfasts. Inspect the actual deliveries.",
        );
      }
      const passed =
        s.tested === recipe() && scores("practice").every((row) => row.passed);
      if (cmd === "surprise") {
        if (!passed)
          return no(
            "Pass all four practice breakfasts with the current scroll first.",
          );
        s.transfer = true;
        return ok(
          "Two new guests tried the same scroll. Compare their orders with the receipts.",
        );
      }
      if (cmd === "hang") {
        if (
          !passed ||
          !s.transfer ||
          !scores("transfer").every((row) => row.passed)
        )
          return no(
            "A scroll needs four passing practice receipts and two passing surprise receipts before the inn adopts it.",
          );
        run("UPDATE house SET recipe=? WHERE singleton=1", [recipe()]);
        newChapter("amend");
        return ok(
          "The tested scroll is hanging by the kettle. Two new messages arrived.",
        );
      }
    }
    if (
      s.chapter === "amend" &&
      s.index === changes.length &&
      cmd.startsWith("final-")
    ) {
      const receipt = one(
        "SELECT p.wanted,p.action FROM service_plan p JOIN house h ON p.recipe=h.recipe WHERE visit='NEXT'",
      );
      if (cmd.slice(6) !== receipt.action)
        return no(
          "Koko now prefers " +
            receipt.wanted +
            ". The kettle holds only plum and barley. Follow the tested house scroll.",
        );
      newChapter("free");
      return ok(
        "Guest book updated, rain diary intact, and the guest was asked before a substitution. The four-drawer charm is yours.",
      );
    }
    return no("");
  }
  function counterexample(guest, request, stock) {
    if (
      !["Koko", "Sora"].includes(guest) ||
      !["", "plum", "barley", "sencha"].includes(request) ||
      !stock.every((t) => ["plum", "barley", "sencha"].includes(t))
    )
      throw Error("Unknown breakfast input");
    db.transaction(() => {
      run(
        "INSERT INTO visits(id,guest,request) VALUES('PLAY',?,?) ON CONFLICT(id) DO UPDATE SET guest=excluded.guest, request=excluded.request",
        [guest, request || null],
      );
      run("DELETE FROM kettle WHERE visit='PLAY'");
      for (const tea of new Set(stock))
        run("INSERT INTO kettle VALUES('PLAY',?)", [tea]);
    });
    return rows(
      "SELECT recipe,wanted,action FROM service_plan WHERE visit='PLAY' AND recipe IN ('profile-ask','stay-ask') ORDER BY recipe",
    );
  }
  function journal() {
    return rows("SELECT drawer,title,visit,tea FROM records ORDER BY seq");
  }
  return {
    s,
    move,
    read,
    readTrace,
    slip,
    count,
    scores,
    recipe,
    active,
    journal,
    counterexample,
    close: () => db.close(),
  };
}
