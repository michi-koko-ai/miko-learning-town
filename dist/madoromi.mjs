import {
  actions,
  places,
  takes,
  cuts,
  jobs,
  same,
  integer,
  setsOK,
  place,
  ended,
  obsName,
  ride,
  clip,
  validClip,
  goodTake,
  packet,
  target,
  goodCut,
  timeValues,
  screening,
  outcome,
  goodShow,
  goodStudio,
  goodJournal,
} from "./examples/madoromi.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-madoromi-v1",
  coords = [
    [14, 75],
    [49, 53],
    [84, 37],
    [60, 85],
  ],
  actors = [
    "Michi · two stamps",
    "Koko · merged stamps",
    "Clock sheep · time-aware",
  ];
const words = { glide: "Glide", picnic: "Picnic", wait: "Wait" },
  count = (x, tail) => (x === 0 ? "unlimited" : x + " " + tail);
const btn = (v, label, on) =>
  '<button type="button" data-act="' +
  v +
  '"' +
  (on === undefined ? "" : ' aria-pressed="' + on + '"') +
  ">" +
  label +
  "</button>";
const option = (v, label) => '<option value="' + v + '">' + label + "</option>";
function select(id, title, values, current, labels = (x) => x) {
  return (
    "<label>" +
    title +
    ' <select data-field="' +
    id +
    '">' +
    values
      .map((x) =>
        option(x, labels(x)).replace(
          'value="' + current + '"',
          'value="' + current + '" selected',
        ),
      )
      .join("") +
    "</select></label>"
  );
}
const box = (title, items) =>
  "<fieldset><legend>" +
  title +
  '</legend><div class="options">' +
  items +
  "</div></fieldset>";
const tile = (label, v) =>
  "<article><h3>" + label + "</h3><p>" + v + "</p></article>";
const tiles = (content) => '<div class="tilegrid">' + content + "</div>";
const freshPred = () => ["", "", ""];
const newState = () => ({
  format: "madoromi-film-1",
  takes: [],
  cuts: [],
  shows: [],
  studio: null,
  floor: 0,
  takeNo: 0,
  cutNo: 0,
  jobNo: 0,
  moves: [],
  stamps: [false, false],
  redo: false,
  contract: 0,
  film: 0,
  developed: false,
  source: "",
  carry: "",
  guess: "",
  full: 1,
  short: 0,
  horizon: 0,
  pred: freshPred(),
  tick: -1,
  custom: "",
  camera: 1,
  original: null,
});
let s = newState(),
  message = "",
  studioMessage = "",
  book = null,
  loading = false,
  failed = false;
function restore() {
  let v;
  try {
    v = JSON.parse(localStorage.getItem(key));
  } catch {}
  if (v?.format !== s.format) return;
  function prefix(k, limit, check) {
    for (const [i, r] of (Array.isArray(v[k])
      ? v[k].slice(0, limit)
      : []
    ).entries()) {
      if (!check(r, i)) break;
      s[k].push(r);
    }
  }
  prefix("takes", 4, goodTake);
  if (s.takes.length === 4) prefix("cuts", 3, goodCut);
  if (s.cuts.length === 3) prefix("shows", 3, (r, i) => goodShow(r, jobs[i]));
  for (const [field, max] of [
    ["takeNo", Math.min(3, s.takes.length)],
    ["cutNo", Math.min(2, s.cuts.length)],
    ["jobNo", Math.min(2, s.shows.length)],
    ["floor", s.cuts.length === 3 ? 2 : s.takes.length === 4 ? 1 : 0],
  ])
    s[field] = integer(v[field], 0, max) ? v[field] : 0;
  if (s.shows.length === 3) {
    if (goodStudio(v.studio)) s.studio = v.studio;
    if (
      validClip(v.original, 8) &&
      v.original.contract === 0 &&
      ended(v.original.frames.at(-1))
    )
      s.original = v.original;
    if (integer(v.camera, 0, 4)) s.camera = v.camera;
    if (
      (v.custom === "ride" && s.floor === 0) ||
      (v.custom === "race" && s.floor === 2 && s.original)
    )
      s.custom = v.custom;
  }
  if (setsOK(v.contract, v.film)) {
    s.contract = v.contract;
    s.film = v.film;
  }
  if (v.developed === true) s.developed = true;
  if (["final", "returned"].includes(v.source)) s.source = v.source;
  if (["yes", "no"].includes(v.carry)) s.carry = v.carry;
  if (["0", "2", "3.84", "4.8", "6", "10.8"].includes(v.guess))
    s.guess = v.guess;
  if (integer(v.full, 1, 5)) s.full = v.full;
  if (integer(v.short, 0, 5)) s.short = v.short;
  if (integer(v.horizon, 0, 3)) s.horizon = v.horizon;
  if (
    Array.isArray(v.pred) &&
    v.pred.length === 3 &&
    v.pred.every((x) => x === "" || actions.includes(x))
  )
    s.pred = v.pred.slice();
  s.redo = v.redo === true;
  const t = rideSettings(),
    cmd = v.moves;
  if (
    Array.isArray(cmd) &&
    cmd.length <= (s.custom === "ride" ? 8 : 16) &&
    cmd.every((x) => actions.includes(x)) &&
    ride(cmd, t.contract, t.film).length === cmd.length
  )
    s.moves = cmd;
  if (
    Array.isArray(v.stamps) &&
    v.stamps.length === 2 &&
    v.stamps.every((x) => typeof x === "boolean")
  )
    s.stamps = v.stamps;
  if (s.floor === 2 && integer(v.tick, 0, maxTick()) && s.pred.every(Boolean))
    s.tick = v.tick;
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {}
}
function rideSettings() {
  return s.custom === "ride"
    ? { contract: 0, film: s.camera }
    : takes[s.takeNo];
}
function screen() {
  return screening(
    s.full,
    s.short,
    s.horizon,
    s.custom === "race" ? s.original : null,
  );
}
function maxTick(r = screen()) {
  return Math.max(...r.paths.map((p) => p.length));
}
function headline(rank, title, brief, counter) {
  $("rank").textContent = rank;
  $("title").textContent = title;
  $("brief").textContent = brief;
  $("counter").textContent = counter;
}
function controls(inputs, actions) {
  $("controls").innerHTML = inputs;
  $("actions").innerHTML = actions;
}
function diagram(label, html) {
  $("diagramTitle").textContent = label;
  $("diagram").innerHTML = html;
}
function stage(positions, label, walkable = false) {
  const racing = positions.length === 3;
  $("scene").classList.toggle("race", racing);
  $("position").textContent = label;
  const sprites = ["michi", "koko", "planner"];
  for (const [i, id] of sprites.entries()) {
    const node = document.querySelector('[data-cat="' + id + '"]');
    node.hidden = !racing && id !== "koko";
    if (node.hidden) continue;
    const p = positions[racing ? i : 0],
      xy = coords[p];
    node.style.left = xy[0] + (racing ? (i - 1) * 5 : 0) + "%";
    node.style.top = xy[1] - (racing && i === 1 ? 7 : 0) + "%";
  }
  for (const b of document.querySelectorAll("[data-place]")) {
    const i = Number(b.dataset.place);
    b.disabled = !walkable;
    b.dataset.next = walkable && i === positions[0] + 1;
    b.setAttribute("aria-label", places[i] + (walkable ? " · move Koko" : ""));
  }
}
function frameStrip(frames) {
  return (
    '<div class="frames">' +
    (frames.length
      ? frames
          .map(
            (f, i) =>
              '<div class="frame"><b>Frame ' +
              (i + 1) +
              " · " +
              words[f.action] +
              "</b>" +
              obsName(f.previous) +
              " → " +
              obsName(f.observation) +
              "<br>" +
              f.reward +
              " stars earned</div>",
          )
          .join("")
      : "Launch is the first observation. Choose a move to expose a frame.") +
    "</div>"
  );
}
const flags = (f) =>
  !f
    ? "Waiting for a frame"
    : (f.terminated ? "Order ended" : "Order still open") +
      " · " +
      (f.truncated ? "Camera cutoff" : "No camera cutoff") +
      " (terminated=" +
      f.terminated +
      ", truncated=" +
      f.truncated +
      ")";
function takeFloor() {
  const own = s.custom === "ride",
    t = rideSettings(),
    stored = own ? null : s.takes[s.takeNo],
    filed = Boolean(stored && !s.redo),
    commands = filed ? stored.actions : s.moves,
    frames = ride(commands, t.contract, t.film),
    last = frames.at(-1),
    p = last ? place(last.observation) : 0,
    stop = ended(last);
  headline(
    own
      ? "Director’s booth · Original take"
      : "Courier · Take " + (s.takeNo + 1) + " of 4",
    own ? "Film your own route" : t.name,
    own
      ? "Use any sequence up to eight moves. End the ride by delivering at the picnic or summit, or let the camera reach its limit. This becomes a training film."
      : t.brief,
    "Order · " +
      (t.contract
        ? Math.max(0, t.contract - frames.length) + " beats left"
        : "no deadline") +
      " / Camera · " +
      (t.film
        ? Math.max(0, t.film - frames.length) + " frames left"
        : "full reel"),
  );
  stage([p], places[p], !stop && !filed);
  $("legend").textContent =
    "Tap the next cloud or the picnic blanket to move. Wait keeps Koko at her current stop.";
  let inputs = "",
    buttons = "";
  if (!stop && !filed)
    buttons +=
      btn("move-glide", "Glide one cloud") +
      btn("move-picnic", "Land at the picnic") +
      btn("move-wait", "Wait one beat");
  if (stop && !filed) {
    inputs = box(
      "Stamp every event that happened",
      btn("stamp-0", "Order ended · terminated", s.stamps[0]) +
        btn("stamp-1", "Camera cutoff · truncated", s.stamps[1]),
    );
    buttons += btn(
      "file-take",
      own ? "Save this original film" : "File this take",
    );
  }
  buttons += btn("rewind", "Rewind this take");
  if (filed)
    buttons += btn(
      "next-take",
      s.takeNo === 3 ? "Visit the cutting room →" : "Open the next take →",
    );
  if (own) buttons += btn("booth", "Return to booth");
  controls(inputs, buttons);
  const lesson = [
    "The second glide at Middle cloud paid 6. Keep that observation for the editing table.",
    "The film ended at Middle cloud while the guest was still waiting. Another glide could earn six.",
    "The ribbon expired. There is no remaining turn on this order.",
    "Koko earned six on the same beat that the camera stopped. Both stamps belong on this frame.",
  ][s.takeNo];
  diagram(
    "Koko’s action → slide observation → film",
    frameStrip(frames) +
      (filed ? '<p class="stamp">' + flags(last) + ". " + lesson + "</p>" : ""),
  );
}
function cutFloor() {
  const task = cuts[s.cutNo],
    record = s.cuts[s.cutNo],
    filed = Boolean(record && !s.redo),
    c = filed ? record.contract : s.contract,
    f = filed ? record.film : s.film,
    p = packet(c, f),
    exposed = s.developed || filed,
    ans = filed ? record.answer : null;
  headline(
    "Film editor · Reel " + (s.cutNo + 1) + " of 3",
    task.name,
    task.brief,
    "The cloud’s continuation value is 6. You observed that second glide on your full summit film. Discount · 0.8.",
  );
  stage(
    [exposed ? place(p.final) : 0],
    exposed ? "Last frame · " + obsName(p.final) : "Ready to film",
  );
  $("legend").textContent =
    "Michi shoots two glides with your settings. This vector collector automatically resets a finished lane in the same step.";
  const dials =
    select("contract", "Guest’s deadline", [0, 1, 2, 3, 4], c, (n) =>
      count(n, "beats"),
    ) +
    select("film", "Camera length", [0, 1, 2, 3, 4], f, (n) =>
      count(n, "frames"),
    );
  let inputs = filed ? "" : box("Set the two clocks", dials),
    buttons = "";
  if (!filed)
    buttons += btn(
      "develop",
      exposed ? "Shoot these settings again" : "Shoot and develop",
    );
  if (exposed && !filed) {
    inputs += box(
      "Which observation belongs on the old ride?",
      btn(
        "src-returned",
        "Returned slot · " + obsName(p.returned),
        s.source === "returned",
      ) +
        btn(
          "src-final",
          "Final pocket · " + obsName(p.final),
          s.source === "final",
        ),
    );
    inputs += box(
      "Add future value to this target?",
      btn("carry-yes", "Carry it forward", s.carry === "yes") +
        btn("carry-no", "End the return", s.carry === "no") +
        select(
          "guess",
          "Target in stars",
          ["", "0", "2", "3.84", "4.8", "6", "10.8"],
          s.guess,
          (n) => n || "Choose",
        ),
    );
    buttons += btn("splice", "Splice this transition");
  }
  if (filed)
    buttons +=
      btn(
        "next-cut",
        s.cutNo === 2 ? "Race the couriers →" : "Develop the next reel →",
      ) + btn("redo-cut", "Edit this reel again");
  if (failed) buttons += btn("book", "Retry native film book");
  controls(inputs, buttons);
  let body = exposed
    ? frameStrip(p.frames) +
      tiles(
        tile(
          "Returned observation",
          obsName(p.returned) + " · first observation of the reset ride",
        ) +
          tile(
            "Final observation",
            obsName(p.final) +
              " · last observation of the old ride, stored in final_obs",
          ) +
          tile("Final stamps", flags(p)),
      )
    : "<p>Set the guest’s deadline and the camera length, then shoot the ride to open the two observation pockets.</p>";
  if (filed)
    body +=
      '<p class="stamp">Saved target · ' +
      p.reward +
      (ans.continue ? " + 0.8 × 6" : " + 0") +
      " = " +
      ans.value +
      ". Verified against Gymnasium’s same-step vector capture.</p>";
  diagram("Open the collector’s two observation pockets", body);
}
function shelfFields() {
  return (
    select("full", "Complete summit films", [1, 2, 3, 4, 5], s.full) +
    select("short", "One-frame glides", [0, 1, 2, 3, 4, 5], s.short) +
    select("horizon", "Guest’s deadline", [0, 1, 2, 3], s.horizon, (n) =>
      count(n, "beats"),
    )
  );
}
function raceFloor() {
  const own = s.custom === "race",
    job = jobs[s.jobNo],
    record = own ? null : s.shows[s.jobNo],
    filed = Boolean(record && !s.redo),
    r = filed ? record.result : screen(),
    end = maxTick(r),
    tick = filed ? end : s.tick,
    started = tick >= 0;
  headline(
    own
      ? "Director’s booth · Original screening"
      : "Night projection · Race " + (s.jobNo + 1) + " of 3",
    own ? "Race with your own film" : job.name,
    own
      ? "Your original film joins the summit and picnic training shelf. Predict each courier’s first move and step through the result."
      : job.brief,
    "The sheep plans with the guest’s clock. Michi and Koko learn from the same untimed films. Every shelf includes one picnic.",
  );
  const where = r.paths.map((path) =>
    tick > 0 ? place(path[Math.min(tick, path.length) - 1].observation) : 0,
  );
  stage(where, started ? "Race · beat " + tick : "Race gates open");
  $("legend").textContent =
    "Michi carries value across a camera cutoff. Koko treats either stamp as an ending. The clock sheep knows how many turns remain on the order.";
  let inputs = filed ? "" : box("Stock the training shelf", shelfFields());
  if (own)
    inputs +=
      '<p class="subflow">Original film · ' +
      s.original.actions.map((a) => words[a]).join(" → ") +
      "</p>";
  if (!filed)
    inputs += box(
      "Predict each courier’s first move",
      actors
        .map((name, i) =>
          select(
            "pred" + i,
            name,
            ["", ...actions],
            s.pred[i],
            (x) => words[x] || "Choose",
          ),
        )
        .join(""),
    );
  let buttons = "";
  if (!filed) {
    buttons += btn(
      "start-race",
      started ? "Restart the race" : "Open the gates",
    );
    if (started && tick < end) buttons += btn("race-step", "Advance one beat");
    if (tick === end)
      buttons += btn(
        "file-race",
        own ? "Save my screening" : "File this screening",
      );
  }
  if (filed)
    buttons +=
      btn(
        s.jobNo === 2 ? "booth" : "next-race",
        s.jobNo === 2 ? "Open the director’s booth →" : "Open the next race →",
      ) + btn("redo-race", "Re-run this screening");
  if (own) buttons += btn("booth", "Return to booth");
  if (failed) buttons += btn("book", "Retry native film book");
  controls(inputs, buttons);
  let body =
    "<p>An action value (Q-value) estimates the discounted stars a move can earn. The trainer makes three passes over the film. Michi bootstraps at a camera cutoff by including the previous pass’s value for the next cloud. The complete summit film supplies the six-star reward.</p>";
  if (started) {
    const row = (a) =>
      r.tables[a][0]
        .map((v, i) =>
          v === null ? "" : words[actions[i]] + " " + v.toFixed(2),
        )
        .filter(Boolean)
        .join(" / ");
    body += tiles(
      actors
        .map((name, i) =>
          tile(
            name,
            (i < 2
              ? "Learned at Launch · " + row(i)
              : "Time-aware first move · " + words[r.paths[i][0].action]) +
              "<br>" +
              (tick > 0
                ? r.paths[i]
                    .slice(0, tick)
                    .map(
                      (e) => words[e.action] + " → " + obsName(e.observation),
                    )
                    .join(" / ") +
                  " · " +
                  r.paths[i]
                    .slice(0, tick)
                    .reduce((sum, e) => sum + e.reward, 0) +
                  " stars collected."
                : "Waiting at Launch."),
          ),
        )
        .join(""),
    );
  } else
    body +=
      '<p class="stamp">Set the shelf, choose three predictions, then release the couriers to inspect the learned scores.</p>';
  diagram("Training films → action values → actual deliveries", body);
}
function renderStudio() {
  $("studio").innerHTML =
    box(
      "Camera for a new original film",
      select("camera", "Film length", [0, 1, 2, 3, 4], s.camera, (n) =>
        count(n, "frames"),
      ) + btn("original", "Film a new ride on the slide →"),
    ) +
    (s.original
      ? "<p>Ready to screen · " +
        s.original.actions.map((x) => words[x]).join(" → ") +
        " · " +
        flags(s.original.frames.at(-1)) +
        "</p>" +
        btn("custom-race", "Add this film and race →")
      : "") +
    (s.studio
      ? '<p class="stamp">Saved screening · ' +
        s.studio.show.prediction.map((x) => words[x]).join(" / ") +
        "</p>"
      : "");
  $("studioStatus").textContent = studioMessage;
}
function render() {
  const n =
    Number(s.takes.length === 4) +
    Number(s.cuts.length === 3) +
    Number(s.shows.length === 3);
  $("game").hidden = false;
  $("crests").textContent = n + " / 3 star reels";
  $("reward").hidden = n !== 3;
  for (const b of document.querySelectorAll("[data-floor]")) {
    const i = Number(b.dataset.floor);
    b.disabled = i > n;
    if (i === s.floor) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  }
  const records = [s.takes, s.cuts, s.shows][s.floor],
    names = [takes, cuts, jobs][s.floor],
    active = [s.takeNo, s.cutNo, s.jobNo][s.floor];
  $("playlist").innerHTML =
    !s.custom && records.length
      ? select(
          "lesson",
          "Reel",
          names.map((_, i) => i).slice(0, records.length + 1),
          active,
          (i) => i + 1 + " · " + names[i].name,
        )
      : "";
  [takeFloor, cutFloor, raceFloor][s.floor]();
  if (n === 3) renderStudio();
  $("message").textContent = message;
  save();
}
function focusStage() {
  document.querySelector(".floors").scrollIntoView({ block: "start" });
  $("title").focus({ preventScroll: true });
}
function clearTake() {
  s.moves = [];
  s.stamps = [false, false];
}
function clearCut() {
  s.developed = false;
  s.source = "";
  s.carry = "";
  s.guess = "";
}
function clearRace() {
  s.tick = -1;
  s.pred = freshPred();
}
function loadRecord() {
  if (s.floor === 1 && s.cuts[s.cutNo]) {
    s.contract = s.cuts[s.cutNo].contract;
    s.film = s.cuts[s.cutNo].film;
  }
  if (s.floor === 2 && !s.custom && s.shows[s.jobNo]) {
    const r = s.shows[s.jobNo];
    s.full = r.full;
    s.short = r.short;
    s.horizon = r.horizon;
    s.pred = r.prediction.slice();
  }
}
function go(n, custom = "") {
  s.floor = n;
  s.custom = custom;
  s.redo = false;
  message = "";
  loadRecord();
  render();
  focusStage();
  if (n > 0) openBook();
}
async function openBook() {
  if (book || loading) return;
  loading = true;
  failed = false;
  try {
    const res = await fetch("examples/madoromi-native.json");
    if (!res.ok) throw Error();
    const a = await res.json();
    if (
      a.sdk !== "1.4.0" ||
      Object.keys(a.packets || {}).length !== 25 ||
      Object.keys(a.shelves || {}).length !== 120
    )
      throw Error();
    book = a;
  } catch {
    failed = true;
    message =
      "The native film book could not open. Your progress is saved. Retry the book to file this reel.";
  } finally {
    loading = false;
    render();
  }
}
function move(action) {
  if (s.floor !== 0) return;
  const t = rideSettings(),
    frames = ride(s.moves, t.contract, t.film),
    limit = s.custom === "ride" ? 8 : 16;
  if (ended(frames.at(-1))) return;
  if (s.moves.length === limit) {
    message = "Your strip is full. Rewind to record a new ride.";
    return;
  }
  s.moves.push(action);
  const last = ride(s.moves, t.contract, t.film).at(-1);
  message = ended(last)
    ? "A final frame! Stamp what ended the take."
    : "Koko reached " + obsName(last.observation) + ".";
}
function act(a) {
  if (a.startsWith("move-")) move(a.slice(5));
  else if (a.startsWith("stamp-")) {
    const i = Number(a.slice(6));
    s.stamps[i] = !s.stamps[i];
    message = "Updated your ending stamps.";
  } else if (a === "rewind") {
    clearTake();
    s.redo = true;
    message = "A fresh strip is ready.";
  } else if (a === "file-take") {
    const t = rideSettings(),
      r = clip(t.contract, t.film, s.moves),
      end = r.frames.at(-1);
    if (!ended(end) || !same(s.stamps, [end.terminated, end.truncated]))
      message =
        "Check the guest’s order and the camera separately. Stamp each event that happened.";
    else if (s.custom === "ride") {
      s.original = r;
      studioMessage = "Original film saved. Add it to a training shelf.";
      return booth();
    } else if (!same(s.moves, t.actions))
      message =
        "Your stamps fit this ride. Rewind and film the requested glide so the four takes show the same route.";
    else {
      s.takes[s.takeNo] = { ...r, stamps: s.stamps.slice() };
      s.redo = false;
      message = "Filed the two stamps with Koko’s final observation.";
    }
  } else if (a === "next-take") {
    if (s.takeNo === 3) return go(1);
    s.takeNo++;
    clearTake();
    s.redo = false;
    message = "";
  } else if (a === "develop") {
    s.developed = true;
    s.source = "";
    s.carry = "";
    s.guess = "";
    message = "The returned slot and final pocket are open.";
  } else if (a.startsWith("src-")) {
    s.source = a.slice(4);
    message =
      s.source === "final"
        ? "Selected the old ride’s final observation."
        : "Selected the first observation after reset.";
  } else if (a.startsWith("carry-")) {
    s.carry = a.slice(6);
    message = "Continuation choice saved.";
  } else if (a === "splice") {
    const p = packet(s.contract, s.film),
      t = takes[cuts[s.cutNo].take],
      answer = {
        source: s.source,
        continue: s.carry === "yes",
        value: Number(s.guess),
      };
    if (s.contract !== t.contract || s.film !== t.film)
      message =
        "This is a real take. Match the guest deadline and camera length requested on this reel.";
    else if (s.source !== "final")
      message =
        "The returned slot already belongs to the next ride. Inspect the final observation pocket.";
    else if (!s.carry || !s.guess || !same(answer, target(s.contract, s.film)))
      message =
        "Use the observed reward. Add 0.8 times the cloud’s six-star value only when this order can continue.";
    else if (!book) {
      openBook();
      message = "Open the native book, then splice again.";
    } else if (!same(p, book.packets[s.contract + "/" + s.film]))
      message = "The native vector capture disagrees with this edit.";
    else {
      s.cuts[s.cutNo] = {
        contract: s.contract,
        film: s.film,
        packet: p,
        answer,
      };
      s.redo = false;
      message = "Splice verified against Gymnasium’s same-step reset.";
    }
  } else if (a === "redo-cut") {
    s.redo = true;
    clearCut();
    message = "Set the clocks for another shoot.";
  } else if (a === "next-cut") {
    if (s.cutNo === 2) return go(2);
    s.cutNo++;
    s.contract = 0;
    s.film = 0;
    clearCut();
    s.redo = false;
    loadRecord();
    message = "";
  } else if (a === "start-race") {
    if (!s.pred.every(Boolean))
      message = "Choose a first move for each of the three couriers.";
    else {
      s.tick = 0;
      message = "Gates open. Advance the race one beat at a time.";
    }
  } else if (a === "race-step") {
    s.tick = Math.min(maxTick(), s.tick + 1);
    message =
      s.tick === maxTick()
        ? "All three orders have ended. Inspect their receipts."
        : "The couriers acted on their current observations.";
  } else if (a === "file-race") {
    const r = {
        full: s.full,
        short: s.short,
        horizon: s.horizon,
        prediction: s.pred.slice(),
        result: screen(),
      },
      job = jobs[s.jobNo],
      own = s.custom === "race";
    if (!own && ["full", "short", "horizon"].some((k) => r[k] !== job[k]))
      message =
        "These couriers really ran. Adjust the shelf to meet the commission, including its minimum film count.";
    else if (!same(r.prediction, outcome(r.result)))
      message =
        "The first moves on the receipts differ from your forecast. Change your prediction and run the race again.";
    else if (!book) {
      openBook();
      message = "Open the native book, then file the screening.";
    } else if (
      !own &&
      !same(r.result, book.shelves[[r.full, r.short, r.horizon].join("/")])
    )
      message = "The native fit disagrees with the screening.";
    else if (own) {
      s.studio = { clip: s.original, show: r };
      studioMessage = "Your original screening and three rides are saved.";
      return booth();
    } else {
      s.shows[s.jobNo] = r;
      s.redo = false;
      message =
        "Screening matched the native fit and all three courier receipts.";
    }
  } else if (a === "next-race") {
    s.jobNo++;
    s.redo = false;
    clearRace();
    loadRecord();
    message = "";
  } else if (a === "redo-race") {
    s.redo = true;
    clearRace();
    message = "Stock the shelf and forecast again.";
  } else if (a === "book") {
    openBook();
    message = "Opening the native film book.";
  } else if (a === "original") {
    clearTake();
    return go(0, "ride");
  } else if (a === "custom-race") {
    s.full = 1;
    s.short = 0;
    s.horizon = 0;
    clearRace();
    return go(2, "race");
  } else if (a === "booth") return booth();
  render();
}
function booth() {
  s.custom = "";
  s.floor = 2;
  s.redo = false;
  loadRecord();
  message = "";
  render();
  $("reward").scrollIntoView({ block: "start" });
  document
    .querySelector('[data-act="original"]')
    .focus({ preventScroll: true });
}
for (const [i, [x, y]] of coords.entries()) {
  const b = document.createElement("button");
  b.className = "spot";
  b.type = "button";
  b.dataset.place = i;
  b.style.left = x + "%";
  b.style.top = y + "%";
  b.textContent = places[i];
  b.onclick = () => {
    const t = rideSettings(),
      p = place(ride(s.moves, t.contract, t.film).at(-1)?.observation ?? 0);
    if (i === 3) move("picnic");
    else if (i === p + 1) move("glide");
    else
      message = "Glide one cloud at a time. The picnic is a separate landing.";
    render();
  };
  $("scene").append(b);
}
$("game").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.floor !== undefined) return go(Number(b.dataset.floor));
  const a = b.dataset.act;
  if (!a) return;
  act(a);
  if (a.startsWith("next-")) $("title").focus({ preventScroll: true });
  else if (
    !b.isConnected &&
    !["original", "custom-race", "booth", "file-take", "file-race"].includes(a)
  )
    document
      .querySelector('[data-act="' + a + '"]')
      ?.focus({ preventScroll: true });
});
$("game").addEventListener("change", (e) => {
  const field = e.target.dataset.field;
  if (!field) return;
  const val = e.target.value;
  if (field === "lesson") {
    const k = ["takeNo", "cutNo", "jobNo"][s.floor];
    s[k] = Number(val);
    s.redo = false;
    if (s.floor === 0) clearTake();
    else if (s.floor === 1) {
      clearCut();
      s.contract = 0;
      s.film = 0;
    } else clearRace();
    loadRecord();
    message = "";
  } else if (field === "contract" || field === "film") {
    s[field] = Number(val);
    clearCut();
  } else if (field === "guess") s.guess = val;
  else if (field === "camera") {
    s.camera = Number(val);
    if (s.custom === "ride") {
      clearTake();
      message = "Camera changed. The original take starts again.";
    }
  } else if (field.startsWith("pred")) {
    s.pred[Number(field.slice(4))] = val;
    s.tick = -1;
  } else if (["full", "short", "horizon"].includes(field)) {
    s[field] = Number(val);
    clearRace();
  }
  render();
  document
    .querySelector('[data-field="' + field + '"]')
    ?.focus({ preventScroll: true });
});
$("journal").onclick = () => {
  const j = {
    format: s.format,
    takes: s.takes,
    cuts: s.cuts,
    shows: s.shows,
    studio: s.studio,
  };
  if (!goodJournal(j)) return;
  const u = URL.createObjectURL(
      new Blob([JSON.stringify(j, null, 2)], { type: "application/json" }),
    ),
    a = document.createElement("a");
  a.href = u;
  a.download = "madoromi-journal.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
};
restore();
render();
if (s.floor > 0) openBook();
