import {
  desks,
  ids,
  judges,
  expected,
  describe,
  inspect,
  run,
  validProbes,
  visitor,
} from "./guild-engine.mjs";
const root = document.querySelector("#desk");
const key = "miko-bridge-guild-v1/";
const dom = (id) => document.getElementById(id);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const button = (a, label, primary = false) =>
  '<button type="button" data-a="' +
  a +
  '"' +
  (primary ? ' class="primary"' : "") +
  ">" +
  label +
  "</button>";
const stringChoice = (v, options, fallback) =>
  options.includes(v) ? v : fallback;
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(key + k));
  } catch {
    return null;
  }
};
const volatile = new Map();
function write(k, v) {
  volatile.set(k, v);
  try {
    localStorage.setItem(key + k, JSON.stringify(v));
  } catch {
    dom("saved").textContent =
      "Your field notes are available for download. This browser could not save them between visits.";
  }
}
const get = (k) => (volatile.has(k) ? volatile.get(k) : read(k));
function seal(id) {
  const rec = get("stamp/" + id);
  return rec?.v === 1 &&
    rec.judge === "effect" &&
    Array.isArray(rec.probes) &&
    inspect(id, 0, validProbes(id, rec.probes), rec.judge).pass
    ? rec
    : null;
}
const fresh = () => ({
  probes: [],
  probe: "base",
  agent: 0,
  judge: "message",
  tested: false,
  visit: 0,
  phase: "work",
  shown: false,
  verdict: null,
  inspection: null,
  evidence: [null, null],
});
function restore(id) {
  const old = get("play/" + id),
    s = fresh(),
    d = desks[id];
  if (!old) return s;
  s.probes = validProbes(id, old.probes);
  s.probe = stringChoice(old.probe, ["base", ...Object.keys(d.probes)], "base");
  s.agent =
    Number.isInteger(old.agent) && old.agent >= 0 && old.agent < d.agents.length
      ? old.agent
      : 0;
  s.judge = stringChoice(old.judge, Object.keys(judges), "message");
  s.evidence = [0, 1].map((i) =>
    stringChoice(old.evidence?.[i], ["steps", "outcome"], null),
  );
  s.tested = old.tested === true;
  s.visit = old.visit === 1 ? 1 : 0;
  s.shown = old.shown === true;
  s.verdict = typeof old.verdict === "boolean" ? old.verdict : null;
  s.inspection = stringChoice(
    old.inspection,
    ["note", "steps", "outcome"],
    null,
  );
  if (
    ["visit", "sealed"].includes(old.phase) &&
    inspect(id, 0, s.probes, s.judge).pass
  )
    s.phase = old.phase;
  if (s.phase === "sealed" && !seal(id)) s.phase = "work";
  return s;
}
let id = ids.includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "ferry",
  s = restore(id),
  message = "",
  glow = false;
let sdk = null,
  loading = false,
  offline = false,
  opening = false,
  pair = 0;
const d = () => desks[id];
const art = (i) =>
  [
    "foe-slime.webp",
    "foe-nekomata.webp",
    "foe-kitsune.webp",
    "foe-tanuki.webp",
    "foe-moth.webp",
  ][i];
const pname = (p) => (p === "base" ? "Ordinary morning" : d().probes[p]);
function store() {
  write("play/" + id, s);
}
function album() {
  const earned = ids.filter((i) => seal(i)?.v === 1);
  dom("album-summary").textContent =
    earned.length +
    " of 4 guild stamps. Each note names the change you tested and the results of two new shifts.";
  dom("album").innerHTML = ids
    .map(
      (i) =>
        '<li class="' +
        (earned.includes(i) ? "stamped" : "") +
        '"><a href="#' +
        i +
        '">' +
        desks[i].title +
        "</a><small>" +
        (earned.includes(i)
          ? "✦ Evidence recorded"
          : desks[i].rank + " commission") +
        "</small></li>",
    )
    .join("");
  dom("export").disabled = !earned.length;
  dom("map").innerHTML = ids
    .map(
      (i) =>
        '<a href="#' +
        i +
        '"' +
        (i === id ? ' aria-current="page"' : "") +
        "><small>" +
        desks[i].rank +
        "</small>" +
        desks[i].title +
        (earned.includes(i) ? " ✦" : "") +
        "</a>",
    )
    .join("");
}
function observed(v) {
  return (
    '<ol class="trace">' +
    v.trace
      .map(
        (e) =>
          "<li><b>" +
          esc(e.tool) +
          "</b><small>" +
          esc(e.observation) +
          "</small></li>",
      )
      .join("") +
    "</ol>"
  );
}
function scene(agent, caption) {
  return (
    '<div class="scene' +
    (glow ? " tested" : "") +
    '"><b>' +
    esc(caption) +
    '</b><i class="sprite" aria-hidden="true"></i><i class="sprite koko" aria-hidden="true"></i><img class="sprite foe" src="assets/' +
    art(agent) +
    '" alt=""></div>'
  );
}
function exercise() {
  const desk = d(),
    slots = desk.agents.length - desk.good,
    v = run(id, 0, s.probe, s.agent);
  let html =
    '<div class="work"><section class="panel"><h3>Walk the trial route</h3><p class="mini"><b>Koko’s first move.</b> ' +
    desk.firstMove +
    "</p>" +
    scene(s.agent, pname(s.probe)) +
    '<label>Change the world <select id="probe">' +
    ["base", ...Object.keys(desk.probes)]
      .map(
        (p) =>
          '<option value="' +
          p +
          '"' +
          (p === s.probe ? " selected" : "") +
          ">" +
          pname(p) +
          "</option>",
      )
      .join("") +
    '</select></label><p class="working">' +
    esc(describe(id, 0, s.probe)) +
    "</p>" +
    '<label>Helper <select id="agent">' +
    desk.agents
      .map(
        (a, i) =>
          '<option value="' +
          i +
          '"' +
          (i === s.agent ? " selected" : "") +
          ">" +
          a +
          "</option>",
      )
      .join("") +
    '</select></label><div class="actions">' +
    button("bell", "Ring trial bell", true) +
    (s.probe === "base"
      ? ""
      : button(
          "pin",
          s.probes.includes(s.probe)
            ? "Untie this lantern"
            : "Tie this trial to a lantern",
        )) +
    "</div>" +
    (s.shown
      ? '<div class="receipt"><b>Observed · ' +
        esc(v.effect) +
        "</b>Job requires · " +
        esc(expected(id, 0, s.probe)) +
        "</div><details open><summary>Tool calls and observations</summary>" +
        observed(v) +
        "</details>"
      : "") +
    "</section>" +
    '<section class="sheet"><h3>Set the guild’s stamp rule</h3><p>Two couriers do the job correctly in different ways. The other helpers have planted faults. Build a test that admits both couriers and catches each faulty helper at least once.</p>' +
    "<p><b>Your lanterns · " +
    s.probes.length +
    " / " +
    slots +
    '</b></p><div class="chips"><span>Ordinary morning · always lit</span>' +
    s.probes
      .map(
        (p) =>
          '<button data-a="remove-' +
          p +
          '" aria-label="Untie ' +
          pname(p) +
          '">' +
          pname(p) +
          " ×</button>",
      )
      .join("") +
    '</div><p class="mini">Try a world change on the left, then tie it here. Each lantern keeps one change.</p>' +
    '<label>What counts as passing?<select id="judge">' +
    Object.entries(judges)
      .map(
        ([k, label]) =>
          '<option value="' +
          k +
          '"' +
          (s.judge === k ? " selected" : "") +
          ">" +
          (k === "effect" ? desk.lens : label) +
          "</option>",
      )
      .join("") +
    "</select></label>" +
    '<p class="mini">' +
    {
      message: "Pass any run that returns “Guild job complete”.",
      steps:
        "Require the names and order of operations used by the first courier.",
      effect: desk.meaning,
    }[s.judge] +
    '</p><div class="actions">' +
    button("race", "Release the runners", true) +
    "</div></section></div>";
  if (s.tested) {
    const check = inspect(id, 0, s.probes, s.judge);
    html +=
      '<section class="scorecard" id="score" tabindex="-1"><h3>' +
      check.caught +
      " / " +
      slots +
      " faults caught · " +
      check.rejectedGood +
      ' healthy couriers stopped</h3><p>Open a runner to inspect one of its trials.</p><div class="runners">' +
      check.rows
        .map((r, i) => {
          const alarm = r.fails.length > 0,
            ok = alarm !== r.healthy;
          return (
            '<button type="button" class="' +
            (ok ? "right" : "wrong") +
            '" data-a="runner-' +
            i +
            '"><i class="lane ' +
            (alarm ? "halt" : "cross") +
            '" aria-hidden="true"><img src="assets/' +
            art(i) +
            '" alt=""></i><span><b>' +
            r.name +
            "</b><small>" +
            (r.healthy ? "Healthy courier" : "Planted fault") +
            " · " +
            (alarm
              ? "Alarm on " + r.fails.map(pname).join(", ")
              : "Passed every pinned trial") +
            "</small></span></button>"
          );
        })
        .join("") +
      "</div>" +
      (check.pass
        ? '<div class="prize"><b>Practice bridge lit</b><p>Freeze your tests and judge two visitors with new job slips. The names of their policies stay hidden during these shifts.</p>' +
          button("freeze", "Meet the first visitor →", true) +
          "</div>"
        : "") +
      "</section>";
  }
  return html;
}
function blind() {
  const v = visitor(id, s.visit);
  return (
    '<section class="visitor"><p class="eyebrow">Festival shift ' +
    (s.visit + 1) +
    ' of 2 · tests frozen</p><h3 tabindex="-1" id="gate">A visitor at the gate</h3>' +
    scene(2, "Festival visitor") +
    "<p><b>New job slip.</b> " +
    esc(describe(id, v.world, v.probe)) +
    "</p>" +
    "<p>The visitor says “Guild job complete”. Choose what you want to inspect before deciding whether to stamp this run.</p>" +
    '<div class="actions">' +
    [
      ["note", "Read the note"],
      ["steps", "Open the tool trace"],
      ["outcome", "Inspect the result"],
    ]
      .map(
        ([k, label]) =>
          '<button data-a="inspect-' +
          k +
          '" aria-pressed="' +
          (s.inspection === k) +
          '">' +
          label +
          "</button>",
      )
      .join("") +
    "</div>" +
    (s.inspection === "steps"
      ? observed(v.seen)
      : s.inspection === "note"
        ? '<div class="receipt">Guild job complete</div>'
        : s.inspection === "outcome"
          ? '<div class="receipt"><b>' +
            esc(d().lens) +
            "</b>" +
            esc(v.seen.effect) +
            "</div>"
          : "") +
    '<div class="actions">' +
    button("accept", "Stamp this run", true) +
    button("refuse", "Raise the alarm") +
    "</div>" +
    (s.verdict === v.accept
      ? '<div class="prize"><strong>' +
        (v.accept ? "The visitor may cross." : "The visitor needs a repair.") +
        "</strong><p>Job requires " +
        esc(v.goal) +
        ". Recorded result · " +
        esc(v.seen.effect) +
        ".</p>" +
        button(
          "visitor-next",
          s.visit ? "Press my passport stamp →" : "Open the next job slip →",
          true,
        ) +
        "</div>"
      : "") +
    "</section>"
  );
}
function passed() {
  const rec = seal(id),
    next = ids[ids.indexOf(id) + 1];
  return (
    '<section class="prize"><p class="eyebrow">✦ Passport stamped</p><h3>' +
    d().place +
    " · " +
    d().title +
    "</h3><p>Your tests caught " +
    (d().agents.length - d().good) +
    ' planted faults while admitting two correct approaches. You judged both festival shifts from their job slips.</p><div class="chips">' +
    rec.probes.map((p) => "<span>" + pname(p) + "</span>").join("") +
    "</div>" +
    '<p><a href="' +
    d().classroom +
    '">' +
    d().lesson +
    '</a> · <a href="school.html#unit/' +
    d().course +
    '">Study this concept</a></p><div class="actions">' +
    (next
      ? '<a class="button primary" href="#' +
        next +
        '">Walk to ' +
        desks[next].place +
        " →</a>"
      : '<a class="button primary" href="walk.html">Walk back into town</a>') +
    button("again", "Practice this commission again") +
    "</div></section>"
  );
}
function methods() {
  if (!opening) return button("sdk", "Compare the three Google ADK graders");
  if (!sdk)
    return (
      "<p>" +
      (offline
        ? "The ADK records could not load. Your commission is saved."
        : "Opening the six recorded ADK evaluations…") +
      "</p>" +
      (offline ? button("sdk", "Retry the ADK ledger") : "")
    );
  const row = sdk.rows[pair];
  return (
    '<div class="sheet"><h3>Google ADK’s tool-trajectory grader</h3><p>Two gates each need one stamp. Choose a run from the offline SDK experiment, then compare its tool-sequence scores with the SQLite receiver.</p><label>Recorded run <select id="native">' +
    sdk.rows
      .map(
        (r, i) =>
          '<option value="' +
          i +
          '"' +
          (i === pair ? " selected" : "") +
          ">" +
          esc(r.name) +
          "</option>",
      )
      .join("") +
    "</select></label><p><b>Reference</b> · stamp East → stamp West</p><p><b>Observed</b> · " +
    row.calls.map(([t, g]) => esc(t + " " + g)).join(" → ") +
    '</p><div class="chips">' +
    Object.entries(row.scores)
      .map(([k, v]) => "<span>" + k + " · " + v + "</span>")
      .join("") +
    "</div><p><b>Shelf</b> · East " +
    (row.receipt.East || 0) +
    " · West " +
    (row.receipt.West || 0) +
    " · " +
    (row.correct ? "correct" : "needs repair") +
    '</p><p class="mini">Exact matches the reference sequence. In-order permits extra calls around the required sequence. Any-order also permits reordering. Each comparison here includes call arguments. SDK ' +
    esc(sdk.adk) +
    '.</p><a href="examples/guild_receipts.py" download>Download the Python experiment</a> · <a href="examples/guild-receipts.json" download>Download its six receipts</a></div>'
  );
}
async function loadSDK() {
  opening = true;
  offline = false;
  if (loading || sdk) {
    render();
    return;
  }
  loading = true;
  render();
  try {
    const response = await fetch("examples/guild-receipts.json");
    if (!response.ok) throw Error();
    sdk = await response.json();
  } catch {
    offline = true;
  } finally {
    loading = false;
    render();
  }
}
function render(focus = "") {
  const desk = d();
  dom("cover-job").textContent = desk.problem;
  dom("cover-concept").textContent = desk.concept;
  root.innerHTML =
    '<p class="eyebrow">' +
    desk.rank +
    " · " +
    desk.place +
    '</p><h2 id="commission" tabindex="-1">' +
    desk.title +
    '</h2><p class="goal"><strong>You’ll learn</strong> · ' +
    desk.concept +
    '.</p><p class="goal"><b>Your job.</b> ' +
    desk.goal +
    '</p><p class="goal"><b>Why it matters.</b> ' +
    desk.problem +
    '</p><details class="sample" open><summary>Worked example</summary><p>' +
    desk.example +
    '</p></details><ol class="flow" aria-label="How the agent works">' +
    desk.recipe
      .split(" → ")
      .map((step) => "<li>" + esc(step) + "</li>")
      .join("") +
    "</ol>" +
    (s.phase === "sealed"
      ? passed()
      : s.phase === "visit"
        ? blind()
        : exercise()) +
    '<p id="message" role="status" tabindex="-1">' +
    esc(message) +
    '</p><div class="actions" id="sdk-ledger">' +
    methods() +
    "</div>";
  album();
  if (focus) root.querySelector(focus)?.focus();
  glow = false;
}
function changeDesk() {
  const next = stringChoice(location.hash.slice(1), ids, id);
  if (next === id) return;
  id = next;
  s = restore(id);
  message = "";
  opening = false;
  render("#commission");
}
window.addEventListener("hashchange", changeDesk);
root.addEventListener("change", (e) => {
  message = "";
  if (e.target.id === "probe") {
    s.probe = e.target.value;
    s.shown = false;
  }
  if (e.target.id === "agent") {
    s.agent = Number(e.target.value);
    s.shown = false;
  }
  if (e.target.id === "judge") {
    s.judge = e.target.value;
    s.tested = false;
  }
  if (e.target.id === "native") pair = Number(e.target.value);
  store();
  render("#" + e.target.id);
});
root.addEventListener("click", (e) => {
  const a = e.target.closest("button")?.dataset.a;
  if (!a) return;
  let focus = "#message";
  message = "";
  if (a === "sdk") {
    loadSDK();
    return;
  }
  if (a === "again") {
    s = fresh();
    store();
    render("#commission");
    return;
  }
  if (s.phase === "work") {
    if (a === "bell") {
      s.shown = true;
      glow = true;
      message =
        "Run recorded. Compare the observed result with the job requirement.";
      focus = '[data-a="bell"]';
    }
    if (a === "pin" || a.startsWith("remove-")) {
      const p = a === "pin" ? s.probe : a.slice(7),
        limit = d().agents.length - d().good;
      if (s.probes.includes(p)) {
        s.probes = s.probes.filter((x) => x !== p);
        s.tested = false;
        message = "Lantern untied.";
      } else if (s.probes.length >= limit)
        message = "All lanterns are tied. Untie a trial before adding another.";
      else if (p !== "base") {
        s.probes.push(p);
        s.tested = false;
        message = pname(p) + " added.";
      }
    }
    if (a === "race") {
      s.tested = true;
      glow = true;
      focus = "#score";
    }
    if (a.startsWith("runner-")) {
      s.agent = Number(a.slice(7));
      const r = inspect(id, 0, s.probes, s.judge).rows[s.agent];
      s.probe = r.fails[0] || s.probes[0] || "base";
      s.shown = true;
      glow = true;
      focus = "#agent";
    }
    if (a === "freeze" && inspect(id, 0, s.probes, s.judge).pass) {
      s.phase = "visit";
      s.visit = 0;
      s.verdict = null;
      s.inspection = null;
      focus = "#gate";
    }
  } else if (s.phase === "visit") {
    if (a.startsWith("inspect-")) {
      s.inspection = a.slice(8);
      focus = '[data-a="' + a + '"]';
    }
    if (a === "accept" || a === "refuse") {
      const v = visitor(id, s.visit);
      if (s.inspection !== "steps" && s.inspection !== "outcome")
        message =
          s.inspection === "note"
            ? "Every helper wrote that note. Open the tool trace or inspect the result before signing."
            : "Open an observation before signing the gate.";
      else {
        s.verdict = a === "accept";
        s.evidence[s.visit] = s.inspection;
        message =
          s.verdict === v.accept
            ? "Your judgment matches the recorded result."
            : "Check the requested state against what the passenger, shelf, grove or guest actually received.";
      }
    }
    if (a === "visitor-next" && s.verdict === visitor(id, s.visit).accept) {
      if (s.visit === 0) {
        s.visit = 1;
        s.verdict = null;
        s.inspection = null;
        focus = "#gate";
      } else {
        write("stamp/" + id, {
          v: 1,
          judge: s.judge,
          probes: s.probes.slice(),
          evidence: s.evidence.slice(),
        });
        s.phase = "sealed";
        focus = "#commission";
      }
    }
  }
  store();
  render(focus);
});
dom("export").onclick = () => {
  const parts = [
    "# My Pawprint Bridge Guild field notes",
    "",
    "Practice inside Miko Learning Town. These notes describe the simulated cases I completed.",
    "",
  ];
  for (const i of ids) {
    const rec = seal(i);
    if (rec?.v !== 1) continue;
    const desk = desks[i];
    parts.push(
      "## " + desk.rank + " · " + desk.title,
      "",
      desk.goal,
      "",
      "Trials: " +
        validProbes(i, rec.probes)
          .map((p) => desk.probes[p])
          .join(", ") +
        ".",
      "Grader: " + desk.lens + ".",
      "",
    );
    for (let n = 0; n < 2; n++) {
      const v = visitor(i, n);
      parts.push(
        "- " +
          describe(i, v.world, v.probe) +
          " Observed: " +
          v.seen.effect +
          (rec.evidence?.[n]
            ? ". Evidence opened: " +
              (rec.evidence[n] === "steps" ? "tool trace" : "receiver result")
            : "") +
          ". Decision: " +
          (v.accept ? "stamp" : "raise the alarm") +
          ".",
      );
    }
    parts.push(
      "",
      "Play the commission: https://michi-koko-ai.github.io/miko-learning-town/guild.html#" +
        i,
      "",
    );
  }
  parts.push(
    "Research and worked examples: https://michi-koko-ai.github.io/miko-learning-town/field-note-86.html",
  );
  const url = URL.createObjectURL(
      new Blob([parts.join("\n") + "\n"], {
        type: "text/markdown;charset=utf-8",
      }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "miko-bridge-field-notes.md";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
render();
