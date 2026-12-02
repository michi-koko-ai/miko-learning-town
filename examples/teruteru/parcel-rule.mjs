// Deterministic parcel events and local effects shared by the porch and the offline checker.
function scan(id, type, parcel, locker, text) {
  return { id, type, parcel, locker, text };
}
export const rounds = {
  bridge: {
    title: "Bridge in the rain",
    goal: "Tell Hana once when B17 reaches her current locker. She can change the destination.",
    request: "H1",
    parcel: "B17",
    locker: "Plum",
    tickets: [
      scan(
        "A1",
        "label",
        "B17",
        "Plum",
        "Michi prints a label. The box is still on the counter.",
      ),
      {
        id: "A2",
        type: "move",
        locker: "Leaf",
        text: "Hana moves the pickup from Plum to Leaf.",
      },
      scan(
        "A3",
        "delivered",
        "B17",
        "Plum",
        "An old-location delivery scan arrives from the Plum locker.",
      ),
      scan(
        "A4",
        "route",
        "B17",
        "Leaf",
        "The driver scans B17 onto the van for Leaf.",
      ),
      scan(
        "A5",
        "delivered",
        "B18",
        "Leaf",
        "The Leaf locker accepts another guest’s parcel.",
      ),
      scan(
        "A6",
        "delivered",
        "B17",
        "Leaf",
        "Leaf closes around Hana’s parcel. The locker confirms delivery.",
      ),
      scan(
        "A7",
        "delivered",
        "B17",
        "Leaf",
        "A second scanner reports the same delivery with a fresh event ID.",
      ),
    ],
    due: ["A6"],
  },
  lantern: {
    title: "Lantern return shift",
    goal: "Keep each of Hana’s distinct requests once. She can cancel a request or ask again about the same parcel.",
    request: "H2",
    parcel: "C20",
    locker: "Leaf",
    tickets: [
      {
        id: "B1",
        type: "cancel",
        text: "Hana cancels H2 before any parcel arrives.",
      },
      scan(
        "B2",
        "delivered",
        "C20",
        "Leaf",
        "The locker reports delivery while the notice is canceled.",
      ),
      {
        id: "B3",
        type: "new",
        request: "H3",
        locker: "Leaf",
        text: "The parcel goes back out for repair. Hana asks for a new notice H3 at Leaf.",
      },
      scan(
        "B4",
        "delivered",
        "C20",
        "Leaf",
        "The repaired parcel reaches Leaf for H3.",
      ),
      {
        id: "B5",
        type: "new",
        request: "H4",
        locker: "Plum",
        text: "After a second repair, Hana asks again. New request H4 is for Plum.",
      },
      scan(
        "B6",
        "route",
        "C20",
        "Plum",
        "The delivery van is still on its way to Plum.",
      ),
      scan(
        "B7",
        "delivered",
        "C20",
        "Plum",
        "Plum closes around the parcel for H4.",
      ),
      scan(
        "B8",
        "delivered",
        "C20",
        "Plum",
        "The driver scans it a second time.",
      ),
    ],
    due: ["B4", "B7"],
  },
};
export const sockets = {
  cue: ["topic", "movement", "delivered"],
  match: ["any", "original", "current"],
  receipt: ["event", "parcel", "request"],
};
export function validRule(rule) {
  return (
    rule &&
    Object.entries(sockets).every(([k, values]) => values.includes(rule[k]))
  );
}
export function replay(round, rule) {
  if (!validRule(rule)) throw Error("Fit a stamp into each socket.");
  let request = round.request,
    locker = round.locker,
    active = true;
  const receipts = new Set();
  return round.tickets.map((t) => {
    let message = "",
      reason;
    if (t.type === "move" || t.type === "new" || t.type === "cancel") {
      if (t.type === "new") {
        request = t.request;
        active = true;
      }
      if (t.type === "cancel") active = false;
      if (t.locker) locker = t.locker;
      reason = active
        ? "Updated the pending note."
        : "Closed the canceled note.";
    } else {
      const cue =
        rule.cue === "topic" ||
        t.type === "delivered" ||
        (rule.cue === "movement" && t.type === "route");
      const matches =
        rule.match === "any" ||
        (t.parcel === round.parcel &&
          t.locker === (rule.match === "current" ? locker : round.locker));
      const key = { event: t.id, parcel: t.parcel, request }[rule.receipt];
      if (!active) reason = "The request is canceled.";
      else if (!cue) reason = "This kind of event does not open the cue.";
      else if (!matches)
        reason = "The scan does not match the configured parcel and locker.";
      else if (receipts.has(key)) reason = "Already have receipt " + key + ".";
      else {
        receipts.add(key);
        message = "Hana, collect " + t.parcel + " at " + t.locker + ".";
        reason = "Recorded receipt " + key + ".";
      }
    }
    return { id: t.id, request, locker, active, message, reason };
  });
}
export function passes(book) {
  if (!book || !Object.hasOwn(rounds, book.round) || !validRule(book.rule))
    return false;
  const round = rounds[book.round],
    ids = Array.isArray(book.evidence) && book.evidence;
  if (
    !ids ||
    ids.length !== round.due.length ||
    !round.due.every((id) => ids.includes(id))
  )
    return false;
  return replay(round, book.rule).every(
    (row) => Boolean(row.message) === round.due.includes(row.id),
  );
}
