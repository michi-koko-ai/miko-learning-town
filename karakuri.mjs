import {
  cabinets,
  cases,
  compatible,
  gears,
  good,
  owners,
  rack,
  run,
  signature,
  split,
  tickets,
  valid,
} from "./karakuri-engine.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-karakuri-repair-v1",
  names = Object.keys(cases),
  nightNames = Object.keys(cabinets);
const known = (obj, id) => typeof id === "string" && Object.hasOwn(obj, id);
let stored = {};
try {
  stored = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
let id = known(cases, stored.id) ? stored.id : names[0],
  cab = known(cabinets, stored.cab) ? stored.cab : nightNames[0];
const seals = new Set(
  (Array.isArray(stored.earned) ? stored.earned : []).filter(
    (k) => known(cases, k) || known(cabinets, k),
  ),
);
const first = {},
  tested = {};
for (const [k, value] of Object.entries(stored.first || {}))
  if (known(cases, k) && ["first", "revised", "guided"].includes(value))
    first[k] = value;
for (const name of nightNames)
  tested[name] = [
    ...new Set(
      (Array.isArray(stored.tested?.[name]) ? stored.tested[name] : []).filter(
        (k) => known(tickets, k),
      ),
    ),
  ];
const original = () => ({ ...good, ...cases[id].fault });
const broken = () => run(tickets[cases[id].ticket], original());
function newVisit() {
  return {
    count: 0,
    pin: "",
    selection: "",
    station: "",
    hint: false,
    signed: false,
    p: original(),
    trial: false,
  };
}
let v = newVisit();
if (stored.id === id && stored.visit && typeof stored.visit === "object") {
  const old = stored.visit,
    events = broken().events;
  v.count = Math.min(
    events.length,
    Math.max(0, Number.isInteger(old.count) ? old.count : 0),
  );
  v.pin = events.slice(0, v.count).some((e) => e.code === old.pin)
    ? old.pin
    : "";
  v.selection = known(cases, old.selection) ? old.selection : "";
  v.station = known(owners, old.station) ? old.station : "";
  v.hint = old.hint === true;
  v.signed =
    old.signed === true &&
    v.count === events.length &&
    v.selection === id &&
    evidenceOK(v.pin);
  if (v.signed && valid(old.p)) v.p = old.p;
  v.trial = v.signed && old.trial === true;
}
let feedback = "",
  nightNote = "",
  saveWarning = false;
function persist() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ id, cab, earned: [...seals], visit: v, first, tested }),
    );
  } catch {
    saveWarning = true;
  }
}
function item(tag, parent, txt) {
  const el = document.createElement(tag);
  el.textContent = txt;
  parent.append(el);
  return el;
}
function button(parent, txt, attr, value, callback) {
  const b = item("button", parent, txt);
  b.type = "button";
  b.dataset[attr] = value;
  b.onclick = callback;
  return b;
}
function evidenceOK(code) {
  return code === cases[id].mark || (id === "memory" && code === "save");
}
function sealCount() {
  $("seals").textContent =
    seals.size + " / 7 seals" + (saveWarning ? " · tab only" : "");
}
function goCase(name) {
  id = name;
  v = newVisit();
  feedback = "";
  render();
  $("case-title").focus({ preventScroll: true });
}
for (const [i, k] of names.entries())
  button($("repairs"), i + 1 + " · " + cases[k].name, "repair", k, () =>
    goCase(k),
  );
for (const e of run(tickets.fan, good).events)
  item("li", $("example"), owners[e.station] + " · " + e.text);
const stationButtons = [...document.querySelectorAll("[data-station]")];
for (const b of stationButtons)
  b.onclick = () => {
    v.station = v.station === b.dataset.station ? "" : b.dataset.station;
    render();
    $("trace").scrollIntoView({ block: "nearest" });
  };
$("unfilter").onclick = () => {
  v.station = "";
  render();
};
function wind(all) {
  v.station = "";
  const total = broken().events.length;
  v.count = all ? total : Math.min(total, v.count + 1);
  feedback = "";
  render();
}
$("wind").onclick = () => {
  wind(false);
  const handle = $("wind");
  handle.classList.remove("turn");
  void handle.offsetWidth;
  handle.classList.add("turn");
};
$("all").onclick = () => wind(true);
$("hint").onclick = () => {
  v.hint = true;
  feedback = cases[id].hint;
  render();
};
$("diagnosis").onchange = (e) => {
  v.selection = e.target.value;
  feedback = "";
  render();
};
$("sign").onclick = () => {
  if (!v.pin || !v.selection) {
    feedback = "Choose a diagnosis and pin a slip from the observed run.";
    render();
    return;
  }
  if (v.count !== broken().events.length) {
    feedback = "Run to the end so you can compare the trace with the outcome.";
    render();
    return;
  }
  const right = v.selection === id && evidenceOK(v.pin);
  first[id] ??= v.hint ? "guided" : right ? "first" : "revised";
  v.signed = right;
  feedback = right
    ? "Evidence accepted. Test the implicated gear while holding the others fixed."
    : v.selection === id
      ? "That rule fits. Pin the slip that shows the rule taking effect."
      : "That diagnosis does not explain this run. Compare the first unexpected action with the final receipt.";
  render();
  if (right) {
    $("tuning").scrollIntoView({ block: "nearest" });
    $("dials").querySelector("select").focus({ preventScroll: true });
  }
};
for (const [name, g] of Object.entries(gears)) {
  const label = item("label", $("dials"), g.title),
    select = document.createElement("select");
  select.id = "gear-" + name;
  label.append(select);
  for (const [value, title] of Object.entries(g.choices))
    select.add(new Option(title, value));
  select.onchange = () => {
    v.p = { ...v.p, [name]: select.value };
    v.trial = false;
    render();
  };
}
function compare() {
  const c = cases[id];
  return [c.ticket, c.fresh].map((t) => ({
    ticket: t,
    result: run(tickets[t], v.p),
  }));
}
function cleanRepair(rows) {
  const changes = Object.keys(gears).filter((k) => v.p[k] !== original()[k]);
  return (
    rows.every((row) => row.result.pass) &&
    (id === "intact"
      ? changes.length === 0
      : changes.length === 1 && changes[0] === id)
  );
}
$("settings").onsubmit = (e) => {
  e.preventDefault();
  v.trial = true;
  if (cleanRepair(compare())) seals.add(id);
  render();
  $("results").scrollIntoView({ block: "nearest" });
};
$("restart").onclick = () => goCase(id);
$("next").onclick = () => {
  if (id === names.at(-1)) {
    $("cabinet").scrollIntoView();
    $("cabinet-name").focus({ preventScroll: true });
    return;
  }
  goCase(names[names.indexOf(id) + 1]);
  $("bench").scrollIntoView();
};
function showTrial() {
  const area = $("results");
  area.replaceChildren();
  $("next").hidden = true;
  $("download").hidden = !v.trial;
  $("download-note").textContent = "";
  if (!v.trial) return;
  const rows = compare();
  for (const [i, { ticket: t, result: r }] of rows.entries()) {
    const box = document.createElement("article");
    box.dataset.pass = r.pass;
    area.append(box);
    item(
      "h3",
      box,
      (i ? "Fresh ticket · " : "Original ticket · ") +
        tickets[t].id +
        " " +
        tickets[t].prop,
    );
    item(
      "p",
      box,
      "Actual receipt · " +
        signature(r) +
        ". Keeper expected · " +
        r.goal.status +
        " · " +
        r.goal.value +
        ".",
    );
    const d = document.createElement("details");
    box.append(d);
    item("summary", d, "Read the repaired trace");
    const ol = document.createElement("ol");
    d.append(ol);
    r.events.forEach((e) => item("li", ol, e.text));
  }
  const passed = cleanRepair(rows);
  const explanation = {
    first: "First diagnosis and slip matched without asking for a hint.",
    revised: "The original diagnosis or slip needed a revision.",
    guided: "Michi gave a hint before the first diagnosis.",
  };
  item(
    "p",
    area,
    passed
      ? "Repair seal earned. " + explanation[first[id]]
      : rows.every((r) => r.result.pass)
        ? "Both receipts match. Restore the unrelated gears to isolate what fixed the run."
        : "A receipt still misses the expected outcome. Compare the traces and try the gear again.",
  );
  $("next").hidden = !passed;
  $("next").textContent =
    id === names.at(-1) ? "Open the mystery cabinets" : "Next repair →";
}
function render() {
  const c = cases[id],
    t = tickets[c.ticket],
    r = broken(),
    seen = r.events.slice(0, v.count),
    latest = seen.at(-1);
  const buttons = $("repairs").querySelectorAll("button");
  for (const [i, b] of [...buttons].entries()) {
    const k = b.dataset.repair;
    b.textContent =
      (seals.has(k) ? "✓ " : "") + (i + 1) + " · " + cases[k].name;
    b.setAttribute("aria-pressed", id === k);
  }
  $("lesson-level").textContent = c.level;
  $("case-title").textContent = c.name;
  $("case-title").tabIndex = -1;
  $("ticket").textContent =
    "Koko needs " +
    t.prop +
    " " +
    t.serial +
    ". Return the tagged prop or send a supported handoff to Michi.";
  $("gears-read").textContent =
    id === names[0]
      ? "Worked clue · Yesterday's drawer may have changed. Find out whether the model asks for today's register."
      : "Use the horn, press and casebook to inspect the observed steps.";
  $("machine-status").textContent = latest
    ? "Slip " + v.count + " of " + r.events.length + " · " + latest.text
    : "The winding key is ready. Each turn reveals one observed step.";
  const focus = seen.find((e) => e.code === v.pin) || latest;
  const activePart =
    !focus || focus.code === "goal"
      ? "goal"
      : focus.station === "horn"
        ? "model"
        : focus.station === "book"
          ? "runtime"
          : ["read", "unlisted", "scan"].includes(focus.code)
            ? "tool"
            : "harness";
  for (const part of document.querySelectorAll("[data-part]")) {
    if (part.dataset.part === activePart)
      part.setAttribute("aria-current", "step");
    else part.removeAttribute("aria-current");
  }
  $("wind").disabled = $("all").disabled = v.count === r.events.length;
  for (const b of stationButtons) {
    b.setAttribute("aria-pressed", v.station === b.dataset.station);
    b.dataset.latest = String(latest?.station === b.dataset.station);
  }
  $("trace-title").textContent = v.station ? owners[v.station] : "Ticket slips";
  $("unfilter").hidden = !v.station;
  const list = $("events"),
    focused = list.contains(document.activeElement)
      ? document.activeElement.dataset.slip
      : "";
  list.replaceChildren();
  for (const [i, e] of seen.entries()) {
    if (v.station && v.station !== e.station) continue;
    const b = button(list, "", "slip", e.code, () => {
      if (!v.signed) {
        v.pin = e.code;
        feedback = "";
        render();
      }
    });
    item("strong", b, i + 1 + " · " + owners[e.station]);
    item("span", b, e.text);
    b.setAttribute("aria-pressed", v.pin === e.code);
    b.disabled = v.signed;
  }
  if (!list.children.length)
    item(
      "p",
      list,
      v.station
        ? "No observed slip from this station yet."
        : "Turn the key above to follow the ticket.",
    );
  if (focused)
    list
      .querySelector('[data-slip="' + focused + '"]')
      ?.focus({ preventScroll: true });
  $("outcome").textContent =
    v.count === r.events.length
      ? "Guest outcome · " +
        signature(r) +
        ". Keeper expected · " +
        r.goal.status +
        " · " +
        r.goal.value +
        "."
      : "Guest outcome · awaiting the final step.";
  $("pinned").textContent = v.pin
    ? "Pinned slip · " + seen.find((e) => e.code === v.pin).text
    : "No evidence slip pinned yet.";
  $("diagnosis").value = v.selection;
  $("diagnosis").disabled = $("hint").disabled = $("sign").disabled = v.signed;
  $("diagnosis-note").textContent =
    feedback ||
    (v.signed
      ? "Evidence accepted. Test the gear settings below."
      : v.hint
        ? c.hint
        : "");
  $("tuning").hidden = !v.signed;
  for (const k of Object.keys(gears)) $("gear-" + k).value = v.p[k];
  showTrial();
  persist();
  sealCount();
}
for (const [name, c] of Object.entries(cabinets))
  $("cabinet-name").add(new Option(c.name, name));
$("cabinet-name").value = cab;
$("cabinet-name").onchange = (e) => {
  cab = e.target.value;
  nightNote = "";
  drawNight();
};
function readings() {
  return Object.fromEntries(
    tested[cab].map((k) => [
      k,
      signature(run(tickets[k], cabinets[cab].policy)),
    ]),
  );
}
function conclude(single) {
  const rows = compatible(readings());
  const canSplit = Object.keys(tickets).some(
    (k) => Object.keys(split(rows, k)).length > 1,
  );
  const ok =
    tested[cab].length &&
    (single ? rows.length === 1 : rows.length > 1 && !canSplit);
  if (ok) {
    seals.add(cab);
    nightNote = single
      ? "Kingfisher seal earned. One of the sixteen configurations fits every observed receipt."
      : "Cicada seal earned. The four fitting couriers give identical receipts on all eight tickets. Skipping the lookup hides both downstream gear settings.";
  } else
    nightNote = !tested[cab].length
      ? "Try a ticket before signing."
      : rows.length === 1
        ? "One configuration remains. You can identify it."
        : canSplit
          ? "Another available ticket can still separate the survivors. Inspect the predicted group sizes."
          : "Several settings fit every available ticket. No receipt here can tell them apart.";
  drawNight();
}
$("one").onclick = () => conclude(true);
$("many").onclick = () => conclude(false);
$("clear").onclick = () => {
  tested[cab] = [];
  nightNote = "";
  drawNight();
};
for (const [k, t] of Object.entries(tickets))
  button($("probes"), t.prop, "probe", k, () => {
    if (!tested[cab].includes(k)) tested[cab].push(k);
    nightNote = "";
    drawNight();
  });
for (const t of Object.values(tickets))
  item(
    "li",
    $("menu"),
    t.id +
      " · " +
      t.prop +
      " " +
      t.serial +
      " (" +
      t.colour +
      "). Yesterday " +
      t.old +
      ", register " +
      (t.listed ?? "blank") +
      ". Drawers: " +
      (Object.entries(t.drawers)
        .map(([k, x]) => k + " holds " + x.tag + " (" + x.paint + ")")
        .join(", ") || "empty") +
      ". " +
      (t.restart ? "Shift change before scan." : "Same shift."),
  );
$("download").onclick = async () => {
  const p = { ...v.p };
  try {
    const res = await fetch("examples/karakuri_courier.py");
    if (!res.ok) throw Error();
    const source = (await res.text()).replace(
      "SETTINGS = None",
      () => "SETTINGS = json.loads(" + JSON.stringify(JSON.stringify(p)) + ")",
    );
    const link = document.createElement("a"),
      url = URL.createObjectURL(new Blob([source], { type: "text/x-python" }));
    link.href = url;
    link.download = "karakuri_courier.py";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    $("download-note").textContent =
      "Run python3 karakuri_courier.py to inspect all eight SQLite receipts for these gears. Add --all for the full sixteen configurations.";
  } catch {
    $("download-note").textContent =
      "The courier could not be downloaded. Try again.";
  }
};
function drawNight() {
  const observed = readings(),
    rows = compatible(observed);
  $("candidates").textContent =
    rows.length +
    " of " +
    rack.length +
    " gear settings fit · " +
    tested[cab].length +
    " test tickets used.";
  $("observations").replaceChildren();
  for (const [k, value] of Object.entries(observed))
    item(
      "li",
      $("observations"),
      tickets[k].id + " " + tickets[k].prop + " → " + value,
    );
  $("splits").replaceChildren();
  for (const b of $("probes").querySelectorAll("button")) {
    const k = b.dataset.probe;
    b.disabled = tested[cab].includes(k);
    const outcomes = Object.entries(split(rows, k)).sort((a, b) => b[1] - a[1]);
    const sizes = outcomes.map(([, n]) => n);
    item(
      "p",
      $("splits"),
      tickets[k].prop +
        " · " +
        sizes.join(" / ") +
        (sizes.length === 1
          ? " · one possible receipt"
          : " · possible remaining groups") +
        ". " +
        outcomes.map(([receipt, n]) => receipt + " → " + n).join(", "),
    );
  }
  $("rows").replaceChildren();
  for (const p of rows)
    item(
      "p",
      $("rows"),
      Object.entries(p)
        .map(([k, val]) => gears[k].choices[val])
        .join(" · "),
    );
  $("night-note").textContent = nightNote;
  persist();
  sealCount();
}
render();
drawNight();
