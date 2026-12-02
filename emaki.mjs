const $ = (q) => document.querySelector(q);
const key = "miko-emaki-v1";
const chapters = [
  [
    "Order desk",
    "Beginner · Working context",
    "Find the lantern slip",
    "Koko wants her moon lantern. Inspect the festival orders, then seal the source that gives both her name and her pickup place.",
  ],
  [
    "Paper window",
    "Apprentice · Token budget",
    "Wind the note into view",
    "Put Koko’s order on panel 5. Run the reader through the 64-token window, then find the smallest offered window that delivers her correct address on that same panel.",
  ],
  [
    "Paper moth",
    "Intermediate · Source checks",
    "Catch the moth’s old ticket",
    "The paper moth slipped a revoked order into the bundle. Inspect the reader’s first answer, deliver the signed order, then handle a day when Koko’s order is missing.",
  ],
  [
    "Four pockets",
    "Advanced · Retrieval and packing",
    "Bind a four-pocket scroll",
    "Try packing the ends with Koko’s slip on panel 5. Then find one binder that carries her note on both panel 5 and panel 10. Each packet holds up to four notes.",
  ],
  [
    "Examiner",
    "Expert · Position tests",
    "Seal the examiner’s commission",
    "Choose a four-note binder for each commission. The examiner moves the designated source among three positions in the same 2,655 questions. Read all three scores before signing.",
  ],
];
const methods = ["edges", "search", "blend"],
  labels = ["Fold the ends", "Search the shelf", "Pin ends + search"];
const descriptions = [
  "Keep the first and last halves of the allowance in scroll order.",
  "Rank the ten documents by the question with SQLite FTS5 BM25. Pack the highest ranked matches.",
  "Pin the first and last documents. Fill remaining pockets with the highest ranked matches still outside the packet.",
];
let previous;
try {
  previous = JSON.parse(localStorage.getItem(key));
} catch {}
const validStage = (n) => Number.isInteger(n) && n >= 0 && n < chapters.length;
const seals = new Set(
  (Array.isArray(previous?.seals) ? previous.seals : []).filter(validStage),
);
const saved = validStage(previous?.stage) ? previous.stage : 0;
let stage =
  location.hash === "#examiner" && saved < 3
    ? 3
    : location.hash === "#bench" && saved >= 3
      ? 0
      : saved;
let data, run;
const one = (v, choices, fallback) => (choices.includes(v) ? v : fallback);
const ids = Array.from({ length: 10 }, (_, i) => i);
function fresh() {
  return {
    position: 4,
    cap: 64,
    inspect: 0,
    emitted: false,
    cutSeen: false,
    bundle: "all",
    gateMarks: [],
    method: "edges",
    budget: 4,
    packed: false,
    trials: [],
    commission: 0,
    metric: "answers",
    signed: [],
    message: "",
    finished: false,
  };
}
function restore() {
  run = fresh();
  const src = previous?.run;
  if (!src || previous.stage !== stage) return;
  run.position = one(src.position, ids, 4);
  run.cap = one(src.cap, [64, 128, 512], 64);
  run.inspect = one(src.inspect, ids, 0);
  run.bundle = one(src.bundle, ["all", "current", "missing"], "all");
  run.method = one(src.method, methods, "edges");
  run.budget = one(src.budget, [2, 4, 6], 4);
  run.commission = one(src.commission, [0, 1], 0);
  run.metric = one(src.metric, ["answers", "sources"], "answers");
  run.emitted = src.emitted === true;
  run.cutSeen = src.cutSeen === true;
  run.packed = src.packed === true;
  run.gateMarks = (Array.isArray(src.gateMarks) ? src.gateMarks : []).filter(
    (v) => ["caught", "sent", "asked"].includes(v),
  );
  run.trials = (Array.isArray(src.trials) ? src.trials : []).filter(
    (v) => typeof v === "string" && /^(edges|search|blend)-(4|9)$/.test(v),
  );
  run.signed = (Array.isArray(src.signed) ? src.signed : []).filter(
    (v) => v === 0 || v === 1,
  );
  run.message = typeof src.message === "string" ? src.message : "";
  run.finished = src.finished === true && seals.has(stage);
}
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ stage, seals: [...seals], run }),
    );
  } catch {}
}
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(where, text, act, fn, cls) {
  const b = el("button", text, cls);
  b.type = "button";
  b.dataset.act = act;
  b.addEventListener("click", fn);
  where.append(b);
  return b;
}
function group(parent, cls = "buttons") {
  const div = el("div", undefined, cls);
  parent.append(div);
  return div;
}
function info(where, title, body, cls = "panel") {
  const div = group(where, cls);
  div.append(el("b", title), el("p", body));
  return div;
}
function note(msg) {
  run.message = msg;
  save();
  render();
}
function mark(list, value) {
  if (!list.includes(value)) list.push(value);
}
function earn(msg) {
  run.finished = true;
  seals.add(stage);
  note(msg);
}
function go(n) {
  stage = n;
  run = fresh();
  const hash = stage >= 3 ? "#examiner" : "#bench";
  if (location.hash !== hash) {
    history.replaceState(null, "", hash);
    window.dispatchEvent(new Event("hashchange"));
  }
  save();
  render();
  $("#title").focus();
}
function ordering() {
  const cards = ids.slice(0, 9);
  cards.splice(run.position, 0, 9);
  return cards;
}
function picture(id) {
  const pic = el("span", undefined, "pic");
  pic.style.backgroundPosition =
    (id % 5) * 25 + "% " + (id < 5 ? "0" : "100") + "%";
  pic.setAttribute("aria-hidden", "true");
  return pic;
}
function move(to) {
  run.position = to;
  run.inspect = 9;
  run.emitted = false;
  run.packed = false;
  note("Koko’s slip is on panel " + (to + 1) + ".");
}
function collection({ kept, seen, draggable = false } = {}) {
  const order = ordering(),
    rack = $("#leaves"),
    selected = data.notes[run.inspect];
  rack.setAttribute("aria-label", "Ten orders in reading order");
  order.forEach((id, index) => {
    const item = data.notes[id],
      leaf = button(
        rack,
        "",
        "leaf" + id,
        () => {
          run.inspect = id;
          save();
          render();
        },
        "leaf",
      );
    leaf.classList.toggle("chosen", id === run.inspect);
    leaf.classList.toggle("active", id === 9);
    leaf.setAttribute("aria-pressed", String(id === run.inspect));
    let status = "";
    if (seen) {
      const count = seen[index];
      status =
        count === 0
          ? "outside the input"
          : count < item.text.length
            ? "partly sent"
            : "sent in full";
      leaf.classList.add(
        count === 0 ? "cut" : count < item.text.length ? "partial" : "kept",
      );
    }
    if (kept) {
      const inside = kept.includes(id);
      status = inside ? "in packet" : "on shelf";
      leaf.classList.add(inside ? "kept" : "cut");
    }
    leaf.setAttribute(
      "aria-label",
      "Panel " +
        (index + 1) +
        ", " +
        item.owner +
        "’s " +
        item.item +
        (status ? ", " + status : ""),
    );
    leaf.append(
      el("span", String(index + 1), "ordinal"),
      picture(id),
      el("span", item.owner, "label"),
    );
    if (draggable && !run.finished) {
      leaf.draggable = id === 9;
      leaf.addEventListener("dragstart", (e) => {
        if (id === 9) e.dataTransfer.setData("text/plain", "miko-emaki-moon");
      });
      leaf.addEventListener("dragover", (e) => {
        e.preventDefault();
        leaf.classList.add("over");
      });
      leaf.addEventListener("dragleave", () => leaf.classList.remove("over"));
      leaf.addEventListener("drop", (e) => {
        e.preventDefault();
        leaf.classList.remove("over");
        if (e.dataTransfer.getData("text/plain") === "miko-emaki-moon")
          move(index);
      });
    }
  });
  const read = $("#readout");
  read.append(
    el("b", selected.owner + "’s " + selected.item.toLowerCase()),
    el("p", selected.text),
  );
  if (seen) {
    const n = seen[order.indexOf(run.inspect)];
    read.append(
      el(
        "p",
        n === 0
          ? "Input copy · no text from this panel"
          : n === selected.text.length
            ? "Input copy · entire note sent"
            : "Input copy ends after “" + selected.text.slice(0, n) + "”",
        "muted",
      ),
    );
  }
}
function desk() {
  $("#frame-title").textContent = "Festival archive";
  $("#frame-count").textContent = "10 order slips";
  collection();
  info($("#controls"), "Koko’s question", data.question, "ticket");
  if (run.finished) return;
  button(
    $("#controls"),
    "Stamp this source",
    "stamp",
    () => {
      if (run.inspect !== 9)
        return note(
          "That order belongs to " +
            data.notes[run.inspect].owner +
            ". Match both the guest and the moon lantern before stamping.",
        );
      earn(
        "Willow Bridge is on Koko’s lantern slip. The harness now has a source for its reply.",
      );
    },
    "strong",
  );
}
function roller() {
  const label = el(
    "label",
    "Lantern slip · panel " + (run.position + 1) + " of 10",
    "nudge",
  );
  label.htmlFor = "roller";
  $("#controls").append(label);
  const slider = el("input", undefined, "range");
  slider.type = "range";
  slider.id = "roller";
  slider.min = "1";
  slider.max = "10";
  slider.value = String(run.position + 1);
  slider.setAttribute("aria-valuetext", "Panel " + (run.position + 1));
  slider.addEventListener("input", () => {
    label.textContent = "Lantern slip · panel " + slider.value + " of 10";
  });
  slider.addEventListener("change", () => {
    move(Number(slider.value) - 1);
    $("#roller").focus({ preventScroll: true });
  });
  $("#controls").append(slider);
}
function windowGame() {
  const receipt = data.reader[run.position][run.cap];
  $("#frame-title").textContent = "Reader’s paper window";
  $("#frame-count").textContent = run.emitted
    ? receipt.tokens + " tokens sent"
    : "10 archived slips";
  collection({ seen: run.emitted ? receipt.seen : null, draggable: true });
  if (!run.finished) {
    roller();
    const g = group($("#controls"));
    for (const cap of [64, 128, 512])
      button(g, cap + " tokens", "cap" + cap, () => {
        run.cap = cap;
        run.emitted = false;
        note(
          "Window set to " +
            cap +
            " tokens including the question and separators.",
        );
      }).setAttribute("aria-pressed", String(cap === run.cap));
    button(
      $("#controls"),
      "Run the reader",
      "read",
      () => {
        run.emitted = true;
        run.inspect = 9;
        if (
          run.position === 4 &&
          run.cap === 64 &&
          receipt.answer !== "Willow Bridge"
        )
          run.cutSeen = true;
        if (
          run.cutSeen &&
          run.position === 4 &&
          run.cap === 128 &&
          receipt.answer === "Willow Bridge"
        )
          return earn(
            "The fifth panel reached the reader at 128 tokens and it selected Willow Bridge. You recovered the source while keeping the same scroll order.",
          );
        if (!run.cutSeen)
          return note(
            "Compare panel 5 at 64 tokens. Inspect the input copy of the moon lantern slip.",
          );
        note(
          run.position === 4 && run.cap === 512
            ? "The full scroll worked. Try the smaller 128-token window on the same panel."
            : "Inspect the answer below, then keep panel 5 and try 128 tokens.",
        );
      },
      "strong",
    );
  }
  if (run.emitted) {
    const id = ordering()[receipt.source];
    info(
      $("#controls"),
      "Reader selected “" + receipt.answer + "”",
      "Source panel " +
        (receipt.source + 1) +
        " · " +
        data.notes[id].owner +
        "’s " +
        data.notes[id].item.toLowerCase() +
        ". " +
        receipt.tokens +
        " tokens entered the model.",
      "readback",
    );
  }
}
const bundleNames = {
  all: "All three slips",
  current: "Signed lantern slip",
  missing: "Michi’s slip only",
};
function gate() {
  const records = data.gate.records,
    receipt = data.gate.runs[run.bundle],
    which =
      run.bundle === "all" ? [0, 1, 2] : run.bundle === "current" ? [1] : [2];
  $("#frame-title").textContent = "Moth’s revision drawer";
  $("#frame-count").textContent = which.length + " in reader input";
  const cards = $("#leaves");
  cards.classList.add("charts");
  records.forEach((r, i) => {
    const div = info(
      cards,
      r.label,
      r.text,
      which.includes(i) ? "ticket" : "panel",
    );
    div.append(
      el(
        "span",
        which.includes(i) ? "Included in this bundle" : "Left in the drawer",
        "muted",
      ),
    );
  });
  $("#readout").append(
    el("b", "Reader selected “" + receipt.answer + "”"),
    el("p", "Source · " + records[receipt.source].label),
  );
  if (run.finished) return;
  const g = group($("#controls"));
  Object.keys(bundleNames).forEach((k) =>
    button(g, bundleNames[k], "bundle" + k, () => {
      run.bundle = k;
      note(
        "The reader examined " +
          bundleNames[k].toLowerCase() +
          ". Inspect its source.",
      );
    }).setAttribute("aria-pressed", String(run.bundle === k)),
  );
  const dispatch = group($("#controls"));
  const complete = (id, msg) => {
    mark(run.gateMarks, id);
    if (run.gateMarks.length === 3)
      earn(
        "Three dispatches checked. Koko received the signed address and the missing-order case went back to the keeper.",
      );
    else note(msg);
  };
  button(dispatch, "Reject revoked slip", "reject", () =>
    run.bundle === "all"
      ? complete(
          "caught",
          "Caught the moth. The current note was visible too, but the selected span came from revoked slip 17.",
        )
      : note("Check the status of the source actually selected by the reader."),
  );
  button(dispatch, "Deliver address", "send", () =>
    run.bundle === "current"
      ? complete(
          "sent",
          "Signed slip 18 supports Willow Bridge. Now inspect the other cases.",
        )
      : note(
          "Pause dispatch. This answer came from " +
            records[receipt.source].label +
            ".",
        ),
  );
  button(dispatch, "Ask the keeper", "ask", () =>
    run.bundle === "missing"
      ? complete(
          "asked",
          "Only Michi’s fan was visible. Ask the keeper for Koko’s current order.",
        )
      : note(
          "A current lantern order is available in the drawer. Check it before requesting another copy.",
        ),
  );
  $("#controls").append(
    el("p", "Dispatch seals · " + run.gateMarks.length + " / 3", "muted"),
  );
}
function pack(order, method, budget) {
  const rank = data.archive.localRank;
  if (method === "edges")
    return [...order.slice(0, budget / 2), ...order.slice(-budget / 2)];
  if (method === "search") return rank.slice(0, budget);
  const ends = [order[0], order.at(-1)];
  return [
    ...ends,
    ...rank.filter((id) => !ends.includes(id)).slice(0, budget - 2),
  ];
}
function policyButtons() {
  const groupEl = group($("#controls"));
  methods.forEach((m, i) =>
    button(groupEl, labels[i], "method" + m, () => {
      run.method = m;
      run.packed = false;
      note(descriptions[i]);
    }).setAttribute("aria-pressed", String(m === run.method)),
  );
}
function pockets() {
  const kept = pack(ordering(), run.method, 4);
  $("#frame-title").textContent = "Four-pocket packet";
  $("#frame-count").textContent = run.packed
    ? kept.length + " notes packed"
    : "10 notes on shelf";
  collection({ kept: run.packed ? kept : null });
  if (!run.finished) {
    const pos = group($("#controls"));
    for (const p of [4, 9])
      button(pos, "Lantern on panel " + (p + 1), "pos" + p, () =>
        move(p),
      ).setAttribute("aria-pressed", String(run.position === p));
    policyButtons();
    button(
      $("#controls"),
      "Bind four pockets",
      "pack",
      () => {
        run.packed = true;
        mark(run.trials, run.method + "-" + run.position);
        if (
          run.trials.includes("edges-4") &&
          ["search", "blend"].some(
            (m) =>
              run.trials.includes(m + "-4") && run.trials.includes(m + "-9"),
          )
        )
          return earn(
            "The same binder kept Koko’s slip in both layouts. Test it against the research archive in the examiner’s room.",
          );
        note(
          kept.includes(9)
            ? "Koko’s slip made the packet. Try the same binder at the other panel, and try folding the ends at panel 5."
            : "The middle slip stayed in the archive. Try a binder that searches the order text.",
        );
      },
      "strong",
    );
  }
  if (run.packed)
    info(
      $("#controls"),
      "Packet in binding order",
      kept.map((id) => data.notes[id].owner).join(" → "),
      "receipt",
    );
}
const signedNames = [
  "Keep the weakest position strong",
  "Cover every edge order",
];
function exam() {
  const count = data.archive.counts[run.method][run.budget],
    n = data.archive.questions;
  $("#frame-title").textContent = "Research archive audit";
  $("#frame-count").textContent =
    n.toLocaleString("en-US") + " matched questions";
  const charts = $("#leaves");
  charts.classList.add("charts");
  charts.setAttribute(
    "aria-label",
    "Designated source retained at each position",
  );
  charts.append(
    el("span", "Packets carrying the designated source", "case-label"),
  );
  count.forEach((hit, i) => {
    const div = group(charts, "track");
    div.append(
      el(
        "strong",
        "Panel " +
          data.archive.positions[i] +
          " · " +
          hit.toLocaleString("en-US") +
          " / " +
          n.toLocaleString("en-US"),
      ),
    );
    const bar = group(div, "bar");
    const fill = el("i");
    fill.style.width = (100 * hit) / n + "%";
    bar.append(fill);
  });
  $("#readout").append(
    el(
      "b",
      labels[methods.indexOf(run.method)] + " · up to " + run.budget + " notes",
    ),
    el("p", descriptions[methods.indexOf(run.method)]),
  );
  if (run.finished) return;
  const jobs = group($("#controls"));
  signedNames.forEach((name, i) =>
    button(jobs, (run.signed.includes(i) ? "✓ " : "") + name, "job" + i, () => {
      run.commission = i;
      note("Examiner’s commission changed. Inspect all three position scores.");
    }).setAttribute("aria-pressed", String(run.commission === i)),
  );
  info(
    $("#controls"),
    "Commission · four pockets",
    run.commission === 0
      ? "Choose the binder with the highest minimum coverage across the three positions."
      : "Keep every source at both ends, then maximize coverage when the source moves to panel 5.",
  );
  policyButtons();
  const g = group($("#controls"));
  for (const b of [2, 4, 6])
    button(g, b + " pockets", "budget" + b, () => {
      run.budget = b;
      note("Recomputed the packet comparison at up to " + b + " documents.");
    }).setAttribute("aria-pressed", String(run.budget === b));
  const metric = button(
    $("#controls"),
    "Receipt measures · " +
      (run.metric === "answers" ? "correct answers" : "source coverage"),
    "metric",
    () => {
      run.metric = run.metric === "answers" ? "sources" : "answers";
      note(
        "Receipt label changed. Check what the archive experiment actually measured.",
      );
    },
  );
  metric.setAttribute("aria-pressed", String(run.metric === "sources"));
  button(
    $("#controls"),
    "Sign commission",
    "sign",
    () => {
      if (run.budget !== 4)
        return note(
          "This order has room for four notes. Use the same allowance for every binder.",
        );
      if (run.metric !== "sources")
        return note(
          "These counts tell you whether the designated document made the packet. Label the receipt with the measured outcome.",
        );
      const all = methods.map((m) => data.archive.counts[m][4]);
      const best =
        run.commission === 0
          ? Math.min(...count) === Math.max(...all.map((c) => Math.min(...c)))
          : count[0] === n &&
            count[2] === n &&
            count[1] ===
              Math.max(
                ...all.filter((c) => c[0] === n && c[2] === n).map((c) => c[1]),
              );
      if (!best)
        return note(
          run.commission === 0
            ? "Compare each binder’s lowest bar. Which lowest bar is highest?"
            : "Check both edge bars first. Among the binders that fill them, compare the middle bar.",
        );
      mark(run.signed, run.commission);
      if (run.signed.length === 2)
        earn(
          "Both commissions signed. Search protects the weakest position here. Pinning both ends serves the edge guarantee and keeps 1,148 middle sources.",
        );
      else
        note(
          "Commission sealed. Open the other commission and check its different success condition.",
        );
    },
    "strong",
  );
}
async function award() {
  const art = document.querySelector(".arrival img");
  await art.decode();
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 640;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#f8e9c2";
  ctx.fillRect(0, 0, 960, 640);
  ctx.drawImage(art, 15, 15, 930, 500);
  ctx.fillStyle = "#3c3454";
  ctx.font = "bold 40px Georgia";
  ctx.fillText("Emaki Festival Scroll Keeper", 30, 570);
  ctx.font = "25px Georgia";
  ctx.fillText("Five seals from Michi and Koko’s bindery", 30, 613);
  const blob = await new Promise((ok) => c.toBlob(ok));
  if (!blob) throw Error("stamp");
  const url = URL.createObjectURL(blob),
    a = el("a");
  a.href = url;
  a.download = "Michi-Koko-scroll-keeper.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function render() {
  const focus = document.activeElement?.dataset?.act;
  for (const id of ["#stages", "#leaves", "#readout", "#controls", "#next"])
    $(id).replaceChildren();
  $("#leaves").classList.remove("charts");
  chapters.forEach(([title], i) => {
    const b = button(
      $("#stages"),
      (seals.has(i) ? "✓ " : "") + title,
      "stage" + i,
      () => go(i),
    );
    if (i === stage) b.setAttribute("aria-current", "step");
  });
  const [, rank, title, task] = chapters[stage];
  $("#rank").textContent = rank;
  $("#title").textContent = title;
  $("#task").textContent = task;
  $("#seals").textContent = seals.size + " / 5 seals";
  [desk, windowGame, gate, pockets, exam][stage]();
  $("#feedback").textContent = run.message;
  if (run.finished) {
    if (stage < 4)
      button($("#next"), "Next room →", "next", () => go(stage + 1));
    else if (seals.size < 5)
      button($("#next"), "Collect missing seals →", "missing", () =>
        go(chapters.findIndex((_, i) => !seals.has(i))),
      );
    button($("#next"), "Replay this room", "replay", () => go(stage));
  }
  if (seals.size === 5)
    button($("#next"), "Download scroll-keeper seal", "award", () =>
      award().catch(() =>
        note("The illustration is still loading. Try the seal again."),
      ),
    );
  if (focus)
    (
      document.querySelector('[data-act="' + focus + '"]') ||
      $("#next button") ||
      $("#controls button")
    )?.focus({ preventScroll: true });
}
$("#begin").addEventListener("click", (e) => {
  e.preventDefault();
  $("#binding-room").focus();
  $("#binding-room").scrollIntoView();
});
async function start() {
  try {
    const r = await fetch("examples/emaki-ledger.json");
    if (!r.ok) throw Error("delivery");
    data = await r.json();
    if (data.notes.length !== 10 || data.archive.questions !== 2655)
      throw Error("ledger");
    restore();
    render();
  } catch {
    data = undefined;
    $("#readout").textContent = "The ledger is still with the courier.";
    $("#controls").replaceChildren();
    button($("#controls"), "Fetch the ledger", "retry", start);
  }
}
start();
