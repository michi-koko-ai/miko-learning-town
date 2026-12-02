import { drawers, orders, openDesk } from "./omoide-desk.mjs";

const $ = (id) => document.getElementById(id);
const key = "miko-omoide-v1",
  rooms = ["file", "recall", "recipe", "amend", "free"];
const titles = [
  "Open the memory drawers",
  "Breakfast by the window",
  "The kettle spirit’s recipe trial",
  "Two letters after checkout",
  "The returning-guest counter",
];
const goals = [
  "Put each slip where a later agent can use it. Drag the slip onto a drawer, or tap a drawer to file it.",
  "Read Koko’s question. Bring one source into working memory and answer with a cup. Two slips can name the same tea for different reasons.",
  "Koko’s old scroll remembers her usual cup. The kettle spirit has guests with special requests and an empty kettle. Test two lines of the recipe before you hang it.",
  "A dated receipt and a signed change arrive from Koko. Decide which updates her usual tea and which belongs in her history.",
  "Change the guest, today’s request and the kettle. Run the old scroll and the tested scroll on the same breakfast.",
];
const symbols = ["▤", "☂", "✿", "♨"];
const tea = ["plum", "barley", "sencha"];
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const button = (cmd, label, cls = "choice", active = null) =>
  '<button type="button" data-cmd="' +
  cmd +
  '" class="' +
  cls +
  '"' +
  (active === null ? "" : ' aria-pressed="' + active + '"') +
  ">" +
  label +
  "</button>";
const cups = (prefix) =>
  '<div class="choices">' +
  [...tea, "ask"]
    .map((t) =>
      button(prefix + t, t === "ask" ? "Ask Koko" : "♨ " + t, "cup " + t),
    )
    .join("") +
  "</div>";
let desk,
  sqlite,
  schema,
  events = [],
  lastRaw,
  earned = false,
  loading = false;
function readMoves() {
  let raw;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return false;
  }
  if (raw === lastRaw) return false;
  let entry;
  try {
    entry = JSON.parse(raw) || {};
  } catch {
    entry = {};
  }
  const fresh = openDesk(sqlite, schema),
    accepted = [];
  try {
    for (const cmd of Array.isArray(entry.events) ? entry.events : [])
      if (typeof cmd === "string" && fresh.move(cmd).ok) accepted.push(cmd);
  } catch (error) {
    fresh.close();
    throw error;
  }
  if (desk) desk.close();
  desk = fresh;
  earned = entry.earned === true || fresh.s.chapter === "free";
  events = accepted;
  lastRaw = raw;
  return true;
}
function save() {
  const raw = JSON.stringify({ events, earned });
  try {
    localStorage.setItem(key, raw);
    lastRaw = raw;
  } catch {}
}
function slipView(card, drag = false) {
  return (
    '<div class="slip" ' +
    (drag ? 'draggable="true"' : "") +
    '><i class="cat ' +
    (card.koko ? "koko" : "") +
    '" aria-hidden="true"></i><small>' +
    esc(card.sub) +
    "</small><b>" +
    esc(card.title) +
    "</b><p>" +
    esc(card.note) +
    "</p></div>"
  );
}
function drawersView() {
  return (
    '<div class="drawers">' +
    drawers
      .map(([kind, name, question], i) =>
        button(
          kind,
          '<i aria-hidden="true">' +
            symbols[i] +
            "</i><span><b>" +
            name +
            "</b><small>" +
            kind +
            " · " +
            question +
            "</small></span>",
          "drawer",
          desk.s.drawer === kind,
        ),
      )
      .join("") +
    "</div>"
  );
}
function fileView() {
  const c = desk.slip();
  return (
    '<div class="desk">' +
    slipView(
      {
        ...c,
        sub:
          "Incoming slip " +
          (desk.s.index + 1) +
          " of " +
          (desk.s.chapter === "file" ? 4 : 2),
        koko: c.guest === "Koko",
      },
      true,
    ) +
    drawersView() +
    '</div><details class="lesson"><summary>See an example for each drawer</summary>' +
    drawers
      .map(([kind, name, , eg]) => "<p><b>" + name + "</b> · " + eg + "</p>")
      .join("") +
    "</details>"
  );
}
function recallView() {
  const s = desk.s,
    o = orders[s.index];
  if (!o)
    return (
      '<div class="receipt"><b>Breakfast receipts signed</b><p>Watch the room slate when Koko checks out. The diary keeps the rainy visit and the guest book keeps her usual.</p></div>' +
      button("checkout", "Ring the checkout bell", "primary")
    );
  const trace = s.drawer ? desk.readTrace(s.drawer) : null;
  const record = trace?.record;
  return (
    '<div class="desk">' +
    slipView({
      sub: "Koko · Question " + (s.index + 1) + " of 3",
      title: o.question,
      note: o.why,
      koko: true,
    }) +
    drawersView() +
    "</div>" +
    (s.drawer
      ? '<div class="readout"><b>Retrieved into this turn</b><p>' +
        esc(record?.note || "No matching record for this visit.") +
        "</p><small>Source · " +
        esc(record?.source || "empty") +
        '</small><details class="query"><summary>Inspect the SQLite read</summary><code>' +
        esc(trace.sql) +
        "</code><p>Bound values · " +
        esc(JSON.stringify(trace.bind)) +
        "</p></details>" +
        "</div><h3>What does that evidence support?</h3>" +
        cups("cup-")
      : '<p class="small">Open a drawer. Its matching record and source will appear here.</p>')
  );
}
function cards(rows) {
  return (
    '<div class="trials">' +
    rows
      .map(
        (r) =>
          '<div class="card ' +
          (r.passed ? "pass" : "miss") +
          '"><b>' +
          esc(r.visit) +
          " · " +
          (r.passed ? "Pass" : "Miss") +
          "</b><small>" +
          esc(r.scene) +
          "</small><p>Wanted " +
          esc(r.wanted || "unspecified") +
          " → " +
          esc(r.action) +
          "</p><small>Expected · " +
          esc(r.expected) +
          "</small></div>",
      )
      .join("") +
    "</div>"
  );
}
function recipeView() {
  const s = desk.s;
  if (!s.diagnosed) {
    const practice = desk.scores("practice"),
      selected = practice.find((r) => r.visit === s.mat);
    return (
      '<div class="receipt"><b>Checkout receipt</b> · Active room slates ' +
      desk.count("working") +
      " · Rain diaries " +
      desk.count("episodic") +
      " · Guest facts " +
      desk.count("semantic") +
      '</div><h3>Catch the wrong breakfast</h3><p>The kettle spirit follows the old scroll. Visit a table, read its order and flag the cup that disagrees.</p><div class="mats">' +
      practice
        .map((r) =>
          button(
            "mat-" + r.visit,
            '<span class="saucer ' +
              esc(r.action) +
              '" aria-hidden="true">' +
              (r.action === "ask" ? "?" : "♨") +
              "</span><b>Table " +
              r.visit +
              "</b><small>" +
              esc(r.action === "ask" ? "Guest asked" : r.action + " poured") +
              "</small>",
            "mat",
            s.mat === r.visit,
          ),
        )
        .join("") +
      "</div>" +
      (selected
        ? '<div class="counter-card"><b>Ticket ' +
          selected.visit +
          "</b><p>" +
          esc(selected.scene) +
          "</p><p>Old scroll → " +
          esc(selected.action) +
          "</p>" +
          button("flag", "Flag this delivery", "primary") +
          "</div>"
        : "")
    );
  }
  return (
    '<div class="receipt"><b>After K17 checks out</b><p>Active room slates · ' +
    desk.count("working") +
    " &nbsp; Rain diaries · " +
    desk.count("episodic") +
    " &nbsp; Guest facts · " +
    desk.count("semantic") +
    '</p></div><div class="controls"><fieldset><legend>1 · Choose the requested tea</legend>' +
    button(
      "profile",
      "Always use the profile",
      "choice",
      s.priority === "profile",
    ) +
    button(
      "stay",
      "Stay request first, then profile",
      "choice",
      s.priority === "stay",
    ) +
    "</fieldset><fieldset><legend>2 · Chosen tea unavailable</legend>" +
    button(
      "pour",
      "Substitute plum if stocked",
      "choice",
      s.missing === "pour",
    ) +
    button("ask", "Ask the guest", "choice", s.missing === "ask") +
    '</fieldset></div><div class="choices">' +
    button("taste", "Run four practice breakfasts", "primary") +
    button("surprise", "Ring for two surprise guests") +
    button("hang", "Hang the tested scroll") +
    "</div>" +
    (s.tested
      ? "<h3>Practice receipts</h3>" + cards(desk.scores("practice"))
      : "") +
    (s.transfer
      ? "<h3>Surprise receipts</h3>" + cards(desk.scores("transfer"))
      : "")
  );
}
function amendments() {
  if (desk.s.index < 2) return fileView();
  const history = desk.journal().filter((r) => r.drawer === "episodic");
  return (
    '<div class="chronicle">' +
    history
      .map(
        (r) =>
          '<div class="card"><b>' +
          esc(r.visit) +
          " · Episode</b><p>" +
          esc(r.title) +
          " · " +
          esc(r.tea) +
          "</p></div>",
      )
      .join("") +
    '<div class="card"><b>Current guest fact</b><p>' +
    esc(desk.read("semantic").tea) +
    '</p></div></div><div class="ticket"><h3>Koko returns without a special request.</h3><p>The kettle holds barley and plum. Which move follows the tested scroll?</p></div>' +
    cups("final-")
  );
}
function lab() {
  return (
    '<p class="medal">✿ Four-drawer charm earned</p><div class="lab"><label>Guest <select id="guest"><option>Koko</option><option>Sora</option></select></label><label>This stay <select id="request"><option value="">No special request</option>' +
    tea.map((t) => "<option>" + t + "</option>").join("") +
    "</select></label><fieldset><legend>Available kettles</legend>" +
    tea
      .map(
        (t) =>
          '<label><input type="checkbox" name="stock" value="' +
          t +
          '" ' +
          (t === "sencha" ? "" : "checked") +
          ">" +
          t +
          "</label>",
      )
      .join("") +
    '</fieldset><div class="choices"><button class="primary" type="button" data-pour>Serve this breakfast</button>' +
    button("replay", "Replay the inn") +
    '</div><div id="lab-result" class="receipt" role="status"></div></div><a href="walk.html#at/omoide.html%23inn">Return to the inn’s street →</a>'
  );
}
function serve() {
  const guest = $("guest").value,
    request = $("request").value,
    stock = [...document.querySelectorAll("[name=stock]:checked")].map(
      (el) => el.value,
    );
  $("lab-result").innerHTML = desk
    .counterexample(guest, request, stock)
    .map(
      (r) =>
        "<p><b>" +
        (r.recipe === "stay-ask" ? "Tested scroll" : "Old scroll") +
        "</b> · wants " +
        esc(r.wanted || "unspecified") +
        " → " +
        esc(r.action) +
        "</p>",
    )
    .join("");
}
function render(msg = "") {
  const s = desk.s,
    i = rooms.indexOf(s.chapter);
  document.querySelectorAll(".strip span").forEach((el, j) => {
    el.classList.toggle("done", j < i);
    if (j === i) el.setAttribute("aria-current", "step");
    else el.removeAttribute("aria-current");
  });
  $("rank").textContent = [
    "Beginner · Filing",
    "Intermediate · Retrieval",
    "Advanced · Procedure tests",
    "Expert · Memory updates",
    "Open practice · Live SQLite",
  ][i];
  $("title").textContent = titles[i];
  $("mission").textContent = goals[i];
  $("board").innerHTML = [fileView, recallView, recipeView, amendments, lab][
    i
  ]();
  $("feedback").textContent = msg;
  $("after").innerHTML =
    i === 4
      ? '<p class="small">Compare your receipts with <a href="field-note-135.html">Michi’s field letter</a>.</p>'
      : "";
  if (i === 4) serve();
}
function fly(oldRect, targetRect) {
  if (
    !oldRect ||
    !targetRect ||
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !Element.prototype.animate
  )
    return;
  const ch = document.createElement("span");
  ch.className = "flying-slip";
  ch.textContent = "✉";
  ch.setAttribute("aria-hidden", "true");
  document.body.append(ch);
  const end = ch.animate(
    [
      {
        transform:
          "translate(" + oldRect.x + "px," + oldRect.y + "px) rotate(-8deg)",
      },
      {
        transform:
          "translate(" + targetRect.x + "px," + targetRect.y + "px) scale(.5)",
        opacity: 0,
      },
    ],
    { duration: 380, easing: "ease-out" },
  );
  end.onfinish = () => ch.remove();
}
function act(cmd, el) {
  if (!desk) return;
  if (readMoves()) {
    render(
      "A second window updated the desk. Read the current ticket before making a move.",
    );
    return;
  }
  const chapter = desk.s.chapter,
    from = $("board")
      .querySelector("[draggable=true]")
      ?.getBoundingClientRect(),
    to = el?.getBoundingClientRect();
  let result;
  if (cmd === "replay" && chapter === "free") {
    desk.close();
    desk = openDesk(sqlite, schema);
    events = [];
    result = {
      ok: true,
      msg: "The inn has reopened. Your four-drawer charm stays in the passport.",
    };
  } else {
    result = desk.move(cmd);
    if (result.ok) {
      events.push(cmd);
      if (desk.s.chapter === "free") earned = true;
    }
  }
  if (result.ok) save();
  render(result.msg);
  if (result.ok && from) fly(from, to);
  if (chapter !== desk.s.chapter) $("title").focus({ preventScroll: true });
  else
    (
      $("board").querySelector('[data-cmd="' + cmd + '"]') ||
      $("board").querySelector("button")
    )?.focus({ preventScroll: true });
}
async function boot() {
  if (loading) return;
  loading = true;
  try {
    const response = await fetch(
      new URL("examples/omoide.sql", import.meta.url),
    );
    if (!response.ok) throw Error("schema");
    schema = await response.text();
    sqlite = await window.sqlite3InitModule();
    if (!readMoves()) desk = openDesk(sqlite, schema);
    render();
  } catch {
    $("board").innerHTML =
      '<div class="lesson">The local SQLite desk could not open. <button type="button" class="choice" id="retry">Open the desk again</button></div>';
    $("retry").onclick = boot;
  } finally {
    loading = false;
  }
}
$("start").addEventListener("click", () => {
  $("front").scrollIntoView({ block: "start" });
  $("title").focus({ preventScroll: true });
});
$("board").addEventListener("click", (e) => {
  const b = e.target.closest("[data-cmd]");
  if (b) act(b.dataset.cmd, b);
  if (e.target.closest("[data-pour]")) serve();
});
$("board").addEventListener("dragstart", (e) => {
  if (e.target.closest(".slip[draggable]"))
    e.dataTransfer.setData("text/plain", "inn-slip");
});
$("board").addEventListener("dragover", (e) => {
  if (e.target.closest(".drawer")) e.preventDefault();
});
$("board").addEventListener("drop", (e) => {
  const b = e.target.closest(".drawer");
  if (b && e.dataTransfer.getData("text/plain") === "inn-slip") {
    e.preventDefault();
    act(b.dataset.cmd, b);
  }
});
window.addEventListener("storage", (e) => {
  if (desk && (e.key === key || e.key === null) && readMoves())
    render("The other desk window updated this shift.");
});
boot();
