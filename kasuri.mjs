import {
  base,
  project,
  choose,
  training,
  freshTicket,
  train,
  serve,
  gradients,
  weave,
  target,
  tiedFactors,
  patternMatches,
  determinant,
  params,
  register,
  capacity,
  adapterPages,
  orders,
  emptyRack,
  usedPages,
  shopScores,
  move,
  solveRack,
  outer,
  merge,
} from "./examples/kasuri.mjs";
const $ = (id) => document.getElementById(id);
const sessionKey = "miko-kasuri-run-v1",
  stampKey = "miko-kasuri-v1/stamp/loom";
const vec = (v) => "[" + v.map((n) => Number(n.toFixed(3))).join(", ") + "]";
const button = (cmd, text, cls = "", pressed) =>
  '<button type="button" data-cmd="' +
  cmd +
  '" class="' +
  cls +
  '"' +
  (pressed === undefined ? "" : ' aria-pressed="' + pressed + '"') +
  ">" +
  text +
  "</button>";
const stages = {
  register: [
    "First shift · Changing the world",
    "Where does today’s answer live?",
    "Read Koko’s K17 ticket on market day and festival day. Watch the keeper change while the same base layer still proposes a reply.",
  ],
  train: [
    "Second shift · Train the lookup habit",
    "Weave a small correction",
    "A low-rank adapter learns a correction to the frozen base layer. Work the training treadle. Then use the validation swatch to check what action the adapted model would take.",
  ],
  rank: [
    "Third shift · The two-crane commission",
    "Weave the two diagonal marks",
    "One shuttle makes one outer product. A selects the columns and B selects the rows to dye. Match the diagonal order and discover how many shuttles it takes.",
  ],
  join: [
    "Finishing seam · Adapter composition",
    "Keep the cross-stitches out",
    "The spool moth offers to tie the two column threads together and the two row threads together. Inspect the two proposed hems. Which preserves the diagonal that you wove?",
  ],
  rack: [
    "Final shift · The spool moth",
    "Serve the bakery and the ferry",
    "The spool moth has left six free pages beside one shared base model. Serve all three tickets with two adapter loads. Keep two tickets active together at least once.",
  ],
  lab: [
    "Loom master · Open studio",
    "You earned the crane brooch",
    "Try the trained adapter on your own input, compare a merged layer, and replay the serving schedules.",
  ],
};
const patterns = [
  [1, 0],
  [0, 1],
  [1, 1],
];
const clean = () => ({
  stage: "register",
  day: "market",
  seen: [],
  showSlip: false,
  passes: 0,
  zeroSeed: false,
  checked: false,
  receipt: null,
  pickA: 0,
  pickB: 0,
  limit: 1,
  cloth: [],
  rack: emptyRack(),
  delivery: null,
});
let state = clean(),
  history = [];
function fitted(s) {
  return s.zeroSeed
    ? train(s.passes, { a: [0, 0, 0], b: [0, 0] })
    : train(s.passes);
}
function act(cmd) {
  const s = state;
  if (s.stage === "register") {
    if (cmd === "day") {
      s.day = s.day === "market" ? "festival" : "market";
      s.showSlip = false;
      return "The keeper changed shifts. K17 still belongs to Koko.";
    }
    if (cmd === "read") {
      s.showSlip = true;
      if (!s.seen.includes(s.day)) s.seen.push(s.day);
      return (
        "Harness accepted K17. The register returned “" +
        register("K17", s.day) +
        ".”"
      );
    }
    if (cmd === "memorize")
      throw Error(
        "That keeper belongs to one day. Try the other shop day and see which fact changes.",
      );
    if (cmd === "habit") {
      if (s.seen.length !== 2)
        throw Error("Open the register on both days to compare the evidence.");
      s.stage = "train";
      return "The keeper changes. The repeatable behavior is to request a fresh lookup.";
    }
  }
  if (s.stage === "train") {
    if (cmd === "pass1" || cmd === "pass8") {
      if (s.passes === 80)
        throw Error(
          "The swatch has 80 passes. Test it or unthread the adapter.",
        );
      s.passes = Math.min(80, s.passes + (cmd === "pass1" ? 1 : 8));
      s.checked = false;
      s.receipt = null;
      if (s.zeroSeed)
        return "Both gradients are zero. A receives its signal through B, and B receives its signal through A. Restore the seeded adapter to learn.";
      return s.passes === 1
        ? "B moved on the first pass. A’s gradient was zero because B began at zero."
        : "Updated A and B using both training tickets. The base weights stayed frozen.";
    }
    if (cmd === "unthread" || cmd === "zero-seed") {
      s.zeroSeed = cmd === "zero-seed";
      s.passes = 0;
      s.checked = false;
      s.receipt = null;
      return s.zeroSeed
        ? "A and B both start at zero. Try one pass and inspect the gradients."
        : "Back to the seeded adapter. A has one nonzero thread and B starts at zero.";
    }
    if (cmd === "validate") {
      const output = serve(fitted(s), freshTicket.x);
      s.checked = true;
      return choose(output) === "lookup"
        ? "Validation scores " +
            vec(output) +
            ". Lookup wins. The register still supplies the keeper."
        : "Validation scores " +
            vec(output) +
            ". Reply still wins. Train the factors and test again.";
    }
    if (cmd === "run-agent" || cmd === "other-day") {
      if (!s.checked)
        throw Error(
          "Test the validation swatch before running its proposed action.",
        );
      if (cmd === "other-day")
        s.day = s.day === "market" ? "festival" : "market";
      const proposal = choose(serve(fitted(s), freshTicket.x));
      s.receipt = proposal === "lookup" ? register("K17", s.day) : null;
      return s.receipt
        ? "Model → lookup. Harness → K17 permitted. Tool → " +
            s.receipt +
            ". The runtime kept the observation."
        : "Model → reply. The tool did not run. Yesterday’s label is still the only clue.";
    }
    if (cmd === "commission") {
      if (!s.checked || choose(serve(fitted(s), freshTicket.x)) !== "lookup")
        throw Error("Test the fresh swatch and make lookup win first.");
      if (!s.receipt)
        throw Error(
          "Run the adapted agent to collect a real register observation.",
        );
      s.stage = "rank";
      return "Michi hangs a diagonal order beside the loom. Each square is a weight correction.";
    }
  }
  if (s.stage === "rank") {
    if (/^[ab][0-2]$/.test(cmd)) {
      s[cmd[0] === "a" ? "pickA" : "pickB"] = Number(cmd[1]);
      return "The preview shows one row-by-column product.";
    }
    if (cmd === "weave") {
      if (s.cloth.length >= s.limit)
        throw Error(
          "This frame is full. Test the cloth or lift the last shuttle.",
        );
      s.cloth.push({ a: patterns[s.pickA], b: patterns[s.pickB] });
      return "One shuttle laid down B × A. Its correction has been added to the cloth.";
    }
    if (cmd === "undo") {
      if (!s.cloth.length) throw Error("The frame is empty.");
      s.cloth.pop();
      return "Lifted the last shuttle.";
    }
    if (cmd === "judge") {
      if (!s.cloth.length)
        throw Error("Weave one shuttle before inspecting the pattern.");
      if (s.limit === 1) {
        s.limit = 2;
        return "One outer product has determinant 0. The diagonal order has determinant 1. You earned a second shuttle for an independent correction.";
      }
      if (!patternMatches(weave(s.cloth)))
        throw Error(
          "Compare the four squares. A dark mark belongs only on each diagonal. Lift a shuttle and change its rows or columns.",
        );
      s.stage = "join";
      return "Diagonal matched. Finish the seam before packing the loom.";
    }
  }
  if (s.stage === "join") {
    if (cmd === "tie")
      throw Error(
        "The tied threads add B₁A₂ and B₂A₁. Those cross terms dye the two unwanted corners.",
      );
    if (cmd === "sum") {
      s.stage = "rack";
      return "Both intended corrections are preserved. The shops can also keep separate adapters and route each request by its tag.";
    }
  }
  if (s.stage === "rack") {
    if (cmd === "restart-rack") {
      s.rack = emptyRack();
      s.delivery = null;
      return "The three tickets returned to the queue. Try grouping the two bakery notices.";
    }
    if (s.delivery) {
      if (cmd === "ship/reply" || cmd === "ship/lookup") {
        const id = s.delivery,
          shop = orders[id].shop,
          action = choose(shopScores(shop, fitted(s)));
        if (cmd !== "ship/" + action)
          throw Error(
            "Read the tagged shop’s scores before sending its proposal. This notice is still live.",
          );
        s.rack = move(s.rack, "finish/" + id);
        s.delivery = null;
        return (
          "Delivered " +
          orders[id].label +
          " with its " +
          shop +
          " adapter. The request’s KV pages are free. Its adapter stays resident."
        );
      }
      if (cmd === "cancel") {
        s.delivery = null;
        return "Ticket stays live. Its pages are still reserved.";
      }
      throw Error("Finish checking this notice or return it to the loom.");
    }
    if (cmd.startsWith("check/")) {
      const id = cmd.slice(6);
      if (!s.rack.active.includes(id))
        throw Error("Admit this ticket before reading the scores.");
      s.delivery = id;
      return "Inspecting the selected shop’s proposal for its known notice.";
    }
    if (cmd.startsWith("admit/") || cmd.startsWith("lift/")) {
      s.rack = move(s.rack, cmd);
      return cmd.startsWith("lift/")
        ? "Lifted an idle adapter. Its pages are free."
        : "Admitted the ticket. Its adapter and KV pages are resident.";
    }
    if (cmd === "claim") {
      if (s.rack.done.length !== 3)
        throw Error(
          "Three delivered notices are needed. Check every active ticket’s scores.",
        );
      if (s.rack.loads !== 2 || s.rack.peak < 2)
        throw Error(
          "All notices arrived. Replay the rack to use exactly two adapter loads and overlap two tickets.",
        );
      s.stage = "lab";
      return "Two loads, three deliveries and two tickets served together. Koko pins the crane brooch to your scarf.";
    }
  }
  throw Error("Choose a move available in this shift.");
}
function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey) || "[]");
    if (!Array.isArray(saved)) return;
    for (const cmd of saved) {
      if (typeof cmd !== "string") break;
      try {
        act(cmd);
        history.push(cmd);
      } catch {
        break;
      }
    }
  } catch {}
}
const sets = (labels, prefix) =>
  labels
    .map((v, i) =>
      button(
        prefix + i,
        vec(v),
        "",
        state[prefix === "a" ? "pickA" : "pickB"] === i,
      ),
    )
    .join("");
const swatch = (matrix, name) =>
  "<div><b>" +
  name +
  '</b><div class="swatch" role="img" aria-label="' +
  name +
  " " +
  matrix.map(vec).join(" then ") +
  '">' +
  matrix
    .flat()
    .map((v) => '<span class="' + (v ? "dyed" : "") + '">' + v + "</span>")
    .join("") +
  "</div></div>";
function registerView(s) {
  return (
    '<div class="cards"><div class="card dark"><p class="label">Base model · both days</p><h3>Parcel location missing</h3><p>Current scores · Reply 1 · Lookup 0</p><p>Proposal → reply from the old label</p></div><div class="card"><p class="label">Register · ' +
    (s.day === "market" ? "Market day" : "Festival day") +
    '</p><h3>Koko’s ticket K17</h3><p class="sample">' +
    (s.showSlip
      ? register("K17", s.day)
      : "A sealed slip from today’s keeper.") +
    '</p><div class="buttons">' +
    button("read", "Read today’s register") +
    button("day", "Switch shop day") +
    "</div></div></div>"
  );
}
function trainView(s) {
  const model = fitted(s),
    score = serve(model, freshTicket.x),
    loss = gradients(model).loss;
  return (
    '<div class="cards"><div class="card"><h3>Two teaching tickets</h3><p>Features count known clues, missing clues and explicit lookup requests, in that order. The two scores mean reply and lookup.</p>' +
    training
      .map(
        (t, i) =>
          '<p class="sample">' +
          (i ? "Missing clue" : "Known clue") +
          " · " +
          vec(t.x) +
          " → " +
          vec(t.y) +
          "</p>",
      )
      .join("") +
    "<p>Fresh validation swatch · order number known, keeper and pickup counter missing → " +
    vec(freshTicket.x) +
    '</p></div><div class="card dark"><p class="label">One thread channel · α/r = 1</p><h3>Base + B(Ax)</h3><p class="threads">A ' +
    vec(model.a) +
    "<br>B " +
    vec(model.b) +
    "</p><p>Base W · " +
    base.map(vec).join(" / ") +
    "</p><p>Passes · " +
    s.passes +
    " · Training loss · " +
    Number(loss.toPrecision(3)) +
    '</p><div class="trainchart" aria-hidden="true"><i style="width:' +
    Math.min(100, 200 * loss) +
    '%"></i></div>' +
    (s.checked
      ? '<p class="tested">Validation · ' +
        vec(score) +
        " → " +
        choose(score) +
        "</p>"
      : "") +
    "<p>Gradient A · " +
    vec(gradients(model).da) +
    " · B · " +
    vec(gradients(model).db) +
    "</p>" +
    (s.receipt ? '<p class="receipt">Saved K17 · ' + s.receipt + "</p>" : "") +
    "</div></div>"
  );
}
function rankView(s) {
  return (
    '<div class="swatches"><div class="pair">' +
    swatch(target, "Order") +
    swatch(weave(s.cloth), "Your cloth") +
    swatch(outer(patterns[s.pickB], patterns[s.pickA]), "Next shuttle") +
    '</div><p>1 dyes a square indigo. 0 leaves the warp bare. Stacked shuttles add their numbers.</p><p><b>A · choose columns</b></p><div class="buttons">' +
    sets(patterns, "a") +
    '</div><p><b>B · choose rows</b></p><div class="buttons">' +
    sets(patterns, "b") +
    "</div><p>Shuttles on frame · " +
    s.cloth.length +
    " of " +
    s.limit +
    " · Cloth determinant · " +
    determinant(weave(s.cloth)) +
    "</p></div>"
  );
}
function joinView(s) {
  return (
    '<div class="swatches"><div class="pair">' +
    swatch(target, "Koko’s order") +
    swatch(tiedFactors(s.cloth), "Tied factors") +
    swatch(weave(s.cloth), "Added corrections") +
    "</div><p><b>Tied factors</b> · (B₁ + B₂)(A₁ + A₂)</p><p><b>Added corrections</b> · B₁A₁ + B₂A₂</p><p>Both adapters have weight one here. The order asks for two dark squares.</p></div>"
  );
}
function rackView(s) {
  const r = s.rack,
    pages = [];
  for (const id of r.loaded)
    for (let i = 0; i < adapterPages[id]; i++)
      pages.push([
        id === "bakery" ? "bun" : "port",
        id === "bakery" ? "Baker" : "Ferry",
      ]);
  for (const id of r.active)
    for (let i = 0; i < orders[id].kv; i++) pages.push(["kv", id + " KV"]);
  while (pages.length < capacity) pages.push(["", "Free"]);
  let result =
    '<div class="rack"><div class="moth-line"><i class="moth" aria-hidden="true"><b>••</b></i><div><h3>The spool moth’s six-page rack</h3><p>“One base loom, two shops. Can you keep my tags in order?”</p></div></div><div class="rackgrid">' +
    pages
      .map(([cls, t]) => '<span class="' + cls + '">' + t + "</span>")
      .join("") +
    '</div><p>The shared base already has its own space. A resident bakery adapter takes 2 pages, the ferry adapter 3. Each live request also holds its own temporary KV pages.</p><div class="numbers"><span>' +
    usedPages(r) +
    "/6 pages</span><span>Adapter loads · " +
    r.loads +
    "</span><span>Peak live · " +
    r.peak +
    "</span><span>Delivered · " +
    r.done.length +
    "/3</span></div></div>";
  if (s.delivery) {
    const o = orders[s.delivery],
      scores = shopScores(o.shop, fitted(s));
    return (
      result +
      '<div class="card"><p class="label">Tagged request · ' +
      o.shop +
      "</p><h3>" +
      o.label +
      "</h3><p>Same feature row " +
      vec([1, 0, 0]) +
      ". Bakery can reply to a known notice. Ferry checks its timetable. The loaded " +
      o.shop +
      " adapter scores reply " +
      scores[0] +
      " and lookup " +
      scores[1] +
      ". The moth offers the other shop’s stamp, which would score " +
      vec(shopScores(o.shop === "bakery" ? "ferry" : "bakery", fitted(s))) +
      '.</p><div class="buttons">' +
      button("ship/reply", "Send reply proposal") +
      button("ship/lookup", "Send lookup proposal") +
      button("cancel", "Keep ticket active") +
      "</div></div>"
    );
  }
  return (
    result +
    '<div class="tickets"><h3>Shop tickets</h3>' +
    Object.entries(orders)
      .map(
        ([id, o]) =>
          "<p><span><b>" +
          o.label +
          "</b> · " +
          o.shop +
          " · " +
          o.kv +
          " KV</span>" +
          (r.done.includes(id)
            ? "Delivered ✓"
            : r.active.includes(id)
              ? button("check/" + id, "Check scores")
              : button("admit/" + id, "Admit ticket")) +
          "</p>",
      )
      .join("") +
    '<div class="buttons">' +
    r.loaded
      .map((id) => button("lift/" + id, "Lift " + id + " adapter"))
      .join("") +
    "</div></div>"
  );
}
const atlas = solveRack();
let sample = [1, 2, 0],
  gain = 1;
function sampleText() {
  const model = fitted(state),
    adapted = serve(model, sample, gain),
    merged = project(merge(model, gain), sample);
  return (
    "Input " +
    vec(sample) +
    " · Base " +
    vec(project(base, sample)) +
    " · Gain " +
    gain +
    " · Adapted " +
    vec(adapted) +
    " · Merged " +
    vec(merged) +
    " · Proposal " +
    choose(adapted)
  );
}
function labView() {
  const n = params(4096, 4096, 8);
  return (
    '<div class="card"><span class="charm">✿ Crane brooch</span><h3>Try a new feature row</h3><p>Change the visible clues. Both computation paths use the adapter you trained in shift two.</p><div class="lab-input">' +
    ["Known clues", "Missing clues", "Lookup requests"]
      .map(
        (t, i) =>
          "<label>" +
          t +
          ' <input type="range" min="0" max="3" step="1" value="' +
          sample[i] +
          '" data-input="' +
          i +
          '"></label>',
      )
      .join("") +
    '</div><p><label>Adapter gain <select id="gain"><option value="0">0 · base alone</option><option value="0.5">½ · half strength</option><option value="1" selected>1 · trained strength</option><option value="2">2 · double strength</option></select></label></p><p>Keep the original ticket and turn the adapter down. At which setting does the lookup stop winning?</p><p id="sample" aria-live="polite">' +
    sampleText() +
    '</p></div><div class="card"><h3>The spool moth’s route book</h3><p>There are ' +
    atlas.schedules +
    " legal completed schedules in this tiny rack. Pick a row to see one witness.</p>" +
    Object.entries(atlas.examples)
      .map(
        ([k, path]) =>
          "<details><summary>" +
          k.split("/")[0] +
          " loads · peak " +
          k.split("/")[1] +
          "</summary><p>" +
          path.map((x) => x.replace("/", " ")).join(" → ") +
          "</p></details>",
      )
      .join("") +
    "<p>A 4096 × 4096 weight matrix has " +
    n.base.toLocaleString("en-US") +
    " weights. A rank-8 adapter for that single matrix trains " +
    n.adapter.toLocaleString("en-US") +
    ' factor weights.</p><a href="examples/kasuri.mjs" download>Take the JavaScript lab home</a><p>What if the model proposes several routes? <a href="kagaribi.html#steps">Carry two plans up Kagaribi Lantern Steps</a>.</p></div>'
  );
}
const views = {
  register: registerView,
  train: trainView,
  rank: rankView,
  join: joinView,
  rack: rackView,
  lab: labView,
};
function paint(message = "") {
  const s = state,
    [label, title, goal] = stages[s.stage];
  $("stage").textContent = label;
  $("title").textContent = title;
  $("goal").textContent = goal;
  $("game").innerHTML = views[s.stage](s);
  $("notice").textContent = message;
  const controls = {
    register:
      button("memorize", "Train on the keeper’s name") +
      button("habit", "Teach the habit of looking up", "mainaction"),
    train:
      button("pass1", "Weave 1 pass") +
      button("pass8", "Weave 8 passes") +
      button("zero-seed", "Try both factors at zero") +
      button("unthread", "Restore seeded adapter") +
      button("validate", "Test validation swatch") +
      button("run-agent", "Run this agent on K17") +
      (s.checked ? button("other-day", "Replay on the other shop day") : "") +
      button("commission", "Take the crane commission", "mainaction"),
    rank:
      button("weave", "Weave this shuttle") +
      button("undo", "Lift last shuttle") +
      button("judge", "Inspect the cloth", "mainaction"),
    join:
      button("tie", "Tie the raw factors") +
      button("sum", "Add the finished corrections", "mainaction"),
    rack:
      button("restart-rack", "Replay serving shift") +
      button("claim", "Claim crane brooch", "mainaction"),
    lab: button("again", "Start a new apprenticeship"),
  };
  $("actions").innerHTML = controls[s.stage];
}
const room = $("room");
room.addEventListener("click", (e) => {
  const b = e.target.closest("[data-cmd]");
  if (!b) return;
  const cmd = b.dataset.cmd,
    previous = state.stage;
  if (cmd === "again") {
    state = clean();
    history = [];
    sample = [1, 2, 0];
    gain = 1;
  }
  let message = "Koko brings a fresh ticket.";
  try {
    if (cmd !== "again") {
      message = act(cmd);
      history.push(cmd);
    }
  } catch (err) {
    $("notice").textContent = err.message;
    return;
  }
  try {
    sessionStorage.setItem(sessionKey, JSON.stringify(history));
    if (state.stage === "lab") localStorage.setItem(stampKey, "true");
  } catch {}
  paint(message);
  if (previous !== state.stage) {
    $("title").focus({ preventScroll: true });
    room.scrollIntoView({ block: "start" });
  } else {
    room
      .querySelector('[data-cmd="' + cmd + '"]')
      ?.focus({ preventScroll: true });
  }
  if (cmd === "weave" || cmd.startsWith("pass"))
    $("game").firstElementChild?.classList.add("loom-move");
});
room.addEventListener("input", (e) => {
  if (e.target.id === "gain") {
    gain = Number(e.target.value);
    $("sample").textContent = sampleText();
    return;
  }
  if (!e.target.matches("[data-input]")) return;
  sample[Number(e.target.dataset.input)] = Number(e.target.value);
  $("sample").textContent = sampleText();
});
restore();
paint();
const start = $("start");
start.disabled = false;
start.textContent = history.length
  ? "Return to the loom ↓"
  : "Take a seat at the loom ↓";
start.addEventListener("click", () => {
  $("title").focus({ preventScroll: true });
  room.scrollIntoView({ block: "start" });
});
