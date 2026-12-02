import {
  actions,
  names,
  states,
  kitchen,
  guestSeeds,
  scratch,
  copy,
  validChart,
  validWord,
  learnRecipe,
  walk,
  accepted,
  receipt,
  compare,
  report,
  probe,
  seals,
  validSeal,
} from "./examples/monaka.mjs";
const el = (id) => document.getElementById(id),
  all = (s) => [...document.querySelectorAll(s)];
const wordText = (w) =>
  w.length ? w.map((a) => names[a]).join(" → ") : "Empty history";
const rowNames = [
  "0 · Empty tray",
  "1 · Open shell",
  "2 · Filled shell",
  "3 · Finished wafer",
];
const titles = [
  "Wafer Moth’s last move",
  "Bean Fox’s covered trays",
  "Plum Crane’s scratched recipe",
];
const saveKey = "miko-monaka-v1",
  passKey = "miko-monaka-apron-v1";
function load() {
  try {
    return JSON.parse(localStorage.getItem(saveKey)) || {};
  } catch {
    return {};
  }
}
const saved = load();
let guest = Object.hasOwn(guestSeeds, saved.guest) ? saved.guest : "koko";
function restoreOrder(name) {
  const fresh = () => ({ start: "original", moves: [], receipts: [] });
  const raw = saved.orders?.[name];
  if (
    !raw ||
    !["original", "empty"].includes(raw.start) ||
    !validWord(raw.moves, 6)
  )
    return fresh();
  const past = raw.start === "empty" ? [] : [...guestSeeds[name]];
  const receipts = [];
  for (const a of raw.moves) {
    if (accepted(kitchen, past)) return fresh();
    past.push(a);
    receipts.push(receipt(past));
  }
  if (
    raw.receipts !== undefined &&
    (!Array.isArray(raw.receipts) ||
      raw.receipts.length !== receipts.length ||
      receipts.some((r, i) => r !== raw.receipts[i]))
  )
    return fresh();
  return { start: raw.start, moves: [...raw.moves], receipts };
}
let orders = { koko: restoreOrder("koko"), michi: restoreOrder("michi") },
  wins = seals(saved.wins),
  permanent = seals(saved.permanent);
if (permanent.length !== 3) permanent = [];
let level = Number.isInteger(saved.level)
  ? Math.min(Math.max(saved.level, 0), 2, wins.length)
  : 0;
let probeWord = validWord(saved.probeWord, 2) ? saved.probeWord : [];
let chart = validChart(saved.chart) ? copy(saved.chart) : copy(scratch),
  checked = null,
  trial = null;
if (
  saved.trial &&
  validChart(saved.trial.before) &&
  validWord(saved.trial.word, 16)
) {
  const comparison = compare(saved.trial.before);
  if (
    !comparison.equal &&
    comparison.word.join("/") === saved.trial.word.join("/")
  )
    trial = { before: copy(saved.trial.before), word: [...comparison.word] };
}
const histories = {
  filled: ["shell", "fill"],
  open: ["shell"],
  empty: [],
  served: ["shell", "fill", "press"],
};
let past =
    Object.hasOwn(histories, saved.past) || saved.past === "current"
      ? saved.past
      : "filled",
  budget = [1, 2, 3].includes(saved.budget) ? saved.budget : 2,
  recall = saved.recall === true,
  shift = null;
function save() {
  try {
    localStorage.setItem(
      saveKey,
      JSON.stringify({
        guest,
        orders,
        wins,
        permanent,
        level,
        probeWord,
        chart,
        trial,
        past,
        budget,
        recall,
        notebook,
      }),
    );
    localStorage.setItem(passKey, JSON.stringify(permanent.length === 3));
  } catch {}
}
function node(tag, value) {
  const n = document.createElement(tag);
  n.textContent = value;
  return n;
}
function fillFlow(id, items) {
  const parent = el(id);
  parent.replaceChildren(
    ...items.map(([name, detail]) => {
      const n = node(parent.tagName === "OL" ? "li" : "div", "");
      n.append(node("b", name), node("span", detail));
      return n;
    }),
  );
}
function text(id, value) {
  el(id).textContent = value;
}
function currentWord() {
  const { start, moves } = orders[guest];
  return [...(start === "empty" ? [] : guestSeeds[guest]), ...moves];
}
const exampleNotes = [
  "The goal is one finished wafer. An empty tray gives the planner no evidence that breakfast is ready.",
  "The tool placed a shell on the tray. The lamp still says Waiting. The runtime records the shell action for this guest.",
  "The tool added bean paste. The lamp still says Waiting. The two recorded actions tell the planner that pressing can finish this tray.",
  "The tool pressed the filled shell. The Ready receipt meets the stopping rule. Koko can serve the wafer.",
];
for (const button of all("[data-step]")) {
  button.disabled = false;
  button.onclick = () => {
    const index = Number(button.dataset.step),
      prefix = actions.slice(0, index);
    all("[data-step]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b === button)),
    );
    text(
      "demo",
      states[walk(kitchen, prefix)] +
        " · " +
        receipt(prefix) +
        ". " +
        exampleNotes[index],
    );
  };
}
function renderCounter() {
  const w = currentWord(),
    state = walk(kitchen, w),
    order = orders[guest],
    count = order.moves.length,
    done = kitchen.ready[state];
  const label = guest === "koko" ? "Koko" : "Michi",
    lamp = receipt(w);
  el("guest").value = guest;
  text("journal", label + "’s order · " + wordText(w));
  const tile = el("tray-picture");
  tile.className = "tile t" + state;
  tile.setAttribute("aria-label", states[state]);
  text("lamp", lamp);
  el("tools").disabled = false;
  all("[data-action]").forEach((b) => (b.disabled = done || count >= 6));
  const stopped = done
    ? "A Ready receipt lets you serve " + label + "."
    : count === 6
      ? "The six-move budget is used. Hand this order to Michi or reopen the ticket."
      : "Choose the next tool for " + label + ".";
  text(
    "counter-status",
    count
      ? names[order.moves.at(-1)] + " returned " + lamp + ". " + stopped
      : "The order is " + lamp + ". " + stopped,
  );
  const action = count ? order.moves.at(-1) : null;
  fillFlow("turn-flow", [
    [
      "Model proposes",
      action
        ? "You proposed “" + names[action] + ".”"
        : "You play the decision maker. Choose a kitchen tool.",
    ],
    [
      "Harness checks",
      action
        ? "The guest, tool name and move budget passed."
        : "The harness checks the guest, tool and move limit.",
    ],
    [
      "Tool runs",
      action
        ? states[walk(kitchen, w.slice(0, -1))] +
          " → " +
          states[state] +
          ". Lamp · " +
          lamp +
          "."
        : "The register currently reports " + lamp + ".",
    ],
    [
      "Runtime remembers",
      label +
        "’s saved actions · " +
        wordText(w) +
        ". Last receipt · " +
        (order.receipts.at(-1) || lamp) +
        ". New moves · " +
        count +
        " / 6.",
    ],
  ]);
}
el("guest").onchange = (e) => {
  guest = e.target.value;
  save();
  renderCounter();
  if (past === "current") clearShift();
};
all("[data-action]").forEach(
  (b) =>
    (b.onclick = () => {
      const order = orders[guest];
      if (order.moves.length >= 6 || accepted(kitchen, currentWord())) return;
      order.moves.push(b.dataset.action);
      order.receipts.push(receipt(currentWord()));
      save();
      renderCounter();
      if (past === "current") clearShift();
    }),
);
for (const [id, start] of [
  ["fresh", "empty"],
  ["reset-order", "original"],
])
  el(id).onclick = () => {
    orders[guest] = { start, moves: [], receipts: [] };
    save();
    renderCounter();
    if (past === "current") clearShift();
  };
function dungeon() {
  all("[data-room]").forEach((b, i) => {
    b.disabled = i > wins.length;
    b.setAttribute("aria-current", i === level ? "step" : "false");
    b.title =
      i < wins.length
        ? "Seal earned"
        : i > wins.length
          ? "Clear the earlier pantry first"
          : "Open pantry";
  });
  text("spirit", titles[level]);
  ["moth", "fox", "crane"].forEach((id, i) => (el(id).hidden = i !== level));
  el("moth-controls").disabled = false;
  el("probe-controls").disabled = false;
  el("deeper").hidden = level >= wins.length || level === 2;
  el("replay-floors").hidden = wins.length !== 3;
  el("trophy").hidden = permanent.length !== 3;
  text(
    "probe-word",
    probeWord.length ? wordText(probeWord) : "No tools selected.",
  );
  el("probe").disabled = probeWord.length === 0;
  all("[data-probe]").forEach((b) => (b.disabled = probeWord.length >= 2));
}
function enter(i, focus = true) {
  level = i;
  text(
    "judgment",
    [
      "Choose a last move and the evidence for serving.",
      "Try the same tools on both covered trays.",
      "Compare the diagram with the kitchen and replay a disagreement.",
    ][i],
  );
  el("pair").replaceChildren();
  dungeon();
  save();
  if (focus) el("spirit").focus();
}
function award(i, seal, message) {
  if (i === wins.length && validSeal(i, seal)) {
    wins.push(copy(seal));
    if (wins.length === 3) permanent = copy(wins);
  }
  text("judgment", message);
  dungeon();
  save();
}
all("[data-room]").forEach((b, i) => (b.onclick = () => enter(i)));
el("deeper").onclick = () => enter(Math.min(level + 1, 2));
el("replay-floors").onclick = () => {
  wins = [];
  probeWord = [];
  trial = null;
  checked = null;
  clearChartFeedback();
  enter(0);
};
el("moth-test").onclick = () => {
  const seal = { action: el("last").value, evidence: el("evidence").value },
    lamp = receipt([...guestSeeds.koko, seal.action]);
  if (validSeal(0, seal))
    award(
      0,
      seal,
      "Wafer Moth seal earned. Press changed the filled shell to Ready, and that receipt supports serving.",
    );
  else
    text(
      "judgment",
      "The kitchen returned " +
        lamp +
        ". " +
        (lamp === "Ready"
          ? "Use the kitchen’s observation as your evidence."
          : "The one move is spent. Try the ticket again from the filled shell."),
    );
};
all("[data-probe]").forEach(
  (b) =>
    (b.onclick = () => {
      if (probeWord.length < 2) probeWord.push(b.dataset.probe);
      el("pair").replaceChildren();
      text("judgment", "Send this experiment to find out.");
      save();
      dungeon();
    }),
);
el("clear").onclick = () => {
  probeWord = [];
  el("pair").replaceChildren();
  text("judgment", "Both trays are reset for the next comparison.");
  save();
  dungeon();
};
el("probe").onclick = () => {
  const rows = probe(probeWord);
  fillFlow(
    "pair",
    rows.map((r, i) => [
      i ? "Started with a shell" : "Started empty",
      wordText(probeWord) + " → " + (r.ready ? "Ready" : "Waiting"),
    ]),
  );
  if (validSeal(1, { word: probeWord }))
    award(
      1,
      { word: probeWord },
      "Bean Fox seal earned. Adding paste and pressing separates the two starting trays.",
    );
  else
    text(
      "judgment",
      "Both final lamps agree. Try a sequence that needs a shell already on the tray.",
    );
};
function clearShift() {
  shift = null;
  text("shift-result", "Choose a history, a memory setting and a move budget.");
  el("totals").replaceChildren();
  el("shift-tools").replaceChildren();
  el("download").disabled = true;
}
function clearChartFeedback() {
  checked = null;
  el("trace").disabled = true;
  el("witness").replaceChildren();
  text(
    "verdict",
    trial
      ? "Your replayed disagreement is saved. Test your updated diagram."
      : "Test the scratched diagram to find a shortest disagreement.",
  );
  clearShift();
}
function drawChart() {
  const cards = chart.rows.map((row, i) => {
    const block = node("section", "");
    block.className = "chart-row";
    block.append(node("h3", rowNames[i]));
    const readyLabel = node("label", "Signals Ready ");
    const ready = document.createElement("input");
    ready.type = "checkbox";
    ready.checked = chart.ready[i];
    ready.dataset.ready = i;
    ready.setAttribute("aria-label", rowNames[i] + " signals Ready");
    readyLabel.append(ready);
    block.append(readyLabel);
    for (const [a, to] of row.entries()) {
      const mark = (i === 1 && a === 2) || (i === 2 && a === 1);
      const label = node("label", names[actions[a]] + " →");
      if (mark) label.className = "smudge";
      const select = document.createElement("select");
      select.dataset.row = i;
      select.dataset.edge = a;
      select.setAttribute(
        "aria-label",
        "From " + states[i] + ", " + names[actions[a]],
      );
      for (const [j, title] of rowNames.entries())
        select.add(new Option(title, String(j)));
      select.value = String(to);
      label.append(select);
      block.append(label);
    }
    return block;
  });
  el("chart").replaceChildren(...cards);
  el("chart-controls").disabled = false;
}
el("chart").onchange = (e) => {
  const d = e.target.dataset;
  if (d.ready !== undefined) chart.ready[Number(d.ready)] = e.target.checked;
  else chart.rows[Number(d.row)][Number(d.edge)] = Number(e.target.value);
  clearChartFeedback();
  save();
};
el("reset-chart").onclick = () => {
  chart = copy(scratch);
  clearChartFeedback();
  drawChart();
  save();
};
el("check").onclick = () => {
  checked = compare(chart);
  el("trace").disabled = checked.equal;
  el("witness").replaceChildren();
  if (!checked.equal) {
    text(
      "verdict",
      "Shortest disagreement · " +
        wordText(checked.word) +
        ". Play both receipts before changing the diagram.",
    );
    return;
  }
  let message =
    "Every reachable pair agrees on Ready. Checked " +
    checked.visited +
    " pairs of states.";
  if (level === 2 && wins.length >= 2 && trial) {
    const seal = {
      before: copy(trial.before),
      witness: [...trial.word],
      after: copy(chart),
    };
    award(
      2,
      seal,
      "Plum Crane seal earned. Your repaired diagram agrees on every action sequence.",
    );
    message += " Plum Crane apron earned.";
  } else if (level === 2)
    message +=
      " First replay a disagreement on the scratched recipe to earn the crane’s seal.";
  text("verdict", message);
};
el("trace").onclick = () => {
  if (!checked || checked.equal) return;
  trial = { before: copy(chart), word: [...checked.word] };
  save();
  const steps = [
    node(
      "li",
      "Start · kitchen " +
        receipt([]) +
        " · diagram " +
        (accepted(chart, []) ? "Ready" : "Waiting"),
    ),
  ];
  checked.word.forEach((action, i) => {
    const prefix = checked.word.slice(0, i + 1);
    steps.push(
      node(
        "li",
        names[action] +
          " · kitchen " +
          receipt(prefix) +
          " · diagram " +
          (accepted(chart, prefix) ? "Ready" : "Waiting"),
      ),
    );
  });
  el("witness").replaceChildren(...steps);
  text("verdict", "Disagreement recorded. Repair the arrows, then test again.");
};
el("past").value = past;
el("budget").value = String(budget);
el("recall").value = String(recall);
el("shift-controls").disabled = false;
el("shift-controls").onchange = () => {
  past = el("past").value;
  recall = el("recall").value === "true";
  budget = Number(el("budget").value);
  clearShift();
  save();
};
el("deploy").onclick = () => {
  const w = past === "current" ? currentWord() : histories[past];
  shift = report(chart, w, budget, recall);
  const run = shift.run;
  text(
    "shift-result",
    (run.served ? "Guest served. " : "Still waiting. ") +
      (recall ? "Journal replay" : "Lamp only") +
      " started its diagram at " +
      rowNames[run.initial] +
      ". " +
      (run.plan === null
        ? "There is no path to Ready in this diagram."
        : run.plan.length
          ? "Planned tools · " + wordText(run.plan) + "."
          : "The plan requests no tools.") +
      " Actual tool calls · " +
      run.log.length +
      ".",
  );
  el("shift-tools").replaceChildren(
    ...run.log.map((row) =>
      node("li", names[row.action] + " → kitchen " + row.lamp),
    ),
  );
  fillFlow(
    "totals",
    shift.panel.map((r) => [
      r.recall ? "Replay the journal" : "Lamp only",
      r.served +
        " of " +
        r.total +
        " histories served · " +
        r.calls +
        " tool calls.",
    ]),
  );
  el("download").disabled = false;
};
el("download").onclick = () => {
  if (!shift) return;
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(shift, null, 2)], { type: "application/json" }),
    ),
    link = document.createElement("a");
  link.href = url;
  link.download = "monaka-shift.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const lesson = learnRecipe();
let notebook = [];
if (Array.isArray(saved.notebook)) {
  for (const answer of saved.notebook.slice(0, lesson.events.length)) {
    const e = lesson.events[notebook.length];
    if (
      e.kind === "query"
        ? !["ready", "waiting", "observe"].includes(answer)
        : answer !== "check"
    )
      break;
    notebook.push(answer);
  }
}
function renderLesson() {
  const pointer = notebook.length;
  const event = lesson.events[pointer],
    isQuery = event?.kind === "query";
  el("learner").disabled = !event;
  all("[data-lamp]").forEach((b) => (b.hidden = !isQuery));
  el("conjecture").hidden = !event || isQuery;
  el("restart-learning").disabled = false;
  el("use-learned").disabled = Boolean(event);
  text(
    "lesson-query",
    !event
      ? "Michi finished her four-state model."
      : isQuery
        ? "Reset a tray. " +
          (event.word.length
            ? "Try " + wordText(event.word) + "."
            : "Leave it empty.") +
          " What will its final lamp say?"
        : "Michi proposes a " +
          event.size +
          "-state diagram. Will it match every Ready receipt?",
  );
  const claims = lesson.events
    .slice(0, pointer)
    .filter((e) => e.kind === "hypothesis");
  el("lesson-claims").replaceChildren(
    ...claims.map((e) =>
      node(
        "li",
        e.size +
          "-state diagram · " +
          (e.witness === null
            ? "every reachable pair agrees."
            : "counterexample · " + wordText(e.witness) + "."),
      ),
    ),
  );
  if (!event) {
    const judged = notebook
      .map((answer, i) => ({ answer, event: lesson.events[i] }))
      .filter((p) => p.answer === "ready" || p.answer === "waiting");
    const hits = judged.filter(
      (p) => (p.answer === "ready") === p.event.ready,
    ).length;
    text(
      "lesson-result",
      "Learned four states from " +
        lesson.queries +
        " distinct kitchen queries. " +
        (judged.length
          ? "Your predictions · " +
            hits +
            " correct of " +
            judged.length +
            " tried. "
          : "") +
        "Useful follow-ups · check now, press, or add paste then press.",
    );
  }
}
all("[data-lamp]").forEach(
  (b) =>
    (b.onclick = () => {
      const e = lesson.events[notebook.length];
      if (e?.kind !== "query") return;
      const right = (b.dataset.lamp === "ready") === e.ready;
      notebook.push(b.dataset.lamp);
      text(
        "lesson-result",
        (right ? "Correct. " : "Michi observed a different lamp. ") +
          wordText(e.word) +
          " returned " +
          (e.ready ? "Ready" : "Waiting") +
          ". Michi records the tool’s actual reply.",
      );
      save();
      renderLesson();
    }),
);
el("conjecture").onclick = () => {
  const e = lesson.events[notebook.length];
  if (e?.kind !== "hypothesis") return;
  text(
    "lesson-result",
    e.witness === null
      ? "The finite diagrams agree."
      : "Michi’s diagram disagrees on " +
          wordText(e.witness) +
          ". She adds the prefixes of that counterexample to her notebook.",
  );
  notebook.push("check");
  save();
  renderLesson();
};
el("finish-learning").onclick = () => {
  for (const e of lesson.events.slice(notebook.length))
    notebook.push(e.kind === "query" ? "observe" : "check");
  save();
  renderLesson();
};
el("restart-learning").onclick = () => {
  notebook = [];
  save();
  text("lesson-result", "Each new receipt goes into the learner’s table.");
  renderLesson();
};
el("use-learned").onclick = () => {
  if (notebook.length !== lesson.events.length) return;
  chart = copy(lesson.chart);
  drawChart();
  clearChartFeedback();
  save();
  text(
    "lesson-result",
    "Learned recipe installed. Run it on a guest’s shift below, or check it at Plum Crane’s diagram.",
  );
};
renderLesson();
renderCounter();
drawChart();
clearChartFeedback();
enter(level, false);
