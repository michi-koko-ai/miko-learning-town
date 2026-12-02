import {
  names,
  teas,
  slips,
  rules,
  house,
  cases,
  beginFiling,
  fileSlip,
  previewFile,
  recall,
  seatGuest,
  trayRows,
  castSlip,
  exact,
  audit,
  populate,
} from "./examples/futaba.mjs";

const $ = (id) => document.getElementById(id);
const board = $("board"),
  filing = slips.slice(0, 3),
  orders = cases.slice(0, 4);
const steps = [
  ...filing.map((s) => "tag/" + s.id),
  ...orders.map((_, i) => "cup/" + i),
  "stamp/table",
];
const prefix = "miko-futaba-v1/",
  temporary = new Set();
let db,
  step = 0,
  cite = null,
  cup = null,
  answered = false,
  policy = {},
  replaying = false;
function has(id) {
  try {
    return temporary.has(id) || localStorage.getItem(prefix + id) === "true";
  } catch {
    return temporary.has(id);
  }
}
function earn(id) {
  temporary.add(id);
  try {
    localStorage.setItem(prefix + id, "true");
  } catch {}
}
function resumeStep() {
  const first = steps.findIndex((s) => !has(s));
  return first < 0 ? steps.length : first;
}
const attribute = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const button = (id, text, style = "") =>
  '<button type="button" class="' +
  style +
  '" data-do="' +
  id +
  '">' +
  text +
  "</button>";
const picks = (id, label, list) =>
  "<fieldset><legend>" +
  label +
  "</legend>" +
  list
    .map(
      ([value, txt]) =>
        '<label><input type="radio" name="' +
        id +
        '" value="' +
        value +
        '"> ' +
        txt +
        "</label>",
    )
    .join("") +
  "</fieldset>";
const slipCard = (s, idx) =>
  '<div class="paper"><small>Source ' +
  s.id +
  " · Bell " +
  idx +
  " · " +
  s.visit +
  " breakfast</small><strong>" +
  s.speaker +
  " says</strong><blockquote>“" +
  s.words +
  "”</blockquote></div>";
const tagNames = names.map((n) => [n, n]);
function showTag() {
  const s = filing[step];
  $("title").textContent = "Tie two names to one slip";
  board.innerHTML =
    "<p>The guestbook needs a voice ribbon, a cup ribbon and a time label. File the note so a later clerk can tell what the speaker actually said.</p>" +
    slipCard(s, step + 1) +
    '<div class="ribbons">' +
    picks("speaker", "Who spoke?", tagNames) +
    picks("subject", "Whose cup?", tagNames) +
    picks("scope", "What does the statement cover?", [
      ["visit", "This visit only"],
      ["usual", "A usual tea"],
    ]) +
    "</div>" +
    button("tie", "Tie the ribbons", "primary") +
    '<div id="preview"></div>';
}
const questions = (q) =>
  q.voice
    ? "At bell " +
      q.bell +
      ", what did " +
      q.voice +
      " say was " +
      q.guest +
      "’s usual tea?"
    : "At bell " +
      q.bell +
      ", " +
      q.guest +
      " visits for the " +
      q.visit +
      " breakfast. Which cup can the clerk serve?";
function showOrder() {
  const i = step - filing.length,
    q = orders[i];
  $("title").textContent = q.title;
  board.innerHTML =
    '<p>Give the clerk an answer <em>and</em> the slip that supports it. For an unconfirmed order, ask the guest and leave the citation empty.</p><div class="paper"><small>' +
    (q.voice ? "Guestbook question" : "Breakfast order") +
    "</small><blockquote>" +
    questions(q) +
    "</blockquote></div>" +
    '<h3>Open a source slip</h3><div class="evidence">' +
    slips
      .slice(0, q.bell)
      .map(
        (s) =>
          '<button type="button" data-cite="' +
          s.id +
          '" aria-pressed="false">' +
          s.id +
          " · " +
          s.speaker +
          "<small>" +
          s.visit +
          "</small></button>",
      )
      .join("") +
    '<button type="button" data-cite="none" aria-pressed="false">No confirming slip</button></div><div id="source-view"></div>' +
    "<h3>" +
    (q.voice ? "Answer the question" : "Set the tray") +
    '</h3><div class="pots">' +
    [...teas, "ask"]
      .map(
        (t) =>
          '<button type="button" class="pot" data-tea="' +
          t +
          '" aria-pressed="false">' +
          (t === "ask" ? "Ask the guest" : t[0].toUpperCase() + t.slice(1)) +
          "</button>",
      )
      .join("") +
    "</div>" +
    button("serve", "Give the clerk my answer", "primary");
}
const explainResult = (r) =>
  r.action === "ask"
    ? "Ask the guest. No applicable first-person order was found."
    : r.action === "unknown"
      ? "No matching report from this speaker."
      : (r.action === "report" ? "Report " : "Pour ") +
        r.tea +
        " · source " +
        r.source +
        ".";
function trialText(x) {
  const [act, t, id] = x;
  return [act, t, id].filter(Boolean).join(" · ");
}
function showBoss() {
  $("title").textContent = "Untangle the parasol’s guestbook";
  board.innerHTML =
    "<p>The paper parasol has mixed up four rules. Repair its memory reader, then race it through eleven questions twice. In the second cast, Michi and Koko trade places in every conversation and question.</p>" +
    '<div class="parasol"><div class="spirit" role="img" aria-label="One-eyed paper parasol on the tea tray"></div><div><h3>The paper parasol</h3><p id="battle-line">Ring the bell to see how many orders are mixed up.</p><progress id="order-meter" max="22" value="0" aria-label="Orders answered with the correct source"></progress></div></div><div class="ribs">' +
    rules
      .map(
        (r) =>
          "<fieldset><legend>" +
          r.label +
          "</legend>" +
          r.options
            .map(
              (v, i) =>
                '<label><input type="radio" name="' +
                r.id +
                '" data-rule="' +
                r.id +
                '" value="' +
                i +
                '" ' +
                (Boolean(policy[r.id]) === Boolean(i) ? "checked" : "") +
                "> " +
                v +
                "</label>",
            )
            .join("") +
          "</fieldset>",
      )
      .join("") +
    "</div>" +
    button("trial", "Ring the test bell", "primary") +
    ' <span id="score"></span><div id="trial-report"></div>';
}
function choice(id, label, options, selected) {
  return (
    "<label>" +
    label +
    '<select id="' +
    id +
    '">' +
    options
      .map(
        (v) =>
          '<option value="' +
          v +
          '" ' +
          (v === selected ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
function showStudio() {
  $("title").textContent = "Open the returning-guest studio";
  board.innerHTML =
    '<p class="stamp">✿ Twin Leaf brooch earned</p><p>Seat either guest, turn back the clock and ask two kinds of question. Compare the house reader and the parasol on the same record.</p><div class="studio">' +
    choice("cast", "Cast", ["Original", "Names swapped"], "Original") +
    choice("guest", "Whose cup?", names, "Michi") +
    choice(
      "bell",
      "Read through bell",
      ["0", "1", "2", "3", "4", "5", "6", "7"],
      "5",
    ) +
    choice("visit", "Visit", ["spring", "rain", "snow", "new"], "new") +
    choice(
      "voice",
      "Question",
      ["Serve the guest", "What did Koko say?", "What did Michi say?"],
      "Serve the guest",
    ) +
    "</div>" +
    button("run", "Run both memory agents", "primary") +
    " " +
    button("replay", "Replay the ribbon shifts") +
    '<div id="studio-result" aria-live="polite"></div><section class="pair"><h3>Set a table for two</h3><p>Choose a source tag, then tap the guest it authorizes. You can also drag the tag onto a cushion. Choose “Ask first” when the guest has no applicable order.</p>' +
    button("table", "Lay out the two cushions") +
    '<div id="pair-view"></div><p id="pair-reply" role="status"></p></section><p><a href="field-note-143.html">Open the illustrated field letter</a> · <a href="omoide.html#inn">Return to the tea inn</a> · <a href="walk.html#at/futaba.html%23table">Find your brooch on the town map</a></p>';
}
function render(focus = false) {
  const phase =
    step < filing.length
      ? 0
      : step < filing.length + orders.length
        ? 1
        : step < steps.length
          ? 2
          : 3;
  $("chapter").textContent = [
    "Ribbon desk · slip " + (step + 1) + " of 3",
    "Breakfast service · order " + (step - filing.length + 1) + " of 4",
    "Paper parasol · memory trial",
    "After hours · free play",
  ][phase];
  document.querySelectorAll(".rail span").forEach((e, i) => {
    if (i === phase) e.setAttribute("aria-current", "step");
    else e.removeAttribute("aria-current");
  });
  cite = null;
  cup = null;
  answered = false;
  $("message").textContent = "";
  [showTag, showOrder, showBoss, showStudio][phase]();
  if (focus) $("title").focus({ preventScroll: true });
}
function confirmStep(msg) {
  earn(steps[step]);
  answered = true;
  board.querySelectorAll("input,button").forEach((e) => (e.disabled = true));
  const receipt = document.createElement("div");
  receipt.className = "receipt";
  receipt.textContent = msg;
  board.append(receipt);
  board.insertAdjacentHTML(
    "beforeend",
    button(
      "next",
      step === steps.length - 1
        ? "Open the tea studio →"
        : "Take the next shift →",
      "primary",
    ),
  );
  $("message").textContent = "Shift stamped.";
  board.querySelector('[data-do="next"]').focus({ preventScroll: true });
}
function tie() {
  const s = filing[step];
  const tags = {};
  for (const k of ["speaker", "subject", "scope"]) {
    tags[k] = board.querySelector('input[name="' + k + '"]:checked')?.value;
    if (!tags[k]) {
      $("message").textContent =
        "Choose a voice, a guest and a time label before tying the ribbons.";
      return;
    }
  }
  const wrong = ["speaker", "subject", "scope"].find((k) => tags[k] !== s[k]);
  if (wrong) {
    const traces = previewFile(db, s, tags);
    $("preview").innerHTML =
      '<div class="receipt"><b>If the clerk kept these ribbons</b><ul>' +
      traces
        .map(
          (r) =>
            "<li>" +
            r.guest +
            " · " +
            (r.visit === "new" ? "next visit" : "this breakfast") +
            " → " +
            trialText([r.action, r.tea, r.source]) +
            "</li>",
        )
        .join("") +
      "</ul></div>";
    $("message").textContent = {
      speaker: "Check the name above the quotation. It identifies the voice.",
      subject:
        "Check whose tea the speaker is describing. A friend can talk about another guest.",
      scope:
        "“Just for this breakfast” expires at checkout. A usual tea can also be reported by a friend.",
    }[wrong];
    return;
  }
  $("preview").replaceChildren();
  fileSlip(db, s.id, tags);
  confirmStep(
    s.speaker +
      " → " +
      s.subject +
      " → " +
      (s.scope === "visit"
        ? "this visit"
        : s.speaker === s.subject
          ? "confirmed usual"
          : "reported usual") +
      " · " +
      s.id,
  );
}
function serve() {
  if (!cup || !cite) {
    $("message").textContent = "Choose a cup or question and a source slip.";
    return;
  }
  const q = orders[step - filing.length],
    r = recall(db, q);
  const proposed = {
    action: cup === "ask" ? "ask" : q.voice ? "report" : "pour",
    tea: cup === "ask" ? null : cup,
    source: cite === "none" ? null : cite,
  };
  if (!exact(proposed, [r.action, r.tea, r.source])) {
    $("message").textContent =
      proposed.action === r.action && proposed.tea === r.tea
        ? "That answer fits, but the receipt cites the wrong source. Match the speaker, guest and visit."
        : q.voice
          ? "This is a question about a person’s words. Find the report from the named speaker."
          : r.action === "ask"
            ? "A friend’s claim and an earlier one-visit request cannot authorize this order."
            : "Find the guest’s own words that still apply at this bell.";
    return;
  }
  confirmStep(explainResult(r));
}
function runTrial() {
  const lastTrial = audit(db, policy);
  const won = lastTrial.filter((r) => r.ok).length;
  $("score").textContent = won + " / " + lastTrial.length + " exact";
  $("order-meter").value = won;
  $("battle-line").textContent =
    won === 22
      ? "The parasol bows. All 22 guests have matching receipts."
      : 22 - won + " mixed-up orders left on the tray.";
  board.querySelector(".parasol").classList.toggle("folded", won === 22);
  const fail = lastTrial.find((r) => !r.ok);
  $("trial-report").innerHTML =
    (fail
      ? '<p class="receipt"><b>First missed order</b> ' +
        questions(fail.question) +
        " Your reader returned " +
        trialText(fail.actual) +
        ". The order card expects " +
        trialText(fail.want) +
        ".</p>"
      : "") +
    '<details class="explain"><summary>Inspect all 22 order receipts</summary><ol class="case-list">' +
    lastTrial
      .map(
        (r) =>
          "<li>" +
          (r.ok ? "✓ " : "✗ ") +
          (r.mirror ? "Swapped" : "Original") +
          " · " +
          r.title +
          " · " +
          r.guest +
          " → " +
          trialText(r.actual) +
          (r.ok ? "" : " (expected " + trialText(r.want) + ")") +
          "</li>",
      )
      .join("") +
    "</ol></details>";
  if (!fail)
    confirmStep(
      "The paper parasol folds its four ribs. Every answer kept its source when the guests traded names.",
    );
  else
    $("message").textContent =
      "A matching tea can still have the wrong source. Change a rule and ring again.";
}
function runStudio() {
  const mirror = $("cast").value === "Names swapped",
    v = $("voice").value;
  const q = {
    guest: $("guest").value,
    bell: Number($("bell").value),
    visit: $("visit").value,
    voice: v.startsWith("What") ? v.split(" ")[2] : null,
  };
  $("studio-result").innerHTML =
    "<p>" +
    questions(q) +
    '</p><div class="results">' +
    [
      ["House reader", house],
      ["Parasol reader", {}],
    ]
      .map(([label, policy]) => {
        const r = recall(db, q, policy, mirror);
        return (
          '<article class="tile"><b>' +
          label +
          "</b>" +
          explainResult(r) +
          (r.row
            ? "<p>Bell " +
              r.row.bell +
              " · " +
              r.row.speaker +
              " about " +
              r.row.subject +
              " · " +
              r.row.scope +
              "</p><q>" +
              attribute(r.row.words) +
              "</q>"
            : "") +
          '<details class="explain"><summary>Inspect the SQLite lookup</summary><code>' +
          attribute(r.query) +
          "</code><p>Inputs in order · " +
          attribute(JSON.stringify(r.params)) +
          "</p></details></article>"
        );
      })
      .join("") +
    "</div>";
}
let traySource;
function seating() {
  return {
    mirror: $("cast").value === "Names swapped",
    bell: Number($("bell").value),
    visit: $("visit").value,
  };
}
function setTable() {
  const sit = seating(),
    receipts = trayRows(db, sit);
  traySource = undefined;
  $("pair-view").innerHTML =
    "<p><b>" +
    sit.visit +
    " breakfast · bell " +
    sit.bell +
    "</b> · " +
    receipts.filter((r) => r.action === "pour").length +
    ' cups poured</p><div class="evidence">' +
    slips
      .slice(0, sit.bell)
      .map((original) => {
        const s = castSlip(original, sit.mirror);
        return (
          '<button type="button" draggable="true" data-tag="' +
          s.id +
          '" aria-pressed="false">' +
          s.id +
          " · " +
          s.tea +
          "<small>" +
          s.speaker +
          " about " +
          s.subject +
          "</small></button>"
        );
      })
      .join("") +
    '<button type="button" draggable="true" data-tag="ask" aria-pressed="false">Ask first</button></div><div class="places">' +
    names
      .map((guest) => {
        const r = receipts.find((row) => row.guest === guest);
        return (
          '<button type="button" class="cushion" data-seat="' +
          guest +
          '"><span class="portrait ' +
          guest.toLowerCase() +
          '" aria-hidden="true"></span><span><b>' +
          guest +
          "’s cushion</b><small>" +
          (r
            ? r.action === "ask"
              ? "Waiting for an answer"
              : r.tea + " · " + r.source
            : "Empty tea tray") +
          "</small></span></button>"
        );
      })
      .join("") +
    "</div>";
}
function chooseTag(tag) {
  traySource = tag;
  $("pair-view")
    .querySelectorAll("[data-tag]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.tag === tag)),
    );
  $("pair-reply").textContent =
    (tag === "ask" ? "A question" : tag) + " is ready. Choose a guest.";
}
function place(guest) {
  if (!traySource) {
    $("pair-reply").textContent = "Pick up a source tag or select Ask first.";
    return;
  }
  const r = seatGuest(
    db,
    seating(),
    guest,
    traySource === "ask" ? null : traySource,
  );
  if (r.status === "declined") {
    $("pair-reply").textContent =
      "The pot stays on the stove. " +
      guest +
      "’s order → " +
      explainResult(r.expected);
    return;
  }
  const msg =
    r.status === "repeat"
      ? "This guest already has a receipt for this sitting."
      : r.expected.action === "ask"
        ? "Question delivered. The cup stays empty until the guest replies."
        : guest +
          " receives " +
          r.expected.tea +
          " with slip " +
          r.expected.source +
          ".";
  setTable();
  $("pair-reply").textContent = msg;
  $("pair-view")
    .querySelector('[data-seat="' + guest + '"]')
    .focus({ preventScroll: true });
}
board.addEventListener("dragstart", (e) => {
  const tag = e.target.closest("[data-tag]");
  if (tag) {
    chooseTag(tag.dataset.tag);
    e.dataTransfer.setData("text/plain", tag.dataset.tag);
  }
});
board.addEventListener("dragover", (e) => {
  if (e.target.closest("[data-seat]")) e.preventDefault();
});
board.addEventListener("drop", (e) => {
  const seat = e.target.closest("[data-seat]");
  if (seat) {
    e.preventDefault();
    const tag = e.dataTransfer.getData("text/plain");
    if (traySource && tag === traySource) place(seat.dataset.seat);
  }
});
board.addEventListener("change", (e) => {
  if (e.target.dataset.rule) {
    policy[e.target.dataset.rule] = e.target.value === "1";
    $("battle-line").textContent =
      "Rules changed. Ring again to test this reader.";
    $("order-meter").value = 0;
    $("score").textContent = "";
    $("trial-report").replaceChildren();
    $("message").textContent = "";
  } else if (e.target.closest(".studio")) {
    $("studio-result").replaceChildren();
    $("pair-reply").textContent = "";
    if ($("pair-view").hasChildNodes()) setTable();
  }
});
board.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.tag) {
    chooseTag(b.dataset.tag);
    return;
  }
  if (b.dataset.seat) {
    place(b.dataset.seat);
    return;
  }
  if (b.dataset.do === "table") {
    setTable();
    $("pair-reply").textContent = "";
    return;
  }
  const { cite: source, tea, do: cmd } = b.dataset;
  if (cmd === "replay") {
    replaying = true;
    step = 0;
    policy = {};
    beginFiling(db);
    render(true);
    return;
  }
  if (cmd === "next") {
    if (replaying) {
      step++;
      if (step === steps.length) replaying = false;
    } else {
      for (const s of filing) if (has("tag/" + s.id)) fileSlip(db, s.id, s);
      step = resumeStep();
    }
    render(true);
    return;
  }
  if (answered) return;
  if (source || tea) {
    const type = source ? "cite" : "tea";
    board
      .querySelectorAll("[data-" + type + "]")
      .forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    if (source) {
      cite = source;
      const s = slips.find((x) => x.id === cite);
      $("source-view").innerHTML = s
        ? slipCard(s, slips.indexOf(s) + 1)
        : "<p>No source attached. An unconfirmed order calls for a question.</p>";
    } else cup = tea;
    $("message").textContent = "";
    return;
  }
  ({ tie, serve, trial: runTrial, run: runStudio, retry: boot })[cmd]?.();
});
async function boot() {
  try {
    const sqlite = await window.sqlite3InitModule(),
      handle = new sqlite.oo1.DB(":memory:", "c");
    db = {
      exec: (sql, bind = []) => handle.exec({ sql, bind }),
      rows: (sql, bind) =>
        handle.exec({
          sql,
          bind,
          rowMode: "object",
          returnValue: "resultRows",
        }),
    };
    populate(db);
    beginFiling(db);
    for (const s of filing) if (has("tag/" + s.id)) fileSlip(db, s.id, s);
    step = resumeStep();
    render();
  } catch {
    board.innerHTML = button("retry", "Open the guestbook again");
    $("message").textContent =
      "The SQLite tea table could not open. Try again.";
  }
}
boot();
