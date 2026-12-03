import {
  requests,
  gates,
  mix,
  fitsBoat,
  groupMap,
  storageBytes,
  causalRows,
} from "./examples/suimon/sluice.mjs";
const get = (id) => document.getElementById(id);
const names = ["Lantern dock", "Waterwheels", "Moon gate"];
const coords = [
  [20, 10],
  [52, 36],
  [83, 62],
];
const done = new Set();
for (let i = 0; i < 3; i++) {
  try {
    if (localStorage.getItem("miko.suimon.terrace." + i) === "true")
      done.add(i);
  } catch {}
}
let floor = 0,
  order = 0,
  amber = 0,
  blue = 0,
  stage = "mix",
  groupRound = 0;
let connections = Array(4).fill(null);
const mask = Array.from({ length: 2 }, () => Array(5).fill(false));
const board = get("board"),
  actions = get("actions");
const feedback = (message) => {
  get("feedback").textContent = message;
};
function button(parent, title, click, primary = false) {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = title;
  el.onclick = click;
  if (primary) el.classList.add("action");
  parent.append(el);
  return el;
}
function lesson(grade, title, problem) {
  get("grade").textContent = grade;
  get("task").textContent = title;
  get("purpose").textContent = problem;
}
function passport() {
  get("moon-moth").classList.toggle("befriended", done.has(2));
  get("seals").textContent =
    done.size === 3
      ? "✧ Firefly charm earned · All three terraces lit"
      : done.size + " / 3 firefly seals · Light each terrace to open the next.";
  document.querySelectorAll("[data-floor]").forEach((b, i) => {
    b.disabled = i > 0 && !done.has(i - 1);
    if (i === floor) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
}
function visit(i, focus = false) {
  if (i < 0 || i > 2 || (i > 0 && !done.has(i - 1))) return;
  floor = i;
  const [x, y] = coords[i];
  Object.assign(get("michi").style, { left: x + "%", bottom: y + "%" });
  get("michi").setAttribute("aria-label", "Michi at the " + names[i]);
  get("location").textContent = names[i];
  feedback("");
  render();
  if (focus) get("task").focus();
}
function finish(message) {
  done.add(floor);
  try {
    localStorage.setItem("miko.suimon.terrace." + floor, "true");
  } catch {}
  actions.replaceChildren();
  passport();
  feedback(message);
  if (floor < 2)
    button(
      actions,
      "Climb to the " + names[floor + 1].toLowerCase() + " →",
      () => visit(floor + 1, true),
      true,
    );
  else
    button(
      actions,
      "Open the recorded model layer →",
      () => {
        location.hash = "observatory";
        get("load")?.click();
        get("lab-heading").focus();
      },
      true,
    );
  button(actions, "Replay this terrace", () => {
    if (floor === 0) {
      stage = "mix";
      order = amber = blue = 0;
    }
    if (floor === 1) {
      groupRound = 0;
      connections = Array(4).fill(null);
    }
    if (floor === 2) mask.forEach((row) => row.fill(false));
    feedback("");
    render();
  });
}
function boat() {
  const ticket = requests[order],
    { weights } = mix(ticket.q, gates, ticket.v);
  lesson(
    "Terrace 1 · Attention",
    ticket.name,
    "A query asks which clues matter here. Each key is matched against that query. Its weight sets how much of the corresponding value goes into the boat.",
  );
  if (stage === "tool") {
    board.innerHTML =
      "<h3>Koko still needs a blue light</h3><p>Both stored jars are amber. A keeper has just checked today’s dock. Where can the agent get a fresh clue?</p>";
    button(actions, "Reweigh the same two jars", () =>
      feedback(
        "Both values contain zero blue. Every mixture of them still has zero blue.",
      ),
    );
    button(
      actions,
      "Read the keeper’s live tray",
      () => {
        const fresh = readDock();
        const result = mix(ticket.q, gates, [[4, 0], fresh]);
        stage = "done";
        board.innerHTML =
          "<p class='flow'><span>Model proposes a lookup</span> → <span>Harness calls readDock()</span> → <span>Tool returns four blue</span> → <span>Runtime adds the reply to the next turn</span></p>";
        finish(
          "The new blue value changed the available evidence. Reusing Koko’s query now gives " +
            Math.round(result.output[0]) +
            " amber and " +
            Math.round(result.output[1]) +
            " blue. Lantern seal earned.",
        );
      },
      true,
    );
    return;
  }
  if (stage === "done") {
    board.textContent =
      "The keeper supplied a fresh blue value. The next turn could use that observation.";
    finish("Lantern seal earned.");
    return;
  }
  board.innerHTML =
    "<h3>Boat " +
    (order + 1) +
    " of 3 · Pack four lights</h3><p>" +
    ticket.goal +
    "</p><div class='jars'></div><div class='switches'></div><div class='boat-lights' aria-hidden='true'></div><p class='totals' id='hold' aria-live='polite'></p>";
  ticket.v.forEach((v, i) => {
    const color = v[0] ? "amber" : "blue",
      jar = document.createElement("div");
    jar.className = "jar " + color;
    jar.innerHTML =
      "<b>Jar " +
      (i + 1) +
      " · " +
      color +
      "</b><span>" +
      Math.round(weights[i] * 100) +
      "% of the mix</span>";
    board.querySelector(".jars").append(jar);
  });
  const update = () => {
    const lights = board.querySelector(".boat-lights");
    lights.replaceChildren();
    for (let i = 0; i < 4; i++) {
      const light = document.createElement("i");
      light.className = i < amber ? "amber" : i < amber + blue ? "blue" : "";
      lights.append(light);
    }
    get("hold").textContent =
      "On board · " + amber + " amber + " + blue + " blue";
  };
  update();
  for (const color of ["Amber", "Blue"])
    button(board.querySelector(".switches"), "＋ " + color, () => {
      if (amber + blue === 4) {
        feedback("The boat holds four. Empty it to try another mixture.");
        return;
      }
      if (color === "Amber") amber++;
      else blue++;
      feedback("");
      update();
    });
  button(board.querySelector(".switches"), "Empty boat", () => {
    amber = blue = 0;
    feedback("");
    update();
  });
  button(
    actions,
    "Launch boat",
    () => {
      if (!fitsBoat(order, amber, blue)) {
        feedback(
          amber + blue === 4
            ? "Check each jar’s color and weight. A 75% share supplies three of four lights."
            : "Load exactly four lights before launching.",
        );
        return;
      }
      if (order < 2) {
        order++;
        amber = blue = 0;
        render();
        feedback("Boat delivered. Koko has another order.");
      } else {
        stage = "tool";
        render();
        feedback(
          "Even a query favoring jar two yielded four amber lights. Look at what changed inside that jar.",
        );
      }
    },
    true,
  );
}
// The game's dock is an explicit simulated environment observation.
function readDock() {
  return [0, 4];
}
const budgets = [4, 2, 1];
function wheels() {
  lesson(
    "Terrace 2 · KV cache",
    "Connect the waterwheels",
    "Four query heads need keys and values from earlier tokens. Give the heads as many separate KV stores as the dock can hold. Heads sharing a store can still assign different weights.",
  );
  const count = budgets[groupRound],
    expected = groupMap(4, count);
  board.innerHTML =
    "<h3>Round " +
    (groupRound + 1) +
    " · " +
    count +
    " KV " +
    (count === 1 ? "store" : "stores") +
    "</h3><p>Connect consecutive heads in equal groups, starting at store A. Each head gets one connection.</p><div class='pickers'></div>";
  for (let i = 0; i < 4; i++) {
    const label = document.createElement("label");
    label.textContent = "Query " + (i + 1);
    const select = document.createElement("select");
    select.id = "wire" + i;
    select.add(new Option("Choose…", ""));
    for (let k = 0; k < count; k++)
      select.add(new Option("Store " + "ABCD"[k], String(k)));
    select.value = connections[i] === null ? "" : String(connections[i]);
    select.onchange = () => {
      connections[i] = select.value === "" ? null : Number(select.value);
      feedback("");
    };
    label.append(select);
    board.querySelector(".pickers").append(label);
  }
  button(
    actions,
    "Turn the wheels",
    () => {
      const wrong = expected.findIndex((k, i) => k !== connections[i]);
      if (wrong !== -1) {
        feedback(
          "Check query " +
            (wrong + 1) +
            ". Each store serves " +
            4 / count +
            " consecutive " +
            (4 / count === 1 ? "head." : "heads."),
        );
        return;
      }
      const bytes = storageBytes({
        positions: 11,
        kvHeads: count,
        width: 256,
        bytes: 2,
      });
      const layout = ["Multi-head", "Grouped-query", "Multi-query"][groupRound];
      const receipt =
        layout +
        " · " +
        expected.map((i) => "ABCD"[i]).join(" → ") +
        " · " +
        bytes.toLocaleString("en-US") +
        " bytes of K and V at 11 tokens, width 256, two bytes per value, one layer.";
      if (groupRound === 2) {
        finish(receipt + " Waterwheel seal earned.");
        return;
      }
      groupRound++;
      connections = Array(4).fill(null);
      render();
      feedback(receipt + " Try the smaller dock.");
    },
    true,
  );
}
function bridge() {
  lesson(
    "Terrace 3 · Causal masking",
    "Lift the moon gates",
    "Three tokens are already stored. Tokens 4 and 5 arrive together. Light every position each new token may read, including itself. A future position must stay dark.",
  );
  board.innerHTML =
    "<p>The moon moth guards this bridge. Light one wing for each correct row to befriend her.</p><p class='wings' id='wings' role='status'></p><p><b>Cached</b> 1 · 2 · 3　 <b>New</b> 4 · 5</p><div class='mask'><b>Reads ↓</b></div>";
  const goal = causalRows(5, 2);
  const showWings = () => {
    const bright = mask.filter((row, i) =>
      row.every((v, j) => v === goal[i][j]),
    ).length;
    get("wings").textContent = "Moon moth · " + bright + " of 2 wings glowing";
  };
  showWings();
  const grid = board.querySelector(".mask");
  for (let j = 1; j <= 5; j++) {
    const t = document.createElement("b");
    t.textContent = "Pos " + j;
    grid.append(t);
  }
  mask.forEach((row, i) => {
    const label = document.createElement("b");
    label.textContent = "Token " + (i + 4);
    grid.append(label);
    row.forEach((value, j) => {
      const b = button(grid, value ? "Lit" : "Dark", () => {
        mask[i][j] = !mask[i][j];
        showWings();
        b.setAttribute("aria-pressed", String(mask[i][j]));
        b.textContent = mask[i][j] ? "Lit" : "Dark";
        feedback("");
      });
      b.setAttribute(
        "aria-label",
        "Token " + (i + 4) + " reads position " + (j + 1),
      );
      b.setAttribute("aria-pressed", String(value));
    });
  });
  button(
    actions,
    "Open the moon gate",
    () => {
      const want = causalRows(5, 2);
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 5; j++)
          if (mask[i][j] !== want[i][j]) {
            feedback(
              "Token " +
                (i + 4) +
                " is at absolute position " +
                (i + 4) +
                ". Position " +
                (j + 1) +
                (want[i][j]
                  ? " is available. Light its gate."
                  : " is still in its future. Close that gate."),
            );
            return;
          }
      finish(
        "The gate moth bows. Token 4 reads positions 1–4. Token 5 reads 1–5. You kept the old context and hid the future. Moon gate seal earned.",
      );
    },
    true,
  );
}
function render() {
  board.replaceChildren();
  actions.replaceChildren();
  passport();
  [boat, wheels, bridge][floor]();
}
document
  .querySelectorAll("[data-floor]")
  .forEach((b, i) => (b.onclick = () => visit(i, true)));
get("waterside").onkeydown = (e) => {
  if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
    e.preventDefault();
    visit(floor + (e.key === "ArrowRight" ? 1 : -1));
  }
};
visit(0);
import { startObservatory } from "./suimon-lab.mjs";
startObservatory();
