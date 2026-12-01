const chapter = [
  [
    "Tubes",
    "First shift · Harness and tool",
    "Aim the bamboo tubes",
    "Michi’s harness starts a ticket server. Aim the switch for each piece of mail, then pump it through. The labels are from the server’s point of view.",
  ],
  [
    "Bytes",
    "Apprentice · Framing",
    "Mend Yuki’s torn ticket",
    "One tool reply arrives in four chunks. Feed the strips into the brass reader and open the envelope when the whole record is there.",
  ],
  [
    "Printer",
    "Apprentice · Escaped text",
    "Set the ticket printer",
    "Yuki needs a two-line paper ticket. Set one cutter for the wire and one folding mark for the paper. A single reply should come out.",
  ],
  [
    "Receipts",
    "Advanced · Concurrent calls",
    "Race the bookshop shutter",
    "Michi asks first, but the bookshop is shut. Launch both lookups. Drag a reply to its owner or tap their mail slot. Match the request ID.",
  ],
  [
    "Fox shift",
    "Expert · Transfer",
    "Catch the fox’s last capsule",
    "The pipe fox changes the ticket numbers. One lookup fails and a service notice slips into the tube. Route all three messages without losing a guest’s turn.",
  ],
];
const $ = (s) => document.querySelector(s);
const key = "miko-pipepost-v1";
let old;
try {
  old = JSON.parse(localStorage.getItem(key));
} catch {}
const seals = new Set(
  (Array.isArray(old?.seals) ? old.seals : []).filter(
    (n) => Number.isInteger(n) && chapter[n],
  ),
);
const saved =
  Number.isInteger(old?.stage) && chapter[old.stage] ? old.stage : 0;
let stage =
  location.hash === "#switchyard" && saved < 3
    ? 3
    : location.hash === "#counter" && saved >= 3
      ? 0
      : saved;
let data,
  state,
  status = "",
  finished = false,
  fragments;
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ seals: [...seals], stage, state, finished, status }),
    );
  } catch {}
}
function reset() {
  state = {
    item: 0,
    lever: 0,
    fed: 0,
    cut: 0,
    fold: 0,
    started: false,
  };
  status = "";
  finished = false;
}
function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function action(title, id, handler, parent = $("#actions")) {
  const btn = node("button", title);
  btn.type = "button";
  btn.dataset.op = id;
  btn.addEventListener("click", handler);
  parent.append(btn);
  return btn;
}
const board = () => $("#board");
function paper(title, text) {
  const el = node("div", undefined, "paper");
  el.append(node("b", title), node("p", text));
  board().append(el);
}
function capsule(text) {
  board().append(node("div", text, "capsule"), node("div", undefined, "pipe"));
}
function bins(options, selected = -1) {
  const rack = node("div", undefined, "rack");
  options.forEach((v, i) =>
    rack.append(node("span", v, "bin" + (i === selected ? " selected" : ""))),
  );
  board().append(rack);
}
function complete(note) {
  finished = true;
  seals.add(stage);
  save();
  status = note;
  render();
}
function say(note) {
  status = note;
  save();
  render();
}
function goto(n, focus = true) {
  stage = n;
  const door = n >= 3 ? "#switchyard" : "#counter";
  if (location.hash !== door) {
    history.replaceState(null, "", door);
    window.dispatchEvent(new Event("hashchange"));
  }
  reset();
  save();
  render();
  if (focus) $("#shift").focus();
}
const loads = [
  [
    "Harness sends ticket lookup #41",
    "A request travels from the harness into the server.",
    0,
  ],
  [
    "Server returns #41 · Ferry",
    "The tool has finished. Its reply travels back to the harness.",
    1,
  ],
  [
    "Keeper writes a diagnostic",
    "The keeper opened the register. This plain text belongs in the server log.",
    2,
  ],
  [
    "Harness sends initialized notice",
    "The harness tells the server it is ready. This client notification has no request ID and receives no reply.",
    0,
  ],
];
const channels = [
  "stdin · into server",
  "stdout · protocol out",
  "stderr · log out",
];
function tubes() {
  const [label, hint, correct] = loads[Math.min(state.item, loads.length - 1)];
  capsule(finished ? "All four capsules delivered" : label);
  bins(channels, state.lever);
  paper("Keeper’s clue", hint);
  if (finished) return;
  action("Turn switch ↻", "turn", () => {
    state.lever = (state.lever + 1) % 3;
    say("Switch points to " + channels[state.lever] + ".");
  });
  action("Pump capsule →", "pump", () => {
    if (state.lever !== correct)
      return say(hint + " Turn the switch and try again.");
    state.item++;
    if (state.item === loads.length)
      return complete(
        "Four delivered. Requests and replies stay readable while the keeper can still write diagnostics.",
      );
    say(
      "Delivered through " + channels[correct] + ". A new capsule is waiting.",
    );
  });
}
function bytes() {
  const n = state.fed;
  capsule("Brass reader · " + n + " of 4 strips");
  const pending = fragments.slice(0, n).flatMap((f) => Array.from(f));
  const catParts = ["empty", "E7", "E7 8C AB", "E7 8C AB", "E7 8C AB"];
  paper(
    "猫 in UTF-8",
    catParts[n] +
      " · " +
      (n < 2 ? "waiting for the character" : "character complete"),
  );
  const row = node("div", undefined, "rack");
  ["JSON + E7", "8C AB", "rest of JSON", "0A · LF"].forEach((part, i) =>
    row.append(node("span", (i < n ? "✓ " : "") + part, "byte")),
  );
  board().append(row);
  if (finished) paper("Yuki’s decoded ticket", data.printed);
  if (finished) return;
  if (n < 4)
    action("Feed next strip →", "feed", () => {
      state.fed++;
      say(
        [
          "",
          "The code point is split. The reader keeps byte E7.",
          "The cat is readable now. The JSON record is still open.",
          "The JSON looks complete. Its line delimiter is still in the tube.",
          "The physical LF arrived. Open the envelope.",
        ][state.fed],
      );
    });
  action("Open envelope", "open", () => {
    if (!pending.includes(10))
      return say(
        n === 1
          ? "E7 is only the start of 猫. Keep those bytes and feed the next strip."
          : "The reader still needs the record’s final LF. Keep the buffered bytes.",
      );
    const record = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(
        Uint8Array.from(pending.slice(0, -1)),
      ),
    );
    complete(
      "One complete reply, ID " +
        record.id +
        ". Yuki can now read both lines of her ticket.",
    );
  });
}
const marks = ["a read chunk", "physical LF (0A)", "escaped backslash + n"];
const folds = [
  "every read chunk",
  "JSON parser decodes the escaped newline",
  "physical end of the record",
];
function printer() {
  capsule("Print run · reply #3");
  paper(
    "Inside the JSON string on the wire",
    data.ticketWire.slice(
      data.ticketWire.indexOf("猫"),
      data.ticketWire.indexOf("four.") + 5,
    ),
  );
  bins([
    "Cut record at " + marks[state.cut],
    "Make a paper line when " + folds[state.fold],
  ]);
  if (finished) {
    const p = node("pre", data.printed, "paper");
    board().append(p);
    return;
  }
  action("Set record cutter ↻", "cut", () => {
    state.cut = (state.cut + 1) % 3;
    say("Cutter set to " + marks[state.cut] + ".");
  });
  action("Set paper fold ↻", "fold", () => {
    state.fold = (state.fold + 1) % 3;
    say("Paper fold set to " + folds[state.fold] + ".");
  });
  action("Print ticket", "print", () => {
    if (state.cut !== 1)
      return say(
        state.cut === 0
          ? "One read can contain part of a reply or several replies. Cut at the physical LF."
          : "Cutting inside the quoted text tears this single JSON reply in two. Find the physical LF.",
      );
    if (state.fold !== 1)
      return say(
        "The cutter found one record. Decode the backslash and n inside its JSON string to print the second line.",
      );
    complete(
      "One JSON reply became one ticket with two printed lines. In the native capture every tested read width recovered the same three envelopes.",
    );
  });
}
function mailSlots(options, deliver) {
  const rack = node("div", undefined, "receiver-rack");
  const capsule = board().querySelector(".capsule");
  const token = stage + "/" + state.item;
  capsule.draggable = true;
  capsule.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("application/x-miko-post", token);
    e.dataTransfer.effectAllowed = "move";
  });
  options.forEach(([label, operation], i) => {
    const slot = action(label, operation, () => deliver(i), rack);
    slot.className = "receiver " + ["michi", "koko", "notice"][i];
    slot.addEventListener("dragover", (e) => {
      if (e.dataTransfer.types.includes("application/x-miko-post")) {
        e.preventDefault();
        slot.classList.add("hot");
      }
    });
    slot.addEventListener("dragleave", () => slot.classList.remove("hot"));
    slot.addEventListener("drop", (e) => {
      e.preventDefault();
      slot.classList.remove("hot");
      if (e.dataTransfer.getData("application/x-miko-post") === token)
        deliver(i);
    });
  });
  board().append(rack);
}
function races() {
  if (!state.started) {
    bins(["Michi · request #40", "Koko · request #41"]);
    paper(
      "At the shutter",
      "Michi requests the bookshop ticket. Koko requests the ferry ticket while Michi is waiting.",
    );
    action("Launch both lookups", "launch", () => {
      state.started = true;
      say("Koko’s lookup finished while the bookshop shutter was closed.");
    });
    return;
  }
  if (finished) {
    capsule("✓ Michi → Bookshop · Koko → Ferry");
    return;
  }
  const id = state.item === 0 ? data.firstReply : 40;
  capsule("Reply #" + id + " · " + data.receipts[id]);
  paper(
    "Pending slips",
    state.item === 0
      ? "#40 belongs to Michi. #41 belongs to Koko."
      : "Koko has her ticket. The #42 shutter control has released Michi’s lookup.",
  );
  mailSlots(
    [
      ["Michi · #40", "give40"],
      ["Koko · #41", "give41"],
    ],
    (i) => {
      const [guest, number] = i === 0 ? ["Michi", 40] : ["Koko", 41];
      if (number !== id)
        return say(
          "That would send " +
            data.receipts[id] +
            " to " +
            guest +
            ". Compare the reply ID with the pending slips.",
        );
      if (state.item === 0) {
        state.item++;
        return say(
          "Koko got Ferry. The keeper opens the shutter and Michi’s reply comes through.",
        );
      }
      complete(
        "Both deliveries match. A first-in, first-out queue would have swapped the destinations on this shift.",
      );
    },
  );
}
const storm = [
  [
    "Server notice · notifications/message · no ID",
    2,
    "This protocol notification goes to the notice board. Both requests keep waiting.",
  ],
  [
    "Error reply #18 · register closed",
    1,
    "Koko learns that her lookup failed. The harness can offer to ask the keeper.",
  ],
  [
    "Success reply #73 · lantern pier",
    0,
    "Michi receives Lantern Pier. Each pending request now has its own outcome.",
  ],
];
function fox() {
  if (finished) {
    capsule("Fox shift cleared");
    paper(
      "Dispatch ledger",
      "Michi → Lantern Pier. Koko → lookup failed. Service notice → board.",
    );
    return;
  }
  const [label, correct, why] = storm[state.item];
  capsule(label);
  paper(
    "Fox’s dispatch rule",
    "Match success and error replies to their request IDs. A protocol notification can also travel on stdout. It never claims a guest’s waiting slot.",
  );
  mailSlots(
    [
      ["Michi · #73", "slot0"],
      ["Koko · #18", "slot1"],
      ["Notice board", "slot2"],
    ],
    (i) => {
      if (i !== correct)
        return say(
          state.item === 0
            ? "The notice carries no request ID. Leave both guests waiting."
            : "Read the reply ID, even when the envelope carries an error.",
        );
      if (++state.item === storm.length) return complete(why);
      say(why);
    },
  );
}
async function stamp() {
  const art = document.querySelector(".arrival img");
  await art.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 680;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff3d6";
  ctx.fillRect(0, 0, 960, 680);
  ctx.drawImage(art, 20, 20, 920, 500);
  ctx.fillStyle = "#204e41";
  ctx.font = "bold 42px Georgia";
  ctx.fillText("Kudagitsune Pipe Post", 35, 582);
  ctx.font = "26px Georgia";
  ctx.fillText("Michi & Koko · Keeper of the five postmarks", 35, 635);
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw Error("stamp");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.download = "Koko-fox-postmark.png";
  a.href = url;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function render() {
  const focused = document.activeElement?.dataset?.op;
  $("#stages").replaceChildren();
  $("#actions").replaceChildren();
  $("#advance").replaceChildren();
  board().replaceChildren();
  chapter.forEach(([tab], i) => {
    const b = action(
      (seals.has(i) ? "✓ " : "") + tab,
      "stage" + i,
      () => goto(i),
      $("#stages"),
    );
    if (i === stage) b.setAttribute("aria-current", "step");
  });
  const [, rank, title, task] = chapter[stage];
  $("#rank").textContent = rank;
  $("#shift").textContent = title;
  $("#task").textContent = task;
  $("#score").textContent = seals.size + " / 5 postmarks";
  [tubes, bytes, printer, races, fox][stage]();
  $("#message").textContent = status;
  if (finished) {
    if (stage < 4)
      action("Next shift →", "next", () => goto(stage + 1), $("#advance"));
    else if (seals.size < 5)
      action(
        "Collect missing postmarks →",
        "missing",
        () => goto(chapter.findIndex((_, i) => !seals.has(i))),
        $("#advance"),
      );
    action("Replay shift", "replay", () => goto(stage), $("#advance"));
  }
  if (seals.size === 5)
    action(
      "Download fox postmark",
      "award",
      () =>
        stamp().catch(() =>
          say("The illustration is still loading. Try the postmark again."),
        ),
      $("#advance"),
    );
  const restored =
    focused && document.querySelector('[data-op="' + focused + '"]');
  if (restored) restored.focus({ preventScroll: true });
  else if (focused && finished)
    $("#advance button")?.focus({ preventScroll: true });
  else if (focused)
    (document.querySelector(".receiver") || $("#actions button"))?.focus({
      preventScroll: true,
    });
}
async function start() {
  try {
    const response = await fetch("examples/pipepost-wire.json");
    if (!response.ok) throw Error("capture");
    data = await response.json();
    const bytes = new TextEncoder().encode(data.ticketWire),
      i = bytes.indexOf(0xe7);
    if (i < 0 || bytes.at(-1) !== 10 || data.receipts[41] !== "Ferry")
      throw Error("capture");
    fragments = [
      bytes.slice(0, i + 1),
      bytes.slice(i + 1, i + 3),
      bytes.slice(i + 3, -1),
      bytes.slice(-1),
    ];
    $("#trace").textContent =
      "Negotiated MCP " +
      data.protocol +
      "\nCaptured reply IDs " +
      data.frameIds.join(", ") +
      "\nVerified chunk widths 1 through " +
      data.testedWidths +
      "\nServer stderr: " +
      data.diagnostic +
      "\n\nServer stdout, ticket #3\n" +
      data.ticketWire;
    reset();
    if (old?.stage === stage && old.state && typeof old.state === "object") {
      for (const [name, max] of Object.entries({
        item: [4, 0, 0, 1, 3][stage],
        lever: 2,
        fed: 4,
        cut: 2,
        fold: 2,
      })) {
        const value = old.state[name];
        if (Number.isInteger(value) && value >= 0 && value <= max)
          state[name] = value;
      }
      state.started = old.state.started === true;
      finished = old.finished === true && seals.has(stage);
      if (!finished && stage === 4) state.item = Math.min(state.item, 2);
      status = typeof old.status === "string" ? old.status : "";
    }
    render();
  } catch {
    board().textContent =
      "The post runner is still bringing the recorded exchange.";
    $("#actions").replaceChildren();
    action("Fetch the mail again", "retry", start);
  }
}
document.querySelector(".start").addEventListener("click", (e) => {
  e.preventDefault();
  $("#game").scrollIntoView();
  $("#shift").focus({ preventScroll: true });
});
start();
