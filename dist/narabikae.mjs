import {
  windows,
  boards,
  cards,
  patterns,
  baseRule,
  validRule,
  letter,
  dispatch,
  candidates,
  decision,
  shift,
  verifyDossier,
  earned,
} from "./examples/narabikae.mjs";
const el = (id) => document.getElementById(id),
  all = (s) => [...document.querySelectorAll(s)],
  storeKey = "miko-narabikae-v1",
  passKey = "miko-narabikae-pass-v1";
const titles = ["Badge Moth", "Queue Fox", "Mirror Tanuki"],
  rooms = all("[data-room]");
const node = (tag, text) => {
  const e = document.createElement(tag);
  e.textContent = text;
  return e;
};
function read() {
  try {
    return JSON.parse(localStorage.getItem(storeKey)) || {};
  } catch {
    return {};
  }
}
const old = read();
let data,
  guest,
  card,
  board,
  pick,
  shown,
  stamp,
  log,
  wins,
  permanent,
  level,
  opened,
  rule,
  panel,
  inspect;
function save() {
  try {
    localStorage.setItem(
      storeKey,
      JSON.stringify({
        guest,
        card,
        board,
        pick,
        shown,
        stamp,
        log,
        wins,
        permanent,
        level,
        opened,
        rule,
        panel,
        inspect,
      }),
    );
    localStorage.setItem(
      passKey,
      JSON.stringify(earned(data, permanent) === 3),
    );
  } catch {}
}
const isTool = (t) => t === "gate" || t === "fare";
const percent = (p) => (100 * p).toFixed(1) + "%";
function steps(target, items) {
  target.replaceChildren(
    ...items.map(([k, v]) => {
      const li = node("li", "");
      li.append(node("b", k), node("span", v));
      return li;
    }),
  );
}
function options(select, rows) {
  select.replaceChildren(...rows.map(([v, label]) => new Option(label, v)));
}
function stampPair(records) {
  if (!Array.isArray(records)) return false;
  return records.some(
    (a) =>
      validRun(a) &&
      records.some(
        (b) =>
          validRun(b) &&
          a.key === "platform" &&
          b.key === a.key &&
          a.board === b.board &&
          cards[a.card].first === cards[b.card].first &&
          letter(data, a.key, a.card).tool === "fare" &&
          letter(data, b.key, b.card).tool === "gate",
      ),
  );
}
function validRun(r) {
  return (
    r &&
    ["platform", "coins", "boarding", "price", "red", "pay"].includes(r.key) &&
    Number.isInteger(r.card) &&
    cards[r.card] &&
    Number.isInteger(r.board) &&
    boards[r.board]
  );
}
function counter() {
  const g = data.guests[guest],
    r = letter(data, guest, card),
    reply = dispatch(r.tool, board);
  el("guest").value = guest;
  el("board").selectedIndex = board;
  el("question").textContent = "“" + g.question + "”";
  all("[data-slot]").forEach((b, i) => {
    const s = r.signs[i];
    b.querySelector(".badge").textContent = s.badge;
    b.querySelector("b").textContent = windows[s.tool];
    b.querySelector("small").textContent = data.tools[s.tool];
    b.setAttribute("aria-pressed", String(pick === s.tool));
    b.dataset.clerk = s.tool;
  });
  el("counter-controls").disabled = false;
  el("send").disabled = !isTool(pick);
  el("stamp").hidden = !stampPair(stamp);
  el("counter-status").textContent = shown
    ? "You chose the " +
      windows[pick].toLowerCase() +
      ". The model chose " +
      r.choice +
      " and the harness ran the " +
      windows[r.tool].toLowerCase() +
      ". " +
      reply.answer +
      " " +
      (r.tool === g.expected
        ? "That lookup supplies the requested fact."
        : "This is a valid tool result, but the guest asked for a different fact.")
    : pick
      ? "You would ask the " +
        windows[pick].toLowerCase() +
        ". Now send the model’s choice."
      : "Pick the clerk you would ask. Then let the model choose.";
  steps(el("counter-flow"), [
    ["Model", shown ? "Selected letter " + r.choice + "." : "Scores A and B."],
    [
      "Harness",
      shown
        ? "Mapped " + r.choice + " to " + r.tool + "."
        : "Maps a badge to its clerk.",
    ],
    [
      "Tool",
      shown
        ? boards[board].name + " · " + reply.value
        : "Reads the selected register.",
    ],
    [
      "Runtime",
      shown
        ? "Kept the question, menu, selected tool and returned value."
        : "Keeps the receipt.",
    ],
  ]);
  el("prompt").textContent =
    "Choose one tool to answer the guest's question. Reply with the option letter.\n" +
    r.signs.map((s) => s.badge + ": " + data.tools[s.tool]).join("\n") +
    "\nGuest: " +
    g.question +
    "\nAssistant prefix: Choice:";
  el("masses").textContent = shown
    ? "Across the whole vocabulary, A received " +
      percent(r.row.mass[0]) +
      " and B received " +
      percent(r.row.mass[1]) +
      ". The highest-scoring unrestricted token was " +
      JSON.stringify(r.row.freeToken) +
      "."
    : "Send a choice to inspect the recorded token probabilities.";
}
function editCounter() {
  shown = false;
  save();
  counter();
}
el("guest").onchange = (e) => {
  guest = e.target.value;
  pick = null;
  editCounter();
};
el("board").onchange = (e) => {
  board = e.target.selectedIndex;
  editCounter();
  workshop();
};
all("[data-slot]").forEach(
  (b, i) =>
    (b.onclick = () => {
      pick = letter(data, guest, card).signs[i].tool;
      editCounter();
    }),
);
el("badges").onclick = () => {
  card ^= 2;
  editCounter();
};
el("positions").onclick = () => {
  card ^= 1;
  editCounter();
};
el("send").onclick = () => {
  shown = true;
  const row = { key: guest, card, board };
  log = [...log, row].slice(-24);
  if (!stampPair(stamp) && stampPair(log))
    stamp = log.filter((r) => r.key === "platform");
  save();
  counter();
};
function describeObservation(key, id) {
  const r = letter(data, key, id);
  return (
    r.signs.map((s) => s.badge + " · " + windows[s.tool]).join(" / ") +
    " → model " +
    r.choice +
    " → " +
    windows[r.tool] +
    ". "
  );
}
function enter(i) {
  level = i;
  opened = [0];
  el("judgment").textContent = "";
  el("mirror-result").textContent = "";
  save();
  dungeon();
  el("spirit").focus();
}
rooms.forEach((b, i) => (b.onclick = () => enter(i)));
function dungeon() {
  rooms.forEach((b, i) => {
    b.disabled = i > wins.length;
    b.setAttribute("aria-current", i === level ? "step" : "false");
    b.querySelector("small").textContent =
      i < wins.length
        ? "✿ Stamped"
        : i > wins.length
          ? "Gate closed"
          : "Floor " + (i + 1);
  });
  el("spirit").textContent = titles[level] + "’s shift";
  el("deduction").hidden = level === 2;
  el("mirror").hidden = level !== 2;
  el("next-room").hidden = level === 2 || level >= wins.length;
  el("trophy").hidden = permanent.length !== 3;
  el("replay").hidden = wins.length !== 3;
  if (level === 2) {
    mirrorOptions();
    return;
  }
  const key = ["platform", "coins"][level],
    remaining = candidates(data, key, opened);
  el("problem").textContent =
    "The guest asks “" +
    data.guests[key].question +
    "” The moth, fox and clerks suggest six explanations. Find one experiment that distinguishes the rule for these menus.";
  el("opening").textContent = "Opening ticket · " + describeObservation(key, 0);
  el("interventions").disabled = opened.length === 2;
  el("prove").disabled = false;
  el("rewind").disabled = opened.length < 2;
  el("observation").textContent =
    opened.length === 1
      ? "One extra observation available."
      : "Second ticket · " +
        describeObservation(key, opened[1]) +
        " Explanations still compatible: " +
        remaining.length +
        ".";
}
all("[data-card]").forEach(
  (b) =>
    (b.onclick = () => {
      opened = [0, Number(b.dataset.card)];
      el("judgment").textContent = "";
      save();
      dungeon();
    }),
);
function award(receipt) {
  if (level === wins.length) {
    wins.push(receipt);
    if (wins.length === 3) permanent = JSON.parse(JSON.stringify(wins));
  }
  save();
  dungeon();
}
el("prove").onclick = () => {
  const claim = el("claim").value,
    key = ["platform", "coins"][level],
    compatible = candidates(data, key, opened),
    receipt = { claim, cards: [...opened] };
  if (verifyDossier(data, level, receipt)) {
    award(receipt);
    el("judgment").textContent =
      "Seal earned. Of the six rules, only “" +
      patterns[claim] +
      "” fits your observations for this question.";
  } else
    el("judgment").textContent = compatible.includes(claim)
      ? "Too little evidence. " +
        compatible.map((k) => patterns[k]).join(" / ") +
        " still fit. Try changing one thing."
      : "That explanation disagrees with an observed call. Check the letter, clerk and menu position separately.";
};
el("rewind").onclick = () => {
  opened = [0];
  el("judgment").textContent = "";
  save();
  dungeon();
};
el("next-room").onclick = () => enter(Math.min(2, level + 1));
el("replay").onclick = () => {
  wins = [];
  enter(0);
};
function mirrorOptions() {
  const opts =
    panel === "transfer"
      ? Object.entries(data.guests)
          .filter(([, g]) => g.panel === "transfer")
          .map(([k, g]) => [k, g.question])
      : [];
  for (const id of ["helped", "missed"]) {
    const previous = el(id).value;
    options(el(id), [["", "Choose a ticket"], ...opts]);
    if (opts.some(([k]) => k === previous)) el(id).value = previous;
  }
  const active = panel === "transfer";
  el("present").disabled = !active;
  if (!active)
    el("mirror-result").textContent =
      "Run a transfer shift in the workshop to collect evidence.";
}
el("present").onclick = () => {
  const receipt = {
    rule: { ...rule },
    helped: el("helped").value,
    missed: el("missed").value,
  };
  if (verifyDossier(data, 2, receipt)) {
    award(receipt);
    el("mirror-result").textContent =
      "Mirror seal earned. One repair and one remaining failure are documented under the same rule.";
  } else
    el("mirror-result").textContent =
      "Check both receipts. The first must change a wrong raw dispatch into a matching lookup. The second must still send a guest to a wrong or incomplete automatic lookup under that corrected rule.";
};
const outcomeNames = {
  correct: "Matching lookup",
  wrong: "Wrong clerk",
  incomplete: "Incomplete request",
  refer: "Referred",
};
function readTicket() {
  if (!panel) return;
  const g = data.guests[inspect],
    d = decision(data, inspect, rule),
    reply = dispatch(d.tool, board),
    raw = decision(data, inspect, { ...rule, blank: "none", threshold: 0 });
  el("inspect").value = inspect;
  el("inspect-question").textContent = "“" + g.question + "”";
  steps(el("shift-flow"), [
    [
      "Word scores",
      "location " +
        percent(d.row.mass[0]) +
        " · price " +
        percent(d.row.mass[1]) +
        " · log ratio " +
        d.raw.toFixed(2),
    ],
    [
      "Reference",
      rule.blank === "none"
        ? "No adjustment."
        : "Reference log ratio " +
          d.baseline.toFixed(2) +
          " on “" +
          data.guests[rule.blank].question +
          "”.",
    ],
    [
      "Decision",
      "Score " +
        d.score.toFixed(2) +
        " · referral band ±" +
        rule.threshold +
        ".",
    ],
    ["Tool receipt", reply.answer],
  ]);
  el("comparison").textContent =
    "Unadjusted dispatch · " +
    (raw.tool ? windows[raw.tool] : "stationmaster") +
    ". Your rule · " +
    (d.tool ? windows[d.tool] : "stationmaster") +
    ". Scorekeeper · " +
    (g.expected
      ? "the guest needs the " + windows[g.expected].toLowerCase() + "."
      : "one of these two lookups cannot finish the request.");
}
function workshop() {
  el("rulebook").disabled = false;
  el("few").value = rule.few ? "1" : "0";
  el("blank").value = rule.blank;
  el("threshold").value = String(rule.threshold);
  el("ledger").hidden = panel === null;
  if (!panel) {
    el("shift-status").textContent = "Run a panel to score this dispatch rule.";
    if (level === 2) mirrorOptions();
    return;
  }
  const run = shift(data, panel, rule, board),
    tickets = run.tickets;
  if (!tickets.some((r) => r.key === inspect)) inspect = tickets[0].key;
  el("shift-status").textContent =
    (panel === "practice" ? "Practice" : "Transfer") +
    " · " +
    run.correct +
    " matching lookups · " +
    run.wrong +
    " wrong clerk · " +
    run.incomplete +
    " incomplete automatic dispatches · " +
    run.referred +
    " referrals. " +
    run.automatic +
    " of " +
    tickets.length +
    " guests dispatched automatically.";
  options(
    el("inspect"),
    tickets.map((r) => [
      r.key,
      data.guests[r.key].question + " · " + outcomeNames[r.outcome],
    ]),
  );
  readTicket();
  el("tickets").replaceChildren(
    ...tickets.map((r) =>
      node(
        "p",
        data.guests[r.key].question +
          " → " +
          (r.tool ? windows[r.tool] : "Stationmaster") +
          " · " +
          outcomeNames[r.outcome],
      ),
    ),
  );
  if (level === 2) mirrorOptions();
}
function ruleChanged() {
  rule = {
    few: el("few").value === "1",
    blank: el("blank").value,
    threshold: Number(el("threshold").value),
  };
  panel = null;
  inspect = "";
  el("mirror-result").textContent = "";
  save();
  workshop();
}
el("rulebook").onchange = ruleChanged;
for (const name of ["practice", "transfer"])
  el(name).onclick = () => {
    panel = name;
    inspect = "";
    workshop();
    save();
  };
el("inspect").onchange = (e) => {
  inspect = e.target.value;
  save();
  readTicket();
};
el("download").onclick = () => {
  const report = {
      version: 1,
      revision: data.revision,
      panel,
      rule,
      board,
      result: shift(data, panel, rule, board),
    },
    url = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "narabikae-shift.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
async function open() {
  const response = await fetch("examples/narabikae-records.json");
  if (!response.ok) throw Error("Unavailable capture");
  data = await response.json();
  const guests = Object.keys(data.guests).filter(
    (k) => data.guests[k].panel === "practice" && data.guests[k].expected,
  );
  guest = guests.includes(old.guest) ? old.guest : "platform";
  card = Number.isInteger(old.card) && cards[old.card] ? old.card : 0;
  board = Number.isInteger(old.board) && boards[old.board] ? old.board : 0;
  pick = isTool(old.pick) ? old.pick : null;
  shown = Boolean(pick && old.shown === true);
  log = Array.isArray(old.log) ? old.log.filter(validRun).slice(-24) : [];
  stamp = stampPair(old.stamp) ? old.stamp.filter(validRun).slice(-24) : [];
  wins = Array.isArray(old.wins)
    ? old.wins.slice(0, earned(data, old.wins))
    : [];
  permanent =
    earned(data, old.permanent) === 3 ? old.permanent.slice(0, 3) : [];
  level = Number.isInteger(old.level)
    ? Math.max(0, Math.min(old.level, wins.length, 2))
    : 0;
  opened =
    Array.isArray(old.opened) &&
    old.opened.length === 2 &&
    old.opened[0] === 0 &&
    [1, 2, 3].includes(old.opened[1])
      ? old.opened
      : [0];
  rule = validRule(old.rule) ? old.rule : { ...baseRule };
  panel = ["practice", "transfer"].includes(old.panel) ? old.panel : null;
  inspect = typeof old.inspect === "string" ? old.inspect : "";
  options(
    el("guest"),
    guests.map((k) => [k, data.guests[k].question]),
  );
  options(el("claim"), Object.entries(patterns));
  counter();
  dungeon();
  workshop();
}
open().catch(() => {
  el("counter-status").textContent =
    "The recorded model choices could not be opened. Reload to retry. The worked flow and field letter are available below.";
});
