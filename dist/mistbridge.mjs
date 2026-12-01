import {
  actions,
  festivals,
  root,
  terminals,
  choices,
  keyOf,
  fee,
  score,
  solve,
  itinerary,
  amend,
} from "./mistbridge-engine.mjs";
const $ = (id) => document.getElementById(id);
function el(tag, txt = "", cls = "") {
  const e = document.createElement(tag);
  e.textContent = txt;
  if (cls) e.className = cls;
  return e;
}
function btn(txt, fn, cls) {
  const b = el("button", txt, cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}
const storage = "miko-mistbell-v1";
let saved;
try {
  saved = JSON.parse(localStorage.getItem(storage));
} catch {}
const plans = {},
  earned = new Set();
for (const f of festivals) {
  const candidate = saved?.plans?.[f.id];
  plans[f.id] = {};
  // Rebuild only reachable, legal steps. A bad branch cannot erase a different festival.
  if (candidate && typeof candidate === "object") {
    for (let d = 0; d <= Object.keys(f.toll).length; d++) {
      for (const row of score(f, plans[f.id]).rows) {
        if (row.legal.includes(candidate[row.key]))
          plans[f.id][row.key] = candidate[row.key];
      }
    }
  }
  if (
    Array.isArray(saved?.earned) &&
    saved.earned.includes(f.id) &&
    earned.size === festivals.indexOf(f)
  )
    earned.add(f.id);
}
let index = Number.isInteger(saved?.index)
  ? Math.max(0, Math.min(saved.index, earned.size, festivals.length - 1))
  : 0;
let selected = null,
  tested = false,
  nightIndex = 0,
  beat = 0;
const f = () => festivals[index],
  plan = () => plans[f().id];
const persist = () => {
  try {
    localStorage.setItem(
      storage,
      JSON.stringify({
        plans,
        earned: [...earned],
        index,
        tested,
        nightIndex,
        beat,
      }),
    );
  } catch {}
};
function setLocation(move) {
  $("scene").dataset.location = move || "landing";
  $("spot").textContent =
    {
      flag: "Lantern post",
      map: "Map stall",
      west: "West gate",
      east: "East gate",
      path: "Garden path",
    }[move] || "Bakery landing";
}
function focus(id) {
  $(id).tabIndex = -1;
  $(id).focus();
}
function tabs() {
  $("count").textContent = earned.size + " / " + festivals.length;
  $("festivals").replaceChildren(
    ...festivals.map((s, i) => {
      const b = btn((earned.has(s.id) ? "✿ " : "") + s.name, () => open(i));
      b.disabled = i > earned.size;
      if (i === index) b.setAttribute("aria-current", "step");
      return b;
    }),
  );
}
function open(i) {
  index = i;
  selected = null;
  tested = false;
  beat = 0;
  nightIndex = 0;
  $("hints").open = false;
  render();
  focus("title");
  persist();
}
function currentSpot(rows) {
  return rows.find((r) => r.key === selected) ?? rows.find((r) => !r.move);
}
function label(trail) {
  return trail.length
    ? trail
        .map(
          ([tool, v]) => (tool === "map" ? "Map" : "Lantern") + " reads " + v,
        )
        .join(" → ")
    : "Before any clue";
}
function scrollTree(rows) {
  const containers = new Map(),
    tree = el("div");
  for (const row of rows) {
    const branch = el("div", "", "branch");
    branch.dataset.key = row.key;
    const parent =
      row.key === root ? tree : containers.get(keyOf(row.trail.slice(0, -1)));
    parent.append(branch);
    const end = row.trail.at(-1);
    branch.append(el("span", end ? "If " + end[1] + " → " : "Start → "));
    const b = btn(
      row.move ? actions[row.move] : "Choose a move",
      () => {
        selected = row.key;
        tested = false;
        beat = 0;
        render();
        focus("prompt");
        persist();
      },
      row.move ? "" : "open",
    );
    if (row.key === currentSpot(rows)?.key) b.classList.add("active");
    branch.append(b);
    containers.set(row.key, branch);
  }
  $("scroll").replaceChildren(tree);
}
function draw(rows) {
  const row = currentSpot(rows);
  $("actions").replaceChildren();
  if (!row) {
    $("turn-label").textContent = "Route drawn";
    $("prompt").textContent = "Ready to send the cats across?";
    $("clues").textContent =
      "Every reachable clue has a move. Test the whole deck to see whether this route still works on a different night.";
    $("rules").textContent = "";
    return;
  }
  const subset = f().deck.filter((w) =>
    row.trail.every(([k, v]) => w[k] === v),
  );
  const west = subset.filter((w) => w.target === "west").length;
  $("turn-label").textContent = "Draw the route · " + label(row.trail);
  $("prompt").textContent = row.trail.length
    ? "What should Michi do with this clue?"
    : "What should Michi do first?";
  $("clues").textContent =
    "The practice archive has " +
    subset.length +
    " matching night" +
    (subset.length === 1 ? "" : "s") +
    ". West opens on " +
    west +
    " and east opens on " +
    (subset.length - west) +
    ".";
  $("rules").textContent = f().legend;
  for (const move of row.legal) {
    const tool = !terminals.includes(move);
    const b = btn(
      actions[move] + (tool ? " · −" + fee(move, f()) : ""),
      () => {
        plans[f().id] = amend(plan(), row.key, move);
        selected = null;
        tested = false;
        beat = 0;
        render();
        setLocation(move);
        $("feedback").textContent = tool
          ? "Clue added. Give each answer a next move."
          : "Route tied to " + actions[move] + ".";
        persist();
        if (score(f(), plan()).rows.some((r) => !r.move)) focus("prompt");
        else focus("judge");
      },
      "move",
    );
    b.dataset.move = move;
    b.dataset.kind = tool ? "tool" : "route";
    $("actions").append(b);
  }
}
function render() {
  const s = f(),
    report = score(s, plan());
  tabs();
  $("rank").textContent = s.rank + " · Festival " + (index + 1) + " of 5";
  $("title").textContent = s.name;
  $("problem").textContent = s.problem;
  $("lesson").replaceChildren(
    el("b", "You’ll learn to "),
    document.createTextNode(s.goal[0].toLowerCase() + s.goal.slice(1)),
  );
  $("example").textContent = s.example;
  $("real").textContent = s.use;
  $("feedback").textContent = "";
  $("verdict").replaceChildren();
  $("walk").replaceChildren();
  $("judge").hidden = tested || report.total === null;
  $("walk").hidden = !tested;
  $("turn").hidden = tested;
  $("light").dataset.color = "";
  setLocation(null);
  draw(report.rows);
  scrollTree(report.rows);
  if (tested && report.total !== null) {
    verdict(report);
    walk();
  }
}
function shells(n) {
  return n + (Math.abs(n) === 1 ? " shell" : " shells");
}
function verdict(report) {
  const best = solve(f());
  const passed = report.total === best.total;
  const receipt = el("div", "", passed ? "receipt" : "receipt try");
  receipt.append(
    el("h3", passed ? "A champion route!" : "Try another route"),
    el(
      "p",
      "Your plan earns " +
        shells(report.mean) +
        " per night on average over " +
        f().deck.length +
        " nights. The best possible here is " +
        best.mean +
        ".",
    ),
  );
  const table = document.createElement("table"),
    head = table.createTHead().insertRow();
  for (const name of ["Clues allowed", "Best mean"]) {
    const c = el("th", name);
    c.scope = "col";
    head.append(c);
  }
  const body = table.createTBody();
  for (let k = 0; k <= Object.keys(f().toll).length; k++) {
    const row = body.insertRow();
    row.insertCell().textContent = k ? "Up to " + k : "Walk immediately";
    row.insertCell().textContent = solve(f(), k).mean + " shells";
  }
  receipt.append(table);
  if (!passed) {
    const deckFor = (row) =>
      f().deck.filter((w) => row.trail.every(([k, v]) => w[k] === v));
    const miss = report.rows.find(
      (row) =>
        !solve(
          f(),
          choices(f(), row.trail).length - terminals.length,
          deckFor(row),
          row.trail,
        ).best.includes(row.move),
    );
    if (miss)
      receipt.append(
        btn("Revisit " + label(miss.trail), () => {
          tested = false;
          selected = miss.key;
          beat = 0;
          render();
          focus("prompt");
          persist();
        }),
      );
  }
  $("verdict").replaceChildren(receipt);
}
const money = (n) => (n > 0 ? "+" + n : String(n));
function showPurses(s, policy, mean) {
  const totals = new Map();
  for (let i = 0; i < s.deck.length; i++) {
    const net = itinerary(s, policy, i).steps.at(-1).net;
    totals.set(net, (totals.get(net) ?? 0) + 1);
  }
  const chart = el("div", "", "purses");
  chart.id = "purses";
  chart.append(el("strong", "Why this plan averages " + shells(mean)));
  for (const [net, count] of [...totals].sort((a, b) => b[0] - a[0])) {
    const row = el("div", "", "barrow");
    const bar = el("i");
    bar.style.width = (count / s.deck.length) * 100 + "%";
    bar.setAttribute("aria-hidden", "true");
    const track = el("span", "", "bartrack");
    track.append(bar);
    row.append(
      track,
      el(
        "span",
        count + (count === 1 ? " night at " : " nights at ") + money(net),
      ),
    );
    chart.append(row);
  }
  return chart;
}
function walk() {
  const route = itinerary(f(), plan(), nightIndex);
  if (!route.complete) return;
  beat = Math.min(beat, route.steps.length);
  const current = route.steps[beat - 1];
  const panel = $("walk"),
    heading = el(
      "h3",
      "Walk night " + (nightIndex + 1) + " of " + f().deck.length,
    );
  setLocation(current?.move);
  panel.replaceChildren(heading);
  $("light").dataset.color =
    route.steps.slice(0, beat).find((step) => step.move === "flag")?.result ??
    "";
  panel.append(
    el(
      "p",
      !current
        ? "The sealed scroll averages " +
            shells(score(f(), plan()).mean) +
            " per night. Walk Koko through one night to see how her purse changes."
        : terminals.includes(current.move)
          ? actions[current.move] +
            ". The " +
            current.result +
            " gate opened. Gate or path reward " +
            money(current.gross) +
            " before " +
            current.cost +
            " in tolls. This night ends at " +
            money(current.net) +
            " shells."
          : actions[current.move] +
            " → " +
            current.result +
            ". Tolls paid so far: " +
            shells(current.cost) +
            ".",
    ),
  );
  const controls = el("div", "", "walk-controls");
  panel.append(controls);
  if (beat < route.steps.length)
    controls.append(
      btn(
        "Walk next move →",
        () => {
          beat++;
          walk();
          persist();
          focus("walk");
        },
        "next",
      ),
    );
  else {
    const report = score(f(), plan());
    panel.insertBefore(showPurses(f(), plan(), report.mean), controls);
    if (report.total === solve(f()).total) {
      if (!earned.has(f().id)) {
        controls.append(
          btn(
            "Collect " + f().badge,
            () => {
              earned.add(f().id);
              tabs();
              walk();
              persist();
              focus("walk");
            },
            "next",
          ),
        );
      } else {
        panel.append(el("p", "✿ " + f().badge + " earned."));
        if (index < festivals.length - 1)
          controls.append(
            btn("Next festival →", () => open(index + 1), "next"),
          );
        else {
          const a = el("a", "Back to the planning course →");
          a.href = "school.html#unit/route-06";
          panel.append(a);
        }
      }
    }
  }
  controls.append(
    btn("Try another night", () => {
      nightIndex = (nightIndex + 1) % f().deck.length;
      beat = 0;
      walk();
      persist();
      focus("walk");
    }),
  );
}
$("judge").onclick = () => {
  selected = null;
  tested = true;
  beat = 0;
  nightIndex = f().id === "mist" ? 3 : 0;
  render();
  persist();
  focus("walk");
};
if (saved?.tested === true && score(f(), plan()).total !== null) {
  tested = true;
  nightIndex = Number.isInteger(saved.nightIndex)
    ? Math.max(0, Math.min(f().deck.length - 1, saved.nightIndex))
    : 0;
  beat = Number.isInteger(saved.beat) ? Math.max(0, saved.beat) : 0;
}
render();
