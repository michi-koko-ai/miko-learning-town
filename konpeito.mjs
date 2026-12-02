import {
  tiles,
  totalRecipe,
  bagRecipe,
  downRecipe,
  shortcutRecipe,
  tickets,
  seals,
  compile,
  execute,
  pack,
  delivery,
  puzzleCheck,
  counterexample,
  pourState,
  consult,
} from "./examples/konpeito.mjs";
const key = "miko-konpeito-v1",
  $ = (s) => document.querySelector(s);
const starts = [[], ["guests", "rate", "plus"], [], downRecipe, [], bagRecipe];
const captions = [
  "Fill every guest’s tray",
  "Mend a mixed-up recipe",
  "Wake the rounding spirit",
  "Seal three festival orders",
  "The half-written ticket",
  "Open candy kitchen",
];
const missions = [
  "Michi guessed nine. Put Guests and Stars per guest on the slate, then Multiply. Run the recipe and count what reaches the trays.",
  "The model tried to add guests to stars per guest. Run its proposal to see the harness check. Repair the total, then use the pantry before buying more. Return the number of stars still missing.",
  "Two recipes buy the same number of bags on the lantern order. Change only the guest count. Find an order where rounding down leaves a guest short.",
  "Repair the bag recipe and fill three different orders with the same slate. A stamp needs enough sweets and the smallest number of whole bags.",
  "The guest count is blank. Run the saved recipe, then ask the organizer. Finish both replies to earn the Sugar-Star Abacus.",
  "Edit a festival ticket or the program. Compare the interpreter’s bag count with the actual guest trays.",
];
const allowed = [
  ["guests", "rate", "times", "twelve"],
  ["guests", "rate", "stock", "times", "plus", "short"],
  [],
  [
    "guests",
    "rate",
    "stock",
    "bag",
    "times",
    "plus",
    "short",
    "down",
    "up",
    "twelve",
  ],
  [],
  Object.keys(tiles),
];
const fresh = () => ({
  floor: 0,
  unlocked: 0,
  recipes: starts.map((p) => [...p]),
  sealed: [],
  certified: [...bagRecipe],
  nightRecipe: [...bagRecipe],
  evidence: [],
  trials: [],
  duel: null,
  beads: [],
  observed: null,
  guests: 4,
  chosen: "bridge",
  night: "blank",
  reply: "available",
  witnesses: [],
  badge: false,
  studio: { ...tickets.bridge },
});
function load() {
  let g = fresh();
  try {
    const v = JSON.parse(localStorage.getItem(key));
    if (!v) return g;
    if (Number.isInteger(v.unlocked))
      g.unlocked = Math.max(0, Math.min(5, v.unlocked));
    if (Number.isInteger(v.floor))
      g.floor = Math.max(0, Math.min(g.unlocked, v.floor));
    g.recipes = starts.map((p, i) =>
      Array.isArray(v.recipes?.[i])
        ? v.recipes[i].filter((x) => allowed[i].includes(x)).slice(0, 15)
        : [...p],
    );
    g.guests =
      Number.isInteger(v.guests) && v.guests >= 1 && v.guests <= 8
        ? v.guests
        : 4;
    if (seals.includes(v.chosen)) g.chosen = v.chosen;
    g.sealed = seals.filter(
      (id) =>
        v.sealed?.includes(id) &&
        delivery(g.recipes[3], tickets[id]).tray?.accepted,
    );
    if (
      Array.isArray(v.certified) &&
      seals.every((id) => delivery(v.certified, tickets[id]).tray?.accepted)
    )
      g.certified = [...v.certified];
    g.trials = Array.from({ length: 8 }, (_, i) => i + 1).filter((n) =>
      v.trials?.includes(n),
    );
    g.beads = g.trials.filter(
      (n) => v.beads?.includes(n) && counterexample(n).separates,
    );
    if (v.duel?.guests === g.guests && g.trials.includes(g.guests)) {
      g.duel = pourState(g.guests, v.duel.opened === true, v.duel.moves);
    }
    if (
      Array.isArray(v.nightRecipe) &&
      seals.every((id) => delivery(v.nightRecipe, tickets[id]).tray?.accepted)
    )
      g.nightRecipe = [...v.nightRecipe];
    g.evidence = [0, 1].filter(
      (i) =>
        v.evidence?.includes(i) &&
        puzzleCheck(g.recipes[i], i ? "short" : "total"),
    );
    if (g.trials.includes(4) && g.beads.length) g.evidence.push(2);
    if ([5, 7].includes(v.observed)) g.observed = v.observed;
    if (["blank", "waiting", "answered", "hold", "signed"].includes(v.night))
      g.night = v.night;
    if (["answered", "signed"].includes(g.night) && g.observed === null)
      g.night = "waiting";
    if (["seven", "unavailable"].includes(v.reply)) g.reply = v.reply;
    g.witnesses = ["hold", "signed"].filter((x) => v.witnesses?.includes(x));
    g.badge = v.badge === true && g.witnesses.length === 2;
    for (const [k, min, max] of [
      ["guests", 1, 8],
      ["rate", 1, 5],
      ["stock", 0, 25],
      ["bag", 1, 8],
    ]) {
      const n = v.studio?.[k];
      if (Number.isInteger(n) && n >= min && n <= max) g.studio[k] = n;
    }
  } catch {}
  return g;
}
let game = load(),
  report = "",
  picked = null;
const persist = () => {
  try {
    localStorage.setItem(key, JSON.stringify(game));
  } catch {}
};
const button = (a, label, cls = "action") =>
  '<button type="button" data-act="' +
  a +
  '" class="' +
  cls +
  '">' +
  label +
  "</button>";
const wrap = (title, body, bad = false) =>
  '<div class="result' +
  (bad ? " bad" : "") +
  '"><h3>' +
  title +
  "</h3>" +
  body +
  "</div>";
const ticket = (t) =>
  '<article class="ticket"><h3>' +
  t.name +
  '</h3><div class="facts">' +
  [
    ["guests", "guests"],
    ["rate", "stars per guest"],
    ["stock", "pantry stars"],
    ["bag", "stars per bag"],
  ]
    .map(([k, u]) => "<span><b>" + (t[k] ?? "blank") + "</b> " + u + "</span>")
    .join("") +
  "</div></article>";
function trace(run) {
  if (!run.trace.length) return "";
  return (
    "<details><summary>Follow " +
    run.trace.length +
    ' executed tiles</summary><ol class="trace">' +
    run.trace
      .map(
        (s) =>
          "<li>" +
          tiles[s.id].label +
          " → " +
          s.value +
          " " +
          s.unit +
          " · slate [" +
          s.stack.join(", ") +
          "]</li>",
      )
      .join("") +
    "</ol></details>"
  );
}
function trays(t, served, duel = null) {
  const colors = ["#df8580", "#89bda7", "#edbd5d", "#bd9bc1"];
  return (
    '<div class="tray-groups" aria-label="Guest trays">' +
    Array.from({ length: t.guests }, (_, i) => {
      const start = i * t.rate,
        n = duel
          ? duel.counts[i]
          : Math.max(0, Math.min(t.rate, served - start));
      return (
        (duel?.opened && !duel.won
          ? '<button type="button" data-pour="' +
            i +
            '" class="tray" aria-label="Give one star to guest ' +
            (i + 1) +
            '">'
          : '<div class="tray">') +
        "<small>Guest " +
        (i + 1) +
        " · " +
        n +
        "/" +
        t.rate +
        "</small>" +
        Array.from(
          { length: t.rate },
          (_, j) =>
            '<i aria-hidden="true" class="star ' +
            (j < n ? "" : "empty") +
            '" style="--sweet:' +
            colors[i % 4] +
            ";--delay:" +
            ((start + j) % 6) * 35 +
            'ms"></i>',
        ).join("") +
        (duel?.opened && !duel.won ? "</button>" : "</div>")
      );
    }).join("") +
    "</div>"
  );
}
function scoop(t, p) {
  return (
    "<p><b>" +
    p.bags +
    " whole " +
    (p.bags === 1 ? "bag" : "bags") +
    "</b> · " +
    p.pantryUsed +
    " from the pantry · " +
    p.filled +
    "/" +
    p.requested +
    " stars served</p>" +
    trays(t, p.filled) +
    "<p>" +
    (p.short
      ? p.short + " stars are missing."
      : p.accepted
        ? p.spare +
          " spare stars from the bought bags. Every guest has a full tray."
        : "One or more whole bags could stay at the shop.") +
    "</p>"
  );
}
function mistake(r) {
  if (r.status === "rejected")
    return wrap(
      "Harness stopped the recipe",
      "<p>Tile " +
        (r.checked.index + 1) +
        " · " +
        r.checked.reason +
        "</p><p>Executed tiles: 0.</p>",
      true,
    );
  if (r.status === "missing")
    return wrap(
      "A fact is missing",
      "<p>The ticket has no " +
        tiles[r.field].label.toLowerCase() +
        ". The agent needs an observation before it can quote an order.</p>" +
        trace(r),
      true,
    );
  return wrap("Check the ticket", "<p>" + r.reason + "</p>", true);
}
function bench(i) {
  const program = game.recipes[i],
    expected = i < 2 ? "stars" : "bags",
    check = compile(program, expected);
  return (
    '<section class="workbench"><h3>Recipe slate</h3><p>Tap a tile to append it, or drag it into a slot. Tap a fitted tile to remove it. Each operation uses the two latest quantities.</p><div class="pieces" aria-label="Available tiles">' +
    allowed[i]
      .map(
        (id) =>
          '<button draggable="true" type="button" class="tile" data-pick="' +
          id +
          '" data-kind="' +
          (tiles[id].expects ? "op" : "read") +
          '">' +
          tiles[id].label +
          "</button>",
      )
      .join("") +
    '</div><div class="rack" aria-label="Your program" data-drop="end">' +
    (program.length
      ? program
          .map(
            (id, j) =>
              '<button type="button" class="tile" data-remove="' +
              j +
              '" data-drop="' +
              j +
              '" aria-label="Remove tile ' +
              (j + 1) +
              ", " +
              tiles[id].label +
              '"><small>' +
              (j + 1) +
              "</small> " +
              tiles[id].label +
              "</button>",
          )
          .join("")
      : "<span>Drop your first ticket value here.</span>") +
    '</div><p class="formula">' +
    (check.ok
      ? check.formula + " → " + check.unit
      : "Output requested · " + expected) +
    '</p><div class="controls">' +
    button(
      "run",
      i === 3 ? "Run and check this delivery" : "Run recipe",
      "button",
    ) +
    button("undo", "Undo last tile", "quiet") +
    button("reset", "Restore starting slate", "quiet") +
    "</div></section>"
  );
}
function adjustable(value) {
  return (
    '<label class="adjust">Guests on the ticket · <output id="guest-count">' +
    value +
    '</output><input id="guests" type="range" min="1" max="8" step="1" value="' +
    value +
    '"></label>' +
    button("compare", "Release both sugar chutes", "button")
  );
}
function twinReport(result, feedback = "") {
  const d = game.duel;
  const battle =
    result.separates && d
      ? '<div class="duel"><span class="comet" aria-hidden="true">•ᴗ•</span><p class="over">Star spirit duel</p><h3>' +
        (d.won ? "Comet gives you a sugar bead" : "Comet guards the last bag") +
        "</h3><p>" +
        (d.won
          ? "Every tray is full. " + d.bagLeft + " stars stay in the bag."
          : d.opened
            ? "Tap a tray with an empty spot to give its guest one star."
            : "Open one extra bag, then give the missing stars to the guests who need them.") +
        '</p><p class="meter"><b>' +
        d.empty +
        " empty spots</b> · " +
        (d.opened ? d.bagLeft + " in the open bag" : "bag sealed") +
        "</p>" +
        (!d.opened ? button("open-bag", "Open the extra bag", "button") : "") +
        trays(result.ticket, result.floor.tray.filled, d) +
        (feedback ? "<p>" + feedback + "</p>" : "") +
        "</div>"
      : trays(result.ticket, result.floor.tray.filled);
  const side = (title, p) =>
    '<div class="result' +
    (p.short ? " bad" : "") +
    '"><h3>' +
    title +
    "</h3><p>" +
    p.bags +
    " bags · " +
    p.filled +
    "/" +
    p.requested +
    " stars served</p><p>" +
    (p.short ? p.short + " missing" : p.spare + " spare") +
    "</p></div>";
  return (
    '<div class="twins">' +
    side("Round down", result.floor.tray) +
    side("Round up", result.ceil.tray) +
    "</div>" +
    battle +
    "<p>" +
    (result.separates
      ? "A second ticket exposed the error. Round down left empty spots. Round up bought the extra bag."
      : "Both recipes passed this order. Change the guest count to find a difference.") +
    "</p>"
  );
}
const nightTicket = () => ({
  ...tickets.bridge,
  name: "Moon-viewing crew",
  guests: ["answered", "signed"].includes(game.night) ? game.observed : null,
});
function nightBoard() {
  const n = game.night,
    t = nightTicket();
  let s =
    ticket(t) +
    '<p class="formula">' +
    compile(game.nightRecipe, "bags").formula +
    "</p>";
  if (n === "blank")
    return s + button("inspect", "Run the saved recipe", "button");
  if (n === "waiting")
    return (
      s +
      '<p>The organizer holds the attendance slip. Choose a reply to rehearse.</p><label>Organizer’s reply <select id="reply"><option value="available">Five guests confirmed</option><option value="seven" ' +
      (game.reply === "seven" ? "selected" : "") +
      '>Seven guests confirmed</option><option value="unavailable" ' +
      (game.reply === "unavailable" ? "selected" : "") +
      '>Attendance still unknown</option></select></label><div class="controls">' +
      button("assume", "Assume zero guests", "quiet") +
      button("ask", "Ask the organizer", "button") +
      "</div>"
    );
  if (n === "answered")
    return (
      s + button("resume", "Run again with the observed head count", "button")
    );
  if (n === "hold")
    return (
      s +
      wrap(
        "Order held",
        "<p>Attendance is still unknown. Koko kept the ticket open and issued no bag receipt.</p>",
      )
    );
  const d = delivery(game.nightRecipe, t);
  return (
    s + wrap("Signed moon-viewing receipt", scoop(t, d.tray) + trace(d.run))
  );
}
function studio() {
  const specs = [
    ["guests", "Guests", 1, 8],
    ["rate", "Stars per guest", 1, 5],
    ["stock", "Pantry stars", 0, 25],
    ["bag", "Stars per bag", 1, 8],
  ];
  return (
    '<div class="sliders">' +
    specs
      .map(
        ([id, label, min, max]) =>
          "<label>" +
          label +
          ' · <output id="out-' +
          id +
          '">' +
          game.studio[id] +
          '</output><input type="range" data-field="' +
          id +
          '" min="' +
          min +
          '" max="' +
          max +
          '" value="' +
          game.studio[id] +
          '"></label>',
      )
      .join("") +
    "</div>" +
    bench(5) +
    '<details class="result"><summary>Comet’s three-stamp trick</summary><p>This eleven-tile program buys the right bags on all three stamped tickets. It never reads Guests. Load it and change only the guest count to see what breaks.</p>' +
    button("trick", "Load the shortcut", "quiet") +
    button("seven", "Try seven guests", "quiet") +
    "</details>"
  );
}
function draw(focus = false) {
  const i = game.floor;
  $("#floor").textContent =
    i === 5 ? "Recipe workshop" : "Floor " + (i + 1) + " of 5";
  $("#progress").textContent = game.badge
    ? "✦ Sugar-Star Abacus"
    : Math.min(5, game.unlocked) + " / 5 floors";
  $("#room-title").textContent = captions[i];
  $("#task").textContent = missions[i];
  let s = "";
  if (i <= 1)
    s =
      ticket(i === 0 ? tickets.matsuri : tickets.drums) +
      (i === 0
        ? '<details class="result"><summary>Pour Michi’s guess of nine</summary>' +
          trays(tickets.matsuri, 9) +
          "<p>Three empty spots. Try a recipe that reads the ticket.</p></details>"
        : "") +
      bench(i);
  if (i === 2)
    s =
      ticket({ ...tickets.matsuri, guests: game.guests }) +
      adjustable(game.guests) +
      '<p class="legend">Orders compared · ' +
      (game.trials.join(", ") || "none") +
      " guests. Check the four-guest baseline and one case where the recipes disagree.</p>";
  if (i === 3)
    s =
      '<div class="tabs" aria-label="Festival orders">' +
      seals
        .map(
          (id) =>
            '<button class="tab" data-ticket="' +
            id +
            '" aria-pressed="' +
            (id === game.chosen) +
            '">' +
            tickets[id].name +
            (game.sealed.includes(id) ? " ✓" : "") +
            "</button>",
        )
        .join("") +
      "</div>" +
      ticket(tickets[game.chosen]) +
      bench(i) +
      '<p class="legend">' +
      game.sealed.length +
      " / 3 sealed with this recipe</p>";
  if (i === 4)
    s =
      nightBoard() +
      '<p class="legend">' +
      game.witnesses.length +
      " / 2 replies observed</p>";
  if (i === 5) s = studio();
  $("#board").innerHTML = s;
  $("#report").innerHTML =
    report ||
    (i === 2 && game.duel ? twinReport(counterexample(game.guests)) : "");
  const pass =
    i <= 2
      ? game.evidence.includes(i)
      : i === 3
        ? game.sealed.length === 3
        : i === 4
          ? game.badge
          : false;
  let next = pass
    ? button(
        "next",
        i === 4 ? "Open the candy kitchen →" : "Climb to the next floor →",
        "button",
      )
    : "";
  if (i === 4 && ["hold", "signed"].includes(game.night))
    next += button("other", "Try the other reply", "quiet");
  if (game.badge && i >= 4)
    next += '<span class="reward">✦ Sugar-Star Abacus earned</span> <a href="walk.html#at/kagami.html%23bridge">Test a question at Kagami Lantern Parade →</a>';
  if (game.unlocked > 0)
    next +=
      '<label>Revisit a floor <select id="visit">' +
      captions
        .slice(0, game.unlocked + 1)
        .map(
          (n, k) =>
            '<option value="' +
            k +
            '" ' +
            (k === i ? "selected" : "") +
            ">" +
            n +
            "</option>",
        )
        .join("") +
      "</select></label>";
  $("#next").innerHTML = next;
  if (focus) $("#room-title").focus();
}
function edit(program) {
  const i = game.floor;
  if (!allowed[i]?.length) return;
  if (program.length > 15) {
    report = wrap(
      "The slate is full",
      "<p>Remove a tile to make room.</p>",
      true,
    );
    draw();
    return;
  }
  game.recipes[i] = program;
  game.evidence = game.evidence.filter((n) => n !== i);
  if (i === 3) game.sealed = [];
  report = "";
  draw();
  persist();
}
function run() {
  const i = game.floor,
    t =
      i === 0
        ? tickets.matsuri
        : i === 1
          ? tickets.drums
          : i === 3
            ? tickets[game.chosen]
            : game.studio;
  const r = execute(game.recipes[i], t, i < 2 ? "stars" : "bags");
  if (r.status !== "done") {
    report = mistake(r);
    return;
  }
  if (i === 0 || i === 1) {
    const right = puzzleCheck(game.recipes[i], i ? "short" : "total");
    const badOrder = Object.values(tickets).find((k) => {
      const expected = i
        ? Math.max(0, k.guests * k.rate - k.stock)
        : k.guests * k.rate;
      return execute(game.recipes[i], k, "stars").value !== expected;
    });
    let feedback =
      "<p>The interpreter returned <b>" + r.value + " stars</b>.</p>";
    if (i === 0) feedback += trays(t, r.value);
    if (right) {
      if (!game.evidence.includes(i)) game.evidence.push(i);
      feedback +=
        "<p>" +
        (i
          ? "Twelve requested minus five from the pantry leaves seven to buy. Surplus stock leaves zero to buy."
          : "Four groups of three make twelve. The same recipe gives fifteen for the five bridge dancers.") +
        "</p>";
    } else if (badOrder) {
      const out = execute(game.recipes[i], badOrder, "stars"),
        want = i
          ? Math.max(0, badOrder.guests * badOrder.rate - badOrder.stock)
          : badOrder.guests * badOrder.rate;
      feedback +=
        "<p>Try " +
        badOrder.name +
        ": " +
        badOrder.guests +
        " guests × " +
        badOrder.rate +
        ", pantry " +
        badOrder.stock +
        ". This slate returns " +
        out.value +
        "; the order needs " +
        want +
        ". Use values from the ticket.</p>";
    }
    report = wrap(
      right ? "Recipe checked" : "It runs. Try a second order.",
      feedback + trace(r),
      !right,
    );
    return;
  }
  const p = pack(t, r.value);
  if (i === 3 && p.accepted && !game.sealed.includes(game.chosen))
    game.sealed.push(game.chosen);
  if (i === 3 && game.sealed.length === 3)
    game.certified = [...game.recipes[3]];
  report = wrap(
    p.accepted
      ? "A full tray for every guest"
      : p.short
        ? "The rounding spirit found a gap"
        : "A whole bag was unnecessary",
    scoop(t, p) + trace(r),
    !p.accepted,
  );
}
$("#counter").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const i = game.floor,
    a = b.dataset.act,
    pg = game.recipes[i];
  if (b.dataset.pick) {
    edit([...pg, b.dataset.pick]);
    $("#board [data-pick=" + b.dataset.pick + "]")?.focus({
      preventScroll: true,
    });
    return;
  }
  if (b.dataset.remove != null) {
    edit(pg.filter((_, k) => k !== Number(b.dataset.remove)));
    return;
  }
  if (b.dataset.ticket) {
    game.chosen = b.dataset.ticket;
    report = "";
  } else if (a === "undo" || a === "reset") {
    edit(a === "undo" ? pg.slice(0, -1) : [...starts[i]]);
    return;
  } else if (a === "run") run();
  else if (a === "compare") {
    const res = counterexample(game.guests);
    game.duel = pourState(game.guests);
    report = twinReport(res);
    if (!game.trials.includes(game.guests)) game.trials.push(game.guests);
  } else if (a === "open-bag" || b.dataset.pour != null) {
    const old = game.duel;
    if (!old) return;
    const moves =
      b.dataset.pour != null
        ? [...old.moves, Number(b.dataset.pour)]
        : old.moves;
    game.duel = pourState(game.guests, true, moves);
    const full =
      b.dataset.pour != null && game.duel.moves.length === old.moves.length;
    if (game.duel.won && !game.beads.includes(game.guests))
      game.beads.push(game.guests);
    report = twinReport(
      counterexample(game.guests),
      full ? "This tray is full. Choose one with an empty spot." : "",
    );
  } else if (a === "trick") {
    game.studio = { ...tickets.bridge };
    edit([...shortcutRecipe]);
    return;
  } else if (a === "seven") {
    game.studio = { ...tickets.bridge, guests: 7 };
    run();
  } else if (a === "inspect") {
    const d = delivery(game.nightRecipe, nightTicket());
    report =
      d.run.status === "done"
        ? wrap(
            "Calculation finished without attendance",
            "<p>The slate quoted " +
              d.run.value +
              " bags without reading Guests. The packing check still needs the actual head count.</p>",
            true,
          )
        : mistake(d.run);
    game.night = "waiting";
  } else if (a === "assume") {
    report = wrap(
      "No observation yet",
      "<p>A blank field can also mean the guests have not replied. Ask before quoting bags.</p>",
      true,
    );
  } else if (a === "ask") {
    const res = consult(
      nightTicket(),
      game.reply === "available" ? 5 : game.reply === "seven" ? 7 : null,
    );
    game.observed = res.ticket.guests;
    if (res.status === "held") {
      game.night = "hold";
      if (!game.witnesses.includes("hold")) game.witnesses.push("hold");
      report = "";
    } else {
      game.night = "answered";
      report = wrap(
        "Organizer’s observation",
        "<p>The head count on the ticket is now " +
          game.observed +
          ". Reuse the saved recipe.</p>",
      );
    }
  } else if (a === "resume") {
    const d = delivery(game.nightRecipe, nightTicket());
    if (d.tray?.accepted) {
      game.night = "signed";
      if (!game.witnesses.includes("signed")) game.witnesses.push("signed");
      report = "";
    } else {
      report = wrap(
        "Three stamps missed this case",
        scoop(nightTicket(), d.tray) +
          "<p>Attendance changed. A recipe that ignores Guests can pass the practice orders and still leave a tray empty.</p>" +
          button("repair-night", "Fit the worked recipe to this ticket"),
        true,
      );
    }
  } else if (a === "repair-night") {
    game.nightRecipe = [...bagRecipe];
    report = wrap(
      "Recipe repaired",
      "<p>The new slate reads Guests and Stars per guest. Run it on the organizer’s saved reply.</p>",
    );
  } else if (a === "other") {
    game.reply = game.night === "signed" ? "unavailable" : "available";
    game.night = "blank";
    game.observed = null;
    report = "";
  } else if (a === "next") {
    if (i === 3) {
      game.nightRecipe = [...game.certified];
      game.night = "blank";
      game.observed = null;
    }
    game.floor = Math.min(5, i + 1);
    game.unlocked = Math.max(game.unlocked, game.floor);
    report = "";
    draw(true);
    persist();
    return;
  }
  if (
    game.trials.includes(4) &&
    game.beads.length &&
    !game.evidence.includes(2)
  )
    game.evidence.push(2);
  if (game.witnesses.length === 2) game.badge = true;
  draw();
  persist();
  if (b.dataset.pour != null && !game.duel.won)
    $("#report [data-pour='" + b.dataset.pour + "']")?.focus({
      preventScroll: true,
    });
  if (a === "open-bag")
    $("#report [data-pour]")?.focus({ preventScroll: true });
  if (a === "run" || a === "compare" || a === "assume")
    $("#report").scrollIntoView({ block: "nearest", behavior: "instant" });
});
$("#board").addEventListener("input", (e) => {
  if (e.target.id === "guests") {
    game.guests = Number(e.target.value);
    game.duel = null;
    report = "";
    $("#guest-count").textContent = game.guests;
    $("#board .ticket .facts span b").textContent = game.guests;
    $("#report").replaceChildren();
    persist();
  }
  const field = e.target.dataset.field;
  if (field) {
    game.studio[field] = Number(e.target.value);
    $("#out-" + field).textContent = game.studio[field];
    report = "";
    $("#report").replaceChildren();
    persist();
  }
});
$("#counter").addEventListener("change", (e) => {
  if (e.target.id === "visit") {
    game.floor = Number(e.target.value);
    report = "";
    draw(true);
    persist();
  }
  if (e.target.id === "reply") {
    game.reply = e.target.value;
    persist();
  }
});
$("#board").addEventListener("dragstart", (e) => {
  picked = e.target.closest("[data-pick]")?.dataset.pick || null;
  if (picked) e.dataTransfer.setData("text/plain", picked);
});
$("#board").addEventListener("dragover", (e) => {
  if (picked && e.target.closest("[data-drop]")) {
    e.preventDefault();
    $("#board .rack").classList.add("drag");
  }
});
$("#board").addEventListener("dragend", () => {
  picked = null;
  $("#board .rack")?.classList.remove("drag");
});
$("#board").addEventListener("drop", (e) => {
  const slot = e.target.closest("[data-drop]");
  if (!slot || !allowed[game.floor].includes(picked)) return;
  e.preventDefault();
  const pg = [...game.recipes[game.floor]],
    at = slot.dataset.drop === "end" ? pg.length : Number(slot.dataset.drop);
  pg.splice(at, 0, picked);
  picked = null;
  edit(pg);
});
window.addEventListener("storage", (e) => {
  if (e.key === key) {
    game = load();
    report = "";
    draw();
  }
});
draw();
