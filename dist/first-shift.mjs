import { createBench } from "./picnic-bench.mjs?v=102";
const key = "miko-picnic-first-shift-v1";
const dialog = document.querySelector("#first-shift");
const stage = document.querySelector("#shift-stage");
const start = document.querySelector("#first-shift-start");
const days = [
  {
    guests: 3,
    clue: "Aki took the plum box to the bookshop.",
    place: "bookshop",
    owner: "Koko",
    tag: "plum",
  },
  {
    guests: 5,
    clue: "Yui took the moon box to the ferry.",
    place: "ferry",
    owner: "Koko",
    tag: "moon",
  },
];
const scenes = [
  "sign",
  "invite",
  "pack",
  "packed",
  "missing",
  "permit",
  "shelf",
  "handoff",
  "follow",
  "identify",
  "distinct",
  "earned",
];
let day = 0;
let step = 0;
let stamps = [];
let message = "";
let saved = true;
try {
  const data = JSON.parse(localStorage.getItem(key));
  if (data) {
    day = data.day === 1 ? 1 : 0;
    step = Number.isInteger(data.step) && scenes[data.step] ? data.step : 0;
    stamps = [
      ...new Set(
        Array.isArray(data.stamps)
          ? data.stamps.filter((n) => n === 0 || n === 1)
          : [],
      ),
    ];
  }
} catch {}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify({ day, step, stamps }));
    saved = true;
  } catch {
    saved = false;
  }
}
const button = (id, label) =>
  '<button type="button" data-shift="' + id + '">' + label + "</button>";
const flow = (labels, current) =>
  '<ol class="shift-flow" aria-label="How the job works">' +
  labels
    .map(
      (l, i) =>
        "<li" +
        (i === current ? ' aria-current="step"' : "") +
        "><span>" +
        l +
        "</span></li>",
    )
    .join("") +
  "</ol>";
const signFlow = ["Facts in", "Model writes", "Sign out"];
const packFlow = ["Count guests", "Pack one each", "Seal basket"];
const loop = [
  "Goal",
  "Model proposes",
  "Harness checks",
  "Tool reads",
  "Observation returns",
  "Decide or stop",
];

// Let a new player follow the same parcel through each component before the picnic.
const wantsParcelTrace = () => new URLSearchParams(location.search).get("example") === "parcel";
const parcelSteps = [
  ["Goal", "Koko asks where to collect parcel B17. Success means giving her a verified pickup place and time.", "Give the goal to the model"],
  ["Model", "The language model receives the goal and available tools. It proposes read_scan(B17). Someone still needs to run that function.", "Send the proposed call to the harness"],
  ["Harness", "The code around the model checks that B17 belongs to Koko and read_scan is allowed. It dispatches that call.", "Run the carrier tool"],
  ["Tool and observation", "The carrier tool returns a scan: “B17 is at Willow Desk.” The observation gives the next turn a place to look.", "Checkpoint the case"],
  ["Runtime", "The runtime stores the order, goal and scan. Koko can resume this same case after Michi’s shift ends.", "Reopen B17 for the next turn"],
  ["Next decision", "The model can now propose read_hours(Willow Desk). The tool returns “open until 17:00.” Koko has both the place and time, so the run can stop.", "Trace the parcel again"],
];
function parcelTrace(index) {
  const [role, example, next] = parcelSteps[index];
  return '<div class="parcel-parts" aria-label="Agent components">' +
    parcelSteps.map(([name], i) => '<span' + (i === index ? ' aria-current="step"' : '') + '>' + name + '</span>').join('<i aria-hidden="true"> → </i>') +
    '</div><p id="parcel-observation" role="status"><b>' + role + '.</b> ' + example +
    '</p><button type="button" data-parcel="' + ((index + 1) % parcelSteps.length) + '">' + next + '</button>';
}
function draw(focus = false) {
  const s = scenes[step],
    d = days[day];
  const data = {
    sign: [
      "What can a model do?",
      "First write a sign, then pack the picnic, then find the missing box. You’ll learn which job needs one model call, which follows fixed steps, and which needs an agent.",
      "A language model learns patterns during training and generates an answer from its input. Try giving Michi the invitation.",
      "Koko’s note says “Lunch with the cats at Lantern Park at noon.”",
      button("write", "Ask the model to write the sign"),
    ],
    invite: [
      "One model reply finishes this job",
      "The task was to change the wording.",
      "The model’s draft preserves the place and time. Check both before hanging it up.",
      "Michi’s sign reads “Cat picnic · Lantern Park · Noon.”",
      button("counter", "Hang the sign and visit the counter"),
    ],
    pack: [
      "When is a fixed workflow enough?",
      "The baker packs one rice ball per guest. Every order follows the same recipe.",
      "A workflow runs steps chosen in advance. Tell the packing machine how many rice balls this ticket needs.",
      "Today’s ticket lists " + d.guests + " guests.",
      button("two", "Pack two") +
        button("three", "Pack three") +
        button("five", "Pack five"),
    ],
    packed: [
      "The packing line follows a rule",
      "You turned the guest count into an exact quantity.",
      "Read the count, pack that many, seal the basket. A regular program can run this whole job.",
      d.guests + " guests → " + d.guests + " rice balls → basket sealed.",
      button("missing", "Take Koko’s missing-box request"),
    ],
    missing: [
      "When does an agent help?",
      "Koko left her " +
        d.tag +
        " lunchbox somewhere in town. Nobody has given Michi the route.",
      "An agent uses a model to choose its next action toward a goal. Its tool results can change which action it chooses next.",
      "Goal · Bring back Koko’s matching box. Yesterday’s note says “bakery shelf.”",
      button("guess", "Tell Koko it is on the shelf") +
        button("propose", "Propose reading today’s shelf log"),
    ],
    permit: [
      "Who can turn a proposal into a lookup?",
      "The model has proposed a shelf lookup. The bakery keeps a separate ticket for every guest.",
      "The harness is the code around the model. It builds the model’s input, checks the proposed action, calls an allowed tool, and returns its result.",
      "Michi is helping Koko on this ticket. Choose which record the harness may open.",
      button("all", "Open every guest’s ticket") +
        button("allow", "Run the tool for Koko’s ticket"),
    ],
    shelf: [
      "What did the tool actually find?",
      "A tool is a callable function. This one read the shelf log for Koko’s ticket.",
      "The returned observation becomes input for the next model turn. Read it before picking a destination.",
      "Shelf log · Empty shelf. " + d.clue,
      button("checkpoint", "Save the clue for Koko’s shift"),
    ],
    handoff: [
      "Who keeps the search running?",
      "Michi’s shift ends after the lookup. Koko needs the same case, goal and clue when she takes over.",
      "The runtime runs the turns. This town runtime also checkpoints the case in this browser. A runtime needs a persistence mechanism to resume after a restart.",
      "Case PIC-" + (day + 1) + " · Search paused after the shelf lookup.",
      button("forget", "Start with an empty ticket") +
        button("resume", "Reopen the saved case"),
    ],
    follow: [
      "Which tool should the next turn use?",
      "Koko has reopened the case. Use the observation to choose where to search.",
      "The loop returns to a model decision. A different shelf entry can send the search to a different place.",
      "Recovered observation · " + d.clue,
      button("bookshop", "Read the bookshop’s tag") +
        button("ferry", "Read the ferry’s tag"),
    ],
    identify: [
      "When should the agent stop?",
      "The keeper has handed over a box. Check the owner and tag against the goal.",
      "A stopping rule ends the run when the evidence meets the goal. An unsuccessful search also needs a limit or a handoff.",
      "Keeper’s receipt · Owner " +
        d.owner +
        " · " +
        d.tag +
        " tag · returned to Koko.",
      button("again", "Search another shop") +
        button("stop", "Match the receipt and finish"),
    ],
    distinct: [
      "Can you spot the same loop outside town?",
      "A support assistant needs to answer “Where is my order?” The carrier reports that it handed the parcel to a local desk.",
      "Apply what you learned. Which action uses the new observation to move this case forward?",
      "Carrier scan · Handed to a local pickup desk. No delivery confirmation.",
      button("promise", "Tell the customer it was delivered") +
        button("desk", "Look up the desk named in the scan"),
    ],
    earned: [
      "Picnic dispatch badge earned",
      "You used three different ways to help Koko.",
      "The model wrote a sign. A fixed workflow packed the basket. For the missing lunchbox, the next lookup depended on the clue.",
      "Case PIC-" +
        (day + 1) +
        " closed · " +
        d.place +
        " receipt · " +
        d.tag +
        " box returned. Picnic routes solved: " +
        stamps.length +
        " of 2.",
      '<a class="next-shift" href="delivery.html#counter">Build my own delivery agent →</a>' +
        button("replay", "Try the other picnic"),
    ],
  }[s];
  const batch = step < 2 ? 1 : step < 4 ? 2 : 3;
  const diagram =
    batch === 1
      ? flow(signFlow, step === 0 ? 1 : 2)
      : batch === 2
        ? flow(packFlow, step === 2 ? 1 : 2)
        : flow(loop, [0, 2, 3, 4, 1, 5, 1, 5][step - 4]);
  stage.innerHTML =
    '<div class="shift-cover"><img src="assets/lantern-picnic.webp" alt="Michi and Koko share a picnic invitation under the lanterns."><div><span class="shift-case">' +
    (s === "earned"
      ? "All three jobs complete"
      : "Picnic job " +
        batch +
        " of 3 · " +
        ["The invitation", "The packing line", "The missing lunchbox"][
          batch - 1
        ]) +
    '</span><h2 id="shift-title" tabindex="-1">' +
    data[0] +
    "</h2><p>" +
    data[1] +
    "</p></div></div>" +
    (s === "sign" || wantsParcelTrace() ? '<section class="shift-prologue"><h3>Why build an agent?</h3><p>Koko’s lunchbox has moved. A model can write the picnic sign from known facts. Finding the box takes a lookup, a decision based on the result, and a check that the right box came back.</p><details id="parcel-blueprint"' + (wantsParcelTrace() ? ' open' : '') + '><summary>Trace the agent through a parcel pickup</summary><div id="parcel-trace">' + parcelTrace(0) + '</div></details></section>' : "") +
    diagram +
    (batch === 3
      ? '<div class="shift-runtime' +
        (s === "handoff" || s === "follow" ? " active" : "") +
        '"><b>Runtime</b> · Runs each turn. The next model turn receives the observation ↺</div>'
      : "") +
    '<div class="shift-job"><b>What you’re learning</b><p>' +
    data[2] +
    '</p></div><div class="shift-receipt">' +
    data[3] +
    (s === "packed"
      ? '<span class="shift-inventory" aria-hidden="true">' +
        "🍙".repeat(d.guests) +
        "</span>"
      : "") +
    '</div><p class="shift-message" role="status">' +
    message +
    '</p><div class="shift-controls">' +
    data[4] +
    "</div>" +
    (s === "earned"
      ? '<details class="shift-blueprint"><summary>How would I build this agent?</summary><ol><li><b>Set the goal.</b> Return the box with Koko’s name and matching tag.</li><li><b>Give the model actions to choose.</b> Offer a ticket lookup and a keeper lookup. Include the last observation in its next input.</li><li><b>Write the harness.</b> Validate the guest and the proposed tool, run the lookup, and return its result.</li><li><b>Run the loop.</b> Keep the case and clue across turns. Finish on a matching receipt or hand off when the search budget runs out.</li><li><b>Test a different case.</b> Change the picnic day. The agent should follow the new note to another keeper.</li></ol></details><p>Try the search with both shelf entries. A fixed program could handle these two known routes too. A model-guided loop becomes worth testing when new clues can call for different actions.</p><p><a href="minamo.html#river">Can Koko win a boat race while the parcel is still missing? Steer the moonboat and check its receipt.</a></p><p><a href="noren.html#stall">Two lunchboxes look alike. Design the pickup tool at Noren Carousel →</a></p><p><a href="school.html#roadmap">Follow the four-stage curriculum</a> · <a href="field-note-91.html">Read the courses and research behind this shift</a></p>'
      : "<small>Town simulation · You play the decisions of a scripted model.</small>") +
    (!saved
      ? "<p>Progress is available in this tab. Browser storage is unavailable.</p>"
      : "");
  if (focus)
    document.querySelector("#shift-title").focus({ preventScroll: true });
  if (focus) dialog.scrollTop = 0;
}
function label() {
  start.textContent =
    step === 0
      ? "Play my first shift →"
      : step === scenes.length - 1
        ? "Revisit my first shift →"
        : "Continue my first shift →";
}
function openShift() {
  if (!dialog.open) dialog.showModal();
  draw(true);
}
stage.addEventListener("click", (event) => {
  const parcelButton = event.target.closest("[data-parcel]");
  if (parcelButton) {
    const trace = stage.querySelector("#parcel-trace");
    trace.innerHTML = parcelTrace(Number(parcelButton.dataset.parcel));
    trace.querySelector("button").focus({ preventScroll: true });
    return;
  }
  const action = event.target.closest("[data-shift]")?.dataset.shift;
  if (!action) return;
  const d = days[day];
  const expected = [
    "write",
    "counter",
    d.guests === 3 ? "three" : "five",
    "missing",
    "propose",
    "allow",
    "checkpoint",
    "resume",
    d.place,
    "stop",
    "desk",
    "replay",
  ][step];
  if (action !== expected) {
    const hints = {
      two: "Two guests could eat. Check how many names are on today’s ticket.",
      three:
        "Three portions would leave two guests hungry. Read today’s count again.",
      five: "Five portions would leave two extras. The recipe says one per guest.",
      guess:
        "Yesterday’s address is a guess. The lunchbox is still missing and you have no current observation.",
      all: "The harness blocked this request. This case permits reading Koko’s ticket. Other guests’ records stay closed.",
      forget:
        "An empty ticket loses the link to the shelf clue. Reopen the saved case to recover the observation.",
      bookshop:
        "The bookshop keeper has no matching box. Read the recovered clue and follow its destination.",
      ferry:
        "The ferry keeper has no matching box. Read the recovered clue and follow its destination.",
      again:
        "Both owner and tag already match. Another search spends a turn after the goal is met.",
      promise:
        "The scan records a handoff. The desk still has information the customer needs.",
    };
    message = hints[action] || "Check the ticket and try again.";
    stage.querySelector(".shift-message").textContent = message;
    return;
  }
  if (wantsParcelTrace()) {
    const url = new URL(location.href);
    url.searchParams.delete("example");
    history.replaceState(null, "", url);
  }
  message = "";
  if (action === "replay") {
    day = 1 - day;
    step = 0;
  } else {
    step++;
    if (scenes[step] === "earned" && !stamps.includes(day)) stamps.push(day);
  }
  persist();
  label();
  draw(true);
});
start.addEventListener("click", (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const url = new URL(location.href);
  url.searchParams.set("lesson", "first-shift");
  history.replaceState(null, "", url);
  openShift();
});
dialog.addEventListener("close", () => {
  const url = new URL(location.href);
  if (url.searchParams.get("lesson") === "first-shift") {
    url.searchParams.delete("lesson");
    url.searchParams.delete("example");
    history.replaceState(null, "", url);
    if (start.offsetParent) start.focus({ preventScroll: true });
  }
});
const benchStart = document.getElementById("bench-start");
const bench = createBench(stage, () => {
  const url = new URL(location.href);
  url.searchParams.set("lesson", "first-shift");
  url.searchParams.delete("lab");
  history.replaceState(null, "", url);
  draw(true);
});
function benchLabel() {
  if (!benchStart) return;
  benchStart.textContent = bench.passed ? "Revisit my agent →" : bench.started ? "Continue my agent →" : "Build my first agent →";
}
function openBench() {
  if (!dialog.open) dialog.showModal();
  bench.render();
}
benchStart?.addEventListener("click", event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  const url = new URL(location.href);
  url.searchParams.set("lesson", "workbench");
  history.replaceState(null, "", url);
  openBench();
});
stage.addEventListener("click", event => {
  const action = event.target.closest("[data-bench]")?.dataset.bench;
  if (!action) return;
  bench.handle(action);
  benchLabel();
});
dialog.addEventListener("close", () => {
  const url = new URL(location.href);
  if (url.searchParams.get("lesson") !== "workbench") return;
  url.searchParams.delete("lesson");
  url.searchParams.delete("lab");
  history.replaceState(null, "", url);
  if (benchStart?.offsetParent) benchStart.focus({preventScroll:true});
});
benchLabel();
label();
if (new URLSearchParams(location.search).get("lesson") === "workbench") openBench();
if (new URLSearchParams(location.search).get("lesson") === "first-shift")
  openShift();
