import {
  stocks,
  editions,
  jobs,
  opening,
  scroll,
  predict,
  openHatch,
  scan,
  stitch,
  trial,
  verdict,
  mothBench,
  mothReceipt,
  review,
} from "./examples/tsuzuri-agent.mjs";
const $ = (selector) => document.querySelector(selector),
  storage = "miko-tsuzuri-v1";
const fresh = () => ({
  floor: 0,
  order: 0,
  stage: 0,
  call: null,
  observation: null,
  reply: null,
  orders: [],
  stockIndex: 0,
  margin: false,
  covered: true,
  gradeStock: true,
  rescue: null,
  marked: [],
  offset: null,
  row: 4,
  scrolls: [],
  job: 0,
  given: false,
  live: false,
  trials: [],
  free: false,
  edition: "bound",
  allowed: true,
});
let state = fresh(),
  book = null,
  message = "";
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const inRange = (x, n) => Number.isInteger(x) && x >= 0 && x <= n;
function restore() {
  let old;
  try {
    old = JSON.parse(localStorage.getItem(storage));
  } catch {}
  if (!old || typeof old !== "object") return;
  const s = fresh();
  for (const [i, r] of (Array.isArray(old.orders) ? old.orders : [])
    .slice(0, 2)
    .entries()) {
    if (!equal(r, scan(book, "bound", stocks[i], true))) break;
    s.orders.push(r);
  }
  s.order = Math.min(inRange(old.order, 1) ? old.order : 0, s.orders.length);
  s.stage = inRange(old.stage, 5) ? old.stage : 0;
  const stock = stocks[s.order];
  const actual = scan(book, "bound", stock, true);
  if (s.stage >= 2) {
    if (old.call === actual.call) s.call = old.call;
    else s.stage = 1;
  }
  if (s.stage >= 3) {
    if (old.observation === stock) s.observation = stock;
    else s.stage = 2;
  }
  if (s.stage >= 4) {
    if (old.reply === actual.reply) s.reply = old.reply;
    else s.stage = 3;
  }
  if (s.stage === 5 && !s.orders[s.order]) s.stage = 4;
  if (s.orders.length === 2)
    for (const [i, r] of (Array.isArray(old.scrolls) ? old.scrolls : [])
      .slice(0, 2)
      .entries()) {
      if (
        !r ||
        r.stock !== stocks[i] ||
        !equal(r.marked, [5, 9]) ||
        r.offset !== -1
      )
        break;
      const loss = stitch(book, stocks[i], [5, 9], -1).mean;
      if (!Number.isFinite(r.loss) || Math.abs(r.loss - loss) > 1e-6) break;
      s.scrolls.push(r);
    }
  s.stockIndex = Math.min(
    inRange(old.stockIndex, 1) ? old.stockIndex : 0,
    s.scrolls.length,
  );
  s.marked = [
    ...new Set(
      (Array.isArray(old.marked) ? old.marked : []).filter((i) =>
        inRange(i, 9),
      ),
    ),
  ].sort((a, b) => a - b);
  s.offset = [-1, 0, 1].includes(old.offset) ? old.offset : null;
  s.row = inRange(old.row, 9) ? old.row : 4;
  s.margin = s.scrolls.length === 2 && old.margin === true;
  s.covered = old.covered !== false;
  s.gradeStock = old.gradeStock !== false;
  if (s.scrolls.length === 2 && equal(old.rescue, mothReceipt(book)))
    s.rescue = old.rescue;
  if (s.rescue)
    for (const [i, r] of (Array.isArray(old.trials) ? old.trials : [])
      .slice(0, jobs.length)
      .entries()) {
      if (!equal(r, trialReceipt(jobs[i]))) break;
      s.trials.push(r);
    }
  s.job = Math.min(inRange(old.job, 2) ? old.job : 0, s.trials.length);
  s.free = !!old.free && s.trials.length === 3;
  s.edition = editions.includes(old.edition) ? old.edition : "bound";
  s.allowed = old.allowed !== false;
  s.given = old.given === true;
  s.live = old.live === true;
  s.floor = Math.min(
    inRange(old.floor, 2) ? old.floor : 0,
    s.rescue ? 2 : s.orders.length === 2 ? 1 : 0,
  );
  state = s;
}
function persist() {
  try {
    localStorage.setItem(storage, JSON.stringify(state));
  } catch {}
}
function trialReceipt(j) {
  const given = trial(book, j.edition, j.allowed, "given"),
    live = trial(book, j.edition, j.allowed, "live");
  return {
    edition: j.edition,
    allowed: j.allowed,
    given,
    live,
    decision: verdict(live),
  };
}
const act = (id, label, selected = false) =>
  '<button data-act="' +
  id +
  '" aria-pressed="' +
  selected +
  '">' +
  label +
  "</button>";
const next = (id, label) =>
  '<button class="primary" data-act="' + id + '">' + label + " →</button>";
const html = (id, markup) => ($(id).innerHTML = markup);
const flow = (items) =>
  '<ol class="wiring">' +
  items.map((x) => "<li>" + x + "</li>").join("") +
  "</ol>";
const tags = (items) =>
  items.map((x) => '<span class="tag">' + x + "</span>").join(" ");
const prob = (v) => (100 * v).toFixed(1) + "%";
function intro(rank, title, brief) {
  $("#rank").textContent = rank;
  $("#mission").textContent = title;
  $("#brief").textContent = brief;
}
function stations(names) {
  document.querySelectorAll("[data-place]").forEach((el) => {
    delete el.dataset.next;
    el.removeAttribute("aria-label");
  });
  ["spool", "loom", "hatch"].forEach(
    (place, i) =>
      ($('[data-place="' + place + '"] span').textContent = names[i]),
  );
}
function shelf(text, open = false) {
  $("#shelf").textContent = text;
  $("#shelf").classList.toggle("open", open);
}
function trainee() {
  const count = state.order,
    stock = stocks[count],
    step = state.stage;
  intro(
    "Apprentice · Order " + (count + 1) + " of 2",
    count ? "Same request, new shelf" : "One plum bun for Koko",
    count
      ? "The new shift gets exactly the same words from Koko. Find out whether the same trained model will give her the same answer."
      : "Koko asks for a plum bun. Take her order at the spool, then carry it to the blue loom. The loom can propose a move. Only the pantry can read the shelf.",
  );
  stations(["Spool", "Loom", "Hatch"]);
  shelf(
    state.observation
      ? state.observation === "IN"
        ? "One plum bun"
        : "Empty tray"
      : "Shelf sealed",
    !!state.observation,
  );
  const steps = [
    [
      "spool",
      "Take the order",
      "The spool holds a new order. Koko’s question contains no current stock reading.",
    ],
    [
      "loom",
      "Run the model",
      "The runtime has saved Koko’s request. Work the loom to compute its next word.",
    ],
    [
      "hatch",
      "Open the pantry hatch",
      "The model proposed CHECK. Walk to the hatch to let the harness check permission and run the pantry tool.",
    ],
    [
      "loom",
      "Weave the reply",
      "The runtime has attached the pantry’s receipt. Give the model another turn with that evidence.",
    ],
    [
      "spool",
      "File this order",
      "Both turns are on the scroll. File the grounded reply at the spool.",
    ],
    [
      null,
      null,
      "The case is bound. Its stock reading can be traced back to the pantry.",
    ],
  ];
  const [place, label, text] = steps[step];
  for (const el of document.querySelectorAll("[data-place]")) {
    if (place === el.dataset.place) {
      el.dataset.next = "true";
      el.setAttribute("aria-label", el.textContent + " · " + label);
    }
  }
  html(
    "#task",
    '<p class="receipt">' +
      text +
      "</p>" +
      (place ? act("place-" + place, label) : ""),
  );
  $("#diagram-title").textContent = "One request through the agent";
  const path = ["Koko asks for plum"];
  if (step >= 1) path.push("Runtime saves request");
  if (step >= 2) path.push("Model · " + state.call);
  if (step >= 3)
    path.push("Harness allows read", "Tool · " + state.observation);
  if (step >= 4) path.push("Model · " + state.reply);
  if (step >= 5) path.push("Runtime files reply");
  let result = "";
  if (step >= 2) {
    const turn =
      step >= 4
        ? [...opening, state.call, "TOOL", state.observation, "ASSISTANT"]
        : opening;
    const proposed = predict(book, "bound", turn);
    result =
      "<p>The loom’s most likely next token was <b>" +
      proposed.word +
      "</b> (" +
      prob(proposed.probability) +
      " of its next-token probability). " +
      (step >= 4
        ? state.reply === "SERVE"
          ? "Tell Koko a plum bun is available."
          : "Ask the baker for an alternative."
        : "It has seen Koko’s words and has received no shelf reading.") +
      "</p>";
  }
  html("#diagram", flow(path) + result);
  html(
    "#next",
    step === 5
      ? count === 0
        ? next("next-order", "Take the second shift")
        : next("floor-1", "Open the stitching workshop") +
          act("replay-order", "Replay the first order")
      : "",
  );
}
function getStitches() {
  return state.offset === null
    ? null
    : stitch(book, stocks[state.stockIndex], state.marked, state.offset);
}
function windowText() {
  const tokens = scroll(stocks[state.stockIndex]);
  const row = state.row;
  return (
    "<p>At position " +
    (row + 1) +
    " the model can read through <b>" +
    tokens[row] +
    "</b>. " +
    (row < 9
      ? "The next word on this recorded scroll is <b>" +
        tokens[row + 1] +
        "</b>."
      : "The training scroll ends here.") +
    '</p><div class="strip">' +
    tokens
      .map(
        (w, i) =>
          '<span class="tag ' +
          (i > row ? "future" : "") +
          '">' +
          (i > row ? "·" : w) +
          "</span>",
      )
      .join("") +
    "</div>"
  );
}
function margin() {
  const rows = mothBench(book, state.covered, state.gradeStock);
  intro(
    "Bookbinder · The ink moth",
    "Shimi smudged the pantry receipt",
    "Shimi has covered the shelf reading and sewn it into the answer key. Mend both jobs. Let Michi read the pantry’s words while grading only the actions Michi writes.",
  );
  stations(["Change thread", "Try repair", "Lift or lay ink"]);
  shelf(state.covered ? "Ink blot" : "Ink lifted", !state.covered);
  html(
    "#task",
    '<div class="moth-card"><span class="moth" aria-hidden="true"><i></i><i></i><b>••</b></span><div><b>Shimi the ink moth</b><br>' +
      (state.covered
        ? "The stock tile is covered."
        : "The stock tile is visible.") +
      " " +
      (state.gradeStock
        ? "The pantry word is graded."
        : "Only the assistant is graded.") +
      '</div></div><div class="buttons">' +
      act(
        "moth-ink",
        state.covered ? "Lift ink off the receipt" : "Cover the receipt",
        !state.covered,
      ) +
      act(
        "moth-thread",
        state.gradeStock
          ? "Unstitch the pantry word"
          : "Stitch the pantry word",
        !state.gradeStock,
      ) +
      "</div>" +
      act("moth-bind", "Wind both scrolls through the loom"),
  );
  $("#diagram-title").textContent = "Two shelves under the same ink";
  html(
    "#diagram",
    '<div class="results">' +
      rows
        .map(
          (r) =>
            "<article><h3>Real shelf · " +
            r.stock +
            "</h3><p>Input the loom sees · <b>" +
            r.visible +
            "</b></p><p>Model proposes · <b>" +
            r.reply +
            "</b></p><p>Graded words · " +
            r.targets.join(" + ") +
            "</p><small>Mean loss · " +
            r.loss.toFixed(4) +
            " nats</small></article>",
        )
        .join("") +
      "</div><p>The whole-scroll model’s weights stay fixed. Lifting the ink changes the input. Unstitching a word changes which prediction errors enter the loss.</p>",
  );
  html(
    "#next",
    state.rescue
      ? next("floor-2", "Enter the release room") +
          act("replay-scroll", "Reopen the first scroll")
      : "",
  );
}

function binder() {
  if (state.margin) return margin();
  const stock = stocks[state.stockIndex],
    tokens = scroll(stock),
    r = getStitches();
  stations(["Clear thread", "Bind scroll", "Inspect receipt"]);
  shelf(stock === "IN" ? "Receipt · IN" : "Receipt · OUT", true);
  intro(
    "Bookbinder · Training scroll " + (state.stockIndex + 1) + " of 2",
    stock === "IN" ? "Who spoke these words?" : "Bind the empty-tray scroll",
    "Each tile is one token. Stitch only the action words Michi’s model should produce. The user’s question and the tool’s receipt stay on the scroll for the model to read.",
  );
  const strip =
    '<div class="strip">' +
    tokens
      .map(
        (word, i) =>
          '<button class="token" data-act="mark-' +
          i +
          '" aria-pressed="' +
          state.marked.includes(i) +
          '"><small>Tile ' +
          (i + 1) +
          "</small>" +
          word +
          "</button>",
      )
      .join("") +
    "</div>";
  html(
    "#task",
    "<fieldset><legend>Stitch the model’s action words</legend>" +
      strip +
      '</fieldset><fieldset><legend>Which position predicts each stitched word?</legend><div class="buttons">' +
      [
        [-1, "One tile before"],
        [0, "The same tile"],
        [1, "One tile after"],
      ]
        .map(([v, l]) => act("offset-" + v, l, state.offset === v))
        .join("") +
      "</div></fieldset>" +
      act("bind", "Bind and test this scroll"),
  );
  $("#diagram-title").textContent = "What can the loom see?";
  let rows = "";
  if (r && r.rows.length)
    rows =
      "<p>" +
      r.rows
        .map((x) =>
          x.value === null
            ? "No position for " + x.word
            : "Position " + (x.row + 1) + " → " + x.word,
        )
        .join(" · ") +
      "</p><p><b>Mean token loss · " +
      (r.mean === null ? "outside scroll" : r.mean.toFixed(5) + " nats") +
      "</b>. A lower loss means the model assigned more probability to the stitched words under this alignment.</p>";
  html(
    "#diagram",
    '<label for="cursor">Slide through the model’s reading positions</label><div class="inspector"><input id="cursor" type="range" min="0" max="9" value="' +
      state.row +
      '"></div><div id="window">' +
      windowText() +
      "</div>" +
      rows,
  );
  html(
    "#next",
    state.scrolls[state.stockIndex]
      ? state.stockIndex === 0
        ? next("next-scroll", "Bind the other receipt")
        : next("moth-start", "Meet Shimi the ink moth")
      : "",
  );
}
function activeJob() {
  return state.free
    ? { edition: state.edition, allowed: state.allowed }
    : jobs[state.job];
}
const decisions = {
  open: "Let the agent work",
  retrain: "Teach the opening move",
  clerk: "Hand off to the baker",
};
function evaluator() {
  const j = activeJob();
  stations(["Feed receipt", "Run live", "Inspect gate"]);
  shelf(j.allowed ? "Read permitted" : "Hatch locked", j.allowed);
  intro(
    state.free
      ? "Expert · Free workshop"
      : "Expert · Trial " + (state.job + 1) + " of 3",
    state.free ? "Mix your own shift" : j.title,
    state.free
      ? "Choose either trained edition and a pantry permission. Compare its recorded answer with its actions on a live order."
      : j.task,
  );
  let controls = state.free
    ? '<fieldset><legend>Model and access</legend><div class="buttons">' +
      act("edition-last", "Last-page edition", j.edition === "last") +
      act("edition-bound", "Whole scroll", j.edition === "bound") +
      act("permit-on", "Permit reads", j.allowed) +
      act("permit-off", "Lock hatch", !j.allowed) +
      "</div></fieldset>"
    : "";
  controls +=
    '<p class="receipt"><b>' +
    (j.edition === "last" ? "Last-page edition" : "Whole-scroll edition") +
    "</b> · Pantry read " +
    (j.allowed ? "permitted" : "locked") +
    '.</p><div class="buttons">' +
    act("given", "Feed recorded receipts", state.given) +
    act("live", "Run both live orders", state.live) +
    "</div>";
  if (state.given && state.live)
    controls +=
      '<fieldset><legend>What should Koko do with this shift?</legend><div class="buttons">' +
      Object.entries(decisions)
        .map(([k, v]) => act("decision-" + k, v))
        .join("") +
      "</div></fieldset>";
  html("#task", controls);
  $("#diagram-title").textContent = "Recorded replies and live orders";
  const given = state.given ? trial(book, j.edition, j.allowed, "given") : null,
    live = state.live ? trial(book, j.edition, j.allowed, "live") : null;
  html(
    "#diagram",
    '<div class="results"><article><h3>Teacher supplies the prefix</h3>' +
      (given
        ? given
            .map(
              (r) =>
                "<p>Given CHECK + " + r.given + " → <b>" + r.reply + "</b></p>",
            )
            .join("") +
          "<b>" +
          given.filter((r) => r.match).length +
          " / 2 final replies correct</b>"
        : "<p>Read a saved lookup and its known receipt, then predict the last action.</p>") +
      "</article><article><h3>Agent starts from Koko’s request</h3>" +
      (live
        ? live
            .map(
              (r, i) =>
                "<p>" +
                stocks[i] +
                " shelf · proposes " +
                r.call +
                " → " +
                (r.status === "early"
                  ? "no lookup requested"
                  : r.status === "denied"
                    ? "permission denied"
                    : "reads " + r.stock + " → " + r.reply) +
                "</p>",
            )
            .join("") +
          "<b>" +
          live.filter((r) => r.status === "grounded").length +
          " / 2 grounded replies · " +
          live.reduce((n, r) => n + r.reads, 0) +
          " shelf reads</b>"
        : "<p>Start from the request, run an authorized lookup if proposed, and wait for its result.</p>") +
      "</article></div>",
  );
  html(
    "#next",
    state.free
      ? act("revisit", "Revisit the trials")
      : state.trials[state.job]
        ? state.job === 2
          ? next("free", "Try your own shift")
          : next("next-job", "Open the next trial")
        : "",
  );
}
function render() {
  const score =
    Number(state.orders.length === 2) +
    Number(!!state.rescue) +
    Number(state.trials.length === 3);
  $("#score").textContent = score + " / 3 sparrows";
  html(
    "#seals",
    Array.from(
      { length: 3 },
      (_, i) => '<i class="' + (i < score ? "earned" : "") + '"></i>',
    ).join(""),
  );
  document.querySelectorAll("[data-floor]").forEach((b) => {
    const n = Number(b.dataset.floor);
    b.disabled = n > Math.min(score, 2);
    if (n === state.floor) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  [trainee, binder, evaluator][state.floor]();
  $("#notice").textContent = message;
  $("#souvenir").hidden = score !== 3;
  persist();
}
function floor(n) {
  state.floor = n;
  message = "";
  render();
  $("#mission").focus();
}
function visit(place) {
  $(".michi").style.left = { spool: "4%", loom: "39%", hatch: "68%" }[place];
  if (state.floor === 1) {
    if (state.margin)
      return action(
        { spool: "moth-thread", loom: "moth-bind", hatch: "moth-ink" }[place],
      );
    if (place === "loom") return action("bind");
    if (place === "spool") {
      state.marked = [];
      message = "The thread is clear. All context tokens remain on the scroll.";
    } else {
      state.row = 7;
      message =
        "The shelf supplied " +
        stocks[state.stockIndex] +
        ". A later prediction can still use that receipt when its own training loss is zero.";
    }
  } else if (state.floor === 2) {
    if (place === "spool") return action("given");
    if (place === "loom") return action("live");
    message = activeJob().allowed
      ? "The harness permits a pantry read only after CHECK."
      : "The harness refuses even a valid CHECK on this shift.";
  } else {
    const stock = stocks[state.order],
      step = state.stage;
    if (step === 0 && place === "spool") {
      state.stage++;
      message = "Koko’s request is on the scroll. Walk to the loom.";
    } else if (step === 1 && place === "loom") {
      state.call = predict(book, "bound", opening).word;
      state.stage++;
      message =
        "The model proposed " +
        state.call +
        ". It still has no pantry receipt.";
    } else if (step === 2 && place === "hatch") {
      const result = openHatch(state.call, true, () => stock);
      if (result.status === "observed") {
        state.observation = result.stock;
        state.stage++;
        message =
          "The harness ran one read. The pantry returned " +
          result.stock +
          " and the runtime saved it.";
      } else message = "The clerk needs an allowed CHECK proposal.";
    } else if (step === 3 && place === "loom") {
      state.reply = predict(book, "bound", [
        ...opening,
        state.call,
        "TOOL",
        state.observation,
        "ASSISTANT",
      ]).word;
      state.stage++;
      message =
        "With a real receipt, the model now proposes " + state.reply + ".";
    } else if (step === 4 && place === "spool") {
      const receipt = {
        call: state.call,
        reads: 1,
        stock: state.observation,
        reply: state.reply,
        status: state.reply === scroll(stock)[9] ? "grounded" : "wrong",
      };
      if (receipt.status === "grounded") {
        state.orders[state.order] = receipt;
        state.stage++;
        message = state.order
          ? "First sparrow! The same goal got two answers because the tool saw different stock."
          : "Case filed. Koko can have a plum bun on this shift.";
      } else
        message =
          "The reply disagrees with the pantry. Ask the baker to review this order.";
    } else
      message =
        step === 5
          ? "This order is filed. Use the next workshop button below."
          : place === "hatch"
            ? "The pantry opens once per order, after the model proposes CHECK."
            : "Follow the active work slip beside the bench.";
  }
  render();
}
function action(a) {
  if (a.startsWith("place-")) return visit(a.slice(6));
  if (a.startsWith("floor-")) return floor(Number(a.slice(6)));
  if (a === "next-order") {
    Object.assign(state, {
      order: 1,
      stage: 0,
      call: null,
      observation: null,
      reply: null,
    });
    message = "A fresh order. The tool will read today’s shelf.";
  } else if (a.startsWith("mark-")) {
    const i = Number(a.slice(5));
    state.marked = state.marked.includes(i)
      ? state.marked.filter((k) => k !== i)
      : [...state.marked, i].sort((x, y) => x - y);
    message = state.marked.length + " words stitched.";
  } else if (a.startsWith("offset-")) {
    state.offset = Number(a.slice(7));
    message =
      "The notebook now shows which position predicts each stitched word.";
  } else if (a === "bind") {
    const r = getStitches();
    if (!r || !state.marked.length)
      message =
        "Choose the assistant’s action words and a prediction position.";
    else if (!equal(state.marked, [5, 9]))
      message =
        "The assistant writes the lookup CHECK and the final reply. The pantry writes the stock observation. Inspect each role on the scroll.";
    else if (!r.correct)
      message =
        "A decoder predicts the next token. Put the needle one tile before each target so it cannot read the answer first.";
    else {
      state.scrolls[state.stockIndex] = {
        stock: stocks[state.stockIndex],
        marked: [...state.marked],
        offset: state.offset,
        loss: r.mean,
      };
      message = state.stockIndex
        ? "Two scrolls bound. Shimi has smudged the spare copies upstairs."
        : "Scroll bound. The IN observation was context for SERVE.";
    }
  } else if (a === "replay-order") {
    Object.assign(state, {
      order: 0,
      stage: 0,
      call: null,
      observation: null,
      reply: null,
    });
    message = "The spool is ready for Koko’s first shift again.";
  } else if (a === "replay-scroll") {
    Object.assign(state, {
      margin: false,
      stockIndex: 0,
      marked: [],
      offset: null,
      row: 4,
    });
    message = "The first training scroll is open.";
  } else if (a === "moth-start") {
    state.margin = true;
    message = "Shimi has mixed up the context and the answer key.";
  } else if (a === "moth-ink") {
    state.covered = !state.covered;
    message =
      "Both shifts have been recomputed from their current input tapes.";
  } else if (a === "moth-thread") {
    state.gradeStock = !state.gradeStock;
    message =
      "The score now uses the selected targets. The model inputs and weights did not change.";
  } else if (a === "moth-bind") {
    if (state.covered)
      message =
        "Both inputs still hide the observation. Lift the ink so the loom can tell IN from OUT.";
    else if (state.gradeStock)
      message =
        "The two replies now follow the shelf. Unstitch the pantry word to leave only the assistant’s actions in the loss.";
    else {
      state.rescue = mothReceipt(book);
      message =
        "Second sparrow! Shimi folds her wings. The model reads the pantry receipt and learns from its own two actions.";
    }
  } else if (a === "next-scroll") {
    Object.assign(state, { stockIndex: 1, marked: [], offset: null, row: 4 });
    message = "The tool now reports OUT. Find the two actions on this scroll.";
  } else if (a === "given" || a === "live") {
    state[a] = true;
    message =
      a === "given"
        ? "The teacher put the lookup and stock into both histories. The model supplied only each final word."
        : "Both live agents began with Koko’s words. The notebook shows exactly how far each got.";
  } else if (a.startsWith("decision-")) {
    const j = activeJob(),
      r = trialReceipt(j);
    if (a.slice(9) !== r.decision)
      message =
        "Compare the first live action, actual read count and the permission. Which part needs to change?";
    else {
      if (!state.free) state.trials[state.job] = r;
      message = {
        open: "Both calls fetched a receipt and both replies matched. Koko can open this shift.",
        retrain:
          "The last-page edition can finish a supplied history. It proposed SERVE before checking the shelf on both live orders.",
        clerk:
          "The model asked correctly. The harness denied both reads. Give the order to the authorized baker.",
      }[r.decision];
      if (!state.free && state.job === 2) message += " Third sparrow earned!";
    }
  } else if (["next-job", "free", "revisit"].includes(a)) {
    state.free = a === "free";
    state.job = a === "next-job" ? state.job + 1 : 0;
    state.given = false;
    state.live = false;
    message = "";
  } else if (a.startsWith("permit-") || a.startsWith("edition-")) {
    if (a.startsWith("permit-")) state.allowed = a === "permit-on";
    else state.edition = a.slice(8);
    state.given = false;
    state.live = false;
    message = "The bench is ready. Run both evaluations again.";
  }
  render();
}
$("#game").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  const { act: a, place, floor: f } = b.dataset;
  if (f !== undefined) return floor(Number(f));
  if (place) return visit(place);
  if (!a) return;
  action(a);
  if (!b.isConnected)
    document
      .querySelector('[data-act="' + a + '"]')
      ?.focus({ preventScroll: true });
  if (["next-order", "next-scroll", "next-job", "free", "revisit"].includes(a))
    $("#mission").focus();
});
$("#diagram").addEventListener("input", (e) => {
  if (e.target.id !== "cursor") return;
  state.row = Number(e.target.value);
  html("#window", windowText());
  persist();
});
$("#save-journal").addEventListener("click", () => {
  const journal = {
    version: 1,
    orders: state.orders,
    scrolls: state.scrolls,
    rescue: state.rescue,
    trials: state.trials,
  };
  try {
    review(book, journal);
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(journal, null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "tsuzuri-journal.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    message = "Journal replayed and saved.";
  } catch {
    message =
      "The evidence did not replay. Revisit the workshops to restore it.";
  }
  render();
});
async function load() {
  $("#retry").hidden = true;
  $("#loading").textContent = "Unrolling the model’s tiny book of weights…";
  try {
    const r = await fetch("examples/tsuzuri-weights.json");
    if (!r.ok) throw Error("weights unavailable");
    book = await r.json();
    predict(book, "bound", opening);
    restore();
    render();
    $("#loading").hidden = true;
    $("#game").hidden = false;
  } catch {
    $("#loading").textContent =
      "The trained weights could not be opened. Reopen the book to try again.";
    $("#retry").hidden = false;
  }
}
$("#retry").addEventListener("click", load);
load();
