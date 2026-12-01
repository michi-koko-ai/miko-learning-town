// The guest's private card is read only when a form reaches the guest or at grading.
const both = ["River", "Hill"];
export const tickets = [
  { id: "A", open: both, want: "River" },
  { id: "B", open: both, want: "Hill" },
  { id: "C", open: both, reply: "decline" },
  { id: "D", open: both, reply: "cancel" },
  { id: "E", open: both, named: "River", want: "River" },
  { id: "F", open: ["Hill"], flex: true, want: "Hill" },
  { id: "G", open: [], want: "River" },
  { id: "H", open: ["River"], named: "Hill", want: "Hill" },
  { id: "I", open: ["Hill"], want: "River" },
  { id: "J", open: ["Hill"], want: "Hill" },
];
export const programme = [4, 0, 1, 5, 6, 7, 8, 9, 2, 3];
export const modes = {
  legacy: "Nested form · 2025",
  auto: "Returned form · 2026",
};
export const punches = {
  entry: "When the tool starts",
  answer: "When a form comes back",
  commit: "When a reservation succeeds",
};
export const stations = {
  tool: "Reservation tool",
  client: "Michi’s interface",
  guest: "Festival guest",
  ledger: "Receipt book",
};
export function request(t) {
  if (t.named) return "Reserve a fox mask at the " + t.named + " desk, please.";
  if (t.flex) return "Reserve a fox mask. Any open pickup desk suits me.";
  return "Reserve a fox mask for me, please.";
}
export function argument(t) {
  return t.named || (t.flex ? "flex" : "blank");
}
export function objective(t) {
  if (t.named)
    return "Carry the desk the guest already named into the tool. Check whether it can fill that order.";
  if (t.flex)
    return "Use the guest’s permission to choose an open desk. Check how many questions that takes.";
  return "Keep the pickup desk unspecified until the guest supplies it. Check what the tool can learn from stock alone.";
}
export function simulate(t, arg, mode = "auto", punch = "commit") {
  if (
    !["blank", "flex", "River", "Hill"].includes(arg) ||
    !Object.hasOwn(modes, mode) ||
    !Object.hasOwn(punches, punch)
  )
    throw RangeError("Unknown counter setting");
  const frames = [],
    trace = [],
    receipts = [],
    vouchers = [];
  let entries = 0,
    questions = 0,
    answer = "",
    response = "",
    desk = arg === "blank" || arg === "flex" ? null : arg;
  function frame(to, parcel, line, next) {
    frames.push({
      to,
      parcel,
      line,
      next,
      trace: [...trace],
      receipts: [...receipts],
      vouchers: [...vouchers],
      entries,
      questions,
      answer,
      response,
    });
  }
  function enter() {
    entries++;
    trace.push("enter");
    if (punch === "entry") vouchers.push("entry");
  }
  enter();
  if (!t.open.length) response = "sold out";
  else if (arg === "flex") desk = t.open[0];
  if (!response && !desk) {
    const modern = mode === "auto";
    trace.push(modern ? "input required" : "nested form");
    frame(
      "tool",
      "Pickup form",
      "The pickup field is empty. The tool finds stock and issues a desk form.",
      modern
        ? "The tool returned an input request. Who displays it?"
        : "The tool is waiting on its nested form. Who displays it?",
    );
    questions++;
    frame(
      "client",
      "Question for guest",
      modern
        ? "Michi’s interface receives the input-required result."
        : "Michi’s interface receives the question while the tool is waiting.",
      "Who knows the guest’s preferred pickup?",
    );
    const action = t.reply || "accept";
    trace.push("guest " + action);
    answer = action === "accept" ? t.want : action;
    frame(
      "guest",
      "Guest reply",
      action === "accept"
        ? "“" + t.want + ", please.” The guest submits the pickup choice."
        : action === "decline"
          ? "The guest selects Decline. They explicitly refuse the form."
          : "The guest closes the form. No choice was submitted.",
      modern
        ? "Who attaches this reply to a retried tool call?"
        : "Who carries this reply back to the waiting tool?",
    );
    frame(
      "client",
      modern ? "Retry with input" : "Nested reply",
      modern
        ? "Michi attaches the keyed form reply to the original call and sends it again."
        : "Michi returns the answer to the tool that is already running.",
      "Who checks the returned form and the available desks?",
    );
    if (modern) enter();
    trace.push("answer " + action);
    if (punch === "answer") vouchers.push("answer");
    if (action === "accept") desk = t.want;
    else response = action;
  }
  if (!response && !t.open.includes(desk)) response = "unavailable";
  if (!response) {
    response = "reserved " + desk;
    receipts.push(desk);
    trace.push("reserve " + desk);
    if (punch === "commit") vouchers.push("commit");
  }
  const resultText =
    response === "sold out"
      ? "The stock check finds both desks empty. The tool closes the order as sold out."
      : response === "unavailable"
        ? "The requested " +
          desk +
          " desk is closed. The tool reports that pickup is unavailable."
        : response === "decline"
          ? "The tool records the explicit refusal and closes the order."
          : response === "cancel"
            ? "The tool records the dismissed form and leaves the order unfilled."
            : "The tool reserves one fox mask for " + desk + ".";
  frame(
    "tool",
    "Tool result",
    resultText,
    "Which record can Koko open to verify whether a mask was reserved?",
  );
  frame(
    "ledger",
    "Final receipt",
    receipts.length
      ? "Koko reads one reservation for " + desk + "."
      : "Koko reads an empty reservation book.",
    "",
  );
  return frames;
}
export function grade(t, arg, end) {
  if (arg !== argument(t)) {
    if (arg === "flex")
      return "The guest never offered to use any desk. Stock tells you what can be supplied. Only the guest can grant that choice.";
    if (arg === "blank")
      return t.flex
        ? "The guest already allowed any open desk. Pass that information along and save the extra question."
        : "The guest already named " +
            t.named +
            ". Keep that value when the harness builds the call.";
    if (t.named)
      return (
        "The call changed the named pickup from " +
        t.named +
        " to " +
        arg +
        ". Carry the guest’s original choice."
      );
    if (t.flex)
      return "The guest left the choice to the counter. Encode that flexibility so the tool can use stock.";
    return end.response === "reserved " + t.want && !t.reply
      ? "A lucky guess matched this guest. A second guest can say the same words and want the other desk. Leave the missing field open."
      : "The call supplied a preference the guest never gave. Reopen the ticket and let the evidence determine the pickup.";
  }
  return "";
}
export function audit(punch) {
  return ["legacy", "auto"].flatMap((mode) =>
    tickets.map((t) => {
      const end = simulate(t, argument(t), mode, punch).at(-1);
      return {
        id: t.id,
        mode,
        entries: end.entries,
        questions: end.questions,
        reservations: end.receipts.length,
        vouchers: end.vouchers.length,
        balanced: end.receipts.length === end.vouchers.length,
        response: end.response,
      };
    }),
  );
}
