import {
  names,
  gate,
  probability,
  children,
  beamStep,
  runBeam,
  runCourier,
  inspect,
  matches,
  deliver,
  startWatch,
  expandWatch,
  certificate,
  mirror,
} from "./examples/kagaribi.mjs";
const $ = (id) => document.getElementById(id);
const pct = (p) => Number((p * 100).toFixed(4)) + "%";
const trail = (p) => p.path.map((id) => names[id]).join(" → ");
const key = "miko-kagaribi-climb-v1",
  stamp = "miko-kagaribi-v1/stamp/steps";
const fresh = () => ({
  phase: "greedy",
  width: 1,
  reserve: null,
  depth: 0,
  front: [gate()],
  hand: [],
  expanded: 0,
  frames: [],
  slips: {},
  selected: null,
  receipts: [],
  hint: false,
  watch: startWatch(),
  tiles: 0,
});
let s = fresh(),
  events = [];
const grades = {
  greedy: [
    "First climb · One lantern",
    "Follow the brightest trail",
    "A lantern keeps one plan alive. At each landing, light the child with the highest whole-route probability, then climb. Open the tag when you reach a parcel.",
  ],
  pair: [
    "Second climb · Two lanterns",
    "Keep two possible plans",
    "The pier was lost in the first climb. Pool children from every lit parent. Choose the two highest whole-route probabilities before climbing again.",
  ],
  rescue: [
    "Third climb · Koko’s order",
    "Find the parcel that really matches",
    "The gate allows eight parent expansions. Pick a search policy, step through its cuts and inspect the surviving tags. Dispatch only after both K17 and the crane seal match.",
  ],
  watch: [
    "Fourth climb · Lantern spirit",
    "Prove which route scores highest",
    "Start with a fresh, unpruned frontier. Open the unfinished prefix with the largest upper bound. Ring when no unopened route can beat the best complete route under raw probability.",
  ],
  mirror: [
    "Final chamber · Moon mirror",
    "Catch the spirit changing the score",
    "One short route is complete at 60%. A second has reached 40% with four possible extra tiles. The mirror scores routes by geometric mean per step. Decide whether the old stopping proof still works.",
  ],
  studio: [
    "Lantern keeper · Route book",
    "Night compass earned",
    "Compare every beam on the same search tree. Change a courier hint and see whether the route with Koko’s verified parcel survives.",
  ],
};
const btn = (cmd, label, cls = "", pressed) =>
  '<button type="button" data-cmd="' +
  cmd +
  '" class="' +
  cls +
  '"' +
  (pressed === undefined ? "" : ' aria-pressed="' + pressed + '"') +
  ">" +
  label +
  "</button>";
function startClimb(phase, width, reserve = null) {
  Object.assign(s, {
    phase,
    width,
    reserve,
    depth: 0,
    front: [gate()],
    hand: [],
    expanded: 0,
    frames: [],
    slips: {},
    selected: null,
  });
}
function draft() {
  return beamStep(s.front, s.width, s.reserve);
}
function climb(automatic) {
  if (s.depth === 3) throw Error("You have reached the parcel lockers.");
  const f = draft();
  if (
    !automatic &&
    (s.hand.length !== f.kept.length ||
      !f.kept.every((p) => s.hand.includes(p.id)))
  )
    throw Error(
      "Check the whole-route scores across all parents. Light the brightest " +
        f.kept.length +
        " before climbing.",
    );
  s.expanded += s.front.length;
  s.front = f.kept;
  s.frames.push(f);
  s.hand = [];
  s.depth++;
  return (
    "Lit " +
    s.front.map((p) => names[p.id]).join(" and ") +
    ". " +
    (f.cut.length
      ? f.cut.length +
        " candidate" +
        (f.cut.length === 1 ? " was" : "s were") +
        " pruned here."
      : "Every proposal fits.") +
    " " +
    s.expanded +
    " parent expansions so far."
  );
}
function act(cmd) {
  if (["greedy", "pair", "rescue"].includes(s.phase)) {
    if (cmd.startsWith("map/") && s.width) {
      const district = cmd.slice(4);
      if (!["market", "pier", "roof"].includes(district))
        throw Error("Choose a district on the map.");
      if (s.depth === 0 && s.phase !== "rescue") return act("pick/" + district);
      const paths = s.front.filter((p) => p.path[0] === district);
      if (!s.depth)
        return (
          "The " +
          names[district] +
          " is one of three proposed first steps. Light the next landing to see which survive."
        );
      return paths.length
        ? "On this trail · " +
            paths
              .map((p) => names[p.id] + " " + pct(probability(p)))
              .join(" / ") +
            "."
        : "No lantern remains on this trail. The search cannot expand it again during this climb.";
    }
    if (s.phase === "rescue" && !s.width) {
      if (cmd === "hint") {
        s.hint = true;
        return "Koko remembers a stair up to the rooftops. That is a search hint. The parcel tag still decides whether delivery is allowed.";
      }
      const options = {
        three: [3, null],
        four: [4, null],
        escort: [2, "roof"],
        all: [Infinity, null],
      };
      if (Object.hasOwn(options, cmd)) {
        const [width, reserve] = options[cmd];
        if (reserve && !s.hint)
          throw Error("Ask Koko where she last saw the courier first.");
        const cost = runBeam(width, reserve).expansions;
        if (cost > 8)
          throw Error(
            "All routes cost " +
              cost +
              " parent expansions in this district. You have eight.",
          );
        startClimb("rescue", width, reserve);
        return reserve
          ? "One lantern is reserved for the best available rooftop continuation. The other follows the score."
          : "Use the model’s whole-route scores at each landing.";
      }
    }
    if (s.phase === "rescue" && cmd === "repack" && !s.receipts.length) {
      startClimb("rescue", 0);
      return "Back at the gate. Change width or ask Koko for a hint.";
    }
    if (s.width && s.depth < 3) {
      if (cmd.startsWith("pick/") && s.phase !== "rescue") {
        const id = cmd.slice(5);
        if (!draft().candidates.some((p) => p.id === id))
          throw Error("Choose a candidate on this landing.");
        if (s.hand.includes(id)) s.hand = s.hand.filter((n) => n !== id);
        else if (s.width === 1) s.hand = [id];
        else if (s.hand.length >= s.width)
          throw Error(
            "Both lanterns are in use. Tap one lit trail to free its lantern first.",
          );
        else s.hand.push(id);
        return (
          s.hand.length +
          " of " +
          Math.min(s.width, draft().candidates.length) +
          " lanterns placed."
        );
      }
      if (cmd === "climb" && s.phase !== "rescue") return climb(false);
      if (cmd === "step" && s.phase === "rescue") return climb(true);
    }
    if (s.depth === 3) {
      if (cmd.startsWith("inspect/")) {
        const id = cmd.slice(8),
          slip = inspect(s.front, id);
        s.slips[id] = slip;
        s.selected = id;
        return (
          names[id] +
          " tag · " +
          slip.ticket +
          " · " +
          slip.seal +
          ". " +
          (matches(slip)
            ? "Both fields match. You can now dispatch."
            : "Koko needs K17 and a crane seal.")
        );
      }
      if (cmd === "send") {
        const previous = s.receipts;
        s.receipts = deliver(s.slips[s.selected], s.receipts);
        return previous === s.receipts
          ? "The dispatcher returned the original receipt. Koko has one parcel."
          : "Delivered to Koko. The dispatcher recorded exactly one receipt.";
      }
      if (cmd === "next" && s.phase !== "rescue") {
        const winner = s.front[0];
        if (!s.slips[winner.id])
          throw Error(
            "Inspect the highest-scoring locker before changing search policy.",
          );
        if (s.phase === "greedy") {
          startClimb("pair", 2);
          return "Michi lends Koko a second lantern. A runner-up can survive the first landing.";
        }
        startClimb("rescue", 0);
        return "The ferry route scored highest, but K71 belongs to another guest. Now search for the actual order.";
      }
      if (cmd === "proof" && s.phase === "rescue") {
        if (!s.receipts.length)
          throw Error("Find a matching tag and deliver Koko’s parcel first.");
        s.phase = "watch";
        return "The parcel is home. The spirit has a different question about the model’s route scores.";
      }
    }
  }
  if (s.phase === "watch") {
    if (cmd.startsWith("open/")) {
      const id = cmd.slice(5);
      if (s.watch.open[0]?.id !== id)
        throw Error(
          "Open the brightest unfinished prefix in this best-first watch. Its score is the largest remaining bound.",
        );
      s.watch = expandWatch(s.watch, id);
      return (
        "Opened " +
        names[id] +
        ". Read the best finished route beside the brightest unfinished prefix."
      );
    }
    if (cmd === "ring") {
      const { best, bound, proven } = certificate(s.watch);
      if (!best)
        throw Error(
          "No route has reached a locker. The watch needs a complete candidate first.",
        );
      if (!proven)
        throw Error(
          "Too soon. " +
            names[bound.id] +
            " still has a bound of " +
            pct(probability(bound)) +
            " above " +
            names[best.id] +
            " at " +
            pct(probability(best)) +
            ".",
        );
      s.phase = "mirror";
      return (
        names[best.id] +
        " is a maximum-score leaf. Its " +
        pct(probability(best)) +
        " clears the remaining bound of " +
        pct(bound ? probability(bound) : 0) +
        ". Koko’s parcel had a different winning condition."
      );
    }
  }
  if (s.phase === "mirror") {
    if (cmd === "seal")
      throw Error(
        "The average can rise as high-probability steps are added. A 40% unfinished prefix is not an upper bound on its final geometric mean.",
      );
    if (cmd === "extend" && s.tiles < 4) {
      s.tiles++;
      const m = mirror(s.tiles);
      return (
        "After " +
        m.length +
        " steps the detour scores " +
        pct(m.raw) +
        " by product and " +
        pct(m.normalized) +
        " by geometric mean."
      );
    }
    if (cmd === "short" || cmd === "long") {
      if (s.tiles !== 4)
        throw Error(
          "Extend the detour to its last tile before comparing the two complete routes.",
        );
      if (cmd === "short")
        throw Error(
          "60% wins on the raw product. The mirror asks for the geometric mean per step.",
        );
      s.phase = "studio";
      return "The long detour wins the mirror score. Koko hangs the night compass beside your single delivery receipt.";
    }
  }
  throw Error("Choose a move available on this landing.");
}
function restore() {
  try {
    const input = JSON.parse(sessionStorage.getItem(key) || "[]");
    if (!Array.isArray(input)) return;
    for (const cmd of input) {
      if (typeof cmd !== "string") break;
      try {
        act(cmd);
        events.push(cmd);
      } catch {
        break;
      }
    }
  } catch {}
}
const hud = (list) =>
  '<div class="hud">' +
  list
    .map(
      (str, i) =>
        '<span class="' + (i === 0 ? "lit" : "") + '">' + str + "</span>",
    )
    .join("") +
  "</div>";
const tag = (slip) => slip.ticket + " · " + slip.seal + " seal";
function historyView(frames) {
  if (!frames.length) return "";
  return (
    '<details class="journal"><summary>Trail journal · ' +
    frames.length +
    " landing" +
    (frames.length > 1 ? "s" : "") +
    "</summary>" +
    frames
      .map(
        (f, i) =>
          '<div class="panel"><b>Landing ' +
          (i + 1) +
          "</b><p>Lit · " +
          f.kept
            .map((p) => names[p.id] + " " + pct(probability(p)))
            .join(" / ") +
          '</p><p class="cut">Pruned · ' +
          (f.cut
            .map((p) => names[p.id] + " " + pct(probability(p)))
            .join(" / ") || "none") +
          "</p></div>",
      )
      .join("") +
    "</details>"
  );
}
function searchView() {
  if (!s.width) {
    return (
      hud([
        "Eight expansions available",
        "Delivery up to now · " + s.receipts.length,
      ]) +
      '<div class="panel"><h3>Choose your lanterns</h3><p>One expansion opens all proposals from one unfinished parent. With a wider beam you can keep more of those parents. A courier hint can also guide a small beam.</p><div class="controls">' +
      btn("three", "Beam of three") +
      btn("four", "Beam of four") +
      btn("all", "Explore every route") +
      '</div><div class="controls">' +
      btn("hint", "Ask Koko for a clue") +
      btn("escort", "Two lanterns + rooftop clue") +
      "</div>" +
      (s.hint
        ? '<p class="slip">Courier clue · Koko saw the parcel heading upstairs.</p>'
        : "") +
      "</div>"
    );
  }
  const summary = hud([
    "Landing " + s.depth + "/3",
    "Lanterns · " + s.width,
    "Parents expanded · " + s.expanded,
    "Deliveries · " + s.receipts.length,
  ]);
  if (s.depth < 3) {
    const manual = s.phase !== "rescue",
      f = draft();
    const groups = s.front
      .map(
        (parent) =>
          '<section class="lane" data-district="' +
          (parent.path[0] || "gate") +
          '"><h3>' +
          names[parent.id] +
          "</h3><p>Parent score · " +
          pct(probability(parent)) +
          "</p>" +
          children(parent)
            .map((p) => {
              const receipt =
                "<b>" +
                names[p.id] +
                "</b><small>" +
                pct(probability(parent)) +
                " × " +
                p.weight +
                "% = <strong>" +
                pct(probability(p)) +
                "</strong></small>";
              return manual
                ? btn("pick/" + p.id, receipt, "node", s.hand.includes(p.id))
                : '<p class="slip">' + receipt + "</p>";
            })
            .join("") +
          "</section>",
      )
      .join("");
    const cut = s.frames.at(-1)?.cut || [];
    return (
      summary +
      '<div class="lanes">' +
      groups +
      '</div><p class="status">' +
      (manual
        ? "Place " +
          f.kept.length +
          " lantern" +
          (f.kept.length === 1 ? "" : "s") +
          " before climbing. Tap a lit trail again to free its lantern."
        : s.reserve
          ? "Keep one rooftop continuation while it exists. Fill remaining space by score."
          : "Advance to see which candidates fit in this beam.") +
      "</p>" +
      (cut.length
        ? '<p class="cut">Left behind · ' +
          cut.map((p) => names[p.id]).join(" / ") +
          "</p>"
        : "") +
      historyView(s.frames)
    );
  }
  const results = s.front
    .map(
      (p, i) =>
        '<article class="slip"><strong>' +
        names[p.id] +
        " · " +
        pct(probability(p)) +
        '</strong><p class="route">' +
        trail(p) +
        "</p>" +
        btn(
          "inspect/" + p.id,
          s.slips[p.id] ? "Reread tag" : "Inspect parcel tag",
          "",
          s.selected === p.id,
        ) +
        (s.slips[p.id] ? "<p>" + tag(s.slips[p.id]) + "</p>" : "") +
        "</article>",
    )
    .join("");
  return (
    summary +
    '<h3>Surviving lockers</h3><p class="status">Highest route score first. Koko needs ticket K17 and a crane seal.</p><div class="terminal-list">' +
    results +
    "</div>" +
    (s.receipts.length
      ? '<p class="slip"><strong>Delivery receipt</strong>' +
        s.receipts[0].receipt +
        " · " +
        names[s.receipts[0].site] +
        " · one parcel</p>"
      : "") +
    historyView(s.frames)
  );
}
function watchView() {
  const c = certificate(s.watch);
  return (
    hud([
      "Score proof",
      "Parents expanded · " + s.watch.expanded.length,
      "Koko’s delivery receipts · " + s.receipts.length,
    ]) +
    '<div class="watchbox"><h3 class="spirit"><i aria-hidden="true">••</i> The spirit’s challenge</h3><p>Best complete route · <strong>' +
    (c.best ? names[c.best.id] + " " + pct(probability(c.best)) : "none yet") +
    "</strong></p><p>Largest unfinished bound · <strong>" +
    (c.bound
      ? names[c.bound.id] + " " + pct(probability(c.bound))
      : "none left") +
    '</strong></p><p class="status">Every extra step multiplies by at most one. A prefix can only lose raw probability.</p></div><h3>Open frontier</h3><div class="controls">' +
    s.watch.open
      .map((p) =>
        btn("open/" + p.id, names[p.id] + " · " + pct(probability(p))),
      )
      .join("") +
    '</div><p class="status">Opened · ' +
    (s.watch.expanded.map((id) => names[id]).join(" → ") || "none") +
    "</p>"
  );
}
function mirrorView() {
  const m = mirror(s.tiles);
  return (
    hud(["Moon mirror", "Detour · " + m.length + "/5 steps"]) +
    '<div class="moonwalk" aria-label="Detour tile progression">' +
    Array.from(
      { length: 5 },
      (_, i) =>
        '<span class="' +
        (i <= s.tiles ? "on" : "") +
        '">' +
        (i === s.tiles ? "✦ " : i < s.tiles ? "✓ " : "") +
        (i === 0 ? "40%" : "99%") +
        "</span>",
    ).join("") +
    '</div><div class="ledger"><div class="slip"><h3>Short gate</h3><p>Complete after one step · 60%</p><p>Raw 60% · Mean 60%</p></div><div class="slip"><h3>Moon detour</h3><p>First step 40% · each extra tile 99%</p><p>Raw <b>' +
    pct(m.raw) +
    "</b> · Mean <b>" +
    pct(m.normalized) +
    '</b></p></div></div><p class="status">Mean = exp(sum of log edge probabilities ÷ number of steps). A completed route includes every step to its exit.</p>'
  );
}
let labWidth = 2,
  labHint = "",
  labRoof = 15;
function atlasView() {
  const r = runBeam(labWidth, labHint || null, labRoof),
    valid = r.final.filter((p) => matches(inspect(r.final, p.id)));
  return (
    hud([
      "Parents expanded · " + r.expansions,
      "Live deliveries · " + s.receipts.length,
    ]) +
    '<p class="sample-result">Highest score · ' +
    names[r.final[0].id] +
    " " +
    pct(probability(r.final[0])) +
    " · Matching parcel retained · " +
    (valid.length ? names[valid[0].id] : "none") +
    "</p>" +
    r.frames
      .map(
        (f, i) =>
          '<div class="panel"><b>Landing ' +
          (i + 1) +
          "</b><p>Lit · " +
          f.kept
            .map((p) => names[p.id] + " " + pct(probability(p)))
            .join(" / ") +
          '</p><p class="cut">Dark · ' +
          (f.cut.map((p) => names[p.id]).join(" / ") || "none") +
          "</p></div>",
      )
      .join("")
  );
}
function rehearse() {
  const r = runCourier(labWidth, labHint || null, labRoof);
  const events = r.trace.map((e) => {
    if (e.action === "plan")
      return (
        "Planner · expanded " +
        e.expanded +
        " parents. Inspect " +
        e.candidates.map((id) => names[id]).join(" → ") +
        "."
      );
    if (e.action === "inspect")
      return (
        "Tag tool · " +
        names[e.slip.site] +
        " returned " +
        tag(e.slip) +
        ". Verifier · " +
        (e.matched ? "accept." : "reject.")
      );
    if (e.action === "dispatch")
      return (
        "Dispatch · " + e.receipt.receipt + " written to the rehearsal ledger."
      );
    return "Ask Koko · " + e.question;
  });
  $("rehearsal").innerHTML =
    "<ol>" +
    events.map((t) => "<li>" + t + "</li>").join("") +
    "</ol><p><b>Rehearsal receipts · " +
    r.receipts.length +
    "</b></p>";
}
function studioView() {
  return (
    '<span class="badge">✧ Night compass</span><h3>Replay a route policy</h3><div class="field"><label>Beam width <select id="lab-width">' +
    [1, 2, 3, 4, Infinity]
      .map(
        (n) =>
          '<option value="' +
          n +
          '"' +
          (labWidth === n ? " selected" : "") +
          ">" +
          (Number.isFinite(n) ? n : "All routes") +
          "</option>",
      )
      .join("") +
    '</select></label><label>Reserve one lantern <select id="lab-hint">' +
    [
      ["", "No hint"],
      ["roof", "Rooftop hint"],
      ["pier", "Pier hint"],
      ["market", "Market hint"],
    ]
      .map(
        ([v, t]) =>
          '<option value="' +
          v +
          '"' +
          (labHint === v ? " selected" : "") +
          ">" +
          t +
          "</option>",
      )
      .join("") +
    '</select></label></div><p><label>Model weight for rooftops <input id="lab-roof" type="range" min="5" max="65" step="5" value="' +
    labRoof +
    '"></label></p><p class="prior" id="weights">Market ' +
    (70 - labRoof) +
    "% · Pier 30% · Rooftops " +
    labRoof +
    '%</p><p class="status">Try moving model weight to the rooftops. Koko’s order, the tag register and the one delivery stay fixed.</p><div id="atlas" aria-live="polite">' +
    atlasView() +
    '</div><section class="panel"><h3>Give the policy to a courier agent</h3><p>Run the current settings with a fresh rehearsal ledger. Watch each tool call and the reason the harness delivers or asks for a clue.</p><button type="button" id="rehearse">Run the courier</button><div id="rehearsal" aria-live="polite"></div></section><a href="examples/kagaribi.mjs" download>Take the runnable search lab home</a>'
  );
}
const positions = {
  market: [16, 57],
  pier: [52, 47],
  roof: [84, 36],
  root: [48, 87],
};
function drawMap() {
  const map = $("trail-map");
  const active = ["greedy", "pair", "rescue"].includes(s.phase) && s.width > 0;
  map.hidden = !active;
  if (!active) return;
  const preview =
    s.depth < 3 && s.hand.length
      ? draft().candidates.filter((p) => s.hand.includes(p.id))
      : s.front;
  const lives = preview.map((p) => p.path[0] || "root");
  for (const pin of map.querySelectorAll(".pin")) {
    const id = pin.dataset.cmd.slice(4),
      lit = lives.includes(id);
    pin.classList.toggle("on", lit);
    pin.classList.toggle(
      "dim",
      s.depth > 0 && !s.front.some((p) => p.path[0] === id),
    );
    pin.setAttribute(
      "aria-label",
      names[id] +
        (s.depth === 0 && s.phase !== "rescue"
          ? " · place or remove a lantern"
          : " · inspect trail"),
    );
    map.querySelector('[data-road="' + id + '"]').classList.toggle("on", lit);
  }
  const chosen = s.front.find((p) => p.id === s.selected);
  const lead = chosen?.path[0] || lives[0] || "root",
    tail = lives.find((d) => d !== lead) || lead;
  for (const [id, spot, offset] of [
    ["michi-marker", lead, -3],
    ["koko-marker", tail, 3],
  ]) {
    const cat = $(id),
      [x, y] = positions[spot];
    cat.style.left = x + offset + "%";
    cat.style.top = y + "%";
  }
}
function paint(message = "") {
  const [stage, title, goal] = grades[s.phase];
  $("stage").textContent = stage;
  $("title").textContent = title;
  $("goal").textContent = goal;
  $("notice").textContent = message;
  drawMap();
  let controls = "";
  if (s.phase === "watch") {
    $("board").innerHTML = watchView();
    controls = btn("ring", "Ring the proof bell", "gold");
  } else if (s.phase === "mirror") {
    $("board").innerHTML = mirrorView();
    controls =
      btn("seal", "Claim the short route already wins") +
      (s.tiles < 4 ? btn("extend", "Light one more 99% tile", "gold") : "") +
      btn("short", "Choose short gate") +
      btn("long", "Choose moon detour");
  } else if (s.phase === "studio") {
    $("board").innerHTML = studioView();
    controls = btn("again", "Start a fresh climb");
  } else {
    $("board").innerHTML = searchView();
    if (s.width) {
      if (s.depth < 3)
        controls =
          s.phase === "rescue"
            ? btn("step", "Light the next landing", "gold")
            : btn("climb", "Climb with these lanterns", "gold");
      else
        controls =
          btn("send", "Dispatch selected parcel") +
          (s.phase === "rescue"
            ? btn("proof", "Challenge the lantern spirit", "gold")
            : btn(
                "next",
                s.phase === "greedy"
                  ? "Borrow a second lantern"
                  : "Take Koko’s delivery order",
                "gold",
              ));
      if (s.phase === "rescue" && !s.receipts.length)
        controls += btn("repack", "Return to gate and change policy");
    }
  }
  $("actions").innerHTML = controls;
}
const room = $("landing");
room.addEventListener("click", (e) => {
  if (e.target.closest("#rehearse") && s.phase === "studio") {
    rehearse();
    return;
  }
  const trigger = e.target.closest("[data-cmd]");
  if (!trigger) return;
  const cmd = trigger.dataset.cmd,
    phase = s.phase,
    depth = s.depth,
    starting = s.width;
  let msg;
  try {
    if (cmd === "again") {
      s = fresh();
      events = [];
      labWidth = 2;
      labHint = "";
      labRoof = 15;
      msg = "Michi lights a new lantern.";
    } else {
      msg = act(cmd);
      events.push(cmd);
    }
  } catch (err) {
    $("notice").textContent = err.message;
    return;
  }
  try {
    sessionStorage.setItem(key, JSON.stringify(events));
    if (s.phase === "studio") localStorage.setItem(stamp, "true");
  } catch {}
  paint(msg);
  const moved = s.phase !== phase || s.depth !== depth || s.width !== starting;
  if (moved) {
    $("title").focus({ preventScroll: true });
    room.scrollIntoView({ block: "start" });
    $("board").firstElementChild?.classList.add("spark");
  } else {
    const next = room.querySelector('[data-cmd="' + cmd + '"]');
    (next || $("title")).focus({ preventScroll: true });
  }
});
room.addEventListener("change", (e) => {
  if (e.target.id === "lab-width") labWidth = Number(e.target.value);
  else if (e.target.id === "lab-hint") labHint = e.target.value;
  else return;
  $("atlas").innerHTML = atlasView();
  $("rehearsal").replaceChildren();
});
room.addEventListener("input", (e) => {
  if (e.target.id !== "lab-roof") return;
  labRoof = Number(e.target.value);
  $("weights").textContent =
    "Market " + (70 - labRoof) + "% · Pier 30% · Rooftops " + labRoof + "%";
  $("atlas").innerHTML = atlasView();
  $("rehearsal").replaceChildren();
});
restore();
paint();
$("start").disabled = false;
$("start").textContent = events.length
  ? "Return to the lanterns ↓"
  : "Light the first lantern ↓";
$("start").onclick = () => {
  $("title").focus({ preventScroll: true });
  room.scrollIntoView({ block: "start" });
};
