const $ = (s) => document.querySelector(s);
const names = ["Red Bakery", "Green Tea House", "Yellow Inn", "Blue Pier"];
const letters = ["R", "G", "Y", "B"],
  colors = ["#f5b6a6", "#b8dfac", "#f6db8f", "#b3d7ec"];
const actionKeys = ["south", "north", "east", "west", "board", "alight"];
const drivers = ["Beeline", "Nearest open road", "Street planner"];
const chapters = [
  [
    "Platform",
    "Beginner · Observe and act",
    "Meet Koko at Red Bakery",
    "Michi is one block east of Koko. Look at the Board light, drive to her square, then ring the boarding bell.",
  ],
  [
    "Stone wall",
    "Apprentice · Plan a detour",
    "Find the gap in the wall",
    "Koko is aboard and wants Green Tea House. A stone wall blocks the direct road east. Try a direction, read what changed and take her to the green stop.",
  ],
  [
    "Twin tickets",
    "Intermediate · Check the goal",
    "Two tickets, one open door",
    "The twin-tailed inspector lends you two copies of this stop. Try the same Alight action with each ticket. Then wire the door rule for two new orders.",
  ],
  [
    "Driver trials",
    "Advanced · Compare policies",
    "Race three drivers around the same wall",
    "Give each driver the same bus, passenger and 18-turn clock. Step through its decisions or run it to the end. Inspect where its local rule takes Koko.",
  ],
  [
    "Night timetable",
    "Expert · Evaluate coverage",
    "Beat the last-bus inspector",
    "Set a driver and a turn limit for every possible starting order. Earn the night stamp with a timetable that serves all 300 orders at the smallest sufficient limit.",
  ],
];
const key = "miko-nekomata-v1";
let old;
try {
  old = JSON.parse(localStorage.getItem(key));
} catch {}
const seals = new Set(
  (Array.isArray(old?.seals) ? old.seals : []).filter(
    (n) => Number.isInteger(n) && chapters[n],
  ),
);
const saved =
  Number.isInteger(old?.stage) && chapters[old.stage] ? old.stage : 0;
let stage =
  location.hash === "#inspector" && saved < 3
    ? 3
    : location.hash === "#platform" && saved >= 3
      ? 0
      : saved;
let data, run, animation;
const opt = (v, range, otherwise) => (range.includes(v) ? v : otherwise);
const number = (v, max, fallback) =>
  Number.isInteger(v) && v >= 0 && v <= max ? v : fallback;
function fresh() {
  const mode = stage === 0 ? "platform" : stage === 2 ? "twin" : "gate";
  return {
    s: data.setups[mode],
    turns: 0,
    points: 0,
    feedback: "",
    finished: false,
    probes: [],
    rule: false,
    driver: 0,
    tried: [],
    cursor: 0,
    completed: false,
    budget: 12,
    audit: false,
  };
}
function restore() {
  run = fresh();
  const s = old?.run;
  if (!s || old.stage !== stage) return;
  run.s = number(s.s, 499, run.s);
  run.turns = number(s.turns, 100000, 0);
  run.points = Number.isFinite(s.points) ? s.points : 0;
  run.feedback = typeof s.feedback === "string" ? s.feedback : "";
  run.finished = seals.has(stage) && s.finished === true;
  run.probes = [
    ...new Set(
      (Array.isArray(s.probes) ? s.probes : []).filter((v) =>
        [0, 1].includes(v),
      ),
    ),
  ];
  run.rule = s.rule === true;
  run.tried = [
    ...new Set(
      (Array.isArray(s.tried) ? s.tried : []).filter((v) =>
        [0, 1, 2].includes(v),
      ),
    ),
  ];
  run.driver = opt(s.driver, [0, 1, 2], 0);
  run.cursor = number(s.cursor, 24, 0);
  run.completed = s.completed === true;
  run.budget = opt(s.budget, [12, 17, 18, 24], 12);
  run.audit = s.audit === true;
}
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ stage, seals: [...seals], run }),
    );
  } catch {}
}
function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function button(parent, title, op, callback, cls) {
  const b = el("button", title, cls);
  b.type = "button";
  b.dataset.act = op;
  b.addEventListener("click", callback);
  parent.append(b);
  return b;
}
function note(text) {
  run.feedback = text;
  save();
  render();
}
function earn(text) {
  run.finished = true;
  seals.add(stage);
  note(text);
}
function cancel() {
  clearInterval(animation);
  animation = undefined;
}
function go(index) {
  cancel();
  stage = index;
  run = fresh();
  const hash = stage < 3 ? "#platform" : "#inspector";
  if (location.hash !== hash) {
    history.replaceState(null, "", hash);
    window.dispatchEvent(new Event("hashchange"));
  }
  save();
  render();
  $("#title").focus();
}
function slip(title, text) {
  const box = el("div", undefined, "slip");
  box.append(el("b", title), el("p", text));
  $("#lesson").append(box);
  return box;
}
function group(parent, cls = "controls") {
  const div = el("div", undefined, cls);
  parent.append(div);
  return div;
}
function observation(s) {
  const [r, c, p, d] = data.states[s].view;
  return (
    "Row " +
    (r + 1) +
    ", column " +
    (c + 1) +
    ". " +
    (p === 4 ? "Koko aboard" : "Koko at " + names[p]) +
    ". Ticket for " +
    names[d] +
    "."
  );
}
function layStreets(grid) {
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const cell = el("div", undefined, "square");
      cell.setAttribute("aria-hidden", "true");
      cell.dataset.square = String(row * 5 + col);
      if (col < 4 && data.streets[row + 1][2 * col + 2] === "|")
        cell.classList.add("wall");
      const place = data.locations.findIndex(
        ([y, x]) => y === row && x === col,
      );
      if (place !== -1) {
        cell.dataset.stop = place;
        const plaque = el("span", letters[place], "station");
        plaque.style.setProperty("--tile", colors[place]);
        cell.append(el("span", undefined, "stop-art stop-" + place), plaque);
      }
      grid.append(cell);
    }
  }
  const passenger = el("span", undefined, "passenger"),
    vehicle = el("span", undefined, "bus");
  passenger.setAttribute("aria-hidden", "true");
  vehicle.setAttribute("aria-hidden", "true");
  grid.append(passenger, vehicle);
}
function map(s, delivered = false) {
  const [row, col, passenger, destination] = data.states[s].view,
    grid = $("#map");
  if (!grid.firstChild) layStreets(grid);
  grid.setAttribute(
    "aria-label",
    delivered
      ? "Koko delivered to " + names[destination] + "."
      : observation(s),
  );
  for (const stop of grid.querySelectorAll("[data-stop]"))
    stop.classList.toggle("goal", Number(stop.dataset.stop) === destination);
  const bus = grid.querySelector(".bus"),
    cat = grid.querySelector(".passenger");
  bus.style.transform = "translate(" + col * 100 + "%, " + row * 100 + "%)";
  bus.classList.toggle("aboard", passenger === 4);
  bus.classList.toggle(
    "shared",
    passenger !== 4 &&
      data.locations[passenger][0] === row &&
      data.locations[passenger][1] === col,
  );
  cat.hidden = passenger === 4;
  if (!cat.hidden) {
    const [r, c] = data.locations[passenger];
    cat.style.transform = "translate(" + c * 100 + "%, " + r * 100 + "%)";
  }
  $("#ticket").textContent = delivered
    ? "✓ Signed arrival · " + names[destination]
    : observation(s);
}
function mask(s) {
  const div = group($("#lesson"), "mask");
  div.setAttribute("aria-label", "Action mask");
  data.states[s].mask.forEach((bit, i) =>
    div.append(el("span", data.actions[i] + " " + bit, bit ? "lit" : "")),
  );
}
function manualMove(i) {
  if (stage > 1 || run.finished) return;
  const prior = run.s,
    [target, reward, done] = data.states[prior].moves[i];
  run.s = target;
  run.turns++;
  run.points += reward;
  if (done)
    return earn(
      "Koko hands you the signed Green Tea House ticket. The environment awarded +20 for this drop-off.",
    );
  if (stage === 0 && i === 4 && data.states[target].view[2] === 4)
    return earn(
      "Koko is aboard. Before the move, Board was 0. Standing beside Koko changed it to 1, so the harness could run the pickup.",
    );
  if (target === prior)
    return note(
      i < 4
        ? "The bus stays in place. That road is blocked and the attempted move costs one bell."
        : "The bell rings too early. The passenger state stays the same and the attempted action costs ten bells.",
    );
  if (i === 5)
    return note(
      "The doors worked here, but this was the wrong stop. Koko is waiting on the platform again. Board her and follow her ticket.",
    );
  if (i === 4)
    return note(
      "Koko is aboard. The green outline marks the stop on her ticket.",
    );
  note(
    data.actions[i] +
      " one block. " +
      (data.states[target].mask[4]
        ? "The Board light is now on."
        : data.states[target].view[2] === 4 && data.states[target].mask[5]
          ? "Alight is available here. Check the stop against the ticket."
          : "Read the new street and door lights."),
  );
}
function drawManual() {
  map(run.s, stage === 1 && run.finished);
  $("#meter").textContent = run.turns + " turns · " + run.points + " bells";
  slip(
    "Read the dashboard",
    "1 means available now. 0 means blocked. Tap a neighboring block, press a driving button, or use the arrow keys and WASD in the cab.",
  );
  mask(run.s);
  if (run.finished) return;
  const pad = group($("#controls"), "pad");
  for (const [i, glyph] of [
    [1, "↑"],
    [3, "←"],
    [0, "↓"],
    [2, "→"],
  ])
    button(pad, glyph + " " + data.actions[i], actionKeys[i], () =>
      manualMove(i),
    );
  const doors = group($("#controls"));
  for (const i of [4, 5])
    button(
      doors,
      data.actions[i],
      actionKeys[i],
      () => manualMove(i),
      "strong",
    );
  const more = group($("#controls"), "controls compact");
  button(more, "Read route hint", "hint", () =>
    note(
      "Michi’s street planner suggests " +
        data.actions[data.states[run.s].drivers[2]] +
        " from this square. " +
        (stage === 0
          ? "Look for Koko’s R marker."
          : "It counts the remaining legal moves to the signed destination."),
    ),
  );
  if (run.turns) button(more, "Restart this ride", "reset", () => go(stage));
}
function blueOrder(destination) {
  return data.states.findIndex(
    ({ view: [r, c, p, d] }) =>
      r === 4 && c === 3 && p === 4 && d === destination,
  );
}
function twin() {
  const selection = run.probes.at(-1) ?? 1,
    before = selection === 0 ? data.setups.otherTicket : data.setups.twin;
  const [row, col, passenger, destination] = data.states[run.s].view;
  const atPier = row === 4 && col === 3;
  map(run.s, passenger !== 4 && passenger === destination);
  $("#meter").textContent = atPier
    ? "Blue Pier transfer test"
    : run.probes.length
      ? "After Alight · " + (selection ? "Green" : "Red") + " ticket"
      : "Two dispatch copies";
  slip(
    atPier ? "Yellow ticket at Blue Pier" : "Two buses at Red Bakery",
    atPier
      ? "These lights show what the harness could do before opening the door. The street map shows what happened to the Yellow passenger."
      : "Before Alight, Koko was aboard each bus. One ticket named Red Bakery, the other Green Tea House. The six lights below show the identical pre-action masks.",
  );
  mask(atPier ? blueOrder(2) : before);
  if (run.finished) return;
  const choices = group($("#controls"));
  for (const i of [0, 1])
    button(
      choices,
      "Try " + (i ? "Green" : "Red") + " ticket",
      "probe" + i,
      () => {
        run.probes = [...run.probes.filter((v) => v !== i), i];
        const end =
          data.states[i ? data.setups.twin : data.setups.otherTicket].moves[5];
        run.s = end[0];
        note(
          end[2]
            ? "Red ticket · +20 and delivered at Red Bakery."
            : "Green ticket · −1 and still undelivered. Koko is back on the Red Bakery platform.",
        );
      },
    );
  run.probes.forEach((i) =>
    $("#controls").append(
      el(
        "p",
        i
          ? "Green ticket → doors open → wrong platform, −1"
          : "Red ticket → doors open → correct destination, +20",
        "receipt",
      ),
    ),
  );
  if (run.probes.length !== 2) return;
  $("#controls").append(
    el(
      "p",
      "At Blue Pier, a Blue ticket should get off. A Yellow ticket should keep riding. Wire the rule and test both.",
      "challenge",
    ),
  );
  const g = group($("#controls"));
  button(
    g,
    run.rule ? "Door light + ticket match" : "Door light only",
    "rule",
    () => {
      run.rule = !run.rule;
      note("New rule ready for the two Blue Pier orders.");
    },
  ).setAttribute("aria-pressed", String(run.rule));
  button(g, "Test both orders", "trial", () => {
    const outcomes = [3, 2].map((d) => {
      const id = blueOrder(d),
        state = data.states[id];
      const open = state.mask[5] && (!run.rule || d === 3);
      if (d === 2) run.s = open ? state.moves[5][0] : id;
      return open ? (state.moves[5][2] ? "delivered" : "wrong stop") : "aboard";
    });
    if (outcomes.join(",") === "delivered,aboard")
      earn(
        "Blue ticket delivered. Yellow ticket stayed aboard. The goal check protected the second passenger’s journey.",
      );
    else
      note(
        "Both doors opened. Blue was delivered, but Yellow is waiting at the wrong pier. Add the ticket check.",
      );
  });
}
function simulate(start, driver, budget) {
  const frames = [{ s: start, points: 0, done: false }];
  let s = start,
    points = 0;
  for (let t = 0; t < budget; t++) {
    const action = data.states[s].drivers[driver];
    const [target, reward, done] = data.states[s].moves[action];
    points += reward;
    frames.push({ s: target, action, points, done });
    s = target;
    if (done) break;
  }
  return frames;
}
function chooseDriver(n) {
  cancel();
  run.driver = n;
  run.cursor = 0;
  run.completed = false;
  run.finished = false;
  run.audit = false;
  note(drivers[n] + " is ready for dispatch.");
}
function driverControls() {
  const box = group($("#controls"), "routebuttons");
  drivers.forEach((label, i) =>
    button(box, label, "driver" + i, () => chooseDriver(i)).setAttribute(
      "aria-pressed",
      String(run.driver === i),
    ),
  );
}
const descriptions = [
  "Beeline aims straight toward the pickup or destination using grid distance. It can repeatedly point at a stone wall.",
  "Nearest open road filters out dark controls first, then chooses a lit move that brings the bus as close as possible by grid distance. A detour can require driving farther away.",
  "Street planner searches the full transition map. Each chosen action reduces the number of moves left to a successful delivery by one.",
];
function trials() {
  const frames = simulate(data.setups.gate, run.driver, 18),
    end = frames.length - 1;
  const frame = frames[Math.min(run.cursor, end)];
  map(frame.s, frame.done);
  $("#meter").textContent = "Turn " + Math.min(run.cursor, end) + " / 18";
  slip(drivers[run.driver], descriptions[run.driver]);
  mask(frame.s);
  if (run.tried.length)
    $("#lesson").append(
      el(
        "p",
        "Receipts collected · " + run.tried.map((n) => drivers[n]).join(", "),
        "receipt",
      ),
    );
  driverControls();
  function tick(last = false) {
    run.cursor = last ? end : Math.min(end, run.cursor + 1);
    const current = frames[run.cursor];
    if (run.cursor === end) {
      cancel();
      run.completed = true;
      if (!run.tried.includes(run.driver)) run.tried.push(run.driver);
      const verdict =
        drivers[run.driver] +
        (current.done ? " delivered Koko" : " ran out of turns") +
        " after " +
        end +
        " moves.";
      if (run.tried.length === 3)
        return earn(verdict + " You have receipts for all three drivers.");
      return note(verdict + " Try another driver on the same street.");
    }
    note(
      "Turn " +
        run.cursor +
        " · " +
        data.actions[current.action] +
        ". " +
        observation(current.s),
    );
  }
  if (run.completed || run.finished) return;
  const g = group($("#controls"));
  button(g, "Step one turn", "step", () => tick());
  button(g, animation ? "Pause the bus" : "Watch the bus", "watch", () => {
    if (animation) {
      cancel();
      render();
      return;
    }
    animation = setInterval(() => tick(), 450);
    render();
  });
  button(g, "Run to receipt", "finish", () => tick(true));
}
const policyKeys = ["beeline", "masked", "planner"];
function inspect() {
  const audit = data.audits[policyKeys[run.driver]][String(run.budget)];
  const witness = audit.firstMiss ?? data.audits.planner["17"].firstMiss;
  const frames = simulate(witness, run.driver, run.budget),
    t = run.audit ? Math.min(run.cursor, frames.length - 1) : 0;
  map(frames[t].s, frames[t].done);
  $("#meter").textContent = run.audit
    ? "Replay " + t + " / " + (frames.length - 1)
    : "Night timetable";
  slip(
    "Inspector’s rule",
    "Count a delivery only when Gymnasium ends the ride at the ticketed stop. A timetable must cover every legal starting order.",
  );
  driverControls();
  const row = group($("#controls"));
  for (const n of [12, 17, 18, 24])
    button(row, n + " turns", "budget" + n, () => {
      run.budget = n;
      run.finished = false;
      run.audit = false;
      run.cursor = 0;
      note("Timetable set to " + n + " turns per order.");
    }).setAttribute("aria-pressed", String(run.budget === n));
  const g = group($("#controls"));
  button(
    g,
    "Dispatch 300 orders",
    "audit",
    () => {
      const solved = data.starts.filter(
        (s) => simulate(s, run.driver, run.budget).at(-1).done,
      ).length;
      if (solved !== audit.solved)
        throw Error("Native and browser trip counts disagree.");
      run.audit = true;
      run.cursor = 0;
      if (solved === 300 && run.budget === 18)
        return earn(
          "All 300 orders delivered. Seventeen turns reaches 292. The eight remaining trips establish why the 18th turn matters.",
        );
      if (solved === 300)
        return note(
          "All 300 arrived, but this timetable has spare turns. Try a tighter clock and check its coverage.",
        );
      note(
        solved +
          " / 300 arrived. Replay the inspector’s missed order and inspect the distance still needed.",
      );
    },
    "strong",
  );
  if (run.audit) {
    const box = el("div", undefined, "result");
    box.append(
      el(
        "strong",
        audit.solved + " / 300 delivered · " + run.budget + " turns",
      ),
      el(
        "p",
        (audit.firstMiss === null
          ? "Longest-trip example"
          : "First missed order") +
          " · " +
          observation(witness) +
          " Shortest delivery takes " +
          data.states[witness].distance +
          " moves.",
      ),
    );
    $("#controls").append(box);
    const replay = group(box);
    button(replay, "Previous move", "prev", () => {
      run.cursor = Math.max(0, t - 1);
      save();
      render();
    });
    button(replay, "Next move", "fwd", () => {
      run.cursor = Math.min(frames.length - 1, t + 1);
      save();
      render();
    });
  }
}
async function downloadTicket() {
  const art = document.querySelector(".arrival img");
  await art.decode();
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 660;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff2cd";
  ctx.fillRect(0, 0, 960, 660);
  ctx.drawImage(art, 16, 16, 928, 495);
  ctx.fillStyle = "#254e4d";
  ctx.font = "bold 44px Georgia";
  ctx.fillText("Willow Valley Conductor", 30, 570);
  ctx.font = "27px Georgia";
  ctx.fillText("Michi & Koko · Five depot shifts", 30, 620);
  const blob = await new Promise((ok) => c.toBlob(ok));
  if (!blob) throw Error("ticket");
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = "Michi-Koko-conductor-ticket.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function render() {
  const focus = document.activeElement?.dataset?.act;
  $("#cab").dataset.kind = stage < 2 ? "drive" : "study";
  for (const sel of ["#lesson", "#controls", "#shifts", "#next"])
    $(sel).replaceChildren();
  chapters.forEach(([title], i) => {
    const b = button(
      $("#shifts"),
      (seals.has(i) ? "✓ " : "") + title,
      "stage" + i,
      () => go(i),
    );
    if (stage === i) b.setAttribute("aria-current", "step");
  });
  const [, rank, title, task] = chapters[stage];
  $("#rank").textContent = rank;
  $("#title").textContent = title;
  $("#task").textContent = task;
  $("#stamps").textContent = seals.size + " / 5 punches";
  [drawManual, drawManual, twin, trials, inspect][stage]();
  $("#feedback").textContent = run.feedback;
  if (run.finished) {
    if (stage < 4)
      button($("#next"), "Next shift →", "next", () => go(stage + 1));
    else if (seals.size < 5)
      button($("#next"), "Collect missing punches →", "missing", () =>
        go(chapters.findIndex((_, i) => !seals.has(i))),
      );
    button($("#next"), "Replay shift", "replay", () => go(stage));
  }
  if (seals.size === 5)
    button($("#next"), "Download conductor ticket", "award", () =>
      downloadTicket().catch(() =>
        note("The ticket illustration is loading. Try the download again."),
      ),
    );
  if (focus) {
    const same = document.querySelector('[data-act="' + focus + '"]');
    (same || $("#next button") || $("#controls button"))?.focus({
      preventScroll: true,
    });
  }
}
$("#map").addEventListener("click", (e) => {
  const cell = e.target.closest("[data-square]");
  if (!data || !cell || stage > 1 || run.finished) return;
  const [r, c] = data.states[run.s].view,
    position = Number(cell.dataset.square);
  const dr = Math.floor(position / 5) - r,
    dc = (position % 5) - c;
  if (Math.abs(dr) + Math.abs(dc) !== 1) {
    note(
      "Tap one neighboring block. The green outline marks the ticketed destination.",
    );
    return;
  }
  manualMove(dr === 1 ? 0 : dr === -1 ? 1 : dc === 1 ? 2 : 3);
});
$("#cab").addEventListener("keydown", (e) => {
  if (!data || stage > 1 || run.finished || e.altKey || e.ctrlKey || e.metaKey)
    return;
  const i = {
    ArrowDown: 0,
    ArrowUp: 1,
    ArrowRight: 2,
    ArrowLeft: 3,
    s: 0,
    w: 1,
    d: 2,
    a: 3,
  }[e.key];
  if (i !== undefined) {
    e.preventDefault();
    manualMove(i);
  }
});
$("#start").addEventListener("click", (e) => {
  e.preventDefault();
  $("#cab").focus();
  $("#cab").scrollIntoView();
});
async function start() {
  try {
    const r = await fetch("examples/nekomata-streets.json");
    if (!r.ok) throw Error("map");
    data = await r.json();
    if (data.states.length !== 500 || data.starts.length !== 300)
      throw Error("map");
    restore();
    render();
  } catch {
    data = undefined;
    $("#lesson").textContent = "The street book is still at dispatch.";
    $("#controls").replaceChildren();
    button($("#controls"), "Fetch the street book", "retry", start);
  }
}
start();
