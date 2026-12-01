const $ = (id) => document.getElementById(id);
const key = "miko-ember-kiln-v1";
const lessons = [
  {
    title: "The warm hearth",
    story:
      "The plum order was already warm when Koko added one word, “serve”. A cold oven would read the five positions all over again.",
    goal: "Serve the tray that matches the fresh scores with the fewest new positions.",
    start: 0,
  },
  {
    title: "The orchard delivery",
    story:
      "Michi replaces plum with pear in the third position. The word “brush” is still in the same spot, but the fruit before it changed.",
    goal: "Move the cut to the last reusable bun. A pear order should receive a gold seal.",
    start: 4,
  },
  {
    title: "The kiln fox’s forgery",
    story:
      "The kiln fox swaps plum for cherry and offers the whole warm shelf. Both fruits receive red seals in training. The fox claims that a red seal proves its bake was sound.",
    goal: "Fire the fox’s four-bun offer and judge it against all sixteen scores. Catch the forgery, then serve the cheapest correct repair.",
    start: 4,
  },
  {
    title: "The mirror oven",
    story:
      "An apprentice trained a second kiln from a different starting set of weights. Both kilns learned the same color rule. Koko brings kiln A’s shelf to kiln B.",
    goal: "Test the four warm buns from A in B. Check the scores, return the faulty tray and serve the correct one.",
    start: 4,
  },
];
const names = {
  festival: "Festival stall",
  basket: "Basket shop",
  picnic: "Picnic cart",
};
const contracts = {
  open: {
    label: "Open counter",
    description:
      "All three guests can wait. Use at most five new positions at each layer across the three deliveries.",
    budget: 5,
  },
  picnic: {
    label: "Picnic first",
    description:
      "The picnic cart leaves first. Serve it first and finish all three orders with at most seven new positions at each layer.",
    budget: 7,
  },
};
let book, state;
function part(tag, text, cls) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function button(label, fn) {
  const b = part("button", label);
  b.type = "button";
  b.addEventListener("click", fn);
  return b;
}
function restore() {
  let old = {};
  try {
    old = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  let passed = 0;
  while (
    passed < lessons.length &&
    old.stamps?.[passed] === book.floors[passed].id
  )
    passed++;
  const floor = Number.isInteger(old.floor)
    ? Math.max(0, Math.min(old.floor, passed))
    : passed;
  const seq = Array.isArray(old.seq) ? old.seq : [];
  const valid =
    seq.length <= 3 &&
    new Set(seq).size === seq.length &&
    seq.every((s) => Object.hasOwn(names, s));
  const keep =
    Number.isInteger(old.keep) && old.keep >= 0 && old.keep <= 4
      ? old.keep
      : (lessons[floor]?.start ?? 0);
  state = {
    floor,
    keep,
    stamps: book.floors.slice(0, passed).map((f) => f.id),
    caught: {},
    tinCount:
      Number.isInteger(old.tinCount) && old.tinCount >= 0 && old.tinCount <= 4
        ? old.tinCount
        : 2,
    container: old.container === "copy" ? "copy" : "view",
    weighedView: passed === 4 && old.weighedView === true,
    tinPrize: passed === 4 && old.tinPrize === true,
    pin: ["red", "gold", "bake"].includes(old.pin) ? old.pin : "",
    fired: old.fired === true,
    verdict: ["serve", "return"].includes(old.verdict) ? old.verdict : "",
    seq: valid ? seq : [],
    contract: Object.hasOwn(contracts, old.contract) ? old.contract : "open",
    medals:
      passed === 4
        ? Object.keys(contracts).filter(
            (c) => Array.isArray(old.medals) && old.medals.includes(c),
          )
        : [],
  };
  for (const id of ["fox", "mirror"])
    state.caught[id] = old.caught?.[id] === true;
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {}
}
function current() {
  return book.floors[state.floor];
}
function chooseFloor(i) {
  state.floor = i;
  state.pin = "";
  state.keep = lessons[i]?.start ?? 0;
  state.fired = false;
  state.verdict = "";
  save();
  render();
  $("title").focus();
}
function putCut(n) {
  state.keep = n;
  state.pin = "";
  state.fired = false;
  state.verdict = "";
  save();
  drawBench();
  if (n)
    $("old")
      .querySelector('[data-count="' + n + '"]')
      .focus();
  else $("cold").focus();
}
function progress() {
  $("stamps").textContent = state.stamps.length + " / 4 oven stamps";
  const here = state.floor;
  $("floors").replaceChildren(
    ...[...lessons.map((l) => l.title), "Festival counter"]
      .slice(0, state.stamps.length + 1)
      .map((t, i) => {
        const b = button(t, () => chooseFloor(i));
        b.disabled = i === here;
        return b;
      }),
  );
}
function drawBench() {
  const f = current();
  $("old-model").textContent =
    "Kiln " + f.old_model + " · " + f.prime_bytes + " bytes";
  $("new-model").textContent = "Kiln " + f.new_model;
  $("old").replaceChildren(
    ...f.warm.map((w, i) => {
      const li = part("li", ""),
        b = button("", () => putCut(i + 1));
      b.className = "bun";
      b.dataset.count = i + 1;
      b.setAttribute("aria-label", "Keep " + (i + 1) + " through " + w);
      b.setAttribute("aria-pressed", String(i + 1 === state.keep));
      b.append(
        part("small", i < state.keep ? "Keep" : "Release"),
        document.createTextNode(w),
      );
      li.append(b);
      return li;
    }),
  );
  $("cold").setAttribute("aria-pressed", String(state.keep === 0));
  $("order").replaceChildren(
    ...f.order.map((w, i) => {
      const li = part("li", "", i < state.keep ? "keep" : "");
      const roll = part("span", "", "roll");
      roll.append(
        part("small", i < state.keep ? "Reuse" : "Bake"),
        document.createTextNode(w),
      );
      li.append(roll);
      return li;
    }),
  );
  $("setting").textContent =
    "Keep " + state.keep + " · bake " + (f.order.length - state.keep);
  $("receipt").hidden = !state.fired;
  $("verdict").textContent = "";
  if (state.fired) showReceipt();
  if (state.verdict && state.fired) judge(state.verdict, false);
  $("next").hidden = !state.stamps.includes(f.id);
}
function reading(number, label) {
  const p = part("p", "");
  p.append(part("b", number), part("small", label));
  return p;
}
function decimal(v) {
  return v === 0
    ? "0"
    : Math.abs(v) < 0.001
      ? v.toExponential(2)
      : v.toFixed(4);
}
function showReceipt() {
  const f = current(),
    r = f.options[state.keep];
  $("receipt").hidden = false;
  $("readings").replaceChildren(
    reading(r.work.join(" / "), "new positions at layers 1 / 2"),
    reading(r.retained + " bytes", "visible key/value tensor data"),
    reading(f.answer + " / " + r.winner, "fresh seal / your seal"),
  );
  $("comparison").textContent =
    "Largest score difference across sixteen tokens: " +
    decimal(r.maximum_error) +
    ". Allowed difference: " +
    book.tolerance +
    ". A fresh bake reads " +
    f.cold[0] +
    " positions in each layer.";
  const duel = f.id === "fox" && state.keep === 4;
  $("fox-slips").hidden = !duel;
  if (duel) {
    $("samples").replaceChildren(
      ...["red", "gold", "bake"].map((token) => {
        const i = book.vocabulary.indexOf(token);
        const b = button("", () => {
          state.pin = token;
          state.verdict = "";
          save();
          $("verdict").textContent = "";
          for (const slip of $("samples").children)
            slip.setAttribute(
              "aria-pressed",
              String(slip.dataset.pin === token),
            );
          $("pin-status").textContent = "Pinned the " + token + " score.";
        });
        b.dataset.pin = token;
        b.setAttribute("aria-pressed", String(state.pin === token));
        b.append(
          part("b", token),
          part("span", "Fresh " + decimal(f.reference[i])),
          part("span", "Yours " + decimal(r.scores[i])),
        );
        return b;
      }),
    );
    $("pin-status").textContent = state.pin
      ? "Pinned the " + state.pin + " score."
      : "No score slip pinned yet.";
  }
  $("scores").replaceChildren(
    ...book.vocabulary.map((w, i) => {
      const tr = part(
        "tr",
        "",
        w === r.worst && r.maximum_error > 0 ? "worst" : "",
      );
      tr.append(
        part("th", w),
        part("td", decimal(f.reference[i])),
        part("td", decimal(r.scores[i])),
        part("td", decimal(Math.abs(r.scores[i] - f.reference[i]))),
      );
      return tr;
    }),
  );
}
function judge(action, award) {
  const f = current(),
    r = f.options[state.keep];
  const trap = f.id === "fox" || f.id === "mirror";
  let text = "";
  if (action === "return") {
    if (r.match)
      text =
        "This tray matches the fresh score vector within tolerance. Check whether you can keep more correct work before serving.";
    else if (f.id === "fox" && state.keep === 4 && state.pin !== r.worst) {
      text = state.pin
        ? "That slip changed, but another moved further. Compare the absolute differences in the score table and pin the biggest one."
        : "Pin a score slip to show the fox which score changed the most.";
    } else {
      if (award && trap && state.keep === 4) state.caught[f.id] = true;
      text =
        f.id === "mirror"
          ? "You caught the model switch. The old keys and values came from kiln A’s weights. Try a cold shelf in kiln B."
          : f.id === "fox"
            ? "The seal fooled the fox. The two winning tokens agree, but the score vectors differ. Cut the shelf before the changed fruit."
            : "This shelf carries evidence from the old fruit. Find the first changed token and release that bun and everything after it.";
    }
  } else if (!r.match) {
    text =
      "Koko holds the order. Its score difference exceeds the allowed tolerance. Inspect the scores and send the tray back.";
  } else if (state.keep !== f.shared) {
    text =
      "The scores match. This tray still baked " +
      r.work[0] +
      " new positions at each layer. A longer matching prefix can save more work.";
  } else if (trap && !state.caught[f.id]) {
    text =
      "Your repair matches. Test the original four-bun offer and send it back when its scores disagree, then serve this repair.";
  } else {
    if (award && !state.stamps.includes(f.id)) state.stamps.push(f.id);
    text =
      "Stamp earned. Keeping " +
      state.keep +
      " and baking " +
      r.work[0] +
      " gives the cheapest matching tray among these five cuts.";
  }
  $("verdict").textContent = text;
  if (award) {
    state.verdict = action;
    save();
    progress();
  }
  $("next").hidden = !state.stamps.includes(f.id);
}
function drawFestival() {
  const c = contracts[state.contract];
  $("contracts").replaceChildren(
    ...Object.entries(contracts).map(([k, x]) => {
      const b = button(x.label, () => {
        if (k === state.contract) return;
        state.contract = k;
        state.seq = [];
        save();
        drawFestival();
      });
      b.setAttribute("aria-pressed", String(k === state.contract));
      return b;
    }),
  );
  $("contract-goal").textContent = c.description;
  $("guests").replaceChildren(
    ...Object.entries(names).map(([id, title]) => {
      const b = button("", () => {
        state.seq.push(id);
        drawFestival();
        save();
      });
      b.dataset.guest = id;
      b.disabled = state.seq.includes(id);
      b.append(part("b", title), part("span", book.orders[id].join(" · ")));
      return b;
    }),
  );
  const route = book.routes.find((r) =>
    state.seq.every((v, i) => r.sequence[i] === v),
  );
  const steps = route.steps.slice(0, state.seq.length);
  let total = 0;
  $("served").replaceChildren(
    ...steps.map((s) => {
      total += s.work[0];
      return part(
        "li",
        names[s.guest] +
          " · kept " +
          s.keep +
          ", baked " +
          s.work[0] +
          " per layer · " +
          s.winner +
          " seal",
      );
    }),
  );
  $("fuel").textContent =
    "New positions at each layer: " + total + " / " + c.budget + ".";
  if (steps.length === 3) {
    if (state.contract === "picnic" && state.seq[0] !== "picnic")
      $("fuel").textContent +=
        " The picnic cart missed its departure. Give it the first turn.";
    else if (total > c.budget)
      $("fuel").textContent +=
        " All seals match, but the shelf switched too often. Compare the starts of the three orders.";
    else {
      if (!state.medals.includes(state.contract))
        state.medals.push(state.contract);
      $("fuel").textContent +=
        " All three seals match. " + c.label + " bell earned!";
    }
  }
  $("undo").disabled = !steps.length;
  $("reset").disabled = !steps.length;
  $("ornament").textContent =
    state.medals.length === 2
      ? "★ Ember Fox Charm earned. You served both festival shifts within their fuel budgets."
      : state.medals.length + " / 2 festival bells";
}
function drawTin() {
  const f = book.floors[1],
    r = f.options[state.tinCount];
  const backing = state.container === "view" ? r.view_backing : r.copy_backing;
  $("tin-count").value = state.tinCount;
  $("tin-n").textContent = state.tinCount + " / 4";
  $("view").setAttribute("aria-pressed", String(state.container === "view"));
  $("copy").setAttribute("aria-pressed", String(state.container === "copy"));
  $("logical").textContent = r.retained + " bytes";
  $("logical-gauge").value = r.retained;
  $("backing").textContent = backing + " bytes";
  $("backing-gauge").value = backing;
  $("tin-reading").textContent =
    (state.container === "view"
      ? "Slicing keeps a view into the original CPU buffers."
      : "Cloning copies the visible slice into new contiguous CPU buffers.") +
    " The measuring point is just after packing. The copy and view continuations differ by " +
    decimal(r.copy_error) +
    " in their largest score.";
  $("tin-prize").textContent = state.tinPrize
    ? "✿ Copper Bento Clip earned"
    : "";
}
function packTin() {
  const f = book.floors[1],
    r = f.options[state.tinCount];
  let result;
  if (!r.match)
    result =
      "This shelf still contains the old fruit. Compare the first changed token.";
  else if (state.tinCount < f.shared)
    result =
      "The prefix is correct but leaves usable positions behind. Try keeping one more.";
  else if (state.container === "view") {
    state.weighedView = true;
    result =
      "The visible slice fits. Its original backing buffers still occupy " +
      r.view_backing +
      " bytes. Transfer the same slice into a fitted tin.";
  } else if (!state.weighedView)
    result =
      "The fitted tin meets the limit. Weigh the same cut on the old tray to measure the difference, then pack again.";
  else {
    state.tinPrize = true;
    result =
      "Packed. The two useful positions now reference " +
      r.copy_backing +
      " bytes, and the repaired scores agree with the fresh orchard run.";
  }
  $("tin-verdict").textContent = result;
  save();
  drawTin();
}
$("tin-count").addEventListener("input", (e) => {
  state.tinCount = Number(e.target.value);
  $("tin-verdict").textContent = "";
  save();
  drawTin();
});
for (const mode of ["view", "copy"])
  $(mode).addEventListener("click", () => {
    state.container = mode;
    $("tin-verdict").textContent = "";
    save();
    drawTin();
  });
$("pack").addEventListener("click", packTin);
function render() {
  const festival = state.floor === 4;
  $("work").hidden = festival;
  $("festival").hidden = !festival;
  $("number").textContent = festival
    ? "Lantern roof · festival"
    : "Cellar floor " + (state.floor + 1) + " of 4";
  $("title").textContent = festival
    ? "One warm shelf for three guests"
    : lessons[state.floor].title;
  $("story").textContent = festival
    ? "The lanterns are lit. Three guests arrive together and each needs a correct seal. The next guest can inherit only the current shelf."
    : lessons[state.floor].story;
  $("goal").textContent = festival
    ? "Choose the serving order. Compare fuel use with and without a departure deadline."
    : lessons[state.floor].goal;
  progress();
  if (festival) {
    drawFestival();
    drawTin();
    $("tin-verdict").textContent = "";
  } else drawBench();
  $("spectrum").open = false;
}
$("cold").addEventListener("click", () => putCut(0));
$("fire").addEventListener("click", () => {
  state.fired = true;
  state.verdict = "";
  save();
  drawBench();
  $("order").classList.remove("firing");
  void $("order").offsetWidth;
  $("order").classList.add("firing");
  $("receipt-title").focus();
});
$("serve").addEventListener("click", () => judge("serve", true));
$("send-back").addEventListener("click", () => judge("return", true));
$("next").addEventListener("click", () => chooseFloor(state.floor + 1));
$("undo").addEventListener("click", () => {
  state.seq.pop();
  save();
  drawFestival();
});
$("reset").addEventListener("click", () => {
  state.seq = [];
  save();
  drawFestival();
});
async function open() {
  $("loading").textContent = "Opening Michi’s recorded test bakes…";
  try {
    const res = await fetch("examples/ember-runs.json");
    if (!res.ok) throw Error("Kiln ledger unavailable");
    book = await res.json();
    if (
      book.floors?.length !== 4 ||
      book.routes?.length !== 6 ||
      book.vocabulary?.length !== 16
    )
      throw Error("Incomplete kiln ledger");
    restore();
    render();
    $("loading").textContent = "";
  } catch {
    const b = button("Reopen the ledger", open);
    b.id = "retry";
    $("loading").replaceChildren("The kiln ledger could not be opened. ", b);
  }
}
open();
