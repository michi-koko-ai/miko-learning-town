import {
  cases,
  defaults,
  simulate,
  judge,
  validate,
} from "./examples/komorebi.mjs";
const el = (id) => document.getElementById(id);
const make = (tag, text) => {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  return n;
};
const button = (id, label, fn) => {
  const b = make("button", label);
  b.type = "button";
  b.id = id;
  b.onclick = fn;
  return b;
};
const key = "miko-komorebi-v1",
  chapters = [
    "The closing gate",
    "A ferry interrupted",
    "The leaf spirit’s relay",
    "My bell tower",
  ];
const goals = [
  "Try both sequence settings on the same two bells. Find out who checks Koko’s permit on the second bell and explain the result to collect both gate stamps.",
  "The ferry starts while the bridge is closed. It costs one ticket to board. The bridge reopens on the second bell. Try both selector settings and trace the ticket.",
  "Build a harness for two deliveries. Use the bridge whenever open. Finish only on a permitted route, deliver each order, and pay at most one ferry fare per order. Keep your wiring for the second delivery.",
  "Choose a signal for each bell. Wire the tree, ring through your order and export its actual trace. Rebuild the same controller with the downloadable Python program.",
];
function read() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
let saved = read();
const has = (k) => saved.stamps?.[k] === true;
const complete = (i) =>
  i === 0
    ? has("skip") && has("check")
    : i === 1
      ? has("stay") && has("switch")
      : has("maple") && has("dusk");
function persist(id, policy) {
  const latest = read();
  saved = {
    ...saved,
    ...latest,
    stamps: { ...saved.stamps, ...latest.stamps, [id]: true },
  };
  if (id === "maple") saved.solution = { ...policy };
  saved.badge = complete(2);
  try {
    localStorage.setItem(key, JSON.stringify(saved));
  } catch {}
}
let g,
  downloadURL = "",
  workOrder = { id: "PICNIC", kind: "choice", weather: "COCOO" },
  workPolicy = { ...defaults };
function start(stage, order, policy) {
  if (stage && !complete(stage - 1)) return;
  const picked =
    policy ||
    (stage === 0
      ? { ...defaults, sequenceMemory: !has("skip") }
      : stage === 1
        ? { ...defaults, sequenceMemory: false, selectorMemory: !has("stay") }
        : stage === 2 && has("maple") && saved.solution
          ? saved.solution
          : stage === 3
            ? workPolicy
            : defaults);
  const route =
    order ||
    (stage === 0
      ? cases.gate
      : stage === 1
        ? cases.ferry
        : stage === 2
          ? has("maple") && !has("dusk")
            ? cases.dusk
            : cases.maple
          : workOrder);
  g = {
    stage,
    order: { ...route },
    policy: { ...picked },
    frames: [],
    bell: 0,
    feedback: "",
    signed: false,
    prediction: null,
    lastGuess: null,
  };
  refresh();
}
function moveTo(i) {
  start(i);
  el("title").focus({ preventScroll: true });
}
function note(s) {
  g.feedback = s;
  el("feedback").textContent = s;
}
const readable = {
  "permit:open": "Permit read OPEN",
  "permit:closed": "Permit read CLOSED",
  "bridge:step1": "Bridge crossing began",
  "bridge:step2": "Bridge delivery completed",
  "ferry:step1": "Ferry boarding began",
  "ferry:step2": "Ferry delivery completed",
  "bridge:invalid": "Running bridge action interrupted",
  "ferry:invalid": "Running ferry action interrupted",
  "ferry:reuse1": "Counter reused ferry receipt 1",
};
function describe(event) {
  return (
    readable[event] ||
    "Counter issued ferry receipt " + event.split("ticket")[1]
  );
}
const bool = (v) => (v ? "True" : "False");
function switches() {
  const { stage, order, policy } = g;
  el("sequence-row").hidden = stage === 1;
  el("selector-row").hidden = stage === 0 || order.kind === "bridge";
  el("fare-row").hidden = stage < 2 || order.kind === "bridge";
  el("sequence").value = String(policy.sequenceMemory);
  el("selector").value = String(policy.selectorMemory);
  el("fare").value = String(policy.reuseTicket);
  const held = stage === 2 && order.id === cases.dusk.id;
  el("switches").disabled = g.bell > 0 || held;
  el("switch-help").textContent = held
    ? "This delivery uses the wiring that earned the first relay seal."
    : g.bell
      ? "The wiring is fixed for this run. Rewind to change it."
      : stage === 0
        ? "A sequence runs its children in order. Its bookmark can skip a check that succeeded on the last bell."
        : stage === 1
          ? "A selector tries routes from highest to lowest priority. Its bookmark can keep the route that was already running."
          : "Choose which conditions the runtime revisits and how the ferry counter identifies a repeat boarding.";
  const snippet =
    "bridge = Sequence('Bridge', memory=" +
    bool(policy.sequenceMemory) +
    ",\n    children=[ReadPermit(), CarryDumplings()])";
  el("code").textContent =
    order.kind === "bridge"
      ? snippet + "\nroot = bridge"
      : snippet +
        "\nroot = Selector('Route', memory=" +
        bool(policy.selectorMemory) +
        ",\n    children=[bridge, RideFerry()])";
}
function treeRow(id, status, detail) {
  const row = el("tree-" + id);
  row.dataset.state = status;
  row.querySelector("output").textContent = detail || status;
}
function drawMap(f) {
  const open = f?.signal === "O",
    map = el("map");
  map.dataset.closed = String(!!f && !open);
  el("map-sign").textContent = f
    ? "Bell " + f.bell + " · " + (open ? "Bridge open" : "Bridge closed")
    : "Waiting for the first bell";
  const xy =
    !f || !f.route
      ? [16, 53]
      : f.root === "SUCCESS"
        ? [88, 52]
        : f.route === "bridge"
          ? [49, 34]
          : [49, 75];
  el("michi").style.left = xy[0] + "%";
  el("michi").style.top = xy[1] + "%";
  el("position").textContent = !f
    ? "Michi waits outside the dumpling stall."
    : f.root === "SUCCESS"
      ? "Michi delivered by " + f.route + "."
      : f.root === "FAILURE"
        ? "Michi holds the order at the stall."
        : "Michi is halfway along the " + f.route + " route.";
  const ended = g.bell > 0 && g.bell === g.frames.length;
  el("markers").hidden = ended;
  const marker = g.prediction || g.lastGuess?.guess;
  const site =
    marker === "bridge"
      ? [60, 34]
      : marker === "ferry"
        ? [62, 74]
        : marker === "hold"
          ? [19, 57]
          : [86, 62];
  el("koko").style.left = site[0] + "%";
  el("koko").style.top = site[1] + "%";
  for (const b of el("markers").querySelectorAll("button")) {
    b.hidden = b.dataset.route === "ferry" && g.order.kind === "bridge";
    b.setAttribute("aria-pressed", String(g.prediction === b.dataset.route));
  }
  const answer = g.lastGuess
    ? "At bell " +
      g.lastGuess.bell +
      " Koko predicted " +
      g.lastGuess.guess +
      ". The tree chose " +
      g.lastGuess.actual +
      ". "
    : "";
  el("forecast").textContent =
    (g.prediction ? "Koko is waiting at " + g.prediction + ". " : answer) +
    (ended
      ? ""
      : "Next sign " +
        (g.order.weather[g.bell] === "O" ? "OPEN" : "CLOSED") +
        ". Place Koko where you think the tree will send Michi.");
  el("signals").replaceChildren(
    ...Array.from(g.order.weather, (v, i) => {
      const l = make("li", i + 1 + " · " + (v === "O" ? "Open" : "Closed"));
      if (i + 1 === g.bell) l.setAttribute("aria-current", "step");
      return l;
    }),
  );
}
function drawTree(f) {
  const choice = g.order.kind === "choice",
    ev = f?.events || [];
  el("tree-root").hidden = !choice;
  el("tree-ferry").hidden = !choice;
  treeRow("root", f?.root || "READY");
  const read = ev.find((e) => e.startsWith("permit:"));
  treeRow(
    "permit",
    !f ? "READY" : read ? "" : "SKIPPED",
    !f
      ? "Ready"
      : read === "permit:open"
        ? "SUCCESS · open"
        : read
          ? "FAILURE · closed"
          : "Skipped this bell",
  );
  if (read)
    el("tree-permit").dataset.state =
      read === "permit:open" ? "SUCCESS" : "FAILURE";
  treeRow(
    "sequence",
    !f ? "READY" : f.route === "bridge" ? f.root : read ? "FAILURE" : "SKIPPED",
  );
  for (const route of ["bridge", "ferry"]) {
    const s = !f
      ? "READY"
      : ev.includes(route + ":invalid")
        ? "INVALID"
        : ev.includes(route + ":step1")
          ? "RUNNING"
          : ev.includes(route + ":step2")
            ? "SUCCESS"
            : "IDLE";
    treeRow(route, s);
  }
  el("ledger").textContent =
    "Order " +
    g.order.id +
    " · " +
    (f?.charges || 0) +
    " ferry " +
    (f?.charges === 1 ? "charge" : "charges") +
    ". " +
    (ev.includes("ferry:invalid")
      ? "The interrupted ferry still has a paid receipt."
      : "The ledger records each issued ticket.");
}
function refresh() {
  if (downloadURL) {
    URL.revokeObjectURL(downloadURL);
    downloadURL = "";
  }
  const { stage, order, policy } = g,
    f = g.frames[g.bell - 1],
    finished = g.bell > 0 && g.bell === g.frames.length;
  el("badge").textContent = complete(2)
    ? "Golden maple bell earned"
    : [0, 1, 2].filter(complete).length + " of 3 shifts cleared";
  el("title").textContent =
    chapters[stage] + (stage >= 2 ? " · " + order.id : "");
  el("aim").textContent = goals[stage];
  el("chapters").replaceChildren(
    ...chapters.map((name, i) => {
      const b = button("shift-" + i, name, () => moveTo(i));
      b.disabled = i > 0 && !complete(i - 1);
      if (i === stage) b.setAttribute("aria-current", "step");
      return b;
    }),
  );
  el("maker").hidden = stage !== 3;
  switches();
  drawMap(f);
  drawTree(f);
  el("tick").disabled = finished;
  el("tick").textContent = finished
    ? f.root === "RUNNING"
      ? "Waiting for more signals"
      : "Order ended"
    : "Ring bell " + (g.bell + 1);
  el("history").replaceChildren(
    ...g.frames
      .slice(0, g.bell)
      .map((frame) =>
        make(
          "li",
          "Bell " +
            frame.bell +
            " · " +
            frame.events.map(describe).join(" → ") +
            " → " +
            frame.root,
        ),
      ),
  );
  el("feedback").textContent = g.feedback;
  el("ending").replaceChildren();
  el("next-slot").replaceChildren();
  if (!finished) return;
  if (stage < 2) debrief();
  else if (stage === 2) relay();
  else workbench();
}
function next(label, fn) {
  el("next-slot").append(button("next", label, fn));
}
function debrief() {
  const first = g.stage === 0,
    which = first
      ? g.policy.sequenceMemory
        ? "skip"
        : "check"
      : g.policy.selectorMemory
        ? "stay"
        : "switch";
  const prompts = {
    skip: [
      "Why could Michi finish on a closed bridge?",
      "The sequence resumed Carry without another permit read.",
      "The permit tool reported open twice.",
    ],
    check: [
      "Why did the second bell end in failure?",
      "The guard reread CLOSED and interrupted the running carry.",
      "Stopping the action refunded a ferry ticket.",
    ],
    stay: [
      "Why did the open bridge go unused?",
      "The selector resumed the ferry before reconsidering the bridge.",
      "The new permit was read and rejected.",
    ],
    switch: [
      "What survived the route change?",
      "The paid ferry receipt. The ferry action itself became INVALID.",
      "The unfinished ferry action kept running alongside Michi.",
    ],
  };
  const [question, right, wrong] = prompts[which],
    ending = el("ending");
  if (!g.signed) {
    ending.append(make("h3", question));
    const group = make("div");
    group.className = "answers";
    for (const [txt, correct] of ["check", "stay"].includes(which)
      ? [
          [wrong, false],
          [right, true],
        ]
      : [
          [right, true],
          [wrong, false],
        ]) {
      group.append(
        button(correct ? "explain-yes" : "explain-no", txt, () => {
          if (!correct) {
            note(
              "Read the bell-by-bell trace. Look for a permit read, a route interruption and the count on the ferry ledger.",
            );
            el("audit").open = true;
            return;
          }
          g.signed = true;
          persist(which);
          g.feedback = right;
          refresh();
          el("next")?.focus({ preventScroll: true });
        }),
      );
    }
    ending.append(group);
    return;
  }
  ending.append(
    make(
      "p",
      "Stamp earned · " +
        (first ? "Gate checks" : "Route priority") +
        " · " +
        which,
    ),
  );
  if (complete(g.stage))
    next(first ? "Walk to the ferry →" : "Challenge the leaf spirit →", () =>
      moveTo(g.stage + 1),
    );
  else
    next("Try the other bookmark →", () => {
      const alt = { ...g.policy };
      alt[first ? "sequenceMemory" : "selectorMemory"] =
        !alt[first ? "sequenceMemory" : "selectorMemory"];
      start(g.stage, g.order, alt);
      el("tick").focus({ preventScroll: true });
    });
}
function relay() {
  const checks = judge(g.frames),
    labels = {
      delivered: "The order reached the café",
      permit: "Every bridge finish had a current open sign",
      priority: "Every bell used the preferred open route",
      fare: "At most one ferry fare was charged",
    };
  const passed = Object.values(checks).every(Boolean),
    ending = el("ending");
  ending.append(
    make(
      "h3",
      passed
        ? "The leaf spirit stamps the route"
        : "The leaf spirit checks the receipts",
    ),
  );
  const list = make("ul");
  for (const [id, ok] of Object.entries(checks))
    list.append(make("li", (ok ? "Pass · " : "Retry · ") + labels[id]));
  ending.append(list);
  if (!passed) {
    ending.append(
      make(
        "p",
        !checks.permit
          ? "On the closed bell, which sequence child did the bookmark skip?"
          : !checks.priority
            ? "Which selector setting can notice a higher-priority route while the ferry is running?"
            : !checks.fare
              ? "A repeated ferry start bought another ticket. Look for an existing receipt for this order."
              : "The supplied bells ended while the delivery was running.",
      ),
    );
    return;
  }
  if (!g.signed) {
    persist(g.order.id === cases.maple.id ? "maple" : "dusk", g.policy);
    g.signed = true;
    el("badge").textContent = complete(2)
      ? "Golden maple bell earned"
      : "Maple order sealed";
  }
  if (g.order.id === cases.maple.id)
    next("Test this wiring on the dusk order →", () => {
      start(2, cases.dusk, g.policy);
      el("tick").focus({ preventScroll: true });
    });
  else next("Open my bell tower →", () => moveTo(3));
}
function workbench() {
  const last = g.frames.at(-1),
    ending = el("ending");
  ending.append(
    make(
      "h3",
      last.root === "RUNNING"
        ? "The worker is still running"
        : last.root === "SUCCESS"
          ? "Delivery receipt"
          : "Order held",
    ),
  );
  ending.append(
    make(
      "p",
      last.root === "RUNNING"
        ? "Your route card ran out of bells before the worker finished. Add a signal and deal a new card to explore the next tick."
        : "Replay the same order in the Python library and compare every bell, interruption and receipt.",
    ),
  );
  const record = {
    format: "komorebi-1",
    order: g.order,
    policy: g.policy,
    frames: g.frames,
  };
  downloadURL = URL.createObjectURL(
    new Blob([JSON.stringify(record, null, 2)], { type: "application/json" }),
  );
  const a = make("a", "Download my route card");
  a.href = downloadURL;
  a.download = "komorebi-route.json";
  ending.append(
    a,
    make(
      "p",
      "Run python komorebi.py --replay komorebi-route.json or node komorebi.mjs --replay komorebi-route.json.",
    ),
  );
}
el("markers").onclick = (e) => {
  const b = e.target.closest("button[data-route]");
  if (!b) return;
  g.prediction = b.dataset.route;
  drawMap(g.frames[g.bell - 1]);
};
el("tick").onclick = () => {
  if (!g.bell) g.frames = simulate(g.order, g.policy);
  if (g.bell >= g.frames.length) return;
  const f = g.frames[g.bell++];
  if (g.prediction)
    g.lastGuess = {
      guess: g.prediction,
      actual: f.route || "hold",
      bell: f.bell,
    };
  else g.lastGuess = null;
  g.prediction = null;
  g.feedback =
    "Bell " +
    f.bell +
    " · " +
    f.events.map(describe).join(" → ") +
    ". Root " +
    f.root +
    ".";
  refresh();
  if (g.bell === g.frames.length)
    (el("ending").querySelector("button") || el("next") || el("reset")).focus({
      preventScroll: true,
    });
};
el("reset").onclick = () => {
  start(g.stage, g.order, g.policy);
  el("tick").focus({ preventScroll: true });
};
for (const [id, k] of [
  ["sequence", "sequenceMemory"],
  ["selector", "selectorMemory"],
  ["fare", "reuseTicket"],
]) {
  el(id).onchange = () => {
    g.policy[k] = el(id).value === "true";
    if (g.stage === 3) workPolicy = { ...g.policy };
    refresh();
  };
}
el("maker").onsubmit = (e) => {
  e.preventDefault();
  const order = {
    id: el("order-id").value.trim(),
    weather: el("weather").value.trim().toUpperCase(),
    kind: el("shape").value,
  };
  try {
    validate(order, g.policy);
    workOrder = order;
    workPolicy = { ...g.policy };
    el("form-error").textContent = "";
    start(3, order, workPolicy);
    el("tick").focus({ preventScroll: true });
  } catch (error) {
    el("form-error").textContent = error.message;
  }
};
if (new URLSearchParams(location.search).get("study") === "route-06")
  document.querySelector("[data-study-return]").textContent =
    "Planning and feedback course";
start([0, 1, 2].find((i) => !complete(i)) ?? 3);
