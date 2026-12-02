import {
  id,
  mark,
  labels,
  stampBook,
  cuts,
  ideal,
  archive,
  chain,
  project,
  inkText,
  latestRead,
  fold,
  evening,
  makeDesk,
  visit,
  guestNote,
  readFile,
  changeJar,
  labelOrder,
  jsonl,
} from "./examples/suzuri.mjs";
const $ = (s) => document.querySelector(s),
  storage = "miko-suzuri-v1";
const titles = [
  "Read the two ribbons",
  "Fit a fold into six ink wells",
  "Face the ink squid",
  "Label tonight’s delivery",
  "Open your ink desk",
];
const missions = [
  "Michi worked on plum and tea recipes in one session. Read the recorded glaze on each branch. Decide where to check what is in the jar today.",
  "A small reading window must preserve Koko’s order and an auditable file read. Set the first raw card to keep, stamp facts from the earlier cards, then test your fold.",
  "The squid has mixed an older summary and a later sibling into its deck. Rebuild the messages the model receives on each of two leaves, in reading order.",
  "Koko wants the three-bun order with a gold bell. Choose its conversation, read the current recipe and ask the label tool to use that revision. Watch what happens when the kitchen changes.",
  "Switch leaves, append a guest note, change the jar and read the file. Download a raw branch and compare its cards with the messages in the model’s reading window.",
];
const initial = () => ({
  floor: 0,
  seals: [false, false, false, false],
  trial: "plum",
  checked: [],
  detail: "b3",
  first: "c4",
  stamps: [],
  tested: false,
  accepted: null,
  duel: "tea",
  hand: [],
  defeated: [],
  events: [],
  jarChanged: false,
});
const base = archive(),
  validFold = (f) =>
    f &&
    cuts.includes(f.first) &&
    Array.isArray(f.stamps) &&
    f.stamps.every((s) => Object.hasOwn(stampBook, s)) &&
    fold(f.first, f.stamps).pass;
function replay(g) {
  let s = makeDesk((g.accepted || ideal).first, (g.accepted || ideal).stamps);
  for (const e of g.events) {
    if (e.act === "visit") s = visit(s, e.id);
    else if (e.act === "read") s = readFile(s);
    else if (e.act === "jar") s = changeJar(s);
    else if (e.act === "label") s = labelOrder(s).state;
    else if (e.act === "note") s = guestNote(s, e.text);
  }
  return s;
}
const pool = [
  "e1",
  "c4",
  "d1",
  "d2",
  "b4",
  "d4",
  "b2",
  "d3",
  "b3",
  "c0",
  "a1",
  "c3",
];
function restore() {
  const g = initial();
  try {
    const v = JSON.parse(localStorage.getItem(storage));
    if (!v) return g;
    for (let i = 0; i < 4; i++)
      g.seals[i] = v.seals?.[i] === true && (i === 0 || g.seals[i - 1]);
    if (validFold(v.accepted))
      g.accepted = {
        first: v.accepted.first,
        stamps: [...new Set(v.accepted.stamps)],
      };
    else g.seals.fill(false, 1);
    g.floor = Number.isInteger(v.floor)
      ? Math.min(Math.max(0, v.floor), g.seals.filter(Boolean).length)
      : 0;
    if (["plum", "tea"].includes(v.trial)) g.trial = v.trial;
    for (const k of ["checked", "defeated"])
      if (Array.isArray(v[k]))
        g[k] = ["plum", "tea"].filter((t) => v[k].includes(t));
    if (["tea", "plum"].includes(v.duel)) g.duel = v.duel;
    if (cuts.includes(v.first)) g.first = v.first;
    if (Array.isArray(v.stamps))
      g.stamps = Object.keys(stampBook).filter((s) => v.stamps.includes(s));
    if (Object.hasOwn(labels, v.detail)) g.detail = v.detail;
    if (Array.isArray(v.hand))
      g.hand = [...new Set(v.hand)].filter((x) => pool.includes(x));
    g.tested = v.tested === true;
    if (Array.isArray(v.events)) {
      g.events = v.events.slice(0, 240);
      try {
        replay(g);
      } catch {
        g.events = [];
      }
    }
    g.jarChanged = g.events.some((e) => e.act === "jar");
  } catch {}
  return g;
}
let g = restore(),
  report = "",
  noteDraft = "";
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const name = (k) => labels[k] || "Desk card " + k.toUpperCase();
const cardName = (e) => name(mark(e.id));
const btn = (act, t, cls = "") =>
  '<button type="button" data-act="' +
  act +
  '" class="' +
  cls +
  '">' +
  t +
  "</button>";
const opt = (k, v, t, on) =>
  '<button type="button" data-' +
  k +
  '="' +
  v +
  '" aria-pressed="' +
  on +
  '">' +
  t +
  "</button>";
const chips = (k, pairs, selected) =>
  '<div class="actions">' +
  pairs
    .map(([v, t]) =>
      opt(
        k,
        v,
        t,
        Array.isArray(selected) ? selected.includes(v) : v === selected,
      ),
    )
    .join("") +
  "</div>";
const note = (head, body) =>
  '<div class="case"><b>' +
  esc(head) +
  "</b><small>" +
  esc(body) +
  "</small></div>";
const say = (head, body, good = false) => {
  report =
    '<div class="report ' +
    (good ? "good" : "") +
    '"><b>' +
    esc(head) +
    "</b>" +
    esc(body) +
    "</div>";
};
const add = (list, k) => (list.includes(k) ? list : [...list, k]);
const output = (records) =>
  '<ol class="output" aria-label="Reading order">' +
  records.map((e) => "<li>" + esc(cardName(e)) + "</li>").join("") +
  "</ol>";
const trace = (records) =>
  "<details><summary>Read the projected messages</summary>" +
  records.map((e) => note(cardName(e), inkText(e))).join("") +
  "</details>";
function tree(entries, leaf, rows, detail) {
  const path = new Set(chain(entries, leaf).map((e) => e.id));
  return (
    '<p class="tree-key">Gold cards follow the selected leaf back to its root.</p><div class="rails" aria-label="Session tree">' +
    rows
      .map(
        ([label, marks]) =>
          '<div class="rail"><b>' +
          esc(label) +
          "</b>" +
          marks
            .map(
              (k) =>
                '<button type="button" class="paper ' +
                (path.has(id(k)) ? "path" : "") +
                '" data-inspect="' +
                k +
                '" data-focus="' +
                (k === detail) +
                '" aria-label="Inspect ' +
                esc(name(k)) +
                '">' +
                k.toUpperCase() +
                "<small>" +
                esc(name(k)) +
                "</small></button>",
            )
            .join("") +
          "</div>",
      )
      .join("") +
    "</div>"
  );
}
const rails = [
  ["Root", ["a1", "a2"]],
  ["↳ Plum", ["b1", "b2", "b3", "b4"]],
  ["↳ Tea", ["c0", "c1", "c2", "c3", "c4"]],
];
function inspect(entries, detail) {
  const e = entries.find((r) => r.id === id(detail));
  if (!e) return "";
  let bottom =
    e.type === "compaction"
      ? "First raw card kept: " + name(mark(e.firstKeptEntryId))
      : e.type === "branch_summary"
        ? "Recap of " +
          name(mark(e.fromId)) +
          ". Its parent on the tea ribbon is " +
          name(mark(e.parentId)) +
          "."
        : e.parentId
          ? "Parent: " + name(mark(e.parentId))
          : "Root card";
  return (
    '<div class="inkcard"><b>' +
    esc(cardName(e)) +
    "</b><div>" +
    esc(inkText(e)) +
    "</div><small>" +
    esc(bottom) +
    "</small></div>"
  );
}
function ribbons() {
  const leaf = id(g.trial === "plum" ? "b4" : "c4"),
    visible = project(base, leaf);
  return (
    '<div class="spread"><div class="board"><p class="eyebrow">Archive wall · Two leaves</p><h3>Pick a ribbon, then inspect a card</h3>' +
    chips(
      "trial",
      [
        ["plum", "Plum ribbon"],
        ["tea", "Tea ribbon"],
      ],
      g.trial,
    ) +
    tree(base, leaf, rails, g.detail) +
    inspect(base, g.detail) +
    '</div><div class="panel"><h3>Model’s reading window</h3>' +
    output(visible) +
    trace(visible) +
    "<fieldset><legend>Which glaze did the tool observe on this ribbon?</legend>" +
    chips(
      "glaze",
      [
        ["plum", "Plum"],
        ["matcha", "Matcha"],
        ["yuzu", "Yuzu"],
      ],
      null,
    ) +
    "</fieldset><p>" +
    g.checked.length +
    " / 2 receipts identified</p>" +
    (g.checked.length === 2
      ? "<fieldset><legend>Koko just replaced the jar. How can Michi know today’s glaze?</legend>" +
        chips(
          "fresh",
          [
            ["history", "Reopen the tea ribbon"],
            ["file", "Read recipe.txt again"],
          ],
          null,
        ) +
        "</fieldset>"
      : "") +
    "</div></div>"
  );
}
function folding() {
  const f = fold(g.first, g.stamps);
  const meter = Array.from(
    { length: Math.max(6, f.cost) },
    (_, i) =>
      '<i aria-hidden="true" class="' +
      (i < f.cost ? (i > 5 ? "spill" : "filled") : "") +
      '"></i>',
  ).join("");
  const list = chain(base, id("c4")).filter((e) => cuts.includes(mark(e.id)));
  return (
    '<div class="spread"><div class="panel"><h3>Set a bookmark</h3><p>Everything from the bookmark onward stays raw. Each retained card costs one well. The summary comes first.</p>' +
    chips(
      "cut",
      [
        ...list.map((e) => [mark(e.id), cardName(e)]),
        ["d1", "Keep no raw cards"],
      ],
      g.first,
    ) +
    "<fieldset><legend>Stamp facts from before the bookmark</legend><p>Each stamp also costs one well. Inspect the archive for evidence.</p>" +
    chips(
      "stamp",
      Object.entries(stampBook).map(([k, f]) => [k, f.text]),
      g.stamps,
    ) +
    "</fieldset>" +
    btn("test-fold", "Test Koko’s fold", "go") +
    '</div><div class="board"><p class="eyebrow">Six-well inkstone</p><h3>' +
    f.cost +
    ' / 6 wells used</h3><div class="meter">' +
    meter +
    "</div>" +
    output(f.visible) +
    inspect(f.entries, "d1") +
    (g.tested
      ? '<ul class="checks">' +
        [
          [f.copied, "All stamps have an earlier source"],
          [
            f.facts.count && f.facts.wrap && f.facts.tray,
            "Three buns, cedar paper and blue tray survive",
          ],
          [f.paired, "The tea tool call and its receipt survive together"],
          [f.cost <= 6, "Fits the six-well budget"],
        ]
          .map(([ok, t]) => "<li>" + (ok ? "✓ " : "× ") + t + "</li>")
          .join("") +
        "</ul>"
      : "") +
    "<details><summary>Inspect the raw tea ribbon</summary>" +
    chain(base, id("c4"))
      .map((e) => note(cardName(e), inkText(e)))
      .join("") +
    "</details></div></div>"
  );
}
function boss() {
  const entries = evening(g.accepted.first, g.accepted.stamps),
    leaf = id(g.duel === "tea" ? "d4" : "e1");
  return (
    '<div class="spread"><div class="board"><div class="jaw"><span class="squid" role="img" aria-label="Blue ink squid"></span><div><b>Sumi, keeper of two seals</b><small>' +
    g.defeated.length +
    " / 2 seals lit</small></div></div>" +
    chips(
      "duel",
      [
        ["tea", "Evening tea leaf"],
        ["plum", "Plum leaf"],
      ],
      g.duel,
    ) +
    "<p>Light the seal by assembling this leaf’s model messages. Tap any archive card to read its text and bookmark.</p>" +
    tree(
      entries,
      leaf,
      [...rails, ["↳ Tea", ["d1", "d2", "d3", "d4"]], ["↳ Plum", ["e1"]]],
      g.detail,
    ) +
    inspect(entries, g.detail) +
    '</div><div class="panel"><h3>Load the reading window</h3><p>The newest compaction on this leaf supplies one summary. Then add the raw messages it kept, in their original order.</p>' +
    '<div class="actions deck">' +
    pool
      .map(
        (k) =>
          '<button type="button" draggable="true" data-place="' +
          k +
          '" aria-pressed="' +
          g.hand.includes(k) +
          '">' +
          esc(name(k)) +
          "</button>",
      )
      .join("") +
    "</div>" +
    '<h3>Your reading rail</h3><p>Tap a deck card to add it. Tap a rail card to lift it, or drag a card before another one.</p><ol id="reading-rail" aria-label="Your reading rail">' +
    (g.hand.length
      ? g.hand
          .map(
            (k, i) =>
              '<li><button type="button" draggable="true" data-lift="' +
              k +
              '" aria-label="Lift ' +
              esc(name(k)) +
              '">' +
              (i + 1) +
              " · " +
              esc(name(k)) +
              "</button></li>",
          )
          .join("")
      : '<li class="rail-empty">Drop the first card here.</li>') +
    "</ol>" +
    '<div class="actions">' +
    btn("undo", "Lift the last card") +
    btn("clear", "Clear the window") +
    btn("shine", "Light this seal", "go") +
    "</div></div></div>"
  );
}
function desk(workshop) {
  const s = replay(g),
    ctx = project(s.entries, s.leaf),
    raw = chain(s.entries, s.leaf),
    obs = latestRead(ctx),
    receipt = s.receipts[0];
  const leafOpt = [
    ["d4", "Evening branch"],
    ["e1", "Plum branch"],
  ];
  if (workshop) {
    leafOpt.push(["d1", "First fold"], ["c4", "Tea before the fold"]);
    for (const e of s.entries.filter(
      (e) => parseInt(e.id, 16) >= 0x1000 && e.message?.role !== "assistant",
    ))
      leafOpt.push([mark(e.id), name(mark(e.id))]);
  }
  return (
    '<div class="spread"><div class="board"><p class="eyebrow">Pi-style session · Selected leaf ' +
    esc(mark(s.leaf).toUpperCase()) +
    "</p><h3>What Michi can read this turn</h3>" +
    chips("leaf", leafOpt, mark(s.leaf)) +
    output(ctx) +
    trace(ctx) +
    "<details><summary>" +
    raw.length +
    " raw entries on this branch</summary>" +
    output(raw) +
    '</details></div><div class="panel"><h3>' +
    (workshop ? "Your ink desk" : "Three-bun label desk") +
    '</h3><div class="machine">' +
    note(
      "Latest tool read",
      obs
        ? "r" + obs.revision + " · " + obs.glaze
        : "No raw file receipt in this window",
    ) +
    note("Kitchen file", "r" + s.file.revision + " · " + s.file.glaze) +
    note(
      "Printed label",
      receipt
        ? receipt.ticket + " · r" + receipt.revision + " · " + receipt.glaze
        : "None",
    ) +
    '</div><p>The file pane shows the real kitchen to you. Michi’s label tool requires a matching read receipt in the selected conversation.</p><div class="actions">' +
    btn("read", "Read recipe.txt") +
    btn("label", "Print the bell label", "go") +
    (workshop ? btn("jar", "Change the jar") : "") +
    (g.events.length >= 230
      ? btn("new-book", "Start a fresh practice desk")
      : "") +
    "</div>" +
    (workshop
      ? '<label for="guest-note">Add a guest note to this branch</label><textarea maxlength="160" id="guest-note" placeholder="Save one detail for the next shift.">' +
        esc(noteDraft) +
        '</textarea><div class="actions">' +
        btn("append", "Clip this note to the ribbon") +
        btn("download", "Download this branch · JSONL") +
        "</div><p>Includes the raw ancestry and its summaries. To inspect it offline, run <code>node suzuri.mjs --inspect suzuri-branch.jsonl</code>.</p>"
      : "<p>Koko will change the glaze once during printing. Catch a stale read, then check the file again.</p>") +
    "</div></div>"
  );
}
function draw(focus = false) {
  const i = g.floor;
  $("#watch").textContent = [
    "Shift 1 · Read",
    "Shift 2 · Compress",
    "Shift 3 · Guardian",
    "Shift 4 · Verify",
    "After hours · Workshop",
  ][i];
  $("#title").textContent = titles[i];
  $("#mission").textContent = missions[i];
  $("#score").textContent = g.seals[3]
    ? "✦ Golden Bookmark"
    : g.seals.filter(Boolean).length + " / 4 seals";
  $("#station").innerHTML =
    i === 0
      ? ribbons()
      : i === 1
        ? folding()
        : i === 2
          ? boss()
          : desk(i === 4);
  $("#report").innerHTML = report;
  const max = g.seals.filter(Boolean).length;
  $("#route").innerHTML =
    (g.seals[i]
      ? btn(
          "next",
          i === 3 ? "Open the ink workshop →" : "Take the next shift →",
          "go",
        )
      : "") +
    (g.seals[3] ? '<span class="prize">✦ Golden Bookmark earned</span>' : "") +
    (max
      ? '<label>Revisit <select id="visit">' +
        titles
          .slice(0, max + 1)
          .map(
            (t, n) =>
              '<option value="' +
              n +
              '" ' +
              (n === i ? "selected" : "") +
              ">" +
              t +
              "</option>",
          )
          .join("") +
        "</select></label>"
      : "");
  if (focus) $("#title").focus();
  try {
    localStorage.setItem(storage, JSON.stringify(g));
  } catch {}
}
function push(event) {
  if (g.events.length >= 240) {
    say(
      "This desk is full",
      "Download the current branch before starting another desk.",
    );
    return false;
  }
  g.events.push(event);
  return true;
}
$("#table").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset,
    a = d.act;
  report = "";
  if (d.inspect) {
    g.detail = d.inspect;
  } else if (d.trial) {
    g.trial = d.trial;
    g.detail = d.trial === "plum" ? "b3" : "c3";
  } else if (d.glaze) {
    const seen = latestRead(
      project(base, id(g.trial === "plum" ? "b4" : "c4")),
    );
    if (d.glaze === seen.glaze) {
      g.checked = add(g.checked, g.trial);
      say(
        "Receipt found",
        "On this branch the tool returned " +
          seen.glaze +
          " at revision " +
          seen.revision +
          ".",
        true,
      );
    } else
      say(
        "Check the receipt",
        "Open the tool result on the selected ribbon. A recap of the other trial can mention a different glaze.",
      );
  } else if (d.fresh) {
    if (d.fresh === "file") {
      g.seals[0] = true;
      say(
        "First seal lit",
        "A new file read can tell the next turn what changed in the kitchen.",
        true,
      );
    } else
      say(
        "The old receipt stays old",
        "Picking another leaf changes the conversation. Koko’s latest edit lives in recipe.txt.",
      );
  } else if (d.cut) {
    g.first = d.cut;
    g.tested = false;
  } else if (d.stamp) {
    g.stamps = g.stamps.includes(d.stamp)
      ? g.stamps.filter((k) => k !== d.stamp)
      : [...g.stamps, d.stamp];
    g.tested = false;
  } else if (a === "test-fold") {
    g.tested = true;
    const f = fold(g.first, g.stamps);
    if (f.pass) {
      g.seals[1] = true;
      g.accepted = { first: g.first, stamps: [...g.stamps] };
      say(
        "Your fold is sealed",
        f.cost +
          " wells preserve all three order facts and both halves of the tea read.",
        true,
      );
    } else
      say(
        "Inspect the inkstone",
        !f.copied
          ? "One stamp has no supporting card before your bookmark."
          : !f.paired
            ? "Keep the tool call as well as its result so the read can be audited."
            : !Object.values(f.facts).every(Boolean)
              ? "The folded order lost a fact. Find its card and preserve it."
              : "The fold spills over six wells. Shorten its raw tail or remove an unnecessary stamp.",
      );
  } else if (d.duel) {
    g.duel = d.duel;
    g.hand = [];
    g.detail = g.duel === "tea" ? "d4" : "e1";
  } else if (d.place) {
    g.hand = add(g.hand, d.place);
  } else if (d.lift) {
    g.hand = g.hand.filter((k) => k !== d.lift);
  } else if (a === "undo") {
    g.hand.pop();
  } else if (a === "clear") {
    g.hand = [];
  } else if (a === "shine") {
    const entries = evening(g.accepted.first, g.accepted.stamps),
      kept = project(entries, id(g.duel === "tea" ? "d4" : "e1")).map((e) =>
        mark(e.id),
      );
    if (g.hand.join(",") === kept.join(",")) {
      g.defeated = add(g.defeated, g.duel);
      g.seals[2] = g.defeated.length === 2;
      say(
        "The " + g.duel + " seal glows",
        g.seals[2]
          ? "Both leaves now project the correct reading order."
          : "Switch leaves to recover the other seal.",
        true,
      );
    } else {
      const i = kept.findIndex((k, n) => k !== g.hand[n]);
      say(
        "The squid spots a stray card",
        i < 0
          ? "The window has extra cards at the end."
          : i === 0
            ? "Start with the newest compaction on this branch, even if a sibling was saved later."
            : "Read the newest bookmark. Place only message-bearing cards from its kept range. An older compaction inside that range contributes no second summary.",
      );
    }
  } else if (d.leaf) {
    push({ act: "visit", id: id(d.leaf) });
  } else if (a === "read") {
    if (push({ act: "read" })) {
      const s = replay(g);
      say(
        "A tool receipt is on this ribbon",
        "recipe.txt returned " +
          s.file.glaze +
          " at r" +
          s.file.revision +
          ". The harness appended both the call and its result.",
        true,
      );
    }
  } else if (a === "jar") {
    if (push({ act: "jar" }))
      say(
        "Koko changed the kitchen file",
        "The saved conversation still has the earlier read.",
      );
  } else if (a === "label") {
    let s = replay(g),
      decision = labelOrder(s);
    if (g.floor === 3 && decision.ok && !g.jarChanged && !s.receipts.length) {
      if (push({ act: "jar" })) g.jarChanged = true;
      s = replay(g);
      decision = labelOrder(s);
    }
    if (decision.ok) {
      if (push({ act: "label" })) {
        g.seals[3] = true;
        say(
          "Gold bell label verified",
          decision.reason === "existing"
            ? "The workshop already has this order’s label."
            : "Three moon buns, cedar paper, blue tray, one bell and the glaze from r" +
                s.file.revision +
                ".",
          true,
        );
      }
    } else
      say(
        "The label press waits",
        decision.reason === "branch"
          ? "This branch has no gold-bell request. Select the evening order."
          : decision.reason === "missing"
            ? "A summary can describe an old read. Call the file tool for a raw receipt on this branch."
            : "A kitchen edit superseded the read. Get a fresh receipt and try the same order again.",
      );
  } else if (a === "append") {
    if (!noteDraft.trim())
      say("The slip is empty", "Give the next shift one detail to keep.");
    else if (push({ act: "note", text: noteDraft.trim() })) {
      noteDraft = "";
      say(
        "Guest note clipped",
        "Its parent is the leaf you were reading. It now ends this branch.",
        true,
      );
    }
  } else if (a === "new-book" && g.floor >= 3 && g.events.length >= 230) {
    g.events = [];
    g.jarChanged = false;
    noteDraft = "";
    say(
      "A new desk is open",
      "The checked fold and Golden Bookmark are still yours.",
      true,
    );
  } else if (a === "download") {
    const s = replay(g),
      blob = new Blob([jsonl(s.entries, s.leaf)], {
        type: "application/x-ndjson",
      }),
      link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "suzuri-branch.jsonl";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    say(
      "Branch exported",
      "The last entry in the JSONL is the selected leaf. Folded-away raw ancestors are included.",
      true,
    );
  } else if (a === "next" && g.seals[g.floor]) {
    g.floor++;
    g.detail = g.floor === 2 ? "d4" : g.detail;
    draw(true);
    return;
  } else return;
  draw();
  const attr = Object.keys(d)[0];
  $("#table [data-" + attr + '="' + d[attr] + '"]')?.focus({
    preventScroll: true,
  });
  if (report)
    $("#report").scrollIntoView({ block: "nearest", behavior: "instant" });
});
let dragCard = null;
$("#station").addEventListener("dragstart", (e) => {
  const b = e.target.closest("[data-place],[data-lift]");
  dragCard = b?.dataset.place || b?.dataset.lift || null;
  if (dragCard) e.dataTransfer.setData("text/plain", dragCard);
});
$("#station").addEventListener("dragover", (e) => {
  if (dragCard && e.target.closest("#reading-rail")) e.preventDefault();
});
$("#station").addEventListener("dragend", () => {
  dragCard = null;
});
$("#station").addEventListener("drop", (e) => {
  if (!dragCard || !e.target.closest("#reading-rail")) return;
  e.preventDefault();
  const key = dragCard,
    target = e.target.closest("[data-lift]")?.dataset.lift;
  dragCard = null;
  if (target === key) return;
  const rest = g.hand.filter((k) => k !== key);
  rest.splice(target ? rest.indexOf(target) : rest.length, 0, key);
  g.hand = rest;
  report = "";
  draw();
  $('[data-lift="' + key + '"]')?.focus({ preventScroll: true });
});
$("#table").addEventListener("input", (e) => {
  if (e.target.id === "guest-note") noteDraft = e.target.value;
});
$("#table").addEventListener("change", (e) => {
  if (e.target.id === "visit") {
    g.floor = Number(e.target.value);
    report = "";
    draw(true);
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === storage) {
    g = restore();
    report = "";
    noteDraft = "";
    draw();
  }
});
draw();
