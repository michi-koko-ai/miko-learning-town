import {
  directions,
  tea,
  bakery,
  label,
  replay,
  validSeal,
  fleet,
  cases,
  modes,
} from "./examples/komichi.mjs";
const $ = (id) => document.getElementById(id);
const roomNames = [
  "One step to tea",
  "Paper Sparrow’s wafer run",
  "Bridge Kappa’s festival bell",
  "Teach the night courier",
];
const purposes = [
  "Your goal is to deliver the wafers. Drawing East predicts an arrival. Walking East gives the tool a chance to confirm it.",
  "The sparrow accepts a paper itinerary and a signed delivery. Draw the whole route from the bakery to the tea house. Then carry the same box there. Which action earns a stamp?",
  "The kappa raises a bridge during the festival. Your saved map still describes the old river. Compare the same move before and after the bell, then teach the paper cat the new crossing.",
];
const key = "miko-komichi-v1",
  rewardKey = "miko-komichi-moon-v1";
let saved;
try {
  saved = JSON.parse(localStorage.getItem(key));
} catch {}
const history = [0, 1, 2].map((i) =>
  replay(i, saved?.history?.[i]) ? saved.history[i] : [],
);
const seals = [0, 1, 2].map((i) =>
  validSeal(i, saved?.seals?.[i]) ? saved.seals[i] : null,
);
const firstWalk = replay(0, saved?.induction);
let induction = firstWalk?.delivered && firstWalk.ink ? saved.induction : null;
function available(i) {
  return (
    i === 0 ||
    Boolean(induction && (i === 1 || (seals[0] && (i === 2 || seals[1]))))
  );
}
let room =
  Number.isInteger(saved?.room) &&
  saved.room >= 0 &&
  saved.room <= 3 &&
  available(saved.room)
    ? saved.room
    : 0;
let mode = "paper",
  runs = null,
  worker = null,
  ticket = null;
let staySaved = true;
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ history, seals, induction, room }),
    );
    if (seals.every(Boolean)) localStorage.setItem(rewardKey, "true");
  } catch {
    staySaved = false;
  }
}
function paint(target, real, paper, east) {
  const tiles = Array.from({ length: 35 }, (_, i) => {
    const cell = document.createElement("div"),
      isRiver = Math.floor(i / 7) === 2;
    cell.className =
      "tile" +
      (isRiver
        ? i % 7 === 0 || (east && i % 7 === 5)
          ? " bridge"
          : " water"
        : "");
    if ([1, 7, 11, 21, 24, 30, 34].includes(i)) cell.classList.add("grass");
    const name = document.createElement("span");
    name.className = "coord";
    name.textContent = label(i);
    cell.append(name);
    if (i === tea || i === bakery) {
      const place = document.createElement("span");
      place.className = "landmark";
      place.textContent = i === tea ? "🫖" : "🥮";
      cell.append(place);
    }
    if (i === real) {
      const cat = document.createElement("span");
      cat.className = "pawn";
      cat.setAttribute("role", "img");
      cat.setAttribute("aria-label", "Koko");
      cell.append(cat);
    }
    if (i === paper) {
      const mark = document.createElement("span");
      mark.className = "prediction";
      mark.textContent = "◇";
      mark.setAttribute("aria-label", "paper cat");
      cell.append(mark);
    }
    return cell;
  });
  target.replaceChildren(...tiles);
}
function guide(st) {
  if (st.delivered) {
    if (room < 2 && !st.ink)
      return "Koko delivered the box. Replay this crossing and draw the paper route before the real delivery so you can compare the two.";
    if (room === 2 && !st.confirmed)
      return "Koko delivered. Replay and test the refreshed pencil prediction at F4 before finishing the trip.";
    return [
      "Both cats reached G1. Only Koko brought a real receipt. The sparrow has another box for you.",
      "Paper Sparrow gives you a folded feather. The kappa wants to change the river next.",
      "Bridge Kappa gives you a reed bell. Carry this repair rule into the night shift.",
    ][room];
  }
  if (history[room].length >= 120)
    return "The 120-move journal is full. Replay this crossing for a fresh page.";
  if (room === 0)
    return st.ink
      ? "The paper cat is at tea, but the box still needs a signature. Choose Walk and reach G1."
      : "Choose Draw and move East from F1 to G1. Compare the two markers.";
  if (room === 1)
    return st.ink
      ? "Your paper itinerary is complete. Choose Walk and guide Koko to G1."
      : "Draw a path from D5 to G1 through the east bridge at F3. One route is North, East, East, North, North, North, East.";
  if (!st.before)
    return "Choose Walk. At F4, try North against the closed bridge. A blocked move still teaches the runtime something.";
  if (!st.turned)
    return "Ring the bridge bell to open the east crossing. What does the old map predict?";
  if (!st.stale)
    return "Choose Draw, then North from F4. The pencil still remembers the closed bridge. Refold the map to put the pencil back at F4 if needed.";
  if (!st.crossed)
    return "Choose Walk and try North from F4. Compare F3 on the receipt with F4 on the old map.";
  if (!st.confirmed)
    return "Refold the map. Choose Draw and try North from F4 again. See what changed after the real crossing.";
  return "The pencil now predicts F3. Choose Walk. From F3 go North, North, East to the tea house.";
}
function mark(st) {
  const evidence = { events: history[room].map((e) => [...e]) };
  if (room === 0 && st.delivered && st.ink) induction = evidence.events;
  if (room > 0 && !seals[room - 1] && validSeal(room - 1, evidence))
    seals[room - 1] = evidence;
}
function draw() {
  document.querySelectorAll("[data-room]").forEach((button, i) => {
    button.disabled = !available(i);
    if (i === room) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
  $("walking").hidden = room === 3;
  $("dispatcher").hidden = room !== 3;
  $("badges").textContent =
    (seals.every(Boolean) ? "☾ Moon Courier pin earned · " : "") +
    "Spirit gifts " +
    seals.filter(Boolean).length +
    " / 3" +
    (staySaved ? "" : " · Progress lasts for this visit");
  if (room === 3) return;
  const st = replay(room, history[room]);
  $("rank").textContent = [
    "Practice with Michi",
    "Floor 1 · Paper Sparrow",
    "Floor 2 · Bridge Kappa",
  ][room];
  $("spirit").style.backgroundPosition =
    (room === 2 ? "center" : "left") + " center";
  $("room-title").textContent = roomNames[room];
  $("purpose").textContent = purposes[room];
  $("hint").textContent = guide(st);
  $("controls").disabled = st.delivered || history[room].length >= 120;
  $("reset").disabled = false;
  $("paper").setAttribute("aria-pressed", String(mode === "paper"));
  $("real").setAttribute("aria-pressed", String(mode === "real"));
  $("bell").hidden = room !== 2;
  $("bell").disabled = !st.before || st.turned;
  $("positions").textContent =
    "Koko " +
    label(st.real) +
    " · Paper " +
    label(st.paper) +
    " · Real deliveries " +
    Number(st.delivered);
  paint($("board"), st.real, st.paper, st.east);
  const e = st.latest;
  if (e && Number.isInteger(e.action)) {
    const name = directions[e.action],
      isReal = e.kind === "real";
    $("last").textContent = isReal
      ? "Walk receipt · " +
        label(e.from) +
        " → " +
        label(e.actual) +
        (e.reward
          ? " · Signed by the tea house."
          : e.from === e.actual
            ? " · Blocked."
            : " · Box still travelling.")
      : "Pencil prediction · " +
        label(e.from) +
        " → " +
        label(e.actual) +
        " · No box moved.";
    $("r-model").textContent =
      "Propose " + name + " from " + label(e.from) + ".";
    $("r-harness").textContent =
      "Check " +
      name +
      " and dispatch " +
      (isReal ? "the walking tool." : "the paper lookup.");
    $("r-tool").textContent =
      (isReal ? "The walking tool returns " : "The paper lookup predicts ") +
      label(e.actual) +
      ".";
    $("r-runtime").textContent = isReal
      ? e.reward
        ? "Record one physical delivery and finish."
        : "Save the observation for the next turn."
      : "Keep Koko at " + label(st.real) + ". No physical delivery receipt.";
  } else {
    $("last").textContent =
      e?.kind === "bell"
        ? "The festival bell rings. The bridge is open. The pencil still has yesterday’s map."
        : e?.kind === "fold"
          ? "Pencil returned to " + label(st.paper) + "."
          : "";
    [
      "Propose one direction to move the box.",
      "Check the direction, then dispatch the selected tool.",
      "Draw reads the saved map. Walk uses today’s crossing.",
      "Save the physical result. Finish when the tea house signs.",
    ].forEach(
      (s, i) =>
        ($(["r-model", "r-harness", "r-tool", "r-runtime"][i]).textContent = s),
    );
  }
  $("next").hidden = !(st.delivered && available(room + 1));
  $("next").textContent =
    "Visit " +
    ["Paper Sparrow", "Bridge Kappa", "Moon Cartographer"][room] +
    " →";
}
function move(kind, a = null) {
  const updated = [...history[room], [kind, a]],
    st = replay(room, updated);
  if (!st) return;
  history[room] = updated;
  mark(st);
  save();
  draw();
}
function visit(i) {
  if (!available(i)) return;
  room = i;
  mode = i === 2 ? "real" : "paper";
  save();
  draw();
}
document
  .querySelectorAll("[data-room]")
  .forEach((b) => (b.onclick = () => visit(Number(b.dataset.room))));
$("next").onclick = () => visit(room + 1);
$("paper").onclick = () => {
  mode = "paper";
  draw();
};
$("real").onclick = () => {
  mode = "real";
  draw();
};
document
  .querySelectorAll("[data-dir]")
  .forEach((b) => (b.onclick = () => move(mode, Number(b.dataset.dir))));
$("board").onkeydown = (e) => {
  const i = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].indexOf(e.key);
  if (i >= 0) {
    e.preventDefault();
    move(mode, i);
  }
};
$("reset").onclick = () => {
  history[room] = [];
  mode = room === 2 ? "real" : "paper";
  save();
  draw();
};
$("fold").onclick = () => move("fold");
$("bell").onclick = () => move("bell");
draw();
const option = (value, text) => new Option(text, String(value));
function audit() {
  const c = Number($("guest").value),
    t = Number($("receipt").value),
    e = runs[c].log[t];
  paint($("log-map"), e.actual, e.predicted, cases[c].live);
  $("audit").textContent =
    runs[c].name +
    " · From " +
    label(e.from) +
    ", " +
    directions[e.action] +
    ". Saved map predicted " +
    label(e.predicted) +
    ". Walking tool returned " +
    label(e.actual) +
    ". " +
    (e.delivered ? "The tea house signed." : "No signature on this move.");
  $("claim-result").textContent = "";
}
function selectGuest() {
  const log = runs[Number($("guest").value)].log;
  $("receipt").replaceChildren(
    ...log.map((e, i) =>
      option(
        i,
        i +
          1 +
          " · " +
          label(e.from) +
          " " +
          directions[e.action] +
          (e.actual !== e.predicted ? " · mismatch" : ""),
      ),
    ),
  );
  audit();
}
function invalidate() {
  worker?.terminate();
  worker = null;
  ticket = null;
  $("results").replaceChildren();
  $("download").hidden = true;
  $("lab-note").textContent = "";
}
for (const key of ["probe", "repair"])
  $(key).onchange = () => {
    runs = null;
    $("review").hidden = true;
    $("service").textContent = "Rule changed. Send the couriers again.";
    invalidate();
  };
$("dispatch").onclick = () => {
  const p = $("probe").checked,
    r = $("repair").checked;
  runs = fleet(p, r);
  $("service").textContent =
    runs.filter((j) => j.served).length +
    " / 7 guests served. Four practice routes and three new pickups. Pick a guest, then find a receipt where the saved map was wrong.";
  $("guest").replaceChildren(
    ...runs.map((j, i) =>
      option(
        i,
        j.name +
          " · " +
          (j.served ? "delivered" : "missed") +
          " in " +
          j.calls +
          " / " +
          cases[i].budget,
      ),
    ),
  );
  $("review").hidden = false;
  selectGuest();
};
$("guest").onchange = selectGuest;
$("receipt").onchange = audit;
$("claim").onclick = () => {
  const proof = {
    probe: $("probe").checked,
    repair: $("repair").checked,
    caseIndex: Number($("guest").value),
    receiptIndex: Number($("receipt").value),
  };
  if (validSeal(2, proof)) {
    seals[2] = proof;
    save();
    draw();
    $("claim-result").textContent =
      "Moon Cartographer awards the Moon Courier pin. You delivered for every guest and found the exact move that changed the plan.";
  } else
    $("claim-result").textContent = runs.every((j) => j.served)
      ? "Both positions agree on this receipt. Pick a move marked mismatch."
      : "Some guests missed their deadline. Inspect a failed route and repair your rule.";
};
let arithmetic = 0,
  delivered = 0,
  prior = 0,
  last = 0;
$("backup").onclick = () => {
  if (arithmetic === 3) {
    arithmetic = 0;
    prior = last = delivered = 0;
    $("math").textContent =
      "All scores and the real delivery count start at zero.";
  } else if (arithmetic === 0) {
    $("math").textContent =
      "Real E1 → F1 gives reward 0. The next score is still zero, so E1 East stays 0. Real deliveries 0.";
    arithmetic++;
  } else if (arithmetic === 1) {
    last += 0.3 * (1 - last);
    delivered++;
    $("math").textContent =
      "Real F1 → G1 gives reward 1. F1 East becomes 0 + 0.30 × (1 − 0) = " +
      last.toFixed(2) +
      ". Real deliveries " +
      delivered +
      ".";
    arithmetic++;
  } else {
    const target = 0.95 * last;
    prior += 0.3 * (target - prior);
    $("math").textContent =
      "Paper E1 → F1 uses the saved move. Target = 0.95 × 0.30 = " +
      target.toFixed(3) +
      ". E1 East becomes " +
      prior.toFixed(4) +
      ". Real deliveries " +
      delivered +
      ".";
    arithmetic++;
  }
  $("backup").textContent = [
    "Walk E1 → F1",
    "Walk F1 → G1",
    "Rehearse E1 → F1",
    "Reset the example",
  ][arithmetic];
};
$("lab").oninput = invalidate;
$("lab").onsubmit = (e) => {
  e.preventDefault();
  invalidate();
  const options = {
    change: $("change").value,
    seed: $("seed").valueAsNumber,
    backups: Number($("backups").value),
    bonus: Number($("bonus").value),
  };
  const probe = $("probe").checked,
    repair = $("repair").checked;
  const fail = () => {
    invalidate();
    $("lab-note").textContent =
      "The experiment could not load. Retry the run, or use the downloadable Python program.";
  };
  try {
    worker = new Worker(new URL("./komichi-lab.mjs", import.meta.url), {
      type: "module",
    });
    worker.onerror = fail;
    worker.onmessage = (e) => {
      const race = e.data;
      worker.terminate();
      worker = null;
      ticket = {
        version: 1,
        options,
        probe,
        repair,
        fleet: fleet(probe, repair),
        race,
      };
      const table = document.createElement("table");
      table.createCaption().textContent =
        "Deliveries are counted only on physical moves.";
      const head = table.createTHead().insertRow();
      for (const title of [
        "Learner",
        "First 800",
        "Final 800",
        "First new crossing¹",
        "Rehearsals",
      ]) {
        const th = document.createElement("th");
        th.scope = "col";
        th.textContent = title;
        head.append(th);
      }
      const body = table.createTBody();
      for (const [id, v] of Object.entries(race)) {
        const tr = body.insertRow();
        [modes[id], v.before, v.after, v.first_use ?? "—", v.planning].forEach(
          (s) => (tr.insertCell().textContent = s),
        );
      }
      $("results").replaceChildren(table);
      $("lab-note").textContent =
        "¹ Real moves after the switch. A dash means no use recorded or no bridge opening in this schedule.";
      $("download").hidden = false;
    };
    $("lab-note").textContent =
      "Walking five couriers through 1,600 moves each…";
    worker.postMessage(options);
  } catch {
    fail();
  }
};
$("download").onclick = () => {
  if (!ticket) return;
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(ticket, null, 2)], { type: "application/json" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "komichi-shift.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
