const byId = (id) => document.getElementById(id);
const { rooms, prompts, search, graph } = JSON.parse(
  byId("exhibits").textContent,
);
const colors = [
  {
    key: "user:flavor",
    title: "Guest’s ribbon",
    scope: "this guest in this shop",
    guest: "Koko likes plum. Remember her flavor for tomorrow’s fresh order.",
    effect: "Koko can recover plum in a later order at this bakery.",
  },
  {
    key: "parcel",
    title: "Order drawer",
    scope: "this one order",
    guest:
      "Keep a ribbon box for this order. Koko will collect it before she goes home.",
    effect:
      "The ribbon box stays with this order. Tomorrow’s fresh order starts empty.",
  },
  {
    key: "app:closing_bell",
    title: "House board",
    scope: "all guests in this shop",
    guest:
      "This shop closes at six bells. Give both Koko and Michi the same closing hour.",
    effect: "Michi sees six bells too. The ferry shop has its own board.",
  },
  {
    key: "temp:chalk",
    title: "Chalk tag",
    scope: "this active invocation",
    guest:
      "Michi marks peg seven while counting ribbons. Clear her scratch mark before the next turn.",
    effect:
      "The working session sees peg seven. A fresh read of the saved session has no chalk mark.",
  },
];
const prizes = [
  ["guest-rosette", "Guest rosette"],
  ["bell-charm", "Bell charm"],
  ["moon-ribbon", "Moon ribbon"],
  ["plum-seal", "Plum seal"],
];
const prefix = "miko.azukari.";
const earned = new Set();
try {
  for (const [key] of prizes)
    if (localStorage.getItem(prefix + key) === "true") earned.add(key);
} catch {
  /* This visit can still earn prizes. */
}
function showPrizes() {
  const names = prizes
    .filter(([key]) => earned.has(key))
    .map(([, name]) => name);
  byId("prizes").textContent = names.length
    ? names.length + " of 4 collected · " + names.join(" · ")
    : "Four empty spaces. Sort the ribbons to earn your first rosette.";
}
function award(key) {
  if (earned.has(key)) return;
  earned.add(key);
  try {
    localStorage.setItem(prefix + key, "true");
  } catch {
    /* Keep the in-page prize. */
  }
  showPrizes();
}
showPrizes();

const stations = [
  { name: "Ribbon pegs", target: "peg-title", x: 24 },
  { name: "Shift bell", target: "bell-title", x: 50 },
  { name: "Night ledger", target: "night-title", x: 74 },
];
let station = 0;
function walk(n) {
  station = n;
  const place = stations[n];
  byId("michi-sprite").style.left = place.x + "%";
  byId("koko-sprite").style.left = place.x + 15 + "%";
  byId("place-sign").textContent = place.name;
  for (const b of document.querySelectorAll("[data-station]"))
    b.setAttribute("aria-pressed", String(Number(b.dataset.station) === n));
  byId("arrival").textContent =
    place.name +
    " · Use ← or → in the shop to walk. Press Enter to work here, or tap a station.";
}
function work(n) {
  walk(n);
  byId(stations[n].target).focus();
}
for (const b of document.querySelectorAll("[data-station]"))
  b.onclick = () => work(Number(b.dataset.station));
byId("room").onkeydown = (e) => {
  if (!["ArrowLeft", "ArrowRight", "Enter", " "].includes(e.key)) return;
  e.preventDefault();
  if (e.key === "ArrowLeft") walk(Math.max(0, station - 1));
  else if (e.key === "ArrowRight")
    walk(Math.min(stations.length - 1, station + 1));
  else work(station);
};

let ticket = 0;
function setChoices(root, options, onPick) {
  root.replaceChildren();
  for (const [i, label] of options.entries()) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.addEventListener("click", () => onPick(i));
    root.append(b);
  }
}
function nextRibbon() {
  const order = colors[ticket];
  byId("guest").textContent = order.guest;
  byId("ticket-number").textContent = "Guest ticket " + (ticket + 1) + " of 4";
  byId("next").hidden = true;
  byId("result").textContent = "";
  byId("room").classList.remove("filed");
  setChoices(
    byId("pegs"),
    colors.map((p) => p.title),
    (i) => {
      if (i !== ticket) {
        byId("result").textContent =
          "That peg applies to " +
          colors[i].scope +
          ". Whose next visit needs this ribbon?";
        return;
      }
      byId("result").textContent = order.key + " · " + order.effect;
      for (const b of byId("pegs").children) b.disabled = true;
      byId("room").classList.add("filed");
      if (ticket === 3) award("guest-rosette");
      byId("next").hidden = false;
      byId("next").textContent =
        ticket === 3 ? "Play another shift" : "Take another ribbon →";
    },
  );
  for (const [i, b] of Array.from(byId("pegs").children).entries()) {
    const description = document.createElement("small");
    description.textContent = colors[i].scope;
    b.append(description);
  }
}
byId("next").onclick = () => {
  ticket = (ticket + 1) % colors.length;
  nextRibbon();
  byId("pegs").firstElementChild.focus();
};
nextRibbon();

function receipt() {
  return rooms[byId("service").value][byId("moment").value][byId("view").value];
}
const lines = (state) =>
  Object.entries(state)
    .map(([k, v]) => k + " → " + v)
    .join(" · ");
function read() {
  const snapshot = receipt();
  byId("read").textContent =
    snapshot === null
      ? "This new service instance has no stored session for the guest."
      : lines(snapshot) ||
        "The session exists. None of the four ribbons is present.";
  byId("active").textContent = lines(rooms[byId("service").value].activeTurn);
  byId("delivery").textContent = "";
}
for (const s of ["service", "moment", "view"]) byId(s).onchange = read;
byId("deliver").onclick = () => {
  const row = receipt();
  if (byId("moment").value !== "afterRestart")
    byId("delivery").textContent =
      "The night clerk needs a receipt from the reopened service.";
  else if (byId("view").value !== "new-order")
    byId("delivery").textContent =
      "Address this receipt to Koko’s different order in the same bakery.";
  else if (!row?.["user:flavor"])
    byId("delivery").textContent =
      "This service lost the session. Try a store that survives reopening.";
  else {
    byId("delivery").textContent =
      "Delivered · Koko gets plum on her new order. The old ribbon box stayed behind. You earned the bell charm.";
    award("bell-charm");
  }
};
read();

function readPrompt() {
  const i = Number(byId("prompt").value),
    p = prompts.records[i];
  byId("request").textContent =
    p.instruction + "\n\nGuest → " + p.messages[0].parts.join(" ");
  byId("why").textContent = [
    "The plain instruction never asked for the stored plum preference.",
    "The runner filled the state placeholders before it called the model.",
    "An optional missing flavor produced an empty slot. The closing hour still appeared.",
  ][i];
}
byId("prompt").onchange = readPrompt;
readPrompt();
byId("query").onchange = () => (byId("found").textContent = "");
for (const b of document.querySelectorAll("[data-predict]"))
  b.onclick = () => {
    const rows = search.queries[byId("query").value];
    const guessed = rows.length > 0 === (b.dataset.predict === "yes");
    byId("found").textContent =
      (guessed ? "Correct. " : "Read the result and try again. ") +
      (rows.length
        ? "The search returned “" + rows[0][0] + "” once."
        : "This guest and query returned zero matching event texts in this local index.");
  };

const cases = [
  {
    question:
      "The shelf holds plum, but the plain clerk’s input says only “Help the guest pack.” Where should the ribbon go next?",
    choices: [
      "File plum again",
      "Put the stored flavor in the instruction",
      "Index the word thimble",
    ],
    answer: 1,
    why: "The stored value was already present. The selected instruction added plum to the model request.",
    hints: [
      "Another write puts plum back on the same shelf.",
      "",
      "The missing destination is this model call. A thimble search reads different evidence.",
    ],
  },
  {
    question:
      "Koko said “Pack the silver thimble.” Searching before indexing returned zero rows. What should the night clerk do?",
    choices: [
      "Publish Koko’s session to the memory index",
      "Move her flavor to the house board",
      "Reopen the same empty search",
    ],
    answer: 0,
    why: "After adding her session to the index, the same query returned Koko’s original words.",
    hints: [
      "",
      "The house board changes who sees a state value. The search needs event text.",
      "An unchanged index gives this same search no words to find.",
    ],
  },
  {
    question:
      "Koko’s other order still sees her plum ribbon. Michi’s lookup returns only six bells. Which fact should the baker trust for Michi?",
    choices: [
      "Michi likes plum",
      "The ribbon box is Michi’s",
      "This bakery closes at six bells",
    ],
    answer: 2,
    why: "The bakery posts its hour in app state. Koko’s user-scoped flavor stays with Koko.",
    hints: [
      "Her receipt contains no flavor. Check which key both guests could read.",
      "A parcel was filed to Koko’s original order. Read Michi’s actual receipt.",
      "",
    ],
  },
];
let step = 0;
function chase() {
  const puzzle = cases[step];
  const moth = byId("moth-friend");
  moth.style.left = [12, 50, 88][step] + "%";
  moth.parentElement.classList.remove("found");
  byId("moth-case").textContent =
    "Ribbon " + (step + 1) + " of 3 · " + puzzle.question;
  byId("moth-next").hidden = true;
  byId("moth-result").textContent = "";
  setChoices(byId("moth-options"), puzzle.choices, (i) => {
    if (i !== puzzle.answer) {
      byId("moth-result").textContent = puzzle.hints[i];
      return;
    }
    byId("moth-result").textContent =
      puzzle.why +
      (step === 2 ? " The moth drops the moon ribbon into your box." : "");
    for (const b of byId("moth-options").children) b.disabled = true;
    moth.parentElement.classList.add("found");
    if (step === 2) award("moon-ribbon");
    byId("moth-next").hidden = false;
    byId("moth-next").textContent =
      step === 2 ? "Visit the moth again" : "Follow its trail →";
  });
}
byId("moth-next").onclick = () => {
  step = (step + 1) % cases.length;
  chase();
  byId("moth-options").firstElementChild.focus();
};
chase();

for (const visit of graph.visits) {
  const li = document.createElement("li");
  li.textContent =
    visit.guest +
    " · " +
    visit.shop +
    " · " +
    visit.thread +
    " → " +
    visit.note_for_clerk;
  byId("visits").append(li);
}
for (const b of byId("graph-tickets").querySelectorAll("button"))
  b.onclick = () => {
    const visit = graph.visits[Number(b.value)];
    let feedback =
      "The new thread cleared the parcel. Check where Koko’s flavor was filed.";
    if (visit.checkpoint_parcel)
      feedback =
        "That thread carried the old parcel forward. Koko asked for a new order.";
    else if (visit.looked_up_profile) {
      feedback =
        "Delivered. A fresh thread leaves the ribbon box behind. Reading the guest shelf supplies plum. You earned the plum seal.";
      award("plum-seal");
    }
    byId("graph-feedback").textContent =
      "Clerk received “" + visit.note_for_clerk + "”. " + feedback;
  };
for (const b of document.querySelectorAll("button:disabled"))
  b.disabled = false;
byId("room").setAttribute("aria-busy", "false");
byId("room").tabIndex = 0;
walk(location.hash === "#memory" ? 2 : 0);
