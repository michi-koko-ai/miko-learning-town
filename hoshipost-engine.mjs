export const guests = ["Michi", "Koko"];
export const ticket = (name) => "ticket-" + name;
export const other = (name) => guests.find((v) => v !== name);
export const board = (d) => ({
  available: Number(!d.owner),
  owner: d.owner,
  receipt: d.receipt,
  ribbon: d.ribbon,
});
export function counter() {
  return {
    awake: true,
    ribbon: "blue",
    inbox: [],
    owner: "",
    id: "",
    ink: false,
    receipt: "",
    events: [],
  };
}
// Each turn runs to a visible boundary. The stamp handler holds the lantern
// before its first await. Accepted and completed remain separate history events.
function finish(d) {
  if (!d.owner || !d.ink || d.receipt) return d;
  return {
    ...d,
    receipt: "STAR-1/" + d.owner,
    events: [...d.events, "Completed/" + d.id],
  };
}
function handle(d, signal) {
  return signal === "ink"
    ? finish({ ...d, ink: true })
    : { ...d, ribbon: signal };
}
export function interact(d, kind, arg = "", id = "") {
  const result = (desk, code, text) => ({ desk, code, text });
  if (kind === "sleep")
    return result(
      { ...d, awake: false },
      "asleep",
      "Michi closes the worker’s shutters. The service stays open.",
    );
  if (kind === "wake") {
    const next = d.inbox.reduce(handle, { ...d, awake: true, inbox: [] });
    return result(next, "awake", "The worker handled the waiting signals.");
  }
  if (kind === "query")
    return d.awake
      ? result(
          d,
          "observed",
          "Board read. " +
            d.ribbon +
            " ribbon · " +
            Number(!d.owner) +
            " free · " +
            (d.owner ? "held by " + d.owner : "no holder") +
            " · " +
            (d.receipt || "no printed receipt") +
            ".",
        )
      : result(
          d,
          "waiting",
          "The query needs a worker to answer. This desk has no fresh observation.",
        );
  if (kind === "signal" && ["blue", "coral", "ink"].includes(arg)) {
    const name = arg === "ink" ? "deliver_ink" : "hang_ribbon";
    const accepted = { ...d, events: [...d.events, "Signal/" + name] };
    const next = d.awake
      ? handle(accepted, arg)
      : { ...accepted, inbox: [...accepted.inbox, arg] };
    return result(
      next,
      "recorded",
      "The service recorded " +
        name +
        ". The sender receives an acknowledgement without a handler result.",
    );
  }
  if (kind === "update" && guests.includes(arg) && id) {
    if (d.id === id)
      return result(
        d,
        d.receipt ? "recovered" : "pending",
        d.receipt
          ? "Same run and update ID. Retrieved " + d.receipt + "."
          : "This update is already accepted. Its result is pending.",
      );
    if (!d.awake)
      return result(
        d,
        "waiting",
        "A worker must validate this request. Wake the worker and submit it in this turn-based model.",
      );
    if (d.owner)
      return result(
        d,
        "rejected",
        "The validator rejected " + id + " because the last lantern is held.",
      );
    const next = finish({
      ...d,
      owner: arg,
      id,
      events: [...d.events, "Accepted/" + id],
    });
    return result(
      next,
      next.receipt ? "completed" : "accepted",
      next.receipt
        ? "The ink was ready. Returned " + next.receipt + "."
        : "Accepted " + id + ". Its handler is waiting for ink.",
    );
  }
  return result(
    d,
    "invalid",
    "Choose one of the messages offered at this window.",
  );
}
export function start() {
  return {
    stage: "peek",
    desk: counter(),
    first: "",
    message: "Koko wants to know whether one star lantern is still free.",
  };
}
export function play(s, a, v) {
  const say = (message) => ({ ...s, message });
  const go = (stage, message, patch = {}) => ({
    ...s,
    ...patch,
    stage,
    message,
  });
  const run = (kind, arg, id) => interact(s.desk, kind, arg, id);
  const act = (stage, r) => go(stage, r.text, { desk: r.desk });
  if (a === "restart" && s.stage === "won") return start();
  switch (s.stage) {
    case "peek":
      if (a === "query") return act("nap", run("query"));
      return say(
        "A peek reads the board immediately and leaves its stock and message history untouched.",
      );
    case "nap":
      if (a === "sleep") return act("send", run("sleep"));
      break;
    case "send":
      if (a === "query") return act("send", run("query"));
      if (a === "signal") return act("read-ack", run("signal", "coral"));
      break;
    case "read-ack":
      if (a === "claim-evidence")
        return v === "recorded"
          ? go(
              "wake",
              "First ribbon earned. The service can acknowledge a signal while its worker sleeps.",
            )
          : say(
              "Read the worker’s shutter and the service ledger. The handler has not run yet.",
            );
      break;
    case "wake":
      if (a === "wake") return act("view-ribbon", run("wake"));
      break;
    case "view-ribbon":
      if (a === "query") return act("choose", run("query"));
      break;
    case "choose":
      if (a === "first" && guests.includes(v))
        return go(
          "reserve",
          v +
            " steps up first. Hold the last lantern and get a result when the ink arrives.",
          { first: v },
        );
      break;
    case "reserve":
      if (a === "query") return act("reserve", run("query"));
      if (a === "signal")
        return say(
          "The ribbon bell has no reservation result. This guest needs a tracked claim.",
        );
      if (a === "update")
        return act("pending", run("update", s.first, ticket(s.first)));
      break;
    case "pending":
      if (a === "collect")
        return say(
          "The accepted event has no printed ticket. Inspect the board while the handler waits.",
        );
      if (a === "query") return act("rival", run("query"));
      break;
    case "rival":
      if (a === "rival")
        return act(
          "rival-proof",
          run("update", other(s.first), ticket(other(s.first))),
        );
      break;
    case "rival-proof":
      if (a === "ruling")
        return v === "rejected"
          ? go(
              "ink",
              "Second ribbon earned. The rival learned the validator’s decision and the accepted claim kept its place.",
            )
          : say(
              "Compare the rival’s reply with the event ledger. A validator can refuse a request before acceptance.",
            );
      break;
    case "ink":
      if (a === "ink") return act("retry", run("signal", "ink"));
      break;
    case "retry":
      if (a === "retry" && ["same", "fresh"].includes(v)) {
        const r = run(
          "update",
          s.first,
          v === "same" ? ticket(s.first) : "new-" + s.first,
        );
        return act(r.code === "recovered" ? "proof-held" : "retry", r);
      }
      break;
    case "proof-held":
    case "proof-result":
      if (a === "event") {
        const held = s.stage === "proof-held",
          wanted = (held ? "Accepted/" : "Completed/") + ticket(s.first);
        if (v === wanted)
          return go(
            held ? "proof-result" : "won",
            held
              ? "Accepted ticket pinned. Now find the handler’s final result."
              : "The two history seals match. Koko awards you the Star Window Charm.",
          );
        return say(
          held
            ? "Find the event where the worker accepted the winning update."
            : "Find the event that closes the winning update, after ink delivery.",
        );
      }
      break;
  }
  return say("Finish the request on the counter card first.");
}
export function restore(log) {
  return Array.isArray(log)
    ? log.reduce(
        (s, row) => (Array.isArray(row) ? play(s, ...row) : s),
        start(),
      )
    : start();
}

export function practice(d, a, v) {
  if (a === "sleep" || a === "wake" || a === "query") return interact(d, a);
  if (a === "signal" && ["blue", "coral", "ink"].includes(v))
    return interact(d, "signal", v);
  if (["update", "fresh"].includes(a) && guests.includes(v))
    return interact(d, "update", v, (a === "fresh" ? "new-" : "ticket-") + v);
  return interact(d, "invalid");
}

export function readPractice(log) {
  let desk = counter(),
    queuedPair = false,
    sawBoard = false,
    quickReceipt = false;
  for (const row of log) {
    if (!Array.isArray(row)) continue;
    const [action, value] = row,
      previous = desk;
    const r = practice(desk, action, value);
    desk = r.desk;
    if (
      action === "wake" &&
      !previous.awake &&
      previous.inbox.join(",") === "coral,blue" &&
      previous.events.length === 2
    )
      queuedPair = true;
    if (
      queuedPair &&
      r.code === "observed" &&
      desk.awake &&
      desk.ribbon === "blue" &&
      !desk.owner &&
      desk.events.filter((e) => e === "Signal/hang_ribbon").length === 2
    )
      sawBoard = true;
    if (
      sawBoard &&
      r.code === "completed" &&
      previous.ink &&
      !previous.owner &&
      desk.events.length === 5
    )
      quickReceipt = true;
  }
  return { desk, queuedPair, sawBoard, quickReceipt };
}
