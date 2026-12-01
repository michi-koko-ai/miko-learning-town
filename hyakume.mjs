import {
  acts,
  counters,
  cues,
  effects,
  performance,
  predictions,
  tickets,
} from "./hyakume-engine.mjs";

const $ = (id) => document.getElementById(id);
const storageKey = "miko-hyakume-stage-v1";
const controls = ["counter", "read", "effect"];
function saved() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}
const book = saved();
function draftFor(index) {
  return {
    index,
    cue: "",
    counter: "append",
    read: "",
    effect: "",
    beat: 0,
    hint: false,
  };
}
let draft = draftFor(0);
function safeRun(row) {
  return (
    row &&
    Object.hasOwn(tickets, row.ticket) &&
    Object.hasOwn(cues, row.cue) &&
    Object.hasOwn(counters, row.counter)
  );
}
let pins = Array.isArray(book.pins) ? book.pins.filter(safeRun).slice(-2) : [];
const earned = new Set(
  Array.isArray(book.earned)
    ? book.earned.filter((id) => acts.some((a) => a.id === id))
    : [],
);
if (Number.isInteger(book.draft?.index) && acts[book.draft.index]) {
  const d = book.draft;
  draft = draftFor(d.index);
  if (Object.hasOwn(cues, d.cue)) draft.cue = d.cue;
  if (Object.hasOwn(counters, d.counter)) draft.counter = d.counter;
  if (["yes", "no"].includes(d.read)) draft.read = d.read;
  if (Object.hasOwn(effects, d.effect)) draft.effect = d.effect;
  if (d.hint === true) draft.hint = true;
  if (ready() && Number.isInteger(d.beat))
    draft.beat = Math.max(0, Math.min(d.beat, frames().length));
}

function save() {
  const latest = saved();
  if (Array.isArray(latest.earned))
    for (const a of acts) if (latest.earned.includes(a.id)) earned.add(a.id);
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ earned: [...earned], pins, draft }),
    );
  } catch {}
}
function act() {
  return acts[draft.index];
}
function prop() {
  return tickets[act().ticket];
}
function ready() {
  return draft.cue && draft.read && draft.effect;
}
function frames() {
  return performance(prop(), draft.cue, draft.counter);
}
function setOptions(id, items) {
  for (const [value, label] of Object.entries(items))
    $(id).add(new Option(label, value));
}
const cueButtons = Object.entries(cues).map(([key, label]) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.dataset.cue = key;
  button.addEventListener("click", () => {
    draft.cue = key;
    save();
    render();
  });
  $("cue-rail").append(button);
  return button;
});
setOptions("counter", counters);
setOptions("effect", effects);

function showAct(index, focus = true) {
  draft = draftFor(index);
  save();
  render();
  if (focus) $("act-title").focus();
}
const actButtons = acts.map((a, i) => {
  const button = document.createElement("button");
  button.addEventListener("click", () => {
    if (draft.index !== i) showAct(i);
  });
  $("acts").append(button);
  return button;
});
function showPins() {
  const holder = $("pins");
  holder.replaceChildren();
  if (!pins.length) {
    holder.textContent = "Your pinned performances will appear here.";
    return;
  }
  for (const run of pins) {
    const ticket = tickets[run.ticket],
      final = performance(ticket, run.cue, run.counter).at(-1);
    const stub = document.createElement("article");
    stub.className = "stub";
    const title = document.createElement("strong");
    title.textContent = ticket.order + " · " + cues[run.cue];
    stub.append(title);
    for (const text of [
      counters[run.counter],
      "New tool calls · " +
        (final.calls
          .map(([name, desk]) => name + "(" + desk + ")")
          .join(" → ") || "none"),
      "Receipts · " + final.receipts.join(" → "),
      "Outcome · " + effects[final.effect],
    ]) {
      const p = document.createElement("p");
      p.textContent = text;
      stub.append(p);
    }
    holder.append(stub);
  }
  const clear = document.createElement("button");
  clear.textContent = "Clear the pins";
  clear.addEventListener("click", () => {
    pins = [];
    save();
    render();
    $("pins").setAttribute("tabindex", "-1");
    $("pins").focus();
  });
  holder.append(clear);
}
function report(end) {
  const expected = predictions(end);
  if (
    draft.cue !== act().cue ||
    (draft.counter !== act().counter && end.effect !== "quiet")
  ) {
    return (
      "Read the mission again. This performance used “" +
      cues[draft.cue] +
      "” and “" +
      counters[draft.counter] +
      "”. Compare the call list and receipt rail with the keeper’s request, then rewind."
    );
  }
  if (draft.read !== expected.read || draft.effect !== expected.effect) {
    const read =
      expected.read === "yes"
        ? "The tools show a fresh lookup."
        : "There was no fresh lookup.";
    return (
      read +
      " The observed outcome was “" +
      effects[end.effect] +
      "”. Rewind and predict both parts to light the lantern."
    );
  }
  return "";
}
function render() {
  const a = act(),
    t = prop();
  const script = draft.beat ? frames() : [],
    shown = script.slice(0, draft.beat),
    last = shown.at(-1);
  const done = Boolean(last && draft.beat === script.length);
  const correction = done ? report(last) : "";
  if (done && !correction && !earned.has(a.id)) {
    earned.add(a.id);
    save();
  }
  for (const [i, b] of actButtons.entries()) {
    b.textContent =
      (earned.has(acts[i].id) ? "✦ " : "") +
      String(i + 1) +
      " · " +
      acts[i].name;
    b.setAttribute("aria-pressed", String(i === draft.index));
  }
  $("count").textContent = earned.size + " / " + acts.length + " lanterns";
  $("tier").textContent = a.tier + " · Act " + (draft.index + 1);
  $("act-title").textContent = a.name;
  $("lesson").textContent = a.lesson;
  $("task").textContent = a.task;
  $("ticket").textContent =
    t.order +
    " · " +
    t.prop +
    " · Originally delivered to " +
    t.old +
    ". Today’s register lists " +
    t.live +
    ".";
  $("original").textContent = t.old;
  $("live").textContent = t.live;
  $("case").textContent = last ? last.desk || "No desk yet" : "Waiting for cue";
  const rail = last?.receipts || [t.old];
  $("rail").textContent = rail.length + " · " + rail.join(" → ");
  for (const node of document.querySelectorAll("[data-stop]")) {
    if (node.dataset.stop === last?.stop)
      node.setAttribute("aria-current", "step");
    else node.removeAttribute("aria-current");
  }
  $("puppet-stage").dataset.scene = last?.stop || "waiting";
  $("baku-puppet").hidden = a.id !== "baku";
  $("baku-puppet").dataset.mood =
    done && !correction ? "bow" : last?.effect === "new" ? "snatch" : "watch";
  $("reward").hidden = earned.size !== acts.length;
  for (const b of cueButtons)
    b.setAttribute("aria-pressed", String(b.dataset.cue === draft.cue));
  for (const id of controls) $(id).value = draft[id];
  $("controls").disabled = draft.beat > 0;
  $("hint").disabled = Boolean(draft.beat || draft.hint);
  $("hint-text").textContent = draft.hint ? "Michi’s hint · " + a.hint : "";
  $("fork-note").hidden = draft.cue !== "fork";
  $("fork-note").textContent =
    "Branch edit · Michi writes " + t.edit + " on a copy of the page.";
  $("bell").disabled = !ready() || done;
  $("bell").textContent =
    draft.beat && !done ? "♫ Ring for the next step" : "♫ Ring the stage bell";
  $("reset").hidden = !draft.beat;
  $("events").replaceChildren();
  for (const line of [
    "Before the rehearsal, " + t.order + " had one " + t.old + " receipt.",
    ...shown.map((s) => s.line),
  ]) {
    const li = document.createElement("li");
    li.textContent = line;
    $("events").append(li);
  }
  $("status").textContent = !draft.beat
    ? ready()
      ? "Your predictions are set. Ring the bell to open the case."
      : "Choose a cue and predict the lookup and receipt before ringing the bell."
    : done
      ? correction
        ? "The curtain falls. Check the performance below."
        : "✦ Lantern lit · " + a.name
      : last.line;
  $("outcome").textContent = done
    ? correction ||
      (a.id === "baku"
        ? "The Baku leaves one receipt on the rail. The changed destination needs a separate amendment."
        : a.lesson)
    : "";
  $("pin").hidden = !done;
  $("next").hidden =
    !done || Boolean(correction) || draft.index === acts.length - 1;
  showPins();
}
for (const id of controls)
  $(id).addEventListener("change", () => {
    draft[id] = $(id).value;
    save();
    render();
  });
$("hint").addEventListener("click", () => {
  draft.hint = true;
  save();
  render();
});
$("bell").addEventListener("click", () => {
  if (!ready() || draft.beat >= frames().length) return;
  draft.beat++;
  save();
  render();
  if ($("bell").disabled && !$("next").hidden)
    $("next").focus({ preventScroll: true });
});
$("reset").addEventListener("click", () => {
  draft.beat = 0;
  draft.read = "";
  draft.effect = "";
  save();
  render();
  cueButtons.find((b) => b.dataset.cue === draft.cue)?.focus();
});
$("next").addEventListener("click", () => showAct(draft.index + 1));
$("pin").addEventListener("click", () => {
  if (pins.length && pins[0].ticket !== act().ticket) {
    $("outcome").textContent =
      "Your notebook holds a different order. Clear the pins before starting a new comparison.";
    return;
  }
  const run = { ticket: act().ticket, cue: draft.cue, counter: draft.counter };
  if (pins.some((p) => p.cue === run.cue && p.counter === run.counter)) {
    $("outcome").textContent =
      "This performance is already pinned. Change the cue or counter for a comparison.";
    return;
  }
  pins = [...pins, run].slice(-2);
  save();
  render();
  $("outcome").textContent = "Pinned to the theatre notebook below.";
});
render();
