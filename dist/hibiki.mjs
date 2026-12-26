import {
  scores,
  notes,
  rules,
  cadences,
  openers,
  cards,
  jobs,
  keys,
  unique,
  same,
  perform,
  setRecord,
  groups,
  spool,
  spoolOk,
  run,
  runScore,
  forecast,
  shiftOk,
  review,
  synth,
  sampleRate,
  beatSeconds,
  wav,
} from "./examples/hibiki.mjs";
const $ = (s) => document.querySelector(s),
  storage = "miko-hibiki-v1",
  put = (id, s) => ($(id).innerHTML = s);
const button = (a, t, on) =>
  '<button data-act="' +
  a +
  '"' +
  (on === undefined ? "" : ' aria-pressed="' + on + '"') +
  ">" +
  t +
  "</button>";
const ruleNames = {
    append: "Keep every delivery",
    batch: "Deduplicate this bundle",
    seen: "Remember IDs across bundles",
  },
  patternNames = {
    echo: "Cicada retry",
    fresh: "A fresh second DON",
    parade: "Parade with a retry",
  },
  toolNames = {
    play_encore: "Play the encore",
    check_tickets: "Check the tickets",
  };
const neutral = () => ({ live: "", morning: "", tool: "" });
const initial = () => ({
  floor: 0,
  sound: true,
  set: 0,
  actions: [],
  encore: [],
  answer: false,
  sets: [],
  spoolNo: 0,
  rule: "append",
  mask: 0,
  pulled: false,
  spools: [],
  caseNo: 0,
  shiftKey: jobs[0],
  prediction: neutral(),
  frame: -1,
  reopened: false,
  historic: 0,
  shifts: [],
  free: false,
  composition: [],
  studioRule: "batch",
  studioCadence: 100,
});
let s = initial(),
  message = "",
  studioMessage = "",
  recording = false,
  book = null,
  loading = false,
  loadError = false,
  context = null,
  source = null,
  timers = [];
const bounded = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const prefix = (a, b) =>
  Array.isArray(a) && a.length <= b.length && a.every((x, i) => x === b[i]);
function restore() {
  let v;
  try {
    v = JSON.parse(localStorage.getItem(storage));
  } catch {}
  if (!v || typeof v !== "object") return;
  const n = initial();
  n.sound = v.sound !== false;
  for (const [i, r] of (Array.isArray(v.sets) ? v.sets : [])
    .slice(0, 2)
    .entries()) {
    const a = openers[i];
    if (!same(r, setRecord(a, perform(a).notes))) break;
    n.sets.push(r);
  }
  n.set = Math.min(bounded(v.set, 1) ? v.set : 0, n.sets.length);
  const commands = openers[n.set];
  if (prefix(v.actions, commands)) n.actions = v.actions;
  n.answer = v.answer === true && same(n.actions, commands);
  if (
    n.answer &&
    Array.isArray(v.encore) &&
    v.encore.length <= 6 &&
    v.encore.every((x) => ["don", "ka"].includes(x))
  )
    n.encore = v.encore;
  if (n.sets.length === 2)
    for (const [i, r] of (Array.isArray(v.spools) ? v.spools : [])
      .slice(0, 3)
      .entries()) {
      if (!spoolOk(r, i)) break;
      n.spools.push(r);
    }
  n.spoolNo = Math.min(bounded(v.spoolNo, 2) ? v.spoolNo : 0, n.spools.length);
  n.rule = rules.includes(v.rule) ? v.rule : "append";
  if (bounded(v.mask, 2 ** (scores[cards[n.spoolNo][0]].length - 1) - 1))
    n.mask = v.mask;
  n.pulled = v.pulled === true;
  if (n.spools.length === 3)
    for (const [i, r] of (Array.isArray(v.shifts) ? v.shifts : [])
      .slice(0, 4)
      .entries()) {
      if (!shiftOk(r, i)) break;
      n.shifts.push(r);
    }
  n.caseNo = Math.min(bounded(v.caseNo, 3) ? v.caseNo : 0, n.shifts.length);
  n.free = v.free === true && n.shifts.length === 4;
  n.shiftKey = keys.includes(v.shiftKey) ? v.shiftKey : jobs[n.caseNo];
  const pred = v.prediction;
  if (
    pred &&
    ["", "2", "3", "4"].includes(pred.live) &&
    ["", "2", "3", "4"].includes(pred.morning) &&
    ["", ...Object.keys(toolNames)].includes(pred.tool)
  )
    n.prediction = { live: pred.live, morning: pred.morning, tool: pred.tool };
  const end = run(n.shiftKey).frames.length - 1;
  n.frame = bounded(v.frame, end) ? v.frame : -1;
  n.reopened = v.reopened === true && n.frame === end;
  n.historic = bounded(v.historic, end) ? v.historic : end;
  if (n.shifts.length === 4 && Array.isArray(v.composition)) {
    try {
      perform(v.composition);
      n.composition = v.composition;
    } catch {}
  }
  if (rules.includes(v.studioRule)) n.studioRule = v.studioRule;
  if (cadences.includes(v.studioCadence)) n.studioCadence = v.studioCadence;
  n.floor = Math.min(
    bounded(v.floor, 2) ? v.floor : 0,
    n.spools.length === 3 ? 2 : n.sets.length === 2 ? 1 : 0,
  );
  s = n;
}
const save = () => {
  try {
    localStorage.setItem(storage, JSON.stringify(s));
  } catch {}
};
function silence() {
  for (const id of timers) clearTimeout(id);
  timers = [];
  if (source) {
    try {
      source.stop();
    } catch {}
    source.disconnect();
    source = null;
  }
  document
    .querySelectorAll(".lit,.cat.beat")
    .forEach((e) => e.classList.remove("lit", "beat"));
  $("#pulse").textContent = "";
}
function light(n, label) {
  const pad = $('[data-pad="' + n + '"]'),
    cat = $(n === "don" ? ".michi" : ".koko");
  pad.classList.add("lit");
  cat.classList.remove("beat");
  void cat.offsetWidth;
  cat.classList.add("beat");
  $("#pulse").textContent = n.toUpperCase();
  $("#instrument").textContent = label + " · " + n.toUpperCase();
  timers.push(
    setTimeout(() => {
      pad.classList.remove("lit");
      cat.classList.remove("beat");
      $("#pulse").textContent = "";
    }, 190),
  );
}
function play(seq, label) {
  silence();
  if (!seq.length) {
    $("#instrument").textContent = "Empty score";
    return;
  }
  if (s.sound)
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        context ??= new AC();
        context.resume().catch(() => {});
        const data = synth(seq),
          buffer = context.createBuffer(1, data.length, sampleRate);
        buffer.copyToChannel(data, 0);
        source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.start();
      }
    } catch {}
  seq.forEach((n, i) => {
    const mark = () => light(n, label + " " + (i + 1) + "/" + seq.length);
    if (i === 0) mark();
    else timers.push(setTimeout(mark, i * beatSeconds * 1000));
  });
}
const pitches = (ids, ns = notes) => ids.map((n) => ns[n - 1]);
const chip = (sound, id) =>
  '<span class="note ' +
  sound +
  '">' +
  sound.toUpperCase() +
  (id ? " #" + id : "") +
  "</span>";
const row = (ids, ns = notes) =>
  '<span class="notes">' +
  (ids.map((n) => chip(ns[n - 1], n)).join("") || "Empty") +
  "</span>";
const strip = (name, body) =>
  '<article class="strip"><b>' + name + "</b>" + body + "</article>";
const title = (rank, mission, job) => {
  $("#rank").textContent = rank;
  $("#mission").textContent = mission;
  $("#job").textContent = job;
};
function stage() {
  const wanted = openers[s.set],
    track = perform(s.actions),
    ready = same(s.actions, wanted),
    filed = !!s.sets[s.set] && s.answer && same(s.encore, track.notes);
  title(
    "Apprentice · Set " + (s.set + 1) + " of 2",
    s.set ? "Two DONs, two strikes" : "The cicada at the taiko drum",
    filed
      ? "You played back the physical strikes in order. Look at the ticket IDs under the instruments."
      : s.answer
        ? "Play the encore with the two drum pads. Include each physical strike once. Then compare it with the festival order."
        : s.set
          ? "Play DON, KA, then strike DON again. The two deep notes sound alike. Watch the ID on the new strike."
          : "Play DON, then KA. Tap the cicada to resend the first ticket. Listen for how many times the drums actually sound.",
  );
  const action = wanted[s.actions.length];
  let controls = "";
  if (!s.answer)
    controls = ready
      ? button("encore", "Switch to the encore")
      : '<p class="slip"><b>Next move</b> · ' +
        {
          don: "Strike Michi’s deep DON drum.",
          ka: "Strike Koko’s bright KA drum.",
          echo: "Tap Echo ticket on the recorder.",
        }[action] +
        "</p>";
  else
    controls =
      "<p><b>Your encore</b> · " +
      (s.encore.map((n) => chip(n)).join(" ") ||
        "Waiting for your first beat") +
      "</p>" +
      button("judge", "Check my encore") +
      button("clear-encore", "Clear my encore");
  put("#controls", controls);
  put(
    "#next",
    filed
      ? s.set === 0
        ? button("next-set", "Take the second score →")
        : button("floor-1", "Go upstairs to the tape table →")
      : "",
  );
  $("#drawing").textContent = "Strikes, tickets and the remembered score";
  $("#kind").textContent = "Drum tool → delivery → agent memory";
  put(
    "#diagram",
    '<div class="tapes">' +
      strip("Tickets delivered", row(track.deliveries, track.notes)) +
      strip("Distinct strikes", row(unique(track.deliveries), track.notes)) +
      '</div><p class="readout">' +
      (!s.actions.length
        ? "A real strike creates a new ID. The cicada can resend a ticket without touching a drum."
        : track.deliveries.length > track.notes.length
          ? "The repeated ID belongs to the original DON. The cicada added a message to the stream."
          : s.actions.length === 3
            ? "The second DON has ID #3. It belongs in the encore."
            : "Each ticket so far belongs to a separate strike.") +
      "</p>" +
      button("audition-stage", "Hear the performed beats"),
  );
  document
    .querySelectorAll("[data-pad]")
    .forEach((b) =>
      b.toggleAttribute(
        "data-next",
        !s.answer && !ready && b.dataset.pad === action,
      ),
    );
}
function hit(n) {
  if (recording) {
    studioAct("studio-" + n);
    render();
    return;
  }
  if (s.floor !== 0) {
    if (n === "echo") {
      message =
        s.floor === 1
          ? "Move a divider on the paper tape to change how tickets are grouped."
          : "Use the checkpoint controls to reopen the saved score.";
      render();
      return;
    }
    play([n], "Practice");
    return;
  }
  const wanted = openers[s.set];
  if (s.answer) {
    if (n === "echo") {
      message = "Use the two drums to play the physical strikes.";
      render();
      return;
    }
    if (s.encore.length >= 6) {
      message = "Clear the encore to try a new sequence.";
      render();
      return;
    }
    s.encore.push(n);
    play([n], "Your encore");
    message = "Encore beat " + s.encore.length + " recorded.";
  } else {
    if (n !== wanted[s.actions.length]) {
      message =
        s.actions.length === wanted.length
          ? "The strip is complete. Switch to the encore."
          : "Check the next move on Michi’s score.";
      render();
      return;
    }
    s.actions.push(n);
    if (n === "echo") {
      silence();
      $("#instrument").textContent =
        "Ticket #1 delivered again · no drum strike";
      message =
        "The cicada resent #1. The score keeper already knows this beat.";
    } else {
      play([n], "New strike");
      message = "The drum tool issued a fresh ticket.";
    }
  }
  render();
}
const spoolTitles = [
  "The disappearing beat",
  "The stubborn extra beat",
  "The cicada’s parade encore",
];
const spoolBriefs = [
  "Use the rule that removes duplicates inside each bundle. Put a divider between the two copies of ticket #1. Can regrouping the same tape change its score?",
  "Make the append rule produce the same result from both readings. Find the repeated ticket it still leaves in the encore.",
  "Keep IDs across bundles. Split the tape and preserve the new DON #3 while removing the retry of DON #1.",
];
const selection = (what, values, labels, current) =>
  values
    .map((v) => button(what + "-" + v, labels[v] || v, v === current))
    .join("");
function tape() {
  const p = cards[s.spoolNo][0],
    ids = scores[p],
    r = spool(p, s.rule, s.mask),
    split = groups(ids, s.mask);
  title(
    "Journeyman · Spool " + (s.spoolNo + 1) + " of 3",
    spoolTitles[s.spoolNo],
    spoolBriefs[s.spoolNo],
  );
  document
    .querySelectorAll("[data-pad]")
    .forEach((b) => b.removeAttribute("data-next"));
  let controls =
    "<fieldset><legend>Choose the memory rule</legend>" +
    selection("rule", rules, ruleNames, s.rule) +
    '</fieldset><fieldset><legend>Splice the delivery tape</legend><div class="dividers">';
  ids.forEach((n, i) => {
    controls += chip(notes[n - 1], n);
    if (i < ids.length - 1)
      controls += button(
        "cut-" + i,
        s.mask & (1 << i) ? "Join here" : "Cut here",
        !!(s.mask & (1 << i)),
      );
  });
  controls +=
    "</div></fieldset>" +
    button("pull", "Read both versions") +
    (s.pulled ? button("bind", "Give the cicada this score") : "");
  put("#controls", controls);
  put(
    "#next",
    s.spools[s.spoolNo]
      ? s.spoolNo < 2
        ? button("next-spool", "Unroll the next spool →")
        : button("floor-2", "Open the checkpoint room →")
      : "",
  );
  $("#kind").textContent = "Same ticket stream · two readings";
  $("#drawing").textContent = "What changes when the divider moves?";
  put(
    "#diagram",
    '<p class="tape-line"><b>Read your bundles in order</b><br>' +
      split
        .map((a) => '<span class="chunk">' + row(a) + "</span>")
        .join(" → ") +
      "</p><p><b>Read everything in one bundle</b> " +
      row(ids) +
      "</p>" +
      (s.pulled
        ? '<div class="tapes">' +
          strip(
            "Score from your bundles",
            row(r.staged) + button("hear-staged", "Hear divided tape"),
          ) +
          strip(
            "Score from one bundle",
            row(r.joined) + button("hear-joined", "Hear joined tape"),
          ) +
          "</div><p>" +
          (same(r.staged, r.joined)
            ? "Both readings agree."
            : "The divider changed the reconstructed score.") +
          " The order calls for " +
          unique(ids).length +
          " distinct strikes.</p>"
        : ""),
  );
}
const namesFor = (n) => Object.fromEntries(n.map((v) => [v, String(v)]));
const select = (k, title, vals, choice) =>
  "<label>" +
  title +
  '<select data-field="' +
  k +
  '">' +
  vals
    .map(
      ([v, t]) =>
        "<option " +
        (String(choice) === String(v) ? "selected" : "") +
        ' value="' +
        v +
        '">' +
        t +
        "</option>",
    )
    .join("") +
  "</select></label>";
const scenarios = [
  [
    "The morning with one less beat",
    "Use the cicada retry, bundle-only deduplication and cadence 100. Predict the live score and what gets reconstructed overnight.",
  ],
  [
    "The encore with a duplicate",
    "Keep every delivery on the retry tape, at cadence 100. Will a stable restart necessarily satisfy the bandleader?",
  ],
  [
    "A snapshot after every step",
    "Keep the retry tape and the bundle-only rule. Set the cadence to 1. What error survives inside the snapshot?",
  ],
  [
    "A genuine second DON",
    "Use the parade tape, remember IDs across bundles, and snapshot at cadence 2. The order includes two separate deep strikes.",
  ],
];
async function loadBook() {
  if (book || loading) return;
  loading = true;
  loadError = false;
  try {
    const res = await fetch("examples/hibiki-native.json");
    if (!res.ok) throw Error();
    const b = await res.json();
    if (
      b.langgraph !== "1.2.24" ||
      b.sqlite_saver !== "3.1.3" ||
      Object.keys(b.cases || {}).length !== keys.length ||
      !keys.every((k) => same(b.cases[k], run(k)))
    )
      throw Error();
    book = b;
  } catch {
    loadError = true;
  } finally {
    loading = false;
    render();
  }
}
const guess = () => ({
  live: Number(s.prediction.live),
  morning: Number(s.prediction.morning),
  tool: s.prediction.tool,
});
function night() {
  const [p, r, n] = s.shiftKey.split("/"),
    trace = run(s.shiftKey),
    end = trace.frames.length - 1,
    live = s.frame >= 0 ? trace.frames[s.frame] : null,
    f = s.reopened ? trace.frames[s.historic] : null;
  title(
    s.free
      ? "Master · Open loft"
      : "Master · Night " + (s.caseNo + 1) + " of 4",
    s.free ? "Choose the band’s next shift" : scenarios[s.caseNo][0],
    s.free
      ? "Try all 27 combinations. Close the shop and inspect any saved step. The bandleader plays only when its ordered IDs match the requested encore."
      : scenarios[s.caseNo][1],
  );
  document
    .querySelectorAll("[data-pad]")
    .forEach((b) => b.removeAttribute("data-next"));
  const opts = (vs, names) => vs.map((v) => [v, names[v]]);
  let controls =
    '<fieldset><legend>Wire the recorder</legend><div class="picks">' +
    select("pattern", "Score", opts(Object.keys(scores), patternNames), p) +
    select("rule", "Memory rule", opts(rules, ruleNames), r) +
    select(
      "cadence",
      "Snapshot cadence",
      opts(cadences, namesFor(cadences)),
      n,
    ) +
    "</div></fieldset>";
  const counts = [
    ["", "Choose…"],
    ["2", "2 entries"],
    ["3", "3 entries"],
    ["4", "4 entries"],
  ];
  controls +=
    '<fieldset><legend>Predict the final score</legend><div class="picks">' +
    select("live", "On stage", counts, s.prediction.live) +
    select("morning", "After restart", counts, s.prediction.morning) +
    select(
      "tool",
      "Morning tool",
      [["", "Choose…"], ...opts(Object.keys(toolNames), toolNames)],
      s.prediction.tool,
    ) +
    "</div></fieldset>" +
    button("start", "Start the shift");
  if (s.frame >= 0 && s.frame < end)
    controls += button("tick", "Deliver the next ticket");
  if (s.frame === end && !s.reopened)
    controls += button("restart", "Close the shop and reopen SQLite");
  if (s.reopened) controls += button("file", "Check against the native run");
  if (loadError)
    controls +=
      "<p>The checkpoint book could not be opened. " +
      button("book", "Retry the native book") +
      "</p>";
  put("#controls", controls);
  put(
    "#next",
    s.free
      ? button("revisit", "Revisit the four nights")
      : s.shifts[s.caseNo]
        ? s.caseNo < 3
          ? button("next-night", "Take the next night shift →")
          : button("free", "Try the open loft")
        : "",
  );
  $("#kind").textContent = "Thread memory · checkpoint → replay → next tool";
  $("#drawing").textContent = "The stage ledger and the morning ledger";
  let diagram =
    "<p>Guest’s requested encore " + row(unique(scores[p])) + "</p>";
  if (live)
    diagram +=
      '<div class="tapes">' +
      strip(
        "On stage · step " + s.frame,
        row(live.live) + button("hear-live", "Hear the live score"),
      ) +
      strip(
        "Checkpoint for this step",
        live.snapshot === null
          ? "No full score stored here."
          : "Full snapshot " + row(live.snapshot),
      ) +
      "</div>";
  if (s.frame === end)
    diagram += "<p><b>Stage tool</b> · " + toolNames[trace.stage.tool] + "</p>";
  if (f) {
    diagram +=
      "<fieldset><legend>Inspect a saved step</legend>" +
      trace.frames
        .map((_, i) => button("history-" + i, "Step " + i, s.historic === i))
        .join("") +
      '</fieldset><div class="tapes">' +
      strip(
        "Full snapshot at selected step",
        f.snapshot === null ? "No full score in this row." : row(f.snapshot),
      ) +
      strip("Hit IDs replayed since the snapshot", row(f.writes)) +
      strip(
        "Reconstructed score",
        row(f.recovered) + button("hear-restored", "Hear reconstructed score"),
      ) +
      "</div><p><b>Morning tool at end of shift</b> · " +
      toolNames[trace.morning.tool] +
      ". " +
      (trace.morning.played.length
        ? "The bandleader releases the remembered score."
        : "The bandleader holds the encore for a ticket check.") +
      "</p>";
  }
  put("#diagram", diagram);
}
function studioRecord() {
  const { deliveries } = perform(s.composition);
  return deliveries.length
    ? {
        rule: s.studioRule,
        cadence: s.studioCadence,
        run: runScore(deliveries, s.studioRule, s.studioCadence),
      }
    : null;
}
function recordingStage() {
  const track = perform(s.composition);
  title(
    "Festival studio",
    "Play your own recording",
    "Strike the deep and bright drums. Each new beat earns a ticket. Tap the cicada to resend your first ticket.",
  );
  put(
    "#controls",
    "<p><b>" +
      track.deliveries.length +
      " / 16 deliveries</b></p>" +
      row(track.deliveries, track.notes),
  );
  put(
    "#next",
    button("studio-finish", "Take my recording to the mixing desk →"),
  );
  $("#kind").textContent = "Tool output → delivery stream → remembered score";
  $("#drawing").textContent = "Your original performance";
  put(
    "#diagram",
    strip("Physical strikes", row(unique(track.deliveries), track.notes)),
  );
  document
    .querySelectorAll("[data-next]")
    .forEach((b) => b.removeAttribute("data-next"));
}
function studio() {
  const { notes: ns, deliveries } = perform(s.composition),
    record = studioRecord();
  const queue = (title, ids, kind) =>
    strip(
      title,
      row(ids, ns) +
        button("studio-hear-" + kind, "Hear " + kind) +
        button("studio-wav-" + kind, "Save " + kind + " WAV"),
    );
  let output =
    '<div class="actions">' +
    button("studio-record", "Record on the big drums") +
    button("studio-don", "Strike DON") +
    button("studio-ka", "Strike KA") +
    button("studio-echo", "Resend ticket #1") +
    button("studio-clear", "Clear my composition") +
    '</div><div class="tapes">' +
    queue("Message stream", deliveries, "stream") +
    queue("Performed score", unique(deliveries), "score") +
    "</div><fieldset><legend>Restart the agent with your recording</legend>" +
    selection("studio-rule", rules, ruleNames, s.studioRule) +
    selection(
      "studio-cadence",
      cadences,
      { 1: "Cadence 1", 2: "Cadence 2", 100: "Cadence 100" },
      s.studioCadence,
    ) +
    "</fieldset>";
  if (record) {
    const f = record.run.frames.at(-1);
    output +=
      '<div class="tapes">' +
      queue("Score on stage", f.live, "live") +
      queue("Score after restart", f.recovered, "morning") +
      "</div><p>Stage tool · " +
      toolNames[record.run.stage.tool] +
      ". Morning tool · " +
      toolNames[record.run.morning.tool] +
      ". Save your journal to replay this original rhythm in native SQLite.</p>";
  }
  put("#studio", output);
  $("#studio-status").textContent = studioMessage;
}
function render() {
  const crests =
    Number(s.sets.length === 2) +
    Number(s.spools.length === 3) +
    Number(s.shifts.length === 4);
  $("#game").hidden = false;
  $("#reward").hidden = crests !== 3;
  $("#awards").textContent = crests + " / 3 crests";
  $("#sound").textContent = s.sound ? "Sound on" : "Sound off";
  $("#sound").setAttribute("aria-pressed", String(s.sound));
  document.querySelectorAll("[data-floor]").forEach((b) => {
    const n = Number(b.dataset.floor);
    b.disabled = n > Math.min(crests, 2);
    if (n === s.floor) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  if (recording) recordingStage();
  else [stage, tape, night][s.floor]();
  if (crests === 3) studio();
  $("#feedback").textContent = recording ? studioMessage : message;
  save();
}
function go(i) {
  recording = false;
  silence();
  s.floor = i;
  message = "";
  render();
  $("#mission").focus();
  if (i === 2) loadBook();
}
function resetTrial() {
  s.frame = -1;
  s.reopened = false;
  s.historic = 0;
}
function download(name, blob) {
  const u = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 5000);
}
function studioAct(a) {
  const t = perform(s.composition);
  if (a.startsWith("studio-rule-") || a.startsWith("studio-cadence-")) {
    if (a.startsWith("studio-rule-")) s.studioRule = a.slice(12);
    else s.studioCadence = Number(a.slice(15));
    studioMessage = "Replayed your recording with the new settings.";
    return;
  }
  if (a === "studio-clear") {
    s.composition = [];
    silence();
    studioMessage = "Blank recording strip.";
    return;
  }
  if (a.startsWith("studio-hear-") || a.startsWith("studio-wav-")) {
    const kind = a.split("-").at(-1),
      stream = kind === "stream",
      f = studioRecord()?.run.frames.at(-1);
    const seq =
      kind === "score"
        ? t.notes
        : pitches(
            stream
              ? t.deliveries
              : kind === "live"
                ? f?.live || []
                : f?.recovered || [],
            t.notes,
          );
    if (!seq.length) {
      studioMessage = "Play a beat before saving or listening.";
      return;
    }
    if (a.includes("wav")) {
      download(
        "hibiki-" + kind + ".wav",
        new Blob([wav(seq)], { type: "audio/wav" }),
      );
      studioMessage = "Saved " + seq.length + " beats as PCM WAV.";
    } else play(seq, stream ? "Messages" : "Performed");
    return;
  }
  const note = a.slice(7);
  try {
    perform([...s.composition, note]);
    s.composition.push(note);
    if (note !== "echo") play([note], "Studio");
    else {
      silence();
      $("#instrument").textContent = "First ticket delivered again";
    }
    studioMessage = "Recorded for this visit.";
  } catch (e) {
    studioMessage = e.message;
  }
}
function act(a) {
  if (a.startsWith("floor-")) return go(Number(a.slice(6)));
  if (a === "studio-record" || a === "studio-finish") {
    recording = a === "studio-record";
    silence();
    studioMessage = recording
      ? "Recorder ready."
      : "Your recording is ready at the mixing desk.";
    $("#instrument").textContent = recording
      ? "Recording your festival tune"
      : "Bandstand ready";
    render();
    const dest = recording
      ? $('[data-pad="don"]')
      : $('[data-act="studio-record"]');
    dest.focus({ preventScroll: true });
    (recording ? $(".scene") : $("#reward")).scrollIntoView({ block: "start" });
    return;
  }
  if (a.startsWith("studio-")) {
    studioAct(a);
    render();
    return;
  }
  if (a === "encore") {
    s.answer = true;
    s.encore = [];
    message = "Tap the drum pads to play back the physical strikes.";
  } else if (a === "clear-encore") {
    s.encore = [];
    message = "Your answer strip is clear.";
  } else if (a === "judge") {
    const t = perform(s.actions);
    if (!same(s.encore, t.notes))
      message =
        "Compare the physical strikes with the delivery IDs. Clear the encore and try again.";
    else {
      s.sets[s.set] = setRecord(s.actions, s.encore);
      message = s.set
        ? "Two separate DON strikes, two different IDs. First crest earned!"
        : "The cicada repeated a message. Your two-beat encore matches the performance.";
    }
  } else if (a === "next-set") {
    s.set = 1;
    s.actions = [];
    s.encore = [];
    s.answer = false;
    message = "A new guest has ordered three real strikes.";
  } else if (a === "audition-stage")
    play(perform(s.actions).notes, "Performed");
  else if (a.startsWith("rule-") || a.startsWith("cut-")) {
    if (a.startsWith("rule-")) s.rule = a.slice(5);
    else s.mask ^= 1 << Number(a.slice(4));
    s.pulled = false;
    message = "Tape changed. Read both versions to compare.";
  } else if (a === "pull") {
    s.pulled = true;
    message = "Both readings used the same ordered tickets.";
  } else if (a === "hear-staged" || a === "hear-joined") {
    const r = spool(cards[s.spoolNo][0], s.rule, s.mask);
    play(pitches(a === "hear-staged" ? r.staged : r.joined), "Tape");
  } else if (a === "bind") {
    const r = spool(cards[s.spoolNo][0], s.rule, s.mask);
    if (!spoolOk(r, s.spoolNo))
      message = "The tape ran. " + spoolBriefs[s.spoolNo];
    else {
      s.spools[s.spoolNo] = r;
      message = [
        "The cicada heard three beats in pieces and two when joined.",
        "Both readings keep the repeated #1. A stable replay can still remember the wrong score.",
        "The same-ID retry disappears and DON #3 survives. Second crest earned!",
      ][s.spoolNo];
    }
  } else if (a === "next-spool") {
    s.spoolNo++;
    s.mask = 0;
    s.rule = "append";
    s.pulled = false;
    message = "The next tape is on the reel.";
  } else if (a === "start") {
    if (!s.free && Object.values(s.prediction).some((v) => !v))
      message =
        "Predict both entry counts and the morning tool before starting.";
    else {
      resetTrial();
      s.frame = 0;
      message = "The stage is open. Deliver one ticket at a time.";
    }
  } else if (a === "tick") {
    s.frame++;
    const ids = scores[s.shiftKey.split("/")[0]],
      id = ids[s.frame - 1];
    if (ids.indexOf(id) !== s.frame - 1) {
      silence();
      $("#instrument").textContent = "Delivery retry · no physical strike";
    } else play([notes[id - 1]], "Stage");
    message = "Delivery #" + id + " reached the memory rule.";
  } else if (a === "restart") {
    s.reopened = true;
    s.historic = s.frame;
    message =
      "The morning reader reopened the thread. Inspect a saved step or listen to the reconstructed score.";
  } else if (a.startsWith("history-")) {
    s.historic = Number(a.slice(8));
    message = "Inspecting checkpoint step " + s.historic + ".";
  } else if (a === "hear-live" || a === "hear-restored") {
    const f = run(s.shiftKey).frames[a === "hear-live" ? s.frame : s.historic];
    play(
      pitches(a === "hear-live" ? f.live : f.recovered),
      a === "hear-live" ? "Live" : "Recovered",
    );
  } else if (a === "book") {
    loadBook();
    message = "Opening the native record book.";
  } else if (a === "file") {
    const result = run(s.shiftKey);
    if (!book) {
      loadBook();
      message = "Wait for the native book, then check again.";
    } else if (!s.free && s.shiftKey !== jobs[s.caseNo])
      message =
        "This is a valid shift. Match the guest’s requested score, rule and cadence.";
    else if (!s.free && !same(guess(), forecast(result)))
      message =
        "The native ledger agrees with the diagram. Recheck the two counts and the morning tool, then file again.";
    else {
      if (!s.free)
        s.shifts[s.caseNo] = {
          key: s.shiftKey,
          prediction: guess(),
          run: result,
        };
      message =
        (s.shifts.length === 4 ? "Third crest earned. " : "") +
        "Matched the native SQLite restart. " +
        toolNames[result.morning.tool] +
        ".";
    }
  } else if (["next-night", "free", "revisit"].includes(a)) {
    s.free = a === "free";
    s.caseNo = a === "next-night" ? s.caseNo + 1 : 0;
    if (a === "revisit") s.shiftKey = jobs[0];
    s.prediction = neutral();
    resetTrial();
    message = "A fresh night shift is ready.";
  }
  render();
}
$("#game").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.floor !== undefined) return go(Number(b.dataset.floor));
  if (b.dataset.pad) return hit(b.dataset.pad);
  const a = b.dataset.act;
  if (!a) return;
  act(a);
  if (a.startsWith("floor-") || a === "studio-record" || a === "studio-finish")
    return;
  if (["next-set", "next-spool", "next-night"].includes(a))
    $("#mission").focus();
  else if (!b.isConnected)
    document
      .querySelector('[data-act="' + a + '"]')
      ?.focus({ preventScroll: true });
});
document.addEventListener("keydown", (e) => {
  if (
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.repeat ||
    e.target.closest("input,select,textarea,[contenteditable=true]")
  )
    return;
  const k = e.key.toLowerCase();
  if (k === "d" || k === "k") {
    e.preventDefault();
    hit(k === "d" ? "don" : "ka");
  }
});
$("#controls").addEventListener("change", (e) => {
  const k = e.target.dataset.field;
  if (!k) return;
  const v = e.target.value;
  if (["pattern", "rule", "cadence"].includes(k)) {
    const parts = s.shiftKey.split("/");
    parts[{ pattern: 0, rule: 1, cadence: 2 }[k]] = v;
    s.shiftKey = parts.join("/");
    resetTrial();
    message = "Changed the recorder. Start a fresh shift.";
  } else {
    s.prediction[k] = v;
    message = "Prediction updated.";
  }
  render();
  $('[data-field="' + k + '"]').focus({ preventScroll: true });
});
$("#sound").addEventListener("click", () => {
  s.sound = !s.sound;
  silence();
  render();
});
$("#journal").addEventListener("click", () => {
  try {
    const j = {
      version: 1,
      sets: s.sets,
      spools: s.spools,
      shifts: s.shifts,
      composition: s.composition,
      studio: studioRecord(),
    };
    review(j);
    download(
      "hibiki-journal.json",
      new Blob([JSON.stringify(j, null, 2)], { type: "application/json" }),
    );
    studioMessage = "Journal checked and saved.";
  } catch {
    studioMessage = "A recorded rehearsal needs another check.";
  }
  render();
});
restore();
render();
if (s.floor === 2) loadBook();
