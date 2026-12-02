import { check, paths, firstConflict } from "./examples/katanuki/history.mjs";
import { openFerry } from "./katanuki-ferry.mjs";
const $ = (id) => document.getElementById(id);
const { manual, native, verdicts } = JSON.parse($("candy-data").textContent);
const all = [...manual, ...native];
const stamps = new Map();
let ferryCount = 0;
function updateTownStamp() {
  try {
    if (stamps.size === all.length && ferryCount === 3)
      localStorage.setItem("miko-katanuki-complete-v1", "true");
    else localStorage.removeItem("miko-katanuki-complete-v1");
  } catch {
    /* A street visit can be played in temporary memory. */
  }
}
const shelfKey = "miko-katanuki-receipts-v1";
function restoreBook() {
  try {
    const saved = JSON.parse(localStorage.getItem(shelfKey));
    if (!Array.isArray(saved)) return;
    for (const ticket of saved) {
      if (!ticket || typeof ticket !== "object") continue;
      const p = all.find((row) => row.id === ticket.id);
      if (!p) continue;
      const verdict = verdicts.find((row) => row.id === p.id)?.result;
      if (
        verdict === "Ok" &&
        Array.isArray(ticket.order) &&
        ticket.order.length === p.ops.length &&
        !check(p, ticket.order).reason
      )
        stamps.set(p.id, { id: p.id, order: [...ticket.order] });
      if (
        verdict === "Illegal" &&
        ticket.impossible === true &&
        paths(p).length === 0
      )
        stamps.set(p.id, { id: p.id, impossible: true });
    }
  } catch {
    /* The current shift also works with storage disabled. */
  }
}
function keepStamp(p, legal) {
  restoreBook();
  stamps.set(
    p.id,
    legal ? { id: p.id, order: [...rail] } : { id: p.id, impossible: true },
  );
  try {
    localStorage.setItem(shelfKey, JSON.stringify([...stamps.values()]));
  } catch {
    /* A private shift still earns a receipt book in this tab. */
  }
}
let index = 0,
  rail = [],
  searched = false,
  attempted = false,
  message = "";
function say(el, text) {
  const li = document.createElement("li");
  li.textContent = text;
  el.append(li);
}
function reset(i) {
  index = i;
  rail = [];
  searched = false;
  attempted = false;
  message = "";
  draw();
}
function draw() {
  const p = all[index] || playerHistory,
    stock = check(p, rail).stock;
  $("cases").value = p.id;
  $("title").textContent = p.label;
  $("level").textContent =
    index === all.length
      ? "Your own tool history"
      : index < 2
        ? "Beginner · Ordering tools"
        : index < 4
          ? "Intermediate · Overlap and stock"
          : index < 8
            ? "Advanced · Find a contradiction"
            : "Expert · Measured tool history";
  $("timeline").replaceChildren();
  const end = Math.max(...p.ops.map((o) => o.end));
  $("cards").replaceChildren();
  for (const op of p.ops) {
    const li = document.createElement("li"),
      text = document.createElement("span"),
      lane = document.createElement("div"),
      bar = document.createElement("i");
    text.textContent =
      op.id +
      " · " +
      op.kind +
      " → " +
      op.out +
      " (" +
      op.call +
      "–" +
      op.end +
      ")";
    lane.className = "line";
    bar.className = "bar";
    bar.style.left = (100 * (op.call - 1)) / end + "%";
    bar.style.width = (100 * (op.end - op.call)) / end + "%";
    lane.append(bar);
    li.append(text, lane);
    $("timeline").append(li);
    const b = document.createElement("button");
    b.dataset.guest = op.id;
    b.textContent = op.id + " · " + op.kind;
    b.disabled = rail.includes(op.id);
    b.onclick = () => {
      attempted = true;
      const test = check(p, [...rail, op.id]);
      if (test.reason) message = test.reason;
      else {
        rail.push(op.id);
        message = op.id + " fits at this point in the history.";
      }
      draw();
      const next =
        Array.from($("cards").children).find(
          (el) => el.dataset.guest === op.id && !el.disabled,
        ) ||
        $("cards").querySelector("button:enabled") ||
        $("approve");
      next.focus({ preventScroll: true });
    };
    $("cards").append(b);
  }
  $("rail").textContent = rail.length
    ? rail.join(" → ")
    : "The rail is empty. Choose the first slip.";
  $("stock").textContent =
    "Initial tray " + p.start + " · Stock after your slips " + stock;
  $("why").textContent = message;
  $("undo").disabled = !rail.length;
  $("clear").disabled = !attempted;
  $("search").disabled = !attempted;
  $("approve").disabled = rail.length !== p.ops.length;
  $("reject").disabled = !searched;
  $("next").disabled = !stamps.has(p.id) || index >= all.length - 1;
  $("branches").replaceChildren();
  if (searched) {
    for (const o of p.ops) {
      const w = paths(p, [o.id]);
      say(
        $("branches"),
        o.id +
          " first · " +
          (w.length
            ? w.length +
              " complete ordering" +
              (w.length === 1 ? "" : "s") +
              " fits. Example: " +
              w[0].join(" → ") +
              "."
            : "No ordering works from this slip. First contradiction: " +
              firstConflict(p, [o.id])),
      );
    }
  }
  updateTownStamp();
  $("reward").hidden = stamps.size !== all.length;
  $("stars").textContent =
    "Checked candy histories · " + stamps.size + " / " + all.length;
}
for (const p of all) {
  const opt = document.createElement("option");
  opt.value = p.id;
  opt.textContent = p.label;
  $("cases").append(opt);
}
$("cases").onchange = () =>
  reset(
    $("cases").value === "windows"
      ? all.length
      : all.findIndex((p) => p.id === $("cases").value),
  );
$("clear").onclick = () => reset(index);
$("undo").onclick = () => {
  rail.pop();
  message = "Slip lifted. Try a different next guest.";
  draw();
};
$("search").onclick = () => {
  searched = true;
  message =
    "Tanuki tried each eligible next slip until every remaining branch finished or contradicted a receipt.";
  draw();
};
function record(legal) {
  const p = all[index] || playerHistory;
  const expected = paths(p).length > 0;
  const certificate = verdicts.find((r) => r.id === p.id);
  if (certificate && (certificate.result === "Ok") !== expected)
    throw Error("Checkers disagree");
  if (legal === expected) {
    if (certificate) keepStamp(p, legal);
    message = legal
      ? "Sealed. This order explains every returned value."
      : "Sealed. Every possible order contradicts a receipt or the real-time order.";
  } else
    message =
      "At least one complete ordering works. Read the possible first slips.";
  draw();
}
$("approve").onclick = () => record(true);
$("reject").onclick = () => record(false);
$("next").onclick = () => reset(index + 1);
function picked() {
  return native.find((p) => p.id === $("tool").value + "-" + $("timing").value);
}
function workshop() {
  const p = picked();
  $("native").textContent =
    "Bags issued to " +
    p.bags.join(" and ") +
    ". Final tray " +
    p.ops.at(-1).out +
    ". Porcupine: " +
    verdicts.find((r) => r.id === p.id).result +
    ".";
}
$("tool").onchange = $("timing").onchange = workshop;
$("try-native").onclick = () => {
  reset(all.indexOf(picked()));
  $("play").scrollIntoView();
};
// Each call starts when a clerk looks and finishes when the clerk wraps.
let counter;
function startCounter() {
  counter = { stock: 1, tick: 0, calls: new Map(), receipts: [] };
  $("window-log").replaceChildren();
  $("window-stock").textContent = "1 sugar cat";
  $("window-result").textContent = "";
  $("window-rail").disabled = true;
  document.querySelectorAll("[data-window]").forEach((button) => {
    const guest = button.dataset.window;
    button.disabled = false;
    button.textContent = guest + " looks";
    $("window-" + guest).textContent = "Waiting at the window";
  });
}
function counterTurn(button) {
  const guest = button.dataset.window;
  counter.tick++;
  if (!counter.calls.has(guest)) {
    counter.calls.set(guest, {
      id: guest,
      kind: "claim",
      call: counter.tick,
      snapshot: counter.stock,
    });
    $("window-" + guest).textContent = "Saw " + counter.stock + " on the tray.";
    button.textContent = guest + " wraps";
    say(
      $("window-log"),
      counter.tick +
        " · " +
        guest +
        " calls. Stock seen " +
        counter.stock +
        ".",
    );
    return;
  }
  const call = counter.calls.get(guest);
  const source =
    $("window-rule").value === "split" ? call.snapshot : counter.stock;
  call.out = source > 0 ? "bag" : "empty";
  call.end = counter.tick;
  if (source > 0) counter.stock = source - 1;
  counter.receipts.push(call);
  $("window-" + guest).textContent =
    call.out === "bag" ? "One bag issued" : "Empty tray receipt";
  button.disabled = true;
  $("window-stock").textContent = counter.stock + " sugar cats";
  say(
    $("window-log"),
    counter.tick + " · " + guest + " returns “" + call.out + "”.",
  );
  if (counter.receipts.length === 2) {
    const bags = counter.receipts.filter((op) => op.out === "bag").length;
    $("window-result").textContent =
      bags +
      (bags === 1 ? " bag" : " bags") +
      " issued from one candy. The tray reads zero. Can you order these two receipts?";
    $("window-rail").disabled = false;
  }
}
document
  .querySelectorAll("[data-window]")
  .forEach((button) => (button.onclick = () => counterTurn(button)));
$("window-rule").onchange = $("window-again").onclick = startCounter;
let playerHistory;
$("window-rail").onclick = () => {
  playerHistory = {
    id: "windows",
    label: "Your two-window shift",
    start: 1,
    ops: counter.receipts.map(({ id, kind, call, end, out }) => ({
      id,
      kind,
      call,
      end,
      out,
    })),
  };
  if (!$("cases").querySelector('option[value="windows"]')) {
    const opt = document.createElement("option");
    opt.value = playerHistory.id;
    opt.textContent = playerHistory.label;
    $("cases").append(opt);
  }
  reset(all.length);
  $("play").scrollIntoView();
};
$("save-book").onclick = () => {
  if (stamps.size !== all.length) return;
  const records = all.map((p) => {
    const seal = stamps.get(p.id);
    return {
      ...seal,
      startingStock: p.start,
      receipts: p.ops,
      ...(seal.impossible
        ? { failedBranches: p.ops.map((op) => firstConflict(p, [op.id])) }
        : {}),
    };
  });
  const a = document.createElement("a");
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ edition: 1, records }, null, 2)], {
      type: "application/json",
    }),
  );
  a.href = url;
  a.download = "tanuki-candy-passport.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
restoreBook();
for (const control of document.querySelectorAll("[data-ready]"))
  control.disabled = false;
openFerry((count) => {
  ferryCount = count;
  updateTownStamp();
});
startCounter();
reset(0);
workshop();
