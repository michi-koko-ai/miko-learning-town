import {
  orders,
  clients,
  modes,
  scenarios,
  record,
  classify,
  commission,
} from "./examples/suzunari/bells.mjs";
const $ = (id) => document.getElementById(id);
const data = JSON.parse($("receipts").textContent);
const prefix = "miko.suzunari.v1.";
const medals = new Set();
const bellButtons = [...document.querySelectorAll("[data-bell]")];
let orderIndex = 0,
  attempt = 0,
  revealed = 0,
  ticket,
  finished = false;

function readMedals() {
  for (const item of [...orders, ...clients]) {
    try {
      if (JSON.parse(localStorage.getItem(prefix + item.id)) === true)
        medals.add(item.id);
    } catch {}
  }
}
function earn(id) {
  medals.add(id);
  try {
    localStorage.setItem(prefix + id, "true");
    return true;
  } catch {
    return false;
  }
}
function refresh() {
  const count = (items) => items.filter((i) => medals.has(i.id)).length;
  $("progress").textContent = count(orders) + " / 6 bells";
  $("chimes").replaceChildren(
    ...orders.map((o) => {
      const bell = document.createElement("li"),
        owned = medals.has(o.id);
      bell.classList.toggle("earned", owned);
      bell.title = o.stamp + (owned ? " · earned" : " · waiting");
      const text = document.createElement("span");
      text.className = "sr";
      text.textContent = bell.title;
      bell.append(text);
      return bell;
    }),
  );
  $("commissions").textContent = count(clients) + " / 3 ribbons";
  orders.forEach((o, i) => {
    const opt = $("order").options[i];
    opt.disabled = i > 0 && !medals.has(orders[i - 1].id) && !medals.has(o.id);
    opt.textContent = i + 1 + " · " + o.name + (medals.has(o.id) ? " ✓" : "");
  });
  clients.forEach((c, i) => {
    $("client").options[i].textContent =
      c.name + (medals.has(c.id) ? " ✓" : "");
  });
}
function note(text, kind = "") {
  $("note").textContent = text;
  $("note").dataset.kind = kind;
}
function addSlip(label, text) {
  const li = document.createElement("li"),
    b = document.createElement("b");
  b.textContent = label;
  li.append(b, document.createTextNode(text));
  $("slips").append(li);
}
function couponCount() {
  const used = attempt + (revealed > 0 ? 1 : 0);
  $("coupons").textContent =
    "Call coupons · " + (orders[orderIndex].budget - used) + " left";
}
function animateBells() {
  bellButtons.forEach((b, i) => {
    b.disabled = finished || i !== revealed;
    b.classList.toggle("rung", i < revealed);
  });
  couponCount();
}
function start(index) {
  orderIndex = index;
  attempt = 0;
  revealed = 0;
  finished = false;
  const o = orders[index];
  ticket = record(data, "pi", o.fault, o.budget);
  $("order").value = o.id;
  $("lesson").textContent = "Learning goal · " + o.lesson;
  $("request").textContent =
    o.guest +
    " asks whether the bakery has a plum bun. Ring the brass bells in order to follow the request.";
  $("slips").replaceChildren();
  for (const id of ["repair", "sorting", "next", "again"]) $(id).hidden = true;
  note("Ring the first bell to hear Michi’s proposal.");
  animateBells();
}
function strike(i) {
  if (finished || revealed !== i) return;
  const result = ticket.results[attempt],
    delta =
      ticket.invocationsAfter[attempt] -
      (ticket.invocationsAfter[attempt - 1] || 0);
  if (i === 0)
    addSlip(
      "Model proposal",
      ticket.calls[attempt] + ". One call coupon used.",
    );
  if (i === 1)
    addSlip(
      "Harness check",
      delta === 0
        ? "The harness rejected the proposal. Reader invocations this turn: 0."
        : "The harness accepted the proposal. Reader invocations this turn: 1.",
    );
  if (i === 2) {
    addSlip(result.error ? "Error receipt" : "Stock receipt", result.text);
    $("paper-ink").textContent = result.error
      ? "Lookup failed"
      : "Count · " + JSON.parse(result.text).stock;
    $("sorting").hidden = false;
    note("Place the slip where its evidence belongs.");
  } else
    note(
      i === 0
        ? "Ring the harness bell to see whether its reader actually ran."
        : "Ring the receipt bell to hear what returned to the model.",
    );
  revealed++;
  animateBells();
  (i === 2
    ? document.querySelector("[data-tag]")
    : bellButtons[revealed]
  ).focus({ preventScroll: true });
}
function end(success, message) {
  finished = true;
  $("repair").hidden = $("sorting").hidden = true;
  $("again").hidden = false;
  if (success) {
    const o = orders[orderIndex],
      saved = earn(o.id);
    note(
      message +
        " The bell moth hangs your " +
        o.stamp +
        " above the counter." +
        (!saved ? " This reward lasts for this visit." : ""),
      "win",
    );
    $("next").hidden = false;
    $("next").textContent =
      orderIndex === orders.length - 1
        ? "Open the harness workshop →"
        : "Next ticket →";
  } else note(message + " Replay this ticket to earn the bell.", "retry");
  animateBells();
  refresh();
  (success ? $("next") : $("again")).focus({ preventScroll: true });
}
function stamp(tag) {
  if (finished || revealed !== 3 || $("sorting").hidden) return;
  const result = ticket.results[attempt],
    answer = classify(result);
  if (tag !== answer) {
    note(
      result.error
        ? "That receipt contains an error. Which count did the clerk actually see?"
        : "The reader returned a valid count. Check the stock field before stamping.",
      "retry",
    );
    return;
  }
  if (answer !== "unknown") {
    end(
      true,
      answer === "empty"
        ? "The reader counted zero. Tell the guest the plum bun is sold out."
        : "The reader counted one. Tell the guest there is a plum bun.",
    );
    return;
  }
  $("sorting").hidden = true;
  $("repair").hidden = false;
  const current = ticket.calls[attempt].match(/^(\w+)\((\w+)\)$/);
  $("tool").value = current[1];
  $("bun").value = current[2];
  const spare = attempt + 1 < orders[orderIndex].budget;
  for (const id of ["tool", "bun", "send"]) $(id).disabled = !spare;
  note(
    spare
      ? "Stock is unknown. Look at the failed proposal and the tool register. What will you send with the last coupon?"
      : "No call coupon remains. Give the baker the unresolved ticket.",
  );
  (spare ? $("tool") : $("handoff")).focus({ preventScroll: true });
}
function retry() {
  const o = orders[orderIndex];
  if (finished || $("repair").hidden || attempt + 1 >= o.budget) return;
  const call = $("tool").value + "(" + $("bun").value + ")";
  ticket = record(data, "pi", o.fault, o.budget, call);
  attempt++;
  revealed = 0;
  $("repair").hidden = true;
  addSlip(
    "Repair ticket",
    "Queued " + call + ". Ring the three bells to see the result.",
  );
  note("Your repair is on Michi’s ticket.");
  animateBells();
  bellButtons[0].focus({ preventScroll: true });
}
function handoff() {
  if ($("repair").hidden || finished) return;
  const success = orders[orderIndex].budget === 1;
  end(
    success,
    success
      ? "A failed read leaves the stock unknown. The baker can check by hand."
      : "Koko can ask the baker. This ticket also asked you to recover a confirmed reading with two calls.",
  );
}
function showTrace(container, r, mode) {
  const heading = document.createElement("p");
  heading.textContent =
    modes[mode] +
    " · " +
    r.turns +
    " model turn" +
    (r.turns === 1 ? "" : "s") +
    " · " +
    r.executions +
    " reader invocation" +
    (r.executions === 1 ? "" : "s");
  container.append(heading);
  const ol = document.createElement("ol");
  for (const [i, call] of r.calls.entries()) {
    const li = document.createElement("li");
    li.textContent =
      call +
      " → " +
      (r.results[i]?.text ?? r.stopped?.name + " reaches the host.");
    ol.append(li);
  }
  container.append(ol);
  const p = document.createElement("p");
  p.textContent = "Outcome · " + r.final;
  container.append(p);
}
function trial() {
  const mode = $("mode").value;
  $("trace-out").replaceChildren();
  showTrace(
    $("trace-out"),
    record(data, mode, $("fault").value, Number($("budget").value)),
    mode,
  );
}
function setClient() {
  const c = clients[$("client").selectedIndex];
  $("spec").textContent = c.goal;
  $("test-out").replaceChildren();
}
function testRig() {
  const c = clients[$("client").selectedIndex],
    mode = $("mode").value;
  const tests = commission(data, c, mode, Number($("budget").value));
  const out = $("test-out");
  out.replaceChildren();
  for (const { receipt, check, passed } of tests) {
    const section = document.createElement("section"),
      h = document.createElement("h4");
    h.textContent =
      (passed ? "Pass" : "Check again") + " · " + scenarios[check.fault];
    section.append(h);
    showTrace(section, receipt, mode);
    const why = document.createElement("p");
    why.textContent = check.why;
    section.append(why);
    out.append(section);
  }
  const p = document.createElement("p");
  p.className = "note";
  if (tests.every((t) => t.passed)) {
    const saved = earn(c.id);
    p.dataset.kind = "win";
    p.textContent =
      "Both orders passed. " +
      c.name +
      " tied a ribbon to your bell." +
      (!saved ? " This reward lasts for this visit." : "");
    refresh();
  } else
    p.textContent =
      "Read the two outcomes, change your harness or call budget, then try this work order again.";
  out.append(p);
}

$("order").replaceChildren(...orders.map((o) => new Option(o.name, o.id)));
for (const c of clients) $("client").add(new Option(c.name, c.id));
readMedals();
refresh();
const first = orders.findIndex((o) => !medals.has(o.id));
start(first < 0 ? 0 : first);
setClient();
$("shift").disabled = $("rig").disabled = false;
bellButtons.forEach((b, i) => b.addEventListener("click", () => strike(i)));
for (const b of document.querySelectorAll("[data-tag]"))
  b.addEventListener("click", () => stamp(b.dataset.tag));
const paper = $("paper-slip");
let drag;
function trayAt(event) {
  return document
    .elementFromPoint(event.clientX, event.clientY)
    ?.closest("[data-tag]");
}
function releasePaper() {
  if (!drag) return;
  const id = drag.id;
  drag = null;
  paper.classList.remove("carried");
  paper.style.removeProperty("transform");
  document.querySelector(".tray-row .hovered")?.classList.remove("hovered");
  if (paper.hasPointerCapture(id)) paper.releasePointerCapture(id);
}
paper.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  paper.setPointerCapture(event.pointerId);
  paper.classList.add("carried");
  event.preventDefault();
});
paper.addEventListener("pointermove", (event) => {
  if (event.pointerId !== drag?.id) return;
  paper.style.transform =
    "translate(" +
    (event.clientX - drag.x) +
    "px," +
    (event.clientY - drag.y) +
    "px) rotate(-4deg)";
  const over = trayAt(event);
  document.querySelector(".tray-row .hovered")?.classList.remove("hovered");
  over?.classList.add("hovered");
});
paper.addEventListener("pointerup", (event) => {
  if (event.pointerId !== drag?.id) return;
  const tray = trayAt(event);
  releasePaper();
  if (tray) stamp(tray.dataset.tag);
  else {
    note("Choose one of the three trays to file Michi’s slip.");
    document.querySelector("[data-tag]").focus({ preventScroll: true });
  }
});
paper.addEventListener("pointercancel", releasePaper);
paper.addEventListener("lostpointercapture", releasePaper);
paper.addEventListener("click", (event) => {
  if (event.detail === 0) document.querySelector("[data-tag]").focus();
});
$("order").addEventListener("change", () => start($("order").selectedIndex));
$("again").addEventListener("click", () => {
  start(orderIndex);
  bellButtons[0].focus();
});
$("next").addEventListener("click", () => {
  if (orderIndex === orders.length - 1) {
    location.hash = "workshop";
    $("mode").focus();
  } else {
    start(orderIndex + 1);
    bellButtons[0].focus();
  }
});
$("send").addEventListener("click", retry);
$("handoff").addEventListener("click", handoff);
$("trial").addEventListener("click", trial);
$("test-rig").addEventListener("click", testRig);
$("client").addEventListener("change", setClient);
for (const id of ["mode", "budget", "fault"])
  $(id).addEventListener("change", () => {
    $("trace-out").replaceChildren();
    if (id !== "fault") $("test-out").replaceChildren();
  });
window.addEventListener("storage", (e) => {
  if (e.key?.startsWith(prefix)) {
    readMedals();
    refresh();
  }
});
