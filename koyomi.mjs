import {
  days,
  teas,
  base,
  rounds,
  full,
  isDraft,
  letter,
  reference,
  windowLabel,
  queryPlan,
  makeLedger,
  runMemoryTool,
} from "./examples/koyomi.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-koyomi-v1";
const start = {
  level: 0,
  tickets: [[], []],
  charms: [],
  notes: [],
  pin: null,
  cup: null,
  receiptOpen: false,
  mask: 0,
  tested: null,
  view: [3, 3],
  sealed: false,
  echo: null,
  draft: { tea: "plum", begin: 5, end: 6 },
  prediction: "",
};
function changedCount(notes, r) {
  let count = 0;
  for (let day = 1; day <= 7; day++)
    if (reference(notes, day, 7).tea !== reference([...notes, r], day, 7).tea)
      count++;
  return count;
}
function restore() {
  const s = structuredClone(start);
  try {
    const old = JSON.parse(localStorage.getItem(key));
    if (!old) return s;
    if ([0, 1, 2].includes(old.level)) s.level = old.level;
    for (const [i, batch] of rounds.entries()) {
      for (const [j, q] of batch.entries()) {
        const row = old.tickets?.[i]?.[j],
          expected = reference(base, q.day, q.known);
        if (
          !row ||
          row.day !== q.day ||
          row.known !== q.known ||
          row.id !== expected.id ||
          row.tea !== expected.tea
        )
          break;
        s.tickets[i].push({ day: q.day, known: q.known, ...expected });
      }
    }
    const rows = [...base];
    for (const draft of Array.isArray(old.notes) ? old.notes : []) {
      if (!isDraft(draft)) break;
      const r = letter(draft, s.notes.length);
      if (changedCount(rows, r) !== draft.changed) break;
      s.notes.push({
        tea: draft.tea,
        begin: draft.begin,
        end: draft.end,
        changed: draft.changed,
      });
      rows.push(r);
    }
    s.charms = [0, 1, 2].filter(
      (i) => Array.isArray(old.charms) && old.charms.includes(i),
    );
    if (Number.isInteger(old.mask) && old.mask >= 0 && old.mask <= 15)
      s.mask = old.mask;
    if (old.tested === s.mask) s.tested = s.mask;
    if (
      Array.isArray(old.view) &&
      old.view.length === 2 &&
      old.view.every((x) => Number.isInteger(x) && x >= 0 && x <= 7)
    )
      s.view = old.view;
    if (isDraft(old.draft))
      s.draft = {
        tea: old.draft.tea,
        begin: old.draft.begin,
        end: old.draft.end,
      };
    if (
      old.prediction !== "" &&
      Number.isInteger(old.prediction) &&
      old.prediction >= 0 &&
      old.prediction <= 7
    )
      s.prediction = old.prediction;
    if (["missing", "service", "original", "today"].includes(old.echo))
      s.echo = old.echo;
    s.sealed = old.sealed === true && s.notes.length > 0;
    if (s.level < 2) {
      const n = s.tickets[s.level].length;
      s.receiptOpen =
        n > 0 && (old.receiptOpen === true || n === rounds[s.level].length);
      const q = rounds[s.level][s.receiptOpen ? n - 1 : n];
      if (base.some((r) => r.id === old.pin && r.logged <= q.known))
        s.pin = old.pin;
      if (teas.includes(old.cup)) s.cup = old.cup;
    }
  } catch {}
  return s;
}
const state = restore();
let db,
  notes,
  audit,
  note = "",
  amendNote = "";
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {}
}
function award(i) {
  if (!state.charms.includes(i)) state.charms.push(i);
}
function current() {
  const batch = state.tickets[state.level],
    orders = rounds[state.level];
  return orders[
    Math.min(orders.length - 1, batch.length - (state.receiptOpen ? 1 : 0))
  ];
}
function tag(r) {
  return r.id ? r.tea + " · letter " + r.id : "ask Michi · no letter";
}
function step(level, reset = false) {
  state.level = level;
  state.cup = null;
  state.pin = null;
  note = "";
  amendNote = "";
  if (level < 2) {
    if (reset) state.tickets[level] = [];
    state.receiptOpen = state.tickets[level].length === rounds[level].length;
  } else {
    state.receiptOpen = false;
    if (reset) {
      state.mask = 0;
      state.tested = null;
      state.sealed = false;
      state.echo = null;
      state.prediction = "";
    }
    audit = state.tested === null ? null : db.audit(notes, state.tested);
  }
  render();
  $("mission").focus({ preventScroll: true });
}
function pour(ask = false) {
  if (state.level === 2 || state.receiptOpen) return;
  const q = current(),
    expected = db.lookup(q.day, q.known);
  if (ask && expected.id) {
    note =
      "Koko already has a letter covering " +
      days[q.day] +
      ". Check when each promise begins.";
    render();
    return;
  }
  if (!ask) {
    const chosen = notes.find((r) => r.id === state.pin);
    if (!chosen)
      note =
        "Pin a letter from Koko’s drawer, then choose its tea jar. If the drawer is empty, ask Michi.";
    else if (q.day < chosen.begin)
      note =
        "Too early for " +
        chosen.id +
        ". Its first service day is " +
        days[chosen.begin] +
        ". The requested cup is for " +
        days[q.day] +
        ".";
    else if (q.day >= chosen.end)
      note =
        "Letter " +
        chosen.id +
        " ends before this service day. Find a promise still in force on " +
        days[q.day] +
        ".";
    else if (chosen.id !== expected.id)
      note =
        "That older letter covers the day, but a later amendment also covers it. Pin the newest qualifying letter.";
    else if (state.cup !== expected.tea)
      note =
        "You pinned " +
        chosen.id +
        ". Read its flavor, then tap the matching jar on the counter.";
    else note = "";
    if (note) {
      render();
      return;
    }
  }
  const receipt = { day: q.day, known: q.known, ...expected };
  state.tickets[state.level].push(receipt);
  state.receiptOpen = true;
  state.view = [q.day, q.known];
  state.cup = expected.tea;
  state.pin = expected.id;
  const finished =
    state.tickets[state.level].length === rounds[state.level].length;
  if (finished) award(state.level);
  note =
    (finished
      ? state.level
        ? "Calendar ribbon earned! "
        : "Tea sprig earned! "
      : "Ticket stamped. ") +
    (expected.id
      ? "Served " +
        expected.tea +
        " for " +
        days[q.day] +
        " from " +
        expected.id +
        ", using mail through " +
        days[q.known] +
        "."
      : "The drawer was empty on the eve of opening. Koko asks before promising a tea.");
  render();
}
function next() {
  if (state.tickets[state.level].length === rounds[state.level].length)
    step(state.level + 1);
  else {
    state.pin = null;
    state.cup = null;
    state.receiptOpen = false;
    note = "";
    render();
  }
}
function checkRules() {
  state.tested = state.mask;
  audit = db.audit(notes, state.mask);
  note = audit.first
    ? "Follow the first missed order below, then change the lookup."
    : "Every cup and source matched. Recover the agent’s original tool call below.";
  render();
}
function draftFromControls() {
  return {
    begin: Number($("begin").value),
    end: Number($("last").value) + 1,
    tea: $("flavor").value,
  };
}
function updateDraft() {
  state.draft = draftFromControls();
  state.prediction =
    $("prediction").value === "" ? "" : Number($("prediction").value);
  amendNote = "";
  $("amend-msg").textContent = "";
  persist();
}
function fileLetter() {
  if (state.sealed || state.tested !== full || state.echo !== "original")
    return;
  const d = draftFromControls();
  updateDraft();
  if (!isDraft(d)) {
    amendNote = "The last service day must be on or after the first.";
    render();
    return;
  }
  if (state.prediction === "") {
    amendNote =
      "Count the cups on Sunday’s current menu that would change flavor. Choose your prediction.";
    render();
    return;
  }
  const r = letter(d, state.notes.length),
    affected = [];
  for (let i = d.begin; i < d.end; i++)
    if (db.lookup(i, 7).tea !== r.tea) affected.push(days[i]);
  if (state.prediction !== affected.length) {
    amendNote =
      "The envelope is still open. Count only service days inside your range whose current tea differs from " +
      d.tea +
      ".";
    render();
    return;
  }
  db.append(r);
  notes.push(r);
  state.notes.push({ ...d, changed: affected.length });
  state.sealed = true;
  state.view = [d.begin, 7];
  award(2);
  amendNote =
    "Steam spirit seal earned! Filed " +
    r.id +
    ". " +
    (affected.length
      ? "Changed cups on " + affected.join(", ") + "."
      : "All flavors stayed the same. The qualifying days now cite your new letter.") +
    " Every earlier mailbox still has its original answers.";
  audit = db.audit(notes, state.tested);
  render();
}
function why(r, day, known, winner) {
  if (r.logged > known) return "still sealed at this cutoff";
  if (r.begin > day) return "starts after this service day";
  if (r.end <= day) return "has already ended";
  return r.id === winner.id
    ? "newest qualifying letter"
    : "covered the date until a newer qualifying letter arrived";
}
function paintCalendar() {
  const [day, known] = state.view,
    winner = db.lookup(day, known);
  let html =
    '<table class="grid"><caption>Mail through ↓　 Tea for →</caption><thead><tr><th scope="col">Mail</th>' +
    days.map((d) => '<th scope="col">' + d + "</th>").join("") +
    "</tr></thead><tbody>";
  for (let k = 0; k < 8; k++) {
    html += '<tr><th scope="row">' + days[k] + "</th>";
    for (let d = 0; d < 8; d++) {
      const r = db.lookup(d, k),
        text = r.tea ? r.tea[0].toUpperCase() : "—";
      html +=
        '<td><button data-day="' +
        d +
        '" data-known="' +
        k +
        '" data-color="' +
        (r.tea || "none") +
        '" aria-label="Tea for ' +
        days[d] +
        ", mail through " +
        days[k] +
        ": " +
        tag(r) +
        '" aria-pressed="' +
        (d === day && k === known) +
        '">' +
        text +
        "</button></td>";
    }
    html += "</tr>";
  }
  $("matrix").innerHTML = html + "</tbody></table>";
  $("cell").textContent =
    "Tea for " +
    days[day] +
    ", using mail through " +
    days[known] +
    " → " +
    tag(winner) +
    ".";
  $("explain").innerHTML = notes
    .map(
      (r) =>
        "<li><b>" +
        r.id +
        " · " +
        r.tea +
        "</b> · arrived " +
        days[r.logged] +
        " · applies " +
        windowLabel(r) +
        " · " +
        why(r, day, known, winner) +
        "</li>",
    )
    .join("");
}
function counter() {
  const level = state.level,
    q = current(),
    done = state.receiptOpen,
    allowed = notes.filter((r) => r.logged <= q.known);
  $("mission").textContent = q.title;
  $("instruction").textContent = q.prompt;
  $("served-day").textContent = days[q.day];
  $("known-day").textContent = days[q.known];
  $("slips").replaceChildren();
  for (const r of allowed) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.pin = r.id;
    b.disabled = done;
    b.setAttribute("aria-pressed", String(state.pin === r.id));
    b.innerHTML =
      r.id +
      " · " +
      r.tea +
      "<small>Arrived " +
      days[r.logged] +
      " · for " +
      windowLabel(r) +
      "</small>";
    $("slips").append(b);
  }
  if (!allowed.length) $("slips").textContent = "The mail drawer is empty.";
  const count = state.tickets[level].length;
  $("cup").textContent =
    "Pin · " +
    (state.pin || "choose a letter") +
    "　Cup · " +
    (state.cup || "tap a jar");
  $("pour").disabled = done;
  $("ask").disabled = done;
  $("next").hidden = !done;
  $("next").textContent =
    count === rounds[level].length
      ? level === 0
        ? "Rewind the mail →"
        : "Mend the calendar →"
      : "Take the next ticket →";
  $("message").textContent =
    note ||
    (done
      ? "Saved ticket · " + tag(state.tickets[level].at(-1)) + "."
      : "Ticket " + (count + 1) + " of " + rounds[level].length);
  for (const b of document.querySelectorAll(".jar")) {
    b.disabled = done;
    b.setAttribute("aria-pressed", String(b.dataset.tea === state.cup));
  }
}
function workshop() {
  $("mission").textContent = "Clear the steam spirit’s fog";
  $("instruction").textContent =
    "Koko’s memory lookup mixes past and future letters. Choose its rules. Make it return the correct tea and source on every square of the two-date calendar.";
  $("next").hidden = true;
  for (const b of document.querySelectorAll(".jar")) {
    b.disabled = true;
    b.setAttribute("aria-pressed", "false");
  }
  for (const el of document.querySelectorAll("#engine input"))
    el.checked = !!(state.mask & Number(el.value));
  $("message").textContent = note;
  if (audit && state.tested !== null) {
    const f = audit.first;
    $("audit").textContent =
      audit.passed + " / 64 tea-and-receipt pairs matched.";
    if (f) {
      const btn = document.createElement("button");
      btn.className = "quiet";
      btn.textContent =
        "Inspect " + days[f.day] + " with " + days[f.known] + " mail";
      btn.onclick = () => {
        state.view = [f.day, f.known];
        paintCalendar();
        persist();
        $("evidence").open = true;
        $("cell").scrollIntoView({ block: "center" });
      };
      $("audit").append(
        document.createTextNode(
          " Got " + tag(f.got) + ". Expected " + tag(f.expected) + ". ",
        ),
        btn,
      );
    }
  } else $("audit").textContent = "";
}
function echoTurn() {
  const args = { service_day: 3 },
    cutoff = { service: 3, original: 4, today: 7 }[state.echo];
  if (cutoff !== undefined) args.known_by = cutoff;
  return {
    call: { name: "lookup_tea", arguments: args },
    result: runMemoryTool(args, db.lookup),
  };
}
function render() {
  const level = state.level,
    isLab = level === 2;
  $("rank").textContent = [
    "Apprentice · Tea counter",
    "Memory keeper · Mail shelf",
    "Calendar maker · Sunday workshop",
  ][level];
  for (const b of document.querySelectorAll("[data-level]")) {
    b.setAttribute("aria-pressed", String(Number(b.dataset.level) === level));
    b.dataset.earned = state.charms.includes(Number(b.dataset.level));
  }
  $("charms").textContent = state.charms.length + " / 3 charms";
  $("counter").hidden = isLab;
  $("engine").hidden = !isLab;
  if (isLab) workshop();
  else counter();
  $("echo").hidden = !isLab || state.tested !== full;
  const replay = echoTurn();
  $("tool-trace").textContent =
    "Model → lookup_tea(" +
    JSON.stringify(replay.call.arguments) +
    ")" +
    (state.echo
      ? "\nHarness → " +
        (replay.result.status === "clarify"
          ? "request a missing date"
          : "run SQLite") +
        "\nResult → " +
        JSON.stringify(replay.result)
      : "");
  $("echo-msg").textContent =
    state.echo === "original"
      ? "Restored Thursday’s answer · yuzu from C. The runtime can file that exact observation. Sunday’s mailbox is open."
      : state.echo === "missing"
        ? "The harness asks for the cutoff. It made no database lookup."
        : state.echo
          ? "This returns " +
            replay.result.tea +
            " from " +
            replay.result.source +
            ". It answers a different mailbox date. Find the date Koko knew this on."
          : "The original request and its service date are still on the ticket.";
  for (const b of document.querySelectorAll("[data-echo]"))
    b.setAttribute("aria-pressed", String(b.dataset.echo === state.echo));
  $("amend").hidden =
    !isLab || state.tested !== full || state.echo !== "original";
  const lastCup = isLab ? null : state.tickets[level].at(-1);
  $("served-cup").hidden = !state.receiptOpen || !lastCup?.tea;
  if (lastCup?.tea) {
    $("served-cup").dataset.brew = lastCup.tea;
    $("cup-label").textContent = days[lastCup.day] + " · " + lastCup.tea;
  }

  $("menu-before").textContent =
    "Sunday’s current menu · " +
    days
      .slice(1)
      .map((day, i) => day + " " + tag(db.lookup(i + 1, 7)))
      .join(" / ");
  for (const id of ["begin", "last", "flavor", "prediction", "file"])
    $(id).disabled = state.sealed;
  $("begin").value = state.draft.begin;
  $("last").value = state.draft.end - 1;
  $("flavor").value = state.draft.tea;
  $("prediction").value = state.prediction;
  $("again").hidden = !state.sealed;
  $("amend-msg").textContent =
    amendNote ||
    (state.sealed
      ? "Sunday amendment E" +
        state.notes.length +
        " is saved. Earlier cutoffs keep their own evidence."
      : "");
  $("query").textContent = queryPlan(isLab ? state.mask : full);
  $("version").textContent =
    "SQLite " +
    db.version +
    " runs locally. The calendar shows the full dated lookup. The workshop query above follows your selected rules.";
  paintCalendar();
  persist();
}
function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function boot() {
  const sqlite = await window.sqlite3InitModule();
  notes = [...base, ...state.notes.map(letter)];
  db = makeLedger(sqlite, notes.slice(base.length));
  for (let i = 1; i < 8; i++)
    for (const id of ["begin", "last"]) $(id).add(new Option(days[i], i));
  for (const tea of teas) $("flavor").add(new Option(tea, tea));
  $("prediction").add(new Option("Choose a number", ""));
  for (let i = 0; i < 8; i++) $("prediction").add(new Option(i, i));
  for (const b of document.querySelectorAll("[data-level]"))
    b.onclick = () => step(Number(b.dataset.level));
  for (const b of document.querySelectorAll(".jar"))
    b.onclick = () => {
      state.cup = b.dataset.tea;
      note = "";
      render();
    };
  $("slips").onclick = (e) => {
    const b = e.target.closest("[data-pin]");
    if (b && !b.disabled) {
      state.pin = b.dataset.pin;
      note = "";
      render();
      document
        .querySelector('[data-pin="' + state.pin + '"]')
        ?.focus({ preventScroll: true });
    }
  };
  $("matrix").onclick = (e) => {
    const b = e.target.closest("[data-day]");
    if (b) {
      state.view = [Number(b.dataset.day), Number(b.dataset.known)];
      paintCalendar();
      persist();
      document
        .querySelector(
          '[data-day="' +
            state.view[0] +
            '"][data-known="' +
            state.view[1] +
            '"]',
        )
        .focus({ preventScroll: true });
    }
  };
  $("pour").onclick = () => pour();
  $("ask").onclick = () => pour(true);
  $("next").onclick = next;
  $("reset").onclick = () => step(state.level, true);
  $("engine").onchange = () => {
    state.mask = [...document.querySelectorAll("#engine input:checked")].reduce(
      (s, i) => s + Number(i.value),
      0,
    );
    state.tested = null;
    audit = null;
    note = "";
    render();
  };
  for (const b of document.querySelectorAll("[data-echo]"))
    b.onclick = () => {
      state.echo = b.dataset.echo;
      render();
    };
  $("test").onclick = checkRules;
  $("file").onclick = fileLetter;
  $("again").onclick = () => {
    state.sealed = false;
    state.prediction = "";
    amendNote = "";
    render();
  };
  for (const id of ["begin", "last", "flavor", "prediction"])
    $(id).onchange = updateDraft;
  $("save-db").onclick = () =>
    download("koyomi.sqlite3", db.bytes(), "application/vnd.sqlite3");
  $("save-json").onclick = () => {
    const [day, known] = state.view;
    download(
      "koyomi-tickets.json",
      JSON.stringify(
        {
          format: "koyomi-tea/1",
          replay: state.echo ? echoTurn() : null,
          tickets: state.tickets,
          amendments: state.notes,
          inspection: { day, known, ...db.lookup(day, known) },
        },
        null,
        2,
      ),
      "application/json",
    );
  };
  if (state.tested !== null) audit = db.audit(notes, state.tested);
  render();
  $("shop").hidden = false;
  $("opening").remove();
}
boot().catch(() => {
  $("opening").textContent = "Koko couldn’t open the local database. ";
  const b = document.createElement("button");
  b.textContent = "Try the tea drawer again";
  b.onclick = () => location.reload();
  $("opening").append(b);
});
