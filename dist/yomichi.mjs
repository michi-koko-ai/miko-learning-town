import {
  places,
  cats,
  floors,
  neighbors,
  step,
  inspect,
  hint,
  search,
  cost,
  makespan,
  jointTimeline,
  priorityPlan,
} from "./examples/yomichi.mjs";
const $ = (id) => document.getElementById(id);
const names = ["Lookout", "Mirror", "Keeper"],
  coords = {
    A: [14, 61, 73],
    B: [52, 61, 73],
    C: [86, 61, 73],
    D: [47, 46, 41],
  };
const missions = [
  "Get Michi to C and Koko to B",
  "Trade the two gate lanterns",
  "Clear the bridge before the last bell",
];
const lessons = [
  "Michi starts at A and Koko at D. Both want B on the first bell. Give one cat a turn to wait, then let the other follow into the tile it leaves.",
  "Michi starts at A and Koko at C. Each needs the other gate. A one-bell wait can turn a shared-tile conflict into a head-on swap. Use the side bay to pass.",
  "Swap the gates again. The keeper closes D on bell 2. Earn the twin lanterns by reaching both exits and repairing a tile conflict and an edge swap in the timetable below.",
];
const defaultState = () => ({
  floor: 0,
  history: floors.map((f) => [[...f.start]]),
  cleared: [],
  splits: [],
});
let state = defaultState();
try {
  const stored = JSON.parse(localStorage.getItem("miko-yomichi-v1"));
  if (stored && Number.isInteger(stored.floor) && floors[stored.floor]) {
    state.floor = stored.floor;
    for (let i = 0; i < floors.length; i++)
      if (inspect(floors[i], stored.history?.[i]).ok)
        state.history[i] = stored.history[i];
    state.cleared = [
      ...new Set(
        (Array.isArray(stored.cleared) ? stored.cleared : []).filter(
          (id) => Number.isInteger(id) && floors[id],
        ),
      ),
    ];
    state.splits = [
      ...new Set(
        (Array.isArray(stored.splits) ? stored.splits : []).filter((kind) =>
          ["tile", "swap"].includes(kind),
        ),
      ),
    ];
  }
} catch {}
const save = () => {
  try {
    localStorage.setItem("miko-yomichi-v1", JSON.stringify(state));
  } catch {}
};
const spec = () => floors[state.floor],
  history = () => state.history[state.floor],
  now = () => history().at(-1);
let active = 0,
  selected = [...now()],
  message = "",
  reserve = null,
  tree = null,
  nodeIndex = 0,
  branchStage = "closed",
  splitMessage = "";
const positions = (path) => path.join(" → ");
const labels = {
  tile: "both cats on one tile",
  swap: "a head-on edge swap",
  home: "a checked-in cat tried to leave its goal",
  jump: "a cat tried to skip a plank",
  shutter: "the passing bay is closed",
  timeout: "time is up",
};
function make(tag, content) {
  const el = document.createElement(tag);
  el.textContent = content;
  return el;
}
function button(text, handler, parent) {
  const b = make("button", text);
  b.type = "button";
  b.addEventListener("click", handler);
  parent.append(b);
  return b;
}
function routeTable(target, seq) {
  const table = document.createElement("table"),
    head = table.createTHead().insertRow();
  for (const title of ["Bell", "Michi", "Koko"]) head.append(make("th", title));
  const body = table.createTBody();
  seq.forEach(([m, k], t) => {
    const tr = body.insertRow();
    tr.append(
      make("th", String(t)),
      make("td", m + " · " + places[m]),
      make("td", k + " · " + places[k]),
    );
  });
  target.replaceChildren(table);
}
function setFloor(i) {
  state.floor = i;
  active = 0;
  selected = [...now()];
  message = "";
  reserve = null;
  tree = null;
  nodeIndex = 0;
  branchStage = "closed";
  splitMessage = "";
  save();
  render();
  $("mission").focus({ preventScroll: true });
}
for (const [i, short] of names.entries()) {
  const b = button(
    "Floor " + (i + 1) + " · " + short,
    () => setFloor(i),
    $("floors"),
  );
  b.dataset.floor = i;
}
for (const [tile, [x, y, labelY]] of Object.entries(coords)) {
  const b = button("", () => choose(tile), $("tiles"));
  b.className = "tile";
  b.dataset.tile = tile;
  b.style.left = (tile === "D" ? 66 : x) + "%";
  b.style.top = labelY + "%";
  b.append(
    make("b", tile),
    make("small", tile === "D" ? "Bay" : places[tile].split(" ")[0]),
  );
  b.setAttribute("aria-label", "Choose " + tile + " · " + places[tile]);
}
for (const b of document.querySelectorAll("[data-cat]"))
  b.onclick = () => {
    active = Number(b.dataset.cat);
    message =
      "Pick a tile for " + cats[active] + ". Choose its current tile to wait.";
    render();
  };
function choose(tile) {
  if (inspect(spec(), history()).done) return;
  const from = now()[active];
  if (from !== tile && !neighbors[from].includes(tile))
    message =
      cats[active] +
      " cannot jump from " +
      from +
      " to " +
      tile +
      ". Choose a connected tile or wait.";
  else if (from === spec().goals[active] && tile !== from)
    message = cats[active] + " has checked in and stays at " + from + ".";
  else {
    selected[active] = tile;
    message =
      cats[active] +
      " will " +
      (tile === from ? "wait at " : "move to ") +
      tile +
      " on the next bell.";
  }
  render();
}
function prize() {
  const finished = inspect(spec(), history()).done;
  const passed =
    finished &&
    (state.floor !== 2 ||
      ["tile", "swap"].every((x) => state.splits.includes(x)));
  if (passed && !state.cleared.includes(state.floor)) {
    state.cleared.push(state.floor);
    save();
  }
  return passed;
}
function render() {
  const label = state.floor,
    f = spec(),
    seq = history(),
    t = seq.length - 1,
    current = now(),
    res = inspect(f, seq),
    won = prize();
  $("floor-name").textContent = "Floor " + (label + 1) + " · " + f.name;
  $("mission").textContent = missions[label];
  $("lesson").textContent = lessons[label];
  for (const b of $("floors").children) {
    const i = Number(b.dataset.floor);
    b.setAttribute("aria-pressed", String(i === label));
    b.textContent =
      i + 1 + " · " + names[i] + (state.cleared.includes(i) ? " ✓" : "");
    b.setAttribute("aria-label", "Floor " + (i + 1) + " · " + names[i]);
  }
  for (const b of document.querySelectorAll("[data-cat]"))
    b.setAttribute("aria-pressed", String(Number(b.dataset.cat) === active));
  for (const [i, id] of ["cat-m", "cat-k"].entries()) {
    const [x, y] = coords[current[i]];
    $(id).style.left = x + "%";
    $(id).style.top = y + "%";
    $(id).disabled = res.done;
  }
  for (const b of $("tiles").children) {
    const p = b.dataset.tile;
    b.dataset.chosen = selected[active] === p ? "yes" : "no";
    b.dataset.closed = p === "D" && f.closed.includes(t + 1) ? "yes" : "no";
    b.setAttribute("aria-pressed", String(selected[active] === p));
    b.disabled = res.done;
  }
  $("bell-readout").textContent =
    "Bell " +
    t +
    " / " +
    f.limit +
    (f.closed.includes(t + 1) ? " · D closes next" : "");
  const seals = $("seals");
  seals.hidden = label !== 2;
  if (label === 2) {
    const pieces = [
      ["Tile", state.splits.includes("tile")],
      ["Swap", state.splits.includes("swap")],
      ["Both home", res.done],
    ];
    seals.textContent =
      "Keeper’s seals · " +
      pieces.map(([name, broken]) => (broken ? "✦ " : "◇ ") + name).join("   ");
  }
  $("preview").textContent =
    "Next bell · " +
    cats
      .map((n, i) => n + " " + current[i] + " → " + selected[i])
      .join("  |  ");
  $("turn").hidden = res.done;
  $("win").hidden = !res.done;
  $("win").replaceChildren();
  if (res.done) {
    const heading = make(
      "strong",
      won ? "✦ " + f.prize + " earned" : "Both cats arrived",
    );
    heading.className = "badge";
    $("win").append(heading);
    if (won && label < 2)
      button(
        "Descend to floor " + (label + 2),
        () => setFloor(label + 1),
        $("win"),
      );
    if (!won)
      button(
        "Repair the keeper’s timetable",
        () => {
          openTree();
          $("tree").scrollIntoView({ block: "start" });
        },
        $("win"),
      );
    if (won && label === 2)
      button(
        "Design my own crossing",
        () => $("workshop").scrollIntoView({ block: "start" }),
        $("win"),
      );
  }
  $("ring").disabled = t >= f.limit;
  $("undo").disabled = t === 0;
  $("feedback").textContent = message;
  $("feedback").hidden = !message;
  routeTable($("clock"), seq);
  $("score").textContent = res.done
    ? "Last arrival · " +
      Math.max(...res.arrivals) +
      " bells. Arrival sum · " +
      res.arrivals.join(" + ") +
      " = " +
      res.sum +
      "."
    : "Goal · Michi to " +
      f.goals[0] +
      " and Koko to " +
      f.goals[1] +
      ". Each cat may move one edge or wait on a bell.";
  $("priority").textContent = reserve || "";
  renderTree();
}
$("ring").onclick = () => {
  const next = history().length,
    issue = step(spec(), now(), selected, next);
  if (issue) {
    if (issue.kind === "tile")
      message =
        "Blocked at bell " +
        next +
        ". Both cats would occupy " +
        issue.tile +
        ". Choose a wait or a different tile.";
    else if (issue.kind === "swap")
      message =
        "Blocked at bell " +
        next +
        ". " +
        now()[0] +
        " → " +
        selected[0] +
        " and " +
        now()[1] +
        " → " +
        selected[1] +
        " use the same plank in opposite directions.";
    else
      message =
        "Blocked at bell " +
        next +
        " because " +
        labels[issue.kind] +
        ". Both cats keep their last accepted positions.";
  } else {
    history().push([...selected]);
    save();
    message =
      "Bell " +
      next +
      " accepted. " +
      cats.map((n, i) => n + " at " + selected[i]).join(", ") +
      ".";
    if (!inspect(spec(), history()).done && next === spec().limit)
      message +=
        " The last bell rang. Undo a bell or restart to try a shorter route.";
  }
  render();
};
$("undo").onclick = () => {
  if (history().length > 1) history().pop();
  selected = [...now()];
  message = "The last move has been undone. Pick a new pair.";
  save();
  render();
};
$("restart").onclick = () => {
  state.history[state.floor] = [[...spec().start]];
  setFloor(state.floor);
};
$("spirit").onclick = () => {
  const route = hint(spec(), now(), history().length - 1);
  message =
    route?.length > 1
      ? "The spirit sees a safe next bell. Send Michi to " +
        route[1][0] +
        " and Koko to " +
        route[1][1] +
        "."
      : route
        ? "Both cats are home."
        : "From these positions the deadline cannot be met. Undo a bell and try another pair.";
  render();
};
function constraint(rule) {
  return (
    cats[rule.cat] +
    " avoids " +
    (rule.from ? rule.from + " → " + rule.to : rule.to) +
    " on bell " +
    rule.bell
  );
}
for (const b of document.querySelectorAll("[data-lead]"))
  b.onclick = () => {
    const lead = Number(b.dataset.lead),
      paths = priorityPlan(spec(), lead),
      second = 1 - lead;
    reserve =
      cats[lead] +
      " reserves " +
      positions(paths[lead]) +
      " and stays at " +
      paths[lead].at(-1) +
      ". " +
      (paths[second]
        ? cats[second] +
          " can take " +
          positions(paths[second]) +
          ". Arrival sum " +
          cost(paths) +
          "."
        : cats[second] +
          " has no legal route within " +
          spec().limit +
          " bells with that reservation. The first cat may need a detour.");
    render();
  };
function openTree() {
  tree = search(spec());
  nodeIndex = 0;
  branchStage = "question";
  splitMessage = "";
  renderTree();
}
$("open-tree").onclick = openTree;
function focusCandidate() {
  const heading = $("branch").querySelector("h3");
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}
function renderTree() {
  const panel = $("branch");
  panel.replaceChildren();
  $("open-tree").textContent = tree
    ? "Restart the timetable puzzle"
    : "Inspect the first conflict";
  if (!tree) return;
  const node = tree.explored[nodeIndex];
  if (!node) return;
  panel.append(
    make(
      "h3",
      node.hit
        ? "Candidate " + node.id + " · arrival sum " + cost(node.paths)
        : "Both routes are clear",
    ),
  );
  node.paths.forEach((p, i) =>
    panel.append(make("p", cats[i] + " · " + positions(p))),
  );
  if (!node.hit) {
    panel.append(
      make(
        "p",
        "Best arrival sum " +
          cost(node.paths) +
          ". Last arrival at bell " +
          makespan(node.paths) +
          ". The search inspected " +
          (nodeIndex + 1) +
          " candidates in increasing total cost.",
      ),
    );
    return;
  }
  const h = node.hit;
  panel.append(
    make(
      "p",
      "Bell " +
        h.bell +
        " · " +
        (h.kind === "tile"
          ? "both paths occupy " + h.tile + "."
          : "the cats swap " + h.from[0] + " and " + h.from[1] + "."),
    ),
  );
  if (branchStage === "question") {
    panel.append(
      make(
        "p",
        "Choose the rule for the two child plans. One child constrains Michi and the other constrains Koko.",
      ),
    );
    const group = make("div", "");
    group.className = "actions";
    panel.append(group);
    const guesses = [
      ["tile", "Forbid that tile at this bell"],
      ["swap", "Forbid each cat’s directed move at this bell"],
      ["forever", "Close the whole plank for the shift"],
    ];
    for (const [key, label] of guesses)
      button(
        label,
        () => {
          if (key !== h.kind) {
            splitMessage =
              h.kind === "tile"
                ? "The conflict is simultaneous occupancy. Each alternative must remove one cat’s visit to this tile at this bell."
                : "They end on different tiles. Each alternative must remove one of the two opposing moves at this bell.";
          } else {
            branchStage = "children";
            splitMessage =
              "Both alternatives stay in the search. Only the named cat gets a new path.";
            if (state.floor === 2 && !state.splits.includes(key)) {
              state.splits.push(key);
              save();
            }
          }
          render();
          $("branch-note")?.focus({ preventScroll: true });
        },
        group,
      );
  } else {
    const list = make("ul", "");
    list.className = "branch-list";
    for (const child of node.children) {
      const row = make("li", "");
      row.append(
        make("b", constraint(child.rule)),
        make(
          "span",
          child.path
            ? "Replanned · " + positions(child.path)
            : "No new candidate for this branch.",
        ),
      );
      list.append(row);
    }
    panel.append(list);
    button(
      "Inspect the next lowest-cost plan",
      () => {
        nodeIndex++;
        branchStage = "question";
        splitMessage = "";
        renderTree();
        focusCandidate();
      },
      panel,
    );
    if (state.splits.length === 2 || state.floor !== 2)
      button(
        "Finish the remaining search",
        () => {
          nodeIndex = tree.explored.length - 1;
          splitMessage = "";
          renderTree();
          focusCandidate();
        },
        panel,
      );
  }
  if (splitMessage) {
    const note = make("p", splitMessage);
    note.id = "branch-note";
    note.tabIndex = -1;
    note.className = "explain";
    panel.append(note);
  }
}
function saveRoute(data) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2) + "\n"], {
      type: "application/json",
    }),
  );
  const link = make("a", "");
  link.href = url;
  link.download = "yomichi-route.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("download").onclick = () =>
  saveRoute({
    floor: state.floor,
    history: history(),
    score: inspect(spec(), history()),
  });
let experiment = null,
  replayBell = 0;
$("experiment").onclick = () => {
  const closure = Number($("closure").value),
    limit = Number($("limit").value);
  const s = { ...floors[1], closed: closure ? [closure] : [], limit };
  experiment = {
    spec: s,
    search: search(s),
    prediction: $("prediction").value === "yes",
  };
  replayBell = 0;
  renderLab();
};
function timeChart(seq, bell, closed) {
  const table = make("table", "");
  table.className = "time-chart";
  table.createCaption().textContent =
    "Time–space diagram · M is Michi, K is Koko";
  const header = table.createTHead().insertRow();
  header.append(make("th", "Tile / bell"));
  seq.forEach((_, t) => {
    const th = make("th", String(t));
    th.scope = "col";
    if (t === bell) th.setAttribute("aria-current", "step");
    header.append(th);
  });
  const body = table.createTBody();
  for (const tile of Object.keys(places)) {
    const tr = body.insertRow(),
      th = make("th", tile + " · " + places[tile].split(" ")[0]);
    th.scope = "row";
    tr.append(th);
    seq.forEach((pair, t) => {
      const cell = tr.insertCell();
      const i = pair.indexOf(tile);
      if (closed.includes(t) && tile === "D") {
        cell.textContent = "×";
        cell.setAttribute("aria-label", "Bay closed");
        cell.className = "shut";
      } else if (t <= bell && i >= 0) {
        cell.textContent = i === 0 ? "M" : "K";
        cell.className = "mark-" + i;
        cell.setAttribute("aria-label", cats[i]);
      } else cell.textContent = t > bell ? "·" : "–";
    });
  }
  return table;
}
function renderLab() {
  const panel = $("lab");
  panel.replaceChildren();
  const { spec: s, search: r, prediction } = experiment,
    sol = r.solution;
  const correct = Boolean(sol) === prediction;
  panel.append(
    make(
      "h3",
      correct ? "Prediction matched" : "The timetable changes your prediction",
    ),
    make(
      "p",
      sol
        ? "A route fits. Arrival sum " +
            cost(sol) +
            " and last arrival at bell " +
            makespan(sol) +
            "."
        : "Every candidate within the " +
            s.limit +
            "-bell horizon was ruled out. Try a later deadline.",
    ),
  );
  if (sol) {
    const seq = jointTimeline(sol),
      row = seq[replayBell];
    panel.append(
      make(
        "p",
        "Bell " +
          replayBell +
          " · Michi at " +
          places[row[0]] +
          " · Koko at " +
          places[row[1]],
      ),
    );
    const advance = button(
      replayBell < seq.length - 1 ? "Replay next bell" : "Rewind replay",
      () => {
        replayBell = (replayBell + 1) % seq.length;
        renderLab();
        $("advance-replay").focus({ preventScroll: true });
      },
      panel,
    );
    advance.id = "advance-replay";
    panel.append(timeChart(seq, replayBell, s.closed));
  }
  button(
    "Save this experiment",
    () =>
      saveRoute({
        mode: "workshop",
        closure: s.closed[0] || 0,
        limit: s.limit,
        history: sol ? jointTimeline(sol) : null,
      }),
    panel,
  );
}
for (const id of ["closure", "limit", "prediction"])
  $(id).onchange = () => {
    experiment = null;
    $("lab").replaceChildren();
  };
render();
