import {
  broken,
  repaired,
  original,
  reordered,
  keys,
  lines,
  validRecipe,
  openOrder,
  step,
  reply,
  retry,
  runUntilPause,
  counts,
  checkRecipe,
  nightWatch,
} from "./examples/yamabiko.mjs";
const $ = (s) => document.querySelector(s),
  storage = "miko-yamabiko-v1";
const titles = [
  "Catch the oven echo",
  "Move the approval gate",
  "Untangle Koko’s two replies",
  "Beat the midnight echo",
  "Make your own shift",
];
const tasks = [
  "Michi’s model proposed one delivery. Watch where the runtime goes after Koko says yes. Explain how a single order baked twice.",
  "Rearrange four instructions. A yes should make one bun and one delivery. A no should use neither tool. Test both replies.",
  "Koko wants paper wrapping and declines delivery. Keep her two answers attached to the questions she actually heard when the bakery changes its recipe.",
  "The echo steals a tool reply after the courier has accepted the order. Give each operation a key. Prove that two different customers get one delivery each and a third customer can decline.",
  "Set up a shift, step through its recipe and speak for the guest. Compare the runtime trace with the receipts the oven and courier keep.",
];
const names = {
  wrap: "Wrap the bun?",
  send: "Send this order?",
  guard: "Check approval",
  bake: "Bake a moon bun",
  ship: "Give it to the courier",
};
const keyNames = {
  none: "No receipt key",
  attempt: "Ticket + action + attempt",
  order: "Ticket + action",
  shared: "Action only",
};
const yes = (v) => (v ? "Yes" : "No");
const initial = () => ({
  floor: 0,
  seals: [false, false, false, false],
  guess: 0,
  tape: [],
  recipe: [...broken],
  tested: false,
  slotStage: 0,
  version: "swap",
  sawSwap: false,
  identified: false,
  policy: "none",
  night: false,
  studioRecipe: "two",
  studioKey: "none",
  studioFault: "none",
  studioTape: [],
});
function restore() {
  const g = initial();
  try {
    const v = JSON.parse(localStorage.getItem(storage));
    if (!v) return g;
    for (const k of ["sawSwap", "identified", "tested", "night"])
      g[k] = v[k] === true;
    for (let i = 0; i < 4; i++)
      g.seals[i] = v.seals?.[i] === true && (i === 0 || g.seals[i - 1]);
    const max = g.seals.filter(Boolean).length;
    g.floor = Number.isInteger(v.floor)
      ? Math.max(0, Math.min(max, v.floor))
      : 0;
    if ([0, 1, 2, 3].includes(v.guess)) g.guess = v.guess;
    for (const k of ["tape", "studioTape"])
      if (Array.isArray(v[k]))
        g[k] = v[k]
          .filter((a) => ["step", "run", "yes", "no", "retry"].includes(a))
          .slice(0, 120);
    if (validRecipe(v.recipe) && v.recipe.length === 4)
      g.recipe = [...v.recipe];
    if ([0, 1, 2].includes(v.slotStage)) g.slotStage = v.slotStage;
    if (["swap", "pin"].includes(v.version)) g.version = v.version;
    if (keys.includes(v.policy)) g.policy = v.policy;
    if (keys.includes(v.studioKey)) g.studioKey = v.studioKey;
    if (["two", "broken", "repaired"].includes(v.studioRecipe))
      g.studioRecipe = v.studioRecipe;
    if (["none", "bake", "ship"].includes(v.studioFault))
      g.studioFault = v.studioFault;
  } catch {}
  return g;
}
let g = restore(),
  notice = "",
  moving = null;
function save() {
  try {
    localStorage.setItem(storage, JSON.stringify(g));
  } catch {}
}
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const btn = (act, label, style = "") =>
  '<button type="button" data-act="' +
  act +
  '" class="' +
  style +
  '">' +
  label +
  "</button>";
const pick = (attr, key, label, selected) =>
  '<button type="button" data-' +
  attr +
  '="' +
  key +
  '" aria-pressed="' +
  (key === selected) +
  '">' +
  label +
  "</button>";
const say = (title, detail, good = false) => {
  notice =
    '<div class="notice ' +
    (good ? "good" : "") +
    '"><b>' +
    title +
    "</b>" +
    detail +
    "</div>";
};
const choices = (set, attr, selected) =>
  '<div class="buttons">' +
  Object.entries(set)
    .map(([k, v]) => pick(attr, k, v, selected))
    .join("") +
  "</div>";
const note = (title, text) =>
  '<div class="slip"><b>' + title + "</b><small>" + text + "</small></div>";
const why = (s) => s.log.at(-1)?.reason || "";
function eventText(e) {
  const action = e.op ? names[e.op] : "";
  switch (e.event) {
    case "wait":
      return "Pause at reply slot " + (e.slot + 1) + ". Ask “" + action + "”";
    case "reply":
      return "Koko answered " + yes(e.value) + " to “" + action + "”";
    case "read":
      return (
        "Slot " +
        (e.slot + 1) +
        " returns " +
        yes(e.value) +
        " from “" +
        names[e.origin] +
        "” to “" +
        action +
        "”"
      );
    case "effect":
      return (
        "Tool made receipt #" +
        e.id +
        " · " +
        action +
        (e.key ? " · " + e.key : "")
      );
    case "reuse":
      return "Tool found receipt #" + e.id + " again · " + e.key;
    case "reenter":
      return "Enter the recipe again at line 1.";
    case "guard":
      return "Koko approved. Continue.";
    case "hold":
      return "Koko declined. End this order.";
    case "lost":
      return "Receipt reached the tool ledger. The worker lost its reply.";
    case "invalid":
      return e.reason;
    case "done":
      return "Save the completed node.";
    default:
      return "";
  }
}
function simulate(tape, settings) {
  let s = openOrder(settings);
  for (const act of tape) {
    if (act === "step") s = step(s);
    if (act === "run") s = runUntilPause(s);
    if (act === "yes" || act === "no") s = reply(s, s.ticket, act === "yes");
    if (act === "retry") s = retry(s);
  }
  return s;
}
const options = () => ({
  recipe: { two: original, repaired, broken }[g.studioRecipe],
  policy: g.studioKey,
  fault: g.studioFault === "none" ? null : g.studioFault,
});
const current = () =>
  g.floor === 4
    ? simulate(g.studioTape, options())
    : simulate(g.tape, { recipe: broken });
const statusNames = {
  running: "Ready",
  waiting: "Waiting for Koko",
  crashed: "Worker stopped",
  done: "Order complete",
  held: "Order held",
  invalid: "Tool or guard refused",
};
function terminal(s) {
  const { buns, deliveries } = counts(s),
    active = ["waiting", "running", "crashed"].includes(s.status);
  return (
    '<div class="terminal" id="machine"><p class="over">' +
    s.ticket +
    " · Attempt " +
    s.attempt +
    "</p><h3>" +
    statusNames[s.status] +
    '</h3><ol class="program" aria-label="Recipe lines">' +
    s.recipe
      .map(
        (id, i) =>
          '<li class="' +
          (active && i === s.pc ? "live" : "") +
          '"><small>' +
          String(i + 1).padStart(2, "0") +
          "</small> <code>" +
          escape(lines[id]) +
          "</code></li>",
      )
      .join("") +
    '</ol><div class="rack" aria-hidden="true">' +
    Array.from({ length: buns }, () => '<span class="bun">··</span>').join("") +
    '</div><p class="counter">' +
    buns +
    " baked · " +
    deliveries +
    " delivered</p><details><summary>Runtime trace · " +
    s.log.length +
    ' events</summary><ol class="trace">' +
    s.log
      .map(
        (e) => "<li>Try " + e.attempt + " · " + escape(eventText(e)) + "</li>",
      )
      .join("") +
    "</ol></details></div>"
  );
}
function runtimeControls(s, studio) {
  if (s.status === "running")
    return (
      '<p class="tale">Next up: ' +
      (s.recipe[s.pc] ? names[s.recipe[s.pc]] : "save the completed order") +
      '.</p><div class="buttons">' +
      btn("step", "Step one line", "go") +
      btn("run", "Run until the next stop") +
      "</div>"
    );
  if (s.status === "crashed")
    return (
      "<p>The tool has a receipt. The worker has lost its place.</p>" +
      btn("retry", "Call the relief baker", "go")
    );
  if (s.status === "waiting") {
    const prediction = !studio
      ? "<fieldset><legend>After Koko says yes, how many buns will the oven have baked?</legend>" +
        choices(
          { 1: "One bun", 2: "Two buns", 3: "Three buns" },
          "guess",
          String(g.guess),
        ) +
        "</fieldset>"
      : "";
    return (
      prediction +
      "<p><b>Koko’s ticket " +
      s.ticket +
      "</b> · “" +
      names[s.waiting.question] +
      '”</p><div class="buttons">' +
      btn("wrong-thread", "Try the PLUM-18 ticket") +
      (studio || g.guess
        ? btn("yes", studio ? "Reply yes" : "Koko says yes", "go")
        : "") +
      (studio ? btn("no", "Reply no") : "") +
      "</div>"
    );
  }
  if (studio)
    return (
      "<p>" +
      escape(
        why(s) ||
          "Compare the physical receipts to the trace, then change one setting and try again.",
      ) +
      "</p>"
    );
  return (
    "<p>You predicted " +
    g.guess +
    ". The oven made " +
    counts(s).buns +
    " buns. Which instruction ran once before the question and again after the reply?</p>" +
    choices(
      { send: "Ask Koko", bake: "Bake a moon bun", ship: "Hand off the bun" },
      "culprit",
      null,
    )
  );
}
function watch(studio = false) {
  const s = current();
  return (
    (studio
      ? '<div class="controls">' +
        select(
          "studioRecipe",
          "Kitchen recipe",
          {
            broken: "Bake before asking",
            repaired: "Guard before baking",
            two: "Ask about wrapping and delivery",
          },
          g.studioRecipe,
        ) +
        select("studioKey", "Receipt key", keyNames, g.studioKey) +
        select(
          "studioFault",
          "Lose a worker reply",
          {
            none: "No lost reply",
            bake: "After the oven accepts",
            ship: "After the courier accepts",
          },
          g.studioFault,
        ) +
        "</div><p>Changing a setting starts a fresh order on an empty ledger.</p>"
      : "") +
    '<div class="bench">' +
    terminal(s) +
    '<div class="box"><h3>' +
    (studio ? "Run your shift" : "The night baker’s watch") +
    "</h3>" +
    runtimeControls(s, studio) +
    '<div class="buttons">' +
    btn("reset-run", "Start this order over") +
    "</div></div></div>"
  );
}
function select(id, label, values, value) {
  return (
    "<label>" +
    label +
    '<select id="' +
    id +
    '">' +
    Object.entries(values)
      .map(
        ([k, v]) =>
          '<option value="' +
          k +
          '" ' +
          (k === value ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
function countText(s) {
  const { buns, deliveries } = counts(s);
  return (
    buns + " baked · " + deliveries + " delivered · " + statusNames[s.status]
  );
}
function kitchen() {
  const r = g.tested ? checkRecipe(g.recipe) : null;
  return (
    '<div class="bench"><div class="box"><h3>Clip the recipe in order</h3><p>Drag a slip onto another line or use its arrow buttons.</p><ol class="tiles">' +
    g.recipe
      .map(
        (id, i) =>
          '<li class="tile" data-piece="' +
          id +
          '" draggable="true"><span>' +
          (i + 1) +
          "</span><code>" +
          escape(lines[id]) +
          '</code><button data-up="' +
          id +
          '" aria-label="Move ' +
          id +
          ' up" ' +
          (i === 0 ? "disabled" : "") +
          '>↑</button><button data-down="' +
          id +
          '" aria-label="Move ' +
          id +
          ' down" ' +
          (i === 3 ? "disabled" : "") +
          ">↓</button></li>",
      )
      .join("") +
    "</ol>" +
    btn("test", "Run both customers", "go") +
    '</div><div class="box"><h3>Order slips</h3><div class="outcomes">' +
    (r
      ? note("While Koko is away", countText(r.waiting)) +
        note("Koko says yes", countText(r.accepted)) +
        note("Koko says no", countText(r.declined))
      : "<p>Before a reply: zero buns. After a yes: one bun delivered. After a no: zero buns.</p>") +
    "</div>" +
    (r
      ? "<p>" +
        escape(
          [r.accepted, r.declined, r.waiting].map(why).find(Boolean) ||
            (r.pass
              ? "Both tickets match the tool ledger."
              : "Check which work happens before Koko answers and which work happens after the guard."),
        ) +
        "</p>"
      : "") +
    "</div></div>"
  );
}
function slotRun() {
  let s = runUntilPause(openOrder({ recipe: original }));
  if (g.slotStage >= 1) s = runUntilPause(reply(s, s.ticket, true));
  if (g.slotStage === 2)
    s = runUntilPause(
      reply(s, s.ticket, false, g.version === "swap" ? reordered : original),
    );
  return s;
}
function sleeves() {
  const s = slotRun();
  const wires = s.log.filter(
    (e) => e.attempt === s.attempt && e.event === "read",
  );
  return (
    '<div class="bench">' +
    terminal(s) +
    '<div class="box"><h3>Two paper sleeves</h3><p>Koko’s order: wrap the bun, then hold it at the shop. Both questions accept yes or no.</p>' +
    (g.slotStage === 0
      ? "<p>The original recipe asks “Wrap the bun?” first.</p>" +
        btn("wrap-yes", "File Koko’s yes to wrapping", "go")
      : g.slotStage === 1
        ? "<p>The pending question is “Send this order?” A new recipe puts that question first. Choose which sheet the worker will load on resume.</p>" +
          choices(
            {
              swap: "Use the changed question order",
              pin: "Pin the original question order",
            },
            "version",
            g.version,
          ) +
          btn("send-no", "File Koko’s no to delivery", "go")
        : '<p>The final attempt consumed these saved replies in order.</p><div class="wires">' +
          wires
            .map(
              (e) =>
                '<div class="slip ' +
                (e.origin !== e.op ? "crossed" : "") +
                '"><b>Slot ' +
                (e.slot + 1) +
                " · " +
                yes(e.value) +
                "</b><small>" +
                names[e.origin] +
                " → " +
                names[e.op] +
                "</small></div>",
            )
            .join("") +
          "</div>" +
          (g.version === "swap"
            ? "<p>Which saved answer first became permission to send a bun?</p>" +
              choices({ 1: "Slot 1 · Yes", 2: "Slot 2 · No" }, "wire", null)
            : "<p>The no reached the delivery check. The oven and courier stayed idle.</p>") +
          '<div class="buttons">' +
          btn(
            "reset-slots",
            g.version === "swap"
              ? "Restore the original ticket and try again"
              : "Replay the two replies",
          ) +
          "</div>") +
    "</div></div>"
  );
}
function spirit(test) {
  const guests = ["Moon", "Plum", "Tea"],
    remaining = test ? test.matched.filter((v) => !v).length : 3;
  const heading = !test
    ? "Three orders to protect"
    : remaining
      ? remaining +
        (remaining === 1 ? " order needs a repair" : " orders need a repair")
      : "The echo bows";
  return (
    '<div class="spirit"><span class="spirit-face" role="img" aria-label="Blue echo spirit in the oven"></span><div><b>Yamabiko</b><strong>' +
    heading +
    '</strong></div></div><ol class="seals" aria-label="Three customer seals">' +
    guests
      .map((guest, i) => {
        const state = !test
          ? "untested"
          : test.matched[i]
            ? "matched"
            : "repair";
        return (
          '<li data-seal="' + state + '">' + guest + " · " + state + "</li>"
        );
      })
      .join("") +
    "</ol>"
  );
}
function guardian() {
  const test = g.night ? nightWatch(g.policy) : null;
  return (
    '<div class="bench"><div class="box"><h3>Stamp the tool receipt</h3><p>A new worker can repeat a call. Each bakery tool checks its ledger for the proposed key. A matching request gets the original receipt. A different ticket using that key is refused.</p>' +
    choices(keyNames, "policy", g.policy) +
    btn("night", "Ring the night bell", "go") +
    '</div><div class="terminal"><p class="over">Midnight echo · Three tickets</p>' +
    spirit(test) +
    "<h3>Courier ledger</h3>" +
    (test
      ? '<div class="outcomes">' +
        test.results
          .map((s) =>
            note(
              s.ticket +
                " · " +
                (s.ticket === "TEA-19" ? "declined" : "approved"),
              countText(s) + (why(s) ? " · " + why(s) : ""),
            ),
          )
          .join("") +
        '</div><details><summary>Inspect the first courier retry</summary><ol class="trace">' +
        test.results[0].log
          .filter((e) =>
            ["effect", "reuse", "lost", "reenter"].includes(e.event),
          )
          .map((e) => "<li>Try " + e.attempt + " · " + eventText(e) + "</li>")
          .join("") +
        "</ol></details>"
      : "<p>Moon and Plum each approved one delivery. Tea declined. The echo will steal a courier reply once on each approved order.</p>") +
    "</div></div>"
  );
}
function draw(focus = false) {
  const keepTrace = !focus && $("#machine details")?.open;
  const i = g.floor;
  $("#act").textContent = [
    "Shift 1 · Trace",
    "Shift 2 · Repair",
    "Shift 3 · Investigate",
    "Shift 4 · Boss",
    "After hours · Workshop",
  ][i];
  $("#title").textContent = titles[i];
  $("#task").textContent = tasks[i];
  $("#score").textContent = g.seals[3]
    ? "✦ Copper Moon Bell"
    : g.seals.filter(Boolean).length + " / 4 shift stamps";
  $("#station").innerHTML =
    i === 0
      ? watch()
      : i === 1
        ? kitchen()
        : i === 2
          ? sleeves()
          : i === 3
            ? guardian()
            : watch(true);
  if (keepTrace && $("#machine details")) $("#machine details").open = true;
  $("#message").innerHTML = notice;
  const count = g.seals.filter(Boolean).length;
  $("#journey").innerHTML =
    (g.seals[i]
      ? btn(
          "next",
          i === 3 ? "Open your own bakery shift →" : "Take the next shift →",
          "go",
        )
      : "") +
    (g.seals[3] ? '<span class="medal">✦ Copper Moon Bell earned</span> <a href="walk.html#at/suzuri.html%23loft">Carry the recipe to Suzuri Ink Loft →</a>' : "") +
    (count
      ? select(
          "visit",
          "Revisit ",
          Object.fromEntries(titles.slice(0, count + 1).map((t, n) => [n, t])),
          String(i),
        )
      : "");
  if (focus) $("#title").focus();
  save();
}
function moveTile(id, target) {
  const from = g.recipe.indexOf(id);
  if (from < 0 || target < 0 || target > 3 || from === target) return;
  g.recipe.splice(from, 1);
  g.recipe.splice(target, 0, id);
  g.tested = false;
  notice = "";
  draw();
  const moved = $('[data-piece="' + id + '"] button:not([disabled])');
  moved?.focus({ preventScroll: true });
}
$("#shift").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset,
    a = d.act;
  if (d.up || d.down) {
    const id = d.up || d.down;
    moveTile(id, g.recipe.indexOf(id) + (d.up ? -1 : 1));
    return;
  }
  if (d.guess) {
    g.guess = Number(d.guess);
    notice = "";
  } else if (d.culprit) {
    if (d.culprit === "bake") {
      g.seals[0] = true;
      say(
        "Echo caught",
        "The call on line 1 ran once on each attempt. One approved handoff still left an extra baked bun.",
        true,
      );
    } else
      say(
        "Watch line 1",
        "Compare the two oven receipts in the trace. Which call created each one?",
      );
  } else if (d.version) {
    g.version = d.version;
    notice = "";
  } else if (d.wire) {
    if (d.wire === "1") {
      g.identified = true;
      say(
        "You found the crossed reply",
        "A yes to wrapping became a yes to delivery. Run the same two replies on the original recipe to close the shop safely.",
        true,
      );
    } else
      say(
        "Follow the yes",
        "Slot 2 held the no to delivery. Which slot supplied the yes that actually allowed the courier to go?",
      );
  } else if (d.policy) {
    g.policy = d.policy;
    g.night = false;
    notice = "";
  } else if (a === "wrong-thread") {
    const s = current();
    if (reply(s, "PLUM-18", true) === s)
      say(
        "Different ticket",
        "MOON-17 is still waiting. A reply for PLUM-18 cannot resume this order.",
      );
  } else if (["step", "run", "yes", "no", "retry"].includes(a)) {
    const tape = g.floor === 4 ? g.studioTape : g.tape;
    tape.push(a);
    const s = current(),
      last = s.log.at(-1);
    if (last)
      say(statusNames[s.status], escape(eventText(last)), s.status === "done");
  } else if (a === "reset-run") {
    if (g.floor === 4) g.studioTape = [];
    else {
      g.tape = [];
      g.guess = 0;
    }
    notice = "";
  } else if (a === "test") {
    g.tested = true;
    const r = checkRecipe(g.recipe);
    if (r.pass) {
      g.seals[1] = true;
      say(
        "Recipe stamp earned",
        "The guard checks the reply before either external tool runs.",
        true,
      );
    } else
      say(
        "Compare the slips",
        "Find the first ticket where the actual bun or delivery count differs from the order.",
      );
  } else if (a === "wrap-yes") {
    g.slotStage = 1;
    notice = "";
  } else if (a === "send-no") {
    g.slotStage = 2;
    if (g.version === "swap") {
      g.sawSwap = true;
      say(
        "The echo sent an unwanted bun",
        "The guest’s no is on file. Inspect where the two saved values went.",
      );
    } else if (g.sawSwap && g.identified) {
      g.seals[2] = true;
      say(
        "Both sleeves match",
        "The same two replies hold the delivery when the questions keep their order.",
        true,
      );
    } else
      say(
        "The pinned recipe held the order",
        "Try the changed order and inspect which answer reaches the wrong question.",
      );
  } else if (a === "reset-slots") {
    g.slotStage = 0;
    notice = "";
  } else if (a === "night") {
    g.night = true;
    const t = nightWatch(g.policy);
    if (t.pass) {
      g.seals[3] = true;
      say(
        "Midnight echo beaten",
        "Two tickets, two deliveries, one declined order. The relief worker received the same receipts for each repeated operation.",
        true,
      );
    } else
      say(
        "The echo found a gap",
        g.policy === "shared"
          ? "The second customer collided with the first customer’s receipt. Include the ticket identity."
          : "The courier had accepted the first call. Compare the keys when the relief worker tries it again.",
      );
  } else if (a === "next" && g.seals[g.floor]) {
    g.floor++;
    notice = "";
    draw(true);
    return;
  } else return;
  draw();
  if (d.guess || d.version || d.policy) {
    const attr = Object.keys(d)[0];
    $("[data-" + attr + '="' + d[attr] + '"]')?.focus({ preventScroll: true });
  } else {
    let target = a ? $('#station [data-act="' + a + '"]') : null;
    if (!target)
      target =
        $('#journey [data-act="next"]') || $("#station button:not([disabled])");
    target?.focus({ preventScroll: true });
    if (notice)
      $("#message").scrollIntoView({ block: "nearest", behavior: "instant" });
  }
});
$("#shift").addEventListener("change", (e) => {
  const id = e.target.id,
    value = e.target.value;
  if (id === "visit") {
    g.floor = Number(value);
    notice = "";
    draw(true);
  } else if (["studioRecipe", "studioKey", "studioFault"].includes(id)) {
    g[id] = value;
    g.studioTape = [];
    notice = "";
    draw();
    $("#" + id)?.focus({ preventScroll: true });
  }
});
$("#station").addEventListener("dragstart", (e) => {
  moving = e.target.closest("[data-piece]")?.dataset.piece || null;
  if (moving) e.dataTransfer.setData("text/plain", moving);
});
$("#station").addEventListener("dragover", (e) => {
  if (moving && e.target.closest("[data-piece]")) e.preventDefault();
});
$("#station").addEventListener("dragend", () => (moving = null));
$("#station").addEventListener("drop", (e) => {
  const to = e.target.closest("[data-piece]")?.dataset.piece;
  if (!moving || !to) return;
  e.preventDefault();
  const from = moving;
  moving = null;
  moveTile(from, g.recipe.indexOf(to));
});
window.addEventListener("storage", (e) => {
  if (e.key === storage) {
    g = restore();
    notice = "";
    draw();
  }
});
draw();
