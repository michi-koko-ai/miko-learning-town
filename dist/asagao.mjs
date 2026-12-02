import {
  act,
  beds,
  frost,
  mothGarden,
  replay,
  strengths,
} from "./asagao-engine.mjs";

const $ = (id) => document.getElementById(id);
const key = "miko-asagao-v1";
const tasks = {
  plant: [
    "Plant Koko’s pickup note",
    "Your agent has one fact to remember across shifts. File Koko’s day-zero message, “I’ll collect order A7 at the west awning.”",
    [["plant", "Plant the west-awning slip"]],
  ],
  day1: [
    "The courier asks on day one",
    "He wants to know which awning Koko named yesterday. Retrieving the note to answer will reset its age and add one unit of strength.",
    [
      ["skip", "Leave the note on the shelf"],
      ["recall", "Recall it for the courier"],
    ],
  ],
  frost: [
    "Ring the dawn bell",
    "Day three brings the first retention check. Compare the weather draw of 0.30 with the keep probability in the pot ledger.",
    [["shake", "Send frost through the bed"]],
  ],
  wilt: [
    "The note faded",
    "You can grow this order again. Try recalling the note on day one, then use the same weather ticket on day three.",
    [["rewind", "Replant on day one"]],
  ],
  order: [
    "A bloom for Koko",
    "The surviving note names the west awning. Before delivering, decide what evidence you need about today.",
    [
      ["west", "Deliver to the west awning"],
      ["open", "Open today’s signed envelope"],
    ],
  ],
  deliver: [
    "Choose the pickup awning",
    "Match the order ID and compare the dates. Which place should Michi visit?",
    [
      ["west", "Take the west path"],
      ["east", "Take the east path"],
    ],
  ],
  trial: [
    "Your Courier Blossom",
    "You grew the old note through the frost and used the amendment for today’s delivery. Try the mirror beds below to earn a second blossom.",
    [["replant", "Replay the delivery"]],
  ],
};
let log = [],
  charm = false,
  courier = false,
  seal = false;
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(saved)) log = saved;
  charm = JSON.parse(localStorage.getItem(key + "/mirror")) === true;
  seal = JSON.parse(localStorage.getItem(key + "/moth")) === true;
  courier = JSON.parse(localStorage.getItem(key + "/courier")) === true;
} catch {}
let state = replay(log);
function record(move, value) {
  const next = act(state, move, value);
  if (next === state) return;
  if (move === "replant") log = [];
  else if (["age", "weather"].includes(move) && log.at(-1)?.[0] === move)
    log[log.length - 1] = [move, value];
  else log.push([move, value]);
  const changed = state.step !== next.step;
  state = next;
  courier ||= state.step === "trial";
  charm ||= state.won;
  seal ||= state.mothPin;
  let failed = false;
  try {
    localStorage.setItem(key, JSON.stringify(log));
    if (courier) localStorage.setItem(key + "/courier", "true");
    if (seal) localStorage.setItem(key + "/moth", "true");
    if (charm) localStorage.setItem(key + "/mirror", "true");
  } catch {
    failed = true;
  }
  render();
  if (failed)
    $("message").textContent += " Progress is available for this visit.";
  if (move === "moth-night")
    $("moth-actions").querySelector("button")?.focus({ preventScroll: true });
  if (move === "moth-judge")
    $("moth-actions")
      .querySelector('[data-value="' + value + '"]')
      ?.focus({ preventScroll: true });
  if (changed) $(state.step === "trial" ? "lab-title" : "task").focus();
  else if (tasks[state.step][2].some(([name]) => name === move))
    $("actions")
      .querySelector('[data-move="' + move + '"]')
      ?.focus({ preventScroll: true });
}
function renderLab() {
  $("age").value = state.age;
  $("weather").value = state.ticket;
  $("age-read").textContent = state.age;
  $("ticket-read").textContent = (state.ticket / 100).toFixed(2);
  const names = ["Paper bed", "Pinned-code bed"],
    rules = ["exp(−age / strength)", "exp((−age / 5) × strength)"];
  $("beds").innerHTML = beds(state.age, state.ticket)
    .map(
      (row, i) =>
        '<section class="bed"><h3>' +
        names[i] +
        '</h3><div class="expr">' +
        rules[i] +
        "</div>" +
        row
          .map((pot, j) => {
            const pct = pot.chance * 100;
            const verdict = !state.report
              ? "Awaiting frost"
              : pot.kept
                ? "✿ Bloom"
                : "◇ Faded";
            return (
              '<div class="plant"><b>Strength ' +
              strengths[j] +
              " · " +
              pct.toFixed(1) +
              "%</b>" +
              '<div class="plot" aria-hidden="true"><div class="fill" style="width:' +
              pct +
              '%"></div><i class="tick" style="left:' +
              state.ticket +
              '%"></i></div><strong>' +
              verdict +
              "</strong></div>"
            );
          })
          .join("") +
        "</section>",
    )
    .join("");
  $("result").textContent =
    state.report?.feedback ||
    "Choose a forecast. Change either control to try a fresh set of pots.";
  $("prizes").textContent =
    "✿ Courier Blossom  ·  " +
    (charm ? "✿" : "◇") +
    " Mirror Blossom" +
    (seal ? "  ·  ☽ Moon Moth Seal" : "");
  $("moth").hidden = !state.won;
  if (state.won) {
    const trip = mothGarden(state.mothDay);
    $("moth-path").style.setProperty("--stop", state.mothDay);
    for (const [i, mark] of [
      ...$("moth-path").querySelectorAll("li"),
    ].entries()) {
      if (i === state.mothDay) mark.setAttribute("aria-current", "step");
      else mark.removeAttribute("aria-current");
    }
    $("flight").innerHTML = trip
      .map(
        (row) =>
          "<li>Night " +
          row.day +
          " · draw " +
          (row.draw / 100).toFixed(2) +
          " · keep chance " +
          (row.chance * 100).toFixed(1) +
          "%<br>Nightly bed · " +
          (row.inspected ? (row.swept ? "bloom" : "faded") : "already empty") +
          "　Market-day bed · " +
          (row.day < 3 ? "waiting" : row.finalOnly ? "bloom" : "faded") +
          "</li>",
      )
      .join("");
    $("moth-actions").innerHTML =
      state.mothDay < 3
        ? '<button data-move="moth-night">Fly to night ' +
          (state.mothDay + 1) +
          "</button>"
        : '<p>Which bed still has a note after the third night?</p><button data-move="moth-judge" data-value="both">Both beds</button> <button data-move="moth-judge" data-value="final-only">Only the market-day bed</button>';
    $("moth-news").textContent = state.mothPin
      ? "Moon Moth Seal earned. Three nightly checks and one market-day check can leave different records."
      : state.message.startsWith("Read the second night")
        ? state.message
        : "";
  }
}
function render() {
  const s = state,
    [name, prompt, choices] = tasks[s.step];
  const age = s.day - s.last;
  $("shift").textContent =
    s.step === "trial"
      ? "Shift 3 · Compare the beds"
      : ["order", "deliver"].includes(s.step)
        ? "Shift 2 · Deliver the flower"
        : "Shift 1 · Grow the note";
  $("day").textContent =
    "Day " +
    s.day +
    " · " +
    (s.step === "trial" ? "Keeper’s bench" : "Pickup order A7");
  $("label").textContent =
    s.step === "trial"
      ? "The paper bed and the pinned-code bed"
      : "Order A7 · Koko’s morning glory";
  $("task").textContent = name;
  $("prompt").textContent = prompt;
  $("actions").innerHTML = choices
    .map(
      ([move, text]) =>
        '<button data-move="' + move + '">' + text + "</button>",
    )
    .join("");
  $("message").textContent = s.step === "trial" ? tasks.trial[1] : s.message;
  $("message").hidden = s.step === "trial";
  const chance = frost("paper", age, s.strength, 30).chance;
  const info =
    s.step === "plant"
      ? "Empty pot. A new note starts with strength 1."
      : "A7 · day " +
        s.day +
        " · last used on day " +
        s.last +
        " · age " +
        age +
        " · strength " +
        s.strength +
        " · keep probability " +
        (chance * 100).toFixed(1) +
        "%";
  $("record").innerHTML =
    "<p><b>Pot ledger</b></p><p>" +
    info +
    "</p>" +
    (s.tested
      ? "<p>Frost ticket 0.30 → " +
        (chance >= 0.3 ? "bloom." : "faded.") +
        "</p>"
      : "");
  if (["order", "deliver", "trial"].includes(s.step))
    $("record").insertAdjacentHTML(
      "beforeend",
      "<p><b>Retrieved pickup slip · A7 · day 0</b> West awning.</p>",
    );
  if (["deliver", "trial"].includes(s.step))
    $("record").insertAdjacentHTML(
      "beforeend",
      "<p><b>Signed amendment · A7 · day 3</b> East awning, behind the tea stall.</p>",
    );
  $("lab").hidden = s.step !== "trial";
  if (!$("lab").hidden) renderLab();
}
$("lab-title").tabIndex = -1;
document.addEventListener("click", (event) => {
  const b = event.target.closest("button[data-move]");
  if (b) record(b.dataset.move, b.dataset.value);
});
for (const id of ["age", "weather"])
  $(id).addEventListener("input", () => record(id, Number($(id).value)));
const study = new URLSearchParams(location.search).get("study");
if (window.SchoolGuides?.routes[study]?.labs.includes("asagao.html#nursery"))
  $("unit").href = "school.html#unit/" + study;
render();
