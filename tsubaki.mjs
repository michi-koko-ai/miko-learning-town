import { mountPress } from "./tsubaki-press.mjs";
const $ = (id) => document.getElementById(id),
  book = JSON.parse($("native").textContent);
const tasks = [
  {
    id: "queue",
    label: "Guest list",
    title: "Hang one new name tile",
    job: "Add Kuri at the end. Every guest currently on the wall must keep their place. Compare a fresh append with stamping Michi’s entire morning list.",
  },
  {
    id: "fee",
    label: "Price lantern",
    title: "Hang a lantern with an unknown price",
    job: "The festival needs the fee field to stay on the board. Its amount should be explicitly unknown. Removing the field means this booth has no fee entry.",
  },
  {
    id: "farewell",
    label: "Ink spirit",
    title: "Catch the spirit moving the name tiles",
    job: "Yuzu is going home. Remove only Yuzu and tie a gold farewell ribbon. The notice must keep the other guests. The spirit can change who is sitting at Michi’s remembered position.",
  },
];
const methods = {
  copy_list: [
    "Stamp my old list",
    "This Merge Patch supplies the whole guests array from Michi’s morning copy.",
  ],
  append: [
    "Add one name tile",
    "The /- position appends to the array as it exists when the server applies the patch.",
  ],
  check_seal: [
    "Use the morning seal",
    "This append also requires the board’s current tag to match the morning tag.",
  ],
  refresh_append: [
    "Read, reseal, append",
    "Michi gets the current board and sends its tag with the append.",
  ],
  erase: [
    "Merge a blank fee",
    "A null member in a JSON Merge Patch tells the receiver to remove that member.",
  ],
  unknown: [
    "Write an unknown fee",
    "JSON Patch replace stores the value null at the existing fee field.",
  ],
  remove: [
    "Lift the fee tile",
    "JSON Patch remove takes the field off the board.",
  ],
  bare_index: [
    "Lift my remembered tile",
    "Remove the guest at the position in the morning copy.",
  ],
  guard: [
    "Test before lifting",
    "First draft a gold ribbon. Then test whether the remembered position still contains Yuzu before removing it.",
  ],
  refresh_guard: [
    "Read, find Yuzu, test",
    "Read the live board again. Find Yuzu’s current position, test it, then remove that tile in the same patch.",
  ],
};
let current = 0,
  pick = null,
  done = false;
const earned = new Set();
try {
  const old = JSON.parse(localStorage.getItem("tsubaki-seals-v1"));
  if (Array.isArray(old))
    for (const t of tasks) {
      if (!old.includes(t.id)) break;
      earned.add(t.id);
    }
} catch {}
const savedState = (key) => {
  try {
    return JSON.parse(localStorage.getItem("miko-tsubaki-" + key + "-v1"));
  } catch {
    return null;
  }
};
const storeState = (key, data) => {
  try {
    localStorage.setItem("miko-tsubaki-" + key + "-v1", JSON.stringify(data));
  } catch {}
};
function rememberFloor() {
  storeState("floor", {
    index: current,
    visitor: $("visitor").value,
    method: pick?.method,
    guess: $("prediction").value,
    done,
  });
}
function paint(where, board) {
  const box = $(where);
  box.replaceChildren();
  const tiles = document.createElement("div");
  tiles.className = "tiles";
  for (const g of board.guests) {
    const tile = document.createElement("span");
    tile.textContent = g;
    tiles.append(tile);
  }
  const line = document.createElement("p");
  line.textContent =
    "Fee · " +
    (Object.hasOwn(board, "fee")
      ? board.fee === null
        ? "unknown (null)"
        : board.fee + " coins"
      : "no fee field") +
    " · Ribbon · " +
    board.ribbon;
  if (where === "wall") {
    const ink = $("sign-ink");
    ink.textContent =
      tasks[current].id === "fee"
        ? line.textContent
        : board.guests.join(" · ") + " / " + board.ribbon + " ribbon";
    ink.classList.remove("print");
    void ink.offsetWidth;
    ink.classList.add("print");
  }
  box.append(tiles, line);
}
function selectTask(i) {
  current = i;
  const t = tasks[i];
  $("floor").textContent = "Floor " + (i + 1) + " of 3";
  $("case").textContent = t.title;
  $("placard").textContent = t.label;
  $("job").textContent = t.job;
  const cases = book.filter(
    (c) => c.task === t.id && c.visitor === $("visitor").value,
  );
  pick = null;
  done = false;
  paint("morning", cases[0].morning.board);
  paint("wall", cases[0].before);
  $("methods").replaceChildren(
    ...cases.map((c) => {
      const b = document.createElement("button");
      b.textContent = methods[c.method][0];
      b.onclick = () => selectMethod(c, b);
      return b;
    }),
  );
  $("paper").hidden =
    $("record").hidden =
    $("next").hidden =
    $("retry").hidden =
    $("result-title").hidden =
      true;
  $("message").textContent = "";
  $("tabs").replaceChildren(
    ...tasks.map((t, j) => {
      const b = document.createElement("button");
      b.textContent =
        (earned.has(t.id) ? "✿ " : "") + (j + 1) + " · " + t.label;
      b.disabled = j > earned.size;
      b.setAttribute("aria-pressed", String(i === j));
      b.onclick = () => selectTask(j);
      return b;
    }),
  );
  $("battle-ticket").hidden = $("press-battle").hidden = earned.size < 2;
  $("loft-ticket").hidden = $("pi-room").hidden = earned.size !== 3;
  $("earned").textContent = earned.size + " / 3 camellia seals";
  rememberFloor();
}
function selectMethod(c, b, focus = true) {
  if (done) selectTask(current);
  pick = c;
  for (const a of $("methods").children)
    a.setAttribute("aria-pressed", String(a.textContent === b.textContent));
  $("paper").hidden = false;
  $("kind").textContent =
    c.attempt.kind +
    (c.attempt.ifMatch ? " · If-Match " + c.attempt.ifMatch : "");
  $("patch").textContent = JSON.stringify(c.attempt.patch, null, 2);
  $("explain").textContent = methods[c.method][1];
  $("prediction").value = "";
  $("message").textContent = "";
  if (focus) $("prediction").focus({ preventScroll: true });
  rememberFloor();
}
$("stamp").onclick = () => {
  if (!pick || done) return;
  const predicted = $("prediction").value;
  if (!predicted) {
    $("message").textContent =
      "Predict what the stamp will do before pressing it.";
    return;
  }
  const c = pick,
    status = c.attempt.status,
    outcome = status !== 200 ? "stop" : c.delivered ? "deliver" : "other";
  done = true;
  rememberFloor();
  paint("wall", c.final.board);
  $("result-title").hidden = $("record").hidden = $("retry").hidden = false;
  $("message").textContent =
    (outcome === predicted
      ? "You read the stamp correctly. "
      : "Compare your prediction with the wall. ") +
    (outcome === "deliver"
      ? "The request is fulfilled."
      : outcome === "stop"
        ? "The press kept the entire previous notice."
        : "The edit was accepted. One detail on the board misses the guest’s request.");
  $("wire").textContent =
    "PATCH → " + status + " · Read back " + c.final.tag + ".";
  $("why").textContent =
    status === 412
      ? "Koko’s write advanced the board seal. Read the board and use the new seal."
      : status === 409
        ? "Michi tested a position that now holds a different guest. Both the earlier ribbon change and the removal were discarded."
        : c.method === "copy_list" && !c.delivered
          ? "Michi replaced the whole list. Sora’s newer name disappeared."
          : c.task === "fee" && !c.delivered
            ? "The fee field is missing. The guest needs a field whose stored value is null."
            : c.task === "farewell" && !c.delivered
              ? "The morning index was reused for another guest. Read the correct position and guard the removal."
              : methods[c.method][1];
  $("record-text").textContent = JSON.stringify(
    {
      before: c.before,
      request: c.attempt.patch,
      status,
      after: c.final.board,
      goal: c.target,
    },
    null,
    2,
  );
  $("cmd").textContent =
    "python tsubaki-sign-house.py --case " +
    [c.task, c.visitor, c.method].join(" ");
  if (c.delivered && outcome === predicted) {
    earned.add(tasks[current].id);
    try {
      localStorage.setItem("tsubaki-seals-v1", JSON.stringify([...earned]));
    } catch {}
    $("battle-ticket").hidden = $("press-battle").hidden = earned.size < 2;
    $("loft-ticket").hidden = $("pi-room").hidden = earned.size !== 3;
    $("earned").textContent = earned.size + " / 3 camellia seals";
    $("message").textContent += " Camellia seal earned!";
    if (current === 2)
      $("message").textContent +=
        " Take your seals upstairs to Pi’s woodblock loft.";
    $("next").hidden = current === 2;
    for (const [i, b] of [...$("tabs").children].entries()) {
      b.disabled = i > earned.size;
      b.textContent =
        (earned.has(tasks[i].id) ? "✿ " : "") +
        (i + 1) +
        " · " +
        tasks[i].label;
    }
  }
};
$("prediction").onchange = rememberFloor;
$("visitor").onchange = () => selectTask(current);
$("next").onclick = () => selectTask(current + 1);
$("retry").onclick = () => selectTask(current);
const cuts = JSON.parse($("pi-book").textContent);
const titles = [
  "Two disjoint impressions",
  "Two linked impressions on one block",
  "Two presses in sequence",
  "The stale second press",
  "Carve the final gate once",
];
for (const [i, row] of cuts.entries())
  $("pi-plan").add(new Option(titles[i], row.id));
let press = 0;
function piPlan() {
  return cuts.find((row) => row.id === $("pi-plan").value);
}
function resetPi() {
  const plan = piPlan();
  press = 0;
  $("pi-sign").textContent = plan.initial;
  $("pi-call").textContent = JSON.stringify(plan.trace[0].edits, null, 2);
  $("pi-prediction").value = "";
  $("pi-go").disabled = false;
  $("pi-out").textContent = "";
  $("pi-prediction").disabled = false;
}
$("pi-plan").onchange = resetPi;
$("pi-rewind").onclick = resetPi;
$("pi-go").onclick = () => {
  const plan = piPlan(),
    guess = $("pi-prediction").value;
  if (!guess) {
    $("pi-out").textContent =
      "Predict the gate left on the sign after the final press.";
    return;
  }
  const tick = plan.trace[press++];
  $("pi-sign").textContent = tick.after;
  $("pi-prediction").disabled = true;
  $("pi-out").textContent =
    "Press " + press + " · " + tick.status + ". " + tick.message;
  if (press === plan.trace.length) {
    const final = plan.final.split("\n")[0].slice(6);
    $("pi-go").disabled = true;
    $("pi-out").textContent +=
      " The gate is " +
      final +
      ". " +
      (guess === final
        ? "Your carving forecast matched."
        : "Compare the originals that each press received.");
  } else {
    $("pi-call").textContent = JSON.stringify(plan.trace[press].edits, null, 2);
    $("pi-out").textContent += " The next tool call reads this new sign.";
  }
};
const custom = JSON.parse($("studio-book").textContent),
  rack = [],
  names = { P: "Plum → Wave", W: "Wave → Bridge", R: "White → Red" };
function rackDraw() {
  $("my-blocks").replaceChildren(
    ...rack.map((key) => {
      const li = document.createElement("li");
      li.textContent = names[key];
      return li;
    }),
  );
  for (const button of $("blocks").children)
    button.disabled = rack.includes(button.dataset.key);
  $("unpick").disabled = rack.length === 0;
  $("rack-msg").textContent = "";
  $("my-calls").replaceChildren();
  $("pi-command").textContent = "";
  storeState("rack", {
    tiles: rack,
    a: $("split-1").checked,
    b: $("split-2").checked,
  });
}
$("blocks").onclick = (e) => {
  const key = e.target.closest("button")?.dataset.key;
  if (!Object.hasOwn(names, key) || rack.includes(key)) return;
  rack.push(key);
  rackDraw();
};
$("unpick").onclick = () => {
  rack.pop();
  rackDraw();
};
$("clear-blocks").onclick = () => {
  rack.length = 0;
  $("split-1").checked = $("split-2").checked = false;
  rackDraw();
};
for (const id of ["split-1", "split-2"]) $(id).onchange = rackDraw;
$("carve").onclick = () => {
  if (rack.length !== 3) {
    $("rack-msg").textContent = "Place all three different blocks on the rack.";
    return;
  }
  const cuts = Number($("split-1").checked) + 2 * Number($("split-2").checked);
  const plan = custom.find(
    (x) => x.id === "studio-" + rack.join("") + "-" + cuts,
  );
  $("my-calls").replaceChildren(
    ...plan.trace.map((row, i) => {
      const li = document.createElement("li");
      li.textContent =
        "Call " +
        (i + 1) +
        " · " +
        row.status +
        " → " +
        row.after.trim().split("\n").join(" · ");
      return li;
    }),
  );
  const delivered = plan.final === "Gate: Bridge\nRibbon: red\n";
  $("rack-msg").textContent = delivered
    ? plan.trace.length === 2
      ? "Two-call camellia earned! The gate and ribbon both match the order."
      : "The sign is correct. Can one call stamp the ribbon and one gate change together?"
    : "Check the first refused call. Each old text must exist when that call reads the sign.";
  $("pi-command").textContent = "node tsubaki-pi-stamps.mjs --plan " + plan.id;
};
const oldRack = savedState("rack");
if (
  Array.isArray(oldRack?.tiles) &&
  oldRack.tiles.length <= 3 &&
  new Set(oldRack.tiles).size === oldRack.tiles.length &&
  oldRack.tiles.every((k) => Object.hasOwn(names, k))
) {
  rack.push(...oldRack.tiles);
  $("split-1").checked = oldRack.a === true;
  $("split-2").checked = oldRack.b === true;
}
rackDraw();
resetPi();
const saved = savedState("floor");
const index =
  Number.isInteger(saved?.index) &&
  saved.index >= 0 &&
  saved.index < tasks.length &&
  saved.index <= earned.size
    ? saved.index
    : 0;
if (["arrival", "quiet", "ribbon"].includes(saved?.visitor))
  $("visitor").value = saved.visitor;
selectTask(index);
const resumeCase = book.find(
  (c) =>
    c.task === tasks[index].id &&
    c.visitor === $("visitor").value &&
    c.method === saved?.method,
);
if (resumeCase) {
  const btn = [...$("methods").children].find(
    (b) => b.textContent === methods[resumeCase.method][0],
  );
  selectMethod(resumeCase, btn, false);
  if (["deliver", "other", "stop"].includes(saved.guess))
    $("prediction").value = saved.guess;
  if (saved.done === true && $("prediction").value) $("stamp").click();
  rememberFloor();
}
$("visitor").disabled = false;
mountPress();
