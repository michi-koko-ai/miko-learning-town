import {
  guests,
  configs,
  first,
  last,
  desk,
  pairs,
  placeNames,
  actionNames,
  edges,
  moves,
  follow,
  witnessed,
  repairOk,
  faultKeys,
  atlas,
  shift,
  audit,
  same,
  review,
  seals,
  seal,
  sealOk,
} from "./examples/mizuhiki.mjs";
const $ = (s) => document.querySelector(s),
  storage = "miko-mizuhiki-v1";
const name = { ume: "Ume ✿", sora: "Sora ☾" },
  guestText = (v) => name[v] || "—",
  btn = (a, t, on) =>
    '<button type="button" class="input-act" data-act="' +
    a +
    '"' +
    (on === undefined ? "" : ' aria-pressed="' + on + '"') +
    ">" +
    t +
    "</button>";
const fmt = (k) =>
  k === "both"
    ? "Give both jobs"
    : k === "one"
      ? "Choose one job"
      : k === "all"
        ? "Wait for both"
        : "Release on either";
const initial = () => ({
  floor: 0,
  desk: [],
  worker: "ume",
  cord: "ume",
  tag: "sora",
  repairs: [],
  round: 0,
  phase: "fault",
  fault: [],
  repair: [],
  split: "both",
  join: "all",
  freeNet: false,
  audits: [],
  caseNo: 0,
  freeShift: false,
  shiftKey: configs[0],
  forecast: { count: "", last: "", contract: "" },
  beat: -1,
  seals: [],
  sealRule: "any",
  cordMask: 1,
  tagMask: 1,
});
let sealMessage = "",
  s = initial(),
  notice = "",
  book = null,
  loading = false,
  bookError = false;
function restore() {
  let v;
  try {
    v = JSON.parse(localStorage.getItem(storage));
  } catch {}
  if (!v || typeof v !== "object") return;
  const n = initial();
  try {
    if (Array.isArray(v.desk)) {
      desk(v.desk);
      n.desk = v.desk;
    }
  } catch {}
  for (const k of ["worker", "cord", "tag"])
    if (guests.includes(v[k])) n[k] = v[k];
  const ready = desk(n.desk).complete;
  if (ready && Array.isArray(v.repairs))
    for (const [i, r] of v.repairs.slice(0, 2).entries()) {
      if (!repairOk(r, i)) break;
      n.repairs.push(r);
    }
  n.round = v.round === 1 && n.repairs.length ? 1 : 0;
  n.freeNet = v.freeNet === true && n.repairs.length === 2;
  if (["one", "both"].includes(v.split)) n.split = v.split;
  if (["each", "all"].includes(v.join)) n.join = v.join;
  const faultKey = faultKeys[n.round];
  try {
    if (Array.isArray(v.fault)) {
      follow(faultKey, v.fault);
      n.fault = v.fault;
    }
  } catch {}
  if (witnessed(n.round, n.fault) && ["wiring", "repair"].includes(v.phase))
    n.phase = v.phase;
  if (n.freeNet || n.phase === "repair")
    try {
      if (Array.isArray(v.repair)) {
        follow(n.split + "/" + n.join, v.repair);
        n.repair = v.repair;
      }
    } catch {}
  if (n.repairs.length === 2 && Array.isArray(v.audits))
    for (const [i, r] of v.audits.slice(0, 4).entries()) {
      if (!same(r, audit(configs[i]))) break;
      n.audits.push(r);
    }
  n.caseNo =
    Number.isInteger(v.caseNo) &&
    v.caseNo >= 0 &&
    v.caseNo <= Math.min(3, n.audits.length)
      ? v.caseNo
      : 0;
  n.freeShift = v.freeShift === true && n.audits.length === 4;
  n.shiftKey =
    n.freeShift && configs.includes(v.shiftKey)
      ? v.shiftKey
      : configs[n.caseNo];
  const pred = v.forecast;
  if (
    pred &&
    ["", "0", "1", "2"].includes(pred.count) &&
    ["", "none", "tag", "full"].includes(pred.last) &&
    ["", "yes", "no"].includes(pred.contract)
  )
    n.forecast = {
      count: pred.count,
      last: pred.last,
      contract: pred.contract,
    };
  if (
    Number.isInteger(v.beat) &&
    v.beat >= -1 &&
    v.beat < shift(n.shiftKey).length
  )
    n.beat = v.beat;
  if (n.audits.length === 4 && Array.isArray(v.seals))
    for (const [i, r] of v.seals.slice(0, 3).entries()) {
      if (!sealOk(r, i)) break;
      n.seals.push(r);
    }
  if (seals.includes(v.sealRule)) n.sealRule = v.sealRule;
  for (const k of ["cordMask", "tagMask"])
    if (Number.isInteger(v[k]) && v[k] >= 0 && v[k] <= 3) n[k] = v[k];
  n.floor = Math.min(
    [0, 1, 2].includes(v.floor) ? v.floor : 0,
    n.repairs.length === 2 ? 2 : ready ? 1 : 0,
  );
  s = n;
}
const save = () => {
  try {
    localStorage.setItem(storage, JSON.stringify(s));
  } catch {}
};
const put = (id, value) => ($(id).innerHTML = value);
function title(rank, mission, job) {
  $("#rank").textContent = rank;
  $("#mission").textContent = mission;
  $("#job").textContent = job;
}
function scene(labels, next, token, left, koko, michi) {
  document.querySelectorAll("[data-place]").forEach((b, i) => {
    b.firstElementChild.textContent = labels[i];
    b.toggleAttribute("data-next", next === b.dataset.place);
  });
  $("#token").textContent = token;
  $("#token").style.left = left + "%";
  $(".koko").style.left = koko + "%";
  $(".michi").style.left = michi + "%";
}
function stamp(g) {
  return (
    '<span class="stamp ' +
    (g === "sora" ? "blue" : "") +
    '">' +
    guestText(g) +
    "</span>"
  );
}
function orderOptions(kind, values, selected) {
  return values
    .map((v) => btn(kind + "-" + v, guestText(v), v === selected))
    .join("");
}
function bits(list) {
  return guests.reduce(
    (mask, g, i) => mask | (list.includes(g) ? 1 << i : 0),
    0,
  );
}
function pairKey(d, rule) {
  return bits(d.cord) + "/" + bits(d.tag) + "/" + rule;
}
async function openBook() {
  if (book || loading) return;
  loading = true;
  bookError = false;
  try {
    const res = await fetch("examples/mizuhiki-native.json");
    if (!res.ok) throw Error();
    const data = await res.json();
    if (
      data.versions?.langgraph !== "1.2.24" ||
      data.versions?.SNAKES !== "0.9.33" ||
      Object.keys(data.pairs || {}).length !== 32 ||
      !configs.every(
        (k) => data.nets?.[k]?.moves && Array.isArray(data.shifts?.[k]),
      )
    )
      throw Error();
    for (const k of configs)
      if (!same(data.nets[k], atlas(k)) || !same(data.shifts[k], shift(k)))
        throw Error();
    for (let c = 0; c < 4; c++)
      for (let t = 0; t < 4; t++)
        for (const rule of ["any", "same"])
          if (
            !same(
              data.pairs[c + "/" + t + "/" + rule],
              seal(rule, c, t).offered,
            )
          )
            throw Error();
    book = data;
  } catch {
    bookError = true;
  } finally {
    loading = false;
    render();
  }
}
const list = (x) => (x.length ? x.map(stamp).join("") : "Empty");
function deskRoom(d) {
  const stage = !d.made.length
    ? 0
    : d.made.length === 1
      ? 1
      : !d.held
        ? 2
        : d.complete
          ? 4
          : 3;
  const lead = [
    "Give Michi Ume’s cord ticket",
    "Give Koko Sora’s address ticket",
    "Two results. One parcel?",
    "Finish both guests’ parcels",
    "Two gifts on the shelf",
  ][stage];
  const brief = [
    "The first guest is Ume, whose ticket has a plum blossom. Walk to the cord table and let Michi tie the first cord.",
    "Sora’s moon ticket arrives while Ume is waiting. Visit the tag desk and let Koko write Sora’s address.",
    "Bring the pieces to the parcel stand. The model suggested sending them. Decide whether the two names allow it.",
    "Choose a guest before making a missing piece. At the stand, select the cord and tag to send. You may finish either guest first.",
    "Both parcels went to their own guests. On the next floor you will decide when the workers should join.",
  ][stage];
  title("Apprentice · Two guests", lead, brief);
  const ws = d.made.at(-1)?.split("/"),
    already = d.delivered.length;
  scene(
    ["Tie a cord", "Write a tag", "Check the parcel"],
    ["cord", "tag", "pack", null, null][stage],
    stage === 2 ? "✿ + ☾ ?" : stage === 4 ? "✿ · ☾" : "",
    54,
    ws?.[0] === "tag" ? 40 : 74,
    ws?.[0] === "cord" ? 12 : 5,
  );
  let ui = "";
  if (stage < 2)
    ui = btn(
      stage === 0 ? "cord" : "tag",
      stage === 0 ? "Tie Ume’s cord" : "Write Sora’s tag",
    );
  if (stage === 2)
    ui =
      '<p class="slip">Cord · ' +
      stamp("ume") +
      " &nbsp; Tag · " +
      stamp("sora") +
      "</p>" +
      btn("hold", "Hold both pieces") +
      btn("pack", "Send to the parcel stand");
  if (stage === 3) {
    const cg = d.cord.includes(s.cord) ? s.cord : d.cord[0],
      tg = d.tag.includes(s.tag) ? s.tag : d.tag[0];
    ui =
      "<fieldset><legend>Whose piece will you make?</legend>" +
      orderOptions("worker", guests, s.worker) +
      '</fieldset><div class="actions">' +
      btn("cord", "Tie a cord") +
      btn("tag", "Write a tag") +
      "</div><fieldset><legend>Pick two pieces for one parcel</legend><b>Cord</b> " +
      (orderOptions("pickcord", d.cord, cg) || "Table empty") +
      "<br><b>Tag</b> " +
      (orderOptions("picktag", d.tag, tg) || "Desk empty") +
      "</fieldset>" +
      btn("pack", "Wrap the selected pair");
  }
  put("#controls", ui);
  $("#next").innerHTML =
    stage === 4 ? btn("floor-1", "Meet Musubi at the loom →") : "";
  $("#drawing").textContent = "Match the tickets before sending";
  $("#drawing-kind").textContent = "Tool results → harness check → guest";
  const valid = pairs(d.cord, d.tag),
    any = pairs(d.cord, d.tag, "any");
  put(
    "#diagram",
    '<div class="cards"><article><b>Michi · tied cords</b><div>' +
      list(d.cord) +
      "</div></article><article><b>Koko · written tags</b><div>" +
      list(d.tag) +
      "</div></article><article><b>Same-guest pairs</b><div>" +
      (valid.map((v) => stamp(v.split("/")[0])).join("") || "None ready") +
      "</div></article><article><b>Sent parcels</b><div>" +
      list(d.delivered) +
      "</div></article></div>" +
      (stage >= 2
        ? '<p class="loop">Checking only the piece types would allow ' +
          any.length +
          " pairing" +
          (any.length === 1 ? "" : "s") +
          ". Checking guest IDs allows " +
          valid.length +
          ".</p>"
        : ""),
  );
  $("#shelf").textContent = already
    ? d.delivered.map(guestText).join(" · ")
    : "Empty";
}
function knotEffect(held = false) {
  const knot = $("#flying-knot");
  knot.textContent = held ? "✿ ≠ ☾" : "✿";
  knot.className = "";
  void knot.offsetWidth;
  knot.className = held ? "hold-flight" : "tie-flight";
}
function workDesk(act) {
  const d = desk(s.desk);
  if (d.complete) return;
  if (act === "cord" || act === "tag") {
    const early = !d.held,
      need =
        d.made.length === 0 ? "cord" : d.made.length === 1 ? "tag" : "pack";
    if (early && act !== need) {
      notice =
        need === "pack"
          ? "Check the two names at the parcel stand."
          : "Follow the highlighted station for this ticket.";
      return;
    }
    const g = early ? (act === "cord" ? "ume" : "sora") : s.worker,
      entry = act + "/" + g;
    if (d.made.includes(entry)) {
      notice =
        "That piece is already made. Choose the other guest or the other table.";
      return;
    }
    s.desk.push(entry);
    notice =
      (act === "cord"
        ? "Michi tied the cord for "
        : "Koko wrote the tag for ") +
      guestText(g) +
      ". The tool returned the guest ID.";
    return;
  }
  if (act !== "pack" && act !== "hold") return;
  const a = d.cord.includes(s.cord) ? s.cord : d.cord[0],
    b = d.tag.includes(s.tag) ? s.tag : d.tag[0];
  if (!a || !b) {
    notice = "Bring one tied cord and one written tag to the stand.";
    return;
  }
  const valid = pairs(d.cord, d.tag);
  if (book && !same(valid, book.pairs[pairKey(d, "same")])) {
    notice = "The native pairing disagrees. Reload before sending.";
    return;
  }
  if (a !== b) {
    const entry = "hold/" + a + "/" + b;
    if (!s.desk.includes(entry)) s.desk.push(entry);
    knotEffect(true);
    notice =
      "The harness held both pieces. " +
      guestText(a) +
      " owns the cord and " +
      guestText(b) +
      " owns the tag. Both stay on their tables.";
    return;
  }
  s.desk.push("wrap/" + a + "/" + b);
  knotEffect();
  notice =
    "Parcel sent to " +
    guestText(a) +
    ". The harness consumed only this guest’s cord and tag.";
}
const wiring = (pre, split, join) =>
  "<fieldset><legend>Dispatch</legend>" +
  btn(pre + "split-both", fmt("both"), split === "both") +
  btn(pre + "split-one", fmt("one"), split === "one") +
  "</fieldset><fieldset><legend>Release rule</legend>" +
  btn(pre + "join-all", fmt("all"), join === "all") +
  btn(pre + "join-each", fmt("each"), join === "each") +
  "</fieldset>";
function stepDiagram(key, pos, steps) {
  const [a, b] = key.split("/");
  return (
    '<p class="path"><b>Order</b> → ' +
    fmt(a) +
    " → <b>Michi / Koko</b> → " +
    fmt(b) +
    ' → <b>Parcel</b></p><ol class="threadboard">' +
    placeNames
      .map(
        (x, i) =>
          "<li " +
          (pos[i] !== "0" ? "data-full" : "") +
          "><small>" +
          x +
          "</small><b>" +
          ("● ".repeat(Number(pos[i])) || "○") +
          "</b><span>" +
          pos[i] +
          " ticket" +
          (pos[i] === "1" ? "" : "s") +
          "</span></li>",
      )
      .join("") +
    "</ol><p><b>Your moves</b> · " +
    (steps.map((n) => actionNames[n]).join(" → ") || "Guest has just arrived") +
    "</p>"
  );
}
function loom() {
  const i = s.round,
    free = s.freeNet,
    fix = s.phase === "repair" || free,
    wiringUp = s.phase === "wiring" && !free;
  const key = fix ? s.split + "/" + s.join : faultKeys[i],
    steps = fix ? s.repair : s.fault,
    pos = follow(key, steps),
    enabled = moves(key, pos);
  const saw = !free && witnessed(i, s.fault),
    won = !free && s.repairs.length > i && fix && pos === last;
  title(
    free
      ? "Journeyman · Open loom"
      : "Journeyman · Tangle " + (i + 1) + " of 2",
    free
      ? "Weave your own route"
      : i === 0
        ? "Musubi’s missing ribbon"
        : "The parcel that slipped away",
    free
      ? "Choose the number of jobs and the release rule. Follow any enabled move, then explore a different order."
      : fix
        ? "Deliver exactly one parcel with both pieces. Follow the work tickets through your repaired loom."
        : wiringUp
          ? "The guest ordered both pieces. Set the dispatch and release rules, then test the repair from a fresh order."
          : i === 0
            ? "Musubi, the knot spirit, sent the order to only one worker. Wind the loom until all possible moves run out. Find the missing job."
            : "Musubi tied a release string to each worker. Send one parcel while the other worker still has a ticket. Inspect the shelf.",
  );
  scene(
    ["Cord worker", "Tag worker", "Parcel release"],
    null,
    pos[5] !== "0" ? "Parcel × " + pos[5] : "Musubi",
    i === 0 ? 38 : 56,
    38,
    11,
  );
  $("#shelf").textContent =
    pos[5] + " parcel" + (pos[5] === "1" ? "" : "s") + " on this loom";
  let ui = "";
  if (wiringUp || free) ui += wiring("loom-", s.split, s.join);
  if (wiringUp) ui += btn("repair-start", "Thread the repaired loom");
  else {
    ui +=
      '<div class="actions">' +
      Object.keys(enabled)
        .map((n) => btn("move-" + n, actionNames[n]))
        .join("") +
      "</div>";
    if (!Object.keys(enabled).length)
      ui +=
        '<p class="slip">' +
        (pos === last
          ? "One parcel, all tickets cleared."
          : "No enabled moves. Count the pieces still waiting.") +
        "</p>";
    if (saw && !fix)
      ui +=
        "<fieldset><legend>What happened?</legend>" +
        btn("reason-stuck", "A required piece never arrives") +
        btn("reason-early", "A parcel left too early") +
        "</fieldset>";
    if (fix && pos === last && !free && !won)
      ui += btn("file-repair", "Give Musubi the finished parcel");
    if (steps.length && !won) ui += btn("rewind-loom", "Rewind this order");
  }
  put("#controls", ui);
  put(
    "#next",
    won
      ? (i === 0
          ? btn("other-tangle", "Follow the loose release string →")
          : btn("floor-2", "Open the night-shift ledger →")) +
          (i === 1 ? btn("open-loom", "Play the open loom") : "")
      : free
        ? btn("floor-2", "Visit the night shift →") +
          btn("replay-tangles", "Replay Musubi’s tangles")
        : "",
  );
  $("#drawing").textContent = "Where each work ticket is waiting";
  $("#drawing-kind").textContent = "One order · live token diagram";
  let diagram = stepDiagram(key, pos, steps);
  if (free) {
    const a = atlas(key);
    diagram +=
      "<p><b>" +
      Object.keys(a.moves).length +
      " reachable layouts.</b> Every layout can finish with one clean parcel · " +
      (a.finish_from_all ? "yes" : "no") +
      ". Every parcel clears the other tickets · " +
      (a.proper ? "yes" : "no") +
      ". Unusable moves · " +
      (a.dead.map((x) => actionNames[x]).join(", ") || "none") +
      ".</p>";
  }
  put("#diagram", diagram);
}
function workLoom(a) {
  const fix = s.phase === "repair" || s.freeNet,
    key = fix ? s.split + "/" + s.join : faultKeys[s.round],
    steps = fix ? s.repair : s.fault,
    pos = follow(key, steps);
  if (a.startsWith("move-")) {
    const move = a.slice(5);
    if (!Object.hasOwn(moves(key, pos), move)) {
      notice = "That move is waiting for its input tickets.";
      return;
    }
    steps.push(move);
    notice =
      actionNames[move] + ". The beads show which tickets are still waiting.";
    return;
  }
  if (a.startsWith("reason-")) {
    const wanted = s.round === 0 ? "stuck" : "early";
    if (!witnessed(s.round, s.fault) || a.slice(7) !== wanted) {
      notice = "Look at the parcel shelf and the tickets left on the loom.";
      return;
    }
    s.phase = "wiring";
    [s.split, s.join] = faultKeys[s.round].split("/");
    notice =
      "You found the tangle. Change the wiring for a guest who wants both pieces.";
    return;
  }
  if (a === "repair-start") {
    if (s.split !== "both" || s.join !== "all") {
      notice =
        "This guest needs both jobs issued and both results at release. Check the two settings.";
      return;
    }
    s.repair = [];
    s.phase = "repair";
    notice = "New order on the repaired loom.";
    return;
  }
  if (a === "file-repair") {
    if (!repairOk({ fault: s.fault, repair: s.repair }, s.round)) return;
    s.repairs[s.round] = { fault: [...s.fault], repair: [...s.repair] };
    knotEffect();
    notice =
      "Musubi loosens a loop. One parcel arrived and every work ticket is clear.";
    return;
  }
  if (a === "other-tangle" || a === "replay-tangles") {
    s.round = a === "other-tangle" ? 1 : 0;
    s.freeNet = false;
    s.phase = "fault";
    s.fault = [];
    s.repair = [];
    notice = "A new guest is at the loom.";
    return;
  }
  if (a === "open-loom") {
    s.freeNet = true;
    s.split = "both";
    s.join = "all";
    s.repair = [];
    notice = "All four wirings are yours to try.";
    return;
  }
  if (a === "rewind-loom") {
    if (fix) s.repair = [];
    else s.fault = [];
    notice = "One fresh ticket is back at the entrance.";
    return;
  }
  if (a.startsWith("loom-")) {
    const [, kind, value] = a.split("-");
    s[kind] = value;
    s.repair = [];
    notice = "Wiring changed. One new order is ready.";
    return;
  }
}
const chooses = (id, caption, vals, sel) =>
  "<label>" +
  caption +
  '<select data-field="' +
  id +
  '">' +
  [["", "Choose…"], ...vals]
    .map(
      ([v, t]) =>
        '<option value="' +
        v +
        '" ' +
        (v === sel ? "selected" : "") +
        ">" +
        t +
        "</option>",
    )
    .join("") +
  "</select></label>";
const receipts = (arr) =>
  arr.length ? arr.map((r) => r.join(" + ")).join(" / ") : "None";
const cfgTitles = [
  "One parcel for two workers",
  "The address desk alone",
  "Two releases for one guest",
  "A tidy but incomplete gift",
];
function night() {
  const key = s.shiftKey,
    [split, join] = key.split("/"),
    frames = shift(key),
    f = s.beat >= 0 ? frames[s.beat] : null,
    p = s.forecast,
    done = s.beat === frames.length - 1;
  title(
    s.freeShift
      ? "Master · Open night shift"
      : "Master · Shift " + (s.caseNo + 1) + " of 4",
    s.freeShift ? "Run a different night shift" : cfgTitles[s.caseNo],
    "This guest ordered one gift with a cord and a tag. " +
      (split === "both"
        ? "Michi needs two steps for the cord. Koko needs one for the tag."
        : "Only Koko receives a job. She can write the tag in one step.") +
      " " +
      (join === "all"
        ? "The wrapper waits for both workers."
        : "Each worker can trigger the wrapper.") +
      " Predict the receipts, then advance the runtime.",
  );
  scene(
    ["Cord takes two steps", "Tag takes one step", "Advance runtime"],
    s.beat >= 0 && !done ? "pack" : null,
    f?.ran.includes("wrap") ? "Guest receipt" : "",
    69,
    40,
    12,
  );
  $("#shelf").textContent = f ? receipts(f.receipts) : "Awaiting shift";
  let ui = s.freeShift ? wiring("graph-", split, join) : "";
  ui +=
    '<fieldset><legend>Predict the guest’s ledger</legend><div class="picks">' +
    chooses(
      "count",
      "How many receipts?",
      [
        ["0", "Zero"],
        ["1", "One"],
        ["2", "Two"],
      ],
      p.count,
    ) +
    chooses(
      "last",
      "What is on the last?",
      [
        ["none", "No receipt"],
        ["tag", "Tag alone"],
        ["full", "Cord and tag"],
      ],
      p.last,
    ) +
    chooses(
      "contract",
      "Exactly one complete gift?",
      [
        ["yes", "Yes"],
        ["no", "No"],
      ],
      p.contract,
    ) +
    '</div></fieldset><div class="actions">' +
    btn("start", "Start this shift") +
    (s.beat >= 0 && !done ? btn("tick", "Turn one step") : "") +
    (done ? btn("file-shift", "Check the native ledger") : "") +
    "</div>";
  if (bookError)
    ui +=
      "<p>The native book could not be opened. " +
      btn("book", "Reopen the record book") +
      "</p>";
  put("#controls", ui);
  put(
    "#next",
    s.freeShift
      ? btn("revisit", "Revisit the four shifts")
      : s.audits[s.caseNo]
        ? s.caseNo < 3
          ? btn("next-shift", "Take the next night order →")
          : btn("free-shift", "Try the open night shift")
        : "",
  );
  $("#drawing").textContent = "What the wrapping tool could see";
  $("#drawing-kind").textContent = "LangGraph · one row per runtime step";
  put(
    "#diagram",
    '<p class="path">Dispatch → Workers read the current state → Their results become visible together → Next step</p>' +
      (f
        ? frames
            .slice(0, s.beat + 1)
            .map(
              (r, i) =>
                '<div class="frame-row ' +
                (s.beat === i ? "current" : "") +
                '"><b>' +
                (i
                  ? "Step " + i + " · " + r.ran.join(" + ")
                  : "Guest arrives") +
                "</b> · Pieces now visible: " +
                (r.marks.join(" + ") || "none") +
                " · Guest receipts so far: " +
                receipts(r.receipts) +
                "</div>",
            )
            .join("")
        : "<p>Start the shift to watch each worker and each guest receipt appear.</p>") +
      (done
        ? "<p><b>Runtime returned.</b> Compare the list of receipts to the guest’s order.</p>"
        : ""),
  );
}
function resetPrediction() {
  s.beat = -1;
  s.forecast = { count: "", last: "", contract: "" };
}
function workNight(a) {
  const expected = audit(s.shiftKey),
    p = s.forecast;
  if (a === "start") {
    if (!s.freeShift && Object.values(p).some((v) => !v)) {
      notice = "Predict all three parts of the ledger first.";
      return;
    }
    s.beat = 0;
    notice = "A fresh shift is ready.";
    return;
  }
  if (a === "tick") {
    if (s.beat < 0) {
      notice = "Start the shift to admit the order.";
      return;
    }
    s.beat = Math.min(s.beat + 1, expected.frames.length - 1);
    notice = "Read the new row in the runtime diagram.";
    return;
  }
  if (a === "file-shift") {
    if (!book) {
      openBook();
      notice = "Open the native record book, then check the ledger again.";
      return;
    }
    if (!same(expected.frames, book.shifts[s.shiftKey])) {
      notice = "The browser and native runtime disagree. Reload the book.";
      return;
    }
    const ok =
      p.count === String(expected.count) &&
      p.last ===
        (expected.last.length === 0
          ? "none"
          : expected.last.length === 2
            ? "full"
            : "tag") &&
      p.contract === (expected.contract ? "yes" : "no");
    if (!s.freeShift && !ok) {
      notice =
        "The native run matches the diagram. Recheck each receipt, including any earlier incomplete delivery.";
      return;
    }
    if (!s.freeShift) s.audits[s.caseNo] = expected;
    notice =
      "Matched the native LangGraph ledger. " +
      (expected.contract
        ? "The guest got exactly one complete parcel."
        : expected.count
          ? "Read every receipt before promising the guest a complete parcel."
          : "The graph returned with a tag on the desk and no guest receipt.");
    return;
  }
  if (["next-shift", "free-shift", "revisit"].includes(a)) {
    s.freeShift = a === "free-shift";
    s.caseNo = a === "next-shift" ? s.caseNo + 1 : 0;
    s.shiftKey = configs[s.caseNo];
    resetPrediction();
    notice = "Fresh night order.";
    return;
  }
  if (a.startsWith("graph-")) {
    const [, kind, val] = a.split("-"),
      [x, y] = s.shiftKey.split("/");
    s.shiftKey = kind === "split" ? val + "/" + y : x + "/" + val;
    resetPrediction();
    notice = "New wiring for the open shift.";
    return;
  }
}
const sealNames = {
  any: "Match piece types",
  ume: "Allow Ume only",
  same: "Match guest IDs",
};
function showSeals() {
  const goal = [
    "Demonstrate an unsafe delivery. Use the type-only seal and find an extra pairing.",
    "Demonstrate a missed delivery. Use the Ume-only seal and find a valid pairing it refuses.",
    "Certify the matching-ID seal across all 16 possible tray layouts.",
    "Plum-blossom seal earned. Explore any arrangement.",
  ][s.seals.length];
  const test = seal(s.sealRule, s.cordMask, s.tagMask);
  const chips = (kind, mask) =>
    guests
      .map((g, i) =>
        btn("mask-" + kind + "-" + i, guestText(g), !!(mask & (1 << i))),
      )
      .join("");
  const pretty = (arr) =>
    arr.length
      ? arr
          .map((pair) => pair.split("/").map(guestText).join(" + "))
          .join(" · ")
      : "None";
  put(
    "#seal-game",
    '<p class="slip">' +
      goal +
      "</p><fieldset><legend>Change the harness rule</legend>" +
      seals
        .map((r) => btn("seal-" + r, sealNames[r], r === s.sealRule))
        .join("") +
      "</fieldset><fieldset><legend>Toggle the pieces on each table</legend><b>Cords</b> " +
      chips("cord", s.cordMask) +
      "<br><b>Tags</b> " +
      chips("tag", s.tagMask) +
      '</fieldset><div class="cards"><article><b>Seal permits</b><p>' +
      pretty(test.offered) +
      "</p></article><article><b>Guest orders allow</b><p>" +
      pretty(test.wanted) +
      "</p></article></div>" +
      btn("test-seal", "Test all 16 layouts") +
      (bookError ? btn("book", "Reopen the record book") : ""),
  );
  $("#seal-status").textContent =
    (sealMessage ? sealMessage + " " : "") +
    s.seals.length +
    " / 3 seal trials filed.";
}
function playSeals(a) {
  if (a.startsWith("seal-")) s.sealRule = a.slice(5);
  else if (a.startsWith("mask-")) {
    const [, kind, i] = a.split("-");
    s[kind + "Mask"] ^= 1 << Number(i);
  } else {
    if (!book) {
      openBook();
      sealMessage = "Open the native book, then test again.";
      return;
    }
    const r = seal(s.sealRule, s.cordMask, s.tagMask),
      advance = sealOk(r, s.seals.length);
    if (advance) s.seals.push(r);
    sealMessage =
      r.unsafe +
      " of 16 layouts allow a wrong guest pair. " +
      r.missed +
      " of 16 withhold a matching pair. " +
      (advance
        ? "Trial filed."
        : s.seals.length === 3
          ? "Free trial checked."
          : "Change the seal or the pieces to show the requested case.");
    return;
  }
  sealMessage = "";
}
function render() {
  const d = desk(s.desk),
    earned =
      Number(d.complete) +
      Number(s.repairs.length === 2) +
      Number(s.audits.length === 4);
  $("#game").hidden = false;
  $("#awards").textContent = earned + " / 3 knots";
  $("#souvenir").hidden = earned !== 3;
  if (earned === 3) showSeals();
  document.querySelectorAll("[data-floor]").forEach((b) => {
    const n = Number(b.dataset.floor);
    b.disabled = n > Math.min(earned, 2);
    if (n === s.floor) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  [() => deskRoom(d), loom, night][s.floor]();
  $("#feedback").textContent = notice;
  save();
}
function go(n) {
  s.floor = n;
  notice = "";
  render();
  $("#mission").focus();
  if (n === 2) openBook();
}
$("#game").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  let a = b.dataset.act;
  if (b.dataset.floor !== undefined) return go(Number(b.dataset.floor));
  if (a?.startsWith("floor-")) return go(Number(a.slice(6)));
  const place = b.dataset.place;
  if (place) {
    if (s.floor === 0) a = place;
    if (s.floor === 1) {
      const fix = s.phase === "repair" || s.freeNet,
        k = fix ? s.split + "/" + s.join : faultKeys[s.round],
        possible = moves(k, follow(k, fix ? s.repair : s.fault));
      const choices =
        place === "cord"
          ? ["tie", "send_cord"]
          : place === "tag"
            ? ["label", "send_tag"]
            : ["wrap", "post_tag", "post_cord", "fork"];
      const action = choices.find((v) => Object.hasOwn(possible, v));
      if ((s.phase === "wiring" && !s.freeNet) || !action) {
        notice =
          "This station has no enabled move. Use the work tickets beside the loom.";
        render();
        return;
      }
      a = "move-" + action;
    }
    if (s.floor === 2) {
      if (place !== "pack") {
        notice =
          place === "cord"
            ? "Michi threads the cord, then ties it on a later step."
            : "Koko can finish the address on her first worker step.";
        render();
        return;
      }
      a = s.beat < 0 ? "start" : "tick";
    }
  }
  if (!a) return;
  if (a.startsWith("mask-") || a.startsWith("seal-") || a === "test-seal") {
    playSeals(a);
    render();
    return;
  }
  if (a === "book") {
    openBook();
    notice = "Opening the native record book.";
  } else if (s.floor === 0) {
    if (/^(worker|pickcord|picktag)-/.test(a)) {
      const [k, v] = a.split("-");
      s[{ worker: "worker", pickcord: "cord", picktag: "tag" }[k]] = v;
      notice = "Selected " + guestText(v) + ".";
    } else workDesk(a);
  } else if (s.floor === 1) workLoom(a);
  else workNight(a);
  render();
  if (a === "next-shift" || a === "other-tangle") $("#mission").focus();
  else if (b.dataset.act && !b.isConnected)
    document
      .querySelector('[data-act="' + a + '"]')
      ?.focus({ preventScroll: true });
});
$("#controls").addEventListener("change", (e) => {
  const k = e.target.dataset.field;
  if (!k) return;
  s.forecast[k] = e.target.value;
  notice = "Prediction updated.";
  render();
  $('[data-field="' + k + '"]').focus({ preventScroll: true });
});
$("#save").addEventListener("click", () => {
  const j = {
    version: 1,
    desk: s.desk,
    delivered: desk(s.desk).delivered,
    repairs: s.repairs,
    audits: s.audits,
    seals: s.seals,
  };
  try {
    review(j);
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(j, null, 2)], { type: "application/json" }),
    );
    const l = document.createElement("a");
    l.href = url;
    l.download = "mizuhiki-journal.json";
    l.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    notice = "Knot journal checked and saved.";
  } catch {
    notice = "A work ticket needs another check.";
  }
  render();
});
restore();
render();
if (s.floor === 2 || s.audits.length === 4) openBook();
