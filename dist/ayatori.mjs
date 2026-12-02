import {
  patterns,
  cases,
  caseById,
  goals,
  replay,
  available,
  move,
  evidence,
  validProof,
  ruleOK,
  tour,
  playbill,
} from "./examples/ayatori.mjs";
const $ = (id) => document.getElementById(id);
const saveKey = "miko-ayatori-v1",
  pinKey = "miko-ayatori-moon-v1";
let saved = null;
try {
  saved = JSON.parse(localStorage.getItem(saveKey));
} catch {}
const tickets = patterns.map((pattern, i) => {
  const t = saved?.tickets?.[i];
  return ["plum", "mint"].includes(t?.caseId) &&
    replay(pattern, t.caseId, t.events)
    ? t
    : { caseId: "plum", events: [] };
});
const proofs = goals.map(() => ({}));
let unlocked = 0;
for (const [i, marks] of goals.entries()) {
  for (const mark of marks) {
    const proof = saved?.proofs?.[i]?.[mark];
    if (validProof(i, mark, proof)) proofs[i][mark] = proof;
  }
  if (!marks.every((k) => proofs[i][k])) break;
  unlocked++;
}
let act =
  Number.isInteger(saved?.act) && saved.act >= 0 && saved.act <= unlocked
    ? saved.act
    : 0;
let rule = ruleOK(saved?.rule)
  ? saved.rule
  : { pack: "greeting", mismatch: "close", existing: "repeat" };
const winning = (r) => ruleOK(r) && tour(r).every((x) => x.pass);
let prize = unlocked === 3 && winning(saved?.prize) ? saved.prize : null,
  shown = unlocked === 3 && saved?.shown === true,
  lasting = true,
  feedback = "";
const packed = patterns.map((_, i) =>
  ["send-blank", "send-slip", "send-other"].includes(saved?.packed?.[i])
    ? saved.packed[i]
    : "send-blank",
);
function save() {
  try {
    localStorage.setItem(
      saveKey,
      JSON.stringify({ tickets, proofs, act, rule, prize, shown, packed }),
    );
    if (prize) localStorage.setItem(pinKey, "true");
  } catch {
    lasting = false;
  }
}
const headings = [
  "Who gets the answer back?",
  "Which step runs after Michi?",
  "Who holds the string now?",
];
const levels = [
  "First act · Beginner",
  "Second act · Intermediate",
  "Third act · Advanced",
];
const lessons = [
  "When an agent calls a specialist as a tool, the specialist returns a result to the caller. Give Michi the bellkeeper’s receipt so she can answer the guest.",
  "In a graph, the builder connects the steps ahead of time. Michi’s output becomes the bellkeeper’s input. Can both actors finish while the guest’s pickup ledger stays empty?",
  "In a swarm, an actor chooses which peer takes control. The peer needs enough evidence to act. Pass the string back and forth to find the visit limit, then give the bellkeeper a usable slip.",
];
const flows = [
  ["Michi calls", "Bellkeeper checks", "Result returns to Michi"],
  ["Michi finishes", "Follow wired edge", "Next node receives output"],
  ["Actor chooses peer", "Transfer turn and pocket", "Peer acts or hands off"],
];
function goalText(i) {
  if (i === 0)
    return "Earn Sparrow’s string by returning a verified pickup to Michi.";
  if (i === 1)
    return proofs[1].empty
      ? "Now wire the bellkeeper, pass the matching slip and deliver the lantern."
      : "Show Tanuki a completed graph that tried to ring with an empty or wrong pocket.";
  return proofs[2].loop
    ? "Now complete a new handoff with a matching pickup receipt."
    : "Give Kitsune a performance that stops at the three-visit limit.";
}
function cue(s) {
  if (s.status !== "open")
    return s.status === "capped"
      ? "The runtime used its three actor visits. Read the ledger and report what happened."
      : "The curtain is down. Check the pickup ledger before reporting the guest’s outcome.";
  if (s.events.length >= 40)
    return "Your rehearsal log is full. Choose New rehearsal to try another route.";
  if (s.pattern === "swarm" && !proofs[2].loop) {
    if (s.owner === "keeper")
      return "Pass the task back to Michi. Count the actor visits.";
    return "Hand the task to the bellkeeper with an empty pocket. The stage allows three visits.";
  }
  if (s.owner === "keeper") {
    if (s.pattern === "call" && s.ringCalls)
      return "Return the specialist’s result to Michi.";
    if (s.ringCalls)
      return "Finish this actor’s turn. Inspect both the run status and the pickup ledger.";
    return "Try ringing the bell. The tool checks the ticket against what arrived in the pocket.";
  }
  if (s.returned)
    return "Michi has the specialist’s reply. Let Michi finish her turn.";
  if (!s.lookups)
    return s.pattern === "graph"
      ? "Choose the graph’s next node before reading the guest register."
      : "Look up the guest in Michi’s register.";
  if (s.pattern === "graph" && !proofs[1].empty)
    return "Leave the pocket empty, then send Michi’s output along the edge.";
  return "Choose the slip from this lookup, then give the bellkeeper the next turn.";
}
const names = { Michi: "Michi", keeper: "Bellkeeper" },
  words = {
    "send-slip": "lookup slip",
    "send-blank": "blank pocket",
    "send-other": "stranger’s slip",
  };
function items(list, labels) {
  list.replaceChildren(
    ...labels.map((v) => {
      const li = document.createElement("li");
      li.textContent = v;
      return li;
    }),
  );
}
function progress() {
  const n = goals.filter((g, i) => g.every((k) => proofs[i][k])).length;
  $("prizes").textContent =
    (prize ? "Moon performance ticket earned · " : "") +
    "Puppet tickets " +
    n +
    " / 3" +
    (lasting ? "" : " · Progress lasts for this visit");
  [...$("album").children].forEach((v, i) => {
    const won = goals[i].every((k) => proofs[i][k]);
    v.classList.toggle("earned", won);
    v.setAttribute(
      "aria-label",
      v.textContent + (won ? " · earned" : " · locked"),
    );
  });
  $("print").hidden = !prize;
}
function draw() {
  for (const b of document.querySelectorAll("[data-act]")) {
    const i = Number(b.dataset.act);
    b.disabled = i > unlocked;
    if (i === act) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  }
  $("rehearsal").hidden = act === 3;
  $("festival").hidden = act !== 3;
  progress();
  if (act === 3) {
    drawFestival();
    return;
  }
  const t = tickets[act],
    s = replay(patterns[act], t.caseId, t.events),
    c = caseById(t.caseId),
    moves = available(s),
    active = s.status === "open";
  $("title").textContent = headings[act];
  $("grade").textContent = levels[act];
  $("lesson").textContent = lessons[act];
  $("goal").textContent = goalText(act);
  $("cue").textContent = cue(s);
  $("guest").textContent = c.guest + "’s ticket · " + c.ticket;
  $("local").textContent = s.local || "Unread";
  $("pocket").textContent = s.pocket || "Empty";
  $("ledger").textContent = s.ledger.join(", ") || "Empty";
  $("counts").textContent =
    s.visits +
    " actor visit" +
    (s.visits === 1 ? "" : "s") +
    " · " +
    s.lookups +
    " register lookup" +
    (s.lookups === 1 ? "" : "s") +
    " · " +
    s.ringCalls +
    " bell call" +
    (s.ringCalls === 1 ? "" : "s");
  for (const [id, owner] of [
    ["michi", "Michi"],
    ["keeper", "keeper"],
  ]) {
    $(id).classList.toggle("holding", active && s.owner === owner);
    $(id).disabled = !active || !moves.length;
  }
  $("michi-task").textContent =
    s.owner === "Michi"
      ? s.returned
        ? "Reply to guest"
        : "Read register"
      : act === 2
        ? "Hand back"
        : act === 0
          ? "Return result"
          : "Michi’s turn ended";
  $("michi").disabled ||= s.owner === "keeper" && act === 1;
  $("keeper-task").textContent =
    s.owner === "keeper"
      ? "Ring pickup bell"
      : ["Call a specialist", "Send node output", "Hand off"][act];
  $("owner").textContent = active
    ? names[s.owner] + " holds the string"
    : s.status === "capped"
      ? "Visit limit reached"
      : "Curtain down";
  items($("path"), flows[act]);
  $("controls").disabled = !active || !moves.length;
  $("wiring").hidden = act !== 1;
  $("edge").disabled = !moves.includes("wire-bell");
  $("edge").value = s.edge === "curtain" ? "wire-curtain" : "wire-bell";
  $("envelope").value = packed[act];
  $("envelope").hidden = $("pocket-label").hidden = s.owner !== "Michi";
  for (const key of ["lookup", "ring", "back", "finish"])
    $(key).hidden = !moves.includes(key);
  $("send").hidden = !moves.includes("send-slip");
  $("send").textContent = [
    "Call bellkeeper",
    "Finish Michi’s graph node",
    "Hand off to bellkeeper",
  ][act];
  $("finish").textContent =
    s.owner === "keeper" && act === 0
      ? "Return result to Michi"
      : "Finish my turn";
  $("last").textContent = s.log.at(-1)?.message || "The stage is ready.";
  items(
    $("log"),
    s.log.map((x) => names[x.actor] + " · " + x.message),
  );
  $("verdict").hidden = active;
  $("feedback").textContent = feedback;
  $("order").value = t.caseId;
  $("restart").disabled = false;
  $("next").hidden = act >= unlocked;
}
function doMove(action) {
  if (act === 3) return;
  const t = tickets[act],
    s = replay(patterns[act], t.caseId, t.events);
  if (!move(s, action)) return;
  t.events = [...s.events];
  feedback = "";
  save();
  draw();
  if (action === "ring" && s.log.at(-1).message.startsWith("The bell rang.")) {
    $("keeper").animate?.(
      [
        { transform: "rotate(-3deg)" },
        { transform: "rotate(2deg)" },
        { transform: "rotate(0)" },
      ],
      {
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : 360,
      },
    );
  }
}
function visit(i) {
  if (i < 0 || i > unlocked) return;
  act = i;
  feedback = "";
  save();
  draw();
  $("play").scrollIntoView({ block: "start" });
}
for (const b of document.querySelectorAll("[data-act]"))
  b.onclick = () => visit(Number(b.dataset.act));
for (const key of ["lookup", "ring", "back", "finish"])
  $(key).onclick = () => doMove(key);
$("edge").onchange = () => doMove($("edge").value);
$("envelope").onchange = () => {
  packed[act] = $("envelope").value;
  save();
};
$("send").onclick = () => doMove(packed[act]);
$("michi").onclick = () => {
  const s = replay(patterns[act], tickets[act].caseId, tickets[act].events);
  const action =
    s.owner === "Michi"
      ? s.returned
        ? "finish"
        : "lookup"
      : act === 0
        ? "finish"
        : "back";
  doMove(action);
};
$("keeper").onclick = () => {
  const s = replay(patterns[act], tickets[act].caseId, tickets[act].events);
  doMove(s.owner === "Michi" ? packed[act] : "ring");
};
$("next").onclick = () => visit(act + 1);
$("restart").onclick = () => {
  tickets[act] = { caseId: $("order").value, events: [] };
  packed[act] = "send-blank";
  feedback = "";
  save();
  draw();
};
for (const b of document.querySelectorAll("[data-answer]"))
  b.onclick = () => {
    const t = tickets[act],
      s = replay(patterns[act], t.caseId, t.events),
      actual =
        s.status === "capped" ? "capped" : s.ledger.length ? "ready" : "empty";
    if (s.status === "open") return;
    if (b.dataset.answer !== actual) {
      feedback =
        "Look again. The runtime is " +
        s.status +
        " and the pickup ledger contains " +
        s.ledger.length +
        " receipt" +
        (s.ledger.length === 1 ? "." : "s.");
      draw();
      return;
    }
    const mark = evidence(patterns[act], t.caseId, t.events);
    feedback =
      "Correct. " +
      (actual === "capped"
        ? "Stopping the loop left the lantern waiting."
        : actual === "empty"
          ? "A completed run left the guest without a pickup."
          : "The ledger identifies the guest’s lantern.");
    if (mark) {
      proofs[act][mark] = structuredClone(t);
      if (act === unlocked && goals[act].every((k) => proofs[act][k])) {
        unlocked++;
        feedback += " You earned " + $("album").children[act].textContent + ".";
      } else if (act === unlocked)
        feedback += " Choose New rehearsal to try the other outcome.";
    } else feedback += " Try the act’s ticket challenge on a new rehearsal.";
    save();
    draw();
  };
function drawFestival() {
  for (const key of ["pack", "mismatch", "existing"]) $(key).value = rule[key];
  $("bill").hidden = !shown;
  $("cases").replaceChildren();
  $("score").textContent = "";
  if (!shown) return;
  const rows = tour(rule),
    passed = rows.filter((x) => x.pass).length;
  $("score").textContent =
    passed +
    " / 6 guest performances passed." +
    (passed === 6
      ? " Moon performance ticket earned."
      : " Change one rule and try the same guests again.");
  for (const r of rows) {
    const d = document.createElement("details"),
      sum = document.createElement("summary"),
      p = document.createElement("p"),
      ol = document.createElement("ol");
    sum.textContent = (r.pass ? "Pass · " : "Repair · ") + caseById(r.id).title;
    p.textContent =
      "Runtime " +
      r.status +
      " · " +
      r.visits +
      " actor visits · " +
      r.ringCalls +
      " bell calls · Ledger " +
      (r.ledger.join(", ") || "empty") +
      ".";
    items(
      ol,
      r.log.map((x) => names[x.actor] + " · " + x.message),
    );
    d.append(sum, p, ol);
    $("cases").append(d);
  }
}
for (const key of ["pack", "mismatch", "existing"])
  $(key).onchange = () => {
    rule = { ...rule, [key]: $(key).value };
    shown = false;
    save();
    draw();
  };
$("tour").onclick = () => {
  shown = true;
  if (winning(rule)) prize = { ...rule };
  save();
  draw();
};
function download(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
$("bill").onclick = () => {
  if (shown)
    download(
      new Blob([JSON.stringify(playbill(proofs, rule), null, 2)], {
        type: "application/json",
      }),
      "ayatori-playbill.json",
    );
};
$("print").onclick = async () => {
  if (!prize) return;
  const button = $("print");
  button.disabled = true;
  try {
    const img = document.querySelector(".poster img");
    await img.decode();
    const c = document.createElement("canvas");
    c.width = 1000;
    c.height = 560;
    const g = c.getContext("2d");
    g.fillStyle = "#fff5de";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(
      img,
      0,
      img.naturalHeight * 0.09,
      img.naturalWidth,
      img.naturalHeight * 0.71,
      15,
      15,
      970,
      395,
    );
    g.fillStyle = "#60342e";
    g.font = "bold 38px Georgia";
    g.fillText("Ayatori Thread Theatre", 34, 466);
    g.font = "24px Georgia";
    g.fillText("Michi and Koko · Moon performance · Six guest cases", 34, 515);
    const blob = await new Promise((resolve) => c.toBlob(resolve));
    if (!blob) throw Error();
    download(blob, "ayatori-moon-ticket.png");
    $("print-note").textContent = "Your moon ticket is ready.";
  } catch {
    $("print-note").textContent =
      "The stage artwork could not load. Try printing again.";
  } finally {
    button.disabled = false;
  }
};
let recordings = [],
  index = 0;
function nativeStage() {
  const r = recordings.find((v) => v.mode === $("recording").value);
  if (!r) return;
  $("recording").disabled = false;
  $("advance").disabled = index >= r.trail.length;
  $("rewind").disabled = !index;
  const turns = r.trail.slice(0, index);
  items(
    $("native-log"),
    turns.map(([actor, step]) => actor + " · " + step.trim()),
  );
  $("native-row").textContent =
    "Model requests shown " + index + " / " + r.trail.length + ".";
  $("native-result").textContent =
    index === r.trail.length
      ? "Final runtime status " +
        r.status +
        " · Pickup ledger " +
        (r.receipts.join(", ") || "empty") +
        "."
      : "Advance to see the next decision.";
}
$("recording").onchange = $("rewind").onclick = () => {
  index = 0;
  nativeStage();
};
$("advance").onclick = () => {
  index++;
  nativeStage();
};
draw();
fetch("examples/ayatori-strands.json")
  .then((r) => {
    if (!r.ok) throw Error();
    return r.json();
  })
  .then((rows) => {
    recordings = rows;
    nativeStage();
  })
  .catch(() => {
    $("native-row").textContent =
      "The recording could not load. Download the Python workshop to reproduce the five runs.";
  });
