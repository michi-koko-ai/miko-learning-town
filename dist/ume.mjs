const slots = {
  storage: {
    title: "1 · Cabinet",
    options: { slate: "Chalk slate · memory", paper: "Paper cabinet · file" },
  },
  visit: {
    title: "2 · Visit key",
    options: { winter: "Winter visit", spring: "Spring visit" },
  },
  frame: {
    title: "3 · Reading frame",
    options: {
      all: "Whole drawer",
      tail: "Latest two messages",
      first: "First desk ticket",
      latest: "Newest desk ticket",
    },
  },
};
const missing = "Please show me your ticket.";
const predictions = [missing, "Cedar 2", "Plum 7", "Iris 4", "Reed 9"];
const shifts = [
  {
    title: "The dawn restart",
    story:
      "“I left my coat here last night,” says Koko. The slate clerk found Plum 7 before closing. The morning clerk is a fresh process.",
    goal: "Try the slate after closing. Then recover the same winter ticket with a cabinet that survives the restart.",
    config: ["slate", "winter", "all"],
    knobs: ["storage"],
    marks: [
      ["slate", "Test the closed slate"],
      ["paper", "Recover the winter hook"],
    ],
    key: "storage",
  },
  {
    title: "Two plum keys",
    story:
      "The cabinet kept both of Koko’s visits. She wore her winter coat yesterday. The spring drawer belongs to her too, and contains a different ticket.",
    goal: "Predict what each key opens. Find which visit gives the winter coat’s current hook.",
    config: ["paper", "spring", "all"],
    knobs: ["visit"],
    marks: [
      ["spring", "Read the spring drawer"],
      ["winter", "Find the winter coat"],
    ],
    key: "visit",
  },
  {
    title: "The missing line",
    story:
      "Six messages survived. Koko also chatted about the pastries. A sleepy clerk put just the latest two messages in Michi’s reading frame.",
    goal: "Find out what the short frame leaves out. Open the whole drawer and compare both inputs.",
    config: ["paper", "winter", "tail"],
    knobs: ["frame"],
    frames: ["tail", "all"],
    marks: [
      ["tail", "Read the short frame"],
      ["all", "Recover the missing line"],
    ],
    key: "frame",
  },
  {
    title: "The slip moth",
    story:
      "A moth has pinned the first ticket to the frame. Meanwhile the clerk moved the winter coat. Only one earlier message will fit beside the question.",
    goal: "Try the first ticket, then the newest ticket. Find the current hook within that one-slip allowance.",
    config: ["paper", "winter", "first"],
    knobs: ["frame"],
    frames: ["first", "latest"],
    marks: [
      ["first", "Spot the stale hook"],
      ["latest", "Pin the updated slip"],
    ],
    key: "frame",
  },
  {
    title: "The spring festival claim",
    story:
      "Koko comes back for her spring coat this time. The bell starts a fresh worker. She needs her final spring hook and asks you to pass exactly one earlier message.",
    goal: "Set all three controls and predict the reply. Use both the correct answer and the frame count to earn the Plum Key.",
    config: ["slate", "winter", "all"],
    knobs: ["storage", "visit", "frame"],
    marks: [["festival", "Return the spring coat"]],
  },
  {
    title: "Free counter",
    story:
      "Both visits are open for rehearsal. Try changing a single control and watch the two trays.",
    goal: "All sixteen mornings use the same evening ledger. Inspect the saved messages, the actual model input, and the reply for each one.",
    config: ["paper", "winter", "all"],
    knobs: ["storage", "visit", "frame"],
    marks: [],
  },
];
const $ = (id) => document.getElementById(id);
const storageKey = "miko-ume-cloakroom-v1";
const free = shifts.length - 1;
let book, state;
function node(tag, value, className) {
  const el = document.createElement(tag);
  el.textContent = value;
  if (className) el.className = className;
  return el;
}
function defaults(index) {
  return Object.fromEntries(
    Object.keys(slots).map((key, i) => [key, shifts[index].config[i]]),
  );
}
function choices(key) {
  return key === "frame" && shifts[state.shift].frames
    ? shifts[state.shift].frames
    : Object.keys(slots[key].options);
}
function marked(i) {
  return state.marks[i].length === shifts[i].marks.length;
}
function recover() {
  let previous;
  try {
    previous = JSON.parse(localStorage.getItem(storageKey));
  } catch {}
  const marks = shifts.map((s, i) =>
    s.marks
      .map(([k]) => k)
      .filter(
        (k) =>
          Array.isArray(previous?.marks?.[i]) && previous.marks[i].includes(k),
      ),
  );
  // Later shifts unlock in order, including when reading an older or damaged save.
  let limit = shifts.findIndex(
    (s, i) => i < free && marks[i].length < s.marks.length,
  );
  if (limit < 0) limit = free;
  for (let i = limit + 1; i < marks.length; i++) marks[i] = [];
  const shift =
    Number.isInteger(previous?.shift) && previous.shift >= 0
      ? Math.min(previous.shift, limit)
      : 0;
  state = {
    marks,
    shift,
    windows: book.windows
      .map((r) => r.limit)
      .filter(
        (n) => Array.isArray(previous?.windows) && previous.windows.includes(n),
      ),
    width: book.windows.some((r) => r.limit === previous?.width)
      ? previous.width
      : 1,
    ribbon: previous?.ribbon === true && limit === free,
    config: defaults(shift),
    prediction: "",
    receipt: false,
  };
  for (const key of shifts[shift].knobs) {
    if (choices(key).includes(previous?.config?.[key]))
      state.config[key] = previous.config[key];
  }
  if (predictions.includes(previous?.prediction)) {
    state.prediction = previous.prediction;
    state.receipt = previous.receipt === true;
  }
}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {}
}
function radio(name, value, label, checked) {
  const wrap = document.createElement("label");
  const input = document.createElement("input");
  input.type = "radio";
  input.name = name;
  input.value = value;
  input.checked = checked;
  input.required = true;
  wrap.append(input, document.createTextNode(label));
  return wrap;
}
function pick(index) {
  state.shift = index;
  state.config = defaults(index);
  state.prediction = "";
  state.receipt = false;
  save();
  render();
  $("shift-title").focus();
}
function progress() {
  const s = shifts[state.shift];
  $("passport").textContent =
    state.marks.filter((_, i) => i < free && marked(i)).length +
    " / 5 plum stamps";
  $("tasks").replaceChildren(
    ...s.marks.map(([key, title]) => {
      const has = state.marks[state.shift].includes(key);
      return node("span", (has ? "✓ " : "○ ") + title, has ? "done" : "");
    }),
  );
  $("next").hidden = state.shift === free || !marked(state.shift);
  $("next").textContent =
    state.shift === free - 1 ? "Open the free counter" : "Open the next shift";
  $("prize").hidden = !marked(free - 1);
  if (marked(free - 1)) renderWindow();
}
function render() {
  const s = shifts[state.shift];
  $("shift-number").textContent =
    state.shift === free
      ? "Cloakroom open"
      : "Shift " + (state.shift + 1) + " of 5";
  $("bench-anchor").dataset.shift = String(state.shift);
  $("shift-title").textContent = s.title;
  $("story").textContent = s.story;
  $("goal").textContent = s.goal;
  $("stations").replaceChildren(
    ...Object.entries(slots).map(([key, slot]) => {
      const field = document.createElement("fieldset");
      field.append(node("legend", slot.title));
      if (!s.knobs.includes(key))
        field.append(
          node("p", slot.options[state.config[key]], "station-fixed"),
        );
      else
        for (const val of choices(key))
          field.append(
            radio(key, val, slot.options[val], state.config[key] === val),
          );
      return field;
    }),
  );
  $("predictions").replaceChildren(
    ...predictions.map((p) =>
      radio("prediction", p, p, state.prediction === p),
    ),
  );
  progress();
  $("report").hidden = !state.receipt;
  if (state.receipt) reveal(false);
}
function tray(id, rows) {
  const list = $(id);
  list.replaceChildren(
    ...rows.map((r) =>
      node(
        "li",
        (r.role === "user" ? "Guest" : "Michi") + " · " + r.text,
        r.text.startsWith("Desk ticket") ? "slip" : "",
      ),
    ),
  );
  if (!rows.length) list.append(node("li", "The reopened drawer is empty."));
}
function explain(r) {
  if (!r.stored.length)
    return "The slate worked on the evening connection. Closing it erased its private in-memory database. Opening the same visit name in the morning starts an empty drawer.";
  if (r.frame === "tail")
    return "The ticket is still in the saved drawer. The two newest saved items are a pastry greeting and its acknowledgment. The new question reached the model alongside those two.";
  if (r.frame === "first")
    return "The file and key both worked. The oldest desk ticket still names the original hook. The later move stayed outside the frame.";
  if (r.frame === "latest")
    return "The runner selected the most recent desk ticket from this visit and added the guest’s new question. The greeting stayed in storage.";
  return (
    "The runner passed all six saved items from the " +
    r.visit +
    " visit and the new question. The scripted clerk used the last desk ticket in that input."
  );
}
function reveal(award) {
  const s = shifts[state.shift],
    c = state.config;
  const r = book.runs.find(
    (x) =>
      x.storage === c.storage && x.visit === c.visit && x.frame === c.frame,
  );
  const predicted = state.prediction === r.answer;
  const festival = state.shift === free - 1;
  const contract =
    r.answer === "Reed 9" && r.input.length === 2 && r.visit === "spring";
  const mark = s.key ? c[s.key] : festival && contract ? "festival" : null;
  if (award && predicted && mark && !state.marks[state.shift].includes(mark))
    state.marks[state.shift].push(mark);
  $("report-title").textContent = "Michi replies, “" + r.answer + "”";
  let feedback = predicted
    ? "You called it."
    : "You predicted “" +
      state.prediction +
      "”. Compare the two trays and try the bell again.";
  if (festival && !contract)
    feedback +=
      " The spring claim needs the final spring hook and exactly one earlier item.";
  if (award && predicted && mark && marked(state.shift))
    feedback += " Shift complete.";
  $("feedback").textContent = feedback;
  $("reason").textContent = explain(r);
  $("stored-title").textContent =
    "Saved before the question · " + r.stored.length + " items";
  $("input-title").textContent =
    "Sent to the model · " + r.input.length + " items";
  tray("stored", r.stored);
  tray("input", r.input);
  $("report").hidden = false;
  progress();
  if (award) {
    save();
    $("report-title").focus();
  }
}
$("bench").addEventListener("change", (e) => {
  const { name, value } = e.target;
  if (name === "prediction") state.prediction = value;
  else if (Object.hasOwn(slots, name)) {
    state.config[name] = value;
    state.prediction = "";
    for (const p of document.querySelectorAll('[name="prediction"]'))
      p.checked = false;
  }
  state.receipt = false;
  $("report").hidden = true;
  save();
});
$("bench").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!state.prediction) return;
  state.receipt = true;
  reveal(true);
});
$("adjust").addEventListener("click", () =>
  document.querySelector("#stations input:checked")?.focus(),
);
$("next").addEventListener("click", () =>
  pick(Math.min(free, state.shift + 1)),
);
function renderWindow() {
  const r = book.windows.find((row) => row.limit === state.width);
  $("width").value = r.limit;
  $("width-count").textContent = r.limit + " of " + r.stored.length;
  $("ribbon-slips").replaceChildren(
    ...r.stored.map((row, i) => {
      const inside = i >= r.stored.length - r.limit;
      const slip = node("li", "", "ribbon-slip" + (inside ? " inside" : ""));
      slip.append(
        node("b", inside ? "In frame" : "Outside"),
        node("span", row.text),
      );
      return slip;
    }),
  );
  $("ribbon-earned").textContent = state.ribbon
    ? "✿ Slip Moth Ribbon earned. A four-item recent frame reaches the revision. The newest-ticket rule can find the same revision with one selected item."
    : "";
}
$("width").addEventListener("input", (e) => {
  state.width = Number(e.target.value);
  renderWindow();
  save();
  $("window-result").textContent = "";
});
$("inspect-window").addEventListener("click", () => {
  const r = book.windows.find((row) => row.limit === state.width);
  if (!state.windows.includes(r.limit)) state.windows.push(r.limit);
  $("window-result").textContent =
    "Measured at width " +
    r.limit +
    " · Michi received " +
    r.input.length +
    " items including the question and replied “" +
    r.answer +
    "”";
  save();
});
$("tie-ribbon").addEventListener("click", () => {
  const boundary = book.windows.find((r) => r.answer === "Plum 7").limit;
  if (!state.windows.includes(state.width)) {
    $("window-result").textContent =
      "Read this window once so you can test your claim.";
  } else if (state.width !== boundary) {
    $("window-result").textContent =
      state.width < boundary
        ? "This frame misses the updated ticket. Widen it by one and look again."
        : "This frame reaches the ticket. Try a narrower frame before tying the ribbon.";
  } else if (!state.windows.includes(boundary - 1)) {
    $("window-result").textContent =
      "This width works. Read the window one item smaller to prove it is the first.";
  } else {
    state.ribbon = true;
    save();
    renderWindow();
    $("window-result").textContent =
      "Boundary proved. Three earlier items miss the update and four include it.";
  }
});
async function openDesk() {
  $("load-message").textContent = "Opening the evening ledger…";
  try {
    const res = await fetch("examples/ume-runs.json");
    if (!res.ok) throw Error("Missing ledger");
    book = await res.json();
    if (
      !Array.isArray(book.runs) ||
      book.runs.length !== 16 ||
      book.windows?.length !== 6 ||
      !book.warm
    )
      throw Error("Incomplete ledger");
    recover();
    $("warm").textContent =
      "Before closing, the live slate held " +
      book.warm.stored.length +
      " winter items. Michi read the whole drawer and answered “" +
      book.warm.answer +
      "”. The first shift repeats the question after that process exits.";
    $("stubs").replaceChildren(
      ...["winter", "spring"].map((visit) => {
        const row = book.runs.find(
          (r) =>
            r.storage === "paper" && r.frame === "all" && r.visit === visit,
        );
        const hooks = row.stored
          .filter(
            (r) => r.role === "user" && r.text.startsWith("Desk ticket · "),
          )
          .map((r) => r.text.slice("Desk ticket · ".length));
        return node(
          "p",
          visit[0].toUpperCase() +
            visit.slice(1) +
            " visit · " +
            hooks.join(" → "),
        );
      }),
    );
    $("replay").replaceChildren(
      ...shifts.map((s, i) => {
        const b = node("button", s.title);
        b.type = "button";
        b.addEventListener("click", () => pick(i));
        return b;
      }),
    );
    $("load-message").textContent = "";
    $("bench").hidden = false;
    render();
  } catch {
    const b = node("button", "Reopen the ledger");
    b.type = "button";
    b.id = "retry";
    b.addEventListener("click", openDesk, { once: true });
    $("load-message").replaceChildren("The ledger could not be opened. ", b);
  }
}
openDesk();
