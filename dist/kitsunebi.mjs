import {
  answers,
  limit,
  methods,
  skies,
  jobs,
  wish,
  wishAllowed,
  canJudge,
  desk,
  deskAllowed,
  guaranteed,
  qualifies,
  sealBook,
  duel,
  bossActions,
  bossLabels,
} from "./examples/kitsunebi/shrine.mjs";
const $ = (id) => document.getElementById(id),
  buttons = (key) => [...document.querySelectorAll("[data-" + key + "]")];
const lessons = [
  [
    "One wish, two coins",
    "Issue a coin, then issue again on the same ticket. What does the tool ledger prove?",
    "Safety means some bad event must never happen. Here the tool must issue at most one coin per ticket.",
  ],
  [
    "Three quiet moments",
    "Issue one coin, then wait three moments and judge the evidence. After your prediction, try collecting.",
    "Liveness means a promised outcome eventually happens. No time limit was promised on this ticket.",
  ],
  [
    "Catch the foxfire loop",
    "Issue one coin. Turn the gate off and on. Could the runtime schedule this loop forever while Koko waits?",
    "Under weak fairness, pickup must run if it stays ready. Closing the window interrupts that readiness.",
  ],
];
const correctText = [
  "Two coins on one ticket are enough to refute the at-most-one promise.",
  "Three quiet moments leave the future open. Let Koko collect to show one possible next move.",
  "The same waiting state has returned. Turning the gate forever can starve pickup under weak fairness.",
];
const again = [
  "Count the tool’s receipts. Can a later pickup erase the duplicate?",
  "The window is open. What would happen if Koko collected on the next turn?",
  "Follow the gate from open to closed and back. Could the scheduler choose those same moves again?",
];
const eventName = {
  issue: "Issue one coin",
  turn: "Turn the foxfire gate",
  pickup: "Collect the coin",
  wait: "Wait one moment",
  bad: "Judged the duplicate",
  prefix: "Judged the finite wait",
  cycle: "Judged the repeating route",
};
const locations = ["issue", "turn", "pickup"],
  key = "miko-kitsunebi-v1",
  pin = "miko-kitsunebi-moon-v1";
let old;
try {
  old = JSON.parse(localStorage.getItem(key));
} catch {}
const trophies = [],
  tapes = [],
  invites = {};
for (let i = 0; i < 3; i++) {
  const moves = old?.wishes?.[i];
  if (!wish(i, moves)?.won) break;
  trophies.push(moves);
}
for (let i = 0; i < 3; i++) {
  const a = old?.tapes?.[i];
  tapes.push(wish(i, a) ? a : []);
}
if (trophies.length === 3)
  for (const job of jobs) {
    const k = job.method + "/" + job.gate,
      r = old?.invites?.[k];
    if (qualifies(job, r?.moves, r?.answer))
      invites[k] = { moves: r.moves, answer: r.answer };
  }
let chapter =
  Number.isInteger(old?.chapter) &&
  old.chapter >= 0 &&
  old.chapter <= trophies.length
    ? old.chapter
    : 0;
let method = methods.includes(old?.method) ? old.method : "moment",
  sky = skies.includes(old?.sky) ? old.sky : "blink";
let trial = desk(method, sky, old?.trial) ? old.trial : [],
  spot = locations.includes(old?.spot) ? old.spot : "issue",
  persistent = true;
let feedback = "",
  diagnosis = "",
  deskNote = "",
  revealed = 0,
  checks,
  inviteRows,
  piRows;
function done() {
  return trophies.length === 3 && Object.keys(invites).length === jobs.length;
}
let fox = done() && duel(old?.fox) ? old.fox : [],
  foxWin = done() && duel(old?.foxWin)?.floor === 3 ? old.foxWin : null;
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        fox,
        foxWin,
        wishes: trophies,
        tapes,
        chapter,
        invites,
        trial,
        method,
        sky,
        spot,
      }),
    );
    if (done()) localStorage.setItem(pin, "true");
    else localStorage.removeItem(pin);
  } catch {
    persistent = false;
  }
}
function list(el, items) {
  el.replaceChildren(
    ...items.map((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      return li;
    }),
  );
}
function draw() {
  const expert = chapter === 3;
  $("day").hidden = expert;
  $("expert").hidden = !expert;
  $("stars").textContent =
    "Shrine wishes earned · " +
    trophies.length +
    " / 3" +
    (persistent ? "" : " · Progress lasts for this visit");
  for (const b of buttons("chapter")) {
    const i = Number(b.dataset.chapter);
    b.disabled = i > trophies.length;
    if (i === chapter) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  }
  $("traveler").style.left = { issue: "17%", turn: "50%", pickup: "83%" }[spot];
  for (const b of buttons("spot")) {
    b.disabled = false;
    b.setAttribute("aria-pressed", String(b.dataset.spot === spot));
  }
  if (expert) {
    drawDesk();
    return;
  }
  const tape = tapes[chapter],
    s = wish(chapter, tape),
    full = tape.length >= limit,
    allow = wishAllowed(chapter, s);
  $("name").textContent = lessons[chapter][0];
  $("task").textContent = lessons[chapter][1];
  $("clue").textContent = lessons[chapter][2];
  $("stage").textContent =
    ["Beginner", "Intermediate", "Advanced"][chapter] +
    " · Wish " +
    (chapter + 1) +
    " of 3";
  $("coins").textContent = s.coins + " issued";
  $("gate").textContent = s.gate ? "Window open" : "Window closed";
  $("guest").textContent = s.picked ? "Collected" : "Still waiting";
  const last = tape.at(-1);
  $("story").textContent = full
    ? "Your move list is full. Try this shift again."
    : last === "issue"
      ? "The tool recorded coin " + s.coins + "."
      : last === "turn"
        ? s.gate
          ? "The pickup opportunity is back."
          : "The window closed before pickup."
        : last === "pickup"
          ? s.won
            ? "Koko collected her moon coin."
            : "Koko collected. Try this shift again to investigate the waiting guest."
          : last === "wait"
            ? "Quiet moment " + s.waits + ". No new receipt."
            : s.spoken
              ? correctText[chapter]
              : "Koko is at the pickup hut with ticket K17.";
  $("reply").textContent = feedback;
  $("judge").hidden = !canJudge(chapter, s) || full;
  for (const b of buttons("j")) b.disabled = $("judge").hidden;
  for (const b of buttons("a")) b.disabled = full || !allow[b.dataset.a];
  $("retry").disabled = false;
  $("next").hidden = chapter >= trophies.length;
  $("next").disabled = $("next").hidden;
  $("next").textContent =
    chapter === 2 ? "Enter the foxfire keeper’s wish →" : "Next shrine wish →";
  list(
    $("moves"),
    tape.map((e) => eventName[e]),
  );
}
function visit(i) {
  if (i < 0 || i > trophies.length) return;
  chapter = i;
  feedback = "";
  save();
  draw();
  $(i === 3 ? "expert" : "play").scrollIntoView({ block: "start" });
}
function keepWish(action) {
  const moves = [...tapes[chapter], action],
    s = wish(chapter, moves);
  if (!s) return false;
  tapes[chapter] = moves;
  if (s.won && trophies.length === chapter) trophies.push([...moves]);
  if (locations.includes(action)) spot = action;
  save();
  draw();
  return true;
}
function move(action) {
  if (chapter === 3) {
    work(action);
    return;
  }
  feedback = "";
  keepWish(action);
}
for (const b of buttons("a")) b.onclick = () => move(b.dataset.a);
for (const b of buttons("spot")) {
  b.onclick = () => {
    const dest = b.dataset.spot;
    if (dest === spot) move(dest);
    else {
      spot = dest;
      save();
      draw();
    }
  };
  b.onkeydown = (e) => {
    if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    e.preventDefault();
    spot =
      locations[
        (locations.indexOf(spot) + (e.key === "ArrowLeft" ? 2 : 1)) % 3
      ];
    document.querySelector('[data-spot="' + spot + '"]').focus();
    save();
    draw();
  };
}
for (const b of buttons("j"))
  b.onclick = () => {
    const a = b.dataset.j;
    if (!canJudge(chapter, wish(chapter, tapes[chapter]))) return;
    if (a !== answers[chapter]) {
      feedback = again[chapter];
      draw();
      return;
    }
    feedback = correctText[chapter];
    keepWish(a);
    if (chapter === 2) {
      $("seal").value = "true";
      $("blinks").value = "true";
      $("duty").value = "weak";
      $("which").value = "live";
      revealed = 0;
      if (checks) lab();
    }
  };
$("retry").onclick = () => {
  tapes[chapter] = [];
  spot = "issue";
  feedback = "";
  save();
  draw();
};
$("next").onclick = () => visit(chapter + 1);
for (const b of buttons("chapter"))
  b.onclick = () => visit(Number(b.dataset.chapter));
const explain = {
  open: "After issue, the open gate keeps pickup or a clerk’s scan ready until it runs.",
  closed:
    "The gate never opens. Even the repaired tool cannot grant a valid invitation here.",
  moment: "The runtime can miss each brief opening. Pickup never stays ready.",
  scan: "A separately scheduled clerk can also miss every flash.",
  atomic:
    "The same move that creates the opportunity saves an invitation. Koko stays eligible after the light goes out.",
};
const currentJob = () =>
  jobs.find((j) => j.method === method && j.gate === sky);
function drawDesk() {
  $("method").value = method;
  $("sky").value = sky;
  const s = desk(method, sky, trial),
    legal = deskAllowed(method, sky, s),
    job = currentJob(),
    full = trial.length >= limit;
  $("desk-goal").textContent = job
    ? job.cue
    : "Try a different schedule and predict the result. The four seal challenges are listed below.";
  $("desk-state").textContent = [
    s.open ? "Lit" : "Dark",
    s.issued ? "coin issued" : "no coin",
    s.invite ? "invitation saved" : "no invitation",
    s.picked ? "Koko collected" : "Koko waiting",
  ].join(" → ");
  $("desk-note").textContent = full
    ? "Your rehearsal is full. Reset this counter to start a fresh run."
    : deskNote;
  for (const b of buttons("desk")) b.disabled = full || !legal[b.dataset.desk];
  for (const id of ["method", "sky", "desk-restart"]) $(id).disabled = false;
  for (const b of buttons("predict")) b.disabled = false;
  $("diagnosis").textContent = diagnosis;
  list(
    $("claims"),
    jobs.map((j) => (invites[j.method + "/" + j.gate] ? "✓ " : "○ ") + j.name),
  );
  $("final-charm").textContent = done()
    ? "Moon-paw seal earned. Koko has your four witnessed schedules."
    : "Rehearse and predict each of the four schedules to earn the moon-paw seal.";
  drawBoss();
  $("satchel").hidden = !done();
  $("print").disabled = $("book").disabled = !done();
}
const floors = [
  [
    "The twin-call mirror",
    "Give the tool a unique ticket key, then face two requests for the same coin.",
  ],
  [
    "The vanishing bridge",
    "Tie the ribbon before the next flash. Collect using the saved invitation after the gate goes dark.",
  ],
  [
    "The silent shutter",
    "This last ticket promises an update in two beats. Check the shutter and send an unresolved ticket to Michi when the deadline passes.",
  ],
  [
    "Mirror Kitsune’s foxfire charm",
    "The witness book now contains your duel. Print the seal to take the foxfire charm home.",
  ],
];
function drawBoss() {
  $("duel").hidden = !done();
  if (!done()) return;
  const s = duel(fox),
    spent = s.hearts === 0,
    full = fox.length >= limit;
  $("guard-title").textContent = spent
    ? "Rest at the lantern"
    : floors[s.floor][0];
  $("guard-goal").textContent = spent
    ? "Your shrine wishes are safe. Relight the three hearts and try the duel again."
    : floors[s.floor][1];
  $("vitals").textContent =
    "Lantern hearts " +
    s.hearts +
    " / 3 · Fox wards cleared " +
    s.floor +
    " / 3";
  $("duel-log").textContent =
    full && s.floor < 3
      ? "Your move list is full. Rest at the lantern to retry."
      : s.note;
  $("spent").textContent = s.tickets.length
    ? "Issue receipts by ticket · " +
      s.tickets.map((n, i) => "#" + (i + 1) + " × " + n).join(" / ")
    : "";
  $("camp").hidden = !(spent || full) && s.floor !== 3;
  $("camp").disabled = $("camp").hidden;
  $("techniques").replaceChildren(
    ...(spent || full ? [] : bossActions[s.floor] || []).map((a) => {
      const b = document.createElement("button");
      b.textContent = bossLabels[a];
      b.dataset.duel = a;
      b.onclick = () => {
        const next = [...fox, a],
          state = duel(next);
        if (!state) return;
        fox = next;
        if (state.floor === 3) foxWin = [...fox];
        save();
        drawBoss();
        const buttons = $("techniques").querySelectorAll("button");
        (
          Array.from(buttons).find((el) => el.dataset.duel === a) ||
          buttons[0] ||
          $("camp")
        ).focus();
      };
      return b;
    }),
  );
}
$("camp").onclick = () => {
  fox = [];
  save();
  drawBoss();
  $("techniques").querySelector("button")?.focus();
};
function work(a) {
  const before = desk(method, sky, trial),
    next = [...trial, a],
    s = desk(method, sky, next);
  if (!s) return;
  trial = next;
  if (locations.includes(a)) spot = a;
  deskNote =
    a === "inspect"
      ? s.open
        ? "The pickup window is lit."
        : "Koko inspected the dark pickup window."
      : a === "pickup"
        ? "Koko collected her moon coin."
        : a === "turn"
          ? s.open
            ? "The fox lit the gate."
            : "The fox dimmed the gate."
          : a === "scan"
            ? "The clerk saw the light."
            : "Michi issued a ticket.";
  if (!before.invite && s.invite)
    deskNote += " The same move saved the invitation.";
  diagnosis = "";
  save();
  draw();
}
for (const b of buttons("desk")) b.onclick = () => work(b.dataset.desk);
function resetDesk() {
  trial = [];
  diagnosis = "";
  deskNote = "";
  save();
  draw();
}
$("desk-restart").onclick = resetDesk;
for (const id of ["method", "sky"])
  $(id).onchange = () => {
    method = $("method").value;
    sky = $("sky").value;
    resetDesk();
  };
for (const b of buttons("predict"))
  b.onclick = () => {
    const answer = b.dataset.predict,
      good = (answer === "yes") === guaranteed(method, sky),
      job = currentJob(),
      native = inviteRows?.find((r) => r.method === method && r.gate === sky);
    diagnosis =
      (good ? "Correct. " : "Try again. ") +
      explain[sky === "blink" ? method : sky] +
      (native ? " TLC explored " + native.distinct + " distinct states." : "");
    if (good && job) {
      if (qualifies(job, trial, answer)) {
        invites[method + "/" + sky] = { moves: [...trial], answer };
        diagnosis += " Witness recorded.";
      } else
        diagnosis += " Rehearse this outcome to earn its stamp. " + job.cue;
    }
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
$("book").onclick = () => {
  if (done())
    download(
      new Blob([JSON.stringify(sealBook(trophies, invites, foxWin), null, 2)], {
        type: "application/json",
      }),
      "kitsunebi-witnesses.json",
    );
};
$("print").onclick = async () => {
  if (!done()) return;
  const btn = $("print");
  btn.disabled = true;
  try {
    const im = document.querySelector(".scene img");
    await im.decode();
    const c = document.createElement("canvas");
    c.width = 1000;
    c.height = 680;
    const g = c.getContext("2d");
    g.fillStyle = "#faf4df";
    g.fillRect(0, 0, 1000, 680);
    g.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight, 20, 18, 960, 528);
    g.fillStyle = "#354369";
    g.font = "bold 38px Georgia";
    g.fillText(
      foxWin ? "Mirror Kitsune’s foxfire charm" : "Koko’s moon-paw seal",
      34,
      600,
    );
    g.font = "22px Georgia";
    g.fillText(
      "Kitsunebi Promise Shrine · Three wishes and four witnessed schedules",
      34,
      642,
    );
    const blob = await new Promise((ok) => c.toBlob(ok));
    if (!blob) throw Error();
    download(blob, "kitsunebi-moon-paw.png");
    $("print-note").textContent = "Your illustrated seal is ready.";
  } catch {
    $("print-note").textContent =
      "The shrine artwork could not load. Try printing the seal again.";
  } finally {
    btn.disabled = false;
  }
};
function lab() {
  const row = checks.find(
    (r) =>
      String(r.seal) === $("seal").value &&
      String(r.blinks) === $("blinks").value &&
      r.duty === $("duty").value,
  );
  $("checks").textContent =
    "At most one coin · " +
    (row.safe.pass ? "holds" : "violated") +
    " | Eventually collect · " +
    (row.live.pass ? "holds" : "violated");
  const part = row[$("which").value];
  list(
    $("trace"),
    part.trace
      .slice(0, revealed)
      .map(
        (s) =>
          s.action +
          " · " +
          s.coins +
          " issued · window " +
          (s.gate ? "open" : "closed") +
          " · " +
          (s.picked ? "collected" : "waiting"),
      ),
  );
  $("loop").textContent = part.pass
    ? "TLC found no violation in this model."
    : revealed < part.trace.length
      ? "Reveal the model checker’s counterexample."
      : part.loop
        ? "Return to state " + part.loop + " and repeat forever."
        : "This finite sequence already violates the promise.";
  $("step").disabled = part.pass || revealed >= part.trace.length;
}
function piDesk() {
  const r = piRows.find(
    (v) => v.mode === $("p-mode").value && v.policy === $("p-rule").value,
  );
  $("p-before").textContent = "Read " + r.pair.before.join(", ") + " coins";
  $("p-pair").textContent = r.pair.coins + " issued";
  $("p-restart").textContent = r.restart.coins + " in ledger";
  $("p-note").textContent =
    r.pair.replies.map((x) => x.text).join(" / ") +
    " After restart: " +
    r.restart.replies[0].text;
}
async function archive(name) {
  const res = await fetch("examples/kitsunebi/" + name);
  if (!res.ok) throw Error();
  return res.json();
}
for (const id of ["seal", "blinks", "duty", "which"])
  $(id).onchange = () => {
    revealed = 0;
    lab();
  };
$("step").onclick = () => {
  revealed++;
  lab();
};
for (const id of ["p-mode", "p-rule"]) $(id).onchange = piDesk;
save();
draw();
archive("results.json")
  .then((rows) => {
    checks = rows;
    lab();
    for (const id of ["seal", "blinks", "duty", "which"])
      $(id).disabled = false;
  })
  .catch(() => {
    $("checks").textContent =
      "The recorded checks could not load. Download the specification and Python runner to reproduce them.";
  });
archive("invite-checks.json")
  .then((rows) => {
    inviteRows = rows;
  })
  .catch(() => {});
archive("pi-coins.json")
  .then((rows) => {
    piRows = rows;
    piDesk();
    $("p-rule").disabled = $("p-mode").disabled = false;
  })
  .catch(() => {
    $("p-note").textContent =
      "The Pi recordings could not load. The coin program is available below.";
  });
