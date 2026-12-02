import { rounds, replay, passes } from "./examples/teruteru/parcel-rule.mjs";

const el = (id) => document.getElementById("gate-" + id);
const key = "miko-teruteru-gate-v1";
const books = new Map();
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved))
      for (const book of saved) {
        if (passes(book)) books.set(book.round, book);
      }
  } catch {}
}
function updatePassport() {
  try {
    if (!document.getElementById("reward").hidden && !el("export").hidden)
      localStorage.setItem("miko-teruteru-complete-v1", "true");
    else localStorage.removeItem("miko-teruteru-complete-v1");
  } catch {}
}
document.addEventListener("porch-charms", updatePassport);
function charms() {
  el("charms").textContent = "Rain bell seals · " + books.size + " / 2";
  el("export").hidden = books.size !== Object.keys(rounds).length;
  updatePassport();
}
let book, round, rows, tick, judged;
function reset() {
  book = null;
  round = rounds[el("round").value];
  el("goal").textContent = round.goal;
  el("play").hidden = true;
}
function showTicket() {
  judged = false;
  const ticket = round.tickets[tick],
    row = rows[tick];
  el("ticket").textContent =
    "Ticket " + ticket.id + " · " + (tick + 1) + " of " + rows.length;
  el("clue").textContent =
    ticket.text +
    (ticket.parcel
      ? " Reader · " +
        ticket.type +
        " / " +
        ticket.parcel +
        " / " +
        ticket.locker +
        "."
      : "");
  el("note").textContent =
    "Promise " +
    row.request +
    " · " +
    round.parcel +
    " · " +
    row.locker +
    " · " +
    (row.active ? "open for checks" : "canceled");
  el("mark").disabled = el("wait").disabled = false;
  el("next").hidden = true;
  el("result").textContent = "";
}
function choose(mark) {
  if (!book || judged) return;
  judged = true;
  const row = rows[tick],
    due = round.due.includes(row.id);
  if (mark) book.evidence.push(row.id);
  const li = document.createElement("li");
  li.textContent =
    row.id + " · " + (row.message || "Silent.") + " " + row.reason;
  el("log").append(li);
  const observation =
    mark === due
      ? "Your reading fits the request."
      : due
        ? "Hana’s current parcel just arrived. This is a due notice."
        : "This ticket gives no new notice due to Hana.";
  const outcome =
    Boolean(row.message) === due
      ? "The bell rule agrees with the request."
      : due
        ? "Your rule missed a delivery."
        : "Your rule sent an extra notice.";
  el("result").textContent = observation + " " + outcome + " " + li.textContent;
  el("mark").disabled = el("wait").disabled = true;
  if (tick + 1 < rows.length) {
    el("next").hidden = false;
    el("next").focus({ preventScroll: true });
  } else if (passes(book)) {
    restore();
    books.set(book.round, book);
    try {
      localStorage.setItem(key, JSON.stringify([...books.values()]));
    } catch {}
    el("result").textContent += " Koko ties a rain bell seal on your book.";
    charms();
  } else {
    el("result").textContent +=
      " Read the history, adjust the rule or your evidence, and wind the bell again.";
  }
}
el("controls").disabled = false;
el("controls").addEventListener("change", reset);
el("run").onclick = () => {
  const rule = Object.fromEntries(
    ["cue", "match", "receipt"].map((id) => [id, el(id).value]),
  );
  book = { round: el("round").value, rule, evidence: [] };
  rows = replay(round, rule);
  tick = 0;
  el("play").hidden = false;
  el("log").replaceChildren();
  showTicket();
  el("mark").focus();
};
el("mark").onclick = () => choose(true);
el("wait").onclick = () => choose(false);
el("next").onclick = () => {
  if (!judged || tick + 1 >= rows.length) return;
  tick++;
  showTicket();
  el("mark").focus({ preventScroll: true });
};
el("export").onclick = () => {
  if (books.size !== 2) return;
  const link = document.createElement("a");
  const url = URL.createObjectURL(
    new Blob(
      [JSON.stringify({ edition: 1, tickets: [...books.values()] }, null, 2)],
      { type: "application/json" },
    ),
  );
  link.href = url;
  link.download = "hana-rain-bell.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
restore();
reset();
charms();
