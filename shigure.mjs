import {
  audit,
  chapters,
  cuts,
  defaults,
  initial,
  instruments,
  melody,
  play,
  policies,
  readFrame,
  valid,
} from "./shigure-engine.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-shigure-parade-v1",
  names = Object.keys(chapters);
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
let chapter = names.includes(saved.chapter) ? saved.chapter : names[0],
  state = initial(chapter),
  moves = [];
for (const a of Array.isArray(saved.moves) ? saved.moves.slice(0, 32) : []) {
  if (typeof a !== "string") break;
  const next = play(state, a);
  if (!next) break;
  state = next;
  moves.push(a);
}
const badges = new Set(
  (Array.isArray(saved.earned) ? saved.earned : []).filter((s) =>
    [...names, "full", "short"].includes(s),
  ),
);
let last = valid(saved.policy) ? audit(saved.policy) : null,
  enabled = false,
  ctx;
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        chapter,
        moves,
        earned: [...badges],
        policy: last?.policy,
      }),
    );
  } catch {}
}
function btn(parent, label, id, fn) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.dataset.action = id;
  b.onclick = fn;
  parent.append(b);
  return b;
}
function line(parent, tag, text) {
  const e = document.createElement(tag);
  e.textContent = text;
  parent.append(e);
  return e;
}
function tune(pad) {
  if (!enabled) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const time = ctx.currentTime,
      osc = ctx.createOscillator(),
      gain = ctx.createGain();
    const [a, b, decay, type] = {
      bell: [790, 765, 0.32, "sine"],
      drum: [160, 66, 0.2, "sine"],
      bamboo: [680, 300, 0.065, "triangle"],
    }[pad];
    osc.type = type;
    osc.frequency.setValueAtTime(a, time);
    osc.frequency.exponentialRampToValueAtTime(b, time + decay);
    gain.gain.setValueAtTime(0.1, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decay);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + decay);
  } catch {
    enabled = false;
    $("sound").textContent = "Sound unavailable";
    $("sound").setAttribute("aria-pressed", "false");
  }
}
$("sound").onclick = () => {
  enabled = !enabled;
  $("sound").setAttribute("aria-pressed", String(enabled));
  $("sound").textContent = enabled ? "Sound on" : "Sound off";
  if (enabled) tune("bell");
};
function act(action) {
  const prior = state,
    next = play(state, action);
  if (!next) return;
  if (
    prior.next !== next.next ||
    prior.phase !== next.phase ||
    prior.parts !== next.parts
  )
    moves.push(action);
  state = next;
  if (state.phase === "end" && state.status === "charm") badges.add(chapter);
  if (
    Object.hasOwn(instruments, action) &&
    next.score.length > prior.score.length
  ) {
    const pad = document.querySelector('[data-pad="' + action + '"]');
    pad.classList.remove("hit");
    void pad.offsetWidth;
    pad.classList.add("hit");
    tune(action);
  }
  draw();
}
function choose(id) {
  chapter = id;
  state = initial(id);
  moves = [];
  draw();
}
for (const k of names) btn($("chapters"), "", k, () => choose(k));
btn($("chapters"), "Night rehearsal ↓", "lab", visitLab);
function visitLab() {
  $("lab").scrollIntoView();
  $("cursor").focus({ preventScroll: true });
}
function stamps() {
  $("charms").value = badges.size + " / 7 charms";
  for (const [i, id] of names.entries()) {
    const b = $("chapters").querySelector('[data-action="' + id + '"]');
    b.textContent =
      (badges.has(id) ? "✓ " : "") + (i + 1) + " · " + chapters[id].name;
    b.setAttribute("aria-pressed", chapter === id);
  }
}
function draw() {
  const s = state,
    c = chapters[chapter],
    actions = $("actions");
  const active = actions.contains(document.activeElement)
    ? document.activeElement.dataset.action
    : null;
  $("level").textContent = c.level;
  $("mission").textContent = c.name;
  $("goal").textContent = c.goal;
  $("example").textContent = c.example;
  $("signal").textContent = s.message;
  $("wire").textContent = "Event " + s.received;
  $("applied").textContent = "Through cue " + s.applied;
  $("seal").textContent = s.sealed
    ? "Closing seal received"
    : s.phase === "end" && chapter === "archive"
      ? "Keeper has the case"
      : "Waiting for seal";
  $("score").replaceChildren();
  if (!s.score.length) $("score").textContent = "Blank score";
  s.score.forEach((id, i) => {
    const tag = line(
      $("score"),
      "span",
      id + " · " + instruments[melody[id - 1]],
    );
    if (s.score.indexOf(id) !== i) tag.className = "echo";
  });
  actions.replaceChildren();
  const offer = (a, l) => btn(actions, l, a, () => act(a));
  if (s.phase === "feed")
    offer(
      "pull",
      s.parts === 1
        ? "Read the remaining character and data"
        : s.parts === 2
          ? "Read the frame’s blank line"
          : s.next === 5
            ? "Read the conductor’s seal"
            : "Pull the next ribbon",
    );
  if (s.phase === "storm") offer("storm", "Open the storm slip");
  if (s.phase === "resume") {
    offer("received", "Use dispatched event " + s.received);
    offer("applied", "Use saved position " + s.applied);
    offer("pulse", "Use heartbeat 90");
  }
  if (s.phase === "expired") {
    offer("keeper", "Hand off the missing cue");
    offer("skip", "Start at the archive’s first cue");
  }
  if (s.phase === "ready" && s.score.includes(s.next))
    offer("receipt", "Check the inked cue ID");
  $("frame").hidden = !s.view;
  $("raw").textContent = s.view.replace(/\n/g, "↵\n");
  $("bytes").textContent =
    s.phase === "resume" && chapter === "wire"
      ? "Last byte E9 · connection closed before dispatch"
      : s.parts
        ? readFrame(s.next, s.parts).bytes + " bytes received for this frame"
        : "Last frame shown above";
  $("advance").hidden = s.status !== "charm";
  $("advance").textContent =
    chapter === "archive" ? "Enter night rehearsal ↓" : "Next rehearsal →";
  document.querySelectorAll("[data-pad]").forEach((b) => {
    b.disabled = s.phase === "end";
  });
  if (active) {
    const target =
      [...actions.querySelectorAll("button")].find(
        (b) => b.dataset.action === active,
      ) ||
      actions.querySelector("button") ||
      (s.phase === "ready"
        ? document.querySelector('[data-pad="' + melody[s.next - 1] + '"]')
        : !$("advance").hidden
          ? $("advance")
          : null);
    target?.focus({ preventScroll: true });
  }
  stamps();
  save();
}
$("retry").onclick = () => choose(chapter);
$("advance").onclick = () => {
  if (chapter === names.at(-1)) visitLab();
  else {
    choose(names[names.indexOf(chapter) + 1]);
    $("mission").scrollIntoView({ block: "start" });
    $("actions").querySelector("button")?.focus({ preventScroll: true });
  }
};
document
  .querySelectorAll("[data-pad]")
  .forEach((b) => (b.onclick = () => act(b.dataset.pad)));
document.addEventListener("keydown", (e) => {
  if (
    e.repeat ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.shiftKey ||
    !["1", "2", "3"].includes(e.key) ||
    !e.target.closest("#stage")
  )
    return;
  e.preventDefault();
  act(Object.keys(instruments)[Number(e.key) - 1]);
});
for (const [k, choices] of Object.entries(policies)) {
  for (const [v, title] of Object.entries(choices))
    $(k).add(new Option(title, v));
  $(k).value = (last?.policy ?? defaults)[k];
}
function selected() {
  return Object.fromEntries(Object.keys(policies).map((k) => [k, $(k).value]));
}
const labels = {
  exact: "exact score",
  damaged: "damaged score",
  handoff: "keeper handoff",
  invalid: "cursor rejected",
};
function sequence(xs) {
  return xs.length ? xs.join(" → ") : "none";
}
function render(note, previous) {
  const r = $("report"),
    book = $("casebook");
  r.replaceChildren();
  book.replaceChildren();
  const t = last.totals;
  line(
    r,
    "h3",
    t.exact +
      " exact · " +
      t.damaged +
      " damaged · " +
      t.handoff +
      " handoffs · " +
      t.invalid +
      " rejected",
  );
  line(
    r,
    "p",
    Object.entries(last.policy)
      .map(([k, v]) => policies[k][v])
      .join(" · "),
  );
  if (previous)
    line(
      r,
      "p",
      "Previous rehearsal · " +
        previous.totals.exact +
        " exact, " +
        previous.totals.damaged +
        " damaged, " +
        previous.totals.handoff +
        " handed off, " +
        previous.totals.invalid +
        " rejected.",
    );
  if (note) line(r, "p", note).className = "feedback";
  for (const run of last.runs) {
    const d = document.createElement("details");
    d.dataset.case = run.fault + "-" + run.cut;
    line(
      d,
      "summary",
      "Cue " + run.fault + " · " + cuts[run.cut] + " · " + labels[run.status],
    );
    line(
      d,
      "p",
      "At restart · received " +
        run.before.received +
        ", saved through " +
        run.before.applied +
        ", inked score " +
        sequence(run.before.score) +
        ".",
    );
    line(
      d,
      "p",
      "Requested after " +
        run.resume +
        ". Archive begins at " +
        run.floor +
        ". Events replayed · " +
        sequence(run.attempts) +
        ".",
    );
    line(
      d,
      "p",
      "Final score · " +
        sequence(run.score) +
        ". Missing · " +
        sequence(run.missing) +
        ". Repeats · " +
        sequence(run.duplicates) +
        ". " +
        (run.sealed ? "Closing seal received." : "No closing seal."),
    );
    book.append(d);
  }
  $("download").hidden = false;
  stamps();
  save();
}
$("policy").onsubmit = (e) => {
  e.preventDefault();
  const old = last;
  last = audit(selected());
  const t = last.totals,
    want =
      t.exact === 8
        ? "all"
        : t.handoff > 0 && !t.damaged && !t.invalid
          ? "handoff"
          : "other",
    guess = $("forecast").value;
  let note = !guess
    ? "Choose a forecast and run again to test your explanation."
    : guess !== want
      ? "Check the failed cases and try your forecast again."
      : "Your forecast matches the recorded outcomes.";
  if (guess === want && t.exact === 8) {
    badges.add("full");
    note =
      "Storm compass earned. All eight recorded scores match. Now shorten history and try handing off the gap.";
  }
  if (
    guess === want &&
    last.policy.retention === "short" &&
    t.exact === 2 &&
    t.handoff === 6
  ) {
    badges.add("short");
    note =
      "Keeper’s lantern earned. Two cases finished exactly and six missing-history cases reached the keeper.";
  }
  $("download-note").textContent = "";
  render(note, old);
};
$("download").onclick = async () => {
  const policy = { ...last.policy };
  try {
    const res = await fetch("examples/shigure_score.py");
    if (!res.ok) throw Error();
    const src = (await res.text()).replace(
        "SETTINGS = None",
        () =>
          "SETTINGS = json.loads(" +
          JSON.stringify(JSON.stringify(policy)) +
          ")",
      ),
      url = URL.createObjectURL(new Blob([src], { type: "text/x-python" })),
      a = document.createElement("a");
    a.href = url;
    a.download = "shigure_score.py";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    $("download-note").textContent =
      "Run python3 shigure_score.py for the SQLite rehearsal, or add --serve to open the live local stream.";
  } catch {
    $("download-note").textContent =
      "The download could not be opened. Try again.";
  }
};
draw();
if (last) render("", null);
