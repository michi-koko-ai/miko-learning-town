import {
  openPond,
  measurePacket,
  openWriter,
} from "./examples/kingyo_streams.mjs";
const chapters = [
  {
    id: "rush",
    name: "Six fish, two spaces",
    group: "pond",
    goal: "Find out whether a target of two stops an eager tool from sending six events. Bring the actual receipt to Koko.",
    policies: ["burst"],
    question: "Where did the four events above the target go?",
    answers: [
      ["wait", "They stayed outside the tool."],
      ["queue", "They waited in the stream’s queue."],
      ["gone", "The stream discarded them."],
    ],
    correct: "queue",
  },
  {
    id: "inlet",
    name: "Michi’s listening inlet",
    group: "pond",
    goal: "Deliver the same six events while keeping no more than two in the pond. Choose how this tool produces its next event.",
    policies: ["burst", "pull"],
    question: "Which behavior keeps this producer within the two-event target?",
    answers: [
      ["screen", "The screen discarded extra updates."],
      ["source", "The source waited for another pull."],
      ["stamp", "The receipt stopped the model."],
    ],
    correct: "source",
  },
  {
    id: "weigh",
    name: "The paper scales",
    group: "pond",
    goal: "Put one packet on two scales. Predict the remaining room when a strategy counts chunks and when it counts bytes.",
  },
  {
    id: "one",
    name: "The one-slot lantern",
    group: "lanterns",
    limit: 1,
    goal: "Michi writes one receipt into a slow sink with a target of one. Find out which promises have settled before the keeper stamps it.",
  },
  {
    id: "two",
    name: "Two lights at the ink gate",
    group: "lanterns",
    limit: 2,
    goal: "The sink still holds one unfinished receipt. Give the writer room for two and decide whether the delivery can be recorded yet.",
  },
  {
    id: "storm",
    name: "The goldfish flood",
    group: "lanterns",
    goal: "A tool sends eight events even if the screen is busy. Keep at most two fish in the pond and four on the bank. Deliver the complete word BOX and receipt R7.",
    policies: ["spill", "latest", "snapshots"],
    question: "Which two updates could share one place on the bank?",
    answers: [
      ["text", "Two successive letters of the answer."],
      ["status", "Adjacent progress percentages for this same run."],
      ["all", "Any two messages that arrived together."],
    ],
    correct: "status",
  },
];
const names = {
  burst: "Release the whole batch",
  pull: "Produce on reader demand",
  spill: "Keep every waiting event",
  latest: "Keep only the newest waiting event",
  snapshots: "Combine adjacent progress snapshots",
};
const play = document.querySelector("#play"),
  picker = document.querySelector("#chapter"),
  feedback = document.querySelector("#feedback"),
  passport = document.querySelector("#passport");
const key = "miko-kingyo-pavilion-v1";
function load() {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
let save = load(),
  sealed = new Set(
    (Array.isArray(save.seals) ? save.seals : []).filter((id) =>
      chapters.some((c) => c.id === id),
    ),
  );
let chapter,
  game,
  log = [],
  tabOnly = false,
  chain = Promise.resolve();
const nextChapter = () =>
  chapters[(chapters.indexOf(chapter) + 1) % chapters.length];
function fresh() {
  return {
    phase: "choose",
    packet: 0,
    mode: null,
    forecast: null,
    started: null,
    pond: null,
    gate: null,
    before: null,
    after: null,
    correctForecast: null,
  };
}
function persist() {
  const old = load();
  if (Array.isArray(old.seals))
    for (const c of chapters) if (old.seals.includes(c.id)) sealed.add(c.id);
  save = {
    rounds: { ...save.rounds, ...old.rounds, [chapter.id]: log },
    active: { ...save.active, ...old.active, [chapter.group]: chapter.id },
    seals: [...sealed],
  };
  try {
    localStorage.setItem(key, JSON.stringify(save));
  } catch {
    tabOnly = true;
  }
}
function reset() {
  game = fresh();
  log = [];
}
function finish() {
  game.phase = "sealed";
}
async function perform(a) {
  if (!Array.isArray(a)) return null;
  const [action, value, second] = a;
  if (
    action === "release" &&
    game.phase === "choose" &&
    chapter.policies?.includes(value) &&
    Number.isInteger(second) &&
    second >= 0 &&
    second <= 8
  ) {
    game.mode = value;
    game.forecast = second;
    game.pond = await openPond(value);
    game.started = game.pond.snapshot();
    game.phase = "scoop";
    const observed =
      chapter.id === "storm"
        ? game.started.bank.length
        : game.started.pond.length;
    return [
      true,
      "You predicted " +
        second +
        ". The opening count is " +
        observed +
        ". Koko can read the oldest fish first.",
    ];
  }
  if (action === "scoop" && game.phase === "scoop") {
    const head = game.pond.snapshot().pond[0];
    if (!(await game.pond.scoop(value)))
      return [
        false,
        "The reader can take only the oldest waiting event. Look for fish " +
          head.id +
          ".",
      ];
    const s = game.pond.snapshot();
    if (s.finished) game.phase = "audit";
    return [
      true,
      "Koko read " +
        head.label +
        "." +
        (s.finished ? " The stream closed. Inspect the delivered events." : ""),
    ];
  }
  if (action === "answer" && game.phase === "audit") {
    const s = game.pond.snapshot();
    if (value !== chapter.correct)
      return [
        false,
        chapter.id === "rush"
          ? "Six events arrived in order. Compare the opening count with the two-event target."
          : chapter.id === "inlet"
            ? "A pull source creates its next event when the stream asks for it."
            : "Replacing a letter changes the answer. Look for two measurements of the same changing quantity.",
      ];
    if (
      (chapter.id === "inlet" && s.peakPond > 2) ||
      (chapter.id === "storm" &&
        (s.peakBank > 4 || s.word !== "BOX" || !s.receipt))
    ) {
      game.phase = "retry";
      return [
        true,
        "Your reading is right. Try a different inlet to meet the chapter’s delivery goal.",
      ];
    }
    finish();
    return [true, "Receipt checked. Koko stamps your pond ticket."];
  }
  if (
    action === "weigh" &&
    chapter.id === "weigh" &&
    game.phase === "choose" &&
    Number.isInteger(value) &&
    Number.isInteger(second)
  ) {
    const length = game.packet === 0 ? 3 : 5;
    const result = measurePacket(length);
    game.measure = result;
    game.forecast = [value, second];
    game.correctForecast = value === result.count && second === result.bytes;
    game.phase = "measured";
    return [
      true,
      game.correctForecast
        ? "Both predictions match the native readings."
        : "The measured rooms are shown on the scales. Use target minus the size this scale counted.",
    ];
  }
  if (action === "balance" && game.phase === "measured") {
    if (value !== game.measure.count || second !== game.measure.bytes)
      return [
        false,
        "Read the two scales separately. One packet counts as one chunk.",
      ];
    game.packet++;
    if (game.packet === 2) finish();
    else game.phase = "choose";
    return [
      true,
      game.packet === 2
        ? "Both packet slips balance. The scale charm is yours."
        : "Three bytes checked. Try a five-byte packet next.",
    ];
  }
  if (
    action === "write" &&
    chapter.limit &&
    game.phase === "choose" &&
    typeof value === "boolean" &&
    typeof second === "boolean"
  ) {
    game.gate = await openWriter(chapter.limit);
    game.before = game.gate.snapshot();
    game.forecast = [value, second];
    game.phase = "gate";
    return [
      true,
      value === game.before.ready && second === game.before.complete
        ? "Your lantern prediction matches. The keeper is holding the receipt."
        : "Check the two live lanterns. The keeper is still holding the receipt.",
    ];
  }
  if (action === "judge" && game.phase === "gate") {
    if (value !== "wait")
      return [
        false,
        "The sink’s write promise is still pending. Capacity alone cannot sign R7.",
      ];
    game.phase = "stamp";
    return [
      true,
      "Leave the ledger open until the sink acknowledges the write.",
    ];
  }
  if (action === "stamp" && game.phase === "stamp") {
    game.after = await game.gate.stamp();
    finish();
    return [true, "The keeper stamped R7. The write fulfilled."];
  }
  return null;
}
async function enter(c) {
  chapter = c;
  picker.value = c.id;
  reset();
  const raw = save.rounds?.[c.id];
  for (const action of Array.isArray(raw) ? raw.slice(0, 32) : []) {
    const result = await perform(action);
    if (!result?.[0]) break;
    log.push(action);
  }
  if (game.phase === "sealed") sealed.add(c.id);
  feedback.textContent = "";
  draw();
}
function queue(fn) {
  chain = chain.then(fn).catch((error) => {
    feedback.textContent =
      "The stream could not finish this action. Reopen the chapter to try again.";
    console.error(error);
  });
}
function opt(id, label) {
  return '<option value="' + id + '">' + label + "</option>";
}
const submit = (label) =>
  '<button type="submit" class="primary">' + label + "</button>";
const button = (id, label, cl = "") =>
  '<button type="button" data-op="' +
  id +
  '" class="' +
  cl +
  '">' +
  label +
  "</button>";
function form(id, inside, label) {
  return (
    '<form class="form" data-form="' +
    id +
    '">' +
    inside +
    submit(label) +
    "</form>"
  );
}
function num(id, label) {
  return (
    "<label>" +
    label +
    '<input inputmode="numeric" type="number" step="1" min="-16" max="16" required name="' +
    id +
    '"></label>'
  );
}
function bool(id, label) {
  return (
    "<label>" +
    label +
    '<select name="' +
    id +
    '" required><option value="">Predict…</option>' +
    opt("yes", "Fulfilled") +
    opt("no", "Pending") +
    "</select></label>"
  );
}
function fish(e) {
  return (
    '<button class="fish" type="button" draggable="true" data-fish="' +
    e.id +
    '" data-kind="' +
    e.kind +
    '" aria-label="Scoop event ' +
    e.id +
    ", " +
    e.label +
    '"><i class="origami" aria-hidden="true"></i><b>' +
    e.id +
    "</b><small>" +
    e.label +
    "</small></button>"
  );
}
function slips(events) {
  return events.length
    ? "<ol>" +
        events
          .map((e) => '<li value="' + e.id + '">' + e.label + "</li>")
          .join("") +
        "</ol>"
    : '<p class="quiet">Empty</p>';
}
function guardian(s) {
  const seals = ["B", "O", "X", "R7"]
    .map((tag) => {
      const seen = tag === "R7" ? Boolean(s.receipt) : s.word.includes(tag);
      return (
        '<span data-lit="' +
        seen +
        '">' +
        tag +
        " · " +
        (seen ? "caught" : "waiting") +
        "</span>"
      );
    })
    .join("");
  return (
    '<div class="guardian"><i aria-hidden="true"></i><div><h4>The Paper Carp King</h4><p>Unlock his four scales and keep the bank within four spaces.</p><div class="shells">' +
    seals +
    "</div><small>Peak bank " +
    s.peakBank +
    " / 4</small></div></div>"
  );
}
function waterline(count) {
  const cells = Array.from(
    { length: Math.max(2, count) },
    (_, i) =>
      '<i aria-hidden="true" data-state="' +
      (i >= count ? "empty" : i < 2 ? "filled" : "over") +
      '"></i>',
  ).join("");
  const label =
    count > 2
      ? count - 2 + " above target"
      : count === 2
        ? "At target"
        : 2 - count + " spaces free";
  return (
    '<div class="waterline" aria-label="Two painted spaces. ' +
    label +
    '">' +
    cells +
    "<small>" +
    label +
    "</small></div>"
  );
}
function pondView(s) {
  return (
    (chapter.id === "storm" ? guardian(s) : "") +
    '<div class="gauges"><span>Produced <b>' +
    s.made +
    " / " +
    s.sourceTotal +
    "</b></span><span>Pond <b>" +
    s.pond.length +
    "</b> · target 2</span><span>Room signal <b>" +
    (s.finished ? "Closed (0)" : s.room) +
    '</b></span></div><div class="flow"><section class="station bank"><h4>Canal bank</h4><small>Waiting outside the stream</small>' +
    slips(s.bank) +
    '</section><section class="station tank"><h4>Stream pond</h4>' +
    waterline(s.pond.length) +
    '<small>Tap a fish or drag it to the bowl. Oldest event first.</small><div class="fishset">' +
    s.pond.map(fish).join("") +
    '</div></section><section class="station bowl" id="bowl"><h4>Koko’s bowl</h4><small>Read by the screen</small>' +
    slips(s.delivered) +
    "</section></div>" +
    (s.removed.length
      ? '<p class="quiet">Replaced on the bank · ' +
        s.removed.map((e) => e.label).join(", ") +
        "</p>"
      : "")
  );
}
function forecast() {
  const hot = chapter.id === "storm";
  const modes = chapter.policies;
  const intro = hot
    ? "The Paper Carp King tips eight fish into the canal: 10%, B, 25%, 50%, 75%, O, X, then R7. Each letter appends to the answer. A newer percentage replaces the prior status for this run."
    : "Each fish is one tool event. The last carries receipt R7. Koko waits for the opening ripple before taking her first scoop.";
  return (
    "<p>" +
    intro +
    "</p>" +
    form(
      "release",
      '<label>Inlet policy<select name="mode">' +
        modes.map((m) => opt(m, names[m])).join("") +
        "</select></label>" +
        num(
          "prediction",
          hot ? "Predict fish waiting on the bank" : "Predict fish in the pond",
        ),
      "Open the inlet",
    )
  );
}
function audit(s) {
  const summary =
    '<div class="outcome"><h4>Catch ledger</h4><p>Opening room ' +
    s.initialRoom +
    " · Peak pond " +
    s.peakPond +
    " · Peak bank " +
    s.peakBank +
    "</p><p>Read " +
    s.delivered.length +
    " of " +
    s.sourceTotal +
    " events. " +
    (chapter.id === "storm"
      ? "Answer text <b>" + (s.word || "empty") + "</b>. "
      : "") +
    "Final slip <b>" +
    s.receipt +
    "</b>.</p></div>";
  if (game.phase === "retry")
    return (
      summary +
      "<p>" +
      (chapter.id === "storm" && s.word !== "BOX"
        ? "The receipt arrived, but letters are missing. Preserve the append-only text."
        : chapter.id === "storm"
          ? "All letters arrived. The bank needed more than four spaces."
          : "All fish arrived, but the pond grew beyond the target.") +
      "</p>" +
      button("reset", "Try another inlet", "primary")
    );
  return (
    summary +
    "<h4>" +
    chapter.question +
    '</h4><div class="actions">' +
    chapter.answers
      .map(([id, label]) => button("answer-" + id, label))
      .join("") +
    "</div>"
  );
}
function scales() {
  const size = game.packet === 0 ? 3 : 5;
  const paper =
    '<div class="track" aria-label="' +
    size +
    ' bytes in one chunk">' +
    Array.from(
      { length: size },
      (_, i) => '<span class="chip">' + (i + 1) + "</span>",
    ).join("") +
    "</div>";
  if (game.phase === "choose")
    return (
      "<p>Place <b>one " +
      size +
      "-byte packet</b> on each scale. Both targets read 4. Predict each remaining room value, including negative values.</p>" +
      paper +
      form(
        "weigh",
        num("count", "Chunk scale") + num("bytes", "Byte scale"),
        "Weigh the packet",
      )
    );
  return (
    "<p>You predicted " +
    game.forecast.join(" and ") +
    ". One " +
    size +
    "-byte packet went on both scales.</p>" +
    paper +
    '<div class="scales"><div class="scale"><b>Chunk scale</b>4 − 1 = ' +
    game.measure.count +
    '</div><div class="scale"><b>Byte scale</b>4 − ' +
    size +
    " = " +
    game.measure.bytes +
    "</div></div>" +
    form(
      "balance",
      num("count", "Record chunk room") + num("bytes", "Record byte room"),
      "Sign this packet slip",
    )
  );
}
function lamps(s) {
  return (
    '<div class="gates"><div class="lamp" data-lit="' +
    s.ready +
    '"><b>Capacity lantern · writer.ready</b>' +
    (s.ready ? "Fulfilled" : "Pending") +
    " · room " +
    s.room +
    '</div><div class="lamp" data-lit="' +
    s.complete +
    '"><b>Receipt lantern · writer.write()</b>' +
    (s.complete ? "Fulfilled" : "Pending") +
    "</div></div>"
  );
}
function gate() {
  if (game.phase === "choose")
    return (
      "<p>Michi sends one slip. The slow sink holds its write open. The writer’s target is " +
      chapter.limit +
      ". Predict both promise states while the keeper is holding R7.</p>" +
      form(
        "write",
        bool("ready", "Capacity lantern") + bool("complete", "Receipt lantern"),
        "Send receipt R7",
      )
    );
  const report =
    "<p>Your forecast · capacity " +
    (game.forecast[0] ? "fulfilled" : "pending") +
    " / receipt " +
    (game.forecast[1] ? "fulfilled" : "pending") +
    ". Live readings before the stamp:</p>" +
    lamps(game.before);
  return (
    report +
    (game.phase === "gate"
      ? '<h4>Can Koko record delivery now?</h4><div class="actions">' +
        button("judge-done", "Record R7 as delivered") +
        button("judge-wait", "Wait for the sink’s stamp") +
        "</div>"
      : button("stamp", "Stamp R7 at the sink", "primary"))
  );
}
function code() {
  const measure = chapter.id === "weigh",
    gate = Boolean(chapter.limit),
    storm = chapter.id === "storm";
  const demand = chapter.id === "inlet" && game.mode !== "burst";
  const fn = measure ? measurePacket : gate ? openWriter : openPond;
  const source = fn.toString().split("\n");
  const focus = measure
    ? []
    : gate
      ? ["const write = writer.write", "await receiving"]
      : storm
        ? ["function park(card)", "const stream = new ReadableStream"]
        : demand
          ? ["pull() {", "const reader = stream.getReader"]
          : ["start(c) {", "pull() {"];
  const start = focus.length
    ? source.findIndex((l) => l.includes(focus[0]))
    : 0;
  const end = focus.length
    ? source.findIndex((l) => l.includes(focus[1]))
    : source.length;
  const selection =
    start >= 0 && end > start ? source.slice(start, end) : source;
  const snippet = selection
    .join("\n")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  const note = measure
    ? "The same Uint8Array goes into two native queuing strategies."
    : gate
      ? "The two callbacks set separate flags when the corresponding promise fulfills."
      : storm
        ? "The bank chooses what to retain when the tool keeps sending."
        : demand
          ? "A reader frees room. The stream asks the source for the next event."
          : "An eager producer can still enqueue after the room signal reaches zero.";
  return (
    '<details class="source"><summary>Connect this move to code</summary><p>' +
    note +
    " This excerpt comes from the running <code>" +
    fn.name +
    '</code> function.</p><pre class="code" tabindex="0">' +
    snippet +
    '</pre><a href="examples/kingyo_streams.mjs" download>Download the complete runnable module</a></details>'
  );
}
function won() {
  let proof;
  if (chapter.limit)
    proof =
      "<p>Before the stamp</p>" +
      lamps(game.before) +
      "<p>After the sink acknowledged R7</p>" +
      lamps(game.after);
  else if (chapter.id === "weigh")
    proof =
      "<p>A single five-byte packet left room for three more chunks on the chunk scale. The four-byte scale reported −1.</p>";
  else {
    const s = game.pond.snapshot();
    proof =
      "<p>Peak pond " +
      s.peakPond +
      " · peak bank " +
      s.peakBank +
      " · " +
      s.delivered.length +
      " events delivered · " +
      s.receipt +
      (s.word ? " · decoded " + s.word : "") +
      ".</p>";
  }
  return (
    '<div class="prize"><h4>✦ ' +
    (sealed.size === 6 ? "Goldfish lantern keeper" : "Pavilion seal earned") +
    "</h4>" +
    proof +
    '<div class="actions">' +
    button("next", "Visit " + nextChapter().name.toLowerCase(), "primary") +
    button("reset", "Replay this chapter") +
    "</div>" +
    (sealed.size === 6
      ? '<a href="assets/kingyo-pavilion.webp" download="michi-koko-kingyo-print.webp">Keep the pavilion print</a>'
      : "") +
    "</div>"
  );
}
function draw() {
  let view;
  if (game.phase === "sealed") view = won();
  else if (chapter.id === "weigh") view = scales();
  else if (chapter.limit) view = gate();
  else if (game.phase === "choose") view = forecast();
  else {
    const s = game.pond.snapshot();
    view = pondView(s) + (game.phase === "scoop" ? "" : audit(s));
  }
  play.innerHTML =
    '<p class="step">Chapter ' +
    (chapters.indexOf(chapter) + 1) +
    ' of 6</p><h3 id="round" tabindex="-1">' +
    chapter.name +
    '</h3><p class="objective"><b>Your objective</b> ' +
    chapter.goal +
    "</p>" +
    view +
    code();
  passport.textContent =
    "Pavilion passport · " +
    sealed.size +
    " / 6 seals" +
    (tabOnly ? " · This tab only" : "");
}
function fly(from, to) {
  if (!from || !to || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;
  const fish = document.createElement("span");
  fish.className = "fish-flight";
  fish.setAttribute("aria-hidden", "true");
  fish.style.left = from.left + from.width / 2 - 27 + "px";
  fish.style.top = from.top + from.height / 2 - 18 + "px";
  document.body.append(fish);
  const dx = to.left + to.width / 2 - from.left - from.width / 2,
    dy = to.top + to.height / 2 - from.top - from.height / 2;
  const path = fish.animate(
    [
      { transform: "translate(0,0)" },
      {
        transform:
          "translate(" + dx / 2 + "px," + (dy / 2 - 42) + "px) rotate(-12deg)",
      },
      {
        transform: "translate(" + dx + "px," + dy + "px) scale(.45)",
        opacity: 0.15,
      },
    ],
    { duration: 450, easing: "ease-in-out" },
  );
  path.onfinish = () => fish.remove();
  path.oncancel = () => fish.remove();
}
async function act(a) {
  const from =
    a[0] === "scoop"
      ? play
          .querySelector('[data-fish="' + a[1] + '"]')
          ?.getBoundingClientRect()
      : null;
  const result = await perform(a);
  if (!result) return;
  if (result[0]) {
    log.push(a);
    if (game.phase === "sealed") sealed.add(chapter.id);
    persist();
    draw();
    if (a[0] === "scoop") {
      fly(from, play.querySelector("#bowl")?.getBoundingClientRect());
      play
        .querySelector(".fish, [data-op^=answer]")
        ?.focus({ preventScroll: true });
    } else play.querySelector("#round")?.focus({ preventScroll: true });
  }
  feedback.textContent = result[1];
}
async function switchTo(c) {
  const anchor = "#" + c.group,
    change = location.hash !== anchor;
  await enter(c);
  persist();
  if (change) {
    window.history.replaceState(null, "", anchor);
    window.dispatchEvent(new Event("hashchange"));
  }
}
const guarded = (task) => {
  const c = chapter;
  queue(() => (chapter === c ? task() : undefined));
};
play.addEventListener("submit", (e) => {
  const formEl = e.target.closest("form[data-form]");
  if (!formEl) return;
  e.preventDefault();
  const d = new FormData(formEl),
    op = formEl.dataset.form;
  const a =
    op === "release"
      ? [op, d.get("mode"), Number(d.get("prediction"))]
      : op === "write"
        ? [op, d.get("ready") === "yes", d.get("complete") === "yes"]
        : [op, Number(d.get("count")), Number(d.get("bytes"))];
  guarded(() => act(a));
});
play.addEventListener("click", (e) => {
  const target = e.target.closest("button");
  if (!target) return;
  if (target.hasAttribute("data-fish")) {
    const id = Number(target.dataset.fish);
    guarded(() => act(["scoop", id]));
    return;
  }
  const action = target.dataset.op;
  if (!action) return;
  guarded(async () => {
    if (action === "reset") {
      reset();
      persist();
      draw();
      feedback.textContent =
        "A fresh trial is ready. Earned seals stay in your passport.";
      return;
    }
    if (action === "next") {
      await switchTo(nextChapter());
      return;
    }
    await act(action.split("-"));
  });
});
play.addEventListener("dragstart", (e) => {
  const fish = e.target.closest("[data-fish]");
  if (fish) e.dataTransfer.setData("text/plain", "kingyo-" + fish.dataset.fish);
});
play.addEventListener("dragover", (e) => {
  if (e.target.closest("#bowl")) {
    e.preventDefault();
    e.target.closest("#bowl").classList.add("dragover");
  }
});
play.addEventListener("dragleave", (e) =>
  e.target.closest("#bowl")?.classList.remove("dragover"),
);
play.addEventListener("drop", (e) => {
  const bowl = e.target.closest("#bowl");
  if (!bowl) return;
  e.preventDefault();
  bowl.classList.remove("dragover");
  const match = /^kingyo-([1-8])$/.exec(e.dataTransfer.getData("text/plain"));
  if (match) guarded(() => act(["scoop", Number(match[1])]));
});
picker.innerHTML = chapters.map((c) => opt(c.id, c.name)).join("");
picker.addEventListener("change", () => {
  const c = chapters.find((c) => c.id === picker.value);
  queue(() => switchTo(c));
});
const entry = (group) =>
  chapters.find((c) => c.group === group && c.id === save.active?.[group]) ||
  chapters.find((c) => c.group === group);
window.addEventListener("hashchange", () => {
  const g = location.hash.slice(1);
  if (["pond", "lanterns"].includes(g) && chapter.group !== g)
    queue(() => enter(entry(g)));
});
document.querySelector("#enter").addEventListener("click", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  e.preventDefault();
  document.querySelector("#basin").scrollIntoView();
  picker.focus({ preventScroll: true });
});
await enter(entry(location.hash === "#lanterns" ? "lanterns" : "pond"));
