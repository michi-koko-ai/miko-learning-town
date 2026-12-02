import {
  createDojo,
  grade,
  predict,
  reachesGate,
} from "./examples/daruma_lab.mjs";
const $ = (id) => document.getElementById(id);
const names = ["Morning post", "Ink Eater", "Replay satchel", "Night exam"];
const ranks = [
  "Beginner · Classifier weights",
  "Intermediate · Forgetting",
  "Advanced · Experience replay",
  "Expert · Retention audit",
];
const titles = [
  "Light the first daruma",
  "Catch the Ink Eater’s parcel",
  "Pack a four-stamp satchel",
  "Face the night examiner",
];
const aims = [
  "Teach a reader to turn an 8 × 8 ink pattern into a house number. Check its proposal before routing a parcel.",
  "Keep yesterday’s reader and train a copy on houses 2 and 3. Send the same old parcel through both readers and decide what the harness should do.",
  "Choose up to four old training examples for the afternoon lesson. Light the gate by recovering at least half of each old house’s practice mail and three quarters of each new house’s mail.",
  "Freeze a satchel before opening the night mail from new writers. Issue a badge only if the reader gets at least three quarters of every house’s mail right.",
];
const key = "miko-daruma-v1";
const button = (action, label, extra = "") =>
  '<button type="button" data-op="' +
  action +
  '" ' +
  extra +
  ">" +
  label +
  "</button>";
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
const validCards = (v) =>
  Array.isArray(v) &&
  v.length <= 4 &&
  new Set(v).size === v.length &&
  v.every((n) => Number.isInteger(n) && n >= 0 && n < 8);
let eyes = new Set(
    Array.isArray(saved.eyes)
      ? saved.eyes.filter((n) => [0, 1, 2, 3].includes(n))
      : [],
  ),
  cards = validCards(saved.cards) ? saved.cards : [],
  frozen = validCards(saved.frozen) ? saved.frozen : null,
  stage =
    location.hash === "#exam"
      ? 3
      : Number.isInteger(saved.stage) && saved.stage >= 0 && saved.stage < 4
        ? saved.stage
        : 0;
let morning = saved.morning === true || eyes.has(0),
  afternoon = saved.afternoon === true || eyes.has(1),
  dojo,
  parcel,
  trial,
  pane,
  ready = false,
  feedback = "",
  canSave = true;
function persist() {
  try {
    const other = JSON.parse(localStorage.getItem(key)) || {};
    for (const n of Array.isArray(other.eyes) ? other.eyes : []) {
      if ([0, 1, 2, 3].includes(n)) eyes.add(n);
    }
    if (
      validCards(other.frozen) &&
      JSON.stringify(frozen) !== JSON.stringify(other.frozen)
    ) {
      frozen = other.frozen;
      pane = grade(dojo.evening(frozen), dojo.data.exam);
    }
    localStorage.setItem(
      key,
      JSON.stringify({
        eyes: [...eyes],
        cards,
        frozen,
        stage,
        morning,
        afternoon,
        rehearsed: Boolean(trial),
      }),
    );
  } catch {
    canSave = false;
  }
}
function paint(canvas, ink) {
  const ctx = canvas.getContext("2d");
  for (let i = 0; i < 64; i++) {
    const fraction = (ink.charCodeAt(i) - 65) / 16;
    ctx.fillStyle =
      "rgb(" +
      [255 - 207 * fraction, 248 - 202 * fraction, 224 - 172 * fraction]
        .map(Math.round)
        .join(",") +
      ")";
    ctx.fillRect(i % 8, Math.floor(i / 8), 1, 1);
  }
}
function glyph(record, mini = false) {
  return (
    '<canvas class="ink' +
    (mini ? " tiny" : "") +
    '" width="8" height="8" data-ink="' +
    record.ink +
    '" role="img" aria-label="' +
    (mini
      ? "Training stamp of " + record.label
      : "Original handwritten parcel stamp") +
    '"></canvas>'
  );
}
function street(house) {
  return (
    '<div class="street" aria-label="Model’s suggested destination">' +
    [0, 1, 2, 3]
      .map(
        (n) =>
          '<div class="house ' +
          (house === n ? "chosen" : "") +
          '"><b>House ' +
          n +
          "</b><span>" +
          (house === n
            ? '<img src="assets/koko-idle.webp" alt="Koko’s proposed stop">'
            : "") +
          "</span></div>",
      )
      .join("") +
    "</div>"
  );
}
function scorePanel(score, caption) {
  return (
    "<h3>" +
    caption +
    '</h3><div class="results">' +
    score.correct
      .map(
        (n, i) =>
          "<div><b>House " +
          i +
          '</b><span class="score">' +
          n +
          " / " +
          score.count[i] +
          '</span><meter aria-label="House ' +
          i +
          ' correct" min="0" max="' +
          score.count[i] +
          '" value="' +
          n +
          '"></meter></div>',
      )
      .join("") +
    "</div>"
  );
}
function pocket(ids, locked = false) {
  return (
    "<p><b>" +
    ids.length +
    ' / 4 pockets used</b> · Choose old examples by their handwriting.</p><div class="drawer">' +
    dojo.drawer
      .map((r, i) =>
        button(
          "card-" + i,
          glyph(r, true) +
            "<b>" +
            r.label +
            " · " +
            String.fromCharCode(65 + (i % 4)) +
            "</b>",
          'aria-label="House ' +
            r.label +
            ", specimen " +
            String.fromCharCode(65 + (i % 4)) +
            '" aria-pressed="' +
            ids.includes(i) +
            '" ' +
            (locked ? "disabled" : ""),
        ),
      )
      .join("") +
    "</div>"
  );
}
const part = (left, right) =>
  '<div class="field"><div class="tray">' +
  left +
  '</div><div class="desk">' +
  right +
  "</div></div>";
function next(n) {
  return eyes.has(n) && n < 3
    ? button("next", "Climb to " + names[n + 1] + " →")
    : "";
}
function complete(n, message) {
  eyes.add(n);
  feedback = message;
  persist();
}
function slip() {
  return (
    '<div class="slip">' +
    glyph(parcel) +
    "<div><b>Morning parcel</b><p>Sender’s signed tag · house " +
    parcel.label +
    "</p></div></div>"
  );
}
function firstFloor() {
  const destination = morning ? predict(dojo.morning, parcel.x) : null;
  return part(
    slip() + street(destination),
    "<h3>" +
      (!morning ? "Wind the reader" : "Dispatch this parcel") +
      "</h3>" +
      (!morning
        ? "<p>Koko has 192 labeled stamps for houses 0 and 1. Training adjusts the reader’s weights until the pixels help it predict the labels.</p>" +
          button("morning", "Train the morning reader")
        : "<p>The reader proposes house <b>" +
          destination +
          '</b>. The receiver’s tag is your independent check. Which bin will you open?</p><div class="actions">' +
          [0, 1, 2, 3].map((n) => button("send-" + n, "Bin " + n)).join("") +
          "</div><p>" +
          next(0) +
          "</p>"),
  );
}
function secondFloor() {
  const before = predict(dojo.morning, parcel.x),
    after = predict(dojo.plain, parcel.x);
  return part(
    slip() +
      street(afternoon ? after : before) +
      '<p class="notice">Morning proposal · house ' +
      before +
      (afternoon ? " → Afternoon proposal · house " + after : "") +
      "</p>",
    afternoon
      ? scorePanel(
          grade(dojo.plain, dojo.data.practice),
          "Afternoon practice mail",
        ) +
          "<p>Each house has 32 practice parcels. The signed tag on this parcel still says " +
          parcel.label +
          '. Which action can the harness justify?</p><div class="actions">' +
          button("follow", "Follow the new reader") +
          button("hold", "Hold the mismatched parcel") +
          "</div><p>" +
          next(1) +
          "</p>"
      : scorePanel(
          grade(dojo.morning, dojo.data.practice),
          "Morning practice mail",
        ) +
          "<p>The next batch holds 192 examples of 2 and 3. Watch what happens to the same old parcel when only those examples train the reader.</p>" +
          button("afternoon", "Ring the second shift bell"),
  );
}
function thirdFloor() {
  const scores = trial
    ? scorePanel(trial, "Practice delivery board")
    : "<h3>The Ink Eater guards both streets</h3><p>One stored zero can teach the morning shape again. A one has different strokes. Try different examples and check each house separately.</p>";
  const secured = trial
    ? trial.correct.filter((n, i) => n >= (i < 2 ? 16 : 24)).length
    : 0;
  const guard =
    '<div class="guardian"><div class="spirit" role="img" aria-label="Little Ink Eater in a daruma coat"></div><div><b>Ink Eater</b><span>' +
    secured +
    ' / 4 houses protected</span><meter aria-label="Houses protected" min="0" max="4" value="' +
    secured +
    '"></meter></div></div>';
  return part(
    guard +
      pocket(cards) +
      '<p class="action-tip">Pick a filled pocket again to put it back. Each run starts from the same morning weights.</p><div class="actions">' +
      button("rehearse", "Train with this satchel") +
      button("empty", "Empty the satchel") +
      "</div>",
    scores + "<p>" + next(2) + "</p>",
  );
}
function matrix(score) {
  return (
    '<details><summary>Trace the wrong deliveries</summary><table class="matrix"><caption>Signed house ↓ · proposed house →</caption><thead><tr><th>Signed</th>' +
    [0, 1, 2, 3].map((n) => '<th scope="col">' + n + "</th>").join("") +
    "</tr></thead><tbody>" +
    score.matrix
      .map(
        (row, c) =>
          '<tr><th scope="row">' +
          c +
          "</th>" +
          row
            .map(
              (n, i) =>
                '<td class="' +
                (i === c ? "diagonal" : "") +
                '">' +
                n +
                "</td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></details>"
  );
}
function lastFloor() {
  const locked = frozen !== null,
    ids = locked ? frozen : cards;
  return part(
    pocket(ids, locked) +
      (locked
        ? '<p class="notice">This is your frozen first satchel. The practice floor stays open for other experiments.</p>'
        : "<p>Koko will test your first frozen satchel on 720 parcels from UCI’s separate test writers. The night gate checks each house separately.</p>" +
          button("freeze", "Seal satchel and open the exam")),
    locked
      ? scorePanel(pane, "Night delivery receipts") +
          matrix(pane) +
          '<p>The rule is at least 75% at <b>every</b> house. What will you tell the postmaster?</p><div class="actions">' +
          button("release", "Send this reader to all four houses") +
          button("review", "Hold this reader for more practice") +
          "</div>"
      : "<h3>The night mail is sealed</h3><p>Practice results help choose a satchel. The night mail estimates how that choice travels to different writers. Use it once for the release decision.</p>",
  );
}
function reward() {
  if (eyes.size !== 4) return "";
  return (
    '<div class="notice"><h3>Postmaster Daruma earned!</h3><p>You caught a wrong turn, rehearsed earlier handwriting and checked the sealed reader at all four houses. Your postmaster’s receipt includes its 260 weights, the original card IDs and every test count.</p>' +
    button("portrait", "Collect the illustrated Daruma ↓") +
    " " +
    button("award", "Download the model receipt ↓") +
    ' · <a href="field-note-113.html">Read the story and training notes</a></div>'
  );
}
function draw(focus = false) {
  $("rounds").innerHTML = names
    .map((n, i) =>
      button(
        "floor-" + i,
        (eyes.has(i) ? "✓ " : "") + n,
        'aria-current="' +
          (stage === i ? "step" : "false") +
          '" ' +
          (i > 0 && !eyes.has(i - 1) && !eyes.has(i) && i !== stage
            ? "disabled"
            : ""),
      ),
    )
    .join("");
  $("course-link").href = "school.html#unit/route-" + (stage < 2 ? "01" : "13");
  $("course-link").textContent =
    stage < 2 ? "Beginner agent course" : "Learning and optimization";
  $("start").textContent = [
    "Take the morning shift ↓",
    "Meet the Ink Eater ↓",
    "Open your satchel ↓",
    "Open the night exam ↓",
  ][stage];
  $("tier").textContent = ranks[stage];
  $("floor").textContent = titles[stage];
  $("aim").textContent = aims[stage];
  $("seals").textContent = eyes.size + " / 4 stamps";
  $("arena").innerHTML =
    [firstFloor, secondFloor, thirdFloor, lastFloor][stage]() + reward();
  document
    .querySelectorAll("canvas[data-ink]")
    .forEach((el) => paint(el, el.dataset.ink));
  $("studio").hidden = !eyes.has(2);
  if (eyes.has(2)) showPad();
  $("feedback").textContent =
    feedback + (canSave ? "" : " Progress lasts for this visit.");
  if (focus) $("floor").focus({ preventScroll: true });
}
function collect() {
  const weights = dojo.evening(frozen);
  const result = {
    game: "Daruma Stamp Dojo",
    source:
      "UCI Optical Recognition of Handwritten Digits · DOI 10.24432/C50P49",
    cards: frozen,
    trainingRows: frozen.map((i) => dojo.drawer[i].row),
    weights: [...weights],
    exam: pane,
    decision: reachesGate(pane) ? "release" : "hold",
  };
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "Koko-daruma-postmaster.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
$("counter").addEventListener("click", (e) => {
  const b = e.target.closest("[data-op]");
  if (!b) return;
  const action = b.dataset.op;
  if (action === "retry") {
    boot();
    return;
  }
  if (!ready) return;
  feedback = "";
  if (action.startsWith("floor-") || action === "next") {
    stage =
      action === "next" ? Math.min(3, stage + 1) : Number(action.slice(6));
    persist();
    draw(true);
    return;
  }
  if (action.startsWith("card-")) {
    if (stage === 3 && frozen !== null) return;
    const i = Number(action.slice(5));
    if (cards.includes(i)) cards = cards.filter((c) => c !== i);
    else if (cards.length < 4) cards = [...cards, i];
    else
      feedback =
        "All four pockets are full. Return a stamp before adding another.";
    trial = null;
    persist();
    draw();
    document
      .querySelector('[data-op="' + action + '"]')
      ?.focus({ preventScroll: true });
    return;
  }
  if (action === "morning") {
    morning = true;
    persist();
  }
  if (action.startsWith("send-")) {
    if (Number(action.slice(5)) === parcel.label)
      complete(
        0,
        "Morning stamp earned. The signed tag and the reader agree, so Koko delivered the parcel.",
      );
    else
      feedback =
        "Koko holds the parcel. Check the sender’s tag against the reader’s proposal.";
  }
  if (action === "afternoon") {
    afternoon = true;
    persist();
  }
  if (action === "follow")
    feedback =
      "The ink on the parcel stayed the same. The newly trained reader changed its mind. Check the signed tag.";
  if (action === "hold")
    complete(
      1,
      "Guard stamp earned. Holding the parcel prevented a wrong delivery. The training update changed the old prediction.",
    );
  if (action === "empty") {
    cards = [];
    trial = null;
    persist();
  }
  if (action === "rehearse") {
    trial = grade(dojo.evening(cards), dojo.data.practice);
    persist();
    if (trial.correct.every((n, i) => n >= (i < 2 ? 16 : 24)))
      complete(
        2,
        "Satchel stamp earned. The reader kept both old houses in play while learning the afternoon route.",
      );
    else
      feedback =
        "The Ink Eater kept a street. Check the lowest house and choose examples with a different shape from that house.";
  }
  if (action === "freeze" && frozen === null) {
    frozen = cards.slice();
    pane = grade(dojo.evening(frozen), dojo.data.exam);
    persist();
  }
  if (action === "release" || action === "review") {
    if ((action === "release") === reachesGate(pane))
      complete(
        3,
        "Night decision stamped. The four per-house counts support your decision.",
      );
    else
      feedback =
        "Check each numerator against three quarters of its own denominator. Every house must qualify before release.";
  }
  if (action === "award") {
    collect();
    return;
  }
  if (action === "portrait") {
    portrait();
    return;
  }
  draw();
});
$("start").addEventListener("click", (e) => {
  e.preventDefault();
  $("counter").scrollIntoView();
  $("counter").focus({ preventScroll: true });
});
async function boot() {
  $("arena").setAttribute("aria-busy", "true");
  try {
    const res = await fetch("examples/daruma-digits.json");
    if (!res.ok) throw Error("data");
    dojo = createDojo(await res.json());
    parcel = dojo.data.practice.find((r) => r.row === 484 && r.label === 1);
    if (!parcel) throw Error("fixture");
    if (frozen !== null) pane = grade(dojo.evening(frozen), dojo.data.exam);
    if (saved.rehearsed === true)
      trial = grade(dojo.evening(cards), dojo.data.practice);
    ready = true;
    draw();
  } catch {
    ready = false;
    $("arena").innerHTML =
      "<p>The stamp drawer could not open.</p>" +
      button("retry", "Open the drawer again");
  } finally {
    $("arena").setAttribute("aria-busy", "false");
  }
}
const pad = new Float64Array(64);
let activeCell = 0,
  padWeights = null,
  padKey = null;
function showPad() {
  const grid = $("pixels");
  if (!grid.children.length) {
    for (let i = 0; i < 64; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.cell = i;
      b.setAttribute(
        "aria-label",
        "Row " + (Math.floor(i / 8) + 1) + ", column " + ((i % 8) + 1),
      );
      grid.append(b);
    }
  }
  for (const [i, b] of [...grid.children].entries()) {
    b.tabIndex = i === activeCell ? 0 : -1;
    b.setAttribute("aria-pressed", String(pad[i] > 0));
    const v = pad[i];
    b.style.backgroundColor =
      "rgb(" +
      [255 - 207 * v, 248 - 202 * v, 224 - 172 * v].map(Math.round).join(",") +
      ")";
  }
  const selection = cards.join(",");
  if (selection !== padKey) {
    padWeights = dojo.evening(cards);
    padKey = selection;
  }
  $("predictions").textContent = pad.some((v) => v > 0)
    ? "Morning reader → house " +
      predict(dojo.morning, pad) +
      ". Afternoon without replay → house " +
      predict(dojo.plain, pad) +
      ". Your rehearsal reader → house " +
      predict(padWeights, pad) +
      "."
    : "The stamp is blank. Add ink or trace the original parcel.";
}
$("pixels").addEventListener("click", (e) => {
  const b = e.target.closest("[data-cell]");
  if (!b) return;
  activeCell = Number(b.dataset.cell);
  pad[activeCell] = pad[activeCell] > 0 ? 0 : 1;
  showPad();
});
$("pixels").addEventListener("keydown", (e) => {
  const direction = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[
    e.key
  ];
  if (!direction) return;
  e.preventDefault();
  activeCell = Math.max(
    0,
    Math.min(63, Number(e.target.dataset.cell) + direction),
  );
  showPad();
  $("pixels").children[activeCell].focus();
});
$("copy-stamp").addEventListener("click", () => {
  pad.set(parcel.x);
  showPad();
});
$("clear-stamp").addEventListener("click", () => {
  pad.fill(0);
  showPad();
});
async function portrait() {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 660;
  const c = canvas.getContext("2d"),
    img = document.querySelector(".banner img");
  c.fillStyle = "#fff4dc";
  c.fillRect(0, 0, 960, 660);
  try {
    await img.decode();
    c.drawImage(
      img,
      0,
      img.naturalHeight * 0.12,
      img.naturalWidth,
      img.naturalHeight * 0.74,
      0,
      0,
      960,
      350,
    );
  } catch {}
  c.fillStyle = "#873d3b";
  c.fillRect(0, 350, 960, 14);
  c.font = "bold 47px Georgia";
  c.fillText("Koko’s Postmaster Daruma", 42, 429);
  c.fillStyle = "#403547";
  c.font = "24px Georgia";
  c.fillText("Four dojo stamps earned · 720 night parcels", 44, 478);
  for (let i = 0; i < 4; i++) {
    const x = 44 + i * 222;
    c.font = "bold 22px Georgia";
    c.fillText("House " + i, x, 550);
    c.font = "23px Georgia";
    c.fillText(pane.correct[i] + " / " + pane.count[i], x, 588);
  }
  c.font = "18px Georgia";
  c.fillText("Michi & Koko  ·  Miko Learning Town", 44, 632);
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = "Koko-postmaster-daruma.png";
  a.click();
}
boot();
