import {
  names,
  counters,
  tasks,
  parse,
  ends,
  describe,
  start,
  moves,
  advance,
  quiet,
  canRing,
  policies,
  crossed,
  quietRoute,
  returnRoute,
  replay,
  explore,
  rainDrill,
  receiveCopy,
  resend,
} from "./examples/yoru-quay.mjs";
import { runCrew } from "./examples/yoru-crew.mjs";
const $ = (id) => document.getElementById(id),
  saveKey = "miko-yoru-watch-v1";
const btn = (key, label, cls = "", pressed) =>
  '<button type="button" data-go="' +
  key +
  '" class="' +
  cls +
  '"' +
  (typeof pressed === "boolean" ? ' aria-pressed="' + pressed + '"' : "") +
  ">" +
  label +
  "</button>";
const short = { bell: "Bell", michi: "Shrine", koko: "Mill" };
const pos = { bell: [50, 19], michi: [17, 76], koko: [83, 76] };
const compact = (list) => (list.length ? list.join(", ") : "none");
const stage = {
  single: [
    "First watch · One order",
    "Bring one ribbon home",
    "Tap the bell desk to send a shrine order. Deliver the gold crane, work at Michi’s desk and return her blue ribbon. Try ringing the closing bell along the way.",
  ],
  cross: [
    "Second watch · Crossed orders",
    "Guide the crane over the bridge",
    "The keeper sent Michi and Koko one order each. Michi has sent a bridge check to Koko while Koko still holds the keeper’s mill order. Decide which parent Koko keeps, then clear the quay.",
  ],
  fog: [
    "Third watch · Fog at the bell",
    "Make the call from the keeper’s desk",
    "Two nights have the same view from the bell. Decide whether the keeper can safely close either shift, then let the return ribbons through the fog.",
  ],
  storm: [
    "Storm drill · Lost acknowledgment",
    "Outwit the rain wisp",
    "On a new night a wisp swept Koko’s final ribbon away. The work finished, but the keeper still awaits N8/mill. Use the mill’s retained outbox to send a copy that belongs to this night.",
  ],
  free: [
    "After hours · Swarm runtime lab",
    "Moon-bell charm earned",
    "Try three closing rules across every delivery order in this town. Then launch the keeper, Michi and Koko as three separate browser workers and inspect their receipts.",
  ],
};
const newState = () => ({
  phase: "single",
  world: start(),
  predicted: false,
  revealed: false,
  clock: 0,
  last: null,
  rule: null,
  storm: null,
  route: "cross",
  earned: false,
});
let s = newState(),
  history = [],
  lastRaw;
let crew = null,
  workerError = "",
  busy = false,
  receipt = 0,
  generation = 0;
function clearCrew() {
  generation++;
  crew = null;
  busy = false;
  workerError = "";
  receipt = 0;
}
const accept = (msg) => ({ ok: true, msg }),
  reject = (msg) => ({ ok: false, msg });
function deskHint(n) {
  const d = s.world.desks[n];
  return (
    names[n] +
    " has " +
    d.jobs.length +
    (d.jobs.length === 1 ? " local order" : " local orders") +
    ", owes a return to " +
    (d.parent ? names[tasks[d.parent].from] : "no parent") +
    ", and awaits " +
    d.owed.length +
    " outgoing replies."
  );
}
function makeMove(k, chapter) {
  const prev = s.world,
    { kind, id } = parse(k),
    n = ends(k)[1];
  s.world = advance(prev, k, chapter);
  s.last = k;
  const d = s.world.desks[n],
    was = prev.desks[n],
    sent = s.world.river.filter((t) => !prev.river.includes(t));
  if (kind === "work") {
    if (was.parent)
      return (
        names[n] +
        " already answers to " +
        names[tasks[was.parent].from] +
        ". The extra " +
        id +
        " order is queued and its ribbon goes out immediately. The first parent still covers the unfinished work."
      );
    return (
      names[n] +
      " took the " +
      id +
      " order. Its first sender is the parent until this branch is idle and its outgoing replies arrive."
    );
  }
  if (kind === "ack")
    return (
      names[n] +
      " received the " +
      id +
      " ribbon. " +
      (canRing(s.world.desks.bell)
        ? "The idle keeper now has every reply."
        : sent.length
          ? "This branch can now send its parent ribbon."
          : "The keeper still lacks evidence to close.")
    );
  if (sent.length)
    return (
      names[n] +
      " finished " +
      id +
      " and sent " +
      sent
        .map(
          (t) =>
            parse(t).id + " " + (parse(t).kind === "work" ? "crane" : "ribbon"),
        )
        .join(" and ") +
      "."
    );
  return (
    names[n] +
    " finished " +
    id +
    ". " +
    (d.owed.length
      ? "An outgoing reply is still due."
      : d.jobs.length
        ? "There is another local order."
        : "This desk is empty.")
  );
}
function act(cmd) {
  if (cmd === "ring") {
    if (s.phase === "free") return reject("");
    if (s.phase === "storm") {
      if (s.storm.due)
        return reject(
          "A timeout cannot clear " +
            s.storm.due +
            ". Look for the mill’s retained ribbon.",
        );
      s.phase = "free";
      s.earned = true;
      return accept(
        "The keeper matched tonight’s reply. The rain wisp releases the moon-bell charm.",
      );
    }
    if (s.phase === "fog" && !s.revealed)
      return reject("Read the two keeper slips first.");
    if (!canRing(s.world.desks.bell)) {
      const d = s.world.desks.bell;
      return reject(
        d.jobs.length
          ? "Keep the bell still. The keeper has an unfinished local order."
          : "Keep the bell still. The keeper awaits " +
              compact(d.owed) +
              ". " +
              (s.phase === "fog"
                ? "The fog hides the other counters."
                : quiet(s.world)
                  ? "All application work has finished, but the proof is still crossing the water."
                  : "Work can still be queued or traveling."),
      );
    }
    if (s.phase === "single") {
      s.phase = "cross";
      s.world = replay(crossed);
      s.last = null;
      return accept(
        "One branch closed. At the next shift two crews send work to each other.",
      );
    }
    if (s.phase === "cross") {
      s.phase = "fog";
      s.world = replay(["run-start"]);
      s.last = null;
      return accept(
        "Both branches closed. Fog has covered the river. You can now inspect only the keeper’s own desk.",
      );
    }
    s.phase = "storm";
    s.storm = rainDrill();
    return accept(
      "The keeper certified the foggy shift. The next watch tests what happens if a ribbon is lost.",
    );
  }
  if (s.phase === "single" || s.phase === "cross") {
    if (s.phase === "cross" && !s.predicted) {
      if (cmd === "swap")
        return reject(
          "Koko still owes the keeper the first mill ribbon. Replacing that parent would discard an obligation.",
        );
      if (cmd === "keep") {
        s.predicted = true;
        return accept(makeMove("work-bridge", "cross"));
      }
      return reject("Choose what Koko does with the extra crane first.");
    }
    if (!moves(s.world).includes(cmd))
      return reject(
        "That order is outside this counter. Choose a lit desk or a crossing.",
      );
    return accept(makeMove(cmd, s.phase));
  }
  if (s.phase === "fog") {
    if (!s.revealed) {
      if (cmd === "ringA" || cmd === "ringB")
        return reject(
          "Both slips say zero local orders and two outstanding replies. Those slips cannot distinguish which river has finished its work.",
        );
      if (cmd === "wait") {
        s.revealed = true;
        s.world = replay(quietRoute);
        return accept(
          "Night A still has two work cranes in flight. On night B the jobs are done, but the keeper is waiting for proof. Follow night B’s ribbons.",
        );
      }
    } else if (cmd === "clock" && s.clock < returnRoute.length) {
      const k = returnRoute[s.clock++],
        before = s.world.desks.bell.owed.length;
      s.world = advance(s.world, k);
      s.last = k;
      return accept(
        before === s.world.desks.bell.owed.length
          ? "A branch returned a ribbon to another worker. The keeper’s view has not changed."
          : "A ribbon reached the keeper. " +
              s.world.desks.bell.owed.length +
              (s.world.desks.bell.owed.length === 1
                ? " reply still due."
                : " replies still due."),
      );
    }
  }
  if (s.phase === "storm") {
    if (cmd === "timeout")
      return reject(
        "The bell has waited ten beats. Elapsed time supplies no evidence about N8/mill.",
      );
    if (cmd === "old-copy" || cmd === "new-copy") {
      const id = cmd === "old-copy" ? "N7/mill" : "N8/mill";
      s.storm = resend(s.storm, id);
      return accept(
        "Koko resends " +
          id +
          ". The wisp makes two copies. Deliver them and read the keeper’s ledger.",
      );
    }
    if (cmd === "receive" && s.storm.couriers.length) {
      s.storm = receiveCopy(s.storm);
      return accept(
        s.storm.last === "applied"
          ? "Tonight’s receipt matches the outstanding obligation. It was cleared once."
          : s.storm.last === "duplicate"
            ? "Already applied. The second copy changes nothing in the keeper’s ledger."
            : "That ribbon belongs to the previous night. Tonight’s obligation stays open.",
      );
    }
  }
  if (s.phase === "free") {
    if (cmd.startsWith("rule-") && Object.hasOwn(policies, cmd.slice(5))) {
      s.rule = cmd.slice(5);
      return accept(
        "The atlas explored the complete finite night shift under this rule.",
      );
    }
    if (cmd === "route-cross" || cmd === "route-rejoin") {
      s.route = cmd.slice(6);
      return accept(
        "Selected the " +
          (s.route === "cross" ? "crossed orders" : "returning worker") +
          " schedule. Launch three workers to run it.",
      );
    }
  }
  return reject("Finish this watch first.");
}
function restore() {
  let raw;
  try {
    raw = localStorage.getItem(saveKey);
  } catch {
    return false;
  }
  if (raw === lastRaw) return false;
  lastRaw = raw;
  let v;
  try {
    v = JSON.parse(raw) || {};
  } catch {
    v = {};
  }
  s = newState();
  history = [];
  s.earned = v.earned === true;
  for (const c of Array.isArray(v.events) ? v.events : [])
    if (typeof c === "string" && act(c).ok) history.push(c);
  clearCrew();
  return true;
}
function remember() {
  try {
    lastRaw = JSON.stringify({ events: history, earned: s.earned });
    localStorage.setItem(saveKey, lastRaw);
  } catch {}
}
function map(world, interactive = true) {
  let out =
    '<div class="map" aria-label="Quay map with three desks and the messages in transit"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="lane" d="M50 19 L17 76 L83 76 Z"/></svg>';
  for (const n of counters) {
    const d = world.desks[n],
      [x, y] = pos[n],
      tag = interactive ? "button" : "div";
    const attrs = interactive
      ? ' type="button" data-go="' +
        (d.jobs.length ? "run-" + d.jobs[0] : "look-" + n) +
        '" aria-label="' +
        (d.jobs.length ? "Work at " : "Inspect ") +
        names[n] +
        '"'
      : "";
    out +=
      "<" +
      tag +
      attrs +
      ' class="hut ' +
      (d.jobs.length ? "active" : "") +
      '" style="left:' +
      x +
      "%;top:" +
      y +
      '%">' +
      (n === "bell"
        ? '<i class="tinybell" aria-hidden="true">🔔</i>'
        : '<i class="sprite ' + n + '" aria-hidden="true"></i>') +
      "<b>" +
      names[n] +
      "</b><span>" +
      d.jobs.length +
      " local · " +
      d.owed.length +
      " due</span></" +
      tag +
      ">";
  }
  const lanes = new Map();
  for (const k of world.river) {
    const pair = ends(k).sort().join("/");
    if (!lanes.has(pair)) lanes.set(pair, []);
    lanes.get(pair).push(k);
  }
  for (const group of lanes.values()) {
    const k = group[0],
      { kind, id } = parse(k),
      [from, to] = ends(k),
      [x1, y1] = pos[from],
      [x2, y2] = pos[to];
    const tag = interactive ? "button" : "div",
      attrs = interactive
        ? ' type="button" data-go="' +
          k +
          '" aria-label="Deliver ' +
          describe(k) +
          '"'
        : "";
    out +=
      "<" +
      tag +
      attrs +
      ' class="boat map-event ' +
      (kind === "ack" ? "ribbon" : "") +
      '" style="left:' +
      (x1 + x2) / 2 +
      "%;top:" +
      (y1 + y2) / 2 +
      '%"><b>' +
      (kind === "ack" ? "↩ Ribbon" : "✉ Crane") +
      (group.length > 1 ? " ×" + group.length : "") +
      "</b><small>" +
      id +
      '</small><span class="dir">' +
      short[from] +
      " → " +
      short[to] +
      "</span></" +
      tag +
      ">";
  }
  return out + '<span class="water">Yoru river</span></div>';
}
function traffic(world) {
  const work = world.river.filter((k) => parse(k).kind === "work").length,
    local = counters.reduce((n, x) => n + world.desks[x].jobs.length, 0);
  const count = (n, noun) => n + " " + noun + (n === 1 ? "" : "s");
  return (
    '<div class="summary" aria-label="Swarm state"><span>' +
    count(local, "local order") +
    "</span><span>" +
    count(work, "work crane") +
    " in transit</span><span>" +
    count(world.river.length - work, "return ribbon") +
    " in transit</span></div>"
  );
}
function book(world, interactive) {
  return (
    '<details class="ledger"><summary>Open the quay ledger and choose an exact move</summary><ul>' +
    counters
      .map((n) => {
        const d = world.desks[n];
        return (
          "<li><b>" +
          names[n] +
          "</b> · jobs " +
          compact(d.jobs) +
          " · awaits " +
          compact(d.owed) +
          " · parent " +
          (d.parent
            ? names[tasks[d.parent].from] + " (" + d.parent + ")"
            : "none") +
          "</li>"
        );
      })
      .join("") +
    "</ul>" +
    (interactive
      ? '<div class="controls">' +
        moves(world)
          .map((k) => btn(k, describe(k)))
          .join("") +
        "</div>"
      : "") +
    "</details>"
  );
}
function renderWatch() {
  const gate = s.phase === "cross" && !s.predicted;
  let out =
    '<div class="mapkey"><span class="work">✉ Work crane · carries a job</span><span class="ack">↩ Ribbon · returns an acknowledgment</span></div>' +
    map(s.world, !gate) +
    traffic(s.world);
  if (gate)
    out +=
      '<div class="challenge"><h3>A second crane for Koko</h3><p>She first took the mill order from the keeper. A bridge order now arrives from Michi. Which return ribbon can leave immediately?</p><div class="controls">' +
      btn("swap", "Replace the keeper with Michi") +
      btn(
        "keep",
        "Keep the original parent and return the extra crane’s ribbon",
      ) +
      "</div></div>";
  if (s.last)
    out += '<p class="history"><b>Last move</b> ' + describe(s.last) + "</p>";
  out += book(s.world, !gate);
  return out;
}
function fog() {
  const root = s.world.desks.bell;
  let html =
    '<div class="fog"><b>Keeper’s own ledger</b><strong>' +
    root.jobs.length +
    " local · " +
    root.owed.length +
    " due</strong><span>Ribbons due · " +
    compact(root.owed) +
    "</span></div>";
  if (!s.revealed)
    return (
      html +
      '<div class="pair"><article><b>Night A</b><p>0 local orders. Shrine and mill replies outstanding.</p></article><article><b>Night B</b><p>0 local orders. Shrine and mill replies outstanding.</p></article></div><p>Which shift can the keeper certify from these two slips?</p><div class="controls">' +
      btn("ringA", "Ring on night A") +
      btn("ringB", "Ring on night B") +
      btn("wait", "Wait on both nights") +
      "</div>"
    );
  html +=
    '<details class="ledger"><summary>Compare what the fog hid at the start</summary><p><b>Night A</b> Both initial work cranes were still on the river. <b>Night B</b> The jobs had all finished. The bridge and ferry ribbons were still traveling between workers.</p></details><div class="figures"><b>Night B · ' +
    s.clock +
    " of 4 ribbon deliveries</b></div>";
  if (s.clock < returnRoute.length)
    html += btn("clock", "Let the next ribbon cross");
  return html;
}
let atlas;
function storm() {
  const d = s.storm;
  return (
    '<div class="wisp"><i aria-hidden="true"></i><p><b>Rain wisp</b><br>The original N8/mill acknowledgment was lost on the crossing.</p></div><div class="figures"><b>Keeper awaits · ' +
    (d.due || "none") +
    "</b><b>Applied tonight · " +
    d.applied.length +
    '</b></div><div class="ledger"><h3>Mill outbox</h3><p>Koko kept the original keys beside the mill. A retry uses the same night and order number.</p><div class="controls">' +
    btn("old-copy", "Resend N7/mill · last night") +
    btn("new-copy", "Resend N8/mill · tonight") +
    btn("timeout", "Wait ten beats") +
    "</div><p>Crossing · " +
    compact(d.couriers) +
    "</p>" +
    (d.couriers.length ? btn("receive", "Deliver " + d.couriers[0]) : "") +
    "</div>"
  );
}
function lab() {
  atlas ??= explore();
  let html =
    '<div class="awarded"><span class="medal" aria-hidden="true">🔔</span><div><b>Moon-bell charm</b><br>You closed the quay from the keeper’s own evidence.</div></div><section class="atlas"><h3>Test a closing rule</h3><p>Two deliveries can arrive in either order. The atlas counts each distinct desk-and-river configuration once and also counts complete legal schedules. Choose a rule to see how often it would ring early.</p><div class="controls">' +
    Object.entries(policies)
      .map(([k, r]) => btn("rule-" + k, r.label, "", s.rule === k))
      .join("") +
    "</div>";
  if (s.rule) {
    const a = atlas.rules[s.rule];
    html +=
      '<div class="policyResult"><div class="numbers"><div><strong>' +
      a.early +
      "</strong>early-close states</div><div><strong>" +
      a.waiting +
      "</strong>quiet states still waiting</div></div><p>" +
      atlas.states +
      " distinct states · " +
      atlas.schedules.toLocaleString("en-US") +
      " complete legal schedules.</p>";
    if (a.witness) {
      const w = replay(a.witness);
      html +=
        "<p><b>First counterexample</b> " +
        a.witness.map(describe).join(" → ") +
        ". The river still has pending work.</p>" +
        traffic(w);
    } else
      html +=
        "<p>In all 107 reachable states, a cleared keeper ledger implied a quiet computation. Twelve states were already quiet while evidence was traveling.</p>";
    html += "</div>";
  }
  html +=
    '</section><section class="experiment"><h3>Start three real workers</h3><p>Each worker owns one desk. The bridge controls delivery order. Compare crossed orders with a night when Michi leaves the tree and later joins under Koko.</p><div class="controls">' +
    btn("route-cross", "Crossed orders", "", s.route === "cross") +
    btn("route-rejoin", "Michi rejoins", "", s.route === "rejoin") +
    '</div><button class="primary" data-go="launch" ' +
    (busy ? "disabled" : "") +
    ">" +
    (busy ? "Opening three workers…" : "Launch the night crew") +
    "</button>";
  if (workerError)
    html +=
      '<p role="status">These workers could not open. Try the launch again or run the downloadable Node lab.</p>';
  if (crew) {
    const r = crew.receipts[receipt];
    html +=
      '<p class="worker-receipt"><b>' +
      crew.workers +
      " " +
      crew.runtime +
      "</b> · " +
      crew.receipts.length +
      " moves · " +
      crew.route +
      ' schedule</p><label>Inspect a worker receipt <select id="receipt">' +
      crew.receipts
        .map(
          (r, i) =>
            '<option value="' +
            i +
            '" ' +
            (i === receipt ? "selected" : "") +
            ">" +
            (i + 1) +
            " · " +
            describe(r.move) +
            "</option>",
        )
        .join("") +
      '</select></label><div class="trace"><p><b>Application quiet · ' +
      (r.applicationQuiet ? "yes" : "no") +
      "</b> · Keeper may close · " +
      (r.keeperMayClose ? "yes" : "no") +
      "</p>" +
      traffic(r) +
      '<p class="receiptdesk">' +
      counters
        .map(
          (n) =>
            names[n] +
            ": parent " +
            (r.desks[n].parent
              ? names[tasks[r.desks[n].parent].from]
              : "none") +
            ", awaits " +
            compact(r.desks[n].owed),
        )
        .join(" / ") +
      "</p></div>";
  }
  return html + "</section>";
}
function paint(msg = "") {
  const [rank, title, goal] = stage[s.phase];
  $("rank").textContent = rank;
  $("title").textContent = title;
  $("goal").textContent = goal;
  $("message").textContent = msg;
  $("scene").innerHTML =
    s.phase === "free"
      ? lab()
      : s.phase === "fog"
        ? fog()
        : s.phase === "storm"
          ? storm()
          : renderWatch();
  $("actions").innerHTML =
    s.phase === "free"
      ? '<a class="ticket" href="walk.html#at/yoru.html%23quay">Return to my street</a> ' +
        btn("replay", "Replay the night watch")
      : s.phase === "fog" && !s.revealed
        ? ""
        : btn("ring", "Ring the closing bell", "primary");
}
async function launch() {
  if (busy || s.phase !== "free") return;
  const tag = ++generation;
  busy = true;
  crew = null;
  workerError = "";
  paint();
  try {
    const result = await runCrew(s.route);
    if (tag !== generation) return;
    crew = result;
    receipt = crew.receipts.length - 1;
  } catch {
    if (tag !== generation) return;
    workerError = "worker";
  } finally {
    if (tag === generation) {
      busy = false;
      paint(
        crew
          ? "All three workers returned their receipts."
          : "The lab can be retried.",
      );
      $("scene")
        .querySelector("#receipt, [data-go=launch]")
        ?.focus({ preventScroll: true });
    }
  }
}
function fly(worldBefore, worldAfter, last) {
  const board = $("scene").querySelector(".map");
  if (
    !board ||
    !Element.prototype.animate ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const outgoing = worldAfter.river.filter(
    (k) => !worldBefore.river.includes(k),
  );
  const delivered = worldBefore.river.includes(last) ? [last] : [];
  for (const k of [...delivered, ...outgoing]) {
    const [a, b] = ends(k),
      [ax, ay] = pos[a],
      [bx, by] = pos[b],
      mx = (ax + bx) / 2,
      my = (ay + by) / 2;
    const sending = outgoing.includes(k),
      [x, y] = sending ? [ax, ay] : [mx, my],
      [tx, ty] = sending ? [mx, my] : [bx, by];
    const token = document.createElement("i");
    token.className = "flight " + (parse(k).kind === "ack" ? "blue" : "");
    token.textContent = parse(k).kind === "ack" ? "↩" : "✉";
    token.setAttribute("aria-hidden", "true");
    board.append(token);
    const anim = token.animate(
      [
        { left: x + "%", top: y + "%", opacity: 0.9 },
        { left: (x + tx) / 2 + "%", top: (y + ty) / 2 - 7 + "%", opacity: 1 },
        { left: tx + "%", top: ty + "%", opacity: 0 },
      ],
      { duration: 600, easing: "ease-out" },
    );
    anim.onfinish = () => token.remove();
  }
}
function handle(cmd) {
  if (restore()) {
    paint("Another window updated the quay. Read the current watch.");
    return;
  }
  if (cmd === "launch") {
    launch();
    return;
  }
  if (cmd === "replay" && s.phase === "free") {
    s = newState();
    s.earned = true;
    history = [];
    clearCrew();
    remember();
    paint("The first shift has opened. Your charm stays in the passport.");
    $("title").focus();
    return;
  }
  if (cmd.startsWith("look-") && counters.includes(cmd.slice(5))) {
    $("message").textContent = deskHint(cmd.slice(5));
    return;
  }
  const priorWorld = s.world;
  const before = s.phase,
    ledgerOpen = $("scene").querySelector(".ledger")?.open;
  const result = act(cmd);
  if (result.ok) {
    history.push(cmd);
    if (cmd.startsWith("route-")) clearCrew();
    remember();
  }
  paint(result.msg);
  if (result.ok && before === s.phase && priorWorld !== s.world)
    fly(priorWorld, s.world, s.last);
  if (before !== s.phase) {
    $("title").focus();
    return;
  }
  if (ledgerOpen) {
    const l = $("scene").querySelector(".ledger");
    if (l) l.open = true;
  }
  const focus = [...$("watch").querySelectorAll("[data-go]")].find(
    (b) => b.dataset.go === cmd && b.offsetWidth,
  );
  (
    focus ||
    $("scene").querySelector(".boat,.hut,.controls button") ||
    $("actions").querySelector("button")
  )?.focus({ preventScroll: true });
}
$("watch").addEventListener("click", (e) => {
  const el = e.target.closest("[data-go]");
  if (el) handle(el.dataset.go);
});
$("scene").addEventListener("change", (e) => {
  if (e.target.id === "receipt" && crew) {
    const i = Number(e.target.value);
    if (!crew.receipts[i]) return;
    receipt = i;
    paint();
    $("receipt").focus({ preventScroll: true });
  }
});
window.addEventListener("storage", (e) => {
  if ((e.key === saveKey || e.key === null) && restore())
    paint("The other window updated this watch.");
});
$("start").addEventListener("click", () => {
  $("watch").scrollIntoView({ block: "start" });
  $("title").focus({ preventScroll: true });
});
restore();
paint();
$("start").textContent = "Take the night watch ↓";
$("start").disabled = false;
