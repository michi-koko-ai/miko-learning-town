import {
  cats,
  floors,
  start,
  move,
  restore,
  settled,
  sound,
  lamps,
  hasConflict,
  checkAll,
} from "./cranegate-engine.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-paper-crane-clock-v1";
const badges = {
  mist: "Paper feather",
  seat: "Moon ticket",
  shade: "Shadow crane",
  light: "Dawn lantern",
  seal: "Keeper’s seal",
};
let data;
try {
  data = JSON.parse(localStorage.getItem(key));
} catch {}
let floor =
  Number.isInteger(data?.floor) && floors[data.floor] ? data.floor : 0;
const runs = floors.map((_, i) =>
  data?.runs?.[i]?.floor === i ? restore(data.runs[i]) : start(i),
);
const earned = new Set(
  (Array.isArray(data?.earned) ? data.earned : []).filter((k) =>
    Object.hasOwn(badges, k),
  ),
);
let storage = true;
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        floor,
        earned: [...earned],
        runs: runs.map(({ floor, guard, moves }) => ({ floor, guard, moves })),
      }),
    );
  } catch {
    storage = false;
  }
}
const btn = (name, id, caption, active) =>
  '<button type="button" data-' +
  name +
  '="' +
  id +
  '"' +
  (active == null ? "" : ' aria-pressed="' + active + '"') +
  ">" +
  caption +
  "</button>";
function awards(s) {
  if (!settled(s)) return;
  if (s.floor === 0 && !sound(s)) earned.add("mist");
  if (s.floor === 1 && sound(s) && hasConflict(s)) earned.add("seat");
  if (s.floor === 2 && !sound(s) && s.guard === "resource") earned.add("shade");
  if (s.floor === 2 && sound(s) && s.guard === "bridge" && hasConflict(s))
    earned.add("light");
}
function nextMove(s, i) {
  const w = s.workers[i],
    seat = s.floor < 2;
  if (w.phase === "done") return "";
  if (w.phase === "recover")
    return (
      '<div class="recovery">' +
      btn("recover", i + "-replan", "Reread and replan") +
      btn("recover", i + "-retag", "Copy tag and retry old plan") +
      "</div>"
    );
  return btn(
    "wind",
    i,
    "Wind " +
      cats[i] +
      " · " +
      (w.phase === "read"
        ? "read"
        : seat
          ? "decide on seat"
          : "decide on lamp"),
  );
}
function worker(s, i) {
  const w = s.workers[i],
    v = w.seen;
  const known = !v
    ? "No slip yet."
    : s.floor < 2
      ? "Slip v" +
        v.tag +
        " · " +
        (v.seat === null ? "free" : cats[v.seat] + " holds the seat")
      : "Slip v" +
        v.tag +
        " · west " +
        (v.lights[0] ? "lit" : "dark") +
        ", east " +
        (v.lights[1] ? "lit" : "dark");
  return (
    '<article class="worker ' +
    (i ? "koko" : "michi") +
    (s.events.at(-1)?.cat === i ? " winding" : "") +
    '"><div class="worker-head"><span class="cat-sprite" aria-hidden="true"></span><h4>' +
    cats[i] +
    "</h4></div><p>" +
    known +
    "</p>" +
    nextMove(s, i) +
    (w.phase === "done" ? "<strong>✓ Turn settled</strong>" : "") +
    "</article>"
  );
}
function ending(s) {
  if (!settled(s)) return "";
  const ok = sound(s),
    conflict = hasConflict(s);
  let line, prize;
  if (s.floor === 0) {
    prize = !ok ? "Paper feather earned" : "One passenger caught the train";
    line = !ok
      ? "Two receipts named the same seat. The second write replaced the first passenger on the board. You caught a lost update."
      : "These turns happened to avoid a collision. Rewind and let both cats read before you wind either cat again.";
  } else if (s.floor === 1) {
    prize =
      ok && conflict
        ? "Moon ticket earned"
        : ok
          ? "One reservation"
          : "Two promises for one seat";
    line =
      ok && conflict
        ? "The desk checked the observed version while applying the write. After the conflict, a new read sent the second passenger to the waitlist."
        : ok
          ? "Try the overlapping order. Collect two free slips before either booking."
          : "The new version tag passed the check. The old decision still promised an occupied seat. Reread and replan after a conflict.";
  } else if (!ok) {
    prize =
      s.guard === "resource" ? "Shadow crane caught" : "Both lamps went dark";
    line =
      s.guard === "resource"
        ? "Each cat changed a different lamp. Both local stamps matched, yet together the writes broke the bridge rule. Try a stamp for the whole bridge."
        : "The pair stamp detected the conflict. Copying a new tag onto the original decision still put both lamps to sleep.";
  } else {
    prize = conflict ? "Dawn lantern earned" : "The bridge is lit";
    line = conflict
      ? "The shared bridge stamp caught the conflicting decision. The second cat saw its partner’s dark lamp and kept its own light burning."
      : "A friendly order worked this time. Make both cats read while both lamps are lit, then try all six orders.";
  }
  const next =
    s.floor < 2
      ? btn("floor", s.floor + 1, "Climb to " + floors[s.floor + 1].room + " ↑")
      : '<a class="play" href="#auditor">Challenge the six cranes ↓</a>';
  return (
    '<aside class="prize"><strong>' +
    prize +
    "</strong><p>" +
    line +
    "</p>" +
    next +
    "</aside>"
  );
}
function paint(focus) {
  const s = runs[floor],
    f = floors[floor],
    last = s.events.at(-1);
  $("tally").textContent =
    earned.size + " / 5 charms" + (storage ? "" : " · session only");
  $("floors").innerHTML = floors
    .map((v, i) => btn("floor", i, i + 1 + ". " + v.room, i === floor))
    .join("");
  $("mission").innerHTML =
    '<p class="kicker">Floor ' +
    (floor + 1) +
    " · " +
    ["Beginner", "Intermediate", "Advanced"][floor] +
    '</p><h3 id="floor-title" tabindex="-1">' +
    f.title +
    "</h3><p><b>The problem</b> · " +
    f.problem +
    "</p><p><b>Your challenge</b> · " +
    f.goal +
    "</p>";
  $("gate").innerHTML =
    floor === 2
      ? '<div class="switch"><b>Gate design</b> · Switching gates rewinds this floor. ' +
        btn(
          "gate",
          "resource",
          "One stamp per lantern",
          s.guard === "resource",
        ) +
        btn("gate", "bridge", "One stamp for both", s.guard === "bridge") +
        "</div>"
      : "";
  let display;
  if (floor < 2)
    display =
      '<div class="train-window"><span class="seat" aria-hidden="true"></span><div><small>Seat 1 · board v' +
      s.rev +
      "</small><b>" +
      (s.seat === null ? "Available" : cats[s.seat] + " aboard") +
      "</b></div></div>";
  else
    display =
      '<div class="bridge"><b>Bridge v' +
      s.rev +
      '</b><div class="lanterns">' +
      s.lights
        .map(
          (on, i) =>
            '<div><i class="lantern ' +
            (on ? "lit" : "dark") +
            '" aria-hidden="true"></i><span>' +
            ["West", "East"][i] +
            " · " +
            (on ? "lit" : "dark") +
            " · v" +
            s.versions[i] +
            "</span></div>",
        )
        .join("") +
      "</div></div>";
  $("board").innerHTML =
    '<div class="instrument">' +
    display +
    '<p class="receipts">Stamped receipts · ' +
    (s.receipts.length ? s.receipts.join(" + ") : "none") +
    '</p></div><div class="workers">' +
    worker(s, 0) +
    worker(s, 1) +
    "</div>" +
    (s.moves.length
      ? '<div class="bells"><b>Bell order</b><ol aria-label="Bells rung">' +
        s.moves
          .map(
            ([cat, op], j) =>
              '<li class="bell-' +
              cat +
              '"><span>' +
              (j + 1) +
              "</span> " +
              cats[cat] +
              (op === "wind"
                ? ""
                : op === "replan"
                  ? " · reread"
                  : " · retag") +
              "</li>",
          )
          .join("") +
        "</ol></div>"
      : "");
  $("event").textContent = last
    ? cats[last.cat] +
      " · " +
      last.role +
      " · " +
      (last.code ? last.code + " · " : "") +
      last.detail
    : "Michi and Koko are ready. Wind either cat to collect its first slip.";
  $("reward").innerHTML = ending(s);
  $("tape").innerHTML =
    s.events
      .map(
        (e) =>
          "<li><b>" +
          cats[e.cat] +
          " · " +
          e.role +
          "</b> " +
          (e.code ? "(" + e.code + ") " : "") +
          e.detail +
          "</li>",
      )
      .join("") || "<li>Waiting for the first bell.</li>";
  if (focus) {
    const target = $(focus);
    if (target) target.focus({ preventScroll: true });
  }
}
function turn(i, op) {
  const s = runs[floor];
  if (!move(s, i, op)) return;
  awards(s);
  save();
  paint();
  const next =
    $("board").querySelector(
      '[data-wind="' + i + '"],[data-recover="' + i + '-replan"]',
    ) ||
    $("board").querySelector("button") ||
    $("reward").querySelector("button,a") ||
    $("reset");
  next.focus({ preventScroll: true });
}
$("clock").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.floor !== undefined) {
    floor = Number(b.dataset.floor);
    save();
    paint("floor-title");
  } else if (b.id === "reset" || b.dataset.gate) {
    runs[floor] = start(floor, b.dataset.gate || runs[floor].guard);
    save();
    paint("floor-title");
  } else if (b.dataset.wind !== undefined) turn(Number(b.dataset.wind), "wind");
  else if (b.dataset.recover) {
    const [i, op] = b.dataset.recover.split("-");
    turn(Number(i), op);
  }
});
let rehearsals = [];
$("policy").addEventListener("change", () => {
  $("audit-result").replaceChildren();
  rehearsals = [];
});
$("policy").addEventListener("submit", (e) => {
  e.preventDefault();
  const policy = new FormData(e.target);
  rehearsals = checkAll(2, policy.get("guard"), policy.get("recovery"));
  const count = rehearsals.filter((x) => sound(x.run)).length;
  if (count === 6) {
    earned.add("seal");
    save();
    paint();
  }
  $("audit-result").innerHTML =
    '<div class="prize"><strong>' +
    count +
    " / 6 bridges lit</strong><p>" +
    (count === 6
      ? "Keeper’s seal earned. Every schedule in this two-keeper model leaves a light on."
      : "The two serial schedules leave a light on. Inspect an overlapping order to find the first decision that became stale.") +
    '</p></div><div class="orders">' +
    rehearsals
      .map(({ path, run }, j) =>
        btn(
          "trace",
          j,
          path.map((i) => cats[i][0]).join(" → ") + " · " + lamps(run) + " lit",
        ),
      )
      .join("") +
    '</div><div id="trace"></div>';
});
$("audit-result").addEventListener("click", (e) => {
  const b = e.target.closest("[data-trace]");
  if (!b) return;
  const { run } = rehearsals[Number(b.dataset.trace)];
  $("trace").innerHTML =
    "<ol>" +
    run.events
      .map((e) => "<li>" + cats[e.cat] + " · " + e.detail + "</li>")
      .join("") +
    "</ol>";
});
let nativeRuns;
async function loadRuns() {
  if (nativeRuns) return;
  try {
    const r = await fetch("crane-http.json");
    if (!r.ok) throw Error();
    nativeRuns = await r.json();
    $("sample").innerHTML = nativeRuns
      .map((x, i) => '<option value="' + i + '">' + x.name + "</option>")
      .join("");
    showSample();
  } catch {
    $("native-tape").textContent =
      "The recorded exchanges could not be loaded. Reopen this panel to try again.";
  }
}
function showSample() {
  const row = nativeRuns[Number($("sample").value)];
  $("native-tape").replaceChildren(
    ...row.exchanges.map((x) => {
      const li = document.createElement("li");
      li.textContent =
        x.client +
        " · " +
        x.method +
        " " +
        x.path +
        (x.match ? " · If-Match " + x.match : "") +
        " → " +
        x.status +
        " · " +
        JSON.stringify(x.state);
      return li;
    }),
  );
}
$("native").addEventListener("toggle", () => {
  if ($("native").open) loadRuns();
});
$("sample").addEventListener("change", showSample);
paint();
