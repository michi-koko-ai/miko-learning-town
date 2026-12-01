import {
  alarm,
  audit,
  detectors,
  responses,
  start,
  step,
  waits,
} from "./suirin-engine.mjs";
const $ = (id) => document.getElementById(id);
const file = await fetch("examples/suirin-orders.json");
if (!file.ok) throw new Error("The mill order book could not be opened");
const { practice, night } = await file.json(),
  key = "miko-suirin-lift-v1";
const defaults = {
  detector: "call",
  patience: 2,
  response: "repair",
  wait: "fit",
};
function valid(r) {
  return (
    r &&
    [r.detector, r.response, r.wait].every((v) => typeof v === "string") &&
    Object.hasOwn(detectors, r.detector) &&
    [2, 3, 4].includes(r.patience) &&
    Object.hasOwn(responses, r.response) &&
    Object.hasOwn(waits, r.wait)
  );
}
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
let order = practice.find((o) => o.id === saved.order) || practice[0],
  state = start();
for (const a of Array.isArray(saved.actions)
  ? saved.actions.slice(0, order.limit)
  : []) {
  const n = step(order, state, a);
  if (!n) break;
  state = n;
}
const earned = new Set(
  (Array.isArray(saved.earned) ? saved.earned : []).filter(
    (k) => k === "brass" || practice.some((o) => o.id === k),
  ),
);
let last = valid(saved.rule) ? audit(night, saved.rule) : null;
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        order: order.id,
        actions: state.events.map((e) => e.act),
        earned: [...earned],
        rule: last?.rule,
      }),
    );
  } catch {}
}
const hints = {
  blue: "Turn four times. Compare the tool name and the tile number after each turn.",
  peach: "Watch two crank receipts before choosing a different belt.",
  ribbon:
    "Let the diverter repeat east → west twice. Then route the hopper around the faulty diverter.",
  stamp:
    "The press lifts, aligns and seats each tile. Watch the middle slot between finished tiles.",
  glaze:
    "Read the kiln ticket. Each poll spends a decision. Waiting for the due signal spends one decision.",
  moon: "Read the kiln ticket and compare its due tick with closing time before calling the keeper.",
};
const lessons = {
  blue: "The tool name repeated four times. A different tile reached the rack each time.",
  peach:
    "The slip number advanced while the axle slipped. The spare belt turned the same crank into useful work.",
  ribbon:
    "Four different-looking slips described two passes through the same east–west cycle. The spare belt let the hopper empty.",
  stamp:
    "Six useful turns seated two tiles. The raised and aligned stages made progress visible between deliveries.",
  glaze:
    "A live ticket and one wait left three decisions for seating the order.",
  moon: "A real job can still finish too late. Koko passed the keeper its job ID and due time.",
};
function purposeMet() {
  const es = state.events,
    turns = es.findIndex((e) => e.act === "switch");
  if (order.id === "moon")
    return state.status === "handed" && state.handle?.due > order.deadline;
  if (state.status !== "served") return false;
  if (order.id === "peach") return turns >= 2;
  if (order.id === "ribbon") return turns >= 4;
  if (order.id === "glaze") return es.some((e) => e.act === "wait");
  return true;
}
const fmt = (e) =>
  e.tool +
  " → " +
  e.observation +
  " · tick " +
  e.tick +
  " · rack " +
  e.rack +
  " · mark " +
  e.rank;
function historyList(node, events) {
  node.replaceChildren(
    ...events.map((e, i) => {
      const li = document.createElement("li");
      li.textContent = "Slip " + (i + 1) + " · " + fmt(e);
      return li;
    }),
  );
}
function updateCharms() {
  $("charms").value = earned.size + " / 7 charms";
  document.querySelectorAll("#orders button").forEach((b, i) => {
    b.textContent =
      (earned.has(practice[i].id) ? "✓ " : "") +
      (i + 1) +
      " · " +
      practice[i].title;
    b.setAttribute("aria-pressed", practice[i] === order);
  });
}
function paint() {
  const e = state.events.at(-1),
    done = state.status !== "running",
    won = purposeMet(),
    mark = state.rack * 3 + state.phase;
  if (won) earned.add(order.id);
  updateCharms();
  $("order-title").textContent = order.title;
  $("assignment").textContent = order.goal;
  $("rack-count").textContent =
    state.rack + " / " + order.tiles + " tiles seated";
  $("tiles").replaceChildren(
    ...Array.from({ length: order.tiles }, (_, i) => {
      const t = document.createElement("i");
      t.className =
        "tile" +
        (i < state.rack
          ? " filled"
          : i === state.rack && state.phase
            ? " staged"
            : "");
      return t;
    }),
  );
  $("position").textContent =
    ["Press clear", "Tile raised", "Tile aligned"][state.phase] +
    " · gate " +
    state.gate;
  $("clock").textContent = "Clock " + state.tick + " / " + order.deadline;
  $("decisions").textContent = "Decisions " + state.calls + " / " + order.limit;
  $("belt").textContent = state.spare ? "Spare belt" : "Main belt";
  document
    .querySelector(".flywheel")
    .style.setProperty(
      "--angle",
      state.events.filter((v) => v.act === "step").length * 67 + "deg",
    );
  document.querySelectorAll("[data-move]").forEach((b) => {
    const a = b.dataset.move;
    b.disabled =
      done ||
      (a === "switch" && state.spare) ||
      (a === "wait" && (!state.handle || state.handle.due <= state.tick));
  });
  $("signal").classList.toggle("failure", done && !won);
  $("signal").textContent = won
    ? "Enamel tile earned. " + lessons[order.id]
    : done
      ? (state.status === "served"
          ? "Order delivered. Replay to demonstrate this lesson. "
          : state.status === "handed"
            ? "Keeper took the order. "
            : state.status === "limit"
              ? "Decision budget spent. "
              : "The closing bell rang. ") + hints[order.id]
      : e
        ? "Slip " +
          state.calls +
          " · " +
          e.observation +
          ". " +
          (order.id === "blue" && state.rack === 2
            ? "Both calls were turn_wheel, yet two different tiles arrived."
            : hints[order.id])
        : hints[order.id];
  $("advance").hidden = !won;
  $("advance").textContent =
    order === practice.at(-1) ? "Try the night shift →" : "Next order →";
  $("trace-tool").textContent = e?.tool || "Choose a move";
  $("trace-result").textContent = e?.observation || "No receipt yet";
  $("trace-progress").textContent = mark + " progress marks";
  $("ticket").textContent = state.handle
    ? "Ticket " +
      state.handle.id +
      " · due " +
      state.handle.due +
      " · closing " +
      order.deadline
    : "Each seated tile earns three progress marks. A tile in the press earns one for lifting and another for alignment.";
  $("lamps").replaceChildren(
    ...Object.entries(detectors).map(([id, title]) => {
      const on = alarm(state, id, 2),
        li = document.createElement("li");
      li.dataset.on = on;
      li.textContent = (on ? "Bell · " : "Quiet · ") + title;
      return li;
    }),
  );
  historyList($("history"), state.events);
  save();
}
function setOrder(o) {
  order = o;
  state = start();
  paint();
}
practice.forEach((o) => {
  const b = document.createElement("button");
  b.dataset.order = o.id;
  b.onclick = () => setOrder(o);
  $("orders").append(b);
});
document.querySelectorAll("[data-move]").forEach(
  (b) =>
    (b.onclick = () => {
      const n = step(order, state, b.dataset.move);
      if (n) {
        state = n;
        paint();
      }
    }),
);
$("retry").onclick = () => setOrder(order);
$("advance").onclick = () => {
  const i = practice.indexOf(order);
  if (i === practice.length - 1) $("detector").focus();
  else {
    setOrder(practice[i + 1]);
    document.querySelector(".wheel-action").focus();
  }
};
function choices(id, values) {
  for (const [k, v] of Object.entries(values)) $(id).add(new Option(v, k));
}
choices("detector", detectors);
choices("response", responses);
choices("waiting", waits);
const initial = last?.rule || defaults;
$("detector").value = initial.detector;
$("patience").value = initial.patience;
$("response").value = initial.response;
$("waiting").value = initial.wait;
const summary = (t) =>
  t.served +
  " deliveries · " +
  t.appropriate +
  " necessary handoffs · " +
  t.early +
  " early handoffs · " +
  t.expired +
  " expired · " +
  t.decisions +
  " decisions · " +
  t.ticks +
  " ticks";
function showAudit(previous) {
  const a = $("audit");
  a.replaceChildren();
  const h = document.createElement("h3"),
    p = document.createElement("p");
  h.textContent =
    last.totals.served === 6 && last.totals.appropriate === 2
      ? "Brass wheel earned"
      : "Night shift results";
  if (h.textContent === "Brass wheel earned") earned.add("brass");
  p.textContent = summary(last.totals);
  a.append(h, p);
  if (previous) {
    const prior = document.createElement("p");
    prior.textContent =
      "Previous shift · " +
      detectors[previous.rule.detector] +
      " · " +
      summary(previous.totals);
    a.append(prior);
  }
  last.runs.forEach((r, i) => {
    const d = document.createElement("details"),
      s = document.createElement("summary"),
      l = document.createElement("ol");
    s.textContent =
      night[i].title +
      " · " +
      {
        served: "delivered",
        handed: "keeper handoff",
        clock: "closing bell",
        limit: "decision limit",
      }[r.status] +
      " · " +
      r.rack +
      "/" +
      night[i].tiles +
      " tiles";
    historyList(l, r.events);
    d.append(s, l);
    a.append(d);
  });
  $("download").hidden = false;
  updateCharms();
  save();
}
$("rulebook").onsubmit = (event) => {
  event.preventDefault();
  const previous = last;
  last = audit(night, {
    detector: $("detector").value,
    patience: Number($("patience").value),
    response: $("response").value,
    wait: $("waiting").value,
  });
  $("file-status").textContent = "";
  showAudit(previous);
};
$("download").onclick = async () => {
  const completed = last;
  if (!completed) return;
  try {
    const r = await fetch("examples/suirin_wheel.py");
    if (!r.ok) throw new Error();
    const py = await r.text();
    const embed = (x) =>
      "json.loads(" + JSON.stringify(JSON.stringify(x)) + ")";
    const text = py
      .replace("ORDERS = None", () => "ORDERS = " + embed(night))
      .replace("SETTINGS = None", () => "SETTINGS = " + embed(completed.rule));
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/x-python" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "suirin_wheel.py";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    $("file-status").textContent =
      "Run python3 suirin_wheel.py to replay these eight orders. The files move in a temporary mill. Its clock is simulated.";
  } catch {
    $("file-status").textContent =
      "The program could not be downloaded. Try again.";
  }
};
paint();
if (last) showAudit(null);
