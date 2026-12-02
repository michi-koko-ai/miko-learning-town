import {
  events,
  desks,
  mail,
  challenges,
  offsets,
  masks,
  dependencies,
  relation,
  stamp,
  validOrder,
  vectors,
  path,
  wall,
} from "./examples/toki.mjs";
const $ = (id) => document.getElementById(id),
  byId = Object.fromEntries(events.map((e) => [e.id, e]));
const key = "miko-toki-v1",
  labels = {
    before: "First came before second",
    after: "Second came before first",
    concurrent: "Concurrent in the complete trace",
    unknown: "The trace cannot tell",
  };
const initial = {
  level: 0,
  order: [],
  answers: [],
  wiring: 0,
  printed: false,
  charms: [],
  stock: "stocked",
  attributed: false,
  experiment: null,
};
function validTrial(e) {
  return (
    e &&
    offsets.includes(e.offset) &&
    masks.includes(e.mask) &&
    byId[e.left] &&
    byId[e.right] &&
    e.left !== e.right &&
    e.verdict === relation(e.left, e.right, e.mask)
  );
}
function restore() {
  const s = structuredClone(initial);
  try {
    const old = JSON.parse(localStorage.getItem(key));
    if (!old) return s;
    if ([0, 1, 2].includes(old.level)) s.level = old.level;
    if (validOrder(old.order)) s.order = old.order;
    if (Array.isArray(old.answers))
      for (
        let i = 0;
        i < Math.min(old.answers.length, challenges.length);
        i++
      ) {
        const q = challenges[i];
        if (old.answers[i] !== relation(q.left, q.right, q.mask)) break;
        s.answers.push(old.answers[i]);
      }
    if (Number.isInteger(old.wiring) && old.wiring >= 0 && old.wiring < 16)
      s.wiring = old.wiring;
    s.printed = old.printed === true;
    s.charms = [0, 1, 2].filter(
      (i) => Array.isArray(old.charms) && old.charms.includes(i),
    );
    s.attributed = old.attributed === true;
    if (old.stock === "empty") s.stock = "empty";
    if (validTrial(old.experiment)) s.experiment = old.experiment;
  } catch {}
  return s;
}
const state = restore(),
  clock = vectors();
let fixtures,
  note = "";
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {}
}
function award(n) {
  if (!state.charms.includes(n)) state.charms.push(n);
}
function deskName(id) {
  return desks[id[0]];
}
function action(id, mask) {
  if (mask !== "none") {
    const envelope = mail.find((m) => m.id === mask);
    if (id === envelope.from) return "Mail an unmarked envelope";
    if (id === envelope.to) return "Open an unmarked envelope";
  }
  return byId[id].text;
}
function readable(id, mask = "none") {
  return id + " · " + deskName(id) + " · " + action(id, mask);
}
function explanation(a, b, mask) {
  const r = relation(a, b, mask);
  if (r === "unknown")
    return "The surviving records contain no path in either direction. The missing seal could have connected these events.";
  if (r === "concurrent")
    return "Neither event has a message or desk-order path to the other. Either order can occur in this complete two-cat case.";
  const route = r === "before" ? path(a, b, mask) : path(b, a, mask);
  return (
    route.join(" → ") +
    ". Each step follows a cat’s own order or a matched envelope."
  );
}
const positions = {
  M1: [35, 39],
  M2: [162, 39],
  M3: [406, 39],
  M4: [489, 39],
  K1: [40, 116],
  K2: [231, 116],
  K3: [326, 116],
};
function diagram(mask, highlight = [], stamped = events.map((e) => e.id)) {
  const parts = [
    '<svg viewBox="0 0 525 149" role="img" aria-label="Michi’s desk above, Koko’s desk below. Arrows show recorded order. The event ledger describes each stamp.">',
  ];
  for (const [child, parents] of Object.entries(dependencies(mask)))
    for (const parent of parents) {
      const [x1, y1] = positions[parent],
        [x2, y2] = positions[child],
        d = Math.hypot(x2 - x1, y2 - y1),
        ux = (x2 - x1) / d,
        uy = (y2 - y1) / d;
      const x = x2 - ux * 21,
        y = y2 - uy * 21,
        color = parent[0] === child[0] ? "#776f80" : "#286b69";
      parts.push(
        '<path d="M ' +
          (x1 + ux * 18) +
          " " +
          (y1 + uy * 18) +
          " L " +
          x +
          " " +
          y +
          '" stroke="' +
          color +
          '" stroke-width="3" fill="none"/><path d="M ' +
          x +
          " " +
          y +
          " l " +
          (-ux * 9 - uy * 4) +
          " " +
          (-uy * 9 + ux * 4) +
          " l " +
          uy * 8 +
          " " +
          -ux * 8 +
          ' z" fill="' +
          color +
          '"/>',
      );
    }
  for (const e of events) {
    const [x, y] = positions[e.id],
      on = stamped.includes(e.id),
      focus = highlight.includes(e.id);
    parts.push(
      '<g><circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="17" fill="' +
        (on ? (e.id[0] === "M" ? "#f1d293" : "#ded4ec") : "#fffaf0") +
        '" stroke="' +
        (focus ? "#863756" : "#827264") +
        '" stroke-width="' +
        (focus ? 4 : 1.5) +
        '"/><text x="' +
        x +
        '" y="' +
        (y + 5) +
        '" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="700" fill="#373042">' +
        e.id +
        "</text></g>",
    );
  }
  return parts.join("") + "</svg>";
}
function switchLevel(n, reset = false) {
  state.level = n;
  note = "";
  if (reset) {
    if (n === 0) state.order = [];
    if (n === 1) state.answers = [];
    if (n === 2) {
      state.wiring = 0;
      state.printed = false;
      state.attributed = false;
    }
  }
  render();
  $("mission").focus({ preventScroll: true });
}
function deliver(cat) {
  const e = events.find((x) => x.id[0] === cat && !state.order.includes(x.id));
  if (!e) return;
  if (!stamp(state.order, e.id)) {
    const waiting = dependencies()[e.id].filter(
      (id) => !state.order.includes(id),
    );
    note =
      "Envelope held. " +
      deskName(e.id) +
      " needs " +
      waiting.map((id) => readable(id)).join(" and ") +
      ". Try the other desk.";
  } else {
    state.order.push(e.id);
    note = "Stamped " + readable(e.id) + " at " + wall(e) + ".";
    if (e.id === "K2")
      note +=
        " The clock reads earlier than the sender’s. Q17 still had to travel from Michi to Koko.";
    if (state.order.length === 7) {
      award(0);
      note =
        "Winged stamp earned! Michi can answer after receiving Koko’s stock slip.";
    }
  }
  render();
}
function judge(code) {
  const q = challenges[state.answers.length];
  if (!q) return;
  const correct = relation(q.left, q.right, q.mask);
  if (code !== correct) {
    note =
      q.mask !== "none"
        ? "Look for a recorded path in either direction. One matching seal is missing."
        : correct === "concurrent"
          ? "Trace the arrows from each event. Does either path reach the other?"
          : "Follow desk arrows and envelope arrows. A smaller clock reading by itself cannot settle this pair.";
    render();
    return;
  }
  state.answers.push(code);
  if (state.answers.length === 4) award(1);
  note =
    (state.answers.length === 4
      ? "Thread-reader seal earned! "
      : "Solved " + state.answers.length + " of 4. ") +
    explanation(q.left, q.right, q.mask);
  render();
}
function printWires() {
  const n = [...document.querySelectorAll("#loom input:checked")].reduce(
    (sum, el) => sum + Number(el.value),
    0,
  );
  state.wiring = n;
  state.printed = true;
  const capture = fixtures.wires[n];
  if (!capture.parent)
    note =
      "The stock reader started a fresh trace. Pass the question’s trace context to the receiving desk.";
  else if (capture.links.includes("weather"))
    note =
      "The trace claims weather contributed to the answer. The clerk only compared stock and purse. Remove the extra link.";
  else if (capture.links.length < 2)
    note =
      "The question arrived with its parent. The answer needs a link to each input the clerk used.";
  else if (state.attributed) {
    award(2);
    note =
      "Brass bobbin earned! The answer links to both inputs and you identified the changed observation.";
  } else
    note =
      "Both input links are connected. Compare the two tool receipts to explain the changed answer.";
  render();
}
function observation(run, name) {
  return fixtures[run].spans.find((s) => s.name === name).result;
}
function evidencePair(tool) {
  return {
    tool,
    stocked: observation("stocked", tool),
    empty: observation("empty", tool),
  };
}
function tagEvidence(tool) {
  const pair = evidencePair(tool);
  if (JSON.stringify(pair.stocked) === JSON.stringify(pair.empty)) {
    $("claim").textContent =
      "Both purse receipts show two coins. Compare the stock on the two tray slips.";
    return;
  }
  state.attributed = true;
  if (state.printed && state.wiring === 7) {
    award(2);
    note =
      "Brass bobbin earned! The purse stayed at two coins. Koko changed her reply when the tray ran empty.";
  } else
    note =
      "Stock receipt tagged. Repair the sender and both input links to earn the brass bobbin.";
  render();
  $("claim").textContent = note;
}
function inspectRun() {
  const run = fixtures[state.stock],
    by = new Map(run.spans.map((s) => [s.id, s]));
  const lines = run.spans
    .filter((s) => s.kind === "function" || s.kind === "handoff")
    .map((s) => {
      let ancestor = by.get(s.parent);
      while (ancestor && ancestor.kind !== "agent")
        ancestor = by.get(ancestor.parent);
      if (s.kind === "handoff")
        return (
          "<p class='span-row'><b>" +
          ancestor.name +
          " hands off to " +
          s.target +
          "</b> · recorded handoff span</p>"
        );
      return (
        "<p class='span-row'><b>" +
        ancestor.name +
        " → " +
        s.name +
        "()</b> · function span inside this agent’s turn</p>"
      );
    });
  $("sdk-tree").innerHTML = lines.join("");
  const purse = run.spans.find((s) => s.name === "read_purse").result;
  const tray = run.spans.find((s) => s.name === "read_tray").result;
  $("sdk-answer").textContent =
    "Recorded final answer · " +
    run.final +
    ". The tray returned stock " +
    tray.stock +
    " at " +
    tray.price +
    " coins. The purse returned " +
    purse.coins +
    " coins.";
  const pursePair = evidencePair("read_purse"),
    trayPair = evidencePair("read_tray");
  $("observations").innerHTML =
    '<tr><th scope="row">Purse</th><td>' +
    pursePair.stocked.coins +
    " coins</td><td>" +
    pursePair.empty.coins +
    ' coins</td></tr><tr><th scope="row">Tray</th><td>' +
    trayPair.stocked.stock +
    " in stock</td><td>" +
    trayPair.empty.stock +
    " in stock</td></tr>";
  $("raw").textContent = JSON.stringify(run.spans, null, 2);
  for (const b of document.querySelectorAll("[data-stock]"))
    b.setAttribute("aria-pressed", String(b.dataset.stock === state.stock));
}
function paint() {
  const { level, order } = state,
    selected = challenges[Math.min(state.answers.length, 3)];
  const stamps =
    level === 0
      ? order
      : level === 1
        ? [selected.left, selected.right]
        : events.map((e) => e.id);
  for (const [cat, id] of [
    ["M", "m"],
    ["K", "k"],
  ]) {
    const seq = stamps.filter((tag) => tag[0] === cat),
      last = seq.at(-1),
      next = events.find((e) => e.id[0] === cat && !order.includes(e.id));
    $("clock-" + id).textContent = last ? wall(byId[last]) : "—";
    $("stamp-" + id).textContent = next
      ? desks[cat] + " · " + next.text
      : desks[cat] + " · all stamped";
    $("stamp-" + id).disabled = !next;
    $("cat-" + id).disabled = level !== 0 || !next;
  }
  const post = $("flying");
  const moves = level === 0 ? order : stamps;
  const traveled = mail
    .filter((m) => moves.includes(m.from) || moves.includes(m.to))
    .at(-1);
  const arrived = traveled && moves.includes(traveled.to);
  post.textContent = traveled
    ? "✉ " +
      traveled.id +
      (arrived ? " ✓" : traveled.to[0] === "K" ? " →" : " ←")
    : "✉";
  post.style.left = !traveled
    ? "23%"
    : arrived
      ? traveled.to[0] === "K"
        ? "69%"
        : "23%"
      : "46%";
  $("charms").textContent = state.charms.length + " / 3 charms";
}
function render() {
  const level = state.level,
    count = state.answers.length,
    q = challenges[Math.min(count, 3)];
  $("rank").textContent = [
    "Apprentice · Mail cord",
    "Reader · Clock mystery",
    "Clock keeper · Trace repair",
  ][level];
  $("mission").textContent = [
    "Carry one question and its reply",
    "Which postmark could come first?",
    "Repair the stock-check trace",
  ][level];
  $("task").textContent = [
    "Tap either cat or its desk button to stamp that cat’s next event. Deliver Q17 and return S17. Each desk has its own local clock.",
    "Read the two selected stamps in the thread diagram. Decide which relationships the recorded messages can establish.",
    "Michi sent a stock question. The final answer used the stock slip and purse. Set the wires so the recorded trace explains both facts.",
  ][level];
  for (const b of document.querySelectorAll("[data-level]")) {
    b.setAttribute("aria-pressed", String(Number(b.dataset.level) === level));
    b.dataset.earned = state.charms.includes(Number(b.dataset.level));
  }
  $("post").hidden = level !== 0;
  $("detective").hidden = level !== 1 || count === 4;
  $("loom").hidden = level !== 2;
  $("pair").textContent =
    "Case " +
    Math.min(count + 1, 4) +
    " · " +
    q.left +
    " and " +
    q.right +
    " · " +
    q.question;
  $("next").hidden =
    level === 2 || (level === 0 ? state.order.length !== 7 : count !== 4);
  $("next").textContent =
    level === 0 ? "Investigate the clocks →" : "Repair a real trace →";
  $("feedback").textContent =
    note ||
    [
      state.order.length === 7
        ? "All seven stamps are in your bag."
        : "Stamps delivered · " + state.order.length + " / 7",
      count === 4
        ? "Four cases solved. Your thread-reader seal is saved."
        : "Cases solved · " + count + " / 4",
      state.printed
        ? "Your last wiring is printed below."
        : "Try printing with all wires open to see what evidence disappears.",
    ][level];
  const mask = level === 1 ? q.mask : "none";
  $("legend").textContent =
    "Michi has the upper row. Koko has the lower row. Horizontal arrows follow one desk. Diagonal arrows follow a matched message." +
    (mask === "none"
      ? " Both envelope seals are visible."
      : " The collector lost the " + mask + " seal.");
  $("diagram").innerHTML = diagram(
    mask,
    level === 1 ? [q.left, q.right] : [],
    level === 0 ? state.order : undefined,
  );
  $("entries").innerHTML = events
    .map(
      (e) =>
        "<li><b>" +
        readable(e.id, mask) +
        "</b> · " +
        wall(e) +
        (mask === "none" ? " · vector [" + clock[e.id].join(", ") + "]" : "") +
        "</li>",
    )
    .join("");
  $("route").textContent =
    level === 0
      ? "Your stamped route · " +
        (state.order.join(" → ") || "Choose a desk to begin.")
      : level === 1
        ? "Selected stamps · " +
          readable(q.left, mask) +
          " / " +
          readable(q.right, mask)
        : "Q17 travels from M2 to K2. S17 returns from K3 to M3.";
  $("to-evidence").hidden =
    level !== 2 || !state.printed || state.wiring !== 7 || state.attributed;
  $("claim").textContent = state.attributed
    ? "Stock receipt tagged. The purse stayed at two coins."
    : "";
  $("wiring-result").hidden = !state.printed || level !== 2;
  if (state.printed) {
    const f = fixtures.wires[state.wiring];
    $("connections").textContent =
      "Stock reader’s parent · " +
      (f.parent || "none") +
      ". Answer’s input links · " +
      (f.links.join(" and ") || "none") +
      ".";
    $("carrier").textContent = JSON.stringify(
      { traceparent: f.carrier, spans: f.spans },
      null,
      2,
    );
  }
  for (const el of document.querySelectorAll("#loom input"))
    el.checked = !!(state.wiring & Number(el.value));
  paint();
  inspectRun();
  save();
}
function examine() {
  const left = $("left").value,
    right = $("right").value,
    mask = $("mask").value,
    offset = Number($("offset").value);
  if (left === right) {
    $("result").textContent = "Choose two different stamps.";
    $("experiment-diagram").replaceChildren();
    return;
  }
  if (!$("guess").value) {
    $("result").textContent = "Choose a prediction first.";
    $("experiment-diagram").replaceChildren();
    return;
  }
  const verdict = relation(left, right, mask),
    matches = $("guess").value === verdict;
  $("result").textContent =
    (matches ? "Prediction matched. " : "Try another prediction. ") +
    left +
    " reads " +
    wall(byId[left], offset) +
    " and " +
    right +
    " reads " +
    wall(byId[right], offset) +
    ". " +
    explanation(left, right, mask);
  $("experiment-diagram").innerHTML = diagram(mask, [left, right]);
  if (matches) {
    state.experiment = { left, right, mask, offset, verdict };
    save();
  }
}
function download() {
  const capture = fixtures.wires[state.wiring],
    log = {
      format: "toki-loft/1",
      order: state.order,
      answers: state.answers,
      wiring: state.wiring,
      evidence: state.attributed ? evidencePair("read_tray") : null,
      observed: { parent: capture.parent, links: capture.links },
      experiment: state.experiment,
    };
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(log, null, 2)], { type: "application/json" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "toki-case.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function openLoft() {
  const res = await fetch(new URL("./toki-fixtures.json", import.meta.url));
  if (!res.ok) throw new Error("Capture unavailable");
  fixtures = await res.json();
  for (const [value, title] of Object.entries(labels)) {
    const b = document.createElement("button");
    b.textContent = title;
    b.dataset.verdict = value;
    b.onclick = () => judge(value);
    $("verdicts").append(b);
  }
  $("guess").add(new Option("Choose a prediction", ""));
  for (const [value, title] of Object.entries(labels))
    $("guess").add(new Option(title, value));
  for (const select of [$("left"), $("right")])
    for (const e of events) select.add(new Option(readable(e.id), e.id));
  $("left").value = "M2";
  $("right").value = "K2";
  if (state.experiment) {
    const e = state.experiment;
    for (const field of ["left", "right", "mask", "offset"])
      $(field).value = e[field];
    $("guess").value = e.verdict;
    examine();
  }
  for (const [id, cat] of [
    ["m", "M"],
    ["k", "K"],
  ])
    for (const prefix of ["cat-", "stamp-"])
      $(prefix + id).onclick = () => deliver(cat);
  for (const b of document.querySelectorAll("[data-level]"))
    b.onclick = () => switchLevel(Number(b.dataset.level));
  for (const b of document.querySelectorAll("[data-stock]"))
    b.onclick = () => {
      state.stock = b.dataset.stock;
      inspectRun();
      save();
    };
  $("to-evidence").onclick = () => {
    const details = $("evidence-comparison");
    details.open = true;
    details.querySelector("summary").focus();
    details.scrollIntoView({ block: "center" });
  };
  for (const b of document.querySelectorAll("[data-claim]"))
    b.onclick = () => tagEvidence(b.dataset.claim);
  $("wire").onclick = printWires;
  $("try").onclick = examine;
  $("save").onclick = download;
  $("next").onclick = () => switchLevel(state.level + 1);
  $("restart").onclick = () => switchLevel(state.level, true);
  render();
  $("game").hidden = false;
  $("loading").remove();
}
openLoft().catch(() => {
  $("loading").textContent = "The captured spans could not load. ";
  const b = document.createElement("button");
  b.textContent = "Reopen the loft";
  b.onclick = () => location.reload();
  $("loading").append(b);
});
