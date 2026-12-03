import {
  modes,
  guests,
  capture,
  replay,
  checkedQuote,
  floors,
  claims,
  verify,
} from "./examples/hajimari/lantern.mjs";
const $ = (id) => document.getElementById(id),
  data = JSON.parse($("records").textContent);
const value = (tag, text) => {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
};
const memory = new Map(),
  prefix = "miko.hajimari.v1.";
function read(key) {
  if (memory.has(key)) return memory.get(key);
  try {
    return JSON.parse(localStorage.getItem(prefix + key));
  } catch {
    return null;
  }
}
function save(key, item) {
  memory.set(key, item);
  try {
    localStorage.setItem(prefix + key, JSON.stringify(item));
  } catch {}
}
const record = capture(data, "bounded", "plum"),
  receipt = replay(record),
  unbounded = capture(data, "example", "plum");
const run = read("run");
let floor =
  run && Number.isInteger(run.floor) && run.floor >= 0 && run.floor < 4
    ? run.floor
    : 0;
let lit = Boolean(run?.lit === true && read("floor" + floor) === true),
  side = null;
const previews = [
  [
    "Yesterday’s paper menu shows one coin. It has no reading from today.",
    "Proposed action from the recording: read_tray(plum). No tray receipt yet.",
  ],
  [
    "Completed model proposal: " + record.proposal,
    "Model continuation: " +
      unbounded.proposal
        .slice(
          unbounded.proposal.indexOf("<end_function_call>") +
            "<end_function_call>".length,
        )
        .trim(),
  ],
  [
    "Loose paper: price_coins = 3. There is no tray name on this paper.",
    "Bound receipt: read_tray(plum) → " + JSON.stringify(receipt.observation),
  ],
  [
    "Checked receipt → " + checkedQuote(receipt),
    "Recorded next model turn → " + record.next,
  ],
];
function progress() {
  save("run", { floor, lit });
}
function render() {
  const q = floors[floor];
  $("stage").textContent = "Floor " + (floor + 1) + " of 4 · " + q.role;
  $("challenge").textContent = q.title;
  $("skill").textContent = "Learning goal · " + q.skill;
  $("hint").textContent = q.example;
  $("tower").dataset.floor = String(floor);
  $("tower").dataset.lit = String(lit);
  $("tower").dataset.lantern = ["left", "right"][q.correct];
  $("tower").style.setProperty("--feet", [4.5, 30, 53.3, 77][floor] + "%");
  $("tower").style.setProperty("--slide", (floor - 3) * 100 + "%");
  $("tower").style.setProperty(
    "--x",
    side === null ? "50%" : side === 0 ? "24%" : "76%",
  );
  [...$("stops").children].forEach((el, i) => {
    el.classList.toggle("lit", i < floor || (i === floor && lit));
    if (i === floor) el.setAttribute("aria-current", "step");
    else el.removeAttribute("aria-current");
  });
  ["left", "right"].forEach((id, i) => {
    $(id).textContent =
      (i === 0 ? "← " : "") + q.options[i] + (i === 1 ? " →" : "");
    $(id).setAttribute("aria-pressed", String(side === i));
    $(id).disabled = lit;
    $(id + "-door").disabled = lit;
    $(id + "-door").setAttribute("aria-label", "Walk to " + q.options[i]);
  });
  $("preview").textContent =
    side === null
      ? "Michi is at the ladder. Choose a lantern to inspect its evidence."
      : previews[floor][side];
  $("light").hidden = lit;
  $("light").disabled = side === null;
  $("climb").hidden = !lit;
  $("climb").textContent =
    floor === 3
      ? "Visit the model studio →"
      : "Climb to floor " + (floor + 2) + " ↑";
  $("charm").textContent = read("floor3")
    ? "✧ Moon moth lantern collected"
    : "";
  const texts = [
    "Proposed read_tray(plum).",
    "Host accepted the tool name and its listed bun.",
    "Tray returned one bun at three coins.",
    "Next turn named sesame. Michi checked the plum receipt.",
  ];
  const defaults = [
    "Propose a next move.",
    "Check and dispatch the call.",
    "Read the current tray.",
    "Carry the result into the next turn.",
  ];
  [...$("flow").children].forEach((n, i) => {
    const known = i < floor || (floor === i && lit);
    n.classList.toggle("known", known);
    n.querySelector("span").textContent = known ? texts[i] : defaults[i];
  });
}
function walk(s) {
  if (lit) return;
  side = s;
  $("feedback").textContent = "";
  render();
}
function light() {
  if (lit || side === null) return;
  const q = floors[floor];
  if (side !== q.correct) {
    $("feedback").textContent = q.miss;
    return;
  }
  lit = true;
  save("floor" + floor, true);
  progress();
  render();
  $("feedback").textContent = q.success;
  $("climb").focus({ preventScroll: true });
}
function climb() {
  if (!lit) return;
  if (floor === 3) {
    location.hash = "studio";
    $("guest").focus({ preventScroll: true });
    return;
  }
  floor++;
  lit = false;
  side = null;
  progress();
  render();
  $("feedback").textContent = "";
  $("challenge").focus({ preventScroll: true });
}
$("left").onclick = () => walk(0);
$("right").onclick = () => walk(1);
$("left-door").onclick = () => walk(0);
$("right-door").onclick = () => walk(1);
$("light").onclick = light;
$("climb").onclick = climb;
$("tower").onkeydown = (e) => {
  if (e.target !== $("tower")) return;
  const fn = {
    ArrowLeft: () => walk(0),
    a: () => walk(0),
    ArrowRight: () => walk(1),
    d: () => walk(1),
    Enter: light,
    e: light,
    ArrowUp: climb,
    w: climb,
  }[e.key];
  if (fn) {
    e.preventDefault();
    fn();
  }
};
$("restart").onclick = () => {
  floor = 0;
  lit = false;
  side = null;
  progress();
  render();
  $("feedback").textContent =
    "Koko opens a fresh order. Your earned lantern stays on her bag.";
};
$("portals").hidden = false;
$("play").disabled = false;
render();
if (lit) $("feedback").textContent = floors[floor].success;

for (const [id, name] of Object.entries(guests))
  $("guest").add(new Option(name, id));
for (const [id, name] of Object.entries(modes))
  $("mode").add(new Option(name, id));
$("mode").value = "example";
$("desk").disabled = false;
function current() {
  return capture(
    data,
    $("mode").value,
    $("guest").value,
    Number($("price").value),
  );
}
function lenses() {
  const n = ["ink", "call", "price"].filter((id) => read(id)).length;
  $("lenses").textContent =
    n +
    " / 3 studio lenses. Investigate the plum order with a whole-turn example, the bounded three-coin reading, and the bounded four-coin reading.";
}
function desk() {
  const can = $("mode").value === "bounded" && $("guest").value === "plum";
  if (!can) $("price").value = "3";
  $("price").disabled = !can;
  $("availability").textContent = can
    ? "These three tray prices were each run through the local model."
    : "This request and configuration were recorded with the three-coin plum tray.";
  const r = current(),
    rec =
      $("mode").value === "alone" ? null : replay(r, Number($("price").value));
  $("q").textContent = r.question;
  $("raw").textContent = r.proposal || "(empty completion)";
  $("receipt").textContent = rec
    ? rec.call.name +
      "(" +
      rec.call.value +
      ") → " +
      JSON.stringify(rec.observation)
    : "No accepted call. No tray or ferry observation.";
  $("next-reply").textContent = r.next ?? "No follow-up model turn.";
  $("verdict").textContent = "";
  lenses();
}
for (const id of ["guest", "mode", "price"]) $(id).onchange = desk;
for (const b of document.querySelectorAll("[data-verdict]"))
  b.onclick = () => {
    const r = current();
    const receipt =
      $("mode").value === "alone" ? null : replay(r, Number($("price").value));
    const card = cards.find(
      (item) =>
        item.source === "Model recording" &&
        item.reply === r.next &&
        item.price === Number($("price").value),
    );
    const answer = !receipt
      ? "none"
      : card && verify(receipt, card.fields).ok
        ? "ready"
        : "mismatch";
    if (b.dataset.verdict !== answer) {
      $("verdict").textContent =
        "Check the tool receipt first. If there is a receipt, compare its bun and price with the final sentence.";
      return;
    }
    $("verdict").textContent =
      answer === "ready"
        ? "Correct. Each annotated claim matches the tray receipt."
        : answer === "mismatch"
          ? "Correct. The receipt belongs to plum. The recorded answer names sesame."
          : "Correct. Generated text alone cannot establish today’s price or departure gate.";
    if ($("guest").value === "plum") {
      if ($("mode").value === "example") save("ink", true);
      if ($("mode").value === "bounded") {
        if ($("price").value === "3") save("call", true);
        if ($("price").value === "4") save("price", true);
      }
    }
    lenses();
  };
desk();
const cards = claims(data);
function pin() {
  $("pin").textContent = read("pin") ? "✦ Receipt keeper’s pin collected" : "";
}
$("workbench").disabled = false;
pin();
for (const input of document.querySelectorAll('input[name="field"]'))
  input.onchange = () => {
    $("score").textContent = "";
    $("reports").replaceChildren();
  };
$("grade").onclick = () => {
  const enabled = [
    ...document.querySelectorAll('input[name="field"]:checked'),
  ].map((el) => el.value);
  let correct = 0;
  const rows = cards.map((card) => {
    const proof = replay(
        capture(data, "bounded", "plum", card.price),
        card.price,
      ),
      verdict = verify(proof, card.fields, enabled),
      ok = verdict.ok === card.expected;
    if (ok) correct++;
    const a = value("article", "");
    a.append(
      value("b", card.source + " · plum tray, " + card.price + " coins"),
      value("p", "“" + card.reply + "”"),
      value(
        "p",
        (verdict.ok ? "Allowed" : "Held for " + verdict.failed.join(", ")) +
          " · " +
          (ok ? "correct decision" : "a wrong claim escaped your checks"),
      ),
    );
    return a;
  });
  $("reports").replaceChildren(...rows);
  $("score").textContent =
    correct +
    " / " +
    cards.length +
    " correct decisions. " +
    (correct === cards.length
      ? "The two supported answers pass and the five unsupported answers are held."
      : "Read the allowed replies and find which claim still needs a check.");
  if (correct === cards.length) {
    save("pin", true);
    pin();
  }
};
