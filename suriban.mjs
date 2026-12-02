import {
  rehearsal,
  tickets,
  classify,
  shifts,
  desks,
  intentText,
  bundles,
  demonstrate,
  race,
  audit,
  crossValidate,
  environment,
  completed,
} from "./examples/suriban.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-suriban-v1";
const queue = [
  tickets.copy[1],
  tickets.away[0],
  tickets.familiar[3],
  tickets.copy[2],
];
const allShifts = Object.keys(shifts),
  ledger = rehearsal.map(demonstrate);
const btn = (id, label, active) =>
  '<button type="button" data-cmd="' +
  id +
  '"' +
  (typeof active === "boolean" ? ' aria-pressed="' + active + '"' : "") +
  ">" +
  label +
  "</button>";
const message = {
  copy: "That order number is already in the rehearsal book. A fresh print can still be the same task.",
  familiar:
    "A fresh order number from a shop Michi practiced at belongs in the familiar-shop tray.",
  away: "This shop has no demonstrations in the rehearsal book. Keep it for a new-shop exam.",
};
function book() {
  return (
    '<div class="ledger"><small>Michi’s rehearsal book</small><ul>' +
    ledger
      .map(
        (t) =>
          "<li><b>" +
          t.order +
          "</b> · " +
          t.shop +
          " · " +
          intentText[t.intent] +
          " → " +
          t.symbol +
          "</li>",
      )
      .join("") +
    "</ul></div>"
  );
}
const clerkRule = {
  order: "Match the booking number in rehearsal.",
  shop: "Match the shop and request in rehearsal.",
  labels: "Read the requested action on the current controls.",
};
const goalText = {
  sort: "Lift a print to reveal its order number. Then drag it to a tray or tap the tray. Compare the order and shop with Michi’s rehearsal book.",
  race: "Run all three clerks on the same four tickets. Change the test tray and inspect what each clerk actually did to the counter.",
  contract:
    "The paper tanuki mixed rehearsal slips into the exam. Pack exactly two bundles for Koko’s contract. Each bundle holds one lookup and one reservation.",
  free: "Try covering the live action labels at the two new shops. Check what the sign reader can do with the remaining evidence.",
};
const headings = {
  sort: "Catch the carbon copies",
  race: "Ring the three counter bells",
  contract: "Outsort the paper tanuki",
  free: "Printer’s plum seal earned",
};
const levels = {
  sort: "First shift · Read a ticket",
  race: "Second shift · Evaluate the agent",
  contract: "Final shift · Design a holdout",
  free: "After hours · Transfer test",
};
function fresh() {
  return {
    phase: "sort",
    cursor: 0,
    lifted: false,
    shift: "copy",
    tested: [],
    ran: false,
    guess: null,
    inspect: 0,
    manual: null,
    contract: "familiar",
    picked: [],
    audited: false,
    blank: false,
    fold: null,
    earned: false,
  };
}
let s = fresh(),
  events = [],
  rawLast;
function reduce(cmd) {
  if (s.phase === "sort") {
    const t = queue[s.cursor],
      correct = classify(t);
    if (cmd === "lift") {
      s.lifted = true;
      return {
        ok: true,
        msg:
          "Under the ink: " +
          t.order +
          " · " +
          t.shop +
          ". Compare with the four rehearsals.",
      };
    }
    if (cmd.startsWith("tray-") && allShifts.includes(cmd.slice(5))) {
      if (!s.lifted)
        return {
          ok: false,
          msg: "Lift the print first. The ink color alone cannot tell you which order it came from.",
        };
      if (cmd.slice(5) !== correct)
        return { ok: false, msg: message[correct] + " Try that tray." };
      s.cursor++;
      s.lifted = false;
      if (s.cursor === queue.length) s.phase = "race";
      return { ok: true, msg: message[correct] };
    }
  } else if (s.phase === "race" || s.phase === "free") {
    if (
      cmd.startsWith("shift-") &&
      allShifts.includes(cmd.slice(6)) &&
      s.phase === "race"
    ) {
      s.shift = cmd.slice(6);
      s.guess = null;
      s.ran = false;
      s.inspect = 0;
      s.manual = null;
      return {
        ok: true,
        msg: "Loaded four tickets. Ring the bell to score all three clerks.",
      };
    }
    if (
      s.phase === "free" &&
      ["fold-print", "fold-order", "fold-shop"].includes(cmd)
    ) {
      s.fold = cmd.slice(5);
      return {
        ok: true,
        msg: "Each of four folds fitted fresh clerks on 24 prints and tested eight held-back prints.",
      };
    }
    if (cmd === "blind" && s.phase === "free") {
      s.blank = !s.blank;
      s.ran = false;
      return {
        ok: true,
        msg: s.blank
          ? "Labels covered. The seals still change the ledger."
          : "Labels visible again. Run the same tickets.",
      };
    }
    if (s.phase === "race" && !s.ran && /^guess-[024]$/.test(cmd)) {
      s.guess = Number(cmd.slice(6));
      return {
        ok: true,
        msg: "Prediction marked. Ring the bell to check the four actual ledgers.",
      };
    }
    if (cmd === "run") {
      if (s.phase === "race" && s.guess === null)
        return {
          ok: false,
          msg: "Mark a prediction for this clerk first. You can keep playing after any prediction.",
        };
      s.ran = true;
      s.inspect = 0;
      s.manual = null;
      if (!s.tested.includes(s.shift)) s.tested.push(s.shift);
      return {
        ok: true,
        msg: "Four tickets per clerk. Open a ticket below to see its action and ledger.",
      };
    }
    if (cmd.startsWith("seal-") && s.ran) {
      const ticket = tickets[s.shift][s.inspect],
        desk = environment(ticket, { blankSigns: s.blank }),
        symbol = cmd.slice(5);
      if (!desk.observe().controls.some((c) => c.symbol === symbol))
        return { ok: false, msg: "Pick a seal present at this counter." };
      desk.act(symbol);
      const ledger = desk.ledger();
      s.manual = { symbol, ...ledger, pass: completed(ticket.intent, ledger) };
      return {
        ok: true,
        msg:
          "Your fresh test ledger records " +
          ledger.lookups +
          " lookup and " +
          ledger.reserved +
          " booking. " +
          (s.manual.pass
            ? "It matches the request."
            : "Try the other seal on a fresh ledger."),
      };
    }
    if (/^row-[0-3]$/.test(cmd) && s.ran) {
      s.inspect = Number(cmd.slice(-1));
      s.manual = null;
      return {
        ok: true,
        msg: "Opened the three ledgers for ticket " + (s.inspect + 1) + ".",
      };
    }
    if (cmd === "contract" && s.phase === "race" && s.tested.length === 3) {
      s.phase = "contract";
      return {
        ok: true,
        msg: "First, build an exam for new customers at the two familiar shops.",
      };
    }
  } else if (s.phase === "contract") {
    if (cmd.startsWith("pick-") && bundles.some((b) => b.id === cmd.slice(5))) {
      const id = cmd.slice(5);
      s.picked = s.picked.includes(id)
        ? s.picked.filter((x) => x !== id)
        : [...s.picked, id];
      s.audited = false;
      return {
        ok: true,
        msg: s.picked.length + " of 2 bundles on the exam tray.",
      };
    }
    if (cmd === "audit") {
      if (s.picked.length !== 2)
        return {
          ok: false,
          msg: "Choose exactly two different bundles, then ask Michi to audit the four tickets.",
        };
      s.audited = true;
      const check = audit(s.picked, s.contract);
      return {
        ok: true,
        msg: check.pass
          ? "All four tickets match this contract. Stamp the exam."
          : check.counts.copy
            ? "A copied booking reached the exam. Compare its order number with the rehearsal book."
            : s.contract === "away"
              ? "Koko needs evidence from shops absent in rehearsal. Replace the familiar shop."
              : "Koko is returning to Plum and Kiri. Choose fresh bookings from both familiar shops.",
      };
    }
    if (cmd === "stamp" && s.audited && audit(s.picked, s.contract).pass) {
      if (s.contract === "familiar") {
        s.contract = "away";
        s.picked = [];
        s.audited = false;
        return {
          ok: true,
          msg: "First contract stamped. Now the clerk must transfer to two entirely new shops.",
        };
      }
      s.phase = "free";
      s.earned = true;
      s.shift = "away";
      s.ran = false;
      s.inspect = 0;
      s.manual = null;
      return {
        ok: true,
        msg: "Both contracts passed a provenance audit. Koko stamps a plum blossom on your apron.",
      };
    }
  }
  return { ok: false, msg: "Finish the current shift first." };
}
function loadSaved() {
  let raw;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return false;
  }
  if (raw === rawLast) return false;
  rawLast = raw;
  let v;
  try {
    v = JSON.parse(raw) || {};
  } catch {
    v = {};
  }
  s = fresh();
  events = [];
  s.earned = v.earned === true;
  for (const c of Array.isArray(v.events) ? v.events : [])
    if (typeof c === "string" && reduce(c).ok) events.push(c);
  return true;
}
function save() {
  const raw = JSON.stringify({ events, earned: s.earned });
  try {
    localStorage.setItem(key, raw);
    rawLast = raw;
  } catch {}
}
function printSort() {
  const t = queue[s.cursor],
    request =
      t.intent === "reserve"
        ? "“Keep one seat for me.”"
        : "“Can you look up a seat?”";
  return (
    '<div class="pressbed">' +
    book() +
    '<div class="pending stamp" draggable="true"><small>Wet print ' +
    (s.cursor + 1) +
    " of " +
    queue.length +
    '</small><span class="seal" aria-hidden="true">✤</span><h3>' +
    t.shop +
    " ticket window</h3><p>" +
    request +
    "</p>" +
    (s.lifted
      ? '<strong class="origin">Original order ' + t.order + "</strong>"
      : btn("lift", "Lift to the lantern")) +
    '</div></div><div class="trayrow" aria-label="Ticket sorting trays">' +
    allShifts.map((k) => btn("tray-" + k, shifts[k])).join("") +
    "</div>"
  );
}
function showRace() {
  const source = tickets[s.shift];
  const focusClerk = s.shift === "copy" ? "order" : "shop";
  let html =
    s.phase === "free"
      ? '<div class="reward"><span class="seal" aria-hidden="true">✿</span><div><b>Printer’s plum seal</b><br>Two exams, each fitted to its own festival contract.</div></div><div class="controls">' +
        btn(
          "blind",
          s.blank ? "Uncover the signs" : "Cover the action labels",
          s.blank,
        ) +
        "</div>"
      : '<div class="controls" aria-label="Select a test shift">' +
        allShifts
          .map((k) =>
            btn(
              "shift-" + k,
              shifts[k] + (s.tested.includes(k) ? " ✓" : ""),
              s.shift === k,
            ),
          )
          .join("") +
        "</div>";
  html +=
    "<p><b>" +
    shifts[s.shift] +
    "</b> · " +
    (s.shift === "copy"
      ? "Second impressions of the four rehearsal bookings."
      : s.shift === "familiar"
        ? "Four fresh bookings at Plum and Kiri."
        : "Four fresh bookings at Ume and Fuji.") +
    "</p>" +
    (s.phase === "race" && !s.ran
      ? '<fieldset class="prediction"><legend>How many tickets will the ' +
        desks[focusClerk].toLowerCase() +
        " finish?</legend><p>" +
        clerkRule[focusClerk] +
        '</p><div class="controls">' +
        [0, 2, 4]
          .map((n) => btn("guess-" + n, n + " of 4", s.guess === n))
          .join("") +
        "</div></fieldset>"
      : "") +
    '<div class="controls">' +
    btn("run", "Ring the bell · test four tickets") +
    "</div>";
  if (!s.ran)
    return (
      html +
      '<div class="racers">' +
      Object.entries(desks)
        .map(
          ([k, v]) =>
            "<article><b>" + v + "</b><p>" + clerkRule[k] + "</p></article>",
        )
        .join("") +
      "</div>"
    );
  const result = race(source, { blankSigns: s.blank }),
    heat = result.heats[s.inspect];
  if (s.phase === "race")
    html +=
      '<p class="forecast"><b>' +
      desks[focusClerk] +
      "</b> · Your prediction " +
      s.guess +
      "/4 · Actual " +
      result.tally[focusClerk] +
      "/4. " +
      (s.shift === "copy"
        ? "The clerk had seen all four original bookings."
        : s.shift === "familiar"
          ? "Both shops used their rehearsed controls on fresh bookings."
          : "Neither of the new shops has a page in the handbook.") +
      "</p>";

  html +=
    '<div class="racers" aria-label="Successful tickets">' +
    Object.entries(desks)
      .map(
        ([k, v]) =>
          '<article data-clerk="' +
          k +
          '" data-win="' +
          (result.tally[k] === 4) +
          '"><b>' +
          v +
          "</b><strong>" +
          result.tally[k] +
          '/4</strong><small>tasks completed</small><div class="race-strip"><i style="width:' +
          25 * result.tally[k] +
          '%"></i></div></article>',
      )
      .join("") +
    '</div><div class="controls" aria-label="Inspect one ticket">' +
    source
      .map((row, i) => btn("row-" + i, row.order, i === s.inspect))
      .join("") +
    "</div>";
  html +=
    '<div class="inspect"><b>' +
    heat.ticket.shop +
    " · " +
    intentText[heat.ticket.intent] +
    "</b><ul>" +
    Object.entries(heat.runners)
      .map(
        ([k, r]) =>
          "<li>" +
          desks[k] +
          " → " +
          (r.symbol ? r.symbol + " seal" : "deferred") +
          " → " +
          r.ledger.lookups +
          " lookup, " +
          r.ledger.reserved +
          " booked · <b>" +
          (r.pass ? "pass" : "miss") +
          "</b></li>",
      )
      .join("") +
    "</ul></div>";
  const controls = environment(heat.ticket, { blankSigns: s.blank }).observe()
    .controls;
  html +=
    '<details class="workticket"' +
    (s.manual ? " open" : "") +
    "><summary>Work this ticket yourself</summary><p>Choose a seal at " +
    heat.ticket.shop +
    '. Each try opens a fresh test ledger for the same request.</p><div class="controls">' +
    controls
      .map((c) =>
        btn("seal-" + c.symbol, c.symbol + " · " + (c.label || "sign covered")),
      )
      .join("") +
    "</div>" +
    (s.manual
      ? '<p class="ownreceipt"><b>Your ' +
        s.manual.symbol +
        " seal</b> → " +
        s.manual.lookups +
        " lookup, " +
        s.manual.reserved +
        " booked · " +
        (s.manual.pass ? "pass" : "miss") +
        "</p>"
      : "") +
    "</details>";
  return html;
}
function showContract() {
  const check = s.audited ? audit(s.picked, s.contract) : null;
  return (
    '<p class="contract"><small>Paper tanuki · ' +
    (s.contract === "familiar" ? "two seals remain" : "one seal remains") +
    "</small><b>Koko’s contract</b> " +
    (s.contract === "familiar"
      ? "Tomorrow, the clerk stays at Plum and Kiri but serves new bookings."
      : "Next week, the clerk moves to two shops it has never practiced at.") +
    "</p>" +
    book() +
    '<div class="bundles" aria-label="Choose two bundles">' +
    bundles
      .map((b) => {
        const ids = tickets[b.shift]
          .filter((t) => t.shop === b.shop)
          .map((t) => t.order);
        return (
          '<button class="bundle" data-cmd="pick-' +
          b.id +
          '" aria-pressed="' +
          s.picked.includes(b.id) +
          '">' +
          b.shop +
          " bundle<span>Orders " +
          ids.join(" · ") +
          "</span></button>"
        );
      })
      .join("") +
    '</div><div class="controls">' +
    btn("audit", "Audit my four tickets") +
    "</div>" +
    (check
      ? '<div class="result"><b>Exam audit · ' +
        (check.pass ? "ready to stamp" : "revise the tray") +
        "</b><p>" +
        check.counts.copy +
        " repeated bookings · " +
        check.counts.familiar +
        " fresh at familiar shops · " +
        check.counts.away +
        " fresh at unseen shops</p></div>"
      : "")
  );
}
function foldView() {
  const labels = {
    print: "Split by print",
    order: "Keep each order together",
    shop: "Keep each shop together",
  };
  let out =
    '<section class="folds"><h3>Rotate the exam trays</h3><p>Four shops each send four bookings. Every booking has two prints. Choose what stays together as the press rotates which eight prints make up the test. Each clerk trains again on the other 24.</p><div class="controls">' +
    Object.entries(labels)
      .map(([k, v]) => btn("fold-" + k, v, s.fold === k))
      .join("") +
    "</div>";
  if (s.fold) {
    const { totals, folds } = crossValidate(s.fold);
    out +=
      '<div class="result"><b class="foldscore">Correct across all 32 prints</b><p>' +
      Object.entries(totals)
        .map(([k, n]) => desks[k] + " " + n + "/32")
        .join(" · ") +
      "</p>";
    folds.forEach((f, i) => {
      out +=
        "<details><summary>Fold " +
        (i + 1) +
        " · " +
        f.repeated +
        "/8 repeat a training order</summary><p>First held order " +
        f.example +
        ". " +
        f.knownShop +
        "/8 prints came from a shop present in training. Successful prints: " +
        Object.entries(f.tally)
          .map(([k, n]) => desks[k] + " " + n + "/8")
          .join(", ") +
        ".</p></details>";
    });
    out += "</div>";
  }
  return out + "</section>";
}
function render(msg = "") {
  $("mission").textContent = headings[s.phase];
  $("shift").textContent = levels[s.phase];
  $("goal").textContent = goalText[s.phase];
  $("feedback").textContent = msg;
  $("scene").innerHTML =
    s.phase === "sort"
      ? printSort()
      : s.phase === "contract"
        ? showContract()
        : showRace();
  if (s.phase === "free")
    $("scene").insertAdjacentHTML("beforeend", foldView());
  let next = "";
  if (s.phase === "race" && s.tested.length === 3)
    next = btn("contract", "Face the carbon-copy tanuki →");
  if (s.phase === "contract" && s.audited && audit(s.picked, s.contract).pass)
    next = btn(
      "stamp",
      s.contract === "familiar"
        ? "Stamp the familiar-shop exam"
        : "Collect the printer’s seal",
    );
  if (s.phase === "free")
    next =
      '<a class="start" href="walk.html#at/suriban.html%23shop">Return to the street</a> ' +
      btn("replay", "Replay the press");
  $("next").innerHTML = next;
}
function move(cmd) {
  if (loadSaved()) {
    render("The other window updated this print. Inspect the current shift.");
    return;
  }
  const before = s.phase;
  if (cmd === "replay" && s.phase === "free") {
    s = fresh();
    s.earned = true;
    events = [];
    save();
    render("Fresh paper loaded. Your printer’s seal stays in your passport.");
    $("mission").focus();
    return;
  }
  const result = reduce(cmd);
  if (result.ok) {
    events.push(cmd);
    save();
  }
  render(result.msg);
  if (before !== s.phase) $("mission").focus();
  else
    (
      $("press").querySelector('[data-cmd="' + cmd + '"]') ||
      $("scene").querySelector("button") ||
      $("next").querySelector("button")
    )?.focus({ preventScroll: true });
}
const startButton = $("start-press") || document.querySelector(".poster .start");
startButton.addEventListener("click", (e) => {
  e.preventDefault();
  $("press").scrollIntoView({ block: "start" });
  $("mission").focus({ preventScroll: true });
});
$("press").addEventListener("click", (e) => {
  const button = e.target.closest("[data-cmd]");
  if (button) move(button.dataset.cmd);
});
$("scene").addEventListener("dragstart", (e) => {
  if (e.target.closest(".pending"))
    e.dataTransfer.setData("text/plain", "suriban-print");
});
$("scene").addEventListener("dragover", (e) => {
  if (e.target.closest(".trayrow button")) e.preventDefault();
});
$("scene").addEventListener("drop", (e) => {
  const tray = e.target.closest(".trayrow button");
  if (tray && e.dataTransfer.getData("text/plain") === "suriban-print") {
    e.preventDefault();
    move(tray.dataset.cmd);
  }
});
window.addEventListener("storage", (e) => {
  if ((e.key === key || e.key === null) && loadSaved())
    render("The other window updated the counter.");
});
loadSaved();
render();
startButton.textContent = "Lift the first print ↓";
startButton.disabled = false;
