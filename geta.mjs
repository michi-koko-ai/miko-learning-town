import {
  floors,
  charmNames,
  strategies,
  start,
  observe,
  wind,
  interrupt,
  ticket,
  step,
  ring,
  score,
  gamma,
  backed,
} from "./examples/geta-options.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-geta-v1";
const aims = [
  "Identify the initiation set. Cedar March can start once Koko holds the entry pass. Watch one skill carry her several stones, then ring the bell yourself.",
  "Design a closed-loop skill. The weather signal appears at stone 2. Choose a charm and see which primitive move its rule picks after the flood is visible.",
  "Interrupt a running option. The drum sprite lends only Cedar March and Dry Stones. Read the fork sign, return control to Michi, then light the two side lamps and reach the bell.",
  "Evaluate three controllers on the same routes. Choose one that rings all eight bells with one skill selection per order, and account for every step inside the skill.",
];
function load() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
const saved = load();
const tapes = floors.map((_, i) =>
  Array.isArray(saved.tapes?.[i])
    ? saved.tapes[i].filter((a) => typeof a === "string").slice(0, 120)
    : [],
);
const finishTapes = floors.map((world, i) => {
  for (const candidate of [saved.finishTapes?.[i], tapes[i]]) {
    if (!Array.isArray(candidate)) continue;
    const actions = candidate
      .filter((c) => typeof c === "string")
      .slice(0, 120);
    if (
      actions.reduce((s, c) => apply(s, c, i), start(world)).status ===
      "delivered"
    )
      return actions;
  }
  return [];
});
const seals = new Set(finishTapes.flatMap((t, i) => (t.length ? [i] : [])));
const seen = new Set(
  Array.isArray(saved.trials)
    ? saved.trials.filter((v) => Object.hasOwn(strategies, v))
    : [],
);
let level =
  location.hash === "#ledger"
    ? 3
    : Number.isInteger(saved.level)
      ? Math.max(0, Math.min(saved.level, 3))
      : 0;
let strategy = Object.hasOwn(strategies, saved.strategy)
    ? saved.strategy
    : "commit",
  verdict = saved.verdict === true && seen.has("reader"),
  note = "";
if (
  seals.size === 3 &&
  saved.seals?.includes?.(3) &&
  verdict &&
  seen.size === 3
)
  seals.add(3);
let canSave = true;
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        tapes,
        finishTapes,
        seals: [...seals],
        level,
        trials: [...seen],
        strategy,
        verdict,
      }),
    );
  } catch {
    canSave = false;
  }
}
function apply(s, cmd, i) {
  if (cmd === "pass") return ticket(s);
  if (cmd === "wind-straight") return wind(s, "straight");
  if (cmd === "wind-reactive" && i === 1) return wind(s, "reactive");
  if (cmd === "wind-bypass" && i === 2) return wind(s, "bypass");
  if (cmd === "interrupt" && i === 2) return interrupt(s);
  if (cmd === "step") return step(s);
  if (cmd === "ring") return ring(s);
  return s;
}
const replay = (i) =>
  tapes[i].reduce((s, c) => apply(s, c, i), start(floors[i]));
const btn = (id, label, disabled = false) =>
  '<button type="button" data-do="' +
  id +
  '"' +
  (disabled ? " disabled" : "") +
  ">" +
  label +
  "</button>";
const n3 = (n) => n.toFixed(3);
function tile(s, x, y) {
  const path = y === 0 || (x >= 2 && x <= 4);
  const here = x === s.x && y === s.y;
  const light = y === 1 && s.lamps.includes(x);
  const symbol = !path
    ? "≈"
    : y === 0 && x === 0
      ? "門"
      : y === 0 && x === s.world.end
        ? "🔔"
        : y === 1 && x >= 3
          ? "🏮"
          : x === 2 && y === 0
            ? "⚑"
            : x === 3 && y === 0 && observe(s).signal === "flood"
              ? "🌊"
              : "·";
  return (
    '<span aria-hidden="true" class="cell ' +
    (!path ? "water " : "") +
    (here ? "here " : "") +
    (light ? "lit" : "") +
    '">' +
    symbol +
    (here ? '<i class="cat-token"></i>' : "") +
    "</span>"
  );
}
function stateLine(s) {
  if (s.status === "camp")
    return "The rain sprite sent the sandals back to camp.";
  if (s.status === "delivered")
    return "Bell delivered · signed at stone " + s.x + ".";
  if (s.active) return charmNames[s.active.charm] + " is in control.";
  if (s.x === s.world.end)
    return "The charm stopped at the bell. Koko has the next decision.";
  if (!s.pass) return "The gatekeeper is holding Koko’s entry pass.";
  return "Michi has control. Choose the next skill.";
}
function map(s) {
  let cells = "";
  for (const y of [1, 0])
    for (let x = 0; x <= s.world.end; x++) cells += tile(s, x, y);
  const signal = observe(s).signal;
  const weather =
    signal === "hidden"
      ? "Out of sight until stone 2"
      : signal === "flood"
        ? "Flood at stone 3"
        : "Main stones are dry";
  const guardian = s.world.ward
    ? '<div class="guardian"><i aria-hidden="true"></i><div><b>Rain drum sprite</b><br>' +
      (s.lamps.length === 2
        ? "Both lanterns glow. The shield is down."
        : "Shield · " + (2 - s.lamps.length) + " / 2 knots remain.") +
      "</div></div>"
    : "";
  return (
    '<section class="board" id="board" tabindex="0" aria-label="Dungeon board. Press Space to take one skill step."><h3>' +
    stateLine(s) +
    '</h3><div class="grid" style="--cols:' +
    (s.world.end + 1) +
    '">' +
    cells +
    "</div>" +
    guardian +
    '<p class="map-caption">Koko · stone ' +
    s.x +
    " of " +
    s.world.end +
    " · " +
    (s.y ? "upper path" : "main path") +
    '</p><p class="statusline">Weather sign · ' +
    weather +
    "<br>Hearts · " +
    s.hearts +
    " / 3 · Lanterns · " +
    s.lamps.length +
    " / 2</p><small>⚑ Fork at 2 · 🏮 Upper lamps · 🔔 Bell at the far door</small></section>"
  );
}
function tip(s) {
  if (s.status === "camp")
    return "Each blocked east step cost one heart. Retry at camp and change what happens at the fork.";
  if (s.status === "delivered")
    return "A signed bell closes the whole errand. The last skill returned control one decision earlier.";
  if (s.x === s.world.end && !s.y && !s.active)
    return "The stop rule fired on arrival. Ringing the bell is a separate action for the controller.";
  if (!s.pass)
    return "Try winding the charm without a pass, then take the pass and wind it again.";
  if (level === 2 && s.x === 2 && s.y === 0)
    return s.active
      ? "Koko can see the flood. Interrupt Cedar March here before it takes another east step."
      : "The fork is in the start set for Dry Stones. Wind the side-path charm.";
  if (level === 1 && s.x === 2 && s.y === 0 && s.active)
    return "The weather is now visible. Predict the next step. Cedar March goes east. Weather Reader goes up when the sign reads flood.";
  return s.active
    ? "Take one footstep. Each step advances the world while the same skill remains in control."
    : "Wind a charm. Choosing one uses a controller decision.";
}
function trace(s) {
  const ticks = s.ticks.map(
    (t, i) =>
      "<li>" +
      String(i + 1) +
      " · " +
      t.action +
      " → stone " +
      t.x +
      " " +
      (t.y ? "upper" : "main") +
      " · reward " +
      t.reward +
      (t.blocked ? " · blocked" : "") +
      "</li>",
  );
  const parts = s.segments.map(
    (seg) =>
      charmNames[seg.charm] + " · " + seg.reason + " · " + seg.k + " steps",
  );
  return (
    '<details class="record"><summary>Open the runtime record · ' +
    s.ticks.length +
    " primitive actions</summary><p>" +
    (parts.join(" / ") || "No skill has returned control yet.") +
    "</p><ol>" +
    ticks.join("") +
    "</ol></details>"
  );
}
function chamber() {
  const s = replay(level);
  let controls = "";
  if (s.status === "camp") controls = btn("retry", "Retry this floor");
  else if (s.status === "delivered")
    controls =
      btn("next", "Descend to the next floor →") +
      btn("retry", "Replay this floor");
  else {
    if (!s.pass) controls += btn("pass", "Take entry pass");
    if (!s.active && !(s.x === s.world.end && !s.y)) {
      controls += btn("wind-straight", "Wind Cedar March");
      if (level === 1) controls += btn("wind-reactive", "Wind Weather Reader");
      if (level === 2) controls += btn("wind-bypass", "Wind Dry Stones");
    }
    if (s.active) {
      controls += btn("step", "Take one footstep");
      if (level === 2)
        controls += btn(
          "interrupt",
          "Interrupt charm",
          s.ticks.length === s.active.offset,
        );
    }
    if (s.x === s.world.end && !s.y && !s.active)
      controls += btn("ring", "Ring the bell");
    if (s.ticks.length) controls += btn("retry", "Return to camp");
  }
  const skill =
    level === 0
      ? "Cedar March · requires pass → walk east → stop at bell"
      : level === 1
        ? "Weather Reader · requires pass → read sign on each step → take upper path if flooded → stop at bell"
        : "Dry Stones · requires pass and the fork → go up, cross, come down → stop at bell";
  $("game").innerHTML =
    '<div class="stage">' +
    map(s) +
    '<section class="sheet"><h3>Michi’s move</h3><p id="hint">' +
    tip(s) +
    '</p><div class="controls">' +
    controls +
    '</div><p class="flow-note">' +
    skill +
    "</p><p><b>Outside town</b> " +
    [
      "A support agent starts an order lookup only after receiving the order ID. Returning a record lets the controller choose what to tell the customer.",
      "A file-reading skill can select another page from a continuation token. The next read depends on the last response.",
      "A data import encounters a changed file format. Its supervisor can stop the current parser and choose one that accepts the new format.",
    ][level] +
    "</p></section></div>" +
    trace(s);
}
function study() {
  const r = seen.has(strategy) ? score(strategy) : null;
  const results = r
    ? '<div class="audit" id="results"><b>' +
      r.delivered +
      " / 8 bells · " +
      r.decisions +
      " skill selections · " +
      r.moves +
      " primitive moves</b><details><summary>Inspect eight crossings</summary><table><thead><tr><th>Stones</th><th>Water</th><th>Outcome</th><th>Skills / steps</th></tr></thead><tbody>" +
      r.rows
        .map(
          (z) =>
            "<tr><td>" +
            z.end +
            "</td><td>" +
            (z.wet ? "Flood" : "Dry") +
            "</td><td>" +
            z.status +
            "</td><td>" +
            z.decisions +
            " / " +
            z.moves +
            "</td></tr>",
        )
        .join("") +
      "</tbody></table></details></div>"
    : "";
  const earned = seals.size === 4;
  return (
    '<div class="sheet"><h3>Moonbell examiner</h3><p>Four corridor lengths × two weather conditions. The examiner allows <b>one skill selection per order</b>. A bump costs a heart and a primitive move. A selection takes no primitive time.</p><label>Run a controller <select id="strategy">' +
    Object.entries(strategies)
      .map(
        ([id, name]) =>
          '<option value="' +
          id +
          '"' +
          (strategy === id ? " selected" : "") +
          ">" +
          name +
          "</option>",
      )
      .join("") +
    "</select></label> " +
    btn("race", "Race eight corridors") +
    results +
    '<p id="trials">Trials · ' +
    Object.entries(strategies)
      .map(([id, name]) => (seen.has(id) ? "✓ " : "○ ") + name)
      .join(" · ") +
    "</p>" +
    btn("nominate", "Nominate this controller") +
    '<p class="flow-note">' +
    (verdict
      ? "Qualified · Weather Reader delivered eight bells in eight selections."
      : "Compare all three before awarding the contract.") +
    '</p><h3>Price the wet four-stone journey</h3><p>At launch, the upper route takes six steps. Each pays −1. On arrival the bell is worth 16. Each tick discounts later value by 0.8. Start at 16 and work backwards, applying <b>−1 + 0.8 × next value</b> once per footstep.</p><div class="controls">' +
    btn("whole", "11.800 · discount one decision") +
    btn("none", "10.000 · subtract six steps") +
    btn(
      "duration",
      n3(backed(Array(6).fill(-1), 16)) + " · discount six moves",
    ) +
    "</div><p><b>Outside town</b> A batch tool may make six service reads before returning. One top-level call can still consume six units of time or cost.</p></div>" +
    (earned
      ? '<section class="reward" id="reward"><h3>Wind-up courier crest ✿</h3><img src="assets/geta-dungeon.webp" alt="Michi and Koko with the clockwork sandals beyond the rain stream."><p>Three signed bells and one audited contract. Your receipt includes the actual steps, skill boundaries and eight matched routes.</p><a download="wind-up-geta-crest.webp" href="assets/geta-dungeon.webp">Save the crest postcard</a> · ' +
        btn("export", "Save my audit") +
        ' · <a download href="examples/geta-options.mjs">Download the simulator</a></section>'
      : "")
  );
}
function render(focus) {
  $("levels").innerHTML = [...floors.map((f) => f.title), "Moonbell ledger"]
    .map(
      (name, i) =>
        '<button data-do="level-' +
        i +
        '" aria-pressed="' +
        (level === i) +
        '"' +
        (i > 0 && i < 3 && !seals.has(i - 1) ? " disabled" : "") +
        ">" +
        (seals.has(i) ? "✿ " : "") +
        ["Gate", "Rain stair", "Drum sprite", "Moon ledger"][i] +
        "</button>",
    )
    .join("");
  $("rank").textContent =
    level === 3
      ? "Expert · Floor 4"
      : floors[level].rank + " · Floor " + (level + 1);
  $("floor").textContent =
    level === 3 ? "The Moonbell ledger" : floors[level].title;
  $("seals").textContent = seals.size + " / 4 crest petals";
  $("aim").textContent = aims[level];
  if (level === 3) $("game").innerHTML = study();
  else chamber();
  $("message").textContent =
    note ||
    (!canSave
      ? "The browser could not save. Your floor is available in this tab."
      : level === 3
        ? "Compare the same eight corridors under each controller."
        : stateLine(replay(level)));
  if (focus) {
    const el =
      document.querySelector('[data-do="' + focus + '"]:not(:disabled)') ||
      $("board") ||
      $("floor");
    el.tabIndex = el.tagName === "BUTTON" ? 0 : -1;
    el.focus({ preventScroll: true });
  }
}
function routeForLevel() {
  const url = new URL(location.href);
  url.hash = level === 3 ? "ledger" : "gate";
  history.replaceState(history.state, "", url);
  window.dispatchEvent(new Event("hashchange"));
}
function play(cmd) {
  if (cmd.startsWith("level-")) {
    level = Number(cmd.slice(6));
    routeForLevel();
    note = "";
    save();
    render(cmd);
    return;
  }
  if (cmd === "export") {
    const data = {
      floors: floors.map((world, i) =>
        finishTapes[i].reduce((s, c) => apply(s, c, i), start(world)),
      ),
      trials: [...seen].map(score),
      discount: gamma,
      qualified: "reader",
    };
    const u = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = u;
    a.download = "moonbell-audit.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
    return;
  }
  if (level === 3) {
    if (cmd === "race") {
      seen.add(strategy);
      note = "Eight matched corridors completed.";
    }
    if (cmd === "nominate") {
      if (seen.size < 3)
        note = "Run all three controllers on the same orders first.";
      else if (strategy !== "reader")
        note =
          strategy === "switch"
            ? "The switcher delivers all eight but spends twelve selections."
            : "Cedar March gets caught in four floods.";
      else {
        verdict = true;
        note =
          "Weather Reader gets the contract. Its internal branching fits the selection budget.";
      }
    }
    if (["whole", "none", "duration"].includes(cmd)) {
      if (cmd !== "duration")
        note =
          cmd === "whole"
            ? "That counts one controller decision. Six primitive rewards and six time discounts are due."
            : "The six movement costs and the bell arrive at different times. Discount them separately.";
      else if (!verdict)
        note =
          "The duration calculation is correct. Nominate an eligible controller to finish the ledger.";
      else if (![0, 1, 2].every((i) => seals.has(i)))
        note =
          "The calculation is correct. Ring the first three dungeon bells to earn the crest.";
      else {
        seals.add(3);
        note =
          "Ledger signed · six-step return " +
          n3(backed(Array(6).fill(-1), 16)) +
          ". The courier crest is yours.";
      }
    }
  } else if (cmd === "retry") {
    tapes[level] = [];
    note = "Campfire lit. This floor is ready for a fresh run.";
  } else if (cmd === "next") {
    level = Math.min(3, level + 1);
    routeForLevel();
    note = "";
  } else {
    const s = replay(level),
      n = apply(s, cmd, level);
    if (n === s) {
      note = cmd.startsWith("wind-")
        ? s.pass
          ? "Dry Stones starts only at the fork on stone 2."
          : "The harness held the charm. Take the entry pass first."
        : "This action cannot run from the current state.";
    } else {
      tapes[level].push(cmd);
      if (n.status === "delivered") {
        if (!finishTapes[level].length) finishTapes[level] = [...tapes[level]];
        seals.add(level);
        note =
          "Signed bell · " +
          floors[level].title +
          ". You earned a crest petal.";
      } else if (cmd === "interrupt")
        note =
          "Michi took control after " +
          n.segments.at(-1).k +
          " primitive steps. The old charm has stopped.";
      else if (cmd === "step") {
        const t = n.ticks.at(-1);
        note = t.blocked
          ? "Splash! The main path is flooded. One heart lost."
          : !n.active
            ? "The option terminated naturally at the bell. The errand still needs a ring."
            : "The charm chose " +
              t.action +
              ". Koko reached stone " +
              n.x +
              (n.y ? " on the upper path." : " on the main path.");
      } else
        note =
          cmd === "pass"
            ? "Entry pass collected. The start rule now accepts Cedar March."
            : charmNames[n.active.charm] +
              " started. Its internal policy now chooses each footstep.";
    }
  }
  save();
  render(cmd);
}
$("chamber").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-do]");
  if (b && !b.disabled) play(b.dataset.do);
});
$("chamber").addEventListener("change", (e) => {
  if (e.target.id === "strategy") {
    strategy = e.target.value;
    note = "";
    save();
    render();
    $("strategy").focus({ preventScroll: true });
  }
});
$("chamber").addEventListener("keydown", (e) => {
  if (e.key === " " && e.target.id === "board" && !e.repeat) {
    e.preventDefault();
    if (replay(level).active) play("step");
  }
});
$("play").addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  $("chamber").scrollIntoView({ block: "start" });
  $("chamber").focus({ preventScroll: true });
});
render();
if (location.hash === "#ledger")
  requestAnimationFrame(() => $("chamber").scrollIntoView({ block: "start" }));
