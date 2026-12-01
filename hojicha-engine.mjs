// Recorded SDK events are evidence. The player's app owns the outgoing tray.
export const practiceCount = 6;
export const roles = {
  model: "Model",
  app: "Tea counter · app",
  sdk: "SDK in the app",
  provider: "Festival window · provider",
};
export const ruleLabels = {
  id: { exact: "Original call ID", name: "Function name" },
  observed: {
    accept: "Use the existing executor",
    rerun: "Run every tool at the counter",
  },
  history: {
    all: "Keep all paused pages and tools",
    last: "Keep only the last page and tools",
    bare: "Keep the pages, drop the tools",
  },
  mixed: {
    client: "Send only the local result",
    both: "Send a result for both windows",
  },
};
export function start(order) {
  return {
    at: order.trace[0].event === "pending_host" ? 1 : 0,
    pages: 0,
    local: 0,
    hosted: 0,
    posts: 0,
    done: false,
  };
}
export function frame(order, state) {
  return order.trace[state.at];
}
export function pending(order) {
  return order.trace[0].event === "pending_host" ? order.trace[0] : null;
}
function fail(group, message) {
  return { ok: false, group, message };
}
export function dispatch(order, state, action) {
  if (state.done) return fail("finished", "The guest already has this order.");
  const e = frame(order, state),
    sequence = order.trace,
    after = { ...state };
  let message;
  function advance(n) {
    after.at += n;
  }
  switch (e.event) {
    case "client_call": {
      if (action !== "cook")
        return fail(
          "owner",
          "The model supplied arguments. Only the café can read its order book. Carry this slip to Michi.",
        );
      const read = sequence[state.at + 1];
      after.local++;
      advance(1);
      message =
        "Michi opens " +
        read.guest +
        "’s order and finds " +
        read.value +
        ". The cup still needs its return tag.";
      break;
    }
    case "local_read": {
      const result = sequence[state.at + 1];
      if (action === "post:both")
        return fail(
          "mixed",
          "The provider’s search is pending. A second, invented result on this tray would claim the search had finished.",
        );
      if (action !== "post:" + result.id)
        return fail(
          "tag",
          "The function name identifies a recipe. The result must carry the ID of this particular request.",
        );
      after.posts++;
      advance(2);
      message =
        "Koko returns " +
        result.value +
        " on " +
        result.id +
        ". The model now has the observation.";
      break;
    }
    case "sdk_call": {
      if (action !== "sdk")
        return fail(
          "owner",
          "The Python SDK already owns this callback loop inside the app. A separate manual dispatch would run the order twice.",
        );
      const read = sequence[state.at + 1];
      after.local++;
      after.posts++;
      advance(3);
      message =
        "The SDK invoked read_order locally and sent " +
        read.value +
        " back in a functionResponse. Your app made one chat call.";
      break;
    }
    case "pause_turn": {
      if (!action.startsWith("resume:"))
        return fail(
          "owner",
          "The provider paused its own work. The café has no local search to complete.",
        );
      const mode = action.slice(7);
      if (!["all", "last", "bare"].includes(mode))
        return fail(
          "resume",
          "Choose the assistant pages and tools to carry forward.",
        );
      if (mode === "bare")
        return fail(
          "resume",
          "The paused search still needs its tool declaration. Put web_search back on the tray.",
        );
      if (mode === "last" && e.turns > 1)
        return fail(
          "resume",
          "Page one is missing. A second pause adds a page to the same conversation.",
        );
      after.pages = e.turns;
      advance(2);
      message =
        "Sent " +
        e.turns +
        " paused " +
        (e.turns === 1 ? "page" : "pages") +
        " in order with the same search tool.";
      break;
    }
    case "hosted_done": {
      if (action !== "observe")
        return fail(
          "owner",
          "The provider already returned the festival notice. Starting a local search would do extra work.",
        );
      after.hosted++;
      advance(1);
      message =
        "Koko clips the completed gate notice to the ticket. Local tool executions for this notice: zero.";
      break;
    }
    case "answer": {
      if (action !== "serve")
        return fail(
          "owner",
          "The answer is ready. Hand the completed ticket to the guest.",
        );
      after.done = true;
      message = "Order served · " + e.value;
      break;
    }
    default:
      throw Error("Unexpected service counter frame: " + e.event);
  }
  return { ok: true, state: after, message };
}
export function runOrder(order, rule) {
  let state = start(order);
  const route = [];
  while (!state.done) {
    const e = frame(order, state);
    let action;
    switch (e.event) {
      case "client_call":
        action = "cook";
        break;
      case "local_read": {
        const call = order.trace[state.at - 1];
        action =
          pending(order) && rule.mixed === "both"
            ? "post:both"
            : "post:" + (rule.id === "exact" ? call.id : call.name);
        break;
      }
      case "sdk_call":
        action = rule.observed === "accept" ? "sdk" : "cook";
        break;
      case "pause_turn":
        action = "resume:" + rule.history;
        break;
      case "hosted_done":
        action = rule.observed === "accept" ? "observe" : "cook";
        break;
      case "answer":
        action = "serve";
        break;
      default:
        throw Error("Unexpected public frame");
    }
    const result = dispatch(order, state, action);
    route.push({ event: e.event, action });
    if (!result.ok)
      return {
        id: order.id,
        served: false,
        group: result.group,
        message: result.message,
        route,
        state,
      };
    state = result.state;
  }
  return {
    id: order.id,
    served: true,
    group: "served",
    message: frame(order, state).value,
    route,
    state,
  };
}
export function audit(orders, rule) {
  const runs = orders.map((s) => runOrder(s, rule));
  const totals = { served: 0, tag: 0, owner: 0, resume: 0, mixed: 0, local: 0 };
  for (const run of runs) {
    totals[run.group]++;
    totals.local += run.state.local;
  }
  return { rule: { ...rule }, runs, totals };
}
