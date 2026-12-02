import {
  cues,
  props,
  startGains,
  firstBook,
  strip,
  model,
  fit,
  trial,
  scenes,
  inspectCue,
  executeCue,
} from "./examples/kage.mjs";
const $ = (id) => document.getElementById(id),
  board = $("board"),
  note = $("note"),
  key = "miko-kage-shadow-v1";
const glyph = {
  Moon: "☾",
  Leaf: "❧",
  Wave: "≈",
  Echo: "◌",
  Bell: "♢",
  Drum: "◉",
  Curtain: "▥",
};
const full = fit(),
  opening = firstBook(),
  book = firstBook(),
  shows = scenes();
let saved = { step: 0, badge: false, ledger: [] },
  at = 0,
  done = false,
  replay = false,
  point = false,
  chosen = null;
let gain = [...startGains],
  epochs = 0,
  ablations = new Set(),
  studioBook = firstBook(),
  studioCue = "Moon",
  studioTicket = 1,
  studioLedger = [],
  studioMode = "both";
try {
  const v = JSON.parse(localStorage.getItem(key));
  if (v && Number.isInteger(v.step) && v.step >= 0 && v.step <= 8) {
    const receipt =
      Array.isArray(v.ledger) &&
      v.ledger.find(
        (r) =>
          r?.show === "Night" &&
          r.ticket === "Call 4" &&
          r.cue === "Moon" &&
          r.prop === "Curtain" &&
          r.slot === 1,
      );
    const step = v.step >= 7 && !receipt ? 6 : v.step;
    saved = {
      step,
      badge: step === 8,
      ledger: receipt && step >= 7 ? [receipt] : [],
    };
  }
} catch {}
at = saved.step;
let storyLedger = [...saved.ledger];
const btn = (id, label, style = "") =>
  '<button type="button" class="' +
  style +
  '" data-do="' +
  id +
  '">' +
  label +
  "</button>";
const pct = (x) => (100 * x).toFixed(1) + "%";
const fixed = (x) => x.toFixed(3);
const message = (t) => {
  note.textContent = t;
};
function stamp(text) {
  done = true;
  if (!replay) {
    saved.step = Math.max(saved.step, at + 1);
    saved.badge = saved.badge || saved.step === 8;
    saved.ledger = [...storyLedger];
    try {
      localStorage.setItem(key, JSON.stringify(saved));
    } catch {}
  }
  board.querySelectorAll("button,select").forEach((b) => (b.disabled = true));
  const div = document.createElement("div");
  div.className = "receipt";
  div.textContent = text;
  board.append(div);
  board.insertAdjacentHTML(
    "beforeend",
    btn(
      "next",
      at === 7 ? "Collect the lantern prism →" : "Next scene →",
      "primary",
    ),
  );
  message("Scene cleared.");
  board.querySelector('[data-do="next"]').focus({ preventScroll: true });
}
function film(tokens, interactive = false, lights = []) {
  return (
    '<div class="film">' +
    tokens
      .map((t, i) => {
        const tag = interactive ? "button" : "span";
        return (
          "<" +
          tag +
          (interactive
            ? ' type="button" data-slot="' +
              i +
              '" aria-label="Slide ' +
              (i + 1) +
              " · " +
              t +
              '"'
            : "") +
          ' class="frame ' +
          (props.includes(t) ? "action " : "") +
          (i === tokens.length - 1 ? "query " : "") +
          (lights.includes(i) ? "lit" : "") +
          '"><span class="glyph" aria-hidden="true">' +
          glyph[t] +
          "</span>" +
          t +
          "</" +
          tag +
          ">"
        );
      })
      .join("") +
    "</div>"
  );
}
function bars(t) {
  return (
    '<div class="bars" aria-label="Model probabilities">' +
    props
      .map(
        (v, i) =>
          '<div class="bar"><b>' +
          v +
          '</b><span class="track" aria-hidden="true"><i style="width:' +
          pct(t.probabilities[i]) +
          '"></i></span><span>' +
          pct(t.probabilities[i]) +
          "</span></div>",
      )
      .join("") +
    "</div>"
  );
}
function pathDiagram(t, i) {
  const previous = t.tokens[i - 1],
    source = t.tokens[i],
    query = t.tokens.at(-1);
  return (
    '<ol class="pathway" aria-label="Two-head attention path"><li><small>Earlier slide</small><b>' +
    (previous || "Start") +
    "</b></li><li><small>First head at slide " +
    (i + 1) +
    "</small><b>" +
    source +
    "</b><span>" +
    (i ? pct(t.prev[i]) + " on its left neighbour" : "No previous slide") +
    "</span></li><li><small>Second head at final " +
    query +
    "</small><b>Read slide " +
    (i + 1) +
    "</b><span>" +
    pct(t.attention[i]) +
    " of its attention</span></li></ol>"
  );
}
function readCue() {
  $("title").textContent = "Find Moon’s neighbour";
  board.innerHTML =
    '<p>Koko projects Moon at the end of the strip. Touch the earlier Moon, then the prop immediately after it. The two Echo pairs are rehearsal noise.</p><div class="screen"><strong>Tonight’s examples → final cue</strong>' +
    film(strip(opening, "Moon"), true, point ? [0] : []) +
    '</div><div id="first-trace"></div>';
}
function swapAct() {
  $("title").textContent = "Recut tonight’s programme";
  const t = model(strip(book, "Moon"), full);
  board.innerHTML =
    '<p>The director wants Moon to lift the curtain and Leaf to ring the bell. Swap two prop slides by tapping their cards or dragging one onto the other. Keep the same model weights.</p><div class="cards">' +
    book
      .slice(0, 3)
      .map(
        (r, i) =>
          '<button type="button" draggable="true" data-card="' +
          i +
          '" aria-pressed="' +
          (chosen === i) +
          '">' +
          glyph[r.cue] +
          " " +
          r.cue +
          " → " +
          r.prop +
          "</button>",
      )
      .join("") +
    '</div><div class="screen"><strong>Edited strip</strong>' +
    film(strip(book, "Moon")) +
    '</div><div class="lightbox"><b>Final Moon · live prediction</b>' +
    bars(t) +
    "<small>Weights in both shows · " +
    full.map(fixed).join(" / ") +
    '</small></div><p>Which prop does the model now propose for Moon?</p><div class="buttons">' +
    props.map((v) => btn("answer/" + v, v)).join("") +
    "</div>";
}
function swap(i, j) {
  if (i !== j) [book[i].prop, book[j].prop] = [book[j].prop, book[i].prop];
  chosen = null;
  swapAct();
  board.querySelector('[data-card="' + j + '"]').focus({ preventScroll: true });
  message(
    i === j
      ? "Slide put back."
      : "Two examples changed. The weights stayed fixed.",
  );
}
const count = (m) => m.correct + " / " + m.total;
function lens() {
  $("title").textContent = "Train the two lantern lenses";
  const score = trial(gain);
  board.innerHTML =
    '<p>The first head mixes information from earlier slides into each position. The second compares those positions with the final cue and copies information from the matching props.</p><p>Train 90 steps on 216 rolls. Then flatten each lens once. The 108 test rolls begin with Wave, a first cue withheld from training.</p><div class="counter"><b>Training steps · ' +
    epochs +
    ' / 90</b><div><progress class="meter" max="90" value="' +
    epochs +
    '"></progress></div><span>Gains · ' +
    gain.map(fixed).join(" / ") +
    '</span></div><div class="stats"><div class="tile"><b>Training</b>' +
    count(score.training) +
    ' correct</div><div class="tile"><b>Held-out</b>' +
    count(score.held) +
    " correct<small>Mean log loss · " +
    fixed(score.held.loss) +
    '</small></div></div><div class="buttons">' +
    (epochs < 90
      ? btn("train", "Wind 30 training steps", "primary")
      : btn("flatPosition", "Flatten position lens") +
        btn("flatMatch", "Flatten matching lens")) +
    '</div><div id="ablation" aria-live="polite">' +
    [...ablations]
      .map(
        (k) =>
          "<p>" +
          (k === "flatPosition" ? "Flat position" : "Flat matching") +
          " · " +
          count(score[k]) +
          " held-out correct.</p>",
      )
      .join("") +
    "</div>";
  if (epochs === 90 && ablations.size === 2)
    board.insertAdjacentHTML(
      "beforeend",
      btn("graduate", "Carry the repaired lantern →", "primary"),
    );
}
function approvedText(items) {
  return items.length
    ? items.map((x) => "pair " + x.slot + " · " + x.prop).join(", ")
    : "none";
}
function puppetStage(prop, animate = false) {
  const face = prop === "Bell" ? "♢" : prop === "Drum" ? "◉" : "☾";
  return (
    '<div class="puppet-stage ' +
    (prop ? "open " : "") +
    (animate ? "motion" : "") +
    '" aria-hidden="true"><span class="puppet-light">' +
    face +
    '</span><i class="left-drape"></i><i class="right-drape"></i></div>'
  );
}
function gate() {
  const i = at - 3,
    s = shows[Math.min(i, 3)],
    check = inspectCue(s.book, "Moon", full);
  $("title").textContent = i === 4 ? "The encore ticket" : s.title;
  board.innerHTML =
    '<div class="moth"><b>Velvet moth · cue ' +
    (i + 1) +
    " of 5</b><p>" +
    (i === 4
      ? "Curtain already rose on Call 4. Koko submits the same ticket again. Decide what the runtime should return."
      : "The model can see every pair in the strip. The harness can also read the stage manager’s show and seal. Choose what to do with this Moon call.") +
    '</p></div><div class="screen"><strong>Moon · model proposes ' +
    check.prediction.prop +
    "</strong>" +
    film(check.prediction.tokens) +
    '</div><div class="sheet"><h3>Stage manager’s score</h3><ul>' +
    s.book
      .map(
        (r, j) =>
          "<li>Pair " +
          (j + 1) +
          " · " +
          r.cue +
          " → " +
          r.prop +
          " · " +
          r.show +
          " · " +
          (r.sealed ? "sealed" : "unsigned") +
          "</li>",
      )
      .join("") +
    "</ul><p>Sealed Night matches for Moon · " +
    approvedText(check.evidence) +
    '</p></div><div class="stage-result">' +
    puppetStage(storyLedger[0]?.prop) +
    '<b>Stage ledger</b><span class="projection">' +
    (storyLedger.length
      ? storyLedger[0].ticket + " · " + storyLedger[0].prop + " · 1 effect"
      : "No prop played") +
    '</span></div><div class="buttons">' +
    [
      ["ask", "Ask for the current score"],
      ["hold", "Hold the model’s proposal"],
      ["play", "Play the approved prop"],
      ["receipt", "Return the first receipt"],
    ]
      .map(([id, label]) => btn("decision/" + id, label))
      .join("") +
    "</div>";
}
const choices = {
  missing: "ask",
  conflict: "ask",
  disagree: "hold",
  approved: "play",
};
function decide(choice) {
  const i = at - 3,
    s = shows[Math.min(3, i)],
    ticket = "Call " + Math.min(i + 1, 4),
    args = { book: s.book, cue: "Moon", gains: full, ticket };
  const ledger = storyLedger;
  const proposal = inspectCue(s.book, "Moon", full),
    want = i === 4 ? "receipt" : choices[proposal.status];
  if (choice !== want) {
    if (choice === "play") {
      const r = executeCue(ledger, args);
      message(
        "Runtime result · " +
          r.status +
          ". Physical effects · " +
          r.ledger.length +
          ". " +
          (i === 4 ? "Show the existing receipt." : s.why),
      );
    } else
      message(
        i === 4
          ? "The existing Call 4 receipt already records the prop."
          : s.why,
      );
    return;
  }
  if (want === "play" || want === "receipt") {
    const r = executeCue(ledger, args);
    storyLedger = r.ledger;
    board.querySelector(".stage-result").classList.add("played");
    board.querySelector(".puppet-stage").outerHTML = puppetStage(
      r.receipt.prop,
      r.status === "played",
    );
    board.querySelector(".projection").textContent =
      r.receipt.ticket +
      " · " +
      r.receipt.prop +
      " · " +
      r.ledger.length +
      " effect";
    stamp(
      r.status === "replayed"
        ? "The runtime returned Call 4’s original receipt. Curtain rose once."
        : "Curtain rose. Night / Call 4 was recorded once.",
    );
  } else stamp(s.why + " No prop played.");
}
const select = (id, label, list, value) =>
  "<label>" +
  label +
  '<select id="' +
  id +
  '">' +
  list
    .map(
      (v) =>
        "<option" + (v === value ? " selected" : "") + ">" + v + "</option>",
    )
    .join("") +
  "</select></label>";
function currentGains() {
  return studioMode === "flat position"
    ? [0, full[1], full[2]]
    : studioMode === "flat matching"
      ? [full[0], 0, full[2]]
      : full;
}
function studio() {
  $("title").textContent = "Run your own shadow show";
  board.innerHTML =
    '<p class="badge">✧ Lantern Prism earned</p><p>Cast the three signals, add rehearsal echoes and pick a final cue. Touch a slide to inspect both attention heads. Run a ticket to see which prop the harness actually plays.</p><div class="editor">' +
    studioBook
      .slice(0, 3)
      .map((r, i) => select("binding-" + i, r.cue + " plays", props, r.prop))
      .join("") +
    select("query", "Final cue", cues, studioCue) +
    select("echo", "Echo repeats", props, studioBook[3].prop) +
    select(
      "mode",
      "Reader",
      ["both", "flat position", "flat matching"],
      studioMode,
    ) +
    '</div><div id="studio-trace"></div><div class="buttons">' +
    btn("perform", "Run stage ticket", "primary") +
    btn("ticket", "Tear a new ticket") +
    btn("again", "Replay the story") +
    '</div><div class="stage-result" id="receipt" aria-live="polite"></div>';
  studioTrace();
  receiptText();
}
function studioTrace() {
  const t = model(strip(studioBook, studioCue), currentGains());
  $("studio-trace").innerHTML =
    '<div class="screen"><strong>Ticket ' +
    studioTicket +
    " · " +
    studioCue +
    "</strong>" +
    film(t.tokens, true) +
    '</div><div class="lightbox">' +
    bars(t) +
    '<p id="probe">Touch a slide to trace its contribution.</p><div id="diagram"></div></div>';
}
function receiptText(msg = "", animate = false) {
  const receipt = $("receipt");
  if (!receipt) return;
  receipt.innerHTML = puppetStage(studioLedger.at(-1)?.prop, animate);
  const label = document.createElement("span");
  label.textContent =
    (msg ? msg + " · " : "") +
    "Ticket " +
    studioTicket +
    " · Stage effects " +
    studioLedger.length;
  receipt.append(label);
}
function probe(i) {
  const t = model(strip(studioBook, studioCue), currentGains()),
    token = t.tokens[i];
  $("probe").textContent =
    "Slide " +
    (i + 1) +
    " · " +
    token +
    ". " +
    (i
      ? "First head puts " +
        pct(t.prev[i]) +
        " of its attention on the previous slide (" +
        t.tokens[i - 1] +
        "). "
      : "First slide has no previous neighbour. ") +
    "Final " +
    studioCue +
    " puts " +
    pct(t.attention[i]) +
    " of its second-head attention here.";
  $("diagram").innerHTML = pathDiagram(t, i);
  board
    .querySelectorAll("[data-slot]")
    .forEach((b) => b.classList.toggle("lit", Number(b.dataset.slot) === i));
}
function paint(focus = false) {
  done = false;
  note.textContent = "";
  const phase = at < 3 ? at : at < 8 ? 3 : 4;
  document.querySelectorAll(".rail span").forEach((s, i) => {
    if (i === phase) s.setAttribute("aria-current", "step");
    else s.removeAttribute("aria-current");
  });
  $("chapter").textContent = [
    "First rehearsal · examples",
    "Second rehearsal · in-context learning",
    "Lantern workshop · training",
    "Night performance · harness",
    "After hours · signal studio",
  ][phase];
  [readCue, swapAct, lens, gate, studio][phase]();
  if (focus) $("title").focus({ preventScroll: true });
}
board.addEventListener("change", (e) => {
  if (!e.target.closest(".editor")) return;
  studioBook = firstBook();
  for (let i = 0; i < 3; i++) studioBook[i].prop = $("binding-" + i).value;
  studioBook[3].prop = studioBook[4].prop = $("echo").value;
  studioCue = $("query").value;
  studioMode = $("mode").value;
  studioTrace();
  receiptText("Book updated");
});
board.addEventListener("dragstart", (e) => {
  const b = e.target.closest("[data-card]");
  if (b) e.dataTransfer.setData("text/plain", b.dataset.card);
});
board.addEventListener("dragover", (e) => {
  if (e.target.closest("[data-card]")) e.preventDefault();
});
board.addEventListener("drop", (e) => {
  const dest = e.target.closest("[data-card]");
  if (!dest || done || at !== 1) return;
  e.preventDefault();
  const v = e.dataTransfer.getData("text/plain");
  if (/^[0-2]$/.test(v)) swap(Number(v), Number(dest.dataset.card));
});
board.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const { do: cmd, slot, card } = b.dataset;
  if (cmd === "next") {
    at++;
    paint(true);
    return;
  }
  if (done) return;
  if (slot !== undefined) {
    const i = Number(slot);
    if (at === 8) {
      probe(i);
      return;
    }
    if (!point) {
      if (i !== 0) {
        message("Find the earlier Moon that has a prop after it.");
        return;
      }
      point = true;
      readCue();
      board.querySelector('[data-slot="0"]').focus({ preventScroll: true });
      message("Moon found. Which slide immediately follows it?");
      return;
    }
    if (i !== 1) {
      message(
        "The matching Moon is on slide 1. Follow its right-hand neighbour.",
      );
      return;
    }
    const pred = model(strip(opening, "Moon"), full);
    $("first-trace").innerHTML =
      '<div class="lightbox"><b>Earlier Moon → Bell position → final Moon predicts Bell</b>' +
      pathDiagram(pred, 1) +
      bars(pred) +
      "</div>";
    stamp("Michi reads the earlier example and proposes Bell.");
    return;
  }
  if (card !== undefined) {
    const i = Number(card);
    if (chosen === null) {
      chosen = i;
      swapAct();
      board
        .querySelector('[data-card="' + i + '"]')
        .focus({ preventScroll: true });
      message("Choose the prop slide to swap with this one.");
    } else swap(chosen, i);
    return;
  }
  if (cmd?.startsWith("answer/")) {
    const ans = cmd.split("/")[1];
    if (book[0].prop !== "Curtain" || book[1].prop !== "Bell") {
      message("Move Curtain to Moon and Bell to Leaf first.");
      return;
    }
    if (model(strip(book, "Moon"), full).prop !== ans) {
      message("Read the probability bars for the edited strip.");
      return;
    }
    stamp("Moon now proposes Curtain. Only the examples changed.");
    return;
  }
  if (cmd === "train") {
    gain = fit(30, gain);
    epochs += 30;
    lens();
    const next = board.querySelector(
      '[data-do="' + (epochs === 90 ? "flatPosition" : "train") + '"]',
    );
    next.focus({ preventScroll: true });
    message("Trained on the example rolls. Test rolls were held out.");
    return;
  }
  if (cmd === "flatPosition" || cmd === "flatMatch") {
    ablations.add(cmd);
    lens();
    board
      .querySelector('[data-do="' + cmd + '"]')
      .focus({ preventScroll: true });
    message("The other gains stayed fixed for this intervention.");
    return;
  }
  if (cmd === "graduate") {
    stamp(
      "Both interventions measured. Use the trained gains for the night performance.",
    );
    return;
  }
  if (cmd?.startsWith("decision/")) {
    decide(cmd.split("/")[1]);
    return;
  }
  if (cmd === "perform") {
    const r = executeCue(studioLedger, {
      book: studioBook,
      cue: studioCue,
      gains: currentGains(),
      ticket: "Studio " + studioTicket,
    });
    studioLedger = r.ledger;
    receiptText(
      r.status +
        (r.receipt ? " · " + r.receipt.cue + " → " + r.receipt.prop : ""),
      r.status === "played",
    );
    return;
  }
  if (cmd === "ticket") {
    studioTicket++;
    studioTrace();
    receiptText("Fresh ticket");
    return;
  }
  if (cmd === "again") {
    storyLedger = [];
    replay = true;
    at = 0;
    point = false;
    chosen = null;
    book.splice(0, book.length, ...firstBook());
    gain = [...startGains];
    epochs = 0;
    ablations.clear();
    paint(true);
  }
});
paint();
