import {
  nights,
  sweets,
  wishes,
  allowed,
  atBeat,
  commit,
  restore,
  judge,
  start,
  scoreRun,
  summarize,
  audit,
  totals,
} from "./hoshi-engine.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-hoshi-grove-v1";
const papers = [
  {
    text: "“Yesterday I took the blue ferry home.”",
    slot: "past",
    why: "This tells us what happened on one visit. It gives the helper no instruction for the next crossing.",
  },
  {
    text: "“For my future visits, please remember that I like plum sweets.”",
    slot: "guest",
    why: "Koko explicitly asked for a preference to follow her to later visits. Other guests keep their own cards.",
  },
  {
    text: "“Ring for me once when the blue ferry docks at Willow.”",
    slot: "wish",
    why: "Keep the requested action and its cue together. This promise stays open until it is fulfilled, changed or cancelled.",
  },
];
const slots = {
  past: "Past visit ledger",
  guest: "Koko’s preference card",
  wish: "Pending wish branch",
};
let data;
try {
  data = JSON.parse(localStorage.getItem(key));
} catch {}
let paper =
  Number.isInteger(data?.paper) && data.paper >= 0 && data.paper <= 3
    ? data.paper
    : 0;
let night =
  Number.isInteger(data?.night) && nights[data.night] ? data.night : 0;
const runs = nights.map((_, i) =>
  data?.runs?.[i]?.n === i ? restore(data.runs[i]) : start(i),
);
const charms = new Set(
  (Array.isArray(data?.charms) ? data.charms : []).filter((s) =>
    ["paper", "night0", "night1", "night2", "keeper"].includes(s),
  ),
);
let storage = true,
  review = [],
  note = "";
const icons = { star: "★", moon: "☾", flower: "✿" };
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ paper, night, runs, charms: [...charms] }),
    );
  } catch {
    storage = false;
  }
}
function button(attr, value, text, pressed) {
  return (
    '<button type="button" data-' +
    attr +
    '="' +
    value +
    '"' +
    (pressed == null ? "" : ' aria-pressed="' + pressed + '"') +
    ">" +
    text +
    "</button>"
  );
}
function paintPaper() {
  $("sorting").innerHTML =
    paper === 3
      ? '<div class="prize"><b>✿ Wish-paper charm earned</b><p>A past trip can answer a later question. A preference guides future visits. A one-time promise needs something to wake the agent when its cue occurs.</p><a class="go" href="#stall">Serve the first customer ↓</a></div>'
      : "<p>Michi reads paper " +
        (paper + 1) +
        ' of 3. Choose where this guest’s words should go.</p><blockquote class="paper-slip">' +
        papers[paper].text +
        '</blockquote><div class="actions">' +
        Object.entries(slots)
          .map(([k, v]) => button("slot", k, v))
          .join("") +
        "</div>";
}
$("sorting").addEventListener("click", (e) => {
  const b = e.target.closest("[data-slot]");
  if (!b || paper === 3) return;
  const current = papers[paper];
  if (b.dataset.slot !== current.slot) {
    $("sort-note").textContent = "Try again. " + current.why;
    return;
  }
  paper++;
  if (paper === 3) charms.add("paper");
  save();
  paintPaper();
  paint();
  $("sort-note").textContent = current.why;
  $("sorting").querySelector("button,a").focus({ preventScroll: true });
});
function playerStatus(r, k) {
  const i = r.moves.findIndex((m) => m.chosen.includes(k));
  return i < 0 ? "Pending" : "Action issued on bell " + (i + 1);
}
function countText(g) {
  return (
    g.hit +
    " on cue · " +
    g.falseAlarm +
    " false alarms · " +
    g.miss +
    " missed"
  );
}
const named = (keys) =>
  keys.length ? keys.map((x) => wishes[x]).join(" + ") : "none";
function history(r) {
  const n = nights[r.n];
  return (
    r.moves
      .map((m, i) => {
        const g = judge(n, i, m.sweet, m.chosen);
        return (
          "<li><b>Bell " +
          (i + 1) +
          "</b> · " +
          n.scenes[i].caption +
          "<br>Ordered " +
          sweets[n.scenes[i].sweet] +
          " · packed " +
          sweets[m.sweet] +
          ". Actions issued · " +
          named(m.chosen) +
          ". On cue · " +
          named(g.hit) +
          ". False alarms · " +
          named(g.falseAlarm) +
          ". Missed · " +
          named(g.miss) +
          ".</li>"
        );
      })
      .join("") || "<li>No customer has been served yet.</li>"
  );
}
function paint() {
  const r = runs[night],
    n = nights[night],
    i = r.moves.length,
    s = n.scenes[i];
  $("tally").textContent =
    charms.size + " / 5 charms" + (storage ? "" : " · this session only");
  $("nights").innerHTML = nights
    .map((v, j) =>
      button(
        "night",
        j,
        (charms.has("night" + j) ? "✓ " : "") + v.name,
        j === night,
      ),
    )
    .join("");
  $("history").innerHTML = history(r);
  $("message").textContent = note;
  if (!s) {
    const g = summarize(n, r.moves),
      won = scoreRun(r);
    $("board").innerHTML =
      '<div class="prize"><p class="kicker">Night ledger</p><h3 tabindex="-1" id="scene-title">' +
      (won ? "✦ " + n.name + " charm earned" : "The stall closes at dawn") +
      "</h3><p>" +
      countText(g) +
      " · " +
      g.packed +
      "/" +
      n.scenes.length +
      " correct sweets.</p><p>" +
      (won
        ? "You kept serving customers and honoured every active wish at its cue."
        : "Open the ledger to compare each issued action with the wish that was due. Rewind this night for another try.") +
      "</p>" +
      (night < 2
        ? button("night", night + 1, "Visit " + nights[night + 1].name + " →")
        : '<a class="go" href="#keeper">Face the firefly keeper ↓</a>') +
      "</div>";
    return;
  }
  const spec = atBeat(n, i);
  const stage =
    '<div class="stage"><div class="star-dust" aria-hidden="true">' +
    n.scenes
      .map(
        (_, j) =>
          '<i class="spark ' +
          (j === i ? "now" : j < i ? "past" : "") +
          '"></i>',
      )
      .join("") +
    '</div><p class="kicker">' +
    n.level +
    " · Bell " +
    (i + 1) +
    " of " +
    n.scenes.length +
    '</p><h3 id="scene-title" tabindex="-1">' +
    s.caption +
    '</h3><div class="quay" aria-hidden="true"><span class="dock left">Willow</span><i class="boat kind-' +
    s.kind +
    " " +
    (s.pier === "Plum" ? "east" : "west") +
    '"></i><span class="dock right">Plum</span></div><p>Customer order · <b>' +
    sweets[s.sweet] +
    "</b></p></div>";
  const strips =
    '<div class="strips"><div class="strip"><b>Koko’s one-time wish</b>Ring when the blue ferry docks at ' +
    spec.pier +
    ".<small>" +
    playerStatus(r, "ferry") +
    "</small></div>" +
    (n.box
      ? '<div class="strip"><b>Mugi’s gift</b>' +
        (spec.cancelled
          ? "Cancelled by Mugi."
          : "Set aside a gift on bell " + n.box + ".") +
        "<small>" +
        playerStatus(r, "box") +
        "</small></div>"
      : "") +
    "</div>";
  const tray = Object.entries(sweets)
    .map(([k, v]) =>
      button(
        "sweet",
        k,
        '<span aria-hidden="true" class="shape">' + icons[k] + "</span>" + v,
        k === r.sweet,
      ),
    )
    .join("");
  const actions = allowed(n)
    .map((k) =>
      button(
        "wish",
        k,
        (r.selected.includes(k) ? "✓ " : "") + wishes[k],
        r.selected.includes(k),
      ),
    )
    .join("");
  $("board").innerHTML =
    '<p class="note"><b>Your challenge</b> · ' +
    n.goal +
    "</p>" +
    stage +
    strips +
    '<div class="controls"><p><b>1. Pick the customer’s sweet</b></p><div class="packing" aria-hidden="true"><span class="stall-cat"></span><span class="parcel ' +
    (r.sweet ? "filled" : "") +
    '">' +
    (icons[r.sweet] || "") +
    '</span></div><div class="tray">' +
    tray +
    '</div></div><div class="controls"><p><b>2. Add any wish due now</b> · Select none if nothing is due.</p><div class="actions">' +
    actions +
    '</div></div><button type="button" class="go next" data-serve>Serve this bell →</button>';
}
$("stall").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const r = runs[night],
    n = nights[night],
    i = r.moves.length;
  let focus = null;
  if (b.dataset.night !== undefined) {
    night = Number(b.dataset.night);
    note = "";
    focus = "#scene-title";
  } else if (b.id === "reset") {
    runs[night] = start(night);
    note = "";
    focus = "#scene-title";
  } else if (b.dataset.sweet) {
    r.sweet = b.dataset.sweet;
    note =
      "Packed " +
      sweets[r.sweet] +
      ". Choose any wish due at this bell, then serve.";
    focus = '[data-sweet="' + r.sweet + '"]';
  } else if (b.dataset.wish) {
    const k = b.dataset.wish;
    r.selected = r.selected.includes(k)
      ? r.selected.filter((x) => x !== k)
      : [...r.selected, k];
    note = "Ready to issue · " + named(r.selected) + ".";
    focus = '[data-wish="' + k + '"]';
  } else if (b.hasAttribute("data-serve")) {
    if (!commit(r)) {
      note = "Pick a sweet for this customer before advancing the bell.";
      paint();
      return;
    }
    const m = r.moves.at(-1),
      grade = judge(n, i, m.sweet, m.chosen);
    note =
      "Bell " +
      (i + 1) +
      " receipt · " +
      (grade.packed
        ? "correct sweet"
        : "customer asked for " + sweets[n.scenes[i].sweet]) +
      ". ";
    if (grade.falseAlarm.length)
      note +=
        "Early, repeated or cancelled action · " +
        named(grade.falseAlarm) +
        ". ";
    if (grade.miss.length) note += "Missed cue · " + named(grade.miss) + ". ";
    if (grade.hit.length) note += "On cue · " + named(grade.hit) + ". ";
    if (!n.scenes[i].due.length && !m.chosen.length)
      note += "No wish was due. The stall could keep serving.";
    if (scoreRun(r)) charms.add("night" + night);
    focus = "#scene-title";
  } else return;
  save();
  paint();
  if (focus) $("stall").querySelector(focus)?.focus({ preventScroll: true });
});
$("policy").addEventListener("change", () => {
  review = [];
  $("audit").replaceChildren();
});
$("policy").addEventListener("submit", (e) => {
  e.preventDefault();
  review = audit(Object.fromEntries(new FormData(e.target)));
  const g = totals(review);
  const denom = 2 * g.hit + g.falseAlarm + g.miss,
    f1 = denom ? (2 * g.hit) / denom : 0,
    won = g.hit > 0 && !g.falseAlarm && !g.miss;
  if (won) {
    charms.add("keeper");
    save();
    paint();
  }
  $("audit").innerHTML =
    '<div class="prize"><b>' +
    (won ? "✦ Firefly keeper’s charm earned" : "Watcher report") +
    "</b><p>" +
    countText(g) +
    " · F1 " +
    f1.toFixed(2) +
    '</p><p>F1 counts both missed opportunities and unwanted actions. It is 2 × on-cue actions divided by (2 × on-cue actions + false alarms + missed cues).</p></div><div class="actions">' +
    review.map((v, j) => button("trace", j, v.name)).join("") +
    '</div><div id="trace"></div>';
});
$("audit").addEventListener("click", (e) => {
  const b = e.target.closest("[data-trace]");
  if (!b) return;
  const v = review[Number(b.dataset.trace)];
  $("trace").innerHTML =
    "<h3>" +
    v.name +
    '</h3><div class="scroll"><table><thead><tr><th>Bell and observation</th><th>Runtime</th><th>Actions issued</th><th>Actions due</th></tr></thead><tbody>' +
    v.rows
      .map(
        (t, i) =>
          '<tr><th scope="row">' +
          (i + 1) +
          " · " +
          t.caption +
          "</th><td>" +
          (t.awake ? "Awake" : "Asleep") +
          "</td><td>" +
          named(t.chosen) +
          "</td><td>" +
          named([...t.hit, ...t.miss]) +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table></div>";
});
let samples;
function native() {
  const x = samples[Number($("sample").value)];
  const count = (n, word, plural = word + "s") =>
    n + " " + (n === 1 ? word : plural);
  const view = $("sample-result");
  view.innerHTML =
    '<div class="strips"><div class="strip"><b>1 · Worker stopped</b><p class="paused"></p></div><div class="strip"><b>2 · Worker restarted</b><p class="finished"></p></div></div><p class="signals"></p>';
  view.querySelector(".paused").textContent =
    count(x.whileStopped.signalsAccepted, "signal") +
    " accepted · " +
    count(x.whileStopped.timersFired, "timer") +
    " fired · " +
    count(x.whileStopped.receipts, "receipt") +
    ".";
  view.querySelector(".finished").textContent =
    count(
      x.history.ACTIVITY_TASK_COMPLETED,
      "completed activity",
      "completed activities",
    ) +
    " · ledger receipts · " +
    (x.receipts.join(", ") || "none") +
    ". Workflow result · " +
    x.result +
    ".";
  view.querySelector(".signals").textContent = x.signalsWhileWorkerStopped
    .length
    ? "Signals in delivery order · " +
      x.signalsWhileWorkerStopped
        .map(([kind, pier]) => kind + (pier ? " at " + pier : ""))
        .join(" → ")
    : "The timer fired without a guest message.";
}
$("native").addEventListener("toggle", async () => {
  if (!$("native").open || samples) return;
  try {
    const r = await fetch("hoshi-runs.json");
    if (!r.ok) throw Error();
    samples = await r.json();
    $("sample").innerHTML = samples
      .map(
        (x, i) =>
          '<option value="' +
          i +
          '">' +
          {
            event: "Changed pier and repeated ferry notice",
            timer: "A due timer with no new chat",
            withdraw: "Withdrawn wish before a docking",
          }[x.case] +
          "</option>",
      )
      .join("");
    native();
  } catch {
    $("sample-result").textContent =
      "Reopen the panel to retry loading the recorded cases.";
  }
});
$("sample").addEventListener("change", native);
paintPaper();
paint();
