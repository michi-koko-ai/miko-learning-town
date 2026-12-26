import {
  actions,
  advance,
  cases,
  checkSign,
  draftFacts,
  executeWire,
  labels,
  locations,
  sameReceipts,
  start,
} from "./examples/ramune-switchboard.mjs";

const $ = (id) => document.getElementById(id),
  storage = "miko-ramune-school-v1";
const names = ["Sign", "Wire", "Scout", "Teach"];
const titles = [
  "Write the soda sign",
  "Wire the crate sorter",
  "Follow the missing crate",
  "Teach Koko’s next apprentice",
];
const designs = ["One model reply", "Wired workflow", "Scout agent"];
const challenges = [
  [
    "Mend a costume label",
    "The tailor gives you the exact fabric and washing temperature. Make the label friendly and short.",
    0,
    "Both facts are supplied. Check the wording against them.",
  ],
  [
    "Sort the wardrobe",
    "An approved table maps every fabric code to a wash cycle and sends unknown codes to a tailor.",
    1,
    "A new tag changes the cycle, but the approved table already specifies every branch.",
  ],
  [
    "Find a missing festival mask",
    "The first witness may point to a tailor, courier or stagehand. The helper must choose which permitted source to consult after each clue.",
    2,
    "The model can select a read on each turn. Keep a source receipt and stop at the search limit.",
  ],
];
const fresh = () => ({
  stage: 0,
  sign: false,
  wire: { blue: "pantry", red: "pantry" },
  wired: null,
  wireProof: null,
  scouts: {},
  caseId: "blue",
  runs: {},
  paired: false,
  transfer: [],
  note: "",
  fold: false,
  stamp: false,
});
function load() {
  try {
    const a = JSON.parse(localStorage.getItem(storage));
    if (
      a &&
      Number.isInteger(a.stage) &&
      a.stage >= 0 &&
      a.stage <= 3 &&
      ["blue", "moved", "missing"].includes(a.caseId) &&
      Array.isArray(a.transfer) &&
      a.wire &&
      a.runs &&
      a.scouts &&
      typeof a.note === "string"
    )
      return { ...fresh(), ...a };
  } catch {}
  return fresh();
}
let state = load(),
  msg = "";
const hashes = ["#sign", "#wire", "#scout", "#teach"];
const browse = hashes.indexOf(location.hash);
if (browse >= 0) state.stage = browse;
const save = () => {
  try {
    localStorage.setItem(storage, JSON.stringify(state));
  } catch {}
};
const btn = (key, title, attrs = "") =>
  '<button type="button" data-act="' +
  key +
  '" ' +
  attrs +
  ">" +
  title +
  "</button>";
const prim = (key, title) => btn(key, title, 'class="lever"');
const line = (items) =>
  '<div class="route" aria-label="Decision flow">' +
  items
    .map((x) => "<span>" + x + "</span>")
    .join('<i aria-hidden="true">→</i>') +
  "</div>";
const own = (i) =>
  [
    state.sign,
    !!state.wireProof,
    !!(state.scouts.blue && state.scouts.moved && state.scouts.missing),
    state.stamp,
  ][i];
function wirePass() {
  return (
    !!state.wired &&
    state.wired[0].status === "found" &&
    state.wired[1].status === "found" &&
    state.wired[2].status === "handoff"
  );
}
const orderName = (k) => cases[k].label + " · " + cases[k].id;
const stop = (s) =>
  ({
    found: "Matched crate tag",
    budget: "Budget reached · hand off",
    handoff: "Handed to innkeeper",
    open: "Next turn",
  })[s];
function escapeText(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
function receipt(r) {
  const rows = r.trace
    .map(
      (x) =>
        "<li>" +
        "<b>" +
        escapeText(x.owner) +
        "</b> · " +
        labels[x.action] +
        " → " +
        escapeText(x.observation.text) +
        "</li>",
    )
    .join("");
  return (
    '<div class="receipt"><b>' +
    orderName(r.key) +
    "</b><ol>" +
    rows +
    "</ol><p>" +
    stop(r.status) +
    " · " +
    r.trace.length +
    " tool read" +
    (r.trace.length === 1 ? "" : "s") +
    "</p></div>"
  );
}
function sign() {
  return (
    '<p>Michi hands you the two facts for a chalkboard sign. Pick a draft that keeps them both. The job ends when the wording is ready.</p><div class="board">' +
    line(["Given facts", "Model drafts", "Check the wording"]) +
    '<p class="ticket"><b>Menu ticket</b> · Cold ' +
    draftFacts.fruit +
    " ramune · " +
    draftFacts.price +
    ' bells</p><div class="actions">' +
    btn("draft-yuzu-3", "Cold yuzu fizz · 3 bells") +
    btn("draft-melon-3", "Melon fizz · 3 bells") +
    btn("draft-yuzu-4", "Cold yuzu fizz · 4 bells") +
    "</div></div>" +
    (state.sign
      ? '<p class="award"><i class="bottle"></i>Sign hung. One reply and a fact check completed the job with zero tool reads.</p>' +
        prim("stage-1", "Open the wire counter →")
      : "")
  );
}
function wire() {
  let s =
    "<p>The tag reader can return blue, red or a forwarding notice. The shop manual sends blue crates to the icebox and red crates to the pantry. A forwarding notice goes to the innkeeper. Plug the two colored cords into their shelves.</p>" +
    line(["Read ticket", "Look up branch", "Read shelf or hand off"]) +
    '<div class="board" aria-label="Two-cord routing board">' +
    ["blue", "red"]
      .map(
        (t) =>
          '<div class="port"><span class="tag ' +
          t +
          '">' +
          (t === "blue" ? "◆ Blue" : "● Red") +
          " cord</span>" +
          ["icebox", "pantry"]
            .map((p) =>
              btn(
                "plug-" + t + "-" + p,
                p === "icebox" ? "Icebox" : "Pantry",
                'aria-pressed="' + (state.wire[t] === p) + '"',
              ),
            )
            .join("") +
          "</div>",
      )
      .join("") +
    '<div class="vending"><i class="bottle"></i>' +
    prim("crank", "Pull lever · test three tickets") +
    "</div></div>";
  if (state.wired) {
    s +=
      '<div class="belt" aria-label="Three test crate outcomes">' +
      state.wired
        .map(
          (r) =>
            '<div class="crate ' +
            r.status +
            '"><i class="bottle" aria-hidden="true"></i><b>' +
            cases[r.key].id +
            "</b><small>" +
            (r.status === "found" ? "Tag matched" : "Handed off") +
            "</small></div>",
        )
        .join("") +
      '</div><div class="receipt"><b>Crates on the belt</b><ol>' +
      state.wired
        .map(
          (r) =>
            "<li>" +
            orderName(r.key) +
            " · " +
            actions(r)
              .map((x) => labels[x])
              .join(" → ") +
            " · <b>" +
            stop(r.status) +
            "</b></li>",
        )
        .join("") +
      "</ol></div>";
    s += wirePass()
      ? '<p class="award">Both shelves matched. The unexpected notice reached the innkeeper. This workflow changed its move using rules you set before the run.</p>' +
        prim("stage-2", "Put on Koko’s scout apron →")
      : '<p class="notice">A known ticket missed its crate. Check its cord and pull the lever again.</p>';
  }
  return s;
}
function scout() {
  const k = state.caseId,
    r = state.runs[k] || start(k, "scout");
  let s =
    '<p>You play the model. Read a clue, propose a tool, then inspect its result. The harness allows three shop reads. The runtime saves each receipt. Stop on a matching tag or hand the unresolved case to the innkeeper.</p><div class="cases">' +
    ["blue", "moved", "missing"]
      .map((v) =>
        btn(
          "case-" + v,
          (state.scouts[v] ? "✓ " : "") + cases[v].label,
          'aria-pressed="' + (v === k) + '"',
        ),
      )
      .join("") +
    "</div>";
  s +=
    '<div class="board"><p class="ticket"><b>' +
    orderName(k) +
    "</b> · Find this exact crate. " +
    r.left +
    (r.left === 1 ? " read remains.</p>" : " reads remain.</p>");
  if (r.status === "open") {
    const latest = r.trace.at(-1);
    if (latest)
      s +=
        '<p class="current-clue"><b>Clue for this turn</b> ' +
        escapeText(latest.observation.text) +
        "</p>";
    s +=
      '<p><span class="cat-label" aria-hidden="true"></span> Koko’s turn · What should the model propose?</p><div class="stops">' +
      locations
        .map((x) =>
          btn(
            "read-" + x,
            '<span class="shop-pin" aria-hidden="true"></span>' + labels[x],
            'class="shop-stop"',
          ),
        )
        .join("") +
      btn("read-handoff", "Hand off now") +
      "</div>";
  } else {
    s +=
      "<p><b>" +
      (r.status === "found"
        ? "Koko has a matching receipt."
        : r.status === "budget"
          ? "The harness stopped after three reads."
          : "Koko asked the innkeeper for help.") +
      "</b></p>" +
      btn("retry", "Run this crate again");
  }
  s += "</div>";
  if (r.trace.length || r.status !== "open") s += receipt(r);
  if (r.status !== "open" && !state.scouts[k])
    s +=
      '<p class="notice">To teach this route, start with the ticket, follow its clue and check the final tag. A correct guess can find a crate without demonstrating the clue chain.</p>';
  if (own(2))
    s +=
      '<p class="award">You found two tagged crates and brought an unresolved case back with its evidence.</p>' +
      prim("stage-3", "Teach the apprentice →");
  return s;
}
function matched() {
  const wire = state.wireProof,
    scout = state.scouts.blue;
  return !!wire && scout && sameReceipts(wire, scout);
}
function teach() {
  let s =
    "<p>Koko challenges you to identify a controller from its tool receipts. First collect a blue ticket on the wire counter and follow the same blue clue as a scout.</p>";
  if (!matched())
    return (
      s +
      '<div class="actions">' +
      btn("stage-1", "Visit the wires") +
      btn("stage-2", "Visit the scout") +
      "</div>"
    );
  s +=
    '<div class="board"><h3>Two shifts, one blue crate</h3>' +
    line(actions(state.scouts.blue).map((k) => labels[k])) +
    '<p>Both shifts read R12 and returned its matching tag from the icebox. Which controller could have produced these receipts?</p><div class="actions">' +
    btn("guess-wire", "Only the wired table") +
    btn("guess-scout", "Only the scout") +
    btn("guess-either", "Either controller") +
    "</div></div>";
  if (!state.paired) return s;
  s +=
    '<div class="pair">' +
    [
      ["Shift A · Shop wiring", state.wireProof],
      ["Shift B · Scout apron", state.scouts.blue],
    ]
      .map(([n, r]) => "<div><h3>" + n + "</h3>" + receipt(r) + "</div>")
      .join("") +
    "</div><p>The actions matched. The route table picked the wired shelf. On the scout shift you supplied the model’s proposal. The same receipt check stopped both.</p>";
  const i = challenges.findIndex((_, i) => !state.transfer.includes(i));
  if (i >= 0) {
    const [name, task] = challenges[i];
    s +=
      '<div class="board"><p class="tiny">Costume shop · Transfer ' +
      (i + 1) +
      " of 3</p><h3>" +
      name +
      "</h3><p>" +
      task +
      '</p><div class="actions">' +
      designs.map((d, j) => btn("design-" + j, d)).join("") +
      "</div></div>";
  } else
    s +=
      '<p class="award">Three costume jobs matched. ' +
      (state.stamp
        ? "✿ Soda Sensei marble earned."
        : "Finish the sign, the three wired tests and all three scout cases to earn the Soda Sensei marble.") +
      "</p>";
  s +=
    '<section class="receipt"><h3>Write Koko a field card</h3><label for="ramune-note">In your own words, explain who chose the icebox on each shift. What evidence would make you stop a real parcel search?</label><textarea id="ramune-note" maxlength="1800" placeholder="On the wired shift… On the scout shift… I would stop when…"></textarea><p class="tiny">Your draft lasts only for this visit. You can compare them with the example and keep a copy.</p><div class="actions">' +
    btn(
      "fold",
      state.fold ? "Fold the example" : "Compare with Michi’s example",
      'aria-expanded="' + state.fold + '"',
    ) +
    btn("download", "Download my field card") +
    "</div>";
  if (state.fold)
    s +=
      "<p><b>Michi’s example</b> I wired blue to the icebox before the crate arrived. As the scout, I chose the icebox after reading R12. In a parcel search I would stop on a receipt with the requested parcel ID, or hand off when the reads run out.</p>";
  return s + "</section>";
}
function render(focus) {
  const i = state.stage;
  $("tabs").innerHTML = names
    .map((n, j) =>
      btn(
        "stage-" + j,
        (own(j) ? "✓ " : "") + n,
        i === j ? 'aria-current="page"' : "",
      ),
    )
    .join("");
  $("badge").textContent = "Counter " + (i + 1) + " · " + names[i];
  $("progress").textContent =
    names.filter((_, j) => own(j)).length + " / 4 counters";
  $("title").textContent = titles[i];
  $("game").innerHTML = [sign, wire, scout, teach][i]();
  const note = $("ramune-note");
  if (note) note.value = state.note;
  $("feedback").textContent = msg;
  if (focus) {
    const el = document.querySelector('#game [data-act="' + focus + '"]');
    (el || $("counter")).focus({ preventScroll: true });
  }
}
function navigate(i) {
  state.stage = i;
  history.replaceState(
    null,
    "",
    location.pathname + location.search + hashes[i],
  );
  msg = "";
  save();
  render();
  $("counter").scrollIntoView();
  $("counter").focus({ preventScroll: true });
}
$("serve").onclick = (e) => {
  e.preventDefault();
  $("counter").scrollIntoView();
  $("counter").focus({ preventScroll: true });
};
$("counter").addEventListener("input", (e) => {
  if (e.target.id === "ramune-note") {
    state.note = e.target.value;
    save();
  }
});
function exportNote() {
  const rows =
    state.wireProof && state.scouts.blue
      ? [state.wireProof, state.scouts.blue]
          .map(
            (r) =>
              r.mode +
              " · " +
              r.trace
                .map(
                  (s) =>
                    s.owner +
                    " picked " +
                    labels[s.action] +
                    ": " +
                    s.observation.text,
                )
                .join(" → "),
          )
          .join("\n")
      : "";
  const data =
    "Michi & Koko · Ramune field card\n\nMy explanation\n" +
    (state.note || "(No explanation entered)") +
    "\n\nBlue crate receipts\n" +
    rows +
    "\n\nTransfer checks completed: " +
    state.transfer.length +
    "/3\n";
  const url = URL.createObjectURL(
    new Blob([data], { type: "text/plain;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "my-ramune-field-card.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("counter").addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const key = b.dataset.act,
    [verb, v, p] = key.split("-");
  let focus = key;
  msg = "";
  if (verb === "stage") {
    navigate(Number(v));
    return;
  }
  if (verb === "draft") {
    if (checkSign({ fruit: v, price: Number(p) })) {
      state.sign = true;
      msg = "The fruit and price match the menu ticket.";
      focus = "stage-1";
    } else
      msg =
        "Read both facts on the ticket. The sign must preserve the fruit and price.";
  } else if (verb === "plug") {
    if (state.wire[v] !== p) {
      state.wire[v] = p;
      state.wired = null;
      msg = "Cord moved. Pull the lever to test the new wiring.";
    }
  } else if (verb === "crank") {
    state.wired = ["blue", "red", "moved"].map((k) =>
      executeWire(k, state.wire),
    );
    msg = wirePass()
      ? "Three test tickets settled."
      : "One or more known tickets missed.";
    if (wirePass()) {
      state.wireProof = state.wired[0];
      focus = "stage-2";
    }
  } else if (verb === "case") {
    state.caseId = v;
  } else if (verb === "retry") {
    delete state.runs[state.caseId];
    focus = "read-desk";
  } else if (verb === "read") {
    const k = state.caseId,
      r = advance(state.runs[k] || start(k, "scout"), v);
    state.runs[k] = r;
    const expected =
      k === "blue" ? ["desk", "icebox"] : ["desk", "pier", "cart"];
    if (
      r.status === (k === "missing" ? "budget" : "found") &&
      actions(r).join() === expected.join()
    )
      state.scouts[k] = r;
    msg =
      r.status === "open"
        ? "New clue. " + r.trace.at(-1).observation.text
        : "This run has stopped.";
    if (r.status !== "open") focus = "retry";
  } else if (verb === "guess") {
    if (v === "either") {
      state.paired = true;
      msg = "Exactly. Inspect the recorded decision owners below.";
    } else
      msg =
        "Compare both blue runs. Each issued the same two tool calls and received the same tag.";
  } else if (verb === "design") {
    const i = challenges.findIndex((_, j) => !state.transfer.includes(j));
    if (i < 0) return;
    if (Number(v) === challenges[i][2]) {
      state.transfer.push(i);
      msg = challenges[i][3];
      focus = i === 2 ? "fold" : "design-0";
    } else
      msg = [
        "The customer supplied every fact needed to write this label.",
        "The approved table already names a cycle for each code.",
        "The next source must be chosen from the newest clue.",
      ][i];
  } else if (verb === "fold") {
    state.fold = !state.fold;
  } else if (verb === "download") {
    exportNote();
    msg = "Your field card is ready.";
  }
  if (
    state.sign &&
    state.wireProof &&
    own(2) &&
    state.paired &&
    state.transfer.length === 3
  )
    state.stamp = true;
  save();
  render(focus);
});
window.addEventListener("hashchange", () => {
  const i = hashes.indexOf(location.hash);
  if (i >= 0) {
    state.stage = i;
    msg = "";
    render();
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === storage) {
    const i = state.stage;
    state = load();
    state.stage = i;
    render();
  }
});
render();
