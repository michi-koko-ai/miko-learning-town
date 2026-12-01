// Protocol and checkpoint teaching models. Pi runs in the adjacent archive are native recordings.
export const bellCards = [
  {
    name: "Maple delivery",
    thread: "thread-post",
    intended: "turn-7",
    active: "turn-7",
    other: "turn-6",
  },
  {
    name: "The counter changes guests",
    thread: "thread-post",
    intended: "turn-7",
    active: "turn-8",
    other: "turn-8",
  },
  {
    name: "After the last bell",
    thread: "thread-post",
    intended: "turn-9",
    active: null,
    other: "turn-8",
  },
];
export function ticket(card, method, target) {
  const params = { threadId: card.thread };
  if (method === "turn/steer")
    Object.assign(params, {
      expectedTurnId: target,
      input: [{ type: "text", text: "Deliver the lunch to Maple." }],
    });
  else if (method === "turn/interrupt") params.turnId = target;
  else throw Error("Unknown operation");
  return { method, params };
}
export function deliverTicket(card, wire) {
  const aimed =
    wire.method === "turn/steer"
      ? wire.params.expectedTurnId
      : wire.params.turnId;
  if (
    !card.active ||
    card.thread !== wire.params.threadId ||
    aimed !== card.active
  )
    return { status: "rejected", changed: null, satisfied: false };
  if (wire.method === "turn/interrupt")
    return { status: "interrupted", changed: aimed, satisfied: false };
  return {
    status: "accepted",
    changed: aimed,
    satisfied: aimed === card.intended,
  };
}
export function initialDesk() {
  return {
    label: "Mappel",
    conversation: "Maple authorized",
    tally: 2,
    receipt: "R1 · Willow",
    redirect: null,
  };
}
export function restoreDesk(current, mode) {
  if (!["code", "conversation", "both"].includes(mode))
    throw Error("Unknown rewind selection");
  return {
    ...current,
    label: mode === "conversation" ? current.label : "Maple",
    conversation: mode === "code" ? current.conversation : "Order opened",
  };
}
export function redirectDesk(current, receipt) {
  if (current.redirect)
    return {
      desk: current,
      reason: "An existing forwarding receipt already covers R1.",
    };
  if (
    receipt !== "R1" ||
    current.label !== "Maple" ||
    current.conversation !== "Maple authorized"
  )
    return {
      desk: current,
      reason:
        "The depot needs R1, a Maple label and the customer’s Maple instruction.",
    };
  return {
    desk: { ...current, redirect: "F1 · R1 forwarded to Maple" },
    reason: "The depot forwarded the existing parcel and issued F1.",
  };
}
export function readRun(archive, config) {
  const r = archive.runs.find((r) =>
    ["layout", "queue", "gate", "timing"].every((k) => r[k] === config[k]),
  );
  if (!r) throw Error("No recorded counter matches these pieces.");
  return r;
}
export const firstEvidence = (r) =>
  r.events.findIndex((e) => e.kind === "injected") <
  r.events.findIndex((e) => e.kind === "receipt")
    ? "note"
    : "parcel";
