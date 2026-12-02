import {
  act,
  coverage,
  editionRows,
  floors,
  readers,
  request,
  restore,
} from "./examples/shiori-register.mjs";
const key = "miko-shiori-book-v1";
const desk = document.querySelector("#desk");
let saved;
try {
  saved = JSON.parse(localStorage.getItem(key));
} catch {}
let log = Array.isArray(saved?.log) ? saved.log : [];
let state = restore(log);
let reader = Object.hasOwn(readers, saved?.reader) ? saved.reader : "pi";
let notify = "",
  storageWarning = "";
const params = new URLSearchParams(location.search);
const source = params.get("from");
const back = document.querySelector("#back");
if (source === "stacks") {
  const dest = new URL("stacks.html", location.href);
  for (const tag of ["street", "study", "tram", "course", "commission"]) {
    if (params.has(tag)) dest.searchParams.set(tag, params.get(tag));
  }
  const room = params.get("room") || "library";
  dest.hash = /^(find|fuse|judge)\/[12]$/.test(room) ? room : "library";
  back.href = dest.href;
  back.textContent = "Hidden Stacks";
}
if (source === "bakery") {
  back.href = "walk.html";
  back.textContent = "Bakery Lane";
}
if (source === "coding") {
  back.href = "school.html#unit/route-12";
  back.textContent = "Coding-agent workshop";
}
if (source === "first") {
  back.href = "school.html#unit/route-01";
  back.textContent = "First agent unit";
}
if (source === "till") {
  back.href = "school.html#harness-window";
  back.textContent = "Clockwork till";
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ log, reader }));
  } catch {
    storageWarning = "Progress can only be kept in this tab.";
  }
}
function floorsBar() {
  return (
    '<ol class="ribbons" aria-label="Dungeon floors">' +
    floors
      .map((f, i) => {
        const cleared = i < state.floor || (i === state.floor && state.cleared);
        return (
          '<li class="' +
          (cleared ? "lit" : "") +
          '" ' +
          (i === state.floor ? 'aria-current="step"' : "") +
          '><span aria-hidden="true">' +
          (cleared ? "✦" : "◇") +
          "</span> " +
          f.name +
          "</li>"
        );
      })
      .join("") +
    "</ol>"
  );
}
function slips() {
  if (!state.receipts.length)
    return '<p class="empty">Your casebook is empty. Choose a window above to read its three lines.</p>';
  return state.receipts
    .map((r) => {
      const old = r.edition !== state.edition;
      const first = r.page * 3;
      const buttons = editionRows(floors[state.floor], r.edition)
        .slice(first, first + 3)
        .map((line, i) => {
          const n = first + i + 1;
          return (
            '<button class="line" data-pin="' +
            n +
            '" ' +
            (old || state.cleared ? "disabled" : "") +
            ' aria-pressed="' +
            (!old && n === state.pinned) +
            '"><small>' +
            n +
            "</small><span>" +
            line +
            "</span></button>"
          );
        })
        .join("");
      return (
        '<section class="slip ' +
        (old ? "old" : "") +
        '"><h4>' +
        readers[r.reader].name +
        " · edition " +
        r.edition +
        (old ? " · superseded" : "") +
        "</h4><code>" +
        request(r.reader, r.page) +
        "</code>" +
        buttons +
        "</section>"
      );
    })
    .join("");
}
const fox = '<span class="paper-fox" aria-hidden="true"><i></i><i></i></span>';
function render(focus) {
  if (focus) document.querySelector("#announcer").textContent = notify;
  const floor = floors[state.floor];
  if (!floor) {
    desk.innerHTML =
      floorsBar() +
      '<section class="prize">' +
      fox +
      '<p class="eyeline">Three signed cases</p><h2 tabindex="-1">Shiori wakes up!</h2><p>The paper fox leaves you a gold bookmark. You cited a sealed row, followed a moving ticket and proved an absence in a single edition.</p><p><b>Try this at work</b> A support agent reads the first page of a parcel history. Before it promises a pickup desk, check whether its receipt is final, whether later updates exist, and which edition it searched.</p><a class="enter" href="' +
      back.getAttribute("href") +
      '">Return to ' +
      back.textContent +
      " →</a> <button data-replay>Play again</button></section>";
    if (focus) desk.querySelector("h2").focus();
    return;
  }
  const seen = coverage(state);
  const controls = state.cleared ? " disabled" : "";
  const windows = [0, 1, 2]
    .map(
      (i) =>
        '<button data-read="' +
        i +
        '"' +
        controls +
        ">" +
        ([0, 1, 2].every((j) => seen.has(i * 3 + j + 1)) ? "✓ " : "") +
        "Lines " +
        (i * 3 + 1) +
        "–" +
        (i * 3 + 3) +
        "</button>",
    )
    .join("");
  const lenses = Object.entries(readers)
    .map(
      ([id, v]) =>
        '<option value="' +
        id +
        '"' +
        (reader === id ? " selected" : "") +
        ">" +
        v.name +
        "</option>",
    )
    .join("");
  const answers = ["Pier", "Bakery", "Loft", "Missing"]
    .map(
      (a) =>
        '<button data-answer="' +
        a +
        '"' +
        controls +
        ">" +
        (a === "Missing" ? "No entry in this edition" : a) +
        "</button>",
    )
    .join("");
  desk.innerHTML =
    floorsBar() +
    '<div class="mission"><div><p class="eyeline">Floor ' +
    (state.floor + 1) +
    " of 3 · " +
    floor.reward +
    '</p><h2 tabindex="-1">' +
    floor.ask +
    "</h2><p><b>Learn</b> " +
    floor.goal +
    "</p><p>" +
    floor.rule +
    '</p></div><div class="ticket"><small>Guest ticket</small><strong>' +
    floor.ticket +
    "</strong><span>Edition " +
    state.edition +
    "</span></div></div>" +
    '<div class="flow" aria-label="Agent loop"><span>Model picks a read</span><i>→</i><span>Harness calls tool</span><i>→</i><span>Runtime files rows</span><i>→</i><span>Model reads or answers</span></div>' +
    '<div class="work"><section><h3>1 · Read a window</h3><label>Tool interface <select id="reader">' +
    lenses +
    '</select></label><p class="lens">' +
    readers[reader].note +
    ' <a href="' +
    readers[reader].link +
    '">Source ↗</a></p><div class="controls">' +
    windows +
    "</div></section>" +
    "<section><h3>2 · Pin your evidence</h3><p>Current edition · " +
    seen.size +
    " of 9 lines checked. " +
    (state.pinned
      ? "Pinned line " + state.pinned + "."
      : "Tap a returned row to keep it.") +
    '</p><div class="slips">' +
    slips() +
    "</div></section>" +
    '<section><h3>3 · Answer Koko</h3><div class="controls">' +
    answers +
    "</div></section></div>" +
    '<div id="report" tabindex="-1">' +
    fox +
    (notify ||
      (state.cleared
        ? "Signed receipt. " + floor.reward + " earned."
        : "Koko is waiting by the desk.")) +
    "</div>" +
    (state.cleared
      ? '<button class="enter" data-next>' +
        (state.floor === 2 ? "Wake Shiori" : "Collect ribbon and descend") +
        " →</button>"
      : "") +
    (storageWarning ? "<p>" + storageWarning + "</p>" : "");
  if (focus)
    desk
      .querySelector(focus)
      ?.focus({ preventScroll: focus !== "h2" && focus !== "[data-next]" });
}
desk.addEventListener("change", (e) => {
  if (e.target.id !== "reader" || !Object.hasOwn(readers, e.target.value))
    return;
  reader = e.target.value;
  save();
  render("#reader");
});
desk.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.hasAttribute("data-replay")) {
    log = [];
    state = restore(log);
    notify = "";
    save();
    render("h2");
    return;
  }
  let step, focus;
  if (b.dataset.read !== undefined) {
    step = ["read", Number(b.dataset.read), reader];
    focus = '[data-read="' + b.dataset.read + '"]';
  } else if (b.dataset.pin !== undefined) {
    step = ["pin", Number(b.dataset.pin)];
    focus = '[data-pin="' + b.dataset.pin + '"]:enabled';
  } else if (b.dataset.answer) {
    step = ["answer", b.dataset.answer];
    focus = '[data-answer="' + b.dataset.answer + '"]';
  } else if (b.hasAttribute("data-next")) {
    step = ["next"];
    focus = "h2";
  } else return;
  const result = act(state, ...step);
  if (result.state !== state) {
    log.push(step);
    state = result.state;
    save();
  }
  notify = result.message;
  render(state.cleared ? "[data-next]" : focus);
});
render();
