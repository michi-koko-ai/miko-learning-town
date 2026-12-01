import {
  moves,
  mentor,
  practice,
  mirror,
  lanterns,
  fields,
  any,
  initial,
  advance,
  recordSkill,
  pair,
  score,
} from "./echoden-engine.mjs";

const key = "miko-echo-den-v1";
const floorNames = [
  "Teach",
  "Twin trials",
  "Fit the seal",
  "Mirror boss",
  "Lantern exam",
];
const empty = () => ({
  floor: 0,
  lesson: [],
  skill: null,
  index: 0,
  beat: 0,
  marked: false,
  gate: { ...any },
  probe: 0,
  fog: 2,
  fogTried: false,
  trial: false,
  exam: false,
  solved: false,
  earned: false,
});
function restore() {
  const s = empty();
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (
      !saved ||
      !Number.isInteger(saved.floor) ||
      saved.floor < 0 ||
      saved.floor > 4
    )
      return s;
    if (Array.isArray(saved.lesson))
      s.lesson = saved.lesson
        .slice(0, 2)
        .filter((a) => Object.hasOwn(moves, a));
    const trained = demonstration(s.lesson);
    s.skill = saved.skill && recordSkill(trained);
    if (!s.skill && saved.floor > 0) return empty();
    s.floor = saved.floor;
    if ([1, 2, 3, 4].includes(saved.fog)) s.fog = saved.fog;
    for (const [k, values] of Object.entries(fields))
      if (values.includes(saved.gate?.[k])) s.gate[k] = saved.gate[k];
    for (const [k, max] of [
      ["index", 3],
      ["beat", 3],
      ["probe", 2],
    ])
      if (Number.isInteger(saved[k]))
        s[k] = Math.max(0, Math.min(saved[k], max));
    for (const k of ["marked", "trial", "exam", "solved", "earned", "fogTried"])
      s[k] = saved[k] === true;
  } catch {}
  return s;
}
function demonstration(actions) {
  return actions.reduce((s, a) => advance(mentor, s, a), initial(mentor));
}
const s = restore();
let note = "";
function persist() {
  try {
    if (JSON.parse(localStorage.getItem(key))?.earned === true) s.earned = true;
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    document.getElementById("save-status").textContent =
      "This tab can play, but progress could not be saved on this device.";
  }
}
const board = document.getElementById("board");
const btn = (action, label, style = "") =>
  '<button type="button" data-do="' +
  action +
  '" class="' +
  style +
  '">' +
  label +
  "</button>";
function signals(r) {
  return (
    r.coat + " coat · " + r.crest + " crest · " + r.echo.toLowerCase() + " echo"
  );
}
function arena(r, tag, result = "", beat = null) {
  return (
    '<div class="arena"><div class="nameplate"><small>' +
    tag +
    "</small><b>" +
    r.name +
    '</b></div><div class="beats">' +
    (beat === null ? r.beats + " beats" : "Beat " + beat + " of " + r.beats) +
    '</div><i class="kitten michi"></i><i class="kitten koko"></i><img class="spirit" src="assets/foe-' +
    r.foe +
    '.webp" alt="' +
    r.name +
    ", a little " +
    r.foe +
    ' spirit"><div class="clues">' +
    signals(r) +
    "</div>" +
    (result ? '<div class="effect">' + result + "</div>" : "") +
    "</div>"
  );
}
function strip(parts) {
  return (
    '<ol class="flow">' +
    parts.map((t) => "<li>" + t + "</li>").join("") +
    "</ol>"
  );
}
function heading(n, title, goal) {
  return (
    '<div class="floor-title"><p class="overline">Floor ' +
    (n + 1) +
    ' of 5</p><h2 tabindex="-1" id="floor-title">' +
    title +
    "</h2><p>" +
    goal +
    "</p></div>"
  );
}
const status = {
  playing: "In play",
  settled: "Lantern open",
  startled: "Spirit startled",
  timeout: "Time ran out",
};
function events(r, n) {
  return r.events
    .slice(0, n)
    .map(
      (e) =>
        "<li><b>" +
        moves[e.action] +
        "</b><small>" +
        e.effect +
        "</small></li>",
    )
    .join("");
}
function tracks(p, n) {
  return (
    '<div class="tracks">' +
    [
      ["Empty book", p.off],
      ["Skill book", p.on],
    ]
      .map(
        ([name, r]) =>
          "<section><h3>" +
          name +
          "</h3><p>" +
          (r.recalled ? "Play the saved charm" : "Ask the keeper") +
          "</p><ol>" +
          events(r, n) +
          '</ol><b class="verdict">' +
          (n >= r.events.length
            ? status[r.status]
            : "Waiting for the next beat") +
          "</b></section>",
      )
      .join("") +
    "</div>"
  );
}
function teach() {
  const r = demonstration(s.lesson);
  return (
    heading(
      0,
      "Teach the first charm",
      "Procedural memory stores how to do something. Teach Koko a tiny program she can repeat by playing the two moves on Kinako’s paw score.",
    ) +
    arena(
      mentor,
      "Michi’s demonstration",
      r.status === "settled"
        ? "✧ Lantern open"
        : r.status === "startled"
          ? "Poof!"
          : r.position
            ? "♪ First note"
            : "",
    ) +
    '<div class="card"><h3>Kinako’s paw score</h3>' +
    strip(["Wind the bell", "Ring softly", "Lantern opens"]) +
    '<p class="dialogue">“Keep the moves that opened the lantern. I want to play them myself!” <b>— Koko</b></p>' +
    (r.events.length ? '<ol class="receipt">' + events(r, 2) + "</ol>" : "") +
    '<div class="actions">' +
    (r.status === "playing"
      ? ["wind", "ring", "pour", "offer"]
          .map((a) => btn("play-" + a, moves[a]))
          .join("")
      : r.status === "settled"
        ? btn("save", "Tie the charm into Koko’s book →", "primary")
        : btn("retry", "Try the score again", "primary")) +
    "</div></div>"
  );
}
function twins() {
  const p = pair(practice[s.index], s.skill, any);
  const last = Math.max(p.off.events.length, p.on.events.length);
  return (
    heading(
      1,
      "Walk the twin corridors",
      "Try a paired test. Michi asks the keeper. Koko plays your charm. Turning one feature off is called an ablation. Both cats face the same spirit with the same beat limit.",
    ) +
    arena(
      p.room,
      "Practice " + (s.index + 1) + " / " + practice.length,
      s.marked
        ? p.change
        : s.beat
          ? "♪ " +
            moves[p.on.events[Math.min(s.beat, p.on.events.length) - 1].action]
          : "",
      s.beat,
    ) +
    '<div class="card"><p><b>Which door does the charm change?</b> The keeper charges one beat to reveal the two moves. Recalling a skill costs zero beats here. Each move takes one.</p>' +
    '<details class="skill-slip"><summary>Peek in Koko’s skill book</summary><p>Learned at ' +
    s.skill.source +
    "’s lantern.</p>" +
    strip(s.skill.actions.map((a) => moves[a])) +
    "</details>" +
    tracks(p, s.beat) +
    '<div class="actions">' +
    (s.beat < last
      ? btn("beat", "Play beat " + (s.beat + 1), "primary")
      : s.marked
        ? btn(
            "next-room",
            s.index === 3
              ? "Compare all four rooms →"
              : "Walk to the next spirit →",
            "primary",
          )
        : ["Rescue", "Setback", "Tie"]
            .map((x) => btn("mark-" + x, x))
            .join("")) +
    "</div>" +
    (s.beat >= last && !s.marked
      ? "<p>Rescue means only the skill book opened the door. A setback is negative transfer. What the agent remembered made it perform worse. Only the empty book opened the door. Tie means the outcome stayed the same.</p>"
      : "") +
    "</div>"
  );
}
function table(report) {
  return (
    '<div class="results"><p><strong>Empty book ' +
    report.off +
    "/" +
    report.pairs.length +
    "</strong> · <strong>Skill book " +
    report.on +
    "/" +
    report.pairs.length +
    "</strong></p><p>" +
    report.rescues +
    " rescued · " +
    report.setbacks +
    " set back</p>" +
    report.pairs
      .map(
        (p) =>
          "<details><summary><b>" +
          p.room.name +
          "</b><span>" +
          p.change +
          "</span></summary><p>" +
          signals(p.room) +
          " · " +
          p.room.beats +
          " beats</p>" +
          tracks(p, 3) +
          "</details>",
      )
      .join("") +
    "</div>"
  );
}
function selectors(keys) {
  return (
    '<div class="selectors">' +
    keys
      .map(
        (k) =>
          "<label>" +
          k +
          '<select data-field="' +
          k +
          '">' +
          ["Any", ...fields[k]]
            .map(
              (v) =>
                "<option" +
                (s.gate[k] === v ? " selected" : "") +
                ">" +
                v +
                "</option>",
            )
            .join("") +
          "</select></label>",
      )
      .join("") +
    "</div>"
  );
}
function craft() {
  const report = score(practice, s.skill, s.gate);
  return (
    heading(
      2,
      "Stitch a retrieval seal",
      "Choose which clues must match before Koko reuses the charm. Otherwise she asks the keeper. Keep both rescues and remove both setbacks.",
    ) +
    '<div class="card"><h3>The four practice rooms</h3><p>Replaying the charm everywhere opened two doors, the same total as the empty book. Open each receipt to see which spirits traded places.</p>' +
    table(score(practice, s.skill, any)) +
    "</div>" +
    '<div class="card"><h3>Reuse Kinako’s charm when these clues match</h3>' +
    selectors(["coat", "crest"]) +
    strip(["Read the clues", "Match? Play charm", "Otherwise ask"]) +
    btn("try-gate", "Test my seal", "primary") +
    (s.trial ? table(report) : "") +
    (s.trial && report.rescues === 2 && report.setbacks === 0
      ? btn("meet-boss", "Climb to the Gilded Moth →", "primary")
      : "") +
    "</div>"
  );
}
function boss() {
  const p = pair(mirror, s.skill, s.gate);
  return (
    heading(
      3,
      "Face the Gilded Moth",
      "The boss borrowed a Sun crest. Try your practice seal here, inspect both runs, then decide which extra clue should limit recall.",
    ) +
    arena(
      mirror,
      "Mirror chamber",
      s.probe === 2 ? "✧ Mirror seal earned" : "",
    ) +
    '<div class="card"><h3>The crest on loan</h3><p>In the courtyard, real Sun bells gave a clear echo. The crest on this visitor rings hollow. Listen before choosing what to remember.</p>' +
    (s.probe
      ? "<details open><summary>What the first seal did</summary>" +
        tracks(pair(mirror, s.skill, { ...s.gate, echo: "Any" }), 3) +
        "</details><h3>Retune the seal</h3>" +
        selectors(["echo"]) +
        btn("test-boss", "Try the retuned seal", "primary")
      : btn("face", "Play both boss attempts", "primary")) +
    (s.probe === 2
      ? tracks(p, 3) +
        btn("climb", "Take the seal to five new spirits →", "primary")
      : "") +
    "</div>"
  );
}
function exam() {
  const report = score(lanterns, s.skill, s.gate);
  const last = lanterns.at(-1);
  const recheck = pair({ ...last, beats: s.fog }, s.skill, s.gate);
  if (!s.exam)
    return (
      heading(
        4,
        "Light the five exam lanterns",
        "A held-out test uses cases you did not use to choose the rule. Your seal is fixed. Predict which book will open more doors for five new spirits, then ring the exam bell.",
      ) +
      arena(lanterns[4], "Final chamber") +
      '<div class="card"><h3>Your sealed skill book</h3>' +
      strip(["Kinako’s two moves", "Sun crest + clear echo", "Otherwise ask"]) +
      btn("examine", "Ring the exam bell", "primary") +
      "</div>"
    );
  return (
    heading(
      4,
      s.solved ? "The Echo Keeper’s charm" : "Read the last receipt",
      s.solved
        ? "Koko fastens your moon-bell charm to her scarf. Your seal rescued Yuki and protected Shiro. You even found time to help the Fog Dragon."
        : "Inspect the five new rooms. Then give the Fog Dragon the smallest beat limit that lets the keeper’s advice work.",
    ) +
    arena(lanterns[4], "Final chamber", s.solved ? "✧ Echo Keeper" : "") +
    '<div class="card"><h3>Five new spirits · rules locked</h3>' +
    table(report) +
    '<div class="fog-lab"><h3>Reopen the Fog Dragon’s door</h3><p>The five exam scores above are frozen. This extra attempt changes only the dragon’s beat limit. Find the smallest limit that works.</p>' +
    "<label>Beats allowed <select data-fog>" +
    [1, 2, 3, 4]
      .map(
        (n) =>
          "<option" + (s.fog === n ? " selected" : "") + ">" + n + "</option>",
      )
      .join("") +
    "</select></label> " +
    btn("fog", "Try the dragon again", "primary") +
    (s.fogTried ? tracks(recheck, s.fog) : "") +
    "</div>" +
    (s.solved
      ? '<div class="prize" tabindex="-1"><b>✧ Echo Keeper charm earned</b><p>The keeper needed one beat and the tea needed two. You changed the budget and opened Fog’s door. A real team could raise a timeout for a safe fallback, then measure its cost.</p><a href="field-note-84.html">Read Michi’s field letter →</a> · <a href="walk.html#at/echoden.html%23den">Return to town</a></div>' +
        btn("replay", "Practice again")
      : "") +
    "</div>"
  );
}
function render(focus) {
  document.getElementById("floors").innerHTML = floorNames
    .map(
      (name, i) =>
        "<li" +
        (i === s.floor ? ' aria-current="step"' : "") +
        ">" +
        name +
        "</li>",
    )
    .join("");
  board.innerHTML =
    [teach, twins, craft, boss, exam][s.floor]() +
    '<p id="message" tabindex="-1" role="status">' +
    note +
    "</p>";
  if (focus) {
    const el = typeof focus === "string" ? board.querySelector(focus) : null;
    (el || document.getElementById("floor-title")).focus({
      preventScroll: false,
    });
  }
  document.getElementById("begin").textContent = s.solved
    ? "Visit your lanterns ↓"
    : s.skill || s.lesson.length
      ? "Continue the adventure ↓"
      : "Enter the den ↓";
}
function progress(n) {
  s.floor = n;
  note = "";
  persist();
  render(true);
}
document.getElementById("begin").addEventListener("click", (e) => {
  e.preventDefault();
  document.getElementById("game").focus();
});
board.addEventListener("change", (e) => {
  if (e.target.matches("[data-fog]")) {
    s.fog = Number(e.target.value);
    s.fogTried = false;
    note = "";
    persist();
    render("[data-fog]");
    return;
  }
  const k = e.target.dataset.field;
  if (!Object.hasOwn(fields, k)) return;
  s.gate[k] = e.target.value;
  s.trial = false;
  if (s.floor === 3) s.probe = 1;
  note = "";
  persist();
  render('[data-field="' + k + '"]');
});
board.addEventListener("click", (e) => {
  const a = e.target.closest("button")?.dataset.do;
  if (!a) return;
  note = "";
  let focus = "#message";
  if (a.startsWith("play-")) {
    s.lesson.push(a.slice(5));
    const r = demonstration(s.lesson);
    note =
      r.status === "settled"
        ? "Both notes worked. Save the successful episode."
        : r.status === "startled"
          ? "Kinako is ready to rehearse again. Follow the paw score from left to right."
          : "The bell is wound. What comes next in the score?";
    focus =
      r.status === "settled"
        ? '[data-do="save"]'
        : r.status === "startled"
          ? '[data-do="retry"]'
          : '[data-do="play-ring"]';
  } else if (a === "retry") {
    s.lesson = [];
    focus = '[data-do="play-wind"]';
  } else if (a === "save") {
    s.skill = recordSkill(demonstration(s.lesson));
    return progress(1);
  } else if (a === "beat") {
    s.beat++;
    focus =
      s.beat >=
      Math.max(
        ...["off", "on"].map(
          (k) => pair(practice[s.index], s.skill, any)[k].events.length,
        ),
      )
        ? '[data-do="mark-Rescue"]'
        : '[data-do="beat"]';
  } else if (a.startsWith("mark-")) {
    const p = pair(practice[s.index], s.skill, any);
    s.marked = a.slice(5) === p.change;
    note = s.marked
      ? "Correct. " +
        p.room.name +
        " records a " +
        p.change.toLowerCase() +
        " in the field book."
      : "Read the two final states. Which book opened the lantern?";
    if (s.marked) focus = '[data-do="next-room"]';
  } else if (a === "next-room") {
    if (s.index === practice.length - 1) return progress(2);
    s.index++;
    s.beat = 0;
    s.marked = false;
    focus = true;
  } else if (a === "try-gate") {
    s.trial = true;
    const r = score(practice, s.skill, s.gate);
    note =
      r.rescues === 2 && r.setbacks === 0
        ? "Both rescues kept. The stair lantern is lit."
        : "Look at the crests on the two rescues. Can the seal include both and skip the setbacks?";
  } else if (a === "meet-boss") return progress(3);
  else if (a === "face") {
    s.probe = 1;
    note = "The old seal startled the moth. The keeper knew she takes tea.";
  } else if (a === "test-boss") {
    const held = pair(mirror, s.skill, s.gate),
      trained = score(practice, s.skill, s.gate);
    if (
      held.on.status === "settled" &&
      trained.rescues === 2 &&
      !trained.setbacks
    ) {
      s.probe = 2;
      note = "The keeper served moon tea. Both courtyard rescues still work.";
      focus = '[data-do="climb"]';
    } else
      note =
        "This seal still plays the bell for the hollow crest. Compare it with the clear echo on Kinako’s first bell.";
  } else if (a === "climb") return progress(4);
  else if (a === "examine") {
    s.exam = true;
    focus = true;
  } else if (a === "fog") {
    const room = { ...lanterns.at(-1), beats: s.fog };
    const replay = pair(room, s.skill, s.gate);
    s.fogTried = true;
    if (replay.off.status !== "settled")
      note =
        "The keeper charged one beat. Count the two moves left on the recipe and try again.";
    else if (replay.off.left > 0)
      note =
        "Both doors opened, with a beat to spare. Can you make the limit smaller?";
    else {
      s.earned = true;
      s.solved = true;
      focus = ".prize";
      note = "Both twins reached the dragon on the last beat.";
    }
  } else if (a === "replay") {
    const earned = s.earned;
    Object.assign(s, empty(), { earned });
    return progress(0);
  }
  persist();
  render(focus);
});
render();
