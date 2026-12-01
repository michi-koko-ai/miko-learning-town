import {
  trays,
  fork,
  drop,
  rack,
  press,
  odds,
  labelShares,
  printLabel,
  claimTags,
  lookUp,
  verifyLabel,
  rejectionTray,
} from "./cascade-engine.mjs";
import { paintBoard, stopBoard } from "./cascade-board.mjs";
const key = "miko-konpeito-cascade-v1";
const fresh = () => ({
  stage: 0,
  n: 0,
  bins: [],
  day: 0,
  notch: 12,
  last: null,
  localSeen: false,
  prompt: "counter",
  attempts: 0,
  mark: 50,
  step: 0,
  caseNo: 0,
  read: false,
  bound: false,
  label: null,
  receipts: [],
  ended: false,
  earned: false,
});
const int = (n, min, max, otherwise) =>
  Number.isInteger(n) && n >= min && n <= max ? n : otherwise;
function restore() {
  const out = fresh();
  try {
    const old = JSON.parse(localStorage.getItem(key));
    if (!old) return out;
    for (const [k, max] of Object.entries({
      stage: 3,
      n: 20,
      day: 1,
      notch: 20,
      mark: 99,
      step: 5,
      caseNo: 2,
    }))
      out[k] = int(old[k], 0, max, out[k]);
    out.last = int(old.last, 0, 20, null);
    out.attempts = [1000, 10000].includes(old.attempts) ? old.attempts : 0;
    for (const k of ["localSeen", "read", "bound", "ended", "earned"])
      out[k] = old[k] === true;
    out.prompt = old.prompt === "blue" ? "blue" : "counter";
    out.bins = ["red", "blue", "spill"].filter((b) => old.bins?.includes(b));
    out.label = ["Red Panda", "Red Fox", "Blue Jay"].includes(old.label)
      ? old.label
      : null;
    out.receipts = Array.isArray(old.receipts)
      ? old.receipts
          .filter((r, i) => r === ["Blue Jay", "Red Fox", "Hold"][i])
          .slice(0, 3)
      : [];
    return out;
  } catch {
    return out;
  }
}
const s = restore(),
  game = document.querySelector("#game");
let archive = null,
  loading = false,
  loadError = false,
  message = "";
const pct = (v) => (100 * v).toFixed(1) + "%";
const abs = (v) => (v > 0 && v < 0.001 ? v.toExponential(3) : v.toFixed(5));
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const btn = (id, label, primary = false) =>
  '<button data-a="' +
  id +
  '" type="button"' +
  (primary ? ' class="primary"' : "") +
  ">" +
  label +
  "</button>";
const flow = (labels) =>
  '<ol class="flow">' +
  labels.map((l) => "<li>" + l + "</li>").join("") +
  "</ol>";
const names = ["Catch", "Tune", "Decode", "Deliver"];
function keep() {
  try {
    if (JSON.parse(localStorage.getItem(key))?.earned === true) s.earned = true;
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    document.querySelector("#save-note").textContent =
      "This game can continue in this tab. The browser could not save progress.";
  }
}
function head(title, problem) {
  return (
    '<p class="eyebrow">Station ' +
    (s.stage + 1) +
    " of 4 · " +
    names[s.stage] +
    '</p><h2 id="station" tabindex="-1">' +
    title +
    "</h2><p>" +
    problem +
    "</p>"
  );
}
function board(tally, caption) {
  return (
    '<figure class="board"><button type="button" class="crank" data-crank="' +
    (s.stage ? "run-fork" : "one") +
    '" aria-label="' +
    (s.stage
      ? "Turn the brass crank for twenty stars"
      : "Turn the brass crank for one star") +
    '" ' +
    (!s.stage && s.n === 20 ? "disabled" : "") +
    '><i aria-hidden="true"></i></button><canvas width="640" height="222" role="img" aria-label="' +
    caption +
    '"></canvas><figcaption>' +
    caption +
    " · Red " +
    tally.red +
    " · Blue " +
    tally.blue +
    " · Spill " +
    tally.spill +
    "</figcaption></figure>"
  );
}
function first() {
  const tally = rack(trays[0], s.n, "raw");
  return (
    head(
      "Catch the finished stars",
      "A token is one piece of a model’s output. In this tiny model, one move picks Red or Blue. The next can seal the label or spoil it. Find the color mix among the finished labels.",
    ) +
    '<div class="bench"><div>' +
    board(tally, s.n + " of 20 stars dropped") +
    '<div class="buttons">' +
    (s.n < 20
      ? btn("one", "Crank one star", true) + btn("tray", "Release the rest")
      : btn("rewind", "Replay this tray")) +
    "</div></div>" +
    '<div class="panel"><h3>Koko’s packing box</h3><p>Which baskets contain finished labels? Select every basket you would pack, then seal the box.</p><div class="buttons">' +
    ["red", "blue", "spill"]
      .map(
        (b, i) =>
          '<button data-a="bin-' +
          b +
          '" aria-pressed="' +
          s.bins.includes(b) +
          '">' +
          ["Red basket", "Blue basket", "Spill tray"][i] +
          "</button>",
      )
      .join("") +
    '</div><div class="buttons">' +
    btn("pack", "Seal the box →", true) +
    "</div></div></div>" +
    flow(["Pick a color", "Seal or spoil", "Keep finished labels"]) +
    '<p class="cardline">Turn the brass crank to drop one star. Each star stands for one equally likely ticket. The tray covers the model’s twenty possibilities exactly. You can take your time at the crank.</p>'
  );
}
function tune() {
  const t = trays[s.day],
    base = rack(t, 20, "raw"),
    tally = rack(t, s.last === null ? 0 : 20, s.last ?? t.red);
  const target = 20 * fork(t).aligned;
  return (
    head(
      "Balance the two chutes",
      "A token mask blocks moves that would break the label. Close both spill chutes and compare the color mix. Can you keep every star and match the original mix of finished labels?",
    ) +
    '<div class="bench"><div>' +
    board(
      tally,
      t.name +
        (s.last === null
          ? " · waiting for the crank"
          : " · " + s.last + " red notches used"),
    ) +
    '<label class="dial">First fork · <output id="notches">' +
    s.notch +
    ' of 20 to Red</output><input id="notch" type="range" min="0" max="20" value="' +
    s.notch +
    '"></label><div class="buttons">' +
    btn("run-fork", "Crank 20 stars", true) +
    "</div></div>" +
    '<div class="panel"><h3>' +
    t.name +
    " recipe</h3><p>The original fork sent <b>" +
    t.red +
    " red</b> and <b>" +
    (20 - t.red) +
    " blue</b>. Only <b>" +
    base.red +
    " red</b> and <b>" +
    base.blue +
    " blue</b> came out sealed.</p>" +
    (!s.localSeen
      ? "<p>First run the original fork at " +
        t.red +
        " red notches. See what changes when each later move has to fit.</p>"
      : "<p>Of " +
        (base.red + base.blue) +
        " finished labels, " +
        base.red +
        " were red. Scale that fraction up to a twenty-star tray.</p>") +
    (s.localSeen && s.last === target
      ? '<div class="prize"><strong>✦ ' +
        t.name +
        " sugar seal</strong><p>Your fork now weights each color by its chance of finishing. " +
        base.red +
        " ÷ " +
        (base.red + base.blue) +
        " × 20 = " +
        target +
        " red stars.</p>" +
        btn(
          "next-recipe",
          s.day ? "Open the model press →" : "Try the moon festival recipe →",
          true,
        ) +
        "</div>"
      : "") +
    "</div></div>" +
    flow([
      "First-move chance",
      "Multiply by chance of finishing",
      "Divide by all finished mass",
    ])
  );
}
const measured = () => press(archive, s.prompt);
function compareRuns() {
  const tree = measured();
  return ["local", "aligned"].map((mode) => ({
    mode,
    root: odds(tree, mode),
    run: printLabel(tree, mode, s.mark / 100),
  }));
}
function decoder() {
  const runs = compareRuns(),
    limit = Math.max(...runs.map((r) => r.run.steps.length));
  const complete = s.step >= limit;
  const difference = runs[0].run.steps[0].id !== runs[1].run.steps[0].id;
  const view = (r) => {
    const es = r.run.steps.slice(0, s.step),
      red = r.root.find((e) => e.piece === "Red");
    return (
      '<section class="lane"><strong>' +
      {
        local: "Michi · Mask this move",
        aligned: "Koko · Weight the finishes",
      }[r.mode] +
      "</strong><small>First-wheel share for Red · " +
      pct(red.share) +
      '</small><div class="bar"><i style="width:' +
      100 * red.share +
      '%"></i></div><code>' +
      esc(archive.opening + es.map((e) => e.piece).join("")) +
      '</code><div class="chips">' +
      es.map((e) => "<span>" + esc(e.piece) + "</span>").join("") +
      "</div>" +
      (complete ? "<b>Sealed for " + r.run.guest + "</b>" : "") +
      "</section>"
    );
  };
  const tree = measured();
  const raw = s.attempts ? rejectionTray(tree, s.attempts) : null;
  const lab =
    '<div class="well"><h3>Try Koko’s rejection sampler</h3><p>Draw from the model’s original probabilities. Toss an attempt as soon as it leaves the three permitted token paths. Every accepted label keeps its original relative likelihood. Here only about one attempt in ' +
    Math.round(1 / tree.future) +
    ' finishes.</p><div class="buttons">' +
    btn("sample-small", "Drop 1,000 tickets") +
    btn("sample-large", "Drop 10,000 tickets") +
    "</div>" +
    (raw
      ? '<div id="raw-report"><b>' +
        raw.accepted +
        " sealed / " +
        raw.count +
        " attempts</b><p>" +
        Object.keys(archive.labels)
          .map((g) => g + " " + (raw.histogram[g] || 0))
          .join(" · ") +
        "</p><p>" +
        raw.rejects +
        " spilled after " +
        raw.draws +
        " total token draws across all attempts. Fixed seed 41. Small samples fluctuate.</p></div>"
      : "") +
    "</div>";
  return (
    head(
      "Follow a real model’s next token",
      "SmolLM2 scored three possible guest labels. Use the same wheel mark on both presses. Find a mark where the first token changes when you include the chance of finishing.",
    ) +
    '<div class="panel"><label>Model prompt <select id="prompt"><option value="counter"' +
    (s.prompt === "counter" ? " selected" : "") +
    '>Bakery counter</option><option value="blue"' +
    (s.prompt === "blue" ? " selected" : "") +
    '>Blue bird at the counter</option></select></label><label class="dial">First-wheel mark · <output id="mark-value">' +
    s.mark +
    '%</output><input type="range" id="mark" min="0" max="99" value="' +
    s.mark +
    '"></label><p class="cardline">A mark below the red share goes left. Later wheels stay at 50% so you can compare one change.</p><div class="comparison">' +
    runs.map(view).join("") +
    '</div><div class="buttons">' +
    (complete
      ? btn("wind-model", "Rewind the press")
      : btn("token", "Stamp one more token", true)) +
    (complete && difference
      ? btn("to-counter", "Take the labels to the tanuki →", true)
      : "") +
    "</div></div>" +
    '<details class="well"><summary>Inspect the measured probabilities and the calculation</summary><p>' +
    esc(archive.rows[s.prompt].prompt) +
    "</p><p>The model assigned " +
    pct(tree.future) +
    ' total probability to these three exact token paths. The harness supplied the opener and stops at the closing brace. All three paths and their token IDs are in the download.</p><div class="comparison">' +
    runs
      .map(
        (r) =>
          '<div class="lane"><b>' +
          (r.mode === "local"
            ? "Mask each next move"
            : "Condition on an allowed finish") +
          "</b>" +
          Object.entries(labelShares(tree, r.mode))
            .map(([g, v]) => "<p>" + g + " · " + pct(v) + "</p>")
            .join("") +
          "</div>",
      )
      .join("") +
    "</div><p>For each first piece, multiply its full-vocabulary probability by its valid continuation probability, then divide by their sum.</p>" +
    tree.edges
      .map(
        (e) =>
          "<p><code>" +
          esc(e.piece) +
          "</code> · " +
          abs(e.p) +
          " × " +
          abs(e.node.future) +
          " = " +
          abs(e.p * e.node.future) +
          "</p>",
      )
      .join("") +
    "</details>" +
    lab
  );
}
const id = () => claimTags[s.caseNo];
function counter() {
  const tag = id(),
    slip = s.read ? lookUp(tag) : null;
  if (s.ended)
    return (
      head(
        "The sugar-star pin",
        "Koko pins a konpeito star to your apron. You tuned two candy machines, read the same model under two decoding rules, and served a three-guest shift.",
      ) +
      '<div class="bench"><img class="lab-photo" src="assets/konpeito-cascade.webp" alt="Michi and Koko at their candy counter"><div class="prize"><h3>✦ Keeper of the candy crank</h3>' +
      flow(s.receipts.map((g, i) => claimTags[i] + " · " + g)) +
      '<p>The decoder produced a well-formed name. The register established whose pastry it was. The cancelled tag produced zero parcels.</p><a href="field-note-85.html">Read the field letter</a> · <a href="walk.html#at/cascade.html%23shop">Return to town</a><div class="buttons">' +
      btn("replay", "Play again") +
      "</div></div></div>"
    );
  return (
    head(
      "Serve the sugar tanuki",
      "The sugar tanuki has swapped the display cards. A valid name can still be the wrong recipient. Read each claim, set the press, then hand off a pastry or hold a cancelled order.",
    ) +
    '<div class="bench"><div class="panel"><div class="book-figure"><img src="assets/foe-tanuki.webp" alt="The sugar tanuki"><div><p class="eyebrow">Claim ' +
    (s.caseNo + 1) +
    " of 3</p><h3>" +
    tag +
    ' · Pickup counter</h3></div></div><div class="slip"><b>Register slip</b><code>' +
    (!slip
      ? "Still folded"
      : slip.status === "ready"
        ? tag + " · ready · " + slip.guest
        : tag + " · cancelled · no recipient") +
    "</code><b>Stamped label</b><code>" +
    esc(s.label ? JSON.stringify({ guest: s.label }) : "No label") +
    "</code></div></div>" +
    '<div class="well"><h3>Run the delivery agent</h3><p>Open mold accepts any of the three names. A mold tied to the register accepts only the current recipient. A cancelled claim gives it no valid name.</p><div class="buttons">' +
    btn("lookup", "Read the register") +
    btn("bind", s.bound ? "Use open mold" : "Tie mold to slip") +
    btn("stamp", "Print a label", true) +
    btn("handoff", "Deliver this pastry") +
    btn("hold", "Hold this claim") +
    '</div><p class="cardline">Mold · <b>' +
    (s.bound ? "Tied to the slip" : "Open to three guests") +
    "</b></p></div></div>" +
    flow([
      "Read authoritative claim",
      "Constrain names",
      "Print and check",
      "Deliver or hold",
    ]) +
    (s.receipts.length
      ? "<p>Register receipts · " +
        s.receipts.map((v, i) => claimTags[i] + " " + v).join(" · ") +
        "</p>"
      : "")
  );
}
async function loadArchive() {
  if (loading) return;
  loading = true;
  loadError = false;
  try {
    const res = await fetch("examples/cascade.json");
    if (!res.ok) throw Error(res.status);
    const data = await res.json();
    press(data, "counter");
    press(data, "blue");
    archive = data;
  } catch {
    loadError = true;
  } finally {
    loading = false;
    if (s.stage >= 2) render();
  }
}
function render({ focus = "", stars = [] } = {}) {
  stopBoard();
  document.querySelector("#stops").innerHTML = names
    .map(
      (v, i) =>
        "<li" +
        (s.stage === i ? ' aria-current="step"' : "") +
        ">" +
        v +
        "</li>",
    )
    .join("");
  const waiting = s.stage >= 2 && !archive;
  game.innerHTML =
    (waiting
      ? '<div class="panel"><h2 id="station" tabindex="-1">Model press</h2><p>' +
        (loadError
          ? "The measured token file could not be opened. Your sugar seals are saved."
          : "Fetching the measured token probabilities…") +
        "</p>" +
        (loadError ? btn("retry", "Open the model file again", true) : "") +
        "</div>"
      : [first, tune, decoder, counter][s.stage]()) +
    '<p role="status" id="feedback" tabindex="-1">' +
    esc(message) +
    "</p>";
  if (s.stage <= 1) {
    const t = trays[s.stage ? s.day : 0],
      setting = s.stage ? (s.last ?? t.red) : "raw",
      count = s.stage ? (s.last === null ? 0 : 20) : s.n;
    paintBoard(
      game.querySelector("canvas"),
      stars,
      rack(t, count, setting),
      s.stage === 0,
      (s.stage ? setting : t.red) / 20,
    );
  }
  if (focus) game.querySelector(focus)?.focus();
  if (waiting && !loading && !loadError) loadArchive();
}
function go(stage) {
  s.stage = stage;
  message = "";
  keep();
  render({ focus: "#station" });
}
function award(value) {
  s.receipts[s.caseNo] = value;
  s.read = false;
  s.bound = false;
  s.label = null;
  if (s.caseNo === 2) {
    s.ended = true;
    s.earned = true;
  } else s.caseNo++;
  message = s.ended
    ? "Three claims resolved. The star pin is yours."
    : "Receipt saved. A new tanuki claim is at the counter.";
}
game.addEventListener("input", (e) => {
  const v = Number(e.target.value);
  if (e.target.id === "notch") {
    s.notch = v;
    document.querySelector("#notches").textContent = v + " of 20 to Red";
    keep();
  }
  if (e.target.id === "mark") {
    s.mark = v;
    s.step = 0;
    document.querySelector("#mark-value").textContent = v + "%";
    keep();
  }
});
game.addEventListener("change", (e) => {
  if (e.target.id === "mark") {
    message = "Both presses are rewound to the opener.";
    render({ focus: "#mark" });
  }
  if (e.target.id === "prompt") {
    s.prompt = e.target.value;
    s.step = 0;
    message = "Same three valid names, new model scores.";
    keep();
    render({ focus: "#prompt" });
  }
});
game.addEventListener("click", (e) => {
  const control = e.target.closest("button");
  const a = control?.dataset.a || control?.dataset.crank;
  if (!a) return;
  let focus = "#feedback",
    stars = [];
  message = "";
  if (a === "retry") {
    loadError = false;
    render();
    return;
  }
  if (s.stage === 0) {
    if (a === "one" || a === "tray") {
      const old = s.n;
      s.n = a === "one" ? Math.min(20, s.n + 1) : 20;
      for (let i = old; i < s.n; i++) stars.push(drop(trays[0], i, "raw"));
      message =
        s.n === 20
          ? "The tray is empty. Choose the finished baskets for Koko’s box."
          : stars[0].lane + " lane → " + stars[0].bin + ".";
      focus = s.n < 20 ? '[data-a="one"]' : '[data-a="bin-red"]';
    } else if (a.startsWith("bin-")) {
      const b = a.slice(4);
      s.bins = s.bins.includes(b)
        ? s.bins.filter((v) => v !== b)
        : [...s.bins, b];
      focus = '[data-a="' + a + '"]';
    } else if (a === "rewind") {
      s.n = 0;
      s.bins = [];
      focus = '[data-a="one"]';
    } else if (a === "pack") {
      if (
        s.n === 20 &&
        s.bins.includes("blue") &&
        s.bins.includes("red") &&
        !s.bins.includes("spill")
      )
        return go(1);
      message =
        s.n < 20
          ? "Crank the whole tray before you count the finished labels."
          : "The spill tray contains spoiled orders. Only the red and blue baskets carry seals.";
    }
  } else if (s.stage === 1) {
    const t = trays[s.day];
    if (a === "run-fork") {
      s.last = s.notch;
      if (s.last === t.red) s.localSeen = true;
      stars = Array.from({ length: 20 }, (_, i) => drop(t, i, s.last));
      message = !s.localSeen
        ? "Start with the original " +
          t.red +
          " red notches for a fair comparison."
        : s.last === 20 * fork(t).aligned
          ? "Both final gates are closed and the finished color mix matches."
          : s.last === t.red
            ? "All 20 fit. The first fork still has its original bias. Count red among the sealed labels."
            : "The sealed mix differs. Divide the red survivors by all survivors before scaling to 20.";
      focus = '[data-a="run-fork"]';
    } else if (a === "next-recipe") {
      if (s.day === 1) return go(2);
      s.day = 1;
      s.notch = trays[1].red;
      s.last = null;
      s.localSeen = false;
      focus = "#station";
    }
  } else if (s.stage === 2 && archive) {
    if (a === "sample-small" || a === "sample-large") {
      s.attempts = a === "sample-small" ? 1000 : 10000;
      message =
        "The sampler used the original probabilities at every visited prefix.";
      focus = '[data-a="' + a + '"]';
    } else if (a === "token") {
      const runs = compareRuns(),
        max = Math.max(...runs.map((r) => r.run.steps.length));
      s.step = Math.min(s.step + 1, max);
      message =
        s.step === max
          ? runs[0].run.steps[0].id !== runs[1].run.steps[0].id
            ? "Both labels fit the mold. Different first tokens came from the same wheel mark."
            : "The first tokens matched. Set the mark between the two red shares to split the presses."
          : "The next token depends on the pieces already stamped.";
      focus = s.step === max ? "#feedback" : '[data-a="token"]';
    } else if (a === "wind-model") {
      s.step = 0;
      focus = '[data-a="token"]';
    } else if (a === "to-counter") return go(3);
  } else if (s.stage === 3 && archive) {
    const tag = id(),
      slip = s.read ? lookUp(tag) : null;
    if (a === "replay") {
      const earned = s.earned;
      Object.assign(s, fresh(), { earned });
      return go(0);
    }
    if (a === "lookup") {
      s.read = true;
      message = "The receiver opened the current slip for " + tag + ".";
    }
    if (a === "bind") {
      if (!s.read)
        message = "Read the register before choosing the allowed names.";
      else {
        s.bound = !s.bound;
        s.label = null;
        message = s.bound
          ? "The allowed names now come from this claim."
          : "The mold accepts all three guest names again.";
      }
    }
    if (a === "stamp") {
      const allowed = s.bound
        ? slip?.guest
          ? [slip.guest]
          : []
        : Object.keys(archive.labels);
      s.label = printLabel(
        press(archive, "counter", allowed),
        "local",
        0.75,
      ).guest;
      message = s.label
        ? "The printed label fits the mold. Check who owns this claim."
        : "The current claim has no allowed recipient. Hold this pastry.";
    }
    if (a === "handoff") {
      const result = verifyLabel(
        tag,
        slip,
        s.label ? JSON.stringify({ guest: s.label }) : "",
      );
      if (result === "delivered") {
        award(s.label);
        focus = "#station";
      } else
        message = {
          "need slip":
            "The receiver needs this claim’s slip before delivering.",
          "wrong guest":
            "Good JSON, wrong guest. The receiver kept the pastry. Tie the mold to the current slip and print again.",
          unreadable: "Print a label before attempting a delivery.",
          hold: "This claim is cancelled. Hold the pastry.",
        }[result];
    }
    if (a === "hold") {
      if (slip?.status === "cancelled") {
        award("Hold");
        focus = "#station";
      } else
        message = slip
          ? "This guest still has a ready order. Check the slip and serve them."
          : "Read the register to learn whether the claim is cancelled.";
    }
  }
  keep();
  if (control?.dataset.crank && (s.stage === 1 || s.n < 20)) focus = ".crank";
  render({ focus, stars });
});
render();
