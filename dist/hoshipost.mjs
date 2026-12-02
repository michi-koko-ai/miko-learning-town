import {
  counter,
  practice,
  readPractice,
  play,
  restore,
  guests,
} from "./hoshipost-engine.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-hoshi-last-lantern-v1",
  badge = key + "/charm";
const btn = (a, v, label) =>
  `<button data-act="${a}" data-v="${v}">${label}</button>`;
const cards = {
  peek: [
    "A peek through the glass",
    "Find out how many lanterns are free without changing the booking. Choose a window in the picture.",
    [],
  ],
  nap: [
    "Close the shutters",
    "Michi wants to test what happens while no worker is polling. Let her take a break.",
    [["sleep", "", "Let the clerk nap"]],
  ],
  send: [
    "A ribbon arrives",
    "The worker is asleep. Tell the office to hang a coral ribbon. Use the glass or the ribbon bell and inspect what comes back.",
    [],
  ],
  "read-ack": [
    "What can Koko tell the ferry?",
    "The bell returned to the sender. Pick the claim the service history supports.",
    [
      ["claim-evidence", "changed", "The ribbon is coral"],
      ["claim-evidence", "recorded", "The service recorded my signal"],
      ["claim-evidence", "booked", "The lantern is reserved"],
    ],
  ],
  wake: [
    "A letter under the shutter",
    "Koko’s signal is waiting. Bring Michi back to handle the mail.",
    [["wake", "", "Raise the shutters"]],
  ],
  "view-ribbon": [
    "Inspect the ribbon",
    "Use the glass window to read the running workflow after its worker returns.",
    [],
  ],
  choose: [
    "Two guests, one star",
    "Choose who reaches the reservation desk first. You can play the other race after earning the charm.",
    guests.map((n) => ["first", n, n + " goes first"]),
  ],
  reserve: [
    "Hold the last lantern",
    "The guest needs a tracked request and a final reservation number. Choose a window.",
    [],
  ],
  pending: [
    "Where is the receipt?",
    "The stamp accepted the request. Try collecting it or look through the glass to learn who holds the lantern while the ink is missing.",
    [["collect", "", "Collect the printed ticket"]],
  ],
  rival: [
    "Let the second guest try",
    "The first handler is waiting for ink. Send the other guest’s claim and inspect the service ledger.",
    [["rival", "", "Submit the rival’s ticket"]],
  ],
  "rival-proof": [
    "Judge the two tickets",
    "The rival heard that the lantern was held. What happened to that request?",
    [
      ["ruling", "queued", "Accepted and queued"],
      ["ruling", "rejected", "Rejected by the validator"],
      ["ruling", "finished", "Completed with a receipt"],
    ],
  ],
  ink: [
    "Refill the inkpot",
    "Send the ink delivery signal. Watch the worker finish the waiting reservation.",
    [["ink", "", "Deliver the plum ink"]],
  ],
  retry: [
    "A reply slips into the river",
    "The office finished the booking, but your client missed the reply. Recover this guest’s result in the same workflow run.",
    [
      ["retry", "fresh", "Send a fresh update ID"],
      ["retry", "same", "Retry the original update ID"],
    ],
  ],
  "proof-held": [
    "Pin the acceptance seal",
    "Tap the history entry that establishes the worker accepted this claim.",
    [],
  ],
  "proof-result": [
    "Pin the completion seal",
    "Tap the entry that establishes the handler finished with a result.",
    [],
  ],
  won: [
    "Star Window Charm earned",
    "The first guest owns the reservation. Try a different order of messages at the practice counter below.",
    [["restart", "", "Rewind the festival"]],
  ],
};
const shiftNames = [
  "The sleeping clerk",
  "Race for the last star",
  "The lost receipt",
];
function chapter(stage) {
  if (
    ["peek", "nap", "send", "read-ack", "wake", "view-ribbon"].includes(stage)
  )
    return 0;
  if (["choose", "reserve", "pending", "rival", "rival-proof"].includes(stage))
    return 1;
  return 2;
}
let log = [],
  labLog = [],
  s,
  lab,
  mirrorPin = false,
  guest = "Michi",
  nativeData,
  reading = false;
try {
  const stored = JSON.parse(localStorage.getItem(key));
  mirrorPin = localStorage.getItem(key + "/mirror") === "true";
  if (Array.isArray(stored?.log)) log = stored.log;
  if (Array.isArray(stored?.lab)) labLog = stored.lab;
  if (guests.includes(stored?.guest)) guest = stored.guest;
} catch {}
s = restore(log);
lab = readPractice(labLog).desk;
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ log, lab: labLog, guest }));
    if (s.stage === "won") localStorage.setItem(badge, "true");
    if (mirrorPin) localStorage.setItem(key + "/mirror", "true");
  } catch {
    $("status").textContent +=
      " Browser storage is unavailable for this visit.";
  }
}
function stateBoard(d) {
  return `<dl><div><dt>Worker</dt><dd>${d.awake ? "Shutters open" : "Asleep"}</dd></div><div><dt>Ribbon</dt><dd>${d.ribbon}</dd></div><div><dt>Free lanterns</dt><dd>${Number(!d.owner)}</dd></div><div><dt>Holder</dt><dd>${d.owner || "—"}</dd></div><div><dt>Printed receipt</dt><dd>${d.receipt || "None yet"}</dd></div></dl>`;
}
function label(ev) {
  const [state, name] = ev.split("/");
  return (
    {
      Signal: "Signal recorded",
      Accepted: "Update accepted",
      Completed: "Update completed",
    }[state] +
    " · " +
    name
  );
}
function laboratory() {
  const button = (a, v, t) =>
    `<button data-lab="${a}" data-v="${v}">${t}</button>`;
  return `<section class="lab"><h2>The mirror-window challenge</h2><p>Make the blue opening board appear again after two different ribbon signals. Send coral then blue while the clerk sleeps, wake the clerk and read the board. Deliver ink before the first reservation so it can finish immediately.</p><p class="mirror-tag">${mirrorPin ? "★ Twin Ribbon Pin earned" : "◇ Twin Ribbon Pin"} · ${readPractice(labLog).sawBoard ? "Matching blue board witnessed" : "Read the matching blue board to collect evidence"}</p><label>Guest <select id="lab-guest">${guests.map((n) => `<option${n === guest ? " selected" : ""}>${n}</option>`).join("")}</select></label><div class="lab-keys">
 ${button("query", "", "Read board")}${button(lab.awake ? "sleep" : "wake", "", lab.awake ? "Close shutters" : "Open shutters")}${button("signal", "coral", "Coral ribbon")}${button("signal", "blue", "Blue ribbon")}${button("signal", "ink", "Deliver ink")}${button("update", guest, "Use ticket-" + guest)}${button("fresh", guest, "Use new-" + guest)}${button("audit", "", "Show the keeper my evidence")}${button("reset", "", "Start a fresh practice run")}</div><div>${stateBoard(lab)}</div><p><b>Message events</b> · ${lab.events.map(label).join(" → ") || "No messages recorded."}</p><p id="lab-result" role="status"></p></section>`;
}
function render(focus) {
  const step = chapter(s.stage),
    [title, instruction, actions] = cards[s.stage];
  $("steps").innerHTML = shiftNames
    .map(
      (n, i) =>
        `<span ${i === step ? 'aria-current="step"' : ""}>${i < step || s.stage === "won" ? "★" : "◇"} ${n}</span>`,
    )
    .join("");
  $("chapter").textContent =
    "Shift " +
    (step + 1) +
    " of 3" +
    (s.first ? " · " + s.first + " first" : "");
  $("task").textContent = title;
  $("instruction").textContent = instruction;
  $("actions").innerHTML = actions.map((args) => btn(...args)).join("");
  const usingWindow = ["peek", "send", "view-ribbon", "reserve", "pending"].includes(s.stage);
  for (const windowButton of document.querySelectorAll(".windows button"))
    windowButton.disabled = !usingWindow;
  $("board").innerHTML = stateBoard(s.desk);
  const slot = s.desk.receipt ? 2 : s.desk.owner ? 1 : 0;
  $("star-track").innerHTML = ["On display", "On hold", "Printed"]
    .map(
      (n, i) =>
        `<span ${i === slot ? 'aria-current="step"' : ""}>${i === slot ? "★ " : ""}${n}</span>`,
    )
    .join("");
  $("shutter").textContent =
    (s.desk.awake ? "Clerk on duty" : "Shutters closed") +
    " · " +
    s.desk.inbox.length +
    " waiting";
  const choosing = ["proof-held", "proof-result"].includes(s.stage);
  $("events").innerHTML =
    s.desk.events
      .map(
        (ev) =>
          "<li>" +
          (choosing ? btn("event", ev, label(ev)) : label(ev)) +
          "</li>",
      )
      .join("") || "<li>No message events yet.</li>";
  $("status").textContent = s.message;
  $("prize").innerHTML = s.stage === "won" ? laboratory() : "";
  if (focus)
    (document.querySelector(focus) || $("task")).focus({
      preventScroll: focus !== "#task",
    });
}
const course = new URLSearchParams(location.search).get("study");
if (window.SchoolGuides?.routes[course]?.labs.includes("hoshipost.html#office"))
  $("unit").href = "school.html#unit/" + course;
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.hasAttribute("data-act")) {
    const a = b.dataset.act,
      v = b.dataset.v || "",
      old = s;
    s = play(s, a, v);
    if (a === "restart" && old.stage === "won") log = [];
    else if (
      s.stage !== old.stage ||
      s.desk !== old.desk ||
      s.first !== old.first
    )
      log.push([a, v]);
    if (s.stage === old.stage && s.stage !== "won") {
      $("status").textContent = s.message;
      if (s.desk !== old.desk) render();
    } else render("#task");
    save();
  } else if (b.hasAttribute("data-lab") && s.stage === "won") {
    const a = b.dataset.lab,
      v = b.dataset.v || "";
    let msg;
    if (a === "reset") {
      labLog = [];
      lab = counter();
      msg = "Opened a fresh practice run.";
    } else if (a === "audit") {
      const evidence = readPractice(labLog);
      if (!evidence.queuedPair)
        msg =
          "The keeper needs the two ribbon signals recorded while the shutters were closed. Try a fresh run.";
      else if (!evidence.sawBoard)
        msg =
          "Look through the glass after the two signals have been handled and before a lantern is held.";
      else if (!evidence.quickReceipt)
        msg =
          "Make the first reservation complete with ink already at the counter. A fresh run lets you change the order.";
      else {
        mirrorPin = true;
        msg =
          "Twin Ribbon Pin earned. The blue board returned, two signal events remain, and the ink-ready reservation finished immediately.";
      }
    } else {
      const r = practice(lab, a, v);
      if (r.desk !== lab || r.code === "observed") labLog.push([a, v]);
      lab = r.desk;
      msg = r.text;
    }
    $("prize").innerHTML = laboratory();
    $("lab-result").textContent = msg;
    (
      $("prize").querySelector(`[data-lab="${a}"][data-v="${v}"]`) ||
      $("lab-guest")
    ).focus({ preventScroll: true });
    save();
  } else if (b.dataset.trace) {
    showRun(b.dataset.trace);
    $("native-view").querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
  } else if (b.id === "retry-native") {
    loadEvidence();
  }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "lab-guest" && guests.includes(e.target.value)) {
    guest = e.target.value;
    $("prize").innerHTML = laboratory();
    $("lab-guest").focus();
    save();
  }
});
function showRun(name) {
  const tabs = [...guests, "Mirror"]
    .map(
      (n) =>
        `<button data-trace="${n}" aria-pressed="${n === name}">${n === "Mirror" ? "Mirror shift" : n + " first"}</button>`,
    )
    .join("");
  if (name === "Mirror") {
    const m = nativeData.mirror;
    $("native-view").innerHTML =
      tabs +
      `<p><b>Two different ribbons, one familiar board.</b> Opening ribbon ${m.openingBoard.ribbon}. Observed again as ${m.restoredBoard.ribbon}. The resting worker received ${m.ribbonInputs.join(" then ")}. The service recorded ${m.whileAsleep.length} signals while it was away. With ink already delivered, the reservation returned ${m.receipt}.</p><ol>${m.events.map((e) => "<li>" + label(e) + "</li>").join("")}</ol>`;
    return;
  }
  const r = nativeData.races.find((t) => t.first === name);
  if (!r) return;
  $("native-view").innerHTML =
    `<p>Recorded from a local Temporal server. These rows keep only Signal, UpdateAccepted and UpdateCompleted events.</p><div>${tabs}</div>
 <table><caption>${name}’s native run</caption><thead><tr><th>Checkpoint</th><th>Evidence</th></tr></thead><tbody><tr><th>Worker offline</th><td>${r.afterOfflineSignal.join(", ")}</td></tr><tr><th>Accepted</th><td>Holder ${r.afterAcceptance.board.owner} · receipt empty</td></tr><tr><th>Rival rejected</th><td>${r.afterRejectedClaim.length} events, the same as immediately before</td></tr><tr><th>Original ID retried</th><td>${r.retryResult} · ${r.afterSameIdRetry.length} message events total</td></tr></tbody></table>`;
}
async function loadEvidence() {
  if (reading) return;
  if (nativeData) {
    showRun(s.first || "Michi");
    return;
  }
  reading = true;
  try {
    const res = await fetch("last-lantern-runs.json");
    if (!res.ok) throw Error();
    nativeData = await res.json();
    showRun(s.first || "Michi");
  } catch {
    nativeData = undefined;
    $("native-view").innerHTML =
      '<p>Could not load the recorded worker runs. <button id="retry-native">Try loading the evidence again</button></p>';
  } finally {
    reading = false;
  }
}
$("native").addEventListener("toggle", () => {
  if ($("native").open && !nativeData) loadEvidence();
});
render();
