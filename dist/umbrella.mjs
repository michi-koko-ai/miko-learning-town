import {
  bestSafe,
  canopies,
  cards,
  fits,
  move,
  newTicket,
  observations,
  plans,
  possible,
  reply,
  restore,
  shifts,
  simulate,
  tickets,
} from "./umbrella-engine.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-maneki-umbrella-v1";
let saved;
try {
  saved = JSON.parse(localStorage.getItem(key));
} catch {}
let run = restore(saved?.run);
const stamps = new Set(
  (Array.isArray(saved?.stamps) ? saved.stamps : []).filter(
    (s) => tickets.some((t) => t.id === s) || Object.hasOwn(shifts, s),
  ),
);
let shift = "festival",
  result = null,
  storageOK = true;
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ run, stamps: [...stamps] }));
  } catch {
    storageOK = false;
  }
}
const label = {
  route: "Ask about the outing",
  charm: "Ask about the lucky charm",
  use: "Read tags",
  hold: "Hold ticket",
};
const answerName = (x) =>
  plans[x]?.name ||
  { fish: "Fish charm", flower: "Flower charm", unknown: "Outing undecided" }[
    x
  ];
const button = (attr, key, title, pressed) =>
  '<button type="button" data-' +
  attr +
  '="' +
  key +
  '"' +
  (pressed == null ? "" : ' aria-pressed="' + pressed + '"') +
  ">" +
  title +
  "</button>";
function latestStep(run, ticket, answers) {
  if (run.done === "hold")
    return [
      "Runtime",
      "Park " +
        ticket.id +
        " until a new observation arrives. Both umbrellas stay on the rack.",
    ];
  if (run.done)
    return [
      "Loan tool",
      "Write the " +
        canopies[run.done] +
        " receipt for " +
        ticket.id +
        " and stop the run.",
    ];
  if (run.pending)
    return [
      "Runtime",
      "Save " +
        ticket.id +
        " with its pending question and wait for the guest.",
    ];
  const last = run.asked.at(-1);
  if (last)
    return [
      "Observation → model",
      "Add “" +
        answerName(answers[last]) +
        "” to the ticket. Check which loans still fit.",
    ];
  if (run.inspected)
    return [
      "Harness → stock tool",
      "The checked lookup returned two rack tags. They tell you which canopy fits each outing.",
    ];
  return [
    "Goal → model",
    "Meet the guest’s request. Propose a lookup of Michi’s available umbrellas.",
  ];
}
function paint(restoreFocus = false) {
  const t = tickets[run.index],
    answers = observations(run),
    viable = possible(t, answers);
  $("stamps").textContent = stamps.size + " / 5 rain stamps";
  $("tickets").innerHTML = tickets
    .map((v, i) =>
      button(
        "guest",
        i,
        (stamps.has(v.id) ? "✓ " : "") + v.guest,
        run.index === i,
      ),
    )
    .join("");
  const slips = cards
    .map((c) => {
      const matches = viable.includes(c);
      return (
        '<li class="' +
        (matches ? "possible" : "folded") +
        '"><span aria-hidden="true">' +
        (c.charm === "fish" ? "♢" : "✿") +
        "</span><div><b>" +
        plans[c.route].name +
        "</b><small>" +
        answerName(c.charm) +
        " · " +
        (matches ? "Possible" : "Ruled out") +
        "</small></div></li>"
      );
    })
    .join("");
  const rack = Object.entries(canopies)
    .map(
      ([id, name]) =>
        '<div class="rack-item"><span class="parasol ' +
        id +
        '" aria-hidden="true"><i></i></span><b>' +
        name +
        "</b><small>" +
        (id === "moon"
          ? "Compact · fits narrow gate"
          : "Wide · shelters two cats") +
        "</small>" +
        (!run.done ? button("move", id, "Lend " + name) : "") +
        "</div>",
    )
    .join("");
  const log = run.asked
    .map(
      (q) =>
        "<li>" + label[q] + " → <b>" + answerName(answers[q]) + "</b></li>",
    )
    .join("");
  const canAsk = ["route", "charm"].filter((k) => !run.asked.includes(k));
  const observation =
    answers.route === "unknown"
      ? "The guest is still waiting for the ferry plan. A hold keeps both canopies on the rack."
      : viable.length === 1 || fits(viable).length === 1
        ? "Every remaining card points to the same loan."
        : "These cards still lead to two different loans.";
  const step = !run.inspected
    ? "Read the stock tool"
    : run.done
      ? "Ticket settled"
      : run.pending
        ? "Pick up the reply"
        : "Make your move";
  const stored = storageOK
    ? "You can leave and reopen this page to collect the reply."
    : "Keep this page open to collect the reply. Browser storage is unavailable.";
  const [role, event] = latestStep(run, t, answers);
  let feedback = "";
  if (run.done) {
    const held = run.done === "hold";
    feedback =
      '<div class="prize"><b>' +
      (held ? "☂ Rain-check stamp" : "✿ Canopy stamp") +
      "</b><p>" +
      (held
        ? "The ticket is parked with no loan receipt. Ame can return when the trip is known."
        : "Michi issues receipt " + t.id + " for " + canopies[run.done] + ".") +
      "</p><p>" +
      [
        run.asked.length
          ? "Your extra questions added " +
            run.asked.length +
            " turn(s). Both possible charms already led to Moonfold."
          : "Two lucky charms were possible. Both guests needed the compact canopy, so you filled the request in one lookup.",
        "“Fish charm” could describe either outing. “Two-cat picnic” changes the loan to Maplewing.",
        "Asking can reveal that the answer does not exist yet. Waiting preserves the guest’s choice.",
      ][run.index] +
      "</p>" +
      (run.index < 2
        ? button(
            "guest",
            run.index + 1,
            "Welcome " + tickets[run.index + 1].guest + " →",
          )
        : '<a class="go" href="#policy">Run the festival shift ↓</a>') +
      " " +
      button("guest", run.index, "Replay this ticket") +
      "</div>";
  } else if (!run.inspected)
    feedback = button("move", "read", "Read the rack tags");
  else if (run.pending)
    feedback =
      '<div class="waiting"><b>Letter in flight · ' +
      t.id +
      "</b><p>" +
      label[run.pending] +
      ". The runtime saves the ticket and its pending question. " +
      stored +
      "</p>" +
      button("move", "listen", "Open " + t.guest + "’s reply") +
      "</div>";
  else
    feedback =
      '<div class="choices">' +
      canAsk.map((k) => button("move", k, label[k])).join("") +
      button("move", "hold", "Park this ticket") +
      "</div>";
  $("slip").innerHTML =
    '<div class="ticket"><p class="eyebrow">' +
    t.id +
    " · Lesson " +
    (run.index + 1) +
    ' of 3</p><h3 tabindex="-1" id="guest-title">' +
    t.guest +
    " steps under the awning</h3><blockquote>" +
    t.note +
    "</blockquote><p><b>Learning goal</b> " +
    t.goal +
    '</p><p class="current-step"><b>' +
    role +
    "</b> · " +
    event +
    "</p></div><h4>" +
    step +
    "</h4>" +
    feedback +
    (run.inspected
      ? '<div class="rack">' +
        rack +
        "</div><h4>Which requests still fit the evidence?</h4><p>" +
        viable.length +
        " of 4 guest cards remain. " +
        observation +
        '</p><ul class="cards">' +
        slips +
        "</ul>"
      : "") +
    (log ? "<h4>Ticket history</h4><ol>" + log + "</ol>" : "");
  $("live").textContent = "";
  if (restoreFocus) $("guest-title").focus({ preventScroll: true });
}
$("counter").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.hasAttribute("data-guest")) run = newTicket(Number(b.dataset.guest));
  else if (b.dataset.move) {
    const op = b.dataset.move,
      field = run.pending;
    const error = move(run, op);
    if (error) {
      $("live").textContent = error;
      return;
    }
    if (run.done) stamps.add(tickets[run.index].id);
    save();
    paint(true);
    $("live").textContent =
      op === "listen"
        ? "Reply received. " +
          answerName(reply(tickets[run.index], field)) +
          "."
        : op === "read"
          ? "Rack open. Read both canopy tags below."
          : run.done
            ? "Rain stamp added to your ticket."
            : "Question saved on this ticket.";
    return;
  } else return;
  save();
  paint(true);
});
function drawShift() {
  $("shifts").innerHTML = Object.entries(shifts)
    .map(([k, v]) =>
      button("shift", k, (stamps.has(k) ? "✓ " : "") + v.name, shift === k),
    )
    .join("");
  $("forecast").textContent =
    "Two guests bring marked tickets. Of the other eight, " +
    shifts[shift].known +
    " can tell you their outing now. The remainder are waiting for the ferry plan.";
  $("results").innerHTML = "";
}
$("shifts").addEventListener("click", (e) => {
  const b = e.target.closest("[data-shift]");
  if (!b) return;
  shift = b.dataset.shift;
  result = null;
  drawShift();
});
$("rules").addEventListener("change", () => {
  $("results").innerHTML = "";
});
$("rules").addEventListener("submit", (e) => {
  e.preventDefault();
  result = simulate(shift, Object.fromEntries(new FormData(e.target)));
  const target = bestSafe(shift),
    won = result.wrong === 0 && result.total === target;
  if (won) {
    stamps.add(shift);
    save();
    paint();
    drawShift();
  }
  const trace = result.rows
    .map(
      (r) =>
        '<tr><th scope="row">' +
        r.id +
        "</th><td>" +
        (plans[r.mark]?.name || "Blank") +
        "</td><td>" +
        label[r.field] +
        (r.hint ? " → " + answerName(r.hint) : "") +
        "</td><td>" +
        (canopies[r.action] || "Hold") +
        "</td><td>" +
        plans[cards.find((c) => c.fit === r.fit).route].name +
        "</td><td>" +
        r.points +
        "</td></tr>",
    )
    .join("");
  $("results").innerHTML =
    '<div class="prize"><b>' +
    (won ? "✿ " + shifts[shift].name + " charm earned" : "Counter audit") +
    "</b><p>" +
    result.total +
    " bells · " +
    result.questions +
    " questions · " +
    result.wrong +
    " wrong loans · " +
    (10 - result.loans) +
    " held</p><p>" +
    (result.wrong
      ? "Read the rows where the issued canopy conflicts with the guest’s outing. You can park unresolved tickets."
      : won
        ? shift === "festival"
          ? "Six answers pay for the eight questions. Asking every marked guest too would spend two more bells."
          : "One extra loan pays four bells. Asking all eight unmarked guests costs eight. On this roster, parking that group earns more."
        : "The best zero-error rule earns " +
          target +
          " bells. Compare the extra loans you gain with the number of questions you pay for.") +
    '</p></div><details><summary>Inspect all ten guest receipts</summary><div class="scroll"><table><caption>' +
    shifts[shift].name +
    " rehearsal</caption><thead><tr><th>Ticket</th><th>Mark</th><th>Rule and reply</th><th>Issued</th><th>Actual outing</th><th>Bells</th></tr></thead><tbody>" +
    trace +
    "</tbody></table></div></details>";
});
paint();
drawShift();
