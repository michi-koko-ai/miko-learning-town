import {
  inspectTicket,
  batchTest,
  auditRollout,
  runClocks,
} from "./katazome-engine.mjs";
const chapters = [
  {
    id: "first",
    name: "The first indigo print",
    tier: "Apprentice",
    group: "press",
    goal: "Read a real tool observation. Use the original press and reader. Choose a printed slip, predict whether it fits, then stamp it.",
  },
  {
    id: "extra",
    name: "The extra flower",
    tier: "Apprentice",
    group: "press",
    goal: "Keep the original closed reader and switch to the desk press. Show Koko one new slip that still fits and one that breaks the old contract.",
  },
  {
    id: "reverse",
    name: "Turn the stencil around",
    tier: "Journeyman",
    group: "press",
    goal: "Reverse the test. Send the original press to the desk-aware reader. Stamp a fitting ticket, then test the whole batch to see if yesterday’s cases survive.",
  },
  {
    id: "moth",
    name: "The moth with a new name",
    tier: "Journeyman",
    group: "press",
    goal: "An open reader accepts extra fields, yet it still checks known values. Fit a desk-bearing slip, then catch an unfamiliar status from the night press with the same reader.",
  },
  {
    id: "roll",
    name: "The archive under the floor",
    tier: "Advanced",
    group: "vault",
    goal: "Update a running tool and its readers without breaking any live or archived ticket along the way. Old saved slips have no pickup desk.",
  },
  {
    id: "clock",
    name: "The Five-Tick Moth",
    tier: "Expert",
    group: "vault",
    goal: "A five-minute return and a five-second notification both print the number 5. Change the new writer and the clock reader until both actual waiting times match their orders.",
  },
];
const writers = {
  old: "Original press",
  desk: "Desk press",
  night: "Night press",
};
const readers = {
  old: "Original · closed",
  desk: "Desk optional",
  required: "Desk required",
  open: "Original · open",
  night: "Night reader",
};
const rollLabels = {
  "reader-desk": "Fit the optional-desk reader",
  "writer-desk": "Start the desk press",
  "reader-required": "Require a desk on every slip",
};
const $ = (id) => document.getElementById(id);
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const btn = (op, title, attrs = "") =>
  '<button type="button" data-op="' +
  op +
  '" ' +
  attrs +
  ">" +
  title +
  "</button>";
const options = (values, current) =>
  Object.entries(values)
    .map(
      ([id, title]) =>
        '<option value="' +
        id +
        '"' +
        (id === current ? " selected" : "") +
        ">" +
        title +
        "</option>",
    )
    .join("");
const key = "miko-katazome-v1";
let book,
  save,
  chapter,
  state,
  tabOnly = false,
  busy = false;
function loadBook() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
function blank(id) {
  return {
    writer: id === "reverse" ? "desk" : "old",
    reader: "old",
    ticket: 0,
    marks: [],
    steps: [],
    clockWriter: "bare",
    clockReader: "minutes",
    review: false,
  };
}
function restore(id, stored = {}) {
  const s = blank(id);
  if (!stored || typeof stored !== "object") return s;
  if (Object.hasOwn(writers, stored.writer)) s.writer = stored.writer;
  if (Object.hasOwn(readers, stored.reader)) s.reader = stored.reader;
  if (Number.isInteger(stored.ticket)) s.ticket = stored.ticket;
  s.steps = Array.isArray(stored.steps)
    ? stored.steps.filter((k) => Object.hasOwn(rollLabels, k)).slice(0, 8)
    : [];
  s.marks = Array.isArray(stored.marks)
    ? stored.marks.filter((k) =>
        ["sample", "fit", "tear", "reverse", "all", "desk", "status"].includes(
          k,
        ),
      )
    : [];
  s.clockWriter = stored.clockWriter === "tagged" ? "tagged" : "bare";
  s.clockReader = ["minutes", "seconds", "versioned"].includes(
    stored.clockReader,
  )
    ? stored.clockReader
    : "minutes";
  s.review = stored.review === true;
  return s;
}
function persist() {
  save.trials[chapter.id] = state;
  save.active[chapter.group] = chapter.id;
  const existing = loadBook();
  if (Array.isArray(existing.seals))
    save.seals = [
      ...new Set([
        ...save.seals,
        ...existing.seals.filter((s) => chapters.some((c) => c.id === s)),
      ]),
    ];
  try {
    localStorage.setItem(key, JSON.stringify(save));
  } catch {
    tabOnly = true;
  }
}
function say(msg) {
  $("result").textContent = msg;
}
function selected() {
  return (
    book.batches[state.writer].find((row) => row.ticket === state.ticket) ||
    book.batches[state.writer][0]
  );
}
function nameOf(t) {
  return t.guest + " · " + t.status + (t.desk ? " · desk " + t.desk : "");
}
function cloth(row) {
  const t = row.result;
  return (
    '<div class="cloth" draggable="true" id="cloth" aria-label="Selected ticket ' +
    escape(nameOf(t)) +
    '"><div class="selvage"></div><div><small>Bakery register</small><strong>' +
    escape(t.guest) +
    "</strong><span>" +
    escape(t.status) +
    "</span>" +
    (t.desk ? "<span>Desk " + escape(t.desk) + "</span>" : "") +
    "</div></div>"
  );
}
function schemaKeys(schema) {
  return Object.keys(schema.properties)
    .map(
      (k) =>
        "<span>" +
        escape(k) +
        (schema.required.includes(k) ? " ●" : " ◌") +
        "</span>",
    )
    .join("");
}
function pressRoom() {
  const batch = book.batches[state.writer],
    row = selected();
  state.ticket = row.ticket;
  const schema = book.schemas[state.reader];
  const t = batchTest(book, state.writer, state.reader);
  const audit = state.review
    ? '<section class="batch-result"><strong>' +
      t.passed +
      " / " +
      t.total +
      " fit this reader.</strong><p>" +
      (t.witness
        ? "First failed slip · " +
          escape(nameOf(t.witness.result)) +
          " · " +
          escape(t.witness.reason)
        : "Every emitted slip in this finite batch fits.") +
      "</p></section>"
    : "";
  const printLine = book.batches[state.writer]
    .map(
      (item, i) =>
        '<option value="' +
        item.ticket +
        '"' +
        (item.ticket === row.ticket ? " selected" : "") +
        ">" +
        String(i + 1).padStart(2, "0") +
        " · " +
        escape(nameOf(item.result)) +
        "</option>",
    )
    .join("");
  return (
    '<div class="settings"><label>1 · Printing tool<select id="writer">' +
    options(writers, state.writer) +
    '</select></label><span aria-hidden="true">→</span><label>2 · Agent reader<select id="reader">' +
    options(readers, state.reader) +
    "</select></label></div>" +
    '<div class="benches"><section><h3>Printed cloth ticket</h3><label>Choose a real tool result<select id="ticket">' +
    printLine +
    "</select></label>" +
    cloth(row) +
    '<code class="json">' +
    escape(JSON.stringify(row.result)) +
    "</code></section>" +
    '<section class="stencil"><h3>Koko’s reading stencil</h3><div class="slots">' +
    schemaKeys(schema) +
    "</div><p>● required · ◌ optional</p><p><b>Extra fields</b> " +
    (schema.additionalProperties === false
      ? "Closed. Return a ticket with an unfamiliar field."
      : "Open. A new field can pass.") +
    "</p><p><b>Allowed statuses</b> " +
    escape(schema.properties.status.enum.join(", ")) +
    "</p></section></div>" +
    '<p class="instruction">Predict the result. Tap a stamp, or drag the cloth onto it.</p><div class="stamps">' +
    btn("fit", "✿ &nbsp; Stamp a fit", 'data-drop="fit"') +
    btn("tear", "✕ &nbsp; Return the slip", 'data-drop="tear"') +
    "</div>" +
    '<div class="tools">' +
    btn("audit", "Test the whole batch") +
    "</div>" +
    audit +
    '<details class="specs"><summary>Inspect the writer and reader schemas</summary><h4>MCP tool outputSchema</h4><pre>' +
    escape(JSON.stringify(book.schemas[state.writer], null, 2)) +
    "</pre><h4>Installed reader rule</h4><pre>" +
    escape(JSON.stringify(schema, null, 2)) +
    "</pre></details>"
  );
}
function rollRoom() {
  const a = auditRollout(book, state.steps);
  const row = (n, live, archive) =>
    "<tr><th>" +
    escape(n) +
    "</th><td>" +
    live.passed +
    "/" +
    live.total +
    "</td><td>" +
    archive.passed +
    "/" +
    archive.total +
    "</td></tr>";
  const original = batchTest(book, "old", "old");
  return (
    '<p>The register and archive currently share the installed reader. The archive always keeps four original slips. Test each deployment step.</p><div class="flow roll-flow"><div><span>Live tool →</span><span>Saved slips →</span></div><b>Installed reader</b></div><div class="switches">' +
    Object.entries(rollLabels)
      .map(([id, title]) => btn(id, title))
      .join("") +
    "</div>" +
    "<table><caption>Tickets read after each change</caption><thead><tr><th>Change</th><th>Live</th><th>Archive</th></tr></thead><tbody>" +
    row("Original shift", original, original) +
    a.ledger.map((r) => row(rollLabels[r.step], r.live, r.archive)).join("") +
    "</tbody></table>" +
    (a.broken
      ? '<p class="witness">First interruption · ' +
        escape(
          nameOf((a.broken.live.witness || a.broken.archive.witness).result),
        ) +
        " · " +
        escape((a.broken.live.witness || a.broken.archive.witness).reason) +
        "</p>"
      : "") +
    '<div class="tools">' +
    btn("launch", "Ring the release bell") +
    btn("reset", "Rewind the rollout") +
    "</div>"
  );
}
function clockRoom() {
  const a = runClocks(state.clockWriter, state.clockReader);
  return (
    '<div class="moth"><span aria-hidden="true">蛾</span><div><b>Five-Tick Moth</b><p>The old printer always meant minutes. The new one means seconds. Compare the visible slips before changing a rule.</p></div></div>' +
    '<div class="settings"><label>New clock writer<select id="clockWriter">' +
    options(
      {
        bare: "Print the bare number",
        tagged: "Print an explicit seconds field",
      },
      state.clockWriter,
    ) +
    '</select></label><span>→</span><label>Reader rule<select id="clockReader">' +
    options(
      {
        minutes: "Treat every slip as minutes",
        seconds: "Treat every slip as seconds",
        versioned: "Untagged = legacy minutes; tagged seconds = seconds",
      },
      state.clockReader,
    ) +
    "</select></label></div>" +
    "<table><caption>Run both order clocks</caption><thead><tr><th>Order</th><th>Printed slip</th><th>Needed</th><th>Actual</th></tr></thead><tbody><tr><th>Saved return</th><td><code>" +
    escape(JSON.stringify(a.archive)) +
    "</code></td><td>300 s</td><td>" +
    a.oldSeconds +
    " s</td></tr><tr><th>New ping</th><td><code>" +
    escape(JSON.stringify(a.fresh)) +
    "</code></td><td>5 s</td><td>" +
    a.newSeconds +
    " s</td></tr></tbody></table>" +
    "<p>A schema can accept the integer 5 in both systems. Compare elapsed seconds to test what the value means.</p>" +
    '<div class="clock-wings" aria-label="Moth clock predictions"><span data-solved="' +
    (a.oldSeconds === 300) +
    '">Return wing · ' +
    (a.oldSeconds === 300 ? "on time" : "early") +
    '</span><span data-solved="' +
    (a.newSeconds === 5) +
    '">Ping wing · ' +
    (a.newSeconds === 5 ? "on time" : "late") +
    "</span></div>" +
    btn("strike", "Stamp both clocks and challenge the moth")
  );
}
let cardImage = "";
function makePatternCard() {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 600;
  const g = canvas.getContext("2d");
  g.fillStyle = "#283755";
  g.fillRect(0, 0, 900, 600);
  g.fillStyle = "#fbf2dc";
  g.fillRect(15, 15, 870, 570);
  const art = document.querySelector(".hero img");
  if (art.complete && art.naturalWidth)
    g.drawImage(
      art,
      0,
      0,
      art.naturalWidth,
      art.naturalHeight,
      30,
      30,
      405,
      230,
    );
  g.fillStyle = "#3c517c";
  g.font = "bold 18px sans-serif";
  g.fillText("MIKO LEARNING TOWN", 465, 78);
  g.fillStyle = "#293959";
  g.font = "bold 44px Georgia, serif";
  g.fillText("Indigo Stencil", 465, 138);
  g.fillText("Keeper", 465, 188);
  g.font = "20px Georgia, serif";
  g.fillText("Michi & Koko · Katazome House", 465, 229);
  [
    "Tool receipt",
    "Extra field",
    "Reverse direction",
    "Open stencil",
    "Archive rollout",
    "Five-Tick Moth",
  ].forEach((label, i) => {
    const x = 32 + (i % 3) * 282,
      y = 278 + Math.floor(i / 3) * 110;
    g.fillStyle = i % 2 ? "#3c5475" : "#725042";
    g.fillRect(x, y, 270, 98);
    g.strokeStyle = "#eddbaf";
    g.setLineDash([4, 4]);
    g.strokeRect(x + 5, y + 5, 260, 88);
    g.fillStyle = "#efdba9";
    g.font = "bold 26px Georgia, serif";
    g.fillText("✿", x + 18, y + 40);
    g.fillStyle = "#fff6df";
    g.font = "bold 19px Georgia, serif";
    g.fillText(label, x + 18, y + 72);
  });
  g.fillStyle = "#314665";
  g.font = "bold 20px sans-serif";
  g.fillText(
    "Six seals earned  ·  Archived return 300 s  /  New ping 5 s",
    32,
    548,
  );
  return canvas.toDataURL("image/png");
}
function draw(note = "") {
  $("chapters").value = chapter.id;
  $("tier").textContent =
    chapter.tier + " · Shift " + (chapters.indexOf(chapter) + 1) + " of 6";
  $("chapter-title").textContent = chapter.name;
  $("goal").textContent = chapter.goal;
  $("play").innerHTML =
    chapter.group === "press"
      ? pressRoom()
      : chapter.id === "roll"
        ? rollRoom()
        : clockRoom();
  $("source").textContent =
    book.source[chapter.group === "press" ? state.writer : "desk"];
  $("seals").textContent =
    save.seals.length + " / 6 cloth seals" + (tabOnly ? " · this tab" : "");
  const i = chapters.indexOf(chapter);
  $("actions").innerHTML =
    (save.seals.includes(chapter.id)
      ? '<strong class="seal">✿ Cloth seal earned</strong> ' +
        (i < 5 ? btn("next", "Next shift →") : "")
      : "") +
    (save.seals.length === 6
      ? '<section class="prize"><b>✿ Indigo Stencil Keeper</b><p>Both clocks ran on time. Take your six-seal pattern card home.</p>' +
        '<a class="pattern-download" download="koko-indigo-stencil-keeper.png"><img width="900" height="600" alt="Indigo Stencil Keeper card with Michi and Koko and six cloth seals"><span>Download my illustrated pattern card ↓</span></a></section>'
      : "");
  if (save.seals.length === 6) {
    if (!cardImage) cardImage = makePatternCard();
    const card = document.querySelector(".pattern-download");
    card.href = cardImage;
    card.querySelector("img").src = cardImage;
  }
  say(note);
}
function finish(note) {
  if (!save.seals.includes(chapter.id)) save.seals.push(chapter.id);
  persist();
  draw(note);
}
function mark(id) {
  if (!state.marks.includes(id)) state.marks.push(id);
}
function stamp(fit) {
  const row = selected(),
    verdict = inspectTicket(book.schemas[state.reader], row.result);
  const direction =
    writers[state.writer] + " → " + readers[state.reader] + ". ";
  if (verdict.ok !== fit) {
    say(direction + verdict.reason + " Try the other stamp.");
    return;
  }
  const { writer: w, reader: r } = state;
  const detail = direction + verdict.reason;
  if (chapter.id === "first" && w === "old" && r === "old" && fit)
    return finish(detail + " The current tool observation passed.");
  if (chapter.id === "extra" && w === "desk" && r === "old") {
    mark(fit ? "fit" : "tear");
    if (state.marks.includes("fit") && state.marks.includes("tear"))
      return finish(
        detail +
          " The old reader accepts the slips without desk and returns the others.",
      );
  }
  if (chapter.id === "reverse" && w === "old" && r === "desk" && fit)
    mark("reverse");
  if (chapter.id === "moth" && r === "open") {
    if (w === "desk" && row.result.desk && fit) mark("desk");
    if (w === "night" && row.result.status === "investigating" && !fit)
      mark("status");
    if (state.marks.includes("desk") && state.marks.includes("status"))
      return finish(
        detail + " A new key and a new value hit different checks.",
      );
  }
  persist();
  draw(
    detail +
      " " +
      {
        first: "Try the original press and original reader.",
        extra:
          "Show a fit and a return from the desk press to the original reader.",
        reverse: "Now test the original batch with the optional-desk reader.",
        moth: "Show an extra desk that fits and an investigating status that fails with the open reader.",
      }[chapter.id],
  );
}
function enter(id, focus = false) {
  chapter = chapters.find((c) => c.id === id) || chapters[0];
  state = restore(chapter.id, save.trials[chapter.id]);
  const hash = "#" + chapter.group;
  if (location.hash !== hash) {
    const from = location.href;
    history.replaceState(null, "", location.pathname + location.search + hash);
    window.dispatchEvent(
      new HashChangeEvent("hashchange", {
        oldURL: from,
        newURL: location.href,
      }),
    );
  }
  draw();
  if (focus) $("chapter-title").focus();
  persist();
}
function enterGroup(group) {
  const current =
    chapters.find((c) => c.group === group && save.active[group] === c.id) ||
    chapters.find((c) => c.group === group);
  enter(current.id);
}
function pressStamp(id) {
  const actual = inspectTicket(book.schemas[state.reader], selected().result);
  stamp(id === "fit");
  $("cloth").dataset.imprint = actual.ok ? "FITS" : "RETURN";
  document
    .querySelector('[data-op="' + id + '"]')
    .focus({ preventScroll: true });
}
function action(id) {
  if (id === "fit" || id === "tear") {
    pressStamp(id);
    return;
  }
  if (id === "audit") {
    state.review = true;
    const a = batchTest(book, state.writer, state.reader);
    if (
      chapter.id === "reverse" &&
      state.writer === "old" &&
      state.reader === "desk" &&
      state.marks.includes("reverse") &&
      a.passed === a.total
    )
      return finish(
        "All " +
          a.total +
          " original slips fit. The reversed direction preserved every archived shape in this batch.",
      );
    persist();
    draw(
      "Batch checked. Compare the count and the first failed slip below the stamps.",
    );
    return;
  }
  if (Object.hasOwn(rollLabels, id)) {
    if (state.steps.length >= 8) {
      say("The shift log is full. Rewind to try a new release order.");
      return;
    }
    state.steps.push(id);
    persist();
    draw("Installed · " + rollLabels[id] + ". Check both columns.");
    return;
  }
  if (id === "reset") {
    state = blank(chapter.id);
    persist();
    draw("Fresh rollout. Your earned seals stay in the pattern book.");
    return;
  }
  if (id === "launch") {
    const a = auditRollout(book, state.steps);
    if (a.ready)
      return finish(
        "The reader learned both shapes before the new press started. All live and archived tickets stayed readable through every change.",
      );
    say(
      a.broken
        ? "A shift lost tickets before the bell. Rewind and change the order."
        : "The old press is still running or the dual-format reader is missing. Test the upgrade first.",
    );
    return;
  }
  if (id === "strike") {
    const a = runClocks(state.clockWriter, state.clockReader);
    if (a.ready)
      return finish(
        "The saved return waited 300 seconds and the new ping waited 5. Both clients met their actual time contracts.",
      );
    say(
      "The moth kept a wing. Saved return " +
        a.oldSeconds +
        " s, new ping " +
        a.newSeconds +
        " s. Compare those with the two orders.",
    );
    return;
  }
  if (id === "next") {
    enter(chapters[chapters.indexOf(chapter) + 1].id, true);
    return;
  }
}
$("counter").addEventListener("click", (e) => {
  const b = e.target.closest("[data-op]");
  if (!b) return;
  if (b.dataset.op === "reload") start();
  else if (book) action(b.dataset.op);
});
$("counter").addEventListener("change", (e) => {
  const id = e.target.id;
  if (!book) return;
  if (id === "chapters") {
    enter(e.target.value, true);
    return;
  }
  if (
    !["writer", "reader", "ticket", "clockWriter", "clockReader"].includes(id)
  )
    return;
  state[id] = id === "ticket" ? Number(e.target.value) : e.target.value;
  if (id === "writer") state.ticket = book.batches[state.writer][0].ticket;
  if (id === "writer" || id === "reader") state.review = false;
  persist();
  draw();
  $(id)?.focus({ preventScroll: true });
});
$("play").addEventListener("dragstart", (e) => {
  if (e.target.closest("#cloth"))
    e.dataTransfer.setData("text/plain", "katazome-ticket:" + state.ticket);
});
$("play").addEventListener("dragover", (e) => {
  if (e.target.closest("[data-drop]")) e.preventDefault();
});
$("play").addEventListener("drop", (e) => {
  const target = e.target.closest("[data-drop]");
  if (!target) return;
  e.preventDefault();
  if (
    e.dataTransfer.getData("text/plain") ===
    "katazome-ticket:" + state.ticket
  )
    pressStamp(target.dataset.drop);
});
window.addEventListener("hashchange", () => {
  const group = location.hash.slice(1);
  if (book && ["press", "vault"].includes(group) && group !== chapter.group)
    enterGroup(group);
});
$("enter").addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  $("counter").scrollIntoView();
  $("chapter-title").focus({ preventScroll: true });
});
async function start() {
  if (busy) return;
  busy = true;
  try {
    const res = await fetch("examples/katazome_receipts.json");
    if (!res.ok) throw Error("Could not read the book");
    const data = await res.json();
    if (data.tickets.length !== 18 || data.batches.desk.length !== 12)
      throw Error("Incomplete book");
    book = data;
    const previous = loadBook();
    save = {
      seals: Array.isArray(previous.seals)
        ? [
            ...new Set(
              previous.seals.filter((k) => chapters.some((c) => c.id === k)),
            ),
          ]
        : [],
      active:
        previous.active && typeof previous.active === "object"
          ? previous.active
          : {},
      trials:
        previous.trials && typeof previous.trials === "object"
          ? previous.trials
          : {},
    };
    $("chapters").innerHTML = chapters
      .map(
        (c) => '<option value="' + c.id + '">' + escape(c.name) + "</option>",
      )
      .join("");
    $("chapters").disabled = false;
    enterGroup(location.hash === "#vault" ? "vault" : "press");
  } catch {
    book = null;
    $("play").innerHTML =
      "<p>Koko couldn’t open the receipt book.</p>" +
      btn("reload", "Try the receipt book again");
  } finally {
    busy = false;
    $("play").setAttribute("aria-busy", "false");
  }
}
start();
