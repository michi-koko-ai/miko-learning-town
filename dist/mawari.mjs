import { paradeOrders, pairScore } from "./examples/mawari/turntable.mjs";
import { startConductor } from "./mawari-conductor.mjs";
import { openWorkshop } from "./mawari-studio.mjs";
const el = (id) => document.getElementById(id);
const names = ["Ticket booth", "Boat seats", "Music organ"];
const seats = [
  [14, 9],
  [31, 32],
  [86, 8],
];
const rewards = new Set();
const keys = [
  "ribbon",
  "feather",
  "bun",
  "blue",
  "ferry",
  "checkpoint",
  "cache-0",
  "cache-1",
  "cache-2",
];
for (const key of keys) {
  try {
    if (localStorage.getItem("miko.mawari." + key) === "true") rewards.add(key);
  } catch {}
}
function passport() {
  const stamps = [
    ["ribbon", "parade ribbon"],
    ["feather", "wren feather"],
  ];
  const collection = stamps
    .filter(([key]) => rewards.has(key))
    .map(([, label]) => label);
  if (rewards.has("bun") && rewards.has("blue"))
    collection.push("conductor’s bell");
  if (
    ["checkpoint", "ferry", "cache-0", "cache-1", "cache-2"].every((key) =>
      rewards.has(key),
    )
  )
    collection.push("keeper’s stamp");
  el("passport").textContent = collection.length
    ? "In your festival pocket · " + collection.join(" · ")
    : "Collect the parade ribbon, conductor’s bell, wren feather and keeper’s stamp.";
}
function award(key) {
  rewards.add(key);
  try {
    localStorage.setItem("miko.mawari." + key, "true");
  } catch {}
  passport();
}
let station = 0,
  ticket = 0,
  solved = false;
function pose(cat, x, y) {
  const sprite = el(cat.toLowerCase());
  sprite.style.left = x + "%";
  sprite.style.bottom = y + "%";
}
function walk(to) {
  station = to;
  const [x, y] = seats[to];
  if (to === 1 && solved) {
    const o = paradeOrders[ticket];
    pose(o.leader, 31, 32);
    pose(o.follower, 69, 32);
  } else {
    pose("Michi", x, y);
    pose("Koko", to === 2 ? 76 : x + 10, to === 1 ? y : y - 1);
  }
  el("place").textContent = names[to];
  document.querySelectorAll("[data-stop]").forEach((b, i) => {
    if (i === to) b.setAttribute("aria-current", "location");
    else b.removeAttribute("aria-current");
  });
}
document
  .querySelectorAll("[data-stop]")
  .forEach((b, i) => (b.onclick = () => walk(i)));
el("square").onkeydown = (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    walk(Math.max(0, Math.min(2, station + (e.key === "ArrowRight" ? 1 : -1))));
  }
  if (e.key === "Enter") {
    e.preventDefault();
    (station === 2
      ? el("turn-q")
      : document.querySelector("[data-cat]")
    ).focus();
  }
};
function printTicket() {
  solved = false;
  el("ticket-count").textContent =
    "Boarding · Ticket " + (ticket + 1) + " of 3";
  el("order").textContent = paradeOrders[ticket].words.join(" ") + ".";
  el("next").hidden = true;
  el("seat-result").textContent = "";
  document.querySelectorAll("[data-cat]").forEach((b) => (b.disabled = false));
  walk(0);
}
for (const b of document.querySelectorAll("[data-cat]")) {
  b.onclick = () => {
    const o = paradeOrders[ticket],
      guess = b.dataset.cat;
    if (guess !== o.leader) {
      el("seat-result").textContent =
        o.words[1] === "follows"
          ? o.words[0] + " follows. Put the other cat in front."
          : o.words[0] + " leads. Give that cat the front seat.";
      return;
    }
    solved = true;
    walk(1);
    document
      .querySelectorAll("[data-cat]")
      .forEach((button) => (button.disabled = true));
    el("seat-result").textContent =
      o.leader +
      " rides in the front seat. " +
      o.follower +
      " follows in the second." +
      (ticket === 2 ? " Parade ribbon earned." : "");
    if (ticket === 2) award("ribbon");
    el("next").textContent =
      ticket === 2 ? "Replay boarding" : "Take the next ticket →";
    el("next").hidden = false;
  };
}
el("next").onclick = () => {
  ticket = (ticket + 1) % paradeOrders.length;
  printTicket();
  document.querySelector("[data-cat]").focus();
};

const chords = [
  {
    q: 2,
    k: 2,
    instruction:
      "First chord · Turn both arrows to face west. Keep their alignment at +1.",
    clue: "The two arrows must both point west. Turning them together preserves the score.",
  },
  {
    q: 2,
    k: 3,
    instruction:
      "Second chord · Keep the query west and turn the key north. Listen for a right angle.",
    clue: "Leave the query pointing west. Turn the key clockwise until it points north.",
  },
  {
    q: 0,
    k: 2,
    instruction:
      "Last chord · Send the query east and the key west. The wren wants opposite arrows.",
    clue: "The query must point east and the key west. Opposite unit arrows have dot product −1.",
  },
];
let q = 0,
  k = 0,
  chord = 0;
const directions = ["East", "South", "West", "North"];
function dials() {
  for (const [id, turns] of [
    ["q", q],
    ["k", k],
  ]) {
    el(id + "-arrow").style.setProperty("--angle", 90 * turns + "deg");
    el(id + "-label").textContent = directions[turns % 4];
  }
  const score = pairScore([1, 0], [1, 0], q, k);
  el("score").textContent = "Alignment " + (score === 1 ? "+1" : score);
  el("chord").textContent = chords[chord].instruction;
}
for (const [id, dq, dk] of [
  ["turn-q", 1, 0],
  ["turn-k", 0, 1],
  ["both", 1, 1],
]) {
  el(id).onclick = () => {
    walk(2);
    q += dq;
    k += dk;
    el("chord-result").textContent = "";
    dials();
  };
}
el("ring").onclick = () => {
  if (el("ring").dataset.finished) {
    delete el("ring").dataset.finished;
    el("ring").textContent = "Play this chord ♪";
    el("studio-pass").hidden = true;
    chord = q = k = 0;
    el("chord-result").textContent = "Three fresh chords for the wren.";
    dials();
    return;
  }
  walk(2);
  const target = chords[chord];
  if (q % 4 !== target.q || k % 4 !== target.k) {
    el("chord-result").textContent = target.clue;
    return;
  }
  if (chord === 2) {
    award("feather");
    el("square").classList.add("singing");
    el("chord-result").textContent =
      "Three notes! The clockwork wren sings and gives you a brass feather.";
    el("studio-pass").hidden = false;
    el("ring").textContent = "Play the song again";
    el("ring").dataset.finished = "yes";
    return;
  }
  chord++;
  el("chord-result").textContent = "A feather lights up. Try the next chord.";
  dials();
};
printTicket();
passport();
dials();
startConductor(award, rewards);
openWorkshop(award, rewards);

// Offer the street controls together after all game handlers are installed.
for (const control of document.querySelectorAll("[data-startup]"))
  control.disabled = false;
el("square").tabIndex = 0;
el("square").setAttribute("aria-busy", "false");
const boardingStatus = el("boarding-status");
if (boardingStatus) boardingStatus.hidden = true;
