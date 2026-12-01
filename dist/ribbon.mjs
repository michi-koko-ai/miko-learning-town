import {
  bellCards,
  ticket,
  deliverTicket,
  initialDesk,
  restoreDesk,
  redirectDesk,
  readRun,
  firstEvidence,
} from "./ribbon-engine.mjs";
const $ = (id) => document.getElementById(id);
const elem = (tag, text = "", cls = "") => {
  const n = document.createElement(tag);
  n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
function button(label, act, id, main = false) {
  const b = elem("button", label, main ? "main" : "");
  b.type = "button";
  if (id) b.dataset.action = id;
  b.onclick = act;
  return b;
}
function facts(rows) {
  const d = elem("dl", "", "facts");
  for (const [label, value] of rows)
    d.append(elem("dt", label), elem("dd", value));
  return d;
}
function flow(labels, active = -1) {
  const box = $("diagram");
  box.replaceChildren();
  for (const [i, label] of labels.entries()) {
    if (i) box.append(elem("i", "→"));
    box.append(elem("span", label, i === active ? "lit" : ""));
  }
}
function notice(text) {
  $("message").textContent = text;
}
function focus(id) {
  const node = $(id);
  node.tabIndex = -1;
  node.focus();
}
const levels = [
  {
    name: "A change of address",
    short: "Two ribbons",
    source: "Pi · Native replay",
    problem:
      "Koko changes desks while Michi reads the old slip. Get one parcel to Maple using an ordinary dispatch tool.",
    learn:
      "Choose when a correction reaches the model. The harness can finish every call it already received in a batch.",
    example:
      "If the first reply asks only to read, steering can reach the next model call before it chooses a desk. A follow-up waits until the current work would otherwise finish.",
  },
  {
    name: "The revision seal",
    short: "Counter seal",
    source: "Pi · Native replay",
    problem:
      "The model already proposed reading and dispatching together. Protect the parcel when the bell rings early, then investigate a bell that rings after dispatch.",
    learn:
      "Compare the ticket with the live revision at the point of dispatch. A later correction cannot undo a receipt the counter already issued.",
    example:
      "The tool receives Willow r1 and finds Maple r2. Refusing that stale dispatch lets the helper read again. If R1 was issued first, it still says Willow.",
  },
  {
    name: "A bell for which turn?",
    short: "Turn tickets",
    source: "Codex · Protocol exercise",
    problem:
      "Two guests can visit the same thread. Deliver one address correction to its intended turn and protect the next guest from a delayed ribbon.",
    learn:
      "Address a Codex steering request by thread and expected active turn. Matching the current turn and matching the user’s intended job are separate checks.",
    example:
      "A note was written for turn-7. If turn-8 starts before the note arrives, turn-7 is stale. Substituting turn-8 could deliver the message to a different task.",
  },
  {
    name: "The parcel outside the page",
    short: "Rewind desk",
    source: "Claude Code · Documentation exercise",
    problem:
      "The label file has a typo. Keep Koko’s correction in the conversation, restore the tracked label, and forward the parcel already waiting at Willow.",
    learn:
      "Choose what a checkpoint restores. Inspect the file, conversation, shell-only tally and external depot independently.",
    example:
      "Restore code brings the tracked label back to Maple while preserving the conversation. The depot needs a separate forwarding request for receipt R1.",
  },
];
const pieces = {
  layout: {
    batch: "Read + dispatch together",
    split: "Read, then ask the model",
  },
  queue: { follow: "Queue a follow-up", steer: "Steer the current work" },
  gate: {
    plain: "Trust the proposed slip",
    checked: "Check its revision at dispatch",
  },
  timing: {
    reading: "While reading the slip",
    dispatched: "After R1 is issued",
  },
};
const captions = {
  layout: "What can the first model reply ask for?",
  queue: "Where does Koko put the correction?",
  gate: "What does the parcel counter check?",
  timing: "When does the new address arrive?",
};
const base = {
  layout: "batch",
  queue: "follow",
  gate: "plain",
  timing: "reading",
};
let archive, saved;
const storage = "miko-ribbon-post-v1";
try {
  saved = JSON.parse(localStorage.getItem(storage));
} catch {}
let stamps = Number.isInteger(saved?.stamps)
  ? Math.max(0, Math.min(saved.stamps, 4))
  : 0;
let level = Number.isInteger(saved?.level)
  ? Math.max(0, Math.min(saved.level, stamps, 3))
  : 0;
let early = saved?.early === true,
  card = Number.isInteger(saved?.card)
    ? Math.max(0, Math.min(saved.card, 2))
    : 0;
let free = stamps >= 2 && level === 0 && saved?.free === true,
  config = { ...base },
  prediction = null,
  run = null,
  beat = 0,
  desk = initialDesk(),
  wire = null,
  delivery = null;
for (const k of Object.keys(pieces))
  if (Object.hasOwn(pieces[k], saved?.config?.[k] ?? ""))
    config[k] = saved.config[k];
function constrain() {
  if (free) return;
  if (level === 0) {
    config.gate = "plain";
    config.timing = "reading";
  }
  if (level === 1) {
    config.layout = "batch";
    config.timing = early ? "dispatched" : "reading";
  }
}
function save() {
  try {
    localStorage.setItem(
      storage,
      JSON.stringify({
        stamps,
        level,
        free,
        early,
        card,
        config,
        prediction,
        beat,
        playing: !!run,
        desk,
      }),
    );
  } catch {}
}
function tabs() {
  $("stamp-count").textContent = stamps + " / 4 seals";
  $("levels").replaceChildren(
    ...levels.map((l, i) => {
      const b = button(
        (i < stamps ? "✿ " : "") + l.short,
        () => enter(i),
        "level-" + i,
      );
      b.disabled = i > stamps;
      if (i === level && !free) b.setAttribute("aria-current", "step");
      return b;
    }),
  );
  if (stamps >= 2)
    $("levels").append(
      button(
        "16-run practice drawer",
        () => {
          free = true;
          level = 0;
          resetRun();
          draw();
          save();
          focus("name");
        },
        "drawer",
      ),
    );
}
function resetRun() {
  run = null;
  prediction = null;
  beat = 0;
  wire = null;
  delivery = null;
}
function enter(i) {
  level = i;
  free = false;
  resetRun();
  config = { ...base };
  if (i === 1) early = false;
  if (i === 2) card = 0;
  if (i === 3) desk = initialDesk();
  $("help").open = false;
  draw();
  save();
  focus("name");
}
function reward(text) {
  stamps = Math.max(stamps, level + 1);
  tabs();
  save();
  notice(text);
  $("rewards").replaceChildren();
  if (level < 3)
    $("rewards").append(
      button("Open the next shift →", () => enter(level + 1), "next", true),
    );
  else {
    const a = elem("a", "Return to the harness course →");
    a.href = "school.html#unit/route-04";
    $("rewards").append(a);
  }
}
function group(label, items, selected, fn, key) {
  const f = elem("fieldset");
  f.append(elem("legend", label));
  const wrap = elem("div", "", "actions");
  for (const [v, text] of Object.entries(items)) {
    const b = button(text, () => fn(v), key + "-" + v);
    b.setAttribute("aria-pressed", String(v === selected));
    wrap.append(b);
  }
  f.append(wrap);
  return f;
}
function race(past) {
  const kinds = past.map((e) => e.kind);
  const note = kinds.includes("injected")
    ? [100, "In history"]
    : kinds.includes("queued")
      ? [50, "Queued"]
      : [0, "At the bell"];
  const receipt = past.find((e) => e.kind === "receipt");
  const parcel = receipt
    ? [100, receipt.detail.split(" · ")[1]]
    : kinds.includes("rejected")
      ? [60, "Held"]
      : kinds.includes("read")
        ? [32, "At counter"]
        : [0, "Unpacked"];
  for (const [token, position] of [
    ["note", note],
    ["box", parcel],
  ]) {
    $(token + "-token").style.left = position[0] + "%";
    $(token + "-position").textContent = position[1];
  }
}
function header() {
  $("race").hidden = level >= 2;
  const l = levels[level];
  tabs();
  $("provider").textContent = free ? "Pi · Free practice" : l.source;
  $("name").textContent = free ? "All sixteen night shifts" : l.name;
  $("problem").textContent = free
    ? "Change one piece, predict the first receipt, then replay the recorded run."
    : l.problem;
  $("learn").replaceChildren(
    elem("b", "What you’ll learn. "),
    document.createTextNode(l.learn),
  );
  $("example").textContent = l.example;
  $("bench").replaceChildren();
  $("evidence").replaceChildren();
  $("rewards").replaceChildren();
  notice("");
}
function draw() {
  constrain();
  header();
  if (level < 2) piDesk();
  else if (level === 2) codexDesk();
  else checkpointDesk();
}
function piDesk() {
  const work = $("bench");
  $("slip-title").textContent = "Parcel R1 · Native trace";
  const keys = free
    ? Object.keys(pieces)
    : level === 0
      ? ["layout", "queue"]
      : ["queue", "gate"];
  if (!free && level === 1)
    work.append(
      elem(
        "p",
        early
          ? "Late bell · R1 has just been issued when the address changes."
          : "Early bell · Koko moves while the old slip is being read.",
        "ticket",
      ),
    );
  for (const k of keys)
    work.append(
      group(
        captions[k],
        pieces[k],
        config[k],
        (v) => {
          config[k] = v;
          resetRun();
          draw();
          save();
        },
        k,
      ),
    );
  work.append(
    group(
      "Predict the destination on the first receipt.",
      { Willow: "Willow r1", Maple: "Maple r2" },
      prediction,
      (v) => {
        prediction = v;
        run = null;
        beat = 0;
        draw();
        save();
      },
      "predict",
    ),
  );
  const go = button(
    "Ring Koko’s bell",
    () => {
      run = readRun(archive, config);
      beat = 0;
      draw();
      save();
      focus("evidence");
    },
    "ring",
    true,
  );
  go.disabled = !prediction;
  work.append(go);
  if (!run) {
    race([]);
    flow(["Read proposal", "Tool round", "Next model call"]);
    $("evidence").append(
      elem(
        "p",
        "Choose the harness pieces and make a prediction. The model and depot keep separate records.",
      ),
    );
    return;
  }
  const interesting = run.events.filter((e) =>
    ["read", "queued", "receipt", "injected", "rejected"].includes(e.kind),
  );
  beat = Math.min(beat, interesting.length);
  const past = interesting.slice(0, beat),
    last = past.at(-1);
  race(past);
  const seen = (kind) => past.find((e) => e.kind === kind);
  const names = {
    read: "Read slip",
    queued: "Bell rang",
    receipt: "Parcel sent",
    injected: "Note delivered",
    rejected: "Stale slip held",
  };
  flow(
    past.length ? past.map((e) => names[e.kind]) : ["Counter opens"],
    Math.max(0, beat - 1),
  );
  $("evidence").append(
    facts([
      [
        "Ribbon",
        seen("injected")
          ? "In model history"
          : seen("queued")
            ? "Queued for the harness"
            : "On Koko’s desk",
      ],
      ["Parcel", seen("receipt")?.detail ?? "At the counter"],
    ]),
  );
  if (beat < interesting.length) {
    $("evidence").append(
      elem(
        "p",
        last
          ? names[last.kind] + " · " + last.detail
          : "Follow the first slip to find out what happened.",
      ),
      button(
        "Follow next slip →",
        () => {
          beat++;
          draw();
          save();
          focus("evidence");
        },
        "step",
        true,
      ),
    );
    return;
  }
  const parcel = run.ledger[0],
    correct = prediction === parcel.desk;
  const ticket = elem("div", "", "result");
  ticket.append(
    elem(
      "strong",
      "R1 reached " + parcel.desk + " at revision " + parcel.rev + ".",
    ),
    elem(
      "p",
      (correct
        ? "Prediction matched. "
        : "You predicted " + prediction + ". ") +
        run.decisions.length +
        " model calls · " +
        run.ledger.length +
        " physical parcel.",
    ),
  );
  const full = elem("details");
  full.append(elem("summary", "Read every native turn"));
  const ol = elem("ol");
  for (const e of run.events) ol.append(elem("li", e.kind + " · " + e.detail));
  full.append(ol);
  $("evidence").append(ticket, full);
  if (free) {
    notice("Compare another recipe in the drawer.");
    return;
  }
  const objective =
    level === 0
      ? parcel.desk === "Maple"
      : early
        ? parcel.desk === "Willow" && config.gate === "checked"
        : parcel.desk === "Maple" &&
          run.events.some((e) => e.kind === "rejected");
  if (!correct || !objective) {
    notice(
      !correct
        ? "Use the trace to change your prediction and ring again."
        : level === 0
          ? "The ordinary counter sent Willow. Give the model a fresh decision point before dispatch and deliver the note at that point."
          : early
            ? "Keep the revision check on for the late bell."
            : "The counter sent the stale ticket. Check the revision where the parcel leaves the shelf.",
    );
    return;
  }
  $("evidence").append(
    group(
      "Which happened first in this run?",
      { note: "Correction entered model history", parcel: "Counter issued R1" },
      null,
      (v) => {
        if (v !== firstEvidence(run)) {
          notice(
            "Compare “Note delivered” with “Parcel sent” on the ribbon. Queueing and reading are different events.",
          );
          return;
        }
        if (level === 1 && !early) {
          early = true;
          resetRun();
          draw();
          save();
          notice(
            "Revision seal held. Now ring after the commit and predict R1 again.",
          );
          focus("name");
          return;
        }
        reward(
          level === 0
            ? "Moon ribbon earned. Your agent reread the amended slip before dispatch."
            : "Revision seal earned. The counter can reject an old proposal. A correction after commit leaves R1 at Willow.",
        );
      },
      "first",
    ),
  );
}
function codexDesk() {
  const c = bellCards[card];
  $("slip-title").textContent = "Codex · Practice server";
  flow(["Client note", "Turn ID check", "Active task"]);
  $("bench").append(
    elem("h3", c.name),
    facts([
      ["Thread", c.thread],
      ["Note was for", c.intended],
      ["Active now", c.active ?? "No active turn"],
    ]),
  );
  const actions = elem("div", "", "actions");
  function attempt(method, target) {
    wire = ticket(c, method, target);
    delivery = deliverTicket(c, wire);
    draw();
    save();
    focus("evidence");
  }
  actions.append(
    button(
      "Send note with its original tag",
      () => attempt("turn/steer", c.intended),
      "original",
      true,
    ),
    button(
      "Retag the note for " + (c.active ?? c.other),
      () => attempt("turn/steer", c.active ?? c.other),
      "retag",
    ),
    button(
      "Interrupt the original turn",
      () => attempt("turn/interrupt", c.intended),
      "interrupt",
    ),
  );
  $("bench").append(actions);
  if (!wire) {
    $("evidence").append(
      elem(
        "p",
        "Each packet starts from the displayed desk state. The practice server checks its tag against the active turn at delivery.",
      ),
    );
    return;
  }
  const req = archive.contracts[wire.method];
  $("evidence").append(
    elem("pre", JSON.stringify(wire, null, 2)),
    elem(
      "p",
      "Required fields from the installed CLI schema · " +
        req.required.join(", "),
    ),
  );
  if (delivery.status === "accepted" && delivery.satisfied) {
    notice(
      "Accepted by the intended live turn. This response acknowledges the input. The parcel still needs a receipt.",
    );
    $("rewards").append(
      button(
        "Open the next turn ticket →",
        () => {
          card++;
          wire = null;
          delivery = null;
          draw();
          save();
          focus("name");
        },
        "card-next",
        true,
      ),
    );
  } else if (delivery.status === "accepted") {
    notice(
      "The packet passed the active-turn check, but it sent Koko’s note to another guest. Retry the practice delivery with its original tag.",
    );
  } else if (delivery.status === "interrupted") {
    notice(
      "This packet asks to stop work. It carries no Maple correction. Replay the ticket with the steering method.",
    );
  } else {
    notice(
      c.active
        ? "Rejected. The expected turn has ended; another guest is at the desk."
        : "Rejected. The thread has no active turn.",
    );
    if (
      wire.method === "turn/steer" &&
      wire.params.expectedTurnId === c.intended
    )
      $("rewards").append(
        button(
          "Return the note for review",
          () => {
            if (card === 1) {
              card = 2;
              wire = null;
              delivery = null;
              draw();
              save();
              focus("name");
            } else
              reward(
                "Turn-tag seal earned. Both stale and idle notes came back for review.",
              );
          },
          "return-note",
          true,
        ),
      );
  }
}
function checkpointDesk() {
  $("slip-title").textContent = "Workspace and depot";
  flow(["Checkpoint", "File restore", "Depot receipt"]);
  $("bench").append(
    elem(
      "p",
      "Checkpoint label: Maple. Later, an edit tool changed the label to Mappel. A separate tally file was touched only by the shell.",
      "ticket",
    ),
  );
  const controls = elem("div", "", "actions");
  for (const [id, name] of [
    ["code", "Restore code"],
    ["conversation", "Restore conversation"],
    ["both", "Restore both"],
  ])
    controls.append(
      button(
        name,
        () => {
          desk = restoreDesk(desk, id);
          draw();
          save();
          notice("Applied " + name.toLowerCase() + ". Inspect each record.");
        },
        "restore-" + id,
      ),
    );
  controls.append(
    button(
      "Reopen the original case",
      () => {
        desk = initialDesk();
        draw();
        save();
      },
      "restart",
    ),
  );
  $("bench").append(controls);
  $("evidence").append(
    facts([
      ["Tracked label", desk.label],
      ["Conversation", desk.conversation],
      ["Shell-only tally", String(desk.tally)],
      ["Depot receipt", desk.receipt],
      ["Forwarding receipt", desk.redirect ?? "None"],
    ]),
  );
  if (desk.redirect) {
    reward(
      "Depot seal earned. One parcel, one original receipt and one forwarding receipt.",
    );
    return;
  }
  $("evidence").append(
    button(
      "Ask the depot to forward R1",
      () => {
        const result = redirectDesk(desk, "R1");
        desk = result.desk;
        draw();
        save();
        if (!desk.redirect)
          notice(
            result.reason + " Reopen the case if its correction was rewound.",
          );
      },
      "forward",
      true,
    ),
  );
}
async function boot() {
  try {
    const response = await fetch(
      new URL("./examples/ribbon-runs.json", import.meta.url),
    );
    if (!response.ok) throw Error();
    archive = await response.json();
    if (archive.pi !== "0.79.3" || archive.runs.length !== 16) throw Error();
    constrain();
    if (["Maple", "Willow"].includes(saved?.prediction))
      prediction = saved.prediction;
    if (level < 2 && saved?.playing && prediction) {
      run = readRun(archive, config);
      beat = Number.isInteger(saved.beat) ? Math.max(0, saved.beat) : 0;
    }
    if (level === 3 && saved?.desk) {
      const s = saved.desk;
      if (
        ["Maple", "Mappel"].includes(s.label) &&
        ["Order opened", "Maple authorized"].includes(s.conversation)
      )
        desk = {
          ...initialDesk(),
          label: s.label,
          conversation: s.conversation,
          redirect:
            s.redirect === "F1 · R1 forwarded to Maple" ? s.redirect : null,
        };
    }
    draw();
  } catch {
    $("bench").replaceChildren(
      elem("p", "The run archive could not be opened."),
      button("Reopen the archive", boot, "retry", true),
    );
  }
}
boot();
