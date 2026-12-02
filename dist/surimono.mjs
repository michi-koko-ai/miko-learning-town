import {
  orders,
  floors,
  replay,
  seal,
  witness,
  cases,
  night,
  answers,
  shiftTicket,
  goodRule,
} from "./examples/surimono.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-surimono-v1",
  pin = "miko-surimono-flower-v1";
let stored;
try {
  stored = JSON.parse(localStorage.getItem(key));
} catch {}
const proofs = {};
for (const id of ["late", "targeted", "escaped", "repaired", "desk"]) {
  if (!seal(id, stored?.proofs?.[id])) break;
  proofs[id] = stored.proofs[id];
}
function unlocked(i) {
  return (
    i === 0 ||
    Boolean(
      proofs.late &&
        (i === 1 ||
          (proofs.targeted &&
            (i === 2 || (proofs.escaped && proofs.repaired)))),
    )
  );
}
let room =
  Number.isInteger(stored?.room) &&
  stored.room >= 0 &&
  stored.room <= 3 &&
  unlocked(stored.room)
    ? stored.room
    : 0;
const books = [0, 1, 2].map((i) => {
  const b = stored?.books?.[i];
  return (i !== 2 || !b?.guard || proofs.escaped) &&
    replay(i, b?.guard, b?.events)
    ? b
    : { guard: false, events: [] };
});
let index = room === 1 && stored?.index === 1 ? 1 : 0,
  saveOK = true,
  score = null,
  archive = null;
const settings = ["checkTray", "matchOrder", "waitIdle"];
if (goodRule(stored?.rule))
  for (const k of settings) $(k).checked = stored.rule[k];
const rule = () => Object.fromEntries(settings.map((k) => [k, $(k).checked]));
function persist() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ room, index, books, proofs, rule: rule() }),
    );
    if (proofs.desk) localStorage.setItem(pin, "true");
  } catch {
    saveOK = false;
  }
}
function hint(s) {
  if (s.events.length === 48)
    return "The practice journal is full. Reset this run for fresh paper.";
  const [j, b] = s.jobs,
    early = j.controller.signal.aborted;
  if (room === 0) {
    if (j.phase === "before")
      return early
        ? "The bell rang before the ink landed. Reset and try it after lowering the press."
        : "Advance the press once so the ink lands. Then ring the stop bell.";
    if (j.phase === "after")
      return early
        ? "Return the tool reply. See what the signal does after ink has landed."
        : "The card is printed. Ring the stop bell before the reply goes out.";
    if (!early || !s.cards.length)
      return "Try again. Lower the press, ring the bell, return the reply, then inspect the tray.";
    return "Inspect P17’s tray. Compare the saved physical receipt with the interrupted turn.";
  }
  if (room === 1) {
    if (b.controller.signal.aborted)
      return "The moon order also received a stop. Reset this run and ring only for P17.";
    if (!early)
      return j.phase === "before"
        ? "Choose P17 and ring before printing. Koko still wants the moon card on P18."
        : "Reset the run. Ring P17 before its ink lands.";
    if (j.phase !== "done")
      return "Advance P17 so its tool sees the stop before applying ink.";
    if (b.phase !== "done")
      return "Switch to P18. Lower the press and return its reply so the moon order finishes.";
    return "Switch back to P17 and inspect its final tray to show Plum Sparrow both outcomes.";
  }
  if (j.phase === "before")
    return early
      ? "Advance the tool. Look for the difference between receiving a stop and checking it."
      : "Ring for P17 before lowering the press. Then advance until the turn ends.";
  if (j.phase === "after")
    return "Return the reply. A tool can check its signal here even if it skipped the earlier check.";
  return "Inspect P17’s tray to see whether this edition of the press obeyed the early bell.";
}
const purposes = [
  "Make a plum card. Ring the bell after the ink lands, then see why a tool error can accompany a finished print.",
  "Koko cancels her plum card, P17. She still wants her moon card, P18. Stop the correct tool and finish the other order.",
  "The turtle’s press checks the bell only when sending its reply. Ring before printing, inspect the damage, then fit a check at the ink step and repeat.",
];
function render() {
  document.querySelectorAll("[data-room]").forEach((b, i) => {
    b.disabled = !unlocked(i);
    if (i === room) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  $("rewards").textContent =
    (proofs.desk ? "✿ Pressed-flower pin earned · " : "") +
    "Spirit gifts " +
    [proofs.targeted, proofs.repaired, proofs.desk].filter(Boolean).length +
    " / 3" +
    (saveOK ? "" : " · Progress lasts for this visit");
  ["targeted", "repaired", "desk"].forEach((id, i) => {
    const gift = $("gift-" + (i + 1));
    gift.classList.toggle("earned", !!proofs[id]);
    gift.setAttribute(
      "aria-label",
      gift.textContent.trim() + (proofs[id] ? " · Earned" : " · Locked"),
    );
  });
  $("postcard").hidden = !proofs.desk;
  $("hands").hidden = room === 3;
  $("night").hidden = room !== 3;
  if (room === 3) return;
  const book = books[room],
    s = replay(room, book.guard, book.events),
    j = s.jobs[index],
    card = s.cards.find((c) => c.order === j.id);
  $("guardian").className = "sample " + (room === 2 ? "turtle" : "plum");
  $("guardian").setAttribute(
    "aria-label",
    room === 2
      ? "Ink Turtle’s woodblock portrait"
      : "Plum Sparrow’s woodblock portrait",
  );
  $("floor").textContent = room
    ? "Floor " + room + " · " + ["", "Plum Sparrow", "Ink Turtle"][room]
    : "Michi’s first shift";
  $("title").textContent =
    room === 0 ? "One print, one stop bell" : floors[room];
  $("purpose").textContent = purposes[room];
  $("machine").dataset.phase = j.phase;
  $("machine").classList.toggle("inked", !!card);
  $("paper").firstElementChild.className = j.kind;
  $("machine").setAttribute(
    "aria-label",
    (card ? "Printed " + card.design : "Blank paper") +
      " on " +
      j.id +
      "’s press.",
  );
  $("bench-order").textContent = j.guest + " · " + j.id;
  $("turn").textContent = j.turn;
  $("tool").textContent = j.tool ?? "Waiting";
  $("signal").textContent = j.controller.signal.aborted ? "Rang" : "Quiet";
  $("hint").textContent = hint(s);
  $("news").textContent = s.message;
  $("pick-wrap").hidden = room !== 1;
  $("keys").disabled = book.events.length >= 48;
  $("pick").value = String(index);
  $("step").textContent =
    j.phase === "after" ? "Return tool reply" : "Lower the press";
  $("step").disabled = j.phase === "done";
  $("bell").disabled = j.phase === "done" || j.controller.signal.aborted;
  $("read").disabled = false;
  $("restart").disabled = false;
  $("rack").replaceChildren();
  if (!s.cards.length) $("rack").textContent = "No cards on the rack.";
  for (const c of s.cards) {
    const slip = document.createElement("span"),
      img = document.createElement("span");
    slip.className = "slip";
    img.className = "sample " + orders.find((o) => o.id === c.order).kind;
    slip.append(img, c.receipt);
    $("rack").append(slip);
  }
  $("receipt").textContent = s.read
    ? s.read.id +
      " · " +
      (s.read.receipt ?? "Empty") +
      " · " +
      (s.read.phase === "done" ? "tool idle" : "tool still active")
    : "The drawer is closed.";
  $("journal").replaceChildren(
    ...s.events.map(([v, i]) => {
      const li = document.createElement("li");
      li.textContent =
        orders[i].id +
        " · " +
        {
          bell: "Ring stop bell",
          step: "Advance tool",
          read: "Inspect ledger",
        }[v];
      return li;
    }),
  );
  $("repair").hidden =
    room !== 2 || !proofs.escaped || (book.guard && !proofs.repaired);
  $("repair").textContent = book.guard
    ? "Try the original press again"
    : "Fit the stop check and try a fresh card";
  $("next").hidden = !unlocked(room + 1);
  $("next").textContent =
    "Visit " + ["Plum Sparrow", "Ink Turtle", "Moon Fox"][room] + " →";
  if (witness(s) === "late")
    $("hint").textContent =
      "One card on the rack, even though the turn ended interrupted. Plum Sparrow has two orders for you.";
  if (witness(s) === "targeted")
    $("hint").textContent =
      "Plum Sparrow gives you a paper feather. P17 stayed empty and P18 printed once.";
  if (witness(s) === "escaped")
    $("hint").textContent =
      "The ink escaped the early bell. Fit the missing check, then try the same timing on a fresh card.";
  if (witness(s) === "repaired")
    $("hint").textContent =
      "Ink Turtle gives you a jade inkstone. Checking before the impression kept the fresh sheet blank.";
}
function operate(verb) {
  const b = books[room],
    events = [...b.events, [verb, index]],
    s = replay(room, b.guard, events);
  if (!s) return;
  b.events = events;
  const id = witness(s);
  if (id && !proofs[id])
    proofs[id] = { guard: b.guard, events: events.map((e) => [...e]) };
  persist();
  render();
}
function visit(i) {
  if (!unlocked(i)) return;
  room = i;
  index = 0;
  persist();
  render();
}
document
  .querySelectorAll("[data-room]")
  .forEach((b) => (b.onclick = () => visit(Number(b.dataset.room))));
$("next").onclick = () => visit(room + 1);
$("restart").onclick = () => {
  books[room].events = [];
  index = 0;
  persist();
  render();
};
$("repair").onclick = () => {
  books[2] = { guard: !books[2].guard, events: [] };
  persist();
  render();
};
$("pick").onchange = () => {
  index = Number($("pick").value);
  persist();
  render();
};
for (const k of ["bell", "step", "read"]) $(k).onclick = () => operate(k);
function showCase() {
  const i = Number($("case").value),
    c = cases[i],
    r = score[i];
  $("case-title").textContent = c.label + " · " + c.target;
  $("case-desc").textContent =
    "Turn " +
    c.turn +
    ". Press " +
    (c.idle ? "idle." : "still active.") +
    " Ledger lookup " +
    (c.available
      ? "available. Receipts on file: " +
        (c.rows.map((x) => "INK-" + x).join(", ") || "none") +
        "."
      : "unavailable.");
  $("decision").textContent =
    r.read +
    " → " +
    answers[r.answer] +
    ". " +
    (r.correct
      ? "Guest correctly informed."
      : "This answer is unsupported. Recheck the wiring.");
  $("exhibit").value = "";
  $("claim-msg").textContent = "";
}
function launch() {
  score = night(rule());
  $("score").textContent =
    score.filter((r) => r.correct).length + " / 7 correct reports.";
  $("case").replaceChildren(
    ...cases.map((c, i) => new Option(c.label, String(i))),
  );
  $("report").hidden = false;
  $("save").disabled = false;
  showCase();
  persist();
}
for (const k of settings)
  $(k).onchange = () => {
    score = null;
    $("report").hidden = true;
    $("save").disabled = true;
    $("score").textContent =
      "Rule changed. Run the new rule on the night orders.";
    persist();
  };
$("deploy").onclick = launch;
$("case").onchange = showCase;
$("claim").onclick = () => {
  const p = {
    rule: rule(),
    caseIndex: Number($("case").value),
    exhibit: $("exhibit").value,
  };
  if (seal("desk", p)) {
    proofs.desk = p;
    persist();
    render();
    $("claim-msg").textContent =
      "Moon Fox awards the pressed-flower pin. P18’s signed card belongs to the other order.";
  } else
    $("claim-msg").textContent =
      "Serve all seven cases, inspect “Two cards for Koko,” then identify the other order’s receipt.";
};
$("save").onclick = () => {
  if (!score) return;
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(shiftTicket(rule(), proofs), null, 2)], {
        type: "application/json",
      }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "surimono-shift.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
};
function showTape() {
  if (!archive) return;
  const row = archive.find(
    (r) =>
      r.stopAt === $("timing").value &&
      r.preflight === $("before").checked &&
      r.receiptCheck === $("after").checked,
  );
  $("native-note").textContent =
    "Pi recorded " +
    row.printed +
    " physical card" +
    (row.printed === 1 ? "" : "s") +
    ". Final message: " +
    row.transcript.at(-1) +
    ".";
  $("tape").replaceChildren(
    ...row.events.map((e) => {
      const li = document.createElement("li");
      li.textContent = {
        "before-print": "Tool entered the gate before ink",
        "after-print": "Ink landed. Tool entered the gate before replying",
        "request stop": "Guest requested a stop",
        "tool error": "Tool returned an error",
        "tool success": "Tool returned a signed print receipt",
      }[e];
      return li;
    }),
  );
}
for (const id of ["timing", "before", "after"]) $(id).onchange = showTape;
render();
fetch("examples/surimono-pi.json")
  .then((r) => {
    if (!r.ok) throw Error();
    return r.json();
  })
  .then((data) => {
    archive = data;
    showTape();
  })
  .catch(() => {
    $("native-note").textContent =
      "The recording could not load. Download the native experiment below. The print-house games still work.";
  });

$("postcard").onclick = async () => {
  if (!proofs.desk) return;
  const button = $("postcard");
  button.disabled = true;
  try {
    const art = new Image();
    art.src = new URL("assets/surimono-cards.webp", document.baseURI).href;
    await art.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 620;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff4df";
    ctx.fillRect(0, 0, 1080, 620);
    ctx.fillStyle = "#39465e";
    ctx.font = "bold 40px Georgia";
    ctx.fillText("Koko’s print-house collection", 42, 65);
    ctx.font = "22px sans-serif";
    ctx.fillText("Miko Learning Town · Surimono Print House", 42, 101);
    ctx.drawImage(art, 42, 127, 996, 332);
    ctx.font = "bold 25px Georgia";
    ["Paper feather", "Jade inkstone", "Flower pin"].forEach((s, i) =>
      ctx.fillText(s, 46 + 332 * i, 500),
    );
    ctx.font = "20px sans-serif";
    ctx.fillText(
      "One wrong-order receipt spotted. Seven night-shift reports verified.",
      42,
      565,
    );
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    if (!blob) throw Error("No print");
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "koko-print-collection.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    $("postcard-news").textContent = "Your three spirit prints are ready.";
  } catch {
    $("postcard-news").textContent =
      "The print image could not load. Your collection is saved here; try again.";
  } finally {
    button.disabled = false;
  }
};
