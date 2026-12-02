import {
  docks,
  names,
  replay,
  validRoom,
  verifiedDock,
  policyOK,
  required,
  tasks,
  unload,
  regatta,
  ticket,
  parcels,
} from "./examples/bunko.mjs";
const $ = (id) => document.getElementById(id),
  store = "miko-bunko-v1",
  pin = "miko-bunko-heron-v1";
let saved;
try {
  saved = JSON.parse(localStorage.getItem(store));
} catch {}
const books = [0, 1, 2].map((i) =>
    replay(i, saved?.books?.[i]) ? saved.books[i] : [],
  ),
  proofs = [];
for (const i of [0, 1, 2]) {
  if (!validRoom(i, saved?.proofs?.[i])) break;
  proofs.push(saved.proofs[i]);
}
let crown =
  proofs.length === 3 && verifiedDock(saved?.crown) ? saved.crown : null;
let room =
  Number.isInteger(saved?.room) &&
  saved.room >= 0 &&
  saved.room <= proofs.length
    ? saved.room
    : 0;
let rule = policyOK(saved?.rule) ? saved.rule : { label: false, stub: false },
  tape = [],
  old = null,
  raced = false,
  storageOK = true;
try {
  if (saved?.tape && unload(rule, saved.tape)) {
    tape = saved.tape;
    raced = !!saved.raced;
  }
  if (saved?.old && unload(saved.old.rule, saved.old.tape).errors.length)
    old = saved.old;
} catch {}
function persist() {
  try {
    localStorage.setItem(
      store,
      JSON.stringify({ room, books, proofs, crown, rule, tape, raced, old }),
    );
    if (crown) localStorage.setItem(pin, "true");
  } catch {
    storageOK = false;
  }
}
const captions = [
  "Where is my pickup?",
  "A page Koko has seen before",
  "Keep the right bookmark",
];
const lessons = [
  "Read-your-writes means Koko can see her own edit or a later one. Stamp Maple, then see whether West can keep that promise.",
  "Monotonic reads keep Koko from going back to an older page in the same book. She wrote Maple on page 2, then saw Lotus on page 3. Which receipt does West need?",
  "A checkpoint saves a running case. Resume Koko’s pickup request with its bookmark. Then try a different book and a different guest to learn where that bookmark applies.",
];
const ends = [
  "West now serves Maple from its own shelf. You caught an older page and fixed the copy.",
  "Maple Tanuki gives you a leaf bookmark. A lower bound kept Koko from going backward. Only the station showed the unseen Pine edit.",
  "Otter Librarian gives you a book charm. Koko recovered her pickup minimum. Her ribbon book and Michi’s new thread each started with their own history.",
];
const textList = (el, items) =>
  el.replaceChildren(
    ...items.map((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      return li;
    }),
  );
const stepName = {
  write: "Stamp Maple",
  other: "Another clerk adds Pine",
  read: "Read shelf",
  forward: "Forward lookup",
  copy: "Deliver next page",
  walk: "Walk to",
  book: "Open book",
  guest: "Open thread",
  own: "Carry write receipt",
  seen: "Keep highest read",
  pack: "Pack checkpoint",
  handoff: "Change clerks",
  restore: "Restore checkpoint",
};
function draw() {
  document.querySelectorAll("[data-room]").forEach((b, i) => {
    b.disabled = i > proofs.length;
    if (i === room) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  $("walk").hidden = room === 3;
  $("freight").hidden = room !== 3;
  $("ports").hidden = room === 3;
  $("cat").hidden = room === 3;
  $("gifts").textContent =
    (crown ? "Moon Heron bookmark earned · " : "") +
    "Spirit bookmarks " +
    [proofs[1], proofs[2], crown].filter(Boolean).length +
    " / 3" +
    (storageOK ? "" : " · Progress lasts for this visit");
  [...$("collection").children].forEach((b, i) => {
    const won = !![proofs[1], proofs[2], crown][i];
    b.classList.toggle("earned", won);
    b.setAttribute(
      "aria-label",
      b.textContent + (won ? " · Earned" : " · Locked"),
    );
  });
  $("souvenir").hidden = !crown;
  $("save").disabled = !raced;
  if (room === 3) {
    drawDock();
    return;
  }
  const s = replay(room, books[room]),
    done = s.progress === tasks[room].length;
  $("title").textContent = captions[room];
  $("why").textContent = lessons[room];
  $("grade").textContent = [
    "Koko’s first errand",
    "Floor 1 · Maple Tanuki",
    "Floor 2 · Otter Librarian",
  ][room];
  $("portrait").className = "medal " + (room === 1 ? "tanuki" : "");
  $("hint").textContent = done ? ends[room] : tasks[room][s.progress];
  if (
    !done &&
    ((room === 0 && s.progress < 3 && s.shelves.west.route.length === 2) ||
      (room === 1 && s.progress < 4 && s.shelves.station.route.length === 4) ||
      (room === 2 && s.progress < 3 && s.restored))
  )
    $("hint").textContent =
      "That change happened before you recorded the earlier observation. Restart this crossing to compare both outcomes.";
  const full = books[room].length >= 100;
  if (full && !done)
    $("hint").textContent =
      "The action journal is full. Restart this crossing for a fresh page.";
  $("cat").style.left = { west: "17%", station: "50%", east: "83%" }[s.dock];
  document.querySelectorAll("[data-dock],[data-walk]").forEach((b) => {
    b.disabled = full;
    b.setAttribute(
      "aria-pressed",
      String((b.dataset.dock ?? b.dataset.walk) === s.dock),
    );
  });
  $("buttons").disabled = full;
  $("location").textContent = "At " + names[s.dock];
  $("caption").textContent =
    names[s.book] + " book · latest page on each shelf";
  $("shelves").replaceChildren(
    ...docks.map((d) => {
      const tr = document.createElement("tr");
      tr.dataset.here = String(d === s.dock);
      for (const value of [
        names[d],
        s.shelves[d][s.book].length,
        s.shelves[d][s.book].at(-1),
      ]) {
        const td = document.createElement("td");
        td.textContent = value;
        tr.append(td);
      }
      return tr;
    }),
  );
  $("own").checked = s.own;
  $("seen").checked = s.seen;
  $("own").disabled = room === 2;
  $("seen").disabled = room === 2;
  $("seen").parentElement.hidden = room === 0;
  $("write").hidden = room !== 0;
  $("write").disabled =
    s.dock !== "station" || s.shelves.station.route.length > 1;
  $("other").hidden = room !== 1;
  $("other").disabled = s.shelves.station.route.length >= 4;
  $("copy").disabled =
    s.dock === "station" ||
    s.shelves[s.dock][s.book].length >= s.shelves.station[s.book].length;
  $("copy").hidden = room !== 0;
  $("forward").disabled = s.receipt?.status !== "pending";
  $("handoff").hidden = room !== 2;
  $("guest").value = s.guest;
  $("book").value = s.book;
  $("pack").disabled = s.guest !== "koko" || s.handoff || !!s.checkpoint;
  $("switch-clerk").disabled = s.guest !== "koko" || !s.checkpoint || s.handoff;
  $("restore").disabled = s.guest !== "koko" || !s.handoff || s.restored;
  $("bookmark").textContent = names[s.guest] + "’s bookmark · " + names[s.book];
  $("minimum").textContent =
    "Minimum page " +
    required(s) +
    " · Last write " +
    s.sessions[s.guest].wrote[s.book] +
    " · Highest read " +
    s.sessions[s.guest].saw[s.book];
  const r = s.receipt;
  $("receipt").textContent = r
    ? r.status === "pending"
      ? "Pending · " + names[r.source] + " has " + r.rev + " and needs " + r.min
      : "Served · " +
        r.value +
        " from " +
        names[r.source] +
        " page " +
        r.rev +
        " · requested minimum " +
        r.min
    : "No tool receipt for this selection.";
  $("news").textContent = s.note;
  $("cost").textContent =
    "Lookup cost " +
    s.cost +
    " ticks. Checking a shelf costs 1. Forwarding a pending lookup adds 3. Walking and copying are free in this toy.";
  textList(
    $("journal"),
    s.observations.map(
      ([v, a]) =>
        stepName[v] + (a === null ? "" : " · " + (names[a] ?? String(a))),
    ),
  );
  $("reset").disabled = false;
  $("next").hidden = room >= proofs.length;
  $("next").textContent =
    "Visit " + ["Maple Tanuki", "Otter Librarian", "Moon Heron"][room] + " →";
}
function move(v, a = null) {
  if (room === 3) return;
  const ev = [...books[room], [v, a]],
    s = replay(room, ev);
  if (!s) return;
  books[room] = ev;
  if (proofs.length === room && s.progress === tasks[room].length)
    proofs.push(structuredClone(ev));
  persist();
  draw();
}
function visit(i) {
  if (i > proofs.length) return;
  room = i;
  persist();
  draw();
}
document
  .querySelectorAll("[data-room]")
  .forEach((b) => (b.onclick = () => visit(Number(b.dataset.room))));
for (const b of document.querySelectorAll("[data-dock],[data-walk]")) {
  b.onclick = () => move("walk", b.dataset.dock ?? b.dataset.walk);
  b.onkeydown = (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const i = docks.indexOf(b.dataset.dock ?? b.dataset.walk),
      dest =
        docks[Math.max(0, Math.min(2, i + (e.key === "ArrowRight" ? 1 : -1)))];
    move("walk", dest);
    document
      .querySelector(
        "[data-" + (b.dataset.dock ? "dock" : "walk") + '="' + dest + '"]',
      )
      .focus();
  };
}
for (const k of [
  "write",
  "read",
  "copy",
  "forward",
  "other",
  "pack",
  "restore",
])
  $(k).onclick = () => move(k);
$("switch-clerk").onclick = () => move("handoff");
for (const k of ["own", "seen"]) $(k).onchange = () => move(k, $(k).checked);
for (const k of ["guest", "book"]) $(k).onchange = () => move(k, $(k).value);
$("next").onclick = () => visit(room + 1);
$("reset").onclick = () => {
  books[room] = [];
  persist();
  draw();
};
const parcelNames = (ids) =>
  ids.map((k) => parcels[k].name).join(", ") || "Empty";
function dockProof() {
  return old ? { oldRule: old.rule, oldTape: old.tape, rule, tape } : null;
}
function drawDock() {
  $("label-wire").checked = rule.label;
  $("stub-wire").checked = rule.stub;
  const run = unload(rule, tape),
    f = run.frames.at(-1);
  $("visible").textContent = parcelNames(run.visible);
  $("queue").textContent = parcelNames(run.pending);
  $("packet-news").textContent = !f
    ? "A fresh delivery tape is open."
    : "Received " +
      parcels[f.arrived].name +
      ". " +
      (f.released.length
        ? "Published " + parcelNames(f.released) + "."
        : "No new page published.") +
      (run.errors.length
        ? " Published before a dependency: " + parcelNames(run.errors) + "."
        : "");
  $("dock-hint").textContent = !old
    ? "Deliver the stub first with the checks off. Which reference is missing?"
    : !rule.label || !rule.stub
      ? "A page appeared before its source. Wire both dependency checks. Changing the rules starts a new tape."
      : "Deliver stub, label, a duplicate label, then the independent poem. Finally deliver the route and watch the waiting pages open. Test all arrival orders.";
  document
    .querySelectorAll("[data-packet]")
    .forEach((b) => (b.disabled = tape.length >= 20));
  $("score").textContent = "";
  $("race-report").hidden = !raced;
  $("award").hidden = !raced;
  if (raced) {
    const rows = regatta(rule);
    $("score").textContent =
      rows.filter((x) => !x.errors.length).length +
      " / 24 orders respected all dependencies.";
    textList(
      $("list"),
      rows.map(
        (x) =>
          parcelNames(x.order) +
          " · " +
          (x.errors.length ? "early: " + parcelNames(x.errors) : "all clear"),
      ),
    );
  }
}
for (const k of ["label", "stub"])
  $(k + "-wire").onchange = () => {
    rule = { ...rule, [k]: $(k + "-wire").checked };
    tape = [];
    raced = false;
    $("award-news").textContent = "";
    persist();
    draw();
  };
document.querySelectorAll("[data-packet]").forEach(
  (b) =>
    (b.onclick = () => {
      if (tape.length >= 20) return;
      tape = [...tape, b.dataset.packet];
      raced = false;
      const r = unload(rule, tape);
      if (r.errors.length) old = { rule: { ...rule }, tape: [...tape] };
      $("award-news").textContent = "";
      persist();
      draw();
    }),
);
$("clear-tape").onclick = () => {
  tape = [];
  raced = false;
  $("award-news").textContent = "";
  persist();
  draw();
};
$("race").onclick = () => {
  raced = true;
  persist();
  draw();
};
$("award").onclick = () => {
  if (verifiedDock(dockProof())) {
    crown = structuredClone(dockProof());
    persist();
    draw();
    $("award-news").textContent =
      "Moon Heron stamps your collection. Every arrival order passed.";
  } else
    $("award-news").textContent =
      "Show an early failure, then a safe tape with a duplicate, an independent poem visible while freight waits, and all four pages released.";
};
function download(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("save").onclick = () => {
  if (raced)
    download(
      new Blob([JSON.stringify(ticket(rule, tape, proofs, crown), null, 2)], {
        type: "application/json",
      }),
      "bunko-shift.json",
    );
};
$("souvenir").onclick = async () => {
  if (!crown) return;
  const b = $("souvenir");
  b.disabled = true;
  try {
    const img = new Image();
    img.src = "assets/bunko-bookmarks.webp";
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 520;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff6df";
    ctx.fillRect(0, 0, 1080, 520);
    ctx.fillStyle = "#254e55";
    ctx.font = "bold 38px Georgia";
    ctx.fillText("Koko’s canal bookmark collection", 36, 60);
    ctx.drawImage(img, 36, 90, 1008, 336);
    ctx.font = "22px Georgia";
    ctx.fillText("Otter Librarian", 60, 467);
    ctx.fillText("Maple Tanuki", 410, 467);
    ctx.fillText("Moon Heron", 750, 467);
    const blob = await new Promise((ok) => canvas.toBlob(ok));
    if (!blob) throw Error();
    download(blob, "bunko-bookmarks.png");
    $("souvenir-note").textContent = "Your three bookmarks are ready.";
  } catch {
    $("souvenir-note").textContent = "The artwork could not load. Try again.";
  } finally {
    b.disabled = false;
  }
};
let archive = null;
function graph() {
  if (!archive) return;
  const r = archive[Number($("mode").value)],
    m = r.resumed.state;
  $("native").textContent =
    "Resumed answer: " +
    m.answer +
    " · " +
    (m.source === "boat" ? "West boat" : "Station") +
    " · minimum page " +
    m.minimum +
    ".";
  textList($("graph-flow"), [
    "Process one writes Maple. Station has " +
      r.write.primary_rows +
      " rows; West has " +
      r.write.boat_rows +
      ".",
    "The thread pauses before " +
      r.write.next[0] +
      ". Saved minimum " +
      r.write.state.minimum +
      ".",
    "Process two resumes the same thread. " +
      m.source +
      " serves " +
      m.answer +
      ". Station still has " +
      r.resumed.primary_rows +
      " rows.",
  ]);
}
$("mode").onchange = graph;
draw();
fetch("examples/bunko-graph.json")
  .then((r) => {
    if (!r.ok) throw Error();
    return r.json();
  })
  .then((v) => {
    archive = v;
    graph();
  })
  .catch(() => {
    $("native").textContent =
      "The recording could not load. Download the thread program below to reproduce both runs.";
  });
