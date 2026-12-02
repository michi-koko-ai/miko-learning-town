import {
  guests,
  floors,
  fields,
  routes,
  stops,
  initial,
  valid,
  serve,
  fight,
  cleared,
} from "./examples/sensu-workshop.mjs";
const el = (id) => document.getElementById(id);
const words = {
  gate: "Confirmed gate",
  bell: "Bell time",
  pattern: "Painted pattern",
  lookup: "Gate lookup",
  paint: "Fan painter",
  seal: "Gate to copy",
};
const key = "miko-sensu-shift-v1",
  trophy = "miko-sensu-fan-v1";
function read() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        guestIndex,
        fold,
        stage,
        sealGuest,
        wins,
        earned,
        level,
        rule,
      }),
    );
    localStorage.setItem(trophy, JSON.stringify(cleared(earned) === 3));
  } catch {
    /* Current shift still plays without storage. */
  }
}
const saved = read(),
  visitors = [0, 4],
  shapes = ["🐭", "🦇", "🪭"];
let guestIndex = visitors.includes(saved.guestIndex) ? saved.guestIndex : 0;
let fold = ["fan", "slip", "both"].includes(saved.fold) ? saved.fold : "fan",
  stage = [0, 1, 2, 3].includes(saved.stage) ? saved.stage : 0;
let sealGuest = visitors.includes(saved.sealGuest) ? saved.sealGuest : null;
let wins = Array.isArray(saved.wins)
  ? saved.wins.slice(0, cleared(saved.wins))
  : [];
let earned = cleared(saved.earned) === 3 ? saved.earned.slice(0, 3) : [];
let level = Number.isInteger(saved.level)
  ? Math.max(0, Math.min(wins.length, 2, saved.level))
  : 0;
let rule = valid(saved.rule) ? { ...saved.rule } : { ...initial },
  attempt = null;
function bench() {
  el("counter").dataset.stage = stage;
  const g = guests[guestIndex],
    r = serve(g, { ...initial, gate: fold });
  el("begin-fold").value = fold;
  el("guest-label").textContent = g.name + "’s ticket";
  el("bench-goal").textContent = "“Please tell me my gate.”";
  el("bench-story").textContent =
    stage === 0
      ? "First, watch the unsealed sketch. Then open the register and send the result through the harness."
      : stage === 1
        ? "The clerk sketches " +
          g.sketch +
          " Gate while the register opens. Wait for its seal before giving directions."
        : "Today’s register confirms " +
          g.gate +
          " Gate. The harness copies that fact to the pieces of paper you selected.";
  el("fan").textContent =
    stage === 0
      ? "Folded"
      : stage === 1
        ? "Sketch · " + g.sketch + "?"
        : (r.fan.gate ? r.fan.gate + " Gate" : "No gate printed") +
          " · " +
          g.pattern +
          " stamp";
  el("wire").textContent =
    stage < 3
      ? "Waiting for a turn"
      : r.wire.gate
        ? "Confirmed gate · " + r.wire.gate
        : "Ticket checked.";
  el("step").textContent = [
    "Look up the ticket",
    "Open the clerk’s seal",
    "Send the next model slip",
    "Run this fold again",
  ][stage];
  el("step").disabled = false;
  el("new-guest").hidden = stage !== 3;
  el("bench-result").textContent =
    stage === 0
      ? "Predict what Michi will know if only the painted fan has a gate."
      : stage === 1
        ? "The panel can show progress before the tool has a confirmed result."
        : stage === 2
          ? "Koko can inspect the finished fan now. Send the model slip to see what reaches the next turn."
          : r.answer +
            " " +
            (!r.replyOK
              ? "The model has no gate on its slip. Change the fold and try the same ticket."
              : !r.printOK
                ? "Michi can speak, but Koko’s printed fan lost its gate. Try a fold that serves both readers."
                : "Both readers can find " +
                  g.gate +
                  " Gate. Try a different guest to see if the rule transfers.");
  el("begin-prize").hidden = sealGuest === null;
}
el("step").onclick = () => {
  stage = stage === 3 ? 1 : stage + 1;
  if (stage === 3 && fold === "both") sealGuest = guestIndex;
  save();
  bench();
};
el("begin-fold").onchange = (e) => {
  fold = e.target.value;
  if (stage === 3) stage = 2;
  save();
  bench();
};
el("new-guest").onclick = () => {
  guestIndex = guestIndex === 0 ? 4 : 0;
  stage = 0;
  save();
  bench();
  el("step").focus();
};
function selectRule(id, choices, group) {
  const label = document.createElement("label"),
    select = document.createElement("select");
  select.id = "rule-" + id;
  label.append(words[id], select);
  for (const [value, title] of Object.entries(choices))
    select.add(new Option(title, value));
  select.onchange = () => {
    rule[id] = select.value;
    attempt = null;
    save();
    dungeon();
  };
  el(group).append(label);
}
for (const f of fields) selectRule(f, routes, "folds");
selectRule(
  "seal",
  { final: "Confirmed register", preview: "First sketch" },
  "switches",
);
for (const f of ["lookup", "paint"]) selectRule(f, stops, "switches");
function line(tag, value) {
  const n = document.createElement(tag);
  n.textContent = value;
  return n;
}
const stairs = [...document.querySelectorAll(".stairs button")];
function visitFloor(i) {
  level = i;
  attempt = null;
  save();
  dungeon();
  el("opponent").focus();
}
stairs.forEach((button, i) => (button.onclick = () => visitFloor(i)));
function dungeon() {
  for (const [i, button] of stairs.entries()) {
    button.disabled = i > wins.length;
    if (i === level) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
    button.querySelector("small").textContent =
      i < wins.length
        ? "✿ Befriended"
        : i > wins.length
          ? "Locked"
          : "Floor " + (i + 1);
  }
  const floor = floors[level];
  el("floor-count").textContent = "Floor " + (level + 1) + " of 3";
  el("opponent").textContent = floor.title;
  el("spirit").textContent = shapes[level];
  el("contract").textContent = floor.tale;
  el("orders").replaceChildren(
    ...floor.guestIds.map((id) => {
      const g = guests[id];
      return line(
        "li",
        g.name +
          " · " +
          (g.voice ? "spoken directions and fan" : "paper fan only") +
          " · " +
          (g.time ? "gate and bell" : "gate") +
          " · " +
          g.pattern +
          " pattern",
      );
    }),
  );
  for (const k of Object.keys(initial)) el("rule-" + k).value = rule[k];
  el("bindings").disabled = false;
  el("descend").hidden = level >= 2 || level >= wins.length;
  el("replay").hidden = wins.length < 3;
  el("spirit-prize").hidden = earned.length < 3;
  el("pack-shift").hidden = !attempt;
  const box = el("receipts");
  box.replaceChildren();
  if (!attempt) {
    el("verdict").textContent =
      level < wins.length
        ? "You cleared this floor. You can replay it with a different fold."
        : "Ring the bell to print every guest’s fan and inspect their agent replies.";
    return;
  }
  const ink = attempt.ink + " / " + floor.budget + " lines of ink.";
  el("verdict").textContent =
    (attempt.won
      ? "Spirit befriended! "
      : attempt.ink > floor.budget
        ? "The ink ran dry. Send only the fields a guest asks the agent to say. "
        : "The spirit found a missed order. Check the receipts and refold. ") +
    ink;
  for (const [i, r] of attempt.runs.entries()) {
    const g = guests[floor.guestIds[i]],
      card = document.createElement("article");
    const ticket = line(
      "div",
      (r.fan.gate || "Blank") + (r.fan.bell ? " · ♫ " + r.fan.bell : ""),
    );
    ticket.className = "mini-ticket";
    ticket.setAttribute("aria-hidden", "true");
    card.dataset.delivered = String(r.printOK && r.replyOK);
    card.append(
      ticket,
      line(
        "h4",
        r.name +
          " · " +
          (r.printOK && r.replyOK ? "delivered" : "repair needed"),
      ),
      line(
        "p",
        "Painted fan · " +
          Object.entries(r.fan)
            .map(([k, v]) => k + " " + v)
            .join(" · "),
      ),
      line(
        "p",
        "Prepared model slip · " +
          (Object.entries(r.slip)
            .map(([k, v]) => k + " " + v)
            .join(" · ") || "empty"),
      ),
      line(
        "p",
        r.anotherTurn
          ? "Michi says · " + r.answer
          : "Runtime ended at the counter. No next model call.",
      ),
      line(
        "small",
        "Register · " +
          g.gate +
          " Gate, bell " +
          g.bell +
          ", " +
          g.pattern +
          " pattern. " +
          (!r.printOK
            ? "The printed fan is missing a requested fact or has the wrong seal. "
            : "") +
          (!r.replyOK
            ? g.voice
              ? "The spoken directions need the confirmed facts on a new turn."
              : "This guest requested a direct handoff. Both tools must finish the batch."
            : ""),
      ),
    );
    box.append(card);
  }
}
el("run").onclick = () => {
  attempt = fight(level, rule);
  if (attempt.won && level === wins.length) {
    wins.push({ ...rule });
    if (wins.length === 3) earned = wins.slice();
  }
  save();
  dungeon();
};
el("descend").onclick = () => visitFloor(Math.min(level + 1, 2));
el("replay").onclick = () => {
  level = 0;
  rule = { ...initial };
  attempt = null;
  wins = [];
  save();
  dungeon();
  el("opponent").focus();
};
el("download-run").onclick = () => {
  if (!attempt) return;
  const report = { version: 1, level, rule, attempt };
  const link = document.createElement("a");
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
  );
  link.href = url;
  link.download = "sensu-shift.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
el("opponent").tabIndex = -1;
bench();
dungeon();
async function cabinet() {
  const names = ["captures", "renders", "fan-mcp", "codex-contract"];
  const [runs, renders, mcp, codex] = await Promise.all(
    names.map(async (n) => {
      const res = await fetch(
        new URL("./examples/sensu/" + n + ".json", import.meta.url),
      );
      if (!res.ok) throw Error("Capture unavailable");
      return res.json();
    }),
  );
  function show() {
    const wiring = el("wiring").value,
      flags = el("flags").value,
      r = runs.find(
        (x) =>
          x.provider === el("provider").value &&
          x.wiring === wiring &&
          x.flags.map(Number).join("") === flags,
      ),
      v = renders.find(
        (x) => x.wiring === wiring && x.view === el("renderer").value,
      );
    el("partial").textContent = v.partial.join("\n");
    el("final").textContent = v.complete.join("\n");
    el("rich").textContent = JSON.stringify(r.rich, null, 2);
    el("packet").textContent =
      r.asked === 2
        ? JSON.stringify(r.packets[1], null, 2)
        : "No next provider request.";
    el("lab-status").textContent =
      r.asked === 1
        ? "Both tools finished. Pi retained the tool messages and ended the run after one model call."
        : wiring === "content"
          ? "Two model calls. The second input contains GATE_PEAR in the final tool content."
          : "Two model calls. The terminal can draw the gate from details, but the second model input only says “Ticket checked.” and “Fan painted.”";
  }
  function drawer() {
    const choice = el("drawer").value;
    const run = runs.find(
      (r) =>
        r.provider === "openai" &&
        r.wiring === el("wiring").value &&
        r.flags.map(Number).join("") === el("flags").value,
    );
    const shown =
      choice === "schema"
        ? codex
        : choice === "stored"
          ? run.rich
          : (run.packets[1] ?? null);
    el("drawer-record").textContent = JSON.stringify(shown, null, 2);
    el("drawer-note").textContent =
      choice === "schema"
        ? codex.cli +
          " permits content, structuredContent and _meta on its client-facing result. A schema describes possible fields. To answer the question about this Codex run, capture its outbound model request."
        : choice === "stored"
          ? "Pi retained the gate in its own stored result. Look at the outgoing request to find which fields a provider gets."
          : "This is Pi’s OpenAI adapter. " +
            (shown
              ? "GATE_PEAR is " +
                (JSON.stringify(shown).includes("GATE_PEAR")
                  ? "present"
                  : "absent") +
                " in the next model input."
              : "Both tools ended the run. There is no next input.") +
            " For a claim about Codex you would need the corresponding capture from Codex.";
  }
  function host() {
    const x = mcp.records.find((r) => r.placement === el("mcp-field").value);
    el("client").textContent = JSON.stringify(x.received, null, 2);
    el("host").textContent = JSON.stringify(x.documentedModelSurface, null, 2);
    el("mcp-result").textContent =
      "The local MCP client received the gate. " +
      (x.placement === "meta"
        ? "Under the documented ChatGPT contract only the widget gets the metadata gate."
        : "Under the documented ChatGPT contract this field also reaches the model.") +
      " This projection models that host contract.";
  }
  el("codex-drawer").hidden = false;
  el("lab").disabled = false;
  el("lab-trace").hidden = false;
  el("lab").onchange = () => {
    show();
    drawer();
  };
  el("drawer").onchange = drawer;
  drawer();
  el("mcp-field").onchange = host;
  show();
  host();
}
cabinet().catch(() => {
  el("lab-status").textContent =
    "The native capture files could not be opened. Reload to retry, or use the downloadable experiments below.";
});
