import {
  practiceCount,
  roles,
  ruleLabels,
  start,
  frame,
  pending,
  dispatch,
  audit,
} from "./hojicha-engine.mjs";
const el = (id) => document.getElementById(id);
const key = "miko-hojicha-windows-v1";
const specs = {
  openai: [
    "OpenAI Responses · Custom function",
    "A guest asks which tea is on their ticket. Get the answer from the café’s private order book.",
    "Return an observation to the call that requested it.",
  ],
  hosted: [
    "OpenAI Responses · Hosted web search",
    "The guest needs the public festival gate time. Decide what to do with a search the provider has completed.",
    "Find the answer and its cited notice without opening the private book.",
  ],
  google: [
    "Google Gen AI Python · Automatic function calling",
    "The café registered its read_order function with its Python SDK. Follow one chat call into the local callback.",
    "Distinguish the machine running the tool from the code driving its loop.",
  ],
  pause: [
    "Anthropic Messages · Paused turn",
    "Koko sees a server search on a paused response. The provider needs a continuation before it can finish.",
    "Keep the assistant’s paused content and tool declaration together.",
  ],
  mixed: [
    "Anthropic Messages · Mixed turn",
    "One guest needs both a private tea order and a public gate notice. Both requests arrive in a single response.",
    "Supply the client result and let the provider finish its own search.",
  ],
  double: [
    "Anthropic Messages · Repeated pause",
    "The provider pauses twice during a festival search. Koko must carry the whole conversation through the mist.",
    "Each continuation adds to the saved history. Count the pages you send.",
  ],
};
const lids = [
  "Tin seal",
  "Gate seal",
  "Apron seal",
  "Steam seal",
  "Twin bell seal",
  "Mist seal",
];
const label = {
  client_call: "Local function requested",
  local_read: "A cup with no return tag",
  sdk_call: "A callback inside the SDK",
  pause_turn: "A paused provider turn",
  hosted_done: "A completed hosted search",
  answer: "The guest’s answer",
};
const next = {
  client_call: "Who should read the order?",
  local_read: "Tie a return tag",
  sdk_call: "Follow the callback",
  pause_turn: "Pack the continuation",
  hosted_done: "Clip the festival notice",
  answer: "Finish the order",
};
const stepNames = {
  client_call: "Model request",
  local_read: "Local reading",
  sdk_call: "SDK callback",
  pause_turn: "Provider pause",
  hosted_done: "Hosted notice",
  answer: "Guest answer",
};
const escape = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const button = (action, title) =>
  '<button type="button" data-action="' +
  escape(action) +
  '">' +
  escape(title) +
  "</button>";
function select(id, title, options) {
  return (
    "<label>" +
    escape(title) +
    '<select id="' +
    id +
    '">' +
    options
      .map(
        ([v, name]) =>
          '<option value="' + escape(v) + '">' + escape(name) + "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
function quantity(n, singular, plural) {
  return n + " " + (n === 1 ? singular : plural);
}
function explainEvent(e) {
  switch (e.event) {
    case "client_call":
      return "Requested " + e.name + " for " + e.guest + " on " + e.id + ".";
    case "local_read":
      return "Read " + e.guest + "’s private tin and found " + e.value + ".";
    case "send_result":
      return "Returned " + e.value + " to " + e.id + ".";
    case "sdk_call":
      return (
        "Requested the registered Python function " +
        e.name +
        " for " +
        e.guest +
        "."
      );
    case "auto_result":
      return "Sent " + e.value + " in the SDK’s functionResponse.";
    case "pending_host":
      return "Opened server search " + e.id + ". The result is still pending.";
    case "pause_turn":
      return "Paused at " + e.id + ". The provider needs a continuation.";
    case "resume_sent":
      return (
        "Carried " +
        quantity(e.kept, "assistant page", "assistant pages") +
        " and " +
        e.tools.join(", ") +
        "."
      );
    case "hosted_done":
      return "Received the result for " + e.id + ". " + e.value;
    case "answer":
      return "Delivered the final answer. " + e.value;
  }
}
async function load() {
  const response = await fetch("examples/hojicha-traces.json");
  if (!response.ok) throw Error();
  const { orders } = await response.json(),
    practice = orders.slice(0, practiceCount),
    night = orders.slice(practiceCount);
  let stored = {};
  try {
    stored = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  let index = practice.findIndex((o) => o.id === stored.order);
  if (index < 0) index = 0;
  let actions = [],
    state = start(practice[index]),
    last,
    prior;
  const valid = new Set([...practice.map((o) => o.id), "keeper"]);
  const seals = new Set(
    (Array.isArray(stored.seals) ? stored.seals : []).filter((s) =>
      valid.has(s),
    ),
  );
  for (const a of Array.isArray(stored.actions) ? stored.actions : []) {
    if (typeof a !== "string") break;
    const r = dispatch(practice[index], state, a);
    if (!r.ok) break;
    state = r.state;
    actions.push(a);
  }
  function save() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          order: practice[index].id,
          actions,
          seals: [...seals],
        }),
      );
    } catch {
      el("save-error").hidden = false;
    }
  }
  function charm() {
    el("charms").textContent = seals.size + " / 7 seals";
  }
  function notice(text, error = false) {
    el("feedback").textContent = text;
    el("feedback").dataset.error = String(error);
  }
  function draw() {
    const o = practice[index],
      e = frame(o, state),
      kind = o.kind,
      waiting = pending(o);
    charm();
    el("orders").innerHTML = practice
      .map(
        (v, i) =>
          '<button type="button" data-order="' +
          i +
          '" aria-pressed="' +
          (i === index) +
          '">' +
          (seals.has(v.id) ? "✓ " : "") +
          (i + 1) +
          ". " +
          v.title +
          "</button>",
      )
      .join("");
    el("ticket").innerHTML =
      "<small>" +
      specs[kind][0] +
      "</small><h3>" +
      o.title +
      "</h3><p><b>Problem.</b> " +
      specs[kind][1] +
      "</p><p><b>What you’ll learn.</b> " +
      specs[kind][2] +
      "</p>";
    const publicSteps = o.trace
      .map((v, i) => ({ ...v, i }))
      .filter((v) => stepNames[v.event]);
    el("track").innerHTML = publicSteps
      .map(
        (v, i) =>
          (i ? " → " : "") +
          '<span class="stop' +
          (v.i === state.at ? " active" : "") +
          '"' +
          (v.i === state.at ? ' aria-current="step"' : "") +
          ">" +
          stepNames[v.event] +
          "</span>",
      )
      .join("");
    const travel = {
      client_call: ["to-app", "Model → café · a private function request"],
      local_read: ["to-provider", "Café → model · tag the local observation"],
      sdk_call: ["to-app", "Model → local SDK → Python function → model"],
      pause_turn: [
        "to-provider",
        "App → provider · carry the saved conversation",
      ],
      hosted_done: ["to-app", "Provider → app · an existing search result"],
      answer: ["to-app", "App → guest · the answer is ready"],
    };
    const [direction, description] = travel[e.event];
    el("transfer").textContent = description;
    const room = document.querySelector(".room");
    room.dataset.direction = direction;
    el("slip-title").textContent = label[e.event];
    el("tray-title").textContent = state.done ? "Ticket closed" : next[e.event];
    let copy, wire, controls;
    if (e.event === "client_call") {
      copy = waiting
        ? "A private lookup and an unfinished server search share this turn. The provider is waiting for your app’s lookup."
        : "The model supplied a function name and arguments. The café has the order book.";
      wire = waiting
        ? {
            stop_reason: "tool_use",
            content: [
              { type: "server_tool_use", id: waiting.id, name: "web_search" },
              {
                type: "tool_use",
                id: e.id,
                name: e.name,
                input: { guest: e.guest },
              },
            ],
          }
        : {
            type: "function_call",
            status: "completed",
            name: e.name,
            call_id: e.id,
            arguments: JSON.stringify({ guest: e.guest }),
          };
      controls =
        button("cook", "Ring Michi’s local counter") +
        button("observe", "Collect a hosted result") +
        button("serve", "Serve the guest now");
    } else if (e.event === "local_read") {
      const call = o.trace[state.at - 1];
      copy =
        "Michi has read the tea tin. Koko must return the observation to the pending call.";
      wire = { guest: e.guest, observed: e.value, request_id: call.id };
      controls =
        select("tag", "Tie the cup to", [
          [call.name, "Recipe · " + call.name],
          [call.id, "Request · " + call.id],
          ...(waiting ? [[waiting.id, "Search · " + waiting.id]] : []),
        ]) +
        button("post", "Send the tagged cup") +
        (waiting
          ? button("post:both", "Add a result for the pending search too")
          : "");
    } else if (e.event === "sdk_call") {
      copy =
        "Look inside the Python SDK while chat.send_message is running. The SDK received a model request for the Python function the café registered.";
      wire = { functionCall: { name: e.name, args: { guest: e.guest } } };
      controls =
        button("sdk", "Step through the SDK callback") +
        button("cook", "Add a second manual dispatch") +
        button("observe", "Read a provider search");
    } else if (e.event === "pause_turn") {
      copy =
        "The provider paused with a server search still pending. This is pause " +
        e.turns +
        ". Carry forward the assistant messages in order and the search declaration.";
      wire = {
        stop_reason: "pause_turn",
        content_excerpt: {
          type: "server_tool_use",
          id: e.id,
          name: "web_search",
        },
      };
      controls =
        select("history", "What travels with the next request?", [
          ["all", "Every paused page + same tools"],
          ["last", "Latest paused page + same tools"],
          ["bare", "All paused pages, empty tool list"],
        ]) +
        button("resume", "Continue the provider turn") +
        button("cook", "Run the search at the café");
    } else if (e.event === "hosted_done") {
      copy =
        "The server has returned the gate notice. Clip what it found to the guest’s ticket.";
      wire =
        kind === "hosted"
          ? {
              type: "web_search_call",
              id: e.id,
              status: "completed",
              cited_notice: e.value,
            }
          : {
              type: "web_search_tool_result",
              tool_use_id: e.id,
              notice: e.value,
            };
      controls =
        button("observe", "Use the provider’s notice") +
        button("cook", "Run another search locally");
    } else {
      copy =
        "The observations have reached the model. Koko has an answer for the guest.";
      wire = { answer: e.value };
      controls = state.done
        ? button("retry", "Rehearse this order") +
          (index < practice.length - 1
            ? button("next", "Next order →")
            : '<a href="#book">Open the night rulebook ↓</a>')
        : button("serve", "Serve the guest");
    }
    const tags = [];
    if (e.event === "client_call" || e.event === "sdk_call") {
      tags.push(["Guest", e.guest], ["Requested tool", e.name]);
      if (e.id) tags.push(["Call ticket", e.id]);
      if (waiting) tags.push(["Pending festival search", waiting.id]);
    } else if (e.event === "local_read") {
      tags.push(
        ["Cup for " + e.guest, e.value],
        ["Original call", o.trace[state.at - 1].id],
      );
    } else if (e.event === "pause_turn") {
      tags.push(["Paused pages so far", e.turns], ["Pending search", e.id]);
    } else if (e.event === "hosted_done") {
      tags.push(["Festival notice", e.value], ["Search receipt", e.id]);
    } else tags.push(["Guest ticket", e.value]);
    el("paper").innerHTML = tags
      .map(
        ([k, v]) => "<span><b>" + escape(k) + "</b> " + escape(v) + "</span>",
      )
      .join("");
    el("slip-copy").textContent = copy;
    el("wire").textContent = JSON.stringify(wire, null, 2);
    el("moves").innerHTML = '<div class="options">' + controls + "</div>";
    const entries = o.trace.slice(0, state.at + (state.done ? 1 : 0));
    el("events").innerHTML =
      "<p><b>" +
      quantity(state.local, "local read", "local reads") +
      " · " +
      quantity(state.posts, "local result returned", "local results returned") +
      " · " +
      quantity(state.hosted, "notice clipped", "notices clipped") +
      "</b></p>" +
      (entries.length
        ? "<ol>" +
          entries
            .map(
              (v) =>
                "<li><b>" +
                roles[v.owner] +
                "</b> · <code>" +
                v.event +
                "</code> " +
                escape(explainEvent(v)) +
                "</li>",
            )
            .join("") +
          "</ol>"
        : "<p>The counter has received its first slip. Each dispatched action will appear here.</p>");
  }
  function open(i) {
    index = i;
    actions = [];
    state = start(practice[i]);
    el("ledger").open = false;
    save();
    draw();
    notice("Read the incoming slip, then route it using Koko’s tray.");
  }
  el("orders").addEventListener("click", (event) => {
    const b = event.target.closest("[data-order]");
    if (b && +b.dataset.order !== index) open(+b.dataset.order);
  });
  el("moves").addEventListener("click", (event) => {
    const b = event.target.closest("[data-action]");
    if (!b) return;
    let a = b.dataset.action;
    if (a === "retry" || a === "next") {
      open(index + (a === "next" ? 1 : 0));
      el("ticket").scrollIntoView({ block: "start" });
      return;
    }
    if (a === "post") a += ":" + el("tag").value;
    if (a === "resume") a += ":" + el("history").value;
    const o = practice[index],
      r = dispatch(o, state, a);
    if (!r.ok) {
      notice(r.message, true);
      return;
    }
    actions.push(a);
    state = r.state;
    if (state.done) seals.add(o.id);
    save();
    draw();
    notice(r.message + (state.done ? " · " + lids[index] + " earned." : ""));
    el("moves").querySelector("button,select")?.focus({ preventScroll: true });
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const sign = el("transfer");
      sign.animate(
        [{ backgroundColor: "#f0ce7a" }, { backgroundColor: "#e1e8d4" }],
        { duration: 650 },
      );
    }
  });
  const defaults = {
    id: "name",
    observed: "rerun",
    history: "last",
    mixed: "both",
  };
  const captions = {
    id: "Tag a local observation",
    observed: "When another executor owns the work",
    history: "When a provider turn pauses",
    mixed: "When a server search waits beside a client call",
  };
  el("settings").innerHTML = Object.entries(ruleLabels)
    .map(([k, opts]) => select("rule-" + k, captions[k], Object.entries(opts)))
    .join("");
  for (const [k, v] of Object.entries(defaults)) el("rule-" + k).value = v;
  el("rules").addEventListener("submit", (event) => {
    event.preventDefault();
    const rule = Object.fromEntries(
      Object.keys(ruleLabels).map((k) => [k, el("rule-" + k).value]),
    );
    prior = last;
    last = audit(night, rule);
    const t = last.totals;
    if (t.served === night.length) {
      seals.add("keeper");
      save();
      charm();
    }
    el("audit").innerHTML =
      "<article><h3>" +
      t.served +
      " / " +
      night.length +
      " guests served</h3><p>" +
      t.tag +
      " rejected tags · " +
      t.owner +
      " executor mistakes · " +
      t.resume +
      " rejected continuations · " +
      t.mixed +
      " invented search results.</p>" +
      (prior
        ? "<p>Previous rulebook · " +
          prior.totals.served +
          " guests served.</p>"
        : "") +
      (t.served === night.length
        ? "<p><b>Night keeper seal earned.</b></p>"
        : "") +
      "<details><summary>Open eight outgoing trays</summary><ol>" +
      last.runs
        .map(
          (r, i) =>
            "<li><b>" +
            night[i].title +
            "</b> · " +
            escape(r.message) +
            "<br><code>" +
            r.route.map((v) => escape(v.action)).join(" → ") +
            "</code></li>",
        )
        .join("") +
      "</ol></details></article>";
  });
  // The ledger survives closing the browser between an actual read and its return.
  draw();
  notice(
    state.done
      ? lids[index] + " earned."
      : actions.length
        ? "Shift resumed. Read the next slip."
        : "Read the incoming slip, then route it using Koko’s tray.",
  );
}
load().catch(() => {
  el("ticket").innerHTML =
    '<p>We couldn’t open the recorded order book. <button type="button" id="reopen">Try again</button></p>';
  el("reopen").onclick = () => location.reload();
});
