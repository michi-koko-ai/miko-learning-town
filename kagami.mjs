import {
  cats,
  question,
  parade,
  moon,
  books,
  ids,
  validRoster,
  readQuestion,
  compile,
  describe,
  execute,
  predict,
  same,
  compatible,
  firstNote,
  mirrors,
  partition,
  passLantern,
  masks,
  boss,
  answer,
} from "./examples/kagami.mjs";
const key = "miko-kagami-v1",
  $ = (s) => document.querySelector(s),
  clone = (w) => w.map((r) => ({ ...r }));
const titles = [
  "Give the words a job",
  "Seven shadows, one answer",
  "Pass a lantern",
  "Unmask the mirror spirit",
  "Lead the moon procession",
  "Mirror workshop",
];
const missions = [
  "Choose the operation for “most” and the column for “lanterns.” Run both on the floats below.",
  "You see Koko’s question and its answer. Which of seven possible programs does that one example rule out? Mark the winning cat to train the learner.",
  "Michi can change the example while keeping the question fixed. Pass lanterns until the correct answer rules out every remaining shortcut. A tie needs both cats’ signatures.",
  "A spirit is using one of the four rules that passed the first parade. You have two mirror tokens. Preview the predicted answers, ask the spirit, and identify its rule.",
  "Use the word mapping you taught on a fresh roster. Find everyone tied for the fewest bells, then handle a guest who left a word out.",
  "Try a new question on the moon roster. Compare what one labeled example, two examples, or an explicitly named rule lets the agent conclude.",
];
const fewest = "Which float carried the fewest bells?",
  unclear = "Who has the most?";
const clarifiedQuestion = () => "Who carried the most " + g.reply + "?";
const fresh = () => ({
  floor: 0,
  unlocked: 0,
  op: "max",
  col: "bells",
  built: false,
  base: false,
  relay: clone(parade),
  signed: null,
  mask: "front",
  asks: [],
  unmasked: false,
  exam: 0,
  clarified: false,
  reply: null,
  badge: false,
  studio: clone(moon),
  phrase: question,
  training: "two",
});
function validRelay(w) {
  return (
    validRoster(w) &&
    w.every((r, i) => r.cat === parade[i].cat && r.bells === parade[i].bells) &&
    w.reduce((s, r) => s + r.lanterns, 0) === 11
  );
}
const sample = (w) => ({
  world: clone(w),
  text: question,
  names: predict("meaning", w).names,
});
function learned(g) {
  return [
    ...(g.base ? [firstNote] : []),
    ...(g.signed ? [sample(g.signed)] : []),
  ];
}
function restore() {
  const g = fresh();
  try {
    const v = JSON.parse(localStorage.getItem(key));
    if (!v) return g;
    if (["max", "min"].includes(v.op)) g.op = v.op;
    if (["lanterns", "bells"].includes(v.col)) g.col = v.col;
    g.built = v.built === true;
    g.base = g.built && v.base === true;
    if (validRelay(v.relay)) g.relay = clone(v.relay);
    if (
      g.base &&
      validRelay(v.signed) &&
      compatible([firstNote, sample(v.signed)]).length === 1
    )
      g.signed = clone(v.signed);
    if (masks.includes(v.mask)) g.mask = v.mask;
    g.asks = boss(g.mask, Array.isArray(v.asks) ? v.asks : []).log.map(
      (x) => x.key,
    );
    g.unmasked = v.unmasked === true;
    g.exam = Number.isInteger(v.exam) ? Math.max(0, Math.min(2, v.exam)) : 0;
    g.clarified = g.exam > 0 && v.clarified === true;
    if (g.clarified) {
      g.reply = ["bells", "lanterns"].includes(v.reply)
        ? v.reply
        : v.reply === null
          ? null
          : "bells";
    }
    g.badge =
      !!g.signed &&
      g.unmasked &&
      (v.badge === true || (g.exam === 2 && !!g.reply));
    const available = [
      g.built,
      g.base,
      !!g.signed,
      g.unmasked,
      g.badge,
    ].findIndex((x) => !x);
    g.unlocked = Math.min(
      Number.isInteger(v.unlocked) ? Math.max(0, v.unlocked) : 0,
      available < 0 ? 5 : available,
    );
    g.floor = Number.isInteger(v.floor)
      ? Math.max(0, Math.min(g.unlocked, v.floor))
      : 0;
    if (validRoster(v.studio)) g.studio = clone(v.studio);
    if (typeof v.phrase === "string") g.phrase = v.phrase.slice(0, 100);
    if (["one", "two", "explicit"].includes(v.training))
      g.training = v.training;
  } catch {}
  return g;
}
let g = restore(),
  pick = [],
  source = null,
  moving = null,
  mirror = "cross",
  msg = "",
  maskGuess = null;
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const names = (a) => a.join(" and "),
  tally = (pool) =>
    '<ul class="cast">' +
    pool.map((id) => "<li>" + books[id] + "</li>").join("") +
    "</ul>";
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(g));
  } catch {}
}
const btn = (command, text, klass = "soft") =>
  '<button type="button" class="' +
  klass +
  '" data-act="' +
  command +
  '">' +
  text +
  "</button>";
const note = (title, body, ok = false) =>
  '<div class="note' +
  (ok ? " ok" : "") +
  '"><h3>' +
  title +
  "</h3>" +
  body +
  "</div>";
const formula = (f) => '<p class="formula">' + describe(f) + "</p>";
const qline = (q) => '<p class="hintline">Koko asks, “' + esc(q) + "”</p>";
const validKey = (obj, k) => typeof k === "string" && Object.hasOwn(obj, k);
function carts(w, interactive = false) {
  return (
    '<div class="floats" aria-label="Festival roster">' +
    w
      .map((r, i) => {
        const start = interactive
          ? '<button type="button" draggable="true" class="cart" data-cat="' +
            r.cat +
            '" data-selected="' +
            (source === r.cat) +
            '" aria-label="' +
            r.cat +
            ", " +
            r.lanterns +
            " lanterns and " +
            r.bells +
            ' bells, pass a lantern">'
          : '<div class="cart">';
        return (
          start +
          "<small>Float " +
          (i + 1) +
          "</small><strong>" +
          r.cat +
          '</strong><div class="strand" aria-hidden="true">' +
          '<i class="lamp"></i>'.repeat(r.lanterns) +
          "</div><small>" +
          r.lanterns +
          ' lanterns</small><div class="strand" aria-hidden="true">' +
          '<i class="bell"></i>'.repeat(r.bells) +
          "</div><small>" +
          r.bells +
          " bells</small>" +
          (interactive ? "</button>" : "</div>")
        );
      })
      .join("") +
    "</div>"
  );
}
function chips(attr, choices, value) {
  return (
    '<div class="chips">' +
    Object.entries(choices)
      .map(
        ([id, label]) =>
          '<button class="chip" data-' +
          attr +
          '="' +
          id +
          '" aria-pressed="' +
          (id === value) +
          '">' +
          label +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function votes(command, label) {
  return (
    '<fieldset><legend>Sign every winning cat</legend><div class="choices">' +
    cats
      .map(
        (n) =>
          '<button class="reply" data-vote="' +
          n +
          '" aria-pressed="' +
          pick.includes(n) +
          '">' +
          n +
          "</button>",
      )
      .join("") +
    "</div></fieldset>" +
    btn(command, label, "go")
  );
}
function board(i) {
  if (i === 2)
    return (
      qline(question) +
      carts(g.relay, true) +
      '<p class="hintline">' +
      (source
        ? "Pass one of " + source + "’s lanterns to another float."
        : "Tap a source float, then a destination. You can also drag between them.") +
      "</p>"
    );
  if (i === 3) {
    const b = boss(g.mask, g.asks);
    return (
      '<p class="curtain">Mirror spirit · <b>' +
      b.tokens +
      (b.tokens === 1 ? " token left</b></p>" : " tokens left</b></p>") +
      '<div class="mask-rack" role="img" aria-label="' +
      b.pool.length +
      ' possible masks remain">' +
      masks
        .map(
          (id) =>
            '<span class="shadow-mask' +
            (b.pool.includes(id) ? "" : " vanished") +
            '" aria-hidden="true">✦</span>',
        )
        .join("") +
      "<strong>" +
      b.pool.length +
      (b.pool.length === 1 ? " shadow remains" : " shadows remain") +
      "</strong></div>" +
      qline(question) +
      carts(mirrors[mirror].world)
    );
  }
  if (i === 4)
    return (
      qline(g.exam === 0 ? fewest : g.reply ? clarifiedQuestion() : unclear) +
      carts(moon)
    );
  if (i === 5)
    return (
      carts(g.studio, true) +
      '<p class="hintline">' +
      (source
        ? "Choose the float that receives a lantern from " + source + "."
        : "Move a lantern or reverse the procession to change the evidence.") +
      "</p>"
    );
  return qline(question) + carts(parade);
}
function grade() {
  return [g.built, g.base, !!g.signed, g.unmasked, g.exam === 2, false][
    g.floor
  ];
}
function notebook() {
  const notes = learned(g);
  return (
    "<details><summary>Read Koko’s signed examples · " +
    notes.length +
    "</summary>" +
    notes
      .map(
        (n) =>
          "<p>" +
          esc(n.text) +
          "<br>" +
          n.world
            .map((r) => r.cat + " " + r.lanterns + "L/" + r.bells + "B")
            .join(" · ") +
          " → <b>" +
          names(n.names) +
          "</b></p>",
      )
      .join("") +
    "<p>L = lanterns. B = bells. The learner keeps rules whose executed answer matches every signature.</p>" +
    tally(compatible(notes)) +
    "</details>"
  );
}
function maskDesk() {
  const b = boss(g.mask, g.asks),
    split = partition(b.pool, mirrors[mirror].world);
  return (
    "<p><b>" +
    b.pool.length +
    " possible " +
    (b.pool.length === 1 ? "rule" : "rules") +
    "</b></p>" +
    tally(b.pool) +
    '<div class="mirrors">' +
    Object.entries(mirrors)
      .map(([id, m]) => {
        const p = partition(b.pool, m.world);
        return (
          '<button class="mirror" data-mirror="' +
          id +
          '" aria-pressed="' +
          (mirror === id) +
          '"><b>' +
          m.name +
          "</b><small>" +
          m.story +
          "</small><small>" +
          p.bits.toFixed(2) +
          " bits · " +
          p.groups.length +
          (p.groups.length === 1
            ? " possible reply</small></button>"
            : " possible replies</small></button>")
        );
      })
      .join("") +
    "</div><p><strong>" +
    mirrors[mirror].name +
    "</strong> predicts " +
    split.groups
      .map(
        (x) =>
          names(x.names) +
          " (" +
          x.books.length +
          " " +
          (x.books.length === 1 ? "rule" : "rules") +
          ")",
      )
      .join(" · ") +
    '.</p><details><summary>What do the bits mean?</summary><p>Give the remaining rules equal weight. If a table makes two equally large groups predict different answers, its reply gives one bit. If everyone predicts the same cat, the reply gives zero. The bridge initially splits four rules into groups of two, one and one, for 1.50 bits.</p></details><div class="buttons">' +
    (b.tokens ? btn("ask-mask", "Spend a token on this mirror", "go") : "") +
    btn("restart-mask", "Restart this duel") +
    (g.unmasked ? btn("new-mask", "Meet another masked spirit") : "") +
    "</div>" +
    (b.log.length
      ? '<ol class="log">' +
        b.log
          .map(
            (x) =>
              "<li>" +
              mirrors[x.key].name +
              " → " +
              names(x.names) +
              " · " +
              x.left.length +
              " compatible</li>",
          )
          .join("") +
        "</ol>"
      : "") +
    "<fieldset><legend>Name the spirit’s rule</legend>" +
    chips(
      "guess",
      Object.fromEntries(masks.map((id) => [id, books[id]])),
      maskGuess,
    ) +
    "</fieldset>" +
    btn("unmask", "Lift the mask", "go")
  );
}
function desk(i) {
  if (i === 0)
    return (
      "<fieldset><legend>1. What does “most” ask for?</legend>" +
      chips("op", { min: "Lowest count", max: "Highest count" }, g.op) +
      "</fieldset><fieldset><legend>2. Which column matters?</legend>" +
      chips("col", { bells: "Bells", lanterns: "Lanterns" }, g.col) +
      "</fieldset>" +
      formula({ op: g.op, column: g.col }) +
      btn("execute", "Run the word tiles", "go")
    );
  if (i === 1)
    return (
      "<p>A rule can read a column, follow a position, or always name the same cat. Before seeing an answer, the learner considers seven possible rulebooks.</p>" +
      tally(ids) +
      votes("base", "Stamp the first example")
    );
  if (i === 2)
    return (
      '<div class="buttons">' +
      btn("reset-relay", "Put the lanterns back") +
      "</div>" +
      votes("record", "Teach from this parade") +
      '<p class="small">The mirror keeps all eleven lanterns. Try giving one of Aoi’s to Mugi, then check every float.</p>' +
      notebook()
    );
  if (i === 3) return maskDesk();
  if (i === 4) {
    if (g.exam === 2)
      return (
        note(
          "The moon procession is ready",
          "<p>Mugi and Rin share the fewest bells. When the guest named a decoration, the agent used that word to choose the next float.</p>",
          true,
        ) +
        notebook() +
        btn("replay-guest", "Play the moon procession again")
      );
    if (g.exam === 1 && !g.clarified)
      return (
        '<p>The guest left out the decoration. The parser needs a rank and a column.</p><div class="buttons">' +
        btn("guess-field", "Assume lanterns") +
        btn("clarify", "Ask which decoration", "go") +
        "</div>"
      );
    if (g.exam === 1 && !g.reply)
      return (
        '<p>Play the guest. Which decoration did you mean?</p><div class="buttons">' +
        btn("reply-bells", "Bells, please") +
        btn("reply-lanterns", "Lanterns, please") +
        "</div>"
      );
    const text = g.exam === 0 ? fewest : clarifiedQuestion(),
      r = answer(learned(g), moon, text);
    return (
      "<p>" +
      (g.exam === 0
        ? "Koko has never used this question in the signed examples. The rulebooks assume the two rank words are opposites and the two columns are paired."
        : "The guest chose " +
          g.reply +
          ". Use that observation to dispatch the right float.") +
      '</p><p class="formula">' +
      (r.forms || []).join(" · ") +
      "</p>" +
      votes("exam", "Dispatch the winning floats")
    );
  }
  return (
    '<label class="shoplabel" for="phrase">Give Michi a question</label><input id="phrase" class="textinput" maxlength="100" value="' +
    esc(g.phrase) +
    '"><p class="small">Try “Who has the most lanterns?” or “Which float carried the fewest bells?”</p><label class="shoplabel" for="training">Evidence for the parser</label><select id="training">' +
    [
      ["one", "Only the first answer"],
      ["two", "Both signed examples"],
      ["explicit", "A teacher explicitly names the word mapping"],
    ]
      .map(
        ([id, n]) =>
          '<option value="' +
          id +
          '" ' +
          (g.training === id ? "selected" : "") +
          ">" +
          n +
          "</option>",
      )
      .join("") +
    '</select><div class="buttons">' +
    btn("studio", "Ask the local agent", "go") +
    btn("reverse", "Reverse the float order") +
    btn("reset-studio", "Restore the moon roster") +
    "</div>" +
    notebook()
  );
}
function draw(focus = false) {
  const i = g.floor;
  $("#floor").textContent =
    i === 5 ? "Lantern workshop" : "Act " + (i + 1) + " of 5";
  $("#score").textContent = g.badge
    ? "✦ Bronze Mirror Charm"
    : g.unlocked + " / 5 acts";
  $("#title").textContent = titles[i];
  $("#task").textContent = missions[i];
  $("#scene").innerHTML = board(i);
  $("#action").innerHTML = desk(i);
  $("#message").innerHTML = msg;
  let next = grade()
    ? btn(
        "next",
        i === 4 ? "Open the mirror workshop →" : "Walk to the next act →",
        "go",
      )
    : "";
  if (g.badge && i >= 4)
    next += '<span class="trophy">✦ Bronze Mirror Charm earned</span> <a href="walk.html#at/yamabiko.html%23oven">Follow Koko to the moon bakery →</a>';
  if (g.unlocked)
    next +=
      '<label>Revisit <select id="visit">' +
      titles
        .slice(0, g.unlocked + 1)
        .map(
          (n, k) =>
            '<option value="' +
            k +
            '" ' +
            (i === k ? "selected" : "") +
            ">" +
            n +
            "</option>",
        )
        .join("") +
      "</select></label>";
  $("#journey").innerHTML = '<div class="progressnav">' + next + "</div>";
  if (focus) $("#title").focus();
}
function move(from, to) {
  const field = g.floor === 5 ? "studio" : "relay",
    res = passLantern(g[field], from, to);
  if (res.ok) {
    g[field] = res.world;
    pick = [];
    msg = note(
      "Lantern passed",
      "<p>" +
        from +
        " gave one lantern to " +
        to +
        ". The bell counts stayed with their floats.</p>",
    );
  } else
    msg = note(
      "That pass needs two floats",
      "<p>Choose a float with a lantern, then a different destination with room.</p>",
    );
  source = null;
  draw();
  save();
  $("#scene [data-cat=" + to + "]")?.focus({ preventScroll: true });
}
function clear() {
  pick = [];
  source = null;
  msg = "";
  maskGuess = null;
}
function sign(world, text) {
  const correct = predict("meaning", world, text).names;
  if (same(pick, correct)) return true;
  const q = readQuestion(text),
    vals = world.map((r) => r.cat + " " + r[q.column]).join(" · ");
  msg = note(
    "Check the whole roster",
    "<p>" +
      vals +
      ". Look for " +
      (q.rank === "most" ? "the largest" : "the smallest") +
      " count and include every cat tied there.</p>",
  );
  return false;
}
function studioRun() {
  const r =
    g.training === "explicit"
      ? (() => {
          const p = readQuestion(g.phrase);
          return p.status !== "parsed"
            ? p
            : {
                status: "answered",
                names: predict("meaning", g.studio, g.phrase).names,
                books: ["meaning"],
                forms: [describe(compile("meaning", p))],
              };
        })()
      : answer(
          g.training === "one" ? [firstNote] : learned(g),
          g.studio,
          g.phrase,
        );
  if (r.status === "ask")
    msg = note("Ask the guest", "<p>" + r.reason + "</p>");
  else if (r.status === "uncertain")
    msg = note(
      "Several meanings still fit",
      "<p>" +
        r.groups
          .map(
            (x) =>
              names(x.names) +
              " from " +
              x.books.map((id) => books[id]).join(" or "),
          )
          .join(" · ") +
        ".</p><p>Switch to both signed examples to see which rules survive the changed roster.</p>",
    );
  else if (r.status === "answered")
    msg = note(
      "Agent’s parade answer",
      "<p><b>" +
        names(r.names) +
        "</b> · " +
        r.books.length +
        " compatible " +
        (r.books.length === 1 ? "rule" : "rules") +
        '.</p><p class="formula">' +
        r.forms.join(" · ") +
        "</p>",
      true,
    );
  else msg = note("Examples disagree", "<p>Review the signed rosters.</p>");
}
$("#stage").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset,
    a = d.act;
  if (d.cat) {
    if (source === null) {
      source = d.cat;
      msg = "";
      draw();
      $("#scene [data-cat=" + d.cat + "]")?.focus({ preventScroll: true });
    } else move(source, d.cat);
    return;
  }
  if (d.vote) {
    if (pick.includes(d.vote)) pick = pick.filter((n) => n !== d.vote);
    else pick.push(d.vote);
    b.setAttribute("aria-pressed", String(pick.includes(d.vote)));
    return;
  }
  if (d.op || d.col) {
    if (d.op) g.op = d.op;
    if (d.col) g.col = d.col;
    msg = "";
  } else if (d.mirror) {
    mirror = d.mirror;
    msg = "";
  } else if (d.guess) {
    maskGuess = d.guess;
    msg = "";
  } else if (a === "execute") {
    const form = { op: g.op, column: g.col },
      r = execute(form, parade);
    const ok = g.op === "max" && g.col === "lanterns";
    if (ok) g.built = true;
    msg = note(
      ok ? "The word tiles match" : "Run complete. Check the words.",
      "<p>" +
        r.values.join(" · ") +
        " → " +
        r.extreme +
        " → " +
        names(r.names) +
        ". " +
        (ok
          ? "The program selected the largest lantern count."
          : g.col !== "lanterns"
            ? "Koko asked about lanterns. The bell column can return the right name by coincidence."
            : "Koko asked for the largest count.") +
        "</p>",
      ok,
    );
  } else if (a === "base") {
    if (sign(parade, question)) {
      g.base = true;
      const pool = compatible([firstNote]);
      msg = note(
        "One signature, four explanations",
        "<p>All four rules can say Aoi on this roster. Her signature alone leaves four possible meanings.</p>" +
          tally(pool),
        true,
      );
    }
  } else if (a === "reset-relay") {
    g.relay = clone(parade);
    pick = [];
    source = null;
    msg = "";
  } else if (a === "record") {
    if (sign(g.relay, question)) {
      const n = sample(g.relay),
        pool = compatible([firstNote, n]);
      if (pool.length === 1) g.signed = clone(g.relay);
      msg = note(
        pool.length === 1
          ? "The shortcut shadows scatter"
          : "The shadows still agree",
        "<p>" +
          names(n.names) +
          " signed. " +
          pool.length +
          " of seven rules fit both parades.</p>" +
          tally(pool) +
          (pool.length > 1
            ? "<p>Pass a lantern so the largest lantern count no longer belongs only to Aoi.</p>"
            : ""),
        pool.length === 1,
      );
    }
  } else if (a === "ask-mask") {
    const b = boss(g.mask, g.asks);
    if (!b.tokens || g.asks.includes(mirror))
      msg = note(
        "Keep your token",
        "<p>Choose an unused mirror or restart the duel.</p>",
      );
    else {
      g.asks.push(mirror);
      const now = boss(g.mask, g.asks),
        last = now.log.at(-1);
      msg = note(
        "The spirit answers",
        "<p>“" +
          names(last.names) +
          ".” " +
          now.pool.length +
          " possible " +
          (now.pool.length === 1 ? "rule remains." : "rules remain.") +
          "</p>",
        true,
      );
    }
  } else if (a === "restart-mask" || a === "new-mask") {
    if (a === "new-mask")
      g.mask = masks[(masks.indexOf(g.mask) + 1) % masks.length];
    g.asks = [];
    maskGuess = null;
    msg = "";
  } else if (a === "unmask") {
    const b = boss(g.mask, g.asks);
    if (b.pool.length !== 1)
      msg = note(
        "The mask is still dark",
        "<p>" +
          b.pool.length +
          " rules fit. " +
          (b.tokens
            ? "Choose a mirror that separates them."
            : "Restart with two fresh tokens.") +
          "</p>",
      );
    else if (maskGuess !== b.pool[0])
      msg = note(
        "Check the surviving rule",
        "<p>One rule explains every reply. Choose its name, then lift the mask.</p>",
      );
    else {
      g.unmasked = true;
      msg = note(
        "The spirit returns the mirror",
        "<p>You identified “" +
          books[g.mask] +
          "” using actual parade replies.</p>",
        true,
      );
    }
  } else if (a === "clarify") {
    g.clarified = true;
    pick = [];
    msg = note(
      "Waiting for the guest",
      "<p>“Which decoration did you mean?” The agent waits for a reply before it runs a comparison.</p>",
      true,
    );
  } else if (a === "reply-bells" || a === "reply-lanterns") {
    g.reply = a === "reply-bells" ? "bells" : "lanterns";
    msg = note(
      "Guest’s reply",
      "<p>The guest chose " +
        g.reply +
        ". Read that column and find the largest count.</p>",
      true,
    );
  } else if (a === "replay-guest") {
    g.exam = 0;
    g.clarified = false;
    g.reply = null;
    clear();
  } else if (a === "guess-field") {
    msg = note(
      "The guest hasn’t supplied a column",
      "<p>A confident guess could send the wrong float. Ask which decoration the guest means.</p>",
    );
  } else if (a === "exam") {
    const text = g.exam === 0 ? fewest : clarifiedQuestion(),
      r = answer(learned(g), moon, text);
    if (r.status === "answered" && same(r.names, pick)) {
      g.exam++;
      pick = [];
      if (g.exam === 2) g.badge = true;
      msg = note(
        "Parade receipt",
        "<p>" +
          names(r.names) +
          " dispatched for “" +
          text +
          "” using " +
          r.forms.join(", ") +
          ".</p>",
        true,
      );
    } else {
      msg = note(
        "Hold the float",
        "<p>Inspect the column in the learned program and sign all tied winners.</p>",
      );
    }
  } else if (a === "studio") studioRun();
  else if (a === "reverse") {
    g.studio = [...g.studio].reverse();
    source = null;
    msg = "";
  } else if (a === "reset-studio") {
    g.studio = clone(moon);
    source = null;
    msg = "";
  } else if (a === "next" && grade()) {
    g.floor = Math.min(5, g.floor + 1);
    g.unlocked = Math.max(g.unlocked, g.floor);
    clear();
    draw(true);
    save();
    return;
  }
  draw();
  save();
  if (d.op || d.col || d.guess || d.mirror) {
    const attr = Object.keys(d)[0];
    $("#action [data-" + attr + "=" + d[attr] + "]")?.focus({
      preventScroll: true,
    });
  } else if (msg)
    $("#message").scrollIntoView({ block: "nearest", behavior: "instant" });
});
$("#stage").addEventListener("change", (e) => {
  if (e.target.id === "visit") {
    g.floor = Number(e.target.value);
    clear();
    draw(true);
    save();
  }
  if (e.target.id === "training") {
    g.training = e.target.value;
    $("#message").replaceChildren();
    msg = "";
    save();
  }
});
$("#stage").addEventListener("input", (e) => {
  if (e.target.id === "phrase") {
    g.phrase = e.target.value;
    msg = "";
    $("#message").replaceChildren();
    save();
  }
});
$("#scene").addEventListener("dragstart", (e) => {
  moving = e.target.closest("[data-cat]")?.dataset.cat || null;
  if (moving) e.dataTransfer.setData("text/plain", moving);
});
$("#scene").addEventListener("dragover", (e) => {
  if (moving && e.target.closest("[data-cat]")) {
    e.preventDefault();
    e.target.closest("[data-cat]").classList.add("drop");
  }
});
$("#scene").addEventListener("dragleave", (e) =>
  e.target.closest("[data-cat]")?.classList.remove("drop"),
);
$("#scene").addEventListener("dragend", () => {
  moving = null;
  document
    .querySelectorAll(".drop")
    .forEach((el) => el.classList.remove("drop"));
});
$("#scene").addEventListener("drop", (e) => {
  const target = e.target.closest("[data-cat]");
  if (!moving || !target) return;
  e.preventDefault();
  const from = moving;
  moving = null;
  move(from, target.dataset.cat);
});
window.addEventListener("storage", (e) => {
  if (e.key === key) {
    g = restore();
    clear();
    draw();
  }
});
draw();
