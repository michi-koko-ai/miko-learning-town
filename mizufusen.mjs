import {
  hooks,
  floors,
  chance,
  describe,
  fish,
  trial,
  pilot,
  legalPlan,
  cleared,
  validSeed,
  sail,
  race,
  policies,
  toolNames,
} from "./examples/mizufusen.mjs";
const $ = (id) => document.getElementById(id),
  all = (s) => [...document.querySelectorAll(s)];
const saveKey = "miko-mizufusen-v1",
  awardKey = "miko-mizufusen-moon-v1";
function load() {
  try {
    return JSON.parse(localStorage.getItem(saveKey)) || {};
  } catch {
    return {};
  }
}
const old = load();
let pondSeed = validSeed(old.pondSeed) ? old.pondSeed : 17,
  hook = old.hook === 1 ? 1 : 0,
  casts = [];
try {
  if (old.casts) {
    fish(pondSeed, old.casts);
    casts = old.casts;
  }
} catch {}
let pilotSeed = validSeed(old.pilotSeed) ? old.pilotSeed : 17,
  showingPilot = false;
let wins = Array.isArray(old.wins) ? old.wins.slice(0, cleared(old.wins)) : [];
let earned = cleared(old.earned) === 3 ? old.earned : [];
let level = Number.isInteger(old.level)
  ? Math.max(0, Math.min(2, wins.length, old.level))
  : 0;
let plan = legalPlan(level, old.plan)
    ? old.plan
    : [...Array(2 ** floors[level].turns - 1)].fill(0),
  judgment = false;
let seed = validSeed(old.seed) && old.seed <= 999937 ? old.seed : 17,
  policy =
    typeof old.policy === "string" && Object.hasOwn(policies, old.policy)
      ? old.policy
      : "greedy",
  weather = old.weather === "turning" ? "turning" : "calm",
  count =
    Number.isInteger(old.count) && old.count >= 0 && old.count <= 80
      ? old.count
      : 0,
  inspecting = Math.max(0, count - 1),
  run;
function save() {
  try {
    localStorage.setItem(
      saveKey,
      JSON.stringify({
        pondSeed,
        hook,
        casts,
        pilotSeed,
        level,
        plan,
        wins,
        earned,
        seed,
        policy,
        weather,
        count,
      }),
    );
    localStorage.setItem(awardKey, JSON.stringify(cleared(earned) === 3));
  } catch {}
}
function node(tag, text) {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
}
function pond() {
  const p = fish(pondSeed, casts),
    last = p.receipts.at(-1);
  $("reed-label").textContent =
    "Estimate · " + (100 * chance(p.arms[1])).toFixed(1) + "%";
  $("pool-count").textContent =
    "Pool " +
    pondSeed +
    " · " +
    p.left +
    " of 2 tries left · " +
    p.catches +
    " caught";
  $("pool-result").textContent = last
    ? "You " +
      (last.caught ? "caught the balloon" : "slipped off the loop") +
      " with " +
      hooks[last.hook] +
      ". " +
      (last.hook === 1
        ? "Reed’s next catch estimate is " + describe(p.arms[1]) + "."
        : "Cotton has a known rate. Reed’s estimate stays at " +
          (chance(p.arms[1]) * 100).toFixed(1) +
          "%.") +
      (p.left
        ? " Choose a hook for the last try."
        : " Compare your two tries with the spirit’s plan below.")
    : "Choose cotton or reed, then tap one of the three balloons to cast.";
  $("net").disabled = false;
  for (const b of all("[data-hook]")) {
    b.setAttribute("aria-pressed", String(Number(b.dataset.hook) === hook));
    b.disabled = !p.left;
  }
  for (const b of all("[data-bob]")) {
    b.disabled = !p.left;
    b.dataset.cast =
      last?.balloon === Number(b.dataset.bob)
        ? last.caught
          ? "caught"
          : "slip"
        : "";
  }
  $("fresh").disabled = false;
  $("again").disabled = !casts.length;
}
for (const b of all("[data-hook]"))
  b.onclick = () => {
    hook = Number(b.dataset.hook);
    save();
    pond();
  };
for (const b of all("[data-bob]"))
  b.onclick = () => {
    if (casts.length >= 2) return;
    casts.push({ hook, balloon: Number(b.dataset.bob) });
    save();
    pond();
    if (casts.length === 2) $("again").focus();
  };
$("again").onclick = () => {
  casts = [];
  save();
  pond();
};
$("fresh").onclick = () => {
  pondSeed = (pondSeed % 1000000) + 1;
  casts = [];
  save();
  pond();
};
const roomButtons = all("[data-room]");
function enter(id) {
  showingPilot = false;
  level = id;
  plan = wins[id]?.slice() ?? Array(2 ** floors[id].turns - 1).fill(0);
  judgment = false;
  save();
  tree();
  $("floor-title").focus();
}
roomButtons.forEach((b, i) => (b.onclick = () => enter(i)));
function pathLabel(path) {
  return path.length
    ? "After " +
        [...path].map((c) => (c === "C" ? "catch" : "slip")).join(" → ")
    : "First cast";
}
function tree() {
  paintPilot();
  const f = floors[level],
    result = trial(level, plan);
  roomButtons.forEach((b, i) => {
    b.disabled = i > wins.length;
    b.setAttribute("aria-current", i === level ? "step" : "false");
    b.querySelector("small").textContent =
      i < wins.length
        ? "✧ Lit"
        : i > wins.length
          ? "Below the water"
          : "Floor " + (i + 1);
  });
  $("floor-title").textContent = f.name + "’s pool";
  $("floor-spec").textContent =
    f.turns +
    " " +
    (f.turns === 1 ? "try" : "tries") +
    " · Cotton " +
    describe(f.arms[0]) +
    " · Reed " +
    describe(f.arms[1]) +
    ". Each unknown rate stays fixed for this room.";
  const root = $("tree");
  root.replaceChildren();
  for (let depth = 0; depth < f.turns; depth++) {
    const row = document.createElement("div");
    row.className = "branches";
    root.append(node("h4", "Turn " + (depth + 1)), row);
    const start = 2 ** depth - 1,
      end = 2 ** (depth + 1) - 1;
    for (let i = start; i < end; i++) {
      const n = result.nodes[i],
        card = document.createElement("div");
      card.className = "branch";
      card.append(
        node("b", pathLabel(n.path)),
        node(
          "small",
          "Cotton " +
            (chance(n.arms[0]) * 100).toFixed(1) +
            "% · Reed " +
            (chance(n.arms[1]) * 100).toFixed(1) +
            "%",
        ),
      );
      for (const [a, label] of hooks.entries()) {
        const b = node("button", label);
        b.type = "button";
        b.dataset.node = i;
        b.dataset.arm = a;
        b.setAttribute("aria-pressed", String(n.action === a));
        b.setAttribute("aria-label", pathLabel(n.path) + " · " + label);
        b.onclick = () => {
          showingPilot = false;
          plan[i] = a;
          judgment = false;
          save();
          tree();
          root
            .querySelector('[data-node="' + i + '"][data-arm="' + a + '"]')
            .focus();
        };
        card.append(b);
      }
      row.append(card);
    }
  }
  $("test-tree").disabled = false;
  $("deeper").hidden = level >= wins.length || level === 2;
  $("moon").hidden = earned.length < 3;
  $("redo").hidden = wins.length < 3;
  if (!judgment) {
    $("tree-result").textContent =
      level < wins.length
        ? "This spirit’s light is yours. Try a different branch or swim onward."
        : "Light the branches to check your complete plan.";
    return;
  }
  const score =
    "Your plan averages " +
    result.value.toFixed(4) +
    " catches. The best possible plan averages " +
    result.target.toFixed(4) +
    ". ";
  const gap = result.nodes.find((n) => n.gap > 1e-10);
  $("tree-result").textContent = gap
    ? score +
      "Revisit “" +
      pathLabel(gap.path) +
      "”. With the best later decisions, cotton first there gives " +
      gap.choices[0].toFixed(4) +
      " and reed gives " +
      gap.choices[1].toFixed(4) +
      " expected catches."
    : score + f.name + " lights your way!";
}
$("test-tree").onclick = () => {
  judgment = true;
  if (trial(level, plan).won && level === wins.length) {
    wins.push([...plan]);
    if (wins.length === 3) earned = wins.map((p) => [...p]);
  }
  save();
  tree();
};
$("deeper").onclick = () => enter(Math.min(2, level + 1));
$("redo").onclick = () => {
  wins = [];
  enter(0);
};
function fileDownload(name, obj) {
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function paintPilot() {
  $("pilot").disabled = false;
  $("pilot-day").hidden = !showingPilot;
  $("pilot-files").hidden = !showingPilot;
  const log = $("crossing");
  log.replaceChildren();
  if (!showingPilot) return;
  let path = "";
  for (const row of pilot(pilotSeed, level, plan)) {
    log.append(
      node(
        "li",
        pathLabel(path) +
          " → " +
          toolNames[row.tool] +
          " → ticket " +
          row.reply.ticket +
          ", edition " +
          row.reply.edition +
          " (wanted " +
          row.query.edition +
          ") → " +
          (row.accepted
            ? "Board at " + row.reply.gate + " Gate."
            : "Refer to harbor master.") +
          (row.next === null
            ? " End shift."
            : row.accepted
              ? " Take catch branch."
              : " Take slip branch."),
      ),
    );
    path += row.accepted ? "C" : "S";
  }
}
$("pilot").onclick = () => {
  showingPilot = true;
  paintPilot();
};
$("pilot-day").onclick = () => {
  pilotSeed = (pilotSeed % 1000000) + 1;
  save();
  paintPilot();
};
$("plan-download").onclick = () =>
  fileDownload("mizufusen-plan.json", { version: 1, level, plan });
const methods = {
  greedy:
    "Try each tool once, then choose the one with the highest verified success fraction. An unlucky first lookup can leave a good tool unused.",
  ucb: "Try each tool once. Then add an exploration bonus to its verified fraction. A tool with fewer observations gets a larger bonus.",
  window:
    "Use the same kind of bonus with just the last 12 guests. Old receipts leave the decision window when new guests arrive.",
  posterior:
    "Start each tool at Beta(1, 1). Sample a plausible success rate for each from its updated distribution and call the tool with the larger sample.",
};
function trace() {
  if (!run?.receipts.length) return;
  const r = run.receipts[inspecting],
    t = $("trace");
  t.replaceChildren();
  const parts = [
    [
      "Policy chose",
      toolNames[r.tool] +
        ". Earlier hits / calls · " +
        r.hits.map((h, i) => h + " / " + r.pulls[i]).join(" and ") +
        ". Scores · " +
        r.scores
          .map((x) => (x === null ? "untried" : x.toFixed(3)))
          .join(" and ") +
        ".",
    ],
    [
      "Lookup returned",
      r.reply.ticket +
        " · edition " +
        r.reply.edition +
        " · " +
        r.reply.gate +
        " Gate.",
    ],
    [
      "Harness checked",
      "Wanted " +
        r.query.ticket +
        " at edition " +
        r.query.edition +
        ". " +
        (r.accepted ? "Current match." : "Old edition."),
    ],
    ["Agent answered", r.answer],
  ];
  for (const [k, v] of parts) {
    const li = node("li", "");
    li.append(node("b", k), node("span", v));
    t.append(li);
  }
  $("inspect").value = inspecting;
}
function ferry() {
  run = sail(seed, weather, policy, count);
  $("policy").value = policy;
  $("weather").value = weather;
  $("method").textContent = methods[policy];
  $("router").disabled = false;
  $("one").disabled = count === 80;
  $("all").disabled = count === 80;
  $("race").disabled = false;
  $("shift-count").textContent =
    "Day " +
    seed +
    " · " +
    count +
    " / 80 guests · " +
    run.catches +
    " verified answers";
  const last = run.receipts.at(-1);
  $("shift-result").textContent = last
    ? "Guest " + count + " · " + toolNames[last.tool] + " · " + last.answer
    : "Send a guest to see which tool runs and which observation comes back.";
  const strip = $("timeline");
  strip.replaceChildren();
  const picker = $("inspect");
  picker.replaceChildren();
  run.receipts.forEach((r, i) => {
    const mark = node("span", r.tool === 0 ? "B" : "D");
    mark.className = r.accepted ? "fresh" : "stale";
    mark.title =
      "Guest " +
      (i + 1) +
      " · " +
      toolNames[r.tool] +
      " · " +
      (r.accepted ? "verified" : "old edition");
    strip.append(mark);
    picker.add(new Option(mark.title, i));
  });
  for (const id of ["inspect-label", "trace", "pack"]) $(id).hidden = !count;
  trace();
}
function resetDesk() {
  count = 0;
  inspecting = 0;
  $("ranking").replaceChildren();
  save();
  ferry();
}
$("policy").onchange = (e) => {
  policy = e.target.value;
  resetDesk();
};
$("weather").onchange = (e) => {
  weather = e.target.value;
  resetDesk();
};
$("day").onclick = () => {
  seed = (seed % 999937) + 1;
  resetDesk();
};
function dispatch(n) {
  count = n;
  inspecting = n - 1;
  save();
  ferry();
}
$("one").onclick = () => dispatch(Math.min(80, count + 1));
$("all").onclick = () => dispatch(80);
$("inspect").onchange = (e) => {
  inspecting = Number(e.target.value);
  trace();
};
$("race").onclick = () => {
  const table = document.createElement("table"),
    caption = node(
      "caption",
      "64 matched days × 80 guests · " +
        (weather === "calm" ? "calm water" : "changing tide"),
    );
  table.append(caption);
  const h = table.createTHead().insertRow();
  for (const k of [
    "Policy",
    "Mean verified answers",
    "Mean expected lost answers",
  ])
    h.append(node("th", k));
  const body = table.createTBody();
  for (const row of race(weather, seed)) {
    const tr = body.insertRow();
    tr.append(
      node("th", policies[row.policy]),
      node("td", row.catches.toFixed(2)),
      node("td", row.regret.toFixed(2)),
    );
  }
  $("ranking").replaceChildren(table);
};
$("download").onclick = () => {
  if (count)
    fileDownload("mizufusen-shift.json", {
      version: 1,
      seed,
      weather,
      policy,
      count,
      run,
    });
};
pond();
tree();
ferry();
