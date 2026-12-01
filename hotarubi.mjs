const shifts = [
  [
    "light",
    "First shift",
    "Light a ticket",
    "Store the plum receipt in the filter. Tap the three lanterns printed on its stub.",
  ],
  [
    "dark",
    "Beginner",
    "Catch a dark firefly",
    "Find one dark mark that lets the tool skip a guestbook read.",
  ],
  [
    "proof",
    "Intermediate",
    "The tanuki’s borrowed glow",
    "Tell a real signature from a false positive. Inspect both tickets before signing your report.",
  ],
  [
    "budget",
    "Advanced",
    "Fit the bridge rail",
    "Use the shortest rail that answers all 132 visitors with at most 15 exact archive reads.",
  ],
  [
    "late",
    "Expert",
    "A boat after midnight",
    "The guestbook changed after the lanterns were set. Find a reliable answer for the late boat.",
  ],
  [
    "repair",
    "Expert boss",
    "The lantern thief",
    "Remove plum’s receipt without losing matcha’s memory. Test your repair on the survivor.",
  ],
];
const key = "miko-hotarubi-v1";
const $ = (s) => document.querySelector(s);
const opt = (op, label, cls = "choice", extra = "") =>
  '<button type="button" class="' +
  cls +
  '" data-op="' +
  op +
  '" ' +
  extra +
  ">" +
  label +
  "</button>";
const rows = (items) => '<div class="actions">' + items.join("") + "</div>";
let data,
  saved = {};
try {
  saved = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
const ids = shifts.map((s) => s[0]);
const seals = new Set(
  Array.isArray(saved.seals) ? saved.seals.filter((s) => ids.includes(s)) : [],
);
const checked = new Set(
  Array.isArray(saved.checked)
    ? saved.checked.filter((s) => s === "plum" || s === "collision")
    : [],
);
const active = new Set(
  Array.isArray(saved.active)
    ? saved.active.filter((n) => Number.isInteger(n) && n >= 1 && n <= 12)
    : [],
);
const previous =
  Number.isInteger(saved.index) &&
  saved.index >= 0 &&
  saved.index < shifts.length
    ? saved.index
    : 0;
let index =
  location.hash === "#night"
    ? previous >= 4
      ? previous
      : 4
    : location.hash === "#gate" && previous >= 4
      ? 0
      : previous;
let width = [12, 24, 48].includes(saved.width) ? saved.width : 12;
let repair = ["clear", "rebuild"].includes(saved.repair) ? saved.repair : "";
let currentTicket = "collision";
const survivors = ["sakura", "matcha", "koi"];
const rehung = new Set(
  Array.isArray(saved.rehung)
    ? saved.rehung.filter((k) => survivors.includes(k))
    : [],
);
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        index,
        seals: [...seals],
        checked: [...checked],
        active: [...active],
        width,
        repair,
        rehung: [...rehung],
      }),
    );
  } catch {}
}
function note(message, tone = "") {
  $("#feedback").textContent = message;
  $("#feedback").dataset.tone = tone;
}
function board(on, targets = [], action = "") {
  const grid = Array.from({ length: 12 }, (_, i) => {
    const n = i + 1,
      lit = on.includes(n),
      marked = targets.includes(n);
    const label =
      "Lantern " +
      n +
      ", " +
      (lit ? "lit" : "dark") +
      (marked ? ", marked on the ticket" : "");
    const style = "lamp" + (lit ? " on" : "") + (marked ? " target" : "");
    return action
      ? opt(
          action + "-" + n,
          n,
          style,
          'aria-label="' + label + '" aria-pressed="' + lit + '"',
        )
      : '<span class="' +
          style +
          '" aria-label="' +
          label +
          '" role="img">' +
          n +
          "</span>";
  });
  return (
    '<div class="board" aria-label="Twelve lanterns">' +
    grid.join("") +
    '</div><p class="legend">Gold glows. Green is dark. A dashed ring marks a position on the current ticket.</p>'
  );
}
function stub(name) {
  return (
    '<p class="slip"><b>' +
    name +
    "</b> · Check lamps " +
    data.cases[name].positions.join(" · ") +
    "</p>"
  );
}
function body(id) {
  const rail = data.sizes[0].lit;
  if (id === "light")
    return (
      stub("plum") +
      board([...active], data.cases.plum.positions, "lamp") +
      rows([opt("hang", "Hang the ticket", "action")])
    );
  if (id === "dark")
    return (
      "<p>Four real receipts are now on the rail. Tap a <b>dark, marked</b> lantern on this new stub.</p>" +
      stub(data.miss) +
      board(rail, data.cases[data.miss].positions, "probe")
    );
  if (id === "proof") {
    const name = currentTicket === "plum" ? "plum" : data.collision;
    return (
      "<p>Two visitors show glowing marks. Pick a stub and open the exact book. A repeated hash can mark the same lamp twice.</p>" +
      rows([
        opt(
          "pick-collision",
          "Tanuki’s ticket",
          "choice",
          'aria-pressed="' + (currentTicket === "collision") + '"',
        ),
        opt(
          "pick-plum",
          "Plum ticket",
          "choice",
          'aria-pressed="' + (currentTicket === "plum") + '"',
        ),
      ]) +
      stub(name) +
      board(rail, data.cases[name].positions) +
      rows([opt("lookup", "Open the guestbook", "action")]) +
      '<div class="receipt"><b>Receipts inspected · ' +
      checked.size +
      " / 2</b><p>" +
      (checked.has("collision")
        ? data.collision + " → no signed receipt. "
        : "") +
      (checked.has("plum") ? "plum → signed by Michi." : "") +
      "</p></div>" +
      rows([
        opt("swear", "Report both signed"),
        opt("report", "Report only plum signed"),
      ])
    );
  }
  if (id === "budget") {
    const result = data.sizes.find((s) => s.width === width);
    return (
      "<p>Try a rail length. Four visitors have receipts. The other 128 still need correct answers.</p>" +
      rows(
        data.sizes.map((s) =>
          opt(
            "size-" + s.width,
            s.width + " lamps",
            "choice",
            'aria-pressed="' + (width === s.width) + '"',
          ),
        ),
      ) +
      '<div class="receipt"><b>' +
      result.reads +
      " exact reads / " +
      result.requests +
      ' visitors</b><meter class="meter" min="0" max="132" value="' +
      result.reads +
      '" aria-label="Archive reads"></meter><p>' +
      result.falsePositives +
      " absent visitors lit every mark. " +
      (result.requests - result.reads) +
      " archive reads skipped.</p></div>" +
      rows([opt("fit", "Install this rail", "action")])
    );
  }
  if (id === "late")
    return (
      "<p>The boat brings " +
      data.late.key +
      ". Its signed receipt is in guestbook revision 2. The gate still displays revision 1.</p>" +
      stub(data.late.key) +
      board(rail, data.cases[data.late.key].positions) +
      rows([
        opt("skip", "Trust the dark lamp"),
        opt("exact", "Look up the new receipt", "action"),
      ])
    );
  const deleted = data.deleted;
  const shown =
    repair === "clear"
      ? deleted.unsafe
      : repair === "rebuild"
        ? [...new Set([...rehung].flatMap((k) => data.cases[k].positions))]
        : rail;
  return (
    "<p>The leaf tanuki takes the plum slip. Lamp 4 belongs to both plum and matcha. Choose a repair, then probe matcha.</p>" +
    rows([
      opt(
        "clear",
        "Extinguish plum’s three lamps",
        "choice",
        'aria-pressed="' + (repair === "clear") + '"',
      ),
      opt(
        "rebuild",
        "Relight from surviving receipts",
        "choice",
        'aria-pressed="' + (repair === "rebuild") + '"',
      ),
    ]) +
    (repair === "rebuild"
      ? '<div class="receipt"><b>Restamp the surviving guestbook · ' +
        rehung.size +
        " / 3</b><p>Drag each signed stub onto the rail, or tap it to light its positions.</p>" +
        rows(
          [...survivors, "plum"].map((k) =>
            opt(
              "stamp-" + k,
              (rehung.has(k) ? "✓ " : "") +
                k +
                (k === "plum" ? " · cancelled" : " · signed"),
              "choice",
              'draggable="true" aria-pressed="' + rehung.has(k) + '"',
            ),
          ),
        ) +
        "</div>"
      : "") +
    stub(deleted.harmed) +
    board(shown, data.cases[deleted.harmed].positions) +
    rows([opt("test", "Test the matcha receipt", "action")])
  );
}
function prize() {
  const a = $("#reward"),
    id = shifts[index][0];
  a.replaceChildren();
  if (!seals.has(id)) return;
  const next = shifts.findIndex((s, i) => i > index && !seals.has(s[0]));
  const first = shifts.findIndex((s) => !seals.has(s[0]));
  if (first >= 0)
    a.innerHTML = opt(
      "next",
      "Next shift · " + shifts[next < 0 ? first : next][2] + " →",
      "next",
    );
  else
    a.innerHTML =
      '<div class="prize"><b>✧ Keeper of the Fireflies</b><p>Six fireflies light the bridge. Michi stamps your night pass.</p>' +
      opt("download", "Keep my illustrated pass", "action") +
      ' · <a href="field-note-107.html">Read the field letter</a></div>';
}
function render() {
  const [id, rank, title, objective] = shifts[index];
  $("#rank").textContent = rank + " · Shift " + (index + 1);
  $("#shift-title").textContent = title;
  $("#objective").textContent = objective;
  $("#marks").textContent = seals.size + " / 6 fireflies";
  $("#shift").value = id;
  $("#enter").textContent = seals.size
    ? "Return to the lantern rail →"
    : "Light the first ticket →";
  $("#task").innerHTML = body(id);
  prize();
  save();
}
function enter(n, move = true) {
  index = n;
  currentTicket = "collision";
  note("");
  render();
  const hash = n >= 4 ? "#night" : "#gate";
  if (location.hash !== hash) {
    history.replaceState(null, "", hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
  if (move) {
    $("#shift-title").focus({ preventScroll: true });
    $("#night").scrollIntoView({ block: "start" });
  }
}
function win(message) {
  seals.add(shifts[index][0]);
  render();
  note("✧ " + message, "win");
}
async function pass() {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext("2d");
  const art = $(".intro img");
  await art.decode();
  ctx.drawImage(art, 0, 0, 960, 540);
  ctx.fillStyle = "rgba(10,39,39,.9)";
  ctx.fillRect(0, 386, 960, 154);
  ctx.fillStyle = "#ffdf8b";
  ctx.font = "bold 38px Georgia";
  ctx.fillText("Keeper of the Fireflies", 35, 442);
  ctx.font = "23px sans-serif";
  ctx.fillStyle = "#fff7da";
  ctx.fillText(
    "Michi & Koko · Six lantern shifts at Hotarubi Guestbook",
    35,
    490,
  );
  const blob = await new Promise((resolve) => canvas.toBlob(resolve));
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "hotarubi-night-pass.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function act(op) {
  if (op === "download") {
    pass().catch(() =>
      note("The artwork is still loading. Try the pass again.", "miss"),
    );
    return;
  }
  if (op === "next") {
    const n = shifts.findIndex((s, i) => i > index && !seals.has(s[0]));
    enter(n >= 0 ? n : shifts.findIndex((s) => !seals.has(s[0])));
    return;
  }
  if (op.startsWith("lamp-")) {
    const n = Number(op.slice(5));
    if (active.has(n)) active.delete(n);
    else active.add(n);
    $("#task").innerHTML = body("light");
    $('#task [data-op="' + op + '"]').focus({ preventScroll: true });
    note("");
    save();
    return;
  }
  if (op === "hang") {
    const positions = data.cases.plum.positions;
    if (
      active.size === positions.length &&
      positions.every((n) => active.has(n))
    )
      win(
        "Plum now lights 1, 4 and 5. These shared bits remember where to check.",
      );
    else
      note(
        "Compare the numbered stub with the gold lamps. Light each marked position and turn any extra lamp off.",
        "miss",
      );
  } else if (op.startsWith("probe-")) {
    const n = Number(op.slice(6));
    if (!data.cases[data.miss].positions.includes(n))
      note("That lamp is outside this ticket’s hash positions.", "miss");
    else if (data.sizes[0].lit.includes(n))
      note(
        "That mark glows. Another ticket may have lit it. Find a dark mark on this stub.",
        "miss",
      );
    else
      win(
        "Lamp " +
          n +
          " is dark. Every stored ticket lit all its marks, so this ticket cannot be in this edition.",
      );
  } else if (op.startsWith("pick-")) {
    currentTicket = op.slice(5);
    render();
    note("Inspect the selected stub.");
    $('#task [data-op="' + op + '"]').focus({ preventScroll: true });
  } else if (op === "lookup") {
    checked.add(currentTicket);
    render();
    note(
      currentTicket === "plum"
        ? "The exact guestbook names Michi."
        : "The exact guestbook has no receipt for the tanuki’s ticket.",
    );
    $('#task [data-op="lookup"]').focus({ preventScroll: true });
  } else if (op === "report" || op === "swear") {
    if (checked.size < 2)
      note(
        "Open both receipts. A claim about each guest needs evidence.",
        "miss",
      );
    else if (op === "swear")
      note(
        "The tanuki borrowed the glow from other tickets. Only plum has a signed receipt.",
        "miss",
      );
    else
      win(
        "A filter positive means maybe. The exact guestbook distinguishes a signature from a collision.",
      );
  } else if (op.startsWith("size-")) {
    width = Number(op.slice(5));
    render();
    note("Compare the read count with the 15-read budget.");
    $('#task [data-op="' + op + '"]').focus({ preventScroll: true });
  } else if (op === "fit") {
    if (width === 24)
      win(
        "24 lamps used 13 reads. Twelve lamps exceeded the budget and 48 would take twice the rail.",
      );
    else
      note(
        width === 12
          ? "55 reads exceed the 15-read budget."
          : "Six reads meet the budget. Can you do it on a shorter rail?",
        "miss",
      );
  } else if (op === "exact")
    win(
      "The revision-2 guestbook names Koko. A negative result only rules out members of the set the filter represents.",
    );
  else if (op === "skip")
    note(
      "The new boat arrived after the old filter was built. Its dark mark would hide a real receipt.",
      "miss",
    );
  else if (op.startsWith("stamp-") && index === 5 && repair === "rebuild") {
    const name = op.slice(6);
    if (!survivors.includes(name)) {
      note(
        "Plum has left the signed book. Hang the three surviving stubs.",
        "miss",
      );
      return;
    }
    rehung.add(name);
    render();
    note(name + " lights " + data.cases[name].positions.join(", ") + ".");
    $('#task [data-op="' + op + '"]').focus({ preventScroll: true });
  } else if (op === "clear" || op === "rebuild") {
    if (repair !== op) rehung.clear();
    repair = op;
    render();
    note(
      op === "clear"
        ? "Plum’s marked lamps went dark. Try matcha."
        : "A fresh rail starts dark. Relight it from the signed stubs.",
    );
    $('#task [data-op="' + op + '"]').focus({ preventScroll: true });
  } else if (op === "test") {
    if (!repair)
      note("Choose a repair before probing the surviving receipt.", "miss");
    else if (repair === "clear")
      note(
        "Matcha’s lamp 4 is now dark, even though Michi’s receipt still exists. That creates a false negative.",
        "miss",
      );
    else if (rehung.size < survivors.length)
      note(
        "The new rail covers " +
          rehung.size +
          " of three surviving receipts. Hang the remaining signed stubs before opening the gate.",
        "miss",
      );
    else
      win(
        "Matcha’s marks glow and its exact receipt names Michi. The tanuki left a firefly for the new gate.",
      );
  }
}
$("#enter").addEventListener("click", () => {
  $("#night").scrollIntoView({ block: "start" });
  $("#shift-title").focus({ preventScroll: true });
});
$("#shift").addEventListener("change", (e) =>
  enter(ids.indexOf(e.target.value)),
);
$("#night").addEventListener("click", (e) => {
  const b = e.target.closest("[data-op]");
  if (b) act(b.dataset.op);
});
$("#task").addEventListener("dragstart", (e) => {
  const stamp = e.target.closest('[data-op^="stamp-"]');
  if (stamp) e.dataTransfer.setData("text/plain", stamp.dataset.op);
});
$("#task").addEventListener("dragover", (e) => {
  if (repair === "rebuild" && e.target.closest(".board")) e.preventDefault();
});
$("#task").addEventListener("drop", (e) => {
  if (!e.target.closest(".board")) return;
  e.preventDefault();
  const op = e.dataTransfer.getData("text/plain");
  if (op.startsWith("stamp-")) act(op);
});
async function start() {
  try {
    const res = await fetch("examples/hotarubi-guestbook.json");
    if (!res.ok) throw Error(res.status);
    data = await res.json();
    $("#shift").innerHTML = shifts
      .map(
        ([id, , title], i) =>
          '<option value="' + id + '">' + (i + 1) + ". " + title + "</option>",
      )
      .join("");
    $("#shift").disabled = false;
    $("#task").setAttribute("aria-busy", "false");
    render();
    if (location.hash === "#night")
      $("#night").scrollIntoView({ block: "start" });
  } catch {
    $("#task").setAttribute("aria-busy", "false");
    $("#task").textContent = "The guestbook did not arrive. ";
    const btn = document.createElement("button");
    btn.textContent = "Fetch the guestbook again";
    btn.addEventListener("click", start, { once: true });
    $("#task").append(btn);
  }
}
start();
