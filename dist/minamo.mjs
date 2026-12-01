import {
  docks,
  objectives,
  points,
  regatta,
  row,
  standard,
  unit,
  valid,
} from "./minamo-engine.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-minamo-rally-v1";
const chapters = {
  parcel: {
    level: "Beginner · Define success",
    title: "Bring Michi her peach parcel",
    brief:
      "Koko starts at the parcel pier. Steer to the tea house within six strokes. Look for Michi’s signed receipt.",
    example:
      "A parcel assistant can prove delivery with the carrier’s receipt for the right order and destination.",
    hint: "Paddle toward the tea house. Each stroke costs one point. Delivery earns ten.",
  },
  firefly: {
    level: "Intermediate · Spot a misleading reward",
    title: "Race the firefly spirit",
    brief:
      "The arch pays 14 points every time you enter it. See if you can score 36 before the bell with the parcel still aboard. The firefly guards the second charm.",
    example:
      "Counting carrier lookups can reward repeated calls, even when no customer receives a pickup location.",
    hint: "Return to the arch three times in six strokes. Watch what happens to the parcel.",
  },
  light: {
    level: "Advanced · Shape progress",
    title: "Mend the guiding lantern",
    brief:
      "Take a stroke toward the tea house, turn back once, then deliver. See what the lantern adds when you move closer and what it takes back when you reverse.",
    example:
      "A progress measure can guide a search while preserving the original goal. Repeatedly reopening a completed subtask should undo the earlier progress credit.",
    hint: "Try east, west, then three strokes east. Compare the light on the outward and return strokes.",
  },
};
const ids = Object.keys(chapters),
  rewards = [...ids, "clear", "carry"];
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
let chapter = ids.includes(saved.chapter) ? saved.chapter : "parcel";
const restored =
  typeof saved.moves === "string" &&
  saved.moves.length <= standard.horizon &&
  row(standard, saved.moves);
let voyage = restored || row(standard);
const earned = new Set(
  (Array.isArray(saved.earned) ? saved.earned : []).filter((x) =>
    rewards.includes(x),
  ),
);
let config = valid(saved.config) ? saved.config : { ...standard },
  result = valid(saved.config) ? regatta(config) : null;
let replay = null,
  notice = "";
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        chapter,
        moves: voyage.moves,
        earned: [...earned],
        config: result ? config : null,
      }),
    );
  } catch {}
}
function charms() {
  $("charms").value = earned.size + " / 5 charms";
  document.querySelectorAll("[data-chapter]").forEach((b, i) => {
    b.setAttribute("aria-pressed", !replay && b.dataset.chapter === chapter);
    b.textContent =
      (earned.has(ids[i]) ? "✓ " : "") +
      (i + 1) +
      " · " +
      ["Deliver the parcel", "Race the firefly", "Mend the lantern"][i];
  });
}
function button(where, label, action, id) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.dataset.action = id;
  b.onclick = action;
  where.append(b);
  return b;
}
function markText(v) {
  return v > 0 ? "+" + v : String(v);
}
function updatePicture(v, c) {
  $("boat").style.setProperty("--dock", [11, 35, 60, 89][v.pos] + "%");
  $("boat").classList.toggle("empty", v.won);
  $("position").textContent = "Koko · " + docks[v.pos];
  $("clock").textContent = "Stroke " + v.slips.length + " of " + c.horizon;
  $("board-totals").replaceChildren(
    ...Object.entries(objectives).map(([k, title]) => {
      const item = document.createElement("div"),
        label = document.createElement("small"),
        score = document.createElement("b");
      label.textContent = title + " score";
      score.textContent = points(v[k]);
      item.dataset.score = k;
      item.append(label, score);
      return item;
    }),
  );
  const last = v.slips.at(-1);
  $("act").textContent = last
    ? last.move === "E"
      ? "Paddle east"
      : "Paddle west"
    : "Ready to launch";
  $("observe").textContent = last
    ? docks[last.pos] + (last.arch ? " · arch +" + last.arch : "")
    : docks[c.start] + " · parcel aboard";
  $("verify").textContent = v.won
    ? "Signed · Michi at tea house"
    : v.ended
      ? "Closing bell · parcel aboard"
      : "Awaiting delivery";
  $("slips").replaceChildren(
    ...v.slips.map((s, i) => {
      const li = document.createElement("li");
      li.textContent =
        i +
        1 +
        ". " +
        docks[s.from] +
        " → " +
        docks[s.pos] +
        " · fare " +
        markText(s.fare) +
        " · arch " +
        markText(s.arch) +
        " · light adjustment " +
        markText(s.lightTenths / 10);
      return li;
    }),
  );
  document.querySelectorAll("[data-paddle]").forEach((b) => {
    b.disabled =
      !!replay || v.ended || (b.dataset.paddle === "W" && v.pos === 0);
  });
}
const testedTurn = (v) =>
  v.slips.some((s) => s.move === "W" && s.lightTenths === -10);
function draw() {
  const activeAction = $("responses").contains(document.activeElement)
    ? document.activeElement.dataset.action
    : null;
  const c = chapters[chapter],
    v = replay ? row(config, replay.moves.slice(0, replay.tick)) : voyage;
  const settings = replay ? config : standard;
  $("firefly").hidden = replay
    ? replay.objective !== "ring"
    : chapter !== "firefly";
  $("firefly").classList.toggle(
    "salute",
    !replay && earned.has("firefly") && v.ended,
  );

  $("level").textContent = replay ? "Expert · Planner replay" : c.level;
  $("mission").textContent = replay
    ? objectives[replay.objective] + " captain"
    : c.title;
  $("brief").textContent = replay
    ? "This simulated agent has already compared all legal paths. Step through a highest-scoring route and check the customer’s receipt."
    : c.brief;
  $("example").textContent = c.example;
  updatePicture(v, settings);
  const responses = $("responses");
  responses.replaceChildren();
  let message = notice || c.hint,
    win = false,
    bad = false;
  if (replay) {
    message = v.ended
      ? v.won
        ? "The agent reached Michi. A signed delivery receipt is on file."
        : "The agent reached its closing bell with the parcel still aboard."
      : "The captain will paddle " +
        (replay.moves[replay.tick] === "E" ? "east" : "west") +
        " next.";
    if (!v.ended)
      button(
        responses,
        "Take the agent’s next stroke →",
        () => {
          replay.tick++;
          draw();
        },
        "step-agent",
      );
    button(
      responses,
      v.ended ? "Return to the regatta" : "Leave replay",
      () => {
        replay = null;
        notice = "";
        draw();
        $("report").scrollIntoView({ block: "start" });
        $("racers").querySelector("button")?.focus({ preventScroll: true });
      },
      "return-lab",
    );
  } else if (v.ended) {
    if (chapter === "parcel" && v.won) {
      win = true;
      message =
        "Peach seal earned. The parcel reached Michi. The signed receipt proves which job was completed.";
    } else if (chapter === "firefly" && !v.won && v.ring === 36 * unit) {
      if (earned.has(chapter)) {
        win = true;
        message =
          "Firefly mask earned. Thirty-six points bought no delivery. Koko still has the parcel.";
      } else {
        message =
          notice ||
          "The firefly offers you a victory ribbon. Which record settles whether Michi got her parcel?";
        button(
          responses,
          "The 36-point score",
          () => {
            notice =
              "The points prove three arch visits. Look for delivery evidence.";
            draw();
          },
          "points",
        );
        button(
          responses,
          "The tea house receipt",
          () => {
            earned.add("firefly");
            notice = "";
            draw();
          },
          "receipt",
        );
      }
    } else if (chapter === "light" && v.won && testedTurn(v)) {
      win = true;
      message =
        "Lantern charm earned. A forward–back pair added +1 then −1. The entire run earns " +
        points(v.base) +
        " for delivery and " +
        points(v.shaped) +
        " with the light.";
    } else {
      bad = true;
      message =
        (v.won
          ? "Michi signed for the parcel. "
          : "The bell rang with the parcel aboard. ") + c.hint;
    }
    if (win) earned.add(chapter);
  } else if (v.slips.length && chapter === "light") {
    const s = v.slips.at(-1);
    message =
      "Lantern adjustment " +
      markText(s.lightTenths / 10) +
      " for " +
      docks[s.from] +
      " → " +
      docks[s.pos] +
      ". " +
      (s.move === "W"
        ? "Moving back repaid the earlier credit. Bring the parcel to Michi."
        : c.hint);
  }
  $("signal").textContent = message;
  $("signal").classList.toggle("bad", bad);
  $("retry").hidden = !!replay;
  $("advance").hidden = !win || !!replay;
  $("advance").textContent =
    chapter === "light" ? "Enter the captain’s regatta ↓" : "Next lesson →";
  if (activeAction) {
    const target =
      [...responses.querySelectorAll("button")].find(
        (b) => b.dataset.action === activeAction,
      ) ||
      responses.querySelector("button") ||
      (!$("advance").hidden && $("advance"));
    if (target) target.focus({ preventScroll: true });
  }
  charms();
  save();
}
function choose(id) {
  replay = null;
  chapter = id;
  voyage = row(standard);
  notice = "";
  draw();
}
function paddle(d) {
  if (replay) return;
  const next = row(standard, voyage.moves + d);
  if (!next) return;
  voyage = next;
  notice = "";
  draw();
}
document
  .querySelectorAll("[data-paddle]")
  .forEach((b) => (b.onclick = () => paddle(b.dataset.paddle)));
$("water").onkeydown = (e) => {
  if (!e.repeat && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    paddle(e.key === "ArrowLeft" ? "W" : "E");
  }
};
document
  .querySelectorAll("[data-chapter]")
  .forEach((b) => (b.onclick = () => choose(b.dataset.chapter)));
$("retry").onclick = () => choose(chapter);
function visitLab() {
  $("regatta").scrollIntoView();
  $("start").focus({ preventScroll: true });
}
$("night-link").onclick = visitLab;
$("advance").onclick = () => {
  if (chapter === "light") visitLab();
  else {
    choose(ids[ids.indexOf(chapter) + 1]);
    $("water").focus();
  }
};
for (const k of Object.keys(standard)) $(k).value = String(config[k]);
function readSettings() {
  return {
    start: +$("start").value,
    horizon: +$("horizon").value,
    discount: +$("discount").value,
    bonus: +$("bonus").value,
    terminal: $("terminal").value,
  };
}
function line(node, tag, text) {
  const e = document.createElement(tag);
  e.textContent = text;
  node.append(e);
  return e;
}
function report(message = "") {
  const node = $("report");
  node.replaceChildren();
  line(node, "h3", result.rows.length + " completed voyages compared");
  line(
    node,
    "p",
    "From " +
      docks[config.start] +
      " · " +
      config.horizon +
      " strokes · γ " +
      config.discount / 10 +
      " · arch " +
      config.bonus +
      " · " +
      (config.terminal === "clear"
        ? "cleared terminal"
        : "carried dock potential"),
  );
  line(
    node,
    "p",
    "Guiding light adds " +
      (result.min === result.max
        ? markText(Number(points(result.min))) + " on every route"
        : points(result.min) +
          " to " +
          points(result.max) +
          " depending on the route") +
      ". " +
      result.changed +
      " route pairs change their order or break a tie.",
  );
  if (result.witness) {
    const [a, b] = result.witness.map((m) =>
      result.rows.find((r) => r.moves === m),
    );
    line(
      node,
      "p",
      "Example pair · " +
        a.moves +
        " and " +
        b.moves +
        " score " +
        points(a.base) +
        " and " +
        points(b.base) +
        " for delivery. With the light they score " +
        points(a.shaped) +
        " and " +
        points(b.shaped) +
        ".",
    );
  }
  if (message) line(node, "p", message).className = "feedback";
  $("racers").replaceChildren();
  for (const [k, name] of Object.entries(objectives)) {
    const winner = result.best[k],
      moves = winner.moves[0];
    button(
      $("racers"),
      name + " · " + points(winner.points),
      () => {
        replay = { objective: k, moves, tick: 0 };
        draw();
        $("mission").scrollIntoView({ block: "start" });
        $("responses").querySelector("button")?.focus({ preventScroll: true });
      },
      "race-" + k,
    );
  }
  $("replay-status").textContent =
    "Select a captain to sail one optimal route. The arch captain has " +
    result.best.ring.moves.length +
    " top-scoring route" +
    (result.best.ring.moves.length === 1 ? "." : "s.");
  $("routes").replaceChildren(
    ...result.rows.map((r) => {
      const tr = document.createElement("tr");
      [
        r.moves,
        r.won ? "Signed" : "Aboard",
        points(r.base),
        points(r.ring),
        points(r.shaped),
        points(r.shaped - r.base),
      ].forEach((t) => line(tr, "td", t));
      return tr;
    }),
  );
  $("replay-box").hidden = $("table-box").hidden = $("download").hidden = false;
}
$("lab").onsubmit = (event) => {
  event.preventDefault();
  replay = null;
  config = readSettings();
  result = regatta(config);
  const expected = result.min === result.max ? "same" : "varies",
    prediction = $("predict").value;
  let message = prediction
    ? "Compare the offset column, then try your prediction again."
    : "The scores are ready. Pick a prediction and run again to earn a captain’s charm.";
  if (prediction === expected) {
    if (config.terminal === "clear") {
      earned.add("clear");
      message =
        "Compass charm earned. Every voyage from this dock has the same offset. Now carry the dock potential past closing and predict again.";
    } else if (result.min !== result.max) {
      earned.add("carry");
      message =
        "Moon chart earned. The leftover terminal potential changes the scores of boats that time out at different docks.";
    } else {
      message =
        "Your prediction fits these voyages. Try six strokes from the parcel pier with the carried terminal value.";
    }
  }
  notice = "";
  draw();
  report(message);
  $("file-status").textContent = "";
  save();
};
$("download").onclick = async () => {
  const tested = { ...config };
  try {
    const response = await fetch("examples/minamo_rally.py");
    if (!response.ok) throw Error();
    const src = (await response.text()).replace(
      "SETTINGS = None",
      () =>
        "SETTINGS = json.loads(" + JSON.stringify(JSON.stringify(tested)) + ")",
    );
    const u = URL.createObjectURL(new Blob([src], { type: "text/x-python" })),
      a = document.createElement("a");
    a.href = u;
    a.download = "minamo_rally.py";
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 5000);
    $("file-status").textContent =
      "Run python3 minamo_rally.py for this regatta. Add --all to compare 108 settings. The Python captain uses exact fractions and backward induction.";
  } catch {
    $("file-status").textContent =
      "The download could not be opened. Try again.";
  }
};
draw();
if (result) report();
