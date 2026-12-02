import {
  openDesk,
  deskMove,
  deskPass,
  shifts,
  times,
} from "./examples/hoshizora/invitation.mjs";
const el = (id) => document.getElementById("paper-" + id),
  storage = "miko-hoshizora-paper-v1",
  records = new Map();
let desk, commands;
function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(storage));
    if (Array.isArray(saved))
      for (const r of saved)
        if (r && deskPass(r.id, r.commands)) records.set(r.id, r.commands);
  } catch {}
}
function book() {
  return [...records].map(([id, commands]) => ({ id, commands }));
}
function draw(msg) {
  el("card").dataset.phase=desk.receipt?"filed":desk.approved?"approved":desk.versionHeld?"held":"folding";
  el("goal").textContent = shifts[desk.id].goal;
  el("guest").textContent = desk.heard
    ? "Hana wants " + times[shifts[desk.id].wants] + "."
    : "Hana said “morning.” Her preferred time is unknown.";
  el("seen").textContent = desk.seen
    ? "Last calendar reading · " +
      desk.seen.room +
      " · " +
      desk.seen.time +
      " · version " +
      desk.seen.version +
      "."
    : "The calendar tool has not read the existing invitation.";
  el("draft").textContent = desk.draft
    ? times[desk.draft.slot] +
      " · " +
      desk.draft.room +
      " · version " +
      desk.draft.version +
      " · " +
      (desk.approved ? "approved" : "awaiting approval")
    : "Choose a time after reading the calendar.";
  el("status").textContent = msg;
  el("stamps").textContent =
    "Invitation seals · " +
    records.size +
    " / 3. Sending seal · " +
    desk.seal +
    ".";
  el("next").hidden = !desk.receipt || desk.id === "hand";
  el("export").hidden = records.size !== 3;
  document.dispatchEvent(new Event("railway-stamps"));
}
function begin() {
  desk = openDesk(el("shift").value);
  commands = [];
  draw("Michi unfolds a blank invitation.");
}
for (const b of document.querySelectorAll("[data-paper]"))
  b.onclick = () => {
    const cmd = b.dataset.paper;
    if (!desk.receipt) commands.push(cmd);
    let msg = deskMove(desk, cmd);
    if (desk.receipt && !records.has(desk.id) && deskPass(desk.id, commands)) {
      restore();
      records.set(desk.id, [...commands]);
      try {
        localStorage.setItem(storage, JSON.stringify(book()));
      } catch {}
      msg += " The station seals your invitation book.";
    }
    draw(msg);
  };
el("next").onclick = () => {
  el("shift").selectedIndex++;
  begin();
};
el("shift").onchange = el("again").onclick = begin;
el("export").onclick = () => {
  if (records.size !== 3) return;
  const a = document.createElement("a"),
    url = URL.createObjectURL(
      new Blob([JSON.stringify({ edition: 1, invitations: book() }, null, 2)], {
        type: "application/json",
      }),
    );
  a.href = url;
  a.download = "hana-invitations.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
restore();
begin();
el("controls").disabled = false;
