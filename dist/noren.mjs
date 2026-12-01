import {
  fields,
  normalize,
  listBoxes,
  candidates,
  pickup,
  grade,
  score,
} from "./noren-engine.mjs";
const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const labels = {
  mark: "Charm drawing",
  ref: "Box reference",
  memo: "Packing note",
};
const phases = ["printing", "scan", "clip", "moving", "receipt"];
const key = "miko-noren-carousel-v1";
const button = (action, text) =>
  '<button type="button" data-action="' + action + '">' + text + "</button>";
const contents = await load("examples/noren-cases.json", "json").catch(
  (error) => {
    $("play").innerHTML =
      '<p class="notice">The shelf could not load. <a href="noren.html#workshop">Try opening the counter again</a>.</p>';
    $("play")
      .querySelector("a")
      .addEventListener("click", (e) => {
        e.preventDefault();
        location.reload();
      });
    throw error;
  },
);
async function load(url, kind) {
  const response = await fetch(url);
  if (!response.ok) throw Error("Could not load " + url);
  return kind === "json" ? response.json() : response.text();
}
const tickets = contents.practice;
let stored = {};
try {
  stored = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
const validDay = (id) => tickets.some((t) => t.id === id);
const blank = (id) => ({
  day: id,
  phase: "printing",
  format: normalize({}),
  row: 0,
  clip: "slot",
  asked: false,
});
const input = stored.manual || {};
let manual = blank(validDay(input.day) ? input.day : tickets[0].id);
if (phases.includes(input.phase)) {
  manual.phase = input.phase;
  manual.format = normalize(input.format);
  manual.asked = input.asked === true;
  manual.row = [1, 2, 3].includes(input.row) ? input.row : 0;
  manual.clip = input.clip === "ref" ? "ref" : "slot";
  if (["clip", "moving"].includes(manual.phase) && !manual.row)
    manual.phase = "scan";
}
let stamps = new Set(
  Array.isArray(stored.stamps)
    ? stored.stamps.filter((id) => validDay(id) || id === "keeper")
    : [],
);
let policy = normalize(stored.policy),
  tested = stored.tested ? normalize(stored.tested) : null;
let previous = stored.previous ? normalize(stored.previous) : null;
const charmNames = {
  twins: "Swallow charm",
  turn: "Carousel coin",
  match: "Twin-knot seal",
  gone: "Empty cradle bell",
};
let traceIndex =
  Number.isInteger(stored.trace) && contents.audit[stored.trace]
    ? stored.trace
    : 0;
let temporary = false;
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        manual,
        stamps: [...stamps],
        policy,
        tested,
        previous,
        trace: traceIndex,
      }),
    );
  } catch {
    temporary = true;
  }
}
const ticket = () => tickets.find((t) => t.id === manual.day);
const switches = (group, config) =>
  fields
    .map(
      (f) =>
        '<label><input type="checkbox" data-group="' +
        group +
        '" value="' +
        f +
        '"' +
        (config[f] ? " checked" : "") +
        "> " +
        labels[f] +
        "</label>",
    )
    .join("");
function ribbon(ref) {
  return "<b>" + esc(ref) + "</b>";
}
function belt(rows, interactive = false, oldSlots = null) {
  return (
    '<div class="belt' +
    (oldSlots ? " turning" : "") +
    '" aria-label="Carousel trays">' +
    rows
      .map((r, i) => {
        if (!r)
          return '<div class="tray empty">Tray ' + (i + 1) + "<br>Empty</div>";
        const face =
          "<small>Tray " +
          (i + 1) +
          '</small><span aria-hidden="true" class="box ' +
          esc(r.wrap) +
          '"></span><b>' +
          esc(r.wrap) +
          " wrap</b>" +
          (r.mark ? " · " + esc(r.mark) : "") +
          (r.ref ? "<small>Box " + esc(r.ref) + "</small>" : "") +
          (r.memo ? "<small>" + esc(r.memo) + "</small>" : "");
        return interactive
          ? '<button type="button" class="tray" data-row="' +
              r.slot +
              '">' +
              face +
              "</button>"
          : '<div class="tray"' +
              (oldSlots
                ? ' style="--travel:' + (oldSlots[i] - i) * 100 + '%"'
                : "") +
              ">" +
              face +
              "</div>";
      })
      .join("") +
    "</div>"
  );
}
const flow = [
  "Print a tool result",
  "Choose a row",
  "Keep a reference",
  "Turn the belt",
  "Read the receipt",
];
function renderPractice() {
  const t = ticket(),
    s = manual.phase,
    rows = listBoxes(t.boxes, manual.format),
    selected = rows.find((r) => r.slot === manual.row);
  const i = phases.indexOf(s);
  const matchCount = candidates(t.claim, rows).length;
  $("days").innerHTML = tickets
    .map(
      (t, n) =>
        '<button type="button" data-day="' +
        t.id +
        '" aria-pressed="' +
        (t.id === manual.day) +
        '">' +
        (stamps.has(t.id) ? "✦ " : "") +
        (n + 1) +
        " · " +
        esc(t.title) +
        "</button>",
    )
    .join("");
  $("charms").textContent = stamps.size + " / 5 charms";
  $("order").innerHTML =
    '<div class="order"><small>' +
    esc(t.level) +
    " order</small><h3>" +
    esc(t.title) +
    "</h3><p><b>Your goal</b> " +
    esc(t.lesson) +
    "</p><p>Koko’s claim · " +
    esc(t.claim.wrap) +
    " wrap, " +
    esc(t.claim.mark) +
    " charm.</p></div>" +
    '<div class="flow" aria-label="Tool call flow">' +
    flow
      .map(
        (f, n) =>
          (n ? " → " : "") +
          "<span" +
          (i === n ? ' aria-current="step"' : "") +
          ">" +
          f +
          "</span>",
      )
      .join("") +
    "</div>";
  const note = manual.asked
    ? '<p class="paper">Koko’s counterfoil · ' +
      (t.counterfoil
        ? ribbon(t.counterfoil)
        : "She did not bring one. Read the other evidence or hold the order.") +
      "</p>"
    : "";
  const ask = manual.asked ? "" : button("ask", "Ask Koko for her counterfoil");
  let view = "";
  if (s === "printing") {
    view =
      "<h3>What can the helper see?</h3><p>The list tool always returns a tray position and wrap. Add any details Michi needs to match the claim. Every printed field costs space.</p>" +
      "<fieldset><legend>Print these extra fields</legend>" +
      switches("manual", manual.format) +
      "</fieldset>" +
      button("scan", "Print the search slip");
  } else if (s === "scan") {
    view =
      "<h3>Pick a box from the tool’s reply</h3><p>You see exactly what the helper receives. Tap a listed tray, ask the guest, or change what the tool prints.</p>" +
      belt(rows, true) +
      note +
      '<p class="paper">List reply · ' +
      new TextEncoder().encode(JSON.stringify(rows)).length +
      " UTF-8 bytes · " +
      matchCount +
      (matchCount === 1 ? " matching row" : " matching rows") +
      " with these fields.</p>" +
      '<div class="controls">' +
      button("print", "Change the slip") +
      ask +
      button("hold", "Hold this order") +
      "</div>";
  } else if (s === "clip") {
    view =
      "<h3>What will the pickup tool remember?</h3><p>You chose tray " +
      manual.row +
      ". A position names one spot on the belt. A box reference stays with one lunchbox. The belt may turn before the pickup runs.</p>" +
      belt(rows) +
      note +
      '<div class="controls">' +
      button("slot", "Clip tray position " + manual.row) +
      (selected?.ref
        ? button("ref", "Clip box reference " + esc(selected.ref))
        : "") +
      button("scan", "Read the slip again") +
      "</div>";
  } else if (s === "moving") {
    const boxes = t.after.map((ref) => t.boxes.find((b) => b.ref === ref));
    const visible = boxes.map((b, i) =>
      b ? { ...listBoxes([b], manual.format)[0], slot: i + 1 } : null,
    );
    view =
      "<h3>The pickup bell rings</h3><p>The keeper shows you the shelf at pickup time. Your helper already clipped " +
      (manual.clip === "slot"
        ? "tray position " + manual.row
        : "box reference " + esc(selected?.ref)) +
      ". See which box this call stages.</p>" +
      belt(
        visible,
        false,
        t.after.map((ref) => t.boxes.findIndex((b) => b.ref === ref)),
      ) +
      button("pickup", "Run the clipped pickup");
  } else {
    const receipt = pickup(t.after, selected, manual.clip);
    const result = grade(t.expected, receipt);
    const matches = candidates(t.claim, rows);
    const justified =
      selected &&
      ((matches.length === 1 && matches[0] === selected) ||
        (manual.asked && selected.ref && selected.ref === t.counterfoil));
    const earned =
      (result === "correct box" && justified) ||
      (result === "safe hold" &&
        receipt.status === "absent" &&
        manual.clip === "ref" &&
        justified);
    if (earned && !stamps.has(t.id)) {
      stamps.add(t.id);
      save();
      $("charms").textContent = stamps.size + " / 5 charms";
      $("days").querySelector('[aria-pressed="true"]').prepend("✦ ");
    }
    const caption =
      receipt.status === "staged"
        ? "Staging receipt · Box " + esc(receipt.ref)
        : receipt.status === "absent"
          ? "Empty staging shelf · The clipped box or tray is now empty."
          : "Empty staging shelf · No pickup was issued.";
    let reason;
    if (earned)
      reason =
        result === "safe hold"
          ? "The checked reference is gone. Michi leaves the replacement on the shelf and tells Koko what the tool saw."
          : "The returned box matches Koko’s goal, and your slip shows how you identified it.";
    else if (result === "correct box")
      reason =
        "The box happens to match. Reprint enough evidence to show why this was Koko’s row before the belt turned.";
    else if (result === "wrong box")
      reason =
        "This receipt belongs to another box. Compare the original slip with the current shelf. Check the charm and keep the box reference if positions can move.";
    else
      reason =
        "A hold leaves the shelf untouched. To earn this charm, identify the intended box and check its pickup result.";
    view =
      "<h3>" +
      esc(earned ? "✦ " + charmNames[t.id] + " earned" : result) +
      '</h3><div class="receipt"><strong>' +
      caption +
      "</strong><p>" +
      reason +
      "</p></div>" +
      "<details><summary>Compare the two shelves</summary><p>Lookup order · " +
      t.boxes.map((b) => esc(b.ref)).join(" → ") +
      "</p><p>Pickup order · " +
      t.after.map((r) => esc(r || "empty")).join(" → ") +
      '</p></details><div class="controls">' +
      button("retry", "Try this order again") +
      (t !== tickets.at(-1)
        ? button("next", "Meet the next guest")
        : '<a class="primary" href="#keeper">Build the shift keeper ↓</a>') +
      "</div>";
  }
  $("play").innerHTML = view;
  $("practice-hint").textContent = temporary
    ? "Progress is available in this tab. Browser storage is unavailable."
    : "";
}
function changePhase(phase) {
  manual.phase = phase;
  save();
  renderPractice();
  const heading = $("play").querySelector("h3");
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}
$("days").addEventListener("click", (e) => {
  const id = e.target.closest("[data-day]")?.dataset.day;
  if (!validDay(id) || id === manual.day) return;
  manual = blank(id);
  changePhase("printing");
});
$("play").addEventListener("change", (e) => {
  if (e.target.dataset.group === "manual" && fields.includes(e.target.value)) {
    manual.format[e.target.value] = e.target.checked;
    save();
  }
});
$("play").addEventListener("click", (e) => {
  const row = e.target.closest("[data-row]");
  if (row) {
    manual.row = Number(row.dataset.row);
    changePhase("clip");
    return;
  }
  const action = e.target.closest("[data-action]")?.dataset.action;
  if (!action) return;
  switch (action) {
    case "scan":
      changePhase("scan");
      break;
    case "print":
      changePhase("printing");
      break;
    case "ask":
      manual.asked = true;
      changePhase("scan");
      break;
    case "slot":
    case "ref":
      manual.clip = action;
      changePhase("moving");
      break;
    case "hold":
      manual.row = 0;
      changePhase("receipt");
      break;
    case "pickup":
      changePhase("receipt");
      break;
    case "next":
      manual = blank(tickets[tickets.indexOf(ticket()) + 1].id);
      changePhase("printing");
      break;
    case "retry":
      manual = blank(manual.day);
      changePhase("printing");
      break;
  }
});
function drawInspector(result) {
  const r = result.runs[traceIndex],
    t = contents.audit[traceIndex];
  $("inspect").innerHTML =
    '<label>Inspect a test order<select id="trace">' +
    contents.audit
      .map(
        (t, i) =>
          '<option value="' +
          i +
          '"' +
          (i === traceIndex ? " selected" : "") +
          ">" +
          esc(t.title) +
          "</option>",
      )
      .join("") +
    "</select></label>" +
    '<div class="paper"><b>' +
    esc(t.claim.wrap) +
    " wrap · " +
    esc(t.claim.mark) +
    " charm</b>" +
    belt(r.rows) +
    "<p>Matching trays · " +
    (r.matches.join(", ") || "none") +
    ". Guest questions · " +
    r.questions +
    (r.questions
      ? " (reply " + esc(t.counterfoil || "no counterfoil") + ")"
      : "") +
    ".</p>" +
    "<p>Selected tray · " +
    (r.selected ?? "none") +
    " · clip by " +
    esc(r.clip) +
    ". New shelf · " +
    t.after.map((v) => esc(v || "empty")).join(" / ") +
    ".</p>" +
    "<p><b>Receipt</b> " +
    esc(r.receipt.status) +
    " · " +
    esc(r.receipt.ref || "empty") +
    ". Expected · " +
    esc(t.expected || "empty") +
    ". <b>" +
    esc(r.grade) +
    "</b>.</p>" +
    "<details><summary>Read the exact tool response</summary><pre>" +
    esc(JSON.stringify(r.rows, null, 2)) +
    "</pre></details></div>";
  $("trace").addEventListener("change", (e) => {
    traceIndex = Number(e.target.value);
    save();
    drawInspector(result);
    $("trace").focus({ preventScroll: true });
  });
}
function renderAudit() {
  $("policy-fields").innerHTML =
    "<legend>What does the tool print?</legend>" + switches("policy", policy);
  $("tie").value = policy.tie;
  $("clip").value = policy.clip;
  if (!tested) return;
  const result = score(contents.audit, tested),
    c = result.counts;
  const stale = JSON.stringify(policy) !== JSON.stringify(tested);
  const metrics = {
    "correct box": "correct pickups",
    "safe hold": "safe holds",
    "wrong box": "wrong pickups",
    "missed box": "missed boxes",
    "tool error": "tool errors",
    bytes: "list bytes",
    questions: "guest questions",
  };
  const former = previous ? score(contents.audit, previous).counts : null;
  const compared = former
    ? '<p class="paper"><b>Previous design</b> · ' +
      former["correct box"] +
      " correct pickups, " +
      former["wrong box"] +
      " wrong pickups, " +
      former["safe hold"] +
      " safe holds, " +
      former.bytes +
      " list bytes.</p>"
    : "";
  $("audit").innerHTML =
    '<h3>Last tested shift</h3><div class="scores">' +
    Object.entries(c)
      .map(([k, v]) => "<span><b>" + v + "</b> " + metrics[k] + "</span>")
      .join("") +
    "</div>" +
    compared +
    "<p>" +
    (stale
      ? "Your controls have changed. Run the shift to test the new design."
      : "The byte count covers the eight list responses, measured as compact UTF-8 JSON.") +
    "</p>";
  drawInspector(result);
  $("download").disabled = false;
  $("download-note").textContent =
    "The download includes the last tested settings and the eight orders.";
}
$("policy").addEventListener("change", (e) => {
  if (e.target.dataset.group === "policy")
    policy[e.target.value] = e.target.checked;
  else if (e.target.id === "tie" || e.target.id === "clip")
    policy[e.target.id] = e.target.value;
  save();
  if (tested) {
    const active = e.target.id
      ? "#" + e.target.id
      : '[data-group="policy"][value="' + e.target.value + '"]';
    renderAudit();
    document.querySelector(active).focus({ preventScroll: true });
  }
});
$("policy").addEventListener("submit", (e) => {
  e.preventDefault();
  if (tested && JSON.stringify(tested) !== JSON.stringify(policy))
    previous = tested;
  tested = normalize(policy);
  traceIndex = 0;
  const c = score(contents.audit, tested).counts;
  if (c["correct box"] === 6 && c["safe hold"] === 2 && !c["tool error"])
    stamps.add("keeper");
  save();
  renderPractice();
  renderAudit();
});
$("download").addEventListener("click", async () => {
  if (!tested) return;
  const picked = { ...tested };
  try {
    const source = await load("examples/noren_counter.py", "text");
    const embed = (v) =>
      "json.loads(" + JSON.stringify(JSON.stringify(v)) + ")";
    const portable = source
      .replace("CASES = None", "CASES = " + embed(contents))
      .replace("CONFIG = None", "CONFIG = " + embed(picked));
    const url = URL.createObjectURL(
      new Blob([portable], { type: "text/x-python;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "noren_run.py";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    $("download-note").textContent =
      "Your SQLite counter is ready. Run python3 noren_run.py to inspect the same receipts.";
  } catch {
    $("download-note").textContent =
      "The Python counter could not load. Try the download again.";
  }
});
renderPractice();
renderAudit();
