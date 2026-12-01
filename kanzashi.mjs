const shifts = [
  [
    "pack",
    "Beginner",
    "Fold two clues",
    "Koko needs a place and a time. Pack two notes that support both parts of the reply.",
  ],
  [
    "pool",
    "Intermediate",
    "Open the flower drawer",
    "Find the smallest candidate pool that lets the memory tool return a place and a time.",
  ],
  [
    "score",
    "Advanced",
    "Score the second pin",
    "Use the relevance and overlap scores to predict which pin follows plum.",
  ],
  [
    "dial",
    "Advanced",
    "Outwit the silk moth",
    "The moth loves novelty. Tune the retrieval dial until Koko’s two-slot case answers her actual question.",
  ],
  [
    "third",
    "Expert",
    "The three-pin crown",
    "Koko now wants place, time and ribbon fabric. Compare each remaining note with the entire case before choosing a third.",
  ],
  [
    "order",
    "Expert boss",
    "The moth’s last commission",
    "Help two customers. One needs independent witnesses to the place. Another needs a time that the archive has lost.",
  ],
];
const $ = (selector) => document.querySelector(selector);
const key = "miko-kanzashi-v1";
let old = {};
try {
  old = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
const ids = shifts.map((s) => s[0]);
const flowers = ["plum", "mum", "bell", "snow"];
const seals = new Set(
  (Array.isArray(old.seals) ? old.seals : []).filter((s) => ids.includes(s)),
);
let pack = [...new Set(Array.isArray(old.pack) ? old.pack : [])]
  .filter((k) => flowers.includes(k))
  .slice(0, 2);
const previous =
  Number.isInteger(old.index) && shifts[old.index] ? old.index : 0;
let index =
  location.hash === "#moth"
    ? Math.max(4, previous)
    : location.hash === "#atelier" && previous >= 4
      ? 0
      : previous;
let depth = [2, 3, 4].includes(old.depth) ? old.depth : 2;
const dialValues = [0, 0.2, 0.4, 0.6, 0.8, 1];
let dial = dialValues.includes(old.dial) ? old.dial : 0.8;
let bossDial = dialValues.includes(old.bossDial) ? old.bossDial : 0.8;
let witness = old.witness === true;
let data;
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        index,
        seals: [...seals],
        pack,
        depth,
        dial,
        bossDial,
        witness,
      }),
    );
  } catch {}
}
function tell(text, tone = "") {
  const el = $("#feedback");
  el.textContent = text;
  el.dataset.tone = tone;
}
function button(op, label, cls = "choice", extra = "") {
  return (
    '<button type="button" data-op="' +
    op +
    '" class="' +
    cls +
    '" ' +
    extra +
    ">" +
    label +
    "</button>"
  );
}
function buttons(items) {
  return '<div class="buttons">' + items.join("") + "</div>";
}
function flower(k) {
  return '<span class="flower ' + k + '" aria-hidden="true"></span>';
}
function pin(k, choice, selected = false) {
  const n = data.notes[k];
  return (
    '<button type="button" class="pin" data-op="' +
    choice +
    "-" +
    k +
    '" ' +
    (choice === "pack"
      ? 'draggable="true" aria-pressed="' + selected + '"'
      : "") +
    ">" +
    flower(k) +
    "<b>" +
    n.name +
    "</b><small>" +
    n.source +
    " · " +
    n.text +
    "</small></button>"
  );
}
function pouch(keys, limit = 2, removable = false) {
  let html = '<div class="case" id="pouch" aria-label="Koko’s evidence case">';
  for (let i = 0; i < limit; i++) {
    const k = keys[i],
      n = data.notes[k];
    html +=
      '<div class="pocket">' +
      (n
        ? flower(k) +
          "<span><b>" +
          n.name +
          "</b><small>" +
          n.source +
          " · " +
          n.text +
          "</small></span>" +
          (removable
            ? button(
                "unpin-" + k,
                "Remove",
                "choice",
                'aria-label="Remove ' + n.name + '"',
              )
            : "")
        : "<span>Slot " + (i + 1) + " · empty</span>") +
      "</div>";
  }
  return html + "</div>";
}
function run(d, n) {
  return data.trials.find((t) => t.depth === n && t.diversity === d);
}
function pairNote(picks) {
  const facets = new Set(picks.map((k) => data.notes[k].facet));
  const result = [];
  if (facets.has("place")) result.push("Place · Willow Bridge");
  if (facets.has("time")) result.push("Time · four o’clock");
  if (facets.has("fabric")) result.push("Fabric · ivory silk");
  return (
    '<div class="receipt"><b>Facts supported by these notes</b><p>' +
    result.join(" · ") +
    "</p></div>"
  );
}
function dialBox(id, value) {
  return (
    '<div class="controls"><label for="' +
    id +
    '">Qdrant diversity <output for="' +
    id +
    '">' +
    value.toFixed(1) +
    '</output></label><input type="range" id="' +
    id +
    '" min="0" max="5" step="1" value="' +
    dialValues.indexOf(value) +
    '" aria-valuetext="' +
    value.toFixed(1) +
    '"><span>0 favors query match · 1 favors difference after the first pin</span></div>'
  );
}
function scoreTable() {
  const r = run(0.4, 4);
  return (
    '<table class="board-table"><caption>After packing plum · higher total wins</caption><thead><tr><th>Pin</th><th>Query match</th><th>Overlap with plum</th><th>MMR total</th></tr></thead><tbody>' +
    data.ranked
      .slice(1)
      .map(
        (k) =>
          "<tr><td>" +
          data.notes[k].name +
          "</td><td>" +
          data.relevance[k].toFixed(3) +
          "</td><td>" +
          data.similarity[k].plum.toFixed(3) +
          "</td><td>" +
          r.scores[k].toFixed(3) +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table>"
  );
}
function dialQuery(value) {
  return [
    "from qdrant_client import models",
    "from kanzashi_pouch import open_archive",
    "",
    "db = open_archive()",
    "query = models.NearestQuery(",
    "    nearest=[1.0, 0.0, 0.0],",
    "    mmr=models.Mmr(",
    "        diversity=" + value.toFixed(1) + ",",
    "        candidates_limit=4,",
    "    ),",
    ")",
    'hits = db.query_points("atelier", query=query, limit=2)',
    'print([p.payload["key"] for p in hits.points])',
    "db.close()",
  ].join("\n");
}
function renderGame() {
  const id = ids[index];
  if (id === "pack")
    return (
      '<p>Drag a flower into the case or tap it. The pin keeps its source note attached.</p><div class="pins">' +
      flowers.map((k) => pin(k, "pack", pack.includes(k))).join("") +
      "</div>" +
      pouch(pack, 2, true) +
      buttons([button("deliver", "Send my clues", "action")])
    );
  if (id === "pool") {
    const t = run(0.4, depth);
    return (
      "<p>The memory tool retrieves a shortlist, then the reranker chooses two pins from it. Keep diversity at 0.4 and open one drawer at a time.</p>" +
      buttons(
        [2, 3, 4].map((n) =>
          button(
            "depth-" + n,
            n + " candidates",
            "choice",
            'aria-pressed="' + (depth === n) + '"',
          ),
        ),
      ) +
      '<div class="slip"><b>Available to the reranker</b> · ' +
      data.ranked
        .slice(0, depth)
        .map((k) => data.notes[k].name)
        .join(" → ") +
      "</div>" +
      pouch(t.picks) +
      pairNote(t.picks) +
      buttons([button("keep-pool", "Keep this drawer", "action")])
    );
  }
  if (id === "score")
    return (
      "<p>Plum is the closest first pin. With diversity 0.4, the next score is <b>0.6 × query match − 0.4 × overlap with plum</b>. For bellflower that is about 0.217. Which candidate wins?</p>" +
      scoreTable() +
      '<div class="pins">' +
      data.ranked
        .slice(1)
        .map((k) => pin(k, "pick"))
        .join("") +
      "</div>"
    );
  if (id === "dial") {
    const t = run(dial, 4);
    return (
      "<p>All four pins are available. Move the dial to see the recorded Qdrant result for each setting. The first pin stays fixed.</p>" +
      dialBox("diversity", dial) +
      pouch(t.picks) +
      pairNote(t.picks) +
      buttons([button("send-dial", "Answer where and when", "action")]) +
      '<details class="query-slip"><summary>See the Python behind this dial</summary><p>Install <code>qdrant-client==1.20.0</code> and save <a download href="examples/kanzashi_pouch.py">kanzashi_pouch.py</a> beside your script. Run this query to get the two source keys for the next turn.</p><pre id="dial-query">' +
      dialQuery(dial) +
      "</pre></details>"
    );
  }
  if (id === "third") {
    const t = data.third;
    const keys = Object.keys(t.whole);
    return (
      "<p>Two pins are already packed. A note can repeat the <em>first</em> pin even when it differs from the last one. The overlap penalty uses its highest similarity to any selected pin.</p>" +
      pouch(seals.has("third") ? t.picks : t.picks.slice(0, 2), 3) +
      '<table class="board-table"><caption>Third selection · diversity 0.5</caption><thead><tr><th>Pin</th><th>Score against last only</th><th>Score against full case</th></tr></thead><tbody>' +
      keys
        .map(
          (k) =>
            "<tr><td>" +
            data.notes[k].name +
            "</td><td>" +
            t.last[k].toFixed(4) +
            "</td><td>" +
            t.whole[k].toFixed(4) +
            "</td></tr>",
        )
        .join("") +
      '</tbody></table><div class="pins">' +
      keys.map((k) => pin(k, "third")).join("") +
      "</div>"
    );
  }
  const mode = witness ? "torn" : "witness",
    picks = data.counter[mode][bossDial.toFixed(1)];
  const order = witness
    ? "The timetable is missing from this edition. Where and when should I collect the pin?"
    : "Can two different sources confirm the pickup place?";
  return (
    '<div class="slip"><b>Commission ' +
    (witness ? "2 / 2 · Torn timetable" : "1 / 2 · Bridge keeper") +
    "</b><p>“" +
    order +
    "”</p></div>" +
    dialBox("boss-dial", bossDial) +
    pouch(picks) +
    pairNote(picks) +
    buttons(
      witness
        ? [
            button("guess-time", "Promise four o’clock"),
            button(
              "ask-clock",
              "Give the place and ask for the time",
              "action",
            ),
          ]
        : [button("sign", "Read both sources aloud", "action")],
    )
  );
}
function reward() {
  const el = $("#reward");
  el.replaceChildren();
  if (!seals.has(ids[index])) return;
  if (seals.size === shifts.length) {
    el.innerHTML =
      '<div class="prize"><img src="assets/kanzashi-atelier.webp" alt=""><p><b>Six-petal atelier crest</b></p><p>Koko ties a bellflower to your field notebook.</p>' +
      button("pass", "Download my illustrated crest", "action") +
      " " +
      button("revisit", "Play the last commissions again") +
      ' · <a href="field-note-108.html">Open the field letter</a></div>';
  } else {
    const n = nextIndex();
    el.innerHTML = button("next", "Next fold · " + shifts[n][2] + " →", "next");
  }
}
function nextIndex() {
  const n = shifts.findIndex((s, i) => i > index && !seals.has(s[0]));
  return n < 0 ? shifts.findIndex((s) => !seals.has(s[0])) : n;
}
function render() {
  const [id, level, title, goal] = shifts[index];
  $("#level").textContent = level + " · Fold " + (index + 1);
  $("#title").textContent = title;
  $("#goal").textContent = goal;
  $("#shift").value = id;
  $("#petals").textContent = seals.size + " / 6 petals";
  $("#game").innerHTML = renderGame();
  $("#enter").textContent = seals.size
    ? "Return to Koko’s case →"
    : "Open Koko’s case →";
  reward();
  save();
}
function enter(n) {
  index = n;
  tell("");
  render();
  const h = n >= 4 ? "#moth" : "#atelier";
  if (location.hash !== h) {
    history.replaceState(null, "", h);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
  $("#title").focus({ preventScroll: true });
  $("#moth").scrollIntoView({ block: "start" });
}
function win(message) {
  seals.add(ids[index]);
  render();
  tell("✿ " + message, "win");
}
function hasRoute(keys) {
  return (
    keys.some((k) => data.notes[k].facet === "place") && keys.includes("bell")
  );
}
function setPin(k, drag = false) {
  if (!flowers.includes(k)) return;
  if (pack.includes(k)) {
    if (drag) {
      tell("That note is already in the case.");
      return;
    }
    pack = pack.filter((n) => n !== k);
  } else if (pack.length < 2) pack.push(k);
  else {
    tell("Both slots are full. Remove one pin to make room.", "miss");
    return;
  }
  render();
  tell(pack.length + " / 2 notes packed.");
  $('#game [data-op="pack-' + k + '"]').focus({ preventScroll: true });
}
async function keepPass() {
  const art = $(".painting img");
  await art.decode();
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 540;
  const ctx = c.getContext("2d");
  ctx.drawImage(art, 0, 0, 960, 540);
  ctx.fillStyle = "rgba(78,34,51,.94)";
  ctx.fillRect(0, 380, 960, 160);
  ctx.fillStyle = "#ffda9e";
  ctx.font = "bold 40px Georgia";
  ctx.fillText("Six-petal atelier crest", 35, 444);
  ctx.font = "24px sans-serif";
  ctx.fillStyle = "#fff5dc";
  ctx.fillText("Michi & Koko · Kanzashi Hairpin Atelier", 35, 495);
  const blob = await new Promise((resolve) => c.toBlob(resolve));
  if (!blob) throw Error();
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = "kanzashi-atelier-crest.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function act(op) {
  if (op === "revisit") {
    witness = false;
    bossDial = 0.8;
    enter(5);
    tell(
      "The bridge keeper has brought two new commissions. Your six petals are saved.",
    );
    return;
  }
  if (op === "pass") {
    keepPass().catch(() =>
      tell("The crest could not load its artwork. Try again.", "miss"),
    );
    return;
  }
  if (op === "next") {
    const n = nextIndex();
    if (n >= 0) enter(n);
    return;
  }
  if (op.startsWith("pack-") || op.startsWith("unpin-")) {
    setPin(op.split("-")[1]);
    return;
  }
  if (op === "deliver") {
    if (pack.length < 2)
      tell("Pack two source notes before sending your pouch.", "miss");
    else if (hasRoute(pack))
      win(
        "The place comes from the bridge note. The timetable supplies four o’clock. Koko has evidence for both.",
      );
    else
      tell(
        pack.every((k) => data.notes[k].facet === "place")
          ? "Two true notes say Willow Bridge. Neither gives a time."
          : "Check the facts Koko requested. She needs a place and a time.",
        "miss",
      );
  } else if (op.startsWith("depth-")) {
    depth = Number(op.slice(6));
    render();
    tell("The reranker can choose only from these " + depth + " candidates.");
    $('#game [data-op="' + op + '"]').focus({ preventScroll: true });
  } else if (op === "keep-pool") {
    if (depth === 2)
      tell(
        "Both candidates are place notes. No reranker can retrieve the missing timetable from this pool.",
        "miss",
      );
    else if (depth === 4)
      tell(
        "These pins cover both facts. Try the smaller drawer that also contains the timetable.",
        "miss",
      );
    else
      win(
        "Three candidates are enough here. Bellflower was third in the original ranking and now fits the two-slot pouch.",
      );
  } else if (op.startsWith("pick-")) {
    if (op.slice(5) === run(0.4, 4).picks[1])
      win(
        "Bellflower wins the second slot with 0.217. Its lower overlap makes up for its weaker query match.",
      );
    else
      tell(
        "Read the MMR total. Chrysanthemum matches the query strongly but nearly repeats plum. Camellia has little relevance.",
        "miss",
      );
  } else if (op === "send-dial") {
    const picks = run(dial, 4).picks;
    if (hasRoute(picks))
      win(
        "The measured pair covers place and time. Diversity 0.4 works for this question and archive.",
      );
    else
      tell(
        picks.includes("snow")
          ? "Camellia is different, but its silk swatch supplies no pickup time. Give relevance more weight."
          : "The case repeats the place. Give novelty a little more weight.",
        "miss",
      );
  } else if (op.startsWith("third-")) {
    if (op.slice(6) === data.third.picks[2])
      win(
        "Camellia wins against the full case. Its swatch supplies the requested ivory silk after place and time.",
      );
    else
      tell(
        "Chrysanthemum beats camellia only when plum is forgotten. Compare against the full case.",
        "miss",
      );
  } else if (op === "sign") {
    const picks = data.counter.witness[bossDial.toFixed(1)];
    if (picks.every((k) => data.notes[k].facet === "place")) {
      witness = true;
      render();
      tell(
        "Both the order card and the bridge keeper’s sign name Willow Bridge. Now read the torn-timetable commission.",
      );
    } else
      tell(
        "Read the source lines. A silk swatch cannot corroborate Willow Bridge. Bring two separate place sources.",
        "miss",
      );
  } else if (op === "guess-time")
    tell(
      "The timetable was removed. A time from an earlier commission is unsupported in this one.",
      "miss",
    );
  else if (op === "ask-clock")
    win(
      "Willow Bridge is supported. The agent leaves the time open and asks for a current timetable.",
    );
}
$("#enter").addEventListener("click", () => {
  $("#title").focus({ preventScroll: true });
  $("#moth").scrollIntoView({ block: "start" });
});
$("#shift").addEventListener("change", (e) =>
  enter(ids.indexOf(e.target.value)),
);
$("#moth").addEventListener("click", (e) => {
  const b = e.target.closest("[data-op]");
  if (b) act(b.dataset.op);
});
$("#game").addEventListener("input", (e) => {
  const slider = e.target;
  if (slider.id !== "diversity" && slider.id !== "boss-dial") return;
  const value = dialValues[Number(slider.value)];
  if (slider.id === "diversity") dial = value;
  else bossDial = value;
  const picks =
    slider.id === "diversity"
      ? run(dial, 4).picks
      : data.counter[witness ? "torn" : "witness"][bossDial.toFixed(1)];
  slider.setAttribute("aria-valuetext", value.toFixed(1));
  $("output").textContent = value.toFixed(1);
  $("#game .case").outerHTML = pouch(picks);
  $("#game .receipt").outerHTML = pairNote(picks);
  if (slider.id === "diversity") $("#dial-query").textContent = dialQuery(dial);
  tell("");
  save();
});
$("#game").addEventListener("dragstart", (e) => {
  const pin = e.target.closest('[data-op^="pack-"]');
  if (pin) e.dataTransfer.setData("text/plain", pin.dataset.op);
});
$("#game").addEventListener("dragover", (e) => {
  if (index === 0 && e.target.closest(".case")) e.preventDefault();
});
$("#game").addEventListener("drop", (e) => {
  if (index !== 0 || !e.target.closest(".case")) return;
  e.preventDefault();
  const op = e.dataTransfer.getData("text/plain");
  if (op.startsWith("pack-")) setPin(op.slice(5), true);
});
async function openAtelier() {
  try {
    const res = await fetch("examples/kanzashi-pouch.json");
    if (!res.ok) throw Error(res.status);
    data = await res.json();
    $("#shift").innerHTML = shifts
      .map(
        ([id, , name], i) =>
          '<option value="' + id + '">' + (i + 1) + ". " + name + "</option>",
      )
      .join("");
    $("#shift").disabled = false;
    $("#game").setAttribute("aria-busy", "false");
    render();
    if (location.hash === "#moth")
      $("#moth").scrollIntoView({ block: "start" });
  } catch {
    $("#game").setAttribute("aria-busy", "false");
    $("#game").textContent = "The flower drawer could not load. ";
    const b = document.createElement("button");
    b.textContent = "Reopen the flower drawer";
    b.addEventListener("click", openAtelier, { once: true });
    $("#game").append(b);
  }
}
openAtelier();
