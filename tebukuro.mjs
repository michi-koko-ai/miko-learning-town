import { openPlatformClock } from "./tebukuro-clock.mjs";
const id = (name) => document.getElementById(name);
const recordings = JSON.parse(id("exhibits").textContent);
const rewards = [
  ["mittens", "Plum mittens"],
  ["seal", "Window seal"],
  ["maple", "Maple thimble"],
  ["clock", "Station clock"],
  ["snow", "Snow sprite pin"],
];
const seen = new Set();
const prefix = "miko.tebukuro.";
function has(k) {
  try {
    return seen.has(k) || localStorage.getItem(prefix + k) === "true";
  } catch {
    return seen.has(k);
  }
}
function remember(k) {
  seen.add(k);
  try {
    localStorage.setItem(prefix + k, "true");
  } catch {
    /* Keep playing during this visit. */
  }
}
function renderRewards() {
  const items = rewards.filter(([k]) => has(k)).map(([, name]) => name);
  id("prizes").textContent = items.length
    ? items.length + " of 5 collected · " + items.join(" · ")
    : "Five empty spaces. Return one pair to each guest to earn the plum mittens.";
}
function award(k) {
  remember(k);
  renderRewards();
}
renderRewards();

const stops = [
  { name: "Tag press", target: "desk-title", position: 19 },
  { name: "Stamp desk", target: "stamp-title", position: 43 },
  { name: "Platform clock", target: "clock-title", position: 76 },
];
let at = 0;
function walk(index) {
  at = index;
  const s = stops[at];
  document.querySelector(".michi").style.left = s.position + "%";
  document.querySelector(".koko").style.left = s.position + 14 + "%";
  id("mitten-token").hidden = true;
  id("where").textContent = s.name;
  for (const b of document.querySelectorAll("[data-stop]"))
    b.setAttribute("aria-pressed", String(Number(b.dataset.stop) === at));
  id("walking").textContent =
    s.name +
    " · Use ← or → on the platform and Enter at a station, or tap a station below the picture.";
}
function enter(index) {
  walk(index);
  id(stops[at].target).focus();
}
for (const b of document.querySelectorAll("[data-stop]"))
  b.onclick = () => enter(Number(b.dataset.stop));
id("platform").onkeydown = (e) => {
  if (!["ArrowLeft", "ArrowRight", " ", "Enter"].includes(e.key)) return;
  e.preventDefault();
  if (e.key === "ArrowLeft") walk(Math.max(at - 1, 0));
  else if (e.key === "ArrowRight") walk(Math.min(stops.length - 1, at + 1));
  else enter(at);
};

let guest = 0,
  looked = false;
const record = () =>
  recordings.openai.cases[Number(id("mode").value) * 2 + guest];
function paintCase() {
  const rec = record();
  const [before, after] = rec.requests;
  const call = after.input.find((item) => item.type === "function_call");
  const result = after.input.find(
    (item) => item.type === "function_call_output",
  );
  id("instruction").textContent = before.instructions;
  id("speech").textContent = "Guest → " + before.input[0].content;
  id("badge").textContent =
    "Clerk’s name tag · " + rec.badge.guest + " · shelf " + rec.badge.shelf;
  id("wire-before").textContent =
    before.instructions + "\nGuest → " + before.input[0].content;
  id("wire-call").textContent = call.name + "(" + call.arguments + ")";
  id("wire-tool").textContent =
    rec.tool.guest + " · " + rec.tool.shelf + " · " + rec.tool.compartment;
  id("wire-after").textContent = result.call_id + " → " + result.output;
  for (const b of document.querySelectorAll("[data-guest]"))
    b.setAttribute("aria-pressed", String(Number(b.dataset.guest) === guest));
  looked = false;
  id("order-result").textContent = "";
  id("mitten-token").hidden = true;
}
for (const b of document.querySelectorAll("[data-guest]"))
  b.onclick = () => {
    guest = Number(b.dataset.guest);
    paintCase();
  };
id("mode").onchange = paintCase;
id("look").onclick = () => {
  const rec = record();
  looked = true;
  id("order-result").textContent =
    "Tool receipt · read_drawer(mittens) opened " +
    rec.tool.shelf +
    " and returned " +
    rec.answer +
    ". Which pair goes to " +
    rec.badge.guest +
    "?";
};
for (const b of document.querySelectorAll("[data-mittens]"))
  b.onclick = () => {
    const rec = record();
    if (!looked) {
      id("order-result").textContent =
        "The request tells the model which compartment to ask for. Ring the tool to learn what is inside.";
      return;
    }
    if (b.dataset.mittens !== rec.answer) {
      id("order-result").textContent =
        "Read the receipt again. " +
        rec.tool.shelf +
        " held " +
        rec.answer +
        " for " +
        rec.badge.guest +
        ".";
      return;
    }
    const token = id("mitten-token");
    token.dataset.yarn = rec.answer === "plum wool" ? "plum" : "sesame";
    token.style.left = stops[at].position + (guest === 0 ? 15 : 1) + "%";
    token.hidden = false;
    remember("delivered-" + guest);
    const complete = has("delivered-0") && has("delivered-1");
    if (complete) award("mittens");
    id("order-result").textContent =
      rec.badge.guest +
      " received " +
      rec.answer +
      ". " +
      (complete
        ? "Both cats are ready. Plum mittens earned!"
        : "Switch guests and try the same question.");
  };
paintCase();

const windows = [
  "First model input",
  "Model’s call arguments",
  "Tool’s local context",
  "Next model input",
];
const slips = [
  {
    text: "Before the tool runs, which window contains the guest’s question “Which mittens are mine?”",
    answer: 0,
    why: "The question appears as the user message in the first request.",
  },
  {
    text: "Stamp the proposed JSON object containing the compartment “mittens.”",
    answer: 1,
    why: "The model’s call named the compartment. Its arguments contained no shelf number.",
  },
  {
    text: "File the assigned shelf, ribbon-17 or ribbon-42. It comes from the app’s name tag.",
    answer: 2,
    why: "The tool reads the assigned shelf from local run context. The recorded HTTP bodies contain neither shelf number.",
  },
  {
    text: "The clerk finished the lookup. Where does the next model turn first receive the actual mitten description?",
    answer: 3,
    why: "The next request includes the tool output under its call ID. It supplies the observation the model needs.",
  },
];
let slip = 0;
function revealSlip() {
  const s = slips[slip];
  id("loose").textContent = s.text;
  id("slip-count").textContent = "Slip " + (slip + 1) + " of 4";
  id("advance").hidden = true;
  id("stamp-result").textContent = "";
  id("windows").replaceChildren();
  windows.forEach((name, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.onclick = () => {
      if (i !== s.answer) {
        id("stamp-result").textContent =
          [
            "The first request contains the guest question, instruction and tool schema.",
            "The call arguments give the compartment to the tool.",
            "The local view carries the guest’s assigned shelf.",
            "The next input includes a tool output.",
          ][i] + " Check which slip you are holding.";
        return;
      }
      id("stamp-result").textContent = s.why;
      for (const choice of id("windows").children) choice.disabled = true;
      id("advance").hidden = false;
      id("advance").textContent =
        slip === 3 ? "Restamp the post" : "Pick up the next slip →";
      if (slip === 3) award("seal");
    };
    id("windows").append(b);
  });
}
id("advance").onclick = () => {
  slip = (slip + 1) % slips.length;
  revealSlip();
  id("windows").firstElementChild.focus();
};
revealSlip();
for (const b of document.querySelectorAll(
  "[data-stop],[data-guest],[data-mittens],#mode,#look",
))
  b.disabled = false;
const shelfBind = id("shelf-bind"),
  partBind = id("part-bind");
function wiring() {
  return recordings.bench.designs[shelfBind.value + "-" + partBind.value];
}
function threadNeedles() {
  const local = shelfBind.value === "tag",
    variable = partBind.value === "order";
  const parameters = [local ? "ctx: RunContextWrapper[Claim]" : "shelf: str"];
  if (variable) parameters.push("compartment: Compartment");
  id("signature").textContent =
    "@function_tool\ndef open_claim(" +
    parameters.join(", ") +
    "):\n    return lookup(" +
    (local ? "ctx.context.shelf" : "shelf") +
    ", " +
    (variable ? "compartment" : '"mittens"') +
    ")";
  const fields = Object.keys(wiring().schema.properties);
  id("visible-fields").textContent =
    "Arguments visible to the caller · " + (fields.join(", ") || "none");
  id("bench-rows").replaceChildren();
  id("bench-result").textContent = "";
}
for (const select of [shelfBind, partBind]) {
  select.disabled = false;
  select.onchange = threadNeedles;
}
threadNeedles();
id("bench-run").disabled = false;
id("bench-run").onclick = () => {
  const design = wiring();
  id("bench-rows").replaceChildren();
  for (const trial of design.trials) {
    const li = document.createElement("li");
    li.textContent =
      trial.wanted +
      " requested → " +
      JSON.stringify(trial.args) +
      " → " +
      trial.result +
      (trial.correct ? " · delivered" : " · check this order");
    id("bench-rows").append(li);
  }
  const right = design.trials.filter((row) => row.correct).length;
  const clue =
    right === 2
      ? "Yuki gets cloud wool and maple silk. Your tool serves both orders. Maple thimble earned!"
      : shelfBind.value === "call"
        ? "The caller sent “main platform.” The app holds the assigned shelf on Yuki’s tag."
        : "A fixed mittens compartment worked once. What should change when Yuki asks for a scarf?";
  id("bench-result").textContent = right + " of 2 delivered. " + clue;
  if (right === 2) award("maple");
};
openPlatformClock(recordings.pi, award);
walk(location.hash === "#rush" ? 2 : 0);
id("platform").tabIndex = 0;
id("platform").setAttribute("aria-busy", "false");
