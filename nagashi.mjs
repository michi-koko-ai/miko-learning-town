import {
  names,
  sockets,
  wiring,
  compile,
  kitchen,
  availability,
  move,
  simulate,
  trace,
  work,
} from "./examples/nagashi.mjs";
const stages = [
  {
    title: "Read the first ticket",
    brief:
      "Michi needs this diner’s topping. Try Pick topping before the ticket arrives, then run Read ticket and pass its reply into the topping tool.",
    options: { short: true, workers: 1 },
    goal: "topped",
  },
  {
    title: "Connect the bamboo channels",
    brief:
      "Help Koko write a plan. Choose a result slip, then its input socket, or drag the slip onto the socket. Connect four real arguments and test a shiso order.",
    options: {},
    goal: "wired",
  },
  {
    title: "Beat the festival bell",
    brief:
      "Serve a plum bowl by bell 6. Two cooks can work at once. Start independent tools before advancing time. The bowl needs both cold noodles and a confirmed topping.",
    options: {},
    limit: 6,
    goal: "served",
  },
  {
    title: "Catch the arriving scroll",
    brief:
      "The planner sends one call per bell. Start reading the ticket at bell 0. Look for the next call while the first cook is busy. Serve by bell 7.",
    options: { mode: "stream" },
    limit: 7,
    goal: "served",
  },
  {
    title: "The broth spirit’s empty shelf",
    brief:
      "The broth spirit took the last plum. The diner’s ticket already allows yuzu. Revise the topping branch and serve by bell 7. Keep the rinsed and chilled noodles.",
    options: { stock: "empty", guest: "approved" },
    limit: 7,
    goal: "served",
  },
  {
    title: "The diner decides",
    brief:
      "A different diner ordered shiso and gave no permission for a substitute. Handle the failed lookup, ask the diner and honor the reply before a bowl leaves the counter.",
    options: { stock: "empty", flavour: "shiso", guest: "decline" },
    goal: "handed back",
  },
];
const $ = (id) => document.getElementById(id),
  key = "miko-nagashi-v1",
  ids = Object.keys(names),
  toolNames = ids.slice(0, 5);
let step = 0,
  commands = [],
  wires = {},
  wired = false,
  chosenWire = null,
  chosenJob = null,
  badge = false,
  replay = false;
let studio = {
  workers: 2,
  mode: "stream",
  stock: "full",
  guest: "approved",
  flavour: "plum",
  rinseTicks: 3,
};
try {
  const p = JSON.parse(localStorage.getItem(key));
  if (p && Number.isInteger(p.step) && p.step >= 0 && p.step <= stages.length) {
    step = p.step;
    badge = step === stages.length;
    const s = kitchen(stages[step]?.options ?? studio);
    if (step !== stages.length && Array.isArray(p.commands))
      for (const cmd of p.commands.slice(0, 100)) {
        if (!move(s, cmd).ok) break;
        commands.push(cmd);
      }
    for (const sock of sockets)
      if (toolNames.includes(p.wires?.[sock.key]))
        wires[sock.key] = p.wires[sock.key];
    if (p.wired) {
      try {
        compile(wires);
        wired = true;
      } catch {}
    }
  }
} catch {}
function save() {
  if (replay || (step === stages.length && commands.length)) return;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ step, commands, wires, wired, badge }),
    );
  } catch {}
}
function live() {
  const s = kitchen(stages[step]?.options ?? studio);
  for (const cmd of commands) move(s, cmd);
  return s;
}
const btn = (cmd, title, style = "") =>
  '<button type="button" class="' +
  style +
  '" data-cmd="' +
  cmd +
  '">' +
  title +
  "</button>";
function result(out) {
  if (!out) return "waiting";
  switch (out.kind) {
    case "order":
      return (
        out.order +
        " wants " +
        out.wanted +
        " · " +
        (out.permitsYuzu ? "yuzu allowed" : "ask before substitution")
      );
    case "rinsed noodles":
    case "cold noodles":
      return out.batch + " · " + out.kind;
    case "topping":
      return out.order + " · " + out.flavour + " topping";
    case "bowl":
      return out.order + " · " + out.batch + " · " + out.flavour + " bowl";
    case "sold out":
      return out.wanted + " sold out · " + out.available + " available";
    case "reply":
      return out.approved ? "Diner accepts yuzu" : "Diner declines yuzu";
  }
}
function diagram(s) {
  const tag = (id) =>
    s.nodes[id].release > s.time
      ? "<b>Folded call</b>"
      : '<b class="' + s.nodes[id].status + '">' + names[id] + "</b>";
  const row = (arr) =>
    "<p>" + arr.map(tag).join(' <span aria-hidden="true">→</span> ') + "</p>";
  if (s.config.short)
    return (
      '<div class="graph" aria-label="Tool dependency diagram">' +
      row(["ticket", "garnish"]) +
      "</div>"
    );
  const more = s.revised
    ? "<p>Sold-out observation → revise</p>" +
      row(
        s.nodes.ask
          ? ["ticket", "ask", "backup", "serve"]
          : ["ticket", "backup", "serve"],
      )
    : "";
  return (
    '<div class="graph" aria-label="Tool dependency diagram">' +
    row(s.revised ? ["ticket", "garnish"] : ["ticket", "garnish", "serve"]) +
    row(["rinse", "chill", "serve"]) +
    more +
    "</div>"
  );
}
function timeline(s) {
  const horizon = Math.max(
    s.time,
    ...Object.values(s.nodes).map((n) => n.end ?? 0),
    1,
  );
  return (
    '<ul class="timeline" aria-label="Execution timeline">' +
    trace(s)
      .map(
        (t) =>
          "<li><span>" +
          names[t.id] +
          '</span><span class="track"><span class="bar ' +
          (t.worker === 1 ? "koko" : "") +
          '" style="left:' +
          (t.start / horizon) * 100 +
          "%;width:" +
          ((t.end - t.start) / horizon) * 100 +
          '%" title="' +
          names[t.id] +
          " from " +
          t.start +
          " to " +
          t.end +
          '">' +
          t.start +
          "–" +
          t.end +
          "</span></span></li>",
      )
      .join("") +
    "</ul>"
  );
}
function log(s) {
  return (
    '<details class="ledger"><summary>Open the runtime record · ' +
    s.log.length +
    " events</summary><ol>" +
    s.log
      .map(
        (e) =>
          "<li>Bell " +
          e.time +
          " · " +
          names[e.id] +
          " · " +
          (e.event === "start"
            ? "started on " +
              (e.worker === 0 ? "Michi" : "Koko") +
              (Object.keys(e.refs).length
                ? " with " +
                  Object.entries(e.refs)
                    .map(([k, v]) => k + " = $" + v)
                    .join(", ")
                : "")
            : e.event === "replan"
              ? "changed topping source from $garnish to $backup"
              : e.out
                ? result(e.out)
                : e.event) +
          "</li>",
      )
      .join("") +
    "</ol></details>"
  );
}
function wireboard() {
  return (
    '<section class="wiring"><h3>Result slips</h3><div class="sources">' +
    toolNames
      .map(
        (id) =>
          '<button type="button" draggable="true" data-source="' +
          id +
          '" aria-pressed="' +
          (chosenWire === id) +
          '">$' +
          id +
          " · " +
          names[id] +
          "</button>",
      )
      .join("") +
    '</div><h3>Input sockets</h3><div class="sockets">' +
    sockets
      .map(
        (t) =>
          '<button class="wire" type="button" data-socket="' +
          t.key +
          '">' +
          names[t.job] +
          " needs " +
          t.type +
          "<b>" +
          (wires[t.key] ? "$" + wires[t.key] : "Empty socket") +
          "</b></button>",
      )
      .join("") +
    '</div><div class="actions">' +
    btn("compile", "Test the connected plan", "primary") +
    "</div></section>"
  );
}
function choices(id, title, vals, selected) {
  return (
    "<label>" +
    title +
    '<select id="' +
    id +
    '">' +
    vals
      .map(
        ([k, v]) =>
          '<option value="' +
          k +
          '"' +
          (String(k) === String(selected) ? " selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
function studioPanel() {
  const m = studio;
  return (
    '<div class="settings">' +
    choices(
      "workers",
      "Cooks",
      [
        [1, "Michi"],
        [2, "Michi and Koko"],
      ],
      m.workers,
    ) +
    choices(
      "mode",
      "Plan arrives",
      [
        ["ready", "All at bell 0"],
        ["stream", "One call per bell"],
        ["batch", "Wait for full scroll"],
      ],
      m.mode,
    ) +
    choices(
      "stock",
      "Topping shelf",
      [
        ["full", "Stocked"],
        ["empty", "Sold out"],
      ],
      m.stock,
    ) +
    choices(
      "guest",
      "Substitution",
      [
        ["approved", "Ticket allows yuzu"],
        ["ask", "Ask, diner agrees"],
        ["decline", "Ask, diner declines"],
      ],
      m.guest,
    ) +
    choices(
      "rinseTicks",
      "Rinse time",
      [1, 2, 3, 4, 5, 6].map((x) => [x, x + " bells"]),
      m.rinseTicks,
    ) +
    "</div>"
  );
}
function lane(s, i) {
  const n = Object.values(s.nodes).find(
    (t) => t.worker === i && t.status === "running",
  );
  return (
    '<button type="button" data-lane="' +
    i +
    '" class="lane ' +
    (i === 1 ? "koko " : "") +
    (n ? "busy" : "") +
    '"><span aria-hidden="true" class="avatar"></span><span><strong>' +
    (i === 0 ? "Michi" : "Koko") +
    "</strong><small>" +
    (n ? names[n.id] + " → bell " + n.end : "Free · send a call") +
    "</small></span></button>"
  );
}
function tasks(s) {
  return (
    '<div class="task-list">' +
    Object.values(s.nodes)
      .filter((n) => n.release <= s.time)
      .map((n) => {
        const state =
          n.status === "pending"
            ? Object.values(n.refs).every((id) => s.nodes[id].status === "done")
              ? "ready"
              : "waiting"
            : n.status;
        return (
          '<button type="button" class="chip" data-job="' +
          n.id +
          '" data-state="' +
          state +
          '" draggable="' +
          (state === "ready") +
          '" aria-pressed="' +
          (chosenJob === n.id) +
          '">' +
          names[n.id] +
          "<small>" +
          state +
          " · " +
          n.duration +
          " bell" +
          (n.duration === 1 ? "" : "s") +
          "</small></button>"
        );
      })
      .join("") +
    "</div>"
  );
}
function compare(config) {
  const runs = [
    ["One cook", simulate({ ...config, workers: 1, mode: "ready" })],
    ["Two cooks", simulate({ ...config, workers: 2, mode: "ready" })],
    ["Stream to two", simulate({ ...config, workers: 2, mode: "stream" })],
    ["Wait for scroll", simulate({ ...config, workers: 2, mode: "batch" })],
  ];
  return (
    '<section class="sheet" id="compare"><h3>Race the same order</h3><p>Four complete runs with the same tools, stock and diner. Work counts the bells spent by all cooks. Elapsed time counts the diner’s wait.</p>' +
    runs
      .map(
        ([k, s]) =>
          "<details><summary>" +
          k +
          " · " +
          s.time +
          " elapsed · " +
          work(s) +
          " work</summary>" +
          timeline(s) +
          "</details>",
      )
      .join("") +
    "</section>"
  );
}
const feedbackNode = $("note");
function announce(message, selector) {
  const anchor =
    document.querySelector(selector) ||
    document.querySelector("#board .chime, #board .wiring .actions");
  if (anchor) anchor.after(feedbackNode);
  feedbackNode.textContent = message;
}
function draw(note = "", focus = false) {
  const stage = stages[step],
    s = live(),
    sandbox = !stage;
  $("chapter").textContent = sandbox
    ? "After hours · Wind Chime Apron earned"
    : "Kitchen floor " + (step + 1) + " of " + stages.length;
  $("title").textContent = stage?.title ?? "Run the summer kitchen";
  $("brief").textContent =
    stage?.brief ??
    "Change the crew, scroll timing, rinse duration or diner’s permission. Dispatch the tools yourself or run the kitchen policy and inspect its timeline.";
  let finish = "";
  if (step === 1) {
    $("board").innerHTML = wireboard();
    if (wired) {
      const served = simulate({ flavour: "shiso" }, wires);
      finish =
        '<div class="result"><b>Connected plan served ' +
        result(served.receipt) +
        "</b>" +
        diagram(served) +
        timeline(served) +
        "</div>" +
        btn("next", "Open the festival shift →", "primary");
    }
  } else {
    const waiting =
      s.nodes.garnish.status === "failed" && !s.revised && !s.outcome;
    const visible = Object.values(s.nodes).filter((n) => n.release <= s.time);
    const outputs = visible
      .filter((n) => n.out)
      .map((n) => "<li><code>$" + n.id + "</code> → " + result(n.out) + "</li>")
      .join("");
    $("board").innerHTML =
      (sandbox ? studioPanel() : "") +
      '<div class="stats"><span>Water clock <b>Bell ' +
      s.time +
      "</b></span><span>Tool calls sent <b>" +
      s.log.filter((e) => e.event === "start").length +
      "</b></span><span>Plan received <b>" +
      visible.length +
      " / " +
      Object.keys(s.nodes).length +
      "</b></span></div>" +
      '<div class="lanes" aria-label="Kitchen executors">' +
      Array.from({ length: s.config.workers }, (_, i) => lane(s, i)).join("") +
      "</div><h3>Dispatch a tool</h3><p>Tap a call to select it, then tap a free cook. You can also drag a ready call onto a cook. Ring the bell to move time.</p>" +
      tasks(s) +
      '<div class="actions chime">' +
      (!s.outcome ? btn("tick", "Ring one bell", "primary") : "") +
      btn("reset", "Rewind shift") +
      (sandbox ? btn("auto", "Run the kitchen policy") : "") +
      "</div>" +
      (waiting
        ? '<section class="sheet error"><h3>Broth spirit · revise the plan</h3><p>' +
          result(s.nodes.garnish.out) +
          ". " +
          result(s.nodes.ticket.out) +
          '. The cold noodles can still be used.</p><div class="actions">' +
          btn("switch", "Use the ticket’s permission") +
          btn("ask-diner", "Ask the diner about yuzu") +
          "</div></section>"
        : "") +
      '<div class="sheet"><b>Follow the replies</b>' +
      diagram(s) +
      (outputs
        ? "<ul>" + outputs + "</ul>"
        : "<p>The runtime has no replies yet.</p>") +
      "</div>" +
      log(s);
    if (s.outcome) {
      const ontime = !stage?.limit || s.time <= stage.limit,
        good = sandbox || (s.outcome === stage.goal && ontime);
      finish =
        '<div class="result"><b>' +
        (s.outcome === "served"
          ? "Bowl receipt · " + result(s.receipt)
          : s.outcome === "topped"
            ? "Topping confirmed · " + result(s.nodes.garnish.out)
            : "Diner declined · no bowl served") +
        "</b>Finished at bell " +
        s.time +
        " · " +
        work(s) +
        " bells of tool work." +
        timeline(s) +
        "</div>";
      if (!sandbox)
        finish += good
          ? btn(
              "next",
              step === 5
                ? "Collect the Wind Chime Apron →"
                : "Next kitchen floor →",
              "primary",
            )
          : '<p class="error">The order took ' +
            s.time +
            " bells. Rewind and overlap the two independent calls to reach the " +
            stage.limit +
            "-bell target.</p>";
    }
    if (sandbox || (step === 3 && s.outcome)) finish += compare(s.config);
    if (sandbox) finish += btn("again", "Play the six floors again");
  }
  $("finish").innerHTML = finish;
  announce(
    note,
    s.outcome ? "#finish .result" : "#board .chime, #board .wiring .actions",
  );
  if (focus) {
    $("title").focus({ preventScroll: true });
    $("counter").scrollIntoView({ block: "start" });
  }
}
function keep(cmd) {
  const s = live(),
    reply = move(s, cmd);
  if (reply.ok) {
    commands.push(cmd);
    chosenJob = null;
    if (step < stages.length) save();
    draw(reply.note);
    restoreFocus(cmd);
  } else
    announce(
      reply.note,
      cmd === "switch" || cmd === "ask-diner"
        ? "#board .error .actions"
        : "#board .chime",
    );
}
function restoreFocus(cmd) {
  const selector = document.querySelector('#finish [data-cmd="next"]')
    ? '#finish [data-cmd="next"]'
    : cmd === "tick"
      ? '[data-cmd="tick"]'
      : '[data-job][data-state="ready"], [data-cmd="tick"]';
  document.querySelector(selector)?.focus({ preventScroll: true });
}
function place(socket) {
  if (!chosenWire) {
    $("note").textContent = "Pick a result slip first.";
    return;
  }
  wires[socket] = chosenWire;
  chosenWire = null;
  wired = false;
  save();
  draw("A result reference was connected.");
  document
    .querySelector('[data-socket="' + socket + '"]')
    .focus({ preventScroll: true });
}
$("counter").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.source) {
    chosenWire = b.dataset.source;
    draw("Choose the input socket for $" + chosenWire + ".");
    document
      .querySelector('[data-source="' + chosenWire + '"]')
      .focus({ preventScroll: true });
    return;
  }
  if (b.dataset.socket) {
    place(b.dataset.socket);
    return;
  }
  if (b.dataset.job) {
    const id = b.dataset.job,
      s = live(),
      reason = availability(s, id);
    if (reason) {
      chosenJob = null;
      draw(
        s.nodes[id].out ? "Tool reply · " + result(s.nodes[id].out) : reason,
      );
    } else {
      chosenJob = id;
      draw("Send " + names[id] + " to a free cook.");
    }
    document
      .querySelector('[data-job="' + id + '"]')
      .focus({ preventScroll: true });
    return;
  }
  if (b.dataset.lane !== undefined) {
    if (!chosenJob) {
      $("note").textContent = "Select a ready tool first.";
      return;
    }
    keep("start:" + chosenJob + ":" + b.dataset.lane);
    return;
  }
  const cmd = b.dataset.cmd;
  if (cmd === "next") {
    step++;
    commands = [];
    chosenJob = null;
    chosenWire = null;
    if (step === stages.length) {
      badge = true;
      replay = false;
    }
    save();
    draw("", true);
  } else if (cmd === "compile") {
    try {
      compile(wires);
      wired = true;
      save();
      draw("Every argument received the requested kind of result.");
      document.querySelector("[data-cmd=next]").focus({ preventScroll: true });
    } catch (err) {
      $("note").textContent = err.message;
    }
  } else if (cmd === "reset") {
    commands = [];
    chosenJob = null;
    save();
    draw("The shift is ready to replay.", true);
  } else if (cmd === "again") {
    replay = true;
    step = 0;
    commands = [];
    wires = {};
    wired = false;
    chosenJob = null;
    draw("", true);
  } else if (cmd === "auto") {
    const run = simulate(studio);
    commands = [];
    for (let t = 0; t <= run.time; t++) {
      for (const e of run.log.filter((x) => x.time === t)) {
        if (e.event === "start")
          commands.push("start:" + e.id + ":" + e.worker);
        if (e.event === "replan")
          commands.push(e.consent === "ask" ? "ask-diner" : "switch");
      }
      if (t < run.time) commands.push("tick");
    }
    chosenJob = null;
    draw("Policy finished. Inspect the recorded starts and replies.");
  } else if (cmd === "tick") {
    const s = live();
    if (
      !Object.values(s.nodes).some(
        (n) => n.status === "running" || n.release > s.time,
      )
    ) {
      $("note").textContent =
        "Dispatch a ready call or revise the plan before ringing again.";
      return;
    }
    keep(cmd);
  } else if (cmd === "switch" || cmd === "ask-diner") keep(cmd);
});
$("counter").addEventListener("dragstart", (e) => {
  const b = e.target.closest("[data-job],[data-source]");
  if (b)
    e.dataTransfer.setData(
      "text/plain",
      b.dataset.source ? "wire:" + b.dataset.source : "job:" + b.dataset.job,
    );
});
$("counter").addEventListener("dragover", (e) => {
  if (e.target.closest("[data-socket],[data-lane]")) e.preventDefault();
});
$("counter").addEventListener("drop", (e) => {
  const b = e.target.closest("[data-socket],[data-lane]");
  if (!b) return;
  e.preventDefault();
  const [kind, id] = e.dataTransfer.getData("text/plain").split(":");
  if (kind === "wire" && toolNames.includes(id) && b.dataset.socket) {
    chosenWire = id;
    place(b.dataset.socket);
  }
  if (kind === "job" && ids.includes(id) && b.dataset.lane !== undefined)
    keep("start:" + id + ":" + b.dataset.lane);
});
$("board").addEventListener("change", (e) => {
  if (!e.target.closest(".settings")) return;
  const id = e.target.id;
  studio = {
    ...studio,
    [id]: ["workers", "rinseTicks"].includes(id)
      ? Number(e.target.value)
      : e.target.value,
  };
  commands = [];
  chosenJob = null;
  draw("Fresh ticket. The comparisons use your new settings.");
  $(id).focus({ preventScroll: true });
});
draw();
