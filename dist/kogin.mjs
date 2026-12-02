import {
  recipes,
  ribbon,
  splitRibbon,
  orders,
  weights,
  vote,
  energy,
  stitch,
  flips,
  parallelStep,
  unstable,
  matches,
  repair,
  audit,
} from "./examples/kogin.mjs";
const $ = (id) => document.getElementById(id);
const node = (tag, txt, cls) => {
  const e = document.createElement(tag);
  if (txt !== undefined) e.textContent = txt;
  if (cls) e.className = cls;
  return e;
};
const button = (txt, fn, id) => {
  const b = node("button", txt);
  b.type = "button";
  if (id) b.id = id;
  b.onclick = fn;
  return b;
};
const blocks = (...children) => {
  const box = node("div", undefined, "buttons");
  box.append(...children);
  return box;
};
const color = (bit) => (bit === "1" ? "indigo" : "linen");
const study = new URLSearchParams(location.search).get("study");
if (study === "route-13")
  document.querySelector("[data-study-return]").textContent =
    "Search and optimization course";
const key = "miko-kogin-v1",
  names = [
    "The torn bridge",
    "The mirror ribbon",
    "The patchwork moth",
    "My quilt frame",
  ];
function readStamps() {
  try {
    return JSON.parse(localStorage.getItem(key))?.stamps || {};
  } catch {
    return {};
  }
}
let stamps = readStamps();
const complete = (i) =>
  i === 0
    ? !!stamps.bridge
    : i === 1
      ? !!(stamps.ribbon && stamps.inverse)
      : orders.every((o) => stamps[o.id]);
function earn(id) {
  stamps = { ...stamps, ...readStamps(), [id]: true };
  try {
    localStorage.setItem(key, JSON.stringify({ stamps, badge: complete(2) }));
  } catch {}
}
let g,
  downloadURL = "",
  customPatterns = recipes.map((r) => r.tiles),
  customCue = orders[0].cue;
try {
  const saved = JSON.parse(localStorage.getItem(key + "-frame"));
  if (/^[01]{16}$/.test(saved?.cue)) customCue = saved.cue;
  if (
    typeof saved?.fourth === "string" &&
    /^[01]{16}$/.test(saved.fourth) &&
    !customPatterns.includes(saved.fourth)
  )
    customPatterns.push(saved.fourth);
} catch {}
function saveFrame() {
  try {
    localStorage.setItem(
      key + "-frame",
      JSON.stringify({ cue: customCue, fourth: customPatterns[3] }),
    );
  } catch {}
}
function setup(stage, orderIndex = 0) {
  if (stage > 0 && !complete(stage - 1)) return;
  $("distances").open = false;
  const patterns =
    stage === 0
      ? [recipes[0].tiles]
      : stage === 1
        ? [ribbon]
        : stage === 2
          ? recipes.map((r) => r.tiles)
          : [...customPatterns];
  const cue =
    stage === 0
      ? orders[0].cue
      : stage === 1
        ? splitRibbon
        : stage === 2
          ? orders[orderIndex].cue
          : customCue;
  g = {
    stage,
    orderIndex,
    patterns,
    loom: weights(patterns),
    cue,
    cloth: cue,
    history: [cue],
    pulls: 0,
    mode: "sequential",
    classified: false,
    read: false,
    printed: false,
    archive: false,
    editing: stage === 3,
    feedback: "",
    inspection: "",
  };
  draw();
}
function arrive(i) {
  const orderIndex = Math.max(
    0,
    orders.findIndex((o) => !stamps[o.id]),
  );
  setup(i, orderIndex);
  $("title").focus({ preventScroll: true });
}
function note(txt) {
  g.feedback = txt;
  $("feedback").textContent = txt;
}
function swatch(name, pattern) {
  const fig = node("figure", undefined, "swatch"),
    mini = node("span", undefined, "mini");
  mini.style.setProperty("--side", Math.sqrt(pattern.length));
  mini.setAttribute("role", "img");
  mini.setAttribute(
    "aria-label",
    name +
      " pattern, " +
      pattern
        .match(new RegExp(".{" + Math.sqrt(pattern.length) + "}", "g"))
        .join(", ") +
      "; one is indigo",
  );
  for (const bit of pattern)
    mini.append(node("i", undefined, bit === "1" ? "ink" : "linen"));
  fig.append(mini, node("figcaption", name));
  return fig;
}
function nameAt(i) {
  return g.stage === 1 ? "Ribbon" : recipes[i]?.name || "My crest";
}
function fixed() {
  return unstable(g.loom, g.cloth).length === 0;
}
function update(next) {
  g.cloth = next;
  g.history.push(next);
  if (g.stage === 1 && g.pulls === 2 && fixed()) {
    const stored = g.cloth === ribbon;
    earn(stored ? "ribbon" : "inverse");
    g.feedback = stored
      ? "The ribbon settled on the stored crest."
      : "Every stitch agrees, yet the colors are reversed. This stable cloth has no card in the gallery.";
  }
}
function chooseTile(i) {
  if (g.editing) {
    g.cloth = flips(g.cloth, [i]);
    customCue = g.cloth;
    saveFrame();
    g.cue = g.cloth;
    g.history = [g.cloth];
    g.inspection = "Painted tile " + (i + 1) + " " + color(g.cloth[i]) + ".";
    draw();
    focusTile(i);
    return;
  }
  const v = vote(g.loom, g.cloth, i),
    before = g.cloth[i];
  g.touched = i;
  const terms = g.loom[i].map((w, j) => w * (g.cloth[j] === "1" ? 1 : -1));
  const light = -terms.reduce((sum, v) => sum + Math.min(0, v), 0),
    dark = terms.reduce((sum, v) => sum + Math.max(0, v), 0);
  const total = (v.total > 0 ? "+" : "") + v.total;
  g.inspection =
    "Tile " +
    (i + 1) +
    " was " +
    color(before) +
    ". Neighbors cast " +
    dark +
    " for indigo and " +
    light +
    " for linen. Net " +
    total +
    ". " +
    (v.next === before
      ? "It stays " + color(before) + "."
      : "Michi changes it to " + color(v.next) + ".");
  if (g.stage === 1 && g.pulls < 2) {
    g.inspection =
      "Tile " +
      (i + 1) +
      " would choose " +
      color(v.next) +
      ". Pull the whole ribbon twice to see what happens when every stitch reads the old cloth.";
    draw();
    focusTile(i);
    return;
  }
  if (g.stage === 3) {
    g.inspection =
      "Tile " +
      (i + 1) +
      " reads " +
      total +
      " on this cloth and would choose " +
      color(v.next) +
      ". The shuttle follows your selected schedule.";
    draw();
    focusTile(i);
    return;
  }
  if (v.next !== before) {
    g.feedback = "";
    update(stitch(g.loom, g.cloth, i));
  }
  draw();
  focusTile(i);
}
function focusTile(i) {
  $("board")
    .querySelector('[data-tile="' + i + '"]')
    ?.focus({ preventScroll: true });
}
function passOne() {
  const i = unstable(g.loom, g.cloth)[0];
  if (i !== undefined) chooseTile(i);
}
function draw() {
  const active = document.activeElement,
    hadControl = active?.closest("#loom") && active.matches("button,select");
  if (downloadURL) {
    URL.revokeObjectURL(downloadURL);
    downloadURL = "";
  }
  const stage = g.stage,
    side = Math.sqrt(g.cloth.length);
  $("reward").textContent = complete(2)
    ? "Indigo moth charm earned"
    : [0, 1, 2].filter(complete).length + " of 3 rooms cleared";
  $("chapters").replaceChildren(
    ...names.map((n, i) => {
      const b = button(n, () => arrive(i));
      b.disabled = i > 0 && !complete(i - 1);
      if (i === stage) b.setAttribute("aria-current", "step");
      return b;
    }),
  );
  $("title").textContent =
    names[stage] + (stage === 2 ? " · " + orders[g.orderIndex].id : "");
  $("mission").textContent = [
    "Two stitches were reversed. Touch a square to hear its neighbors’ vote. Repair the cloth one stitch at a time, then compare it with the stored crest.",
    "Four stitches have a tied starting cue. Try repairing every square at once. Rewind, then try different first stitches until you find both quiet endings.",
    "Recover a candidate, identify whether the gallery actually contains it, then read Koko’s order before printing a glaze label. Clear three orders to befriend the moth.",
    "Paint a cue or weave a fourth stored pattern. Compare single-stitch and simultaneous updates. Take home the cue and the memory tool to replay your repair.",
  ][stage];
  $("cloth-title").textContent =
    stage === 3 && g.editing ? "Paint your starting cue" : "Cloth in the hoop";
  $("meter").textContent =
    "Energy " + Number(energy(g.loom, g.cloth).toFixed(3));
  const board = $("board");
  board.style.setProperty("--side", side);
  board.replaceChildren(
    ...Array.from(g.cloth, (bit, i) => {
      const b = button(bit === "1" ? "✦" : "◇", () => chooseTile(i));
      b.className = "tile " + (bit === "1" ? "ink" : "linen");
      b.dataset.tile = i;
      if (i === g.touched) b.classList.add("touched");
      b.setAttribute(
        "aria-label",
        "Row " +
          (1 + Math.floor(i / side)) +
          ", column " +
          (1 + (i % side)) +
          ", " +
          color(bit),
      );
      return b;
    }),
  );
  $("vote").textContent =
    g.inspection ||
    "Indigo votes are positive. Linen votes are negative. Select a stitch to inspect its neighbors’ combined vote.";
  const gallery = node("div", undefined, "gallery");
  g.patterns.forEach((p, i) => gallery.append(swatch(nameAt(i), p)));
  $("book").replaceChildren(gallery);
  $("distances-list").replaceChildren(
    ...g.patterns.map((pattern, i) => {
      const count = [...pattern].filter((bit, j) => bit !== g.cloth[j]).length;
      return node(
        "li",
        nameAt(i) +
          " · " +
          (count === 0
            ? "exact match"
            : count +
              (count === 1 ? " differing stitch" : " differing stitches")),
      );
    }),
  );
  $("moves").replaceChildren();
  $("finish").replaceChildren();
  $("after").replaceChildren();
  $("receipt").hidden = true;
  if (stage === 0) firstRoom();
  else if (stage === 1) ribbonRoom();
  else if (stage === 2) bossRoom();
  else workshop();
  $("feedback").textContent = g.feedback;
  if (g.history.length > 1) {
    const d = node("details"),
      s = node("summary", "See the energy after each update"),
      trail = node("ol");
    trail.id = "trail";
    for (const pattern of g.history)
      trail.append(
        node("li", String(Number(energy(g.loom, pattern).toFixed(3)))),
      );
    d.append(s, trail);
    $("finish").append(d);
  }
  if (hadControl && !active.isConnected) {
    const current = active.id ? document.getElementById(active.id) : null;
    const next =
      current ||
      $("next") ||
      $("moves").querySelector("button") ||
      $("after").querySelector("button") ||
      $("board").querySelector("button");
    next?.focus({ preventScroll: true });
  }
}
function next(txt, fn) {
  const b = button(txt, fn, "next");
  b.className = "next";
  $("after").append(b);
}
function firstRoom() {
  if (!fixed()) {
    $("moves").append(
      node(
        "p",
        "Read the stored Bridge swatch, then find where the moth changed its colors.",
      ),
      button(
        "Point to a loose stitch",
        () => {
          const i = unstable(g.loom, g.cloth)[0];
          note(
            "Look at row " +
              (1 + Math.floor(i / 4)) +
              ", column " +
              (1 + (i % 4)) +
              ". Press it to apply its vote.",
          );
          focusTile(i);
        },
        "hint",
      ),
    );
    return;
  }
  $("finish").append(
    node("h3", "Every stitch agrees"),
    node(
      "p",
      "Compare the quiet cloth with the original. Can the loom identify a candidate recipe?",
    ),
  );
  if (!g.archive)
    $("after").append(
      button(
        "File as Bridge",
        () => {
          g.archive = true;
          earn("bridge");
          g.feedback =
            "The repaired bits exactly match the stored Bridge crest. The recipe card remains a separate source.";
          draw();
        },
        "file",
      ),
      button("File as Rain", () =>
        note(
          "Compare the two middle rows to the gallery. This loom learned one Bridge crest.",
        ),
      ),
    );
  else next("Cross to the mirror ribbon →", () => arrive(1));
}
function ribbonRoom() {
  const m = $("moves");
  if (g.pulls < 2) {
    m.append(
      node(
        "p",
        "Both sides currently want to change. A simultaneous pull computes all four votes against the same old cloth.",
      ),
      button(
        "Pull all four stitches",
        () => {
          g.pulls++;
          update(parallelStep(g.loom, g.cloth));
          g.feedback =
            g.pulls === 1
              ? "All four colors flipped in one pull. Try the same rule again."
              : "Back at the exact starting cloth. Now pick the first stitch to change by itself.";
          draw();
        },
        "pull",
      ),
    );
    return;
  }
  m.append(
    node(
      "p",
      "Pick one stitch first. Each later vote reads the newest cloth. Try both the stored ribbon and its color-reversed twin.",
    ),
  );
  if (!fixed() && g.history.length > 3)
    m.append(
      button(
        "Finish one stitch at a time",
        () => {
          while (!fixed())
            update(stitch(g.loom, g.cloth, unstable(g.loom, g.cloth)[0]));
          draw();
        },
        "settle",
      ),
    );
  if (fixed()) {
    $("finish").append(
      node(
        "h3",
        g.cloth === ribbon ? "The stored ribbon" : "An unwritten ribbon",
      ),
      node(
        "p",
        "Found endings · stored " +
          (stamps.ribbon ? "✓" : "—") +
          " · unwritten " +
          (stamps.inverse ? "✓" : "—"),
      ),
    );
    $("after").append(
      button(
        "Rewind and change the first stitch",
        () => {
          g.cloth = g.cue;
          g.history = [g.cue, parallelStep(g.loom, g.cue), g.cue];
          g.inspection = "";
          g.feedback = "Same cue. Pick a different first stitch.";
          draw();
        },
        "rewind",
      ),
    );
    if (complete(1)) next("Face the patchwork moth →", () => arrive(2));
  }
}
function bossRoom() {
  const order = orders[g.orderIndex],
    match = matches(g.patterns, g.cloth),
    isStored = match.length > 0;
  const m = $("moves"),
    after = $("after");
  if (!fixed()) {
    m.append(
      node(
        "p",
        "The moth mixed three stored crests. Move a stitch yourself or ask the shuttle to find a loose one.",
      ),
      button("Move one loose stitch", passOne, "shuttle"),
    );
    return;
  }
  if (!g.classified) {
    m.append(
      node(
        "p",
        "The quilt is quiet. Compare its entire pattern to the gallery.",
      ),
      blocks(
        ...[true, false].map((guess) =>
          button(
            guess ? "Exactly matches a card" : "No exact card",
            () => {
              if (guess !== isStored) {
                note(
                  "Quiet means the votes agree. Compare every row of the cloth with each gallery card.",
                );
                return;
              }
              g.classified = true;
              g.feedback = isStored
                ? "Candidate found · " +
                  nameAt(match[0]) +
                  ". Check which version Koko ordered."
                : "No stored pattern matches. Use the order ID to recover the right recipe.";
              draw();
            },
            guess ? "known" : "unknown",
          ),
        ),
      ),
    );
    return;
  }
  if (!g.read) {
    m.append(
      button(
        "Read order " + order.id,
        () => {
          g.read = true;
          draw();
        },
        "lookup",
      ),
    );
    return;
  }
  $("receipt").hidden = false;
  $("receipt").textContent =
    "Signed order " +
    order.id +
    " · " +
    recipes.find((r) => r.id === order.recipe).name +
    " · " +
    order.glaze +
    " glaze · revision " +
    order.revision +
    ".";
  if (isStored) {
    const card = recipes[match[0]];
    m.append(
      node(
        "p",
        "Archive card · " +
          card.name +
          " · " +
          card.glaze +
          " glaze · revision " +
          card.revision +
          ".",
      ),
    );
  }
  if (!g.printed) {
    m.append(
      node("p", "Print the glaze on the current signed order."),
      blocks(
        ...["plum", "sesame", "yuzu", "ginger"].map((glaze) =>
          button(
            glaze,
            () => {
              if (glaze !== order.glaze) {
                note(
                  "The press holds the label. Read the glaze and revision on Koko’s signed order.",
                );
                return;
              }
              earn(order.id);
              g.printed = true;
              g.feedback =
                "Receipt for " +
                order.id +
                " · one " +
                glaze +
                " label. " +
                (complete(2)
                  ? "The moth gives Koko its indigo charm."
                  : "The moth leaves another order on the hook.");
              draw();
            },
            "glaze-" + glaze,
          ),
        ),
      ),
    );
  } else if (complete(2)) next("Open my quilt frame →", () => arrive(3));
  else next("Take the next order →", () => arrive(2));
  if (complete(2))
    m.append(
      blocks(
        ...orders.map((o, i) => button("Revisit " + o.id, () => setup(2, i))),
      ),
    );
  if (g.printed)
    after.append(
      node(
        "span",
        "Orders sealed · " +
          orders.filter((o) => stamps[o.id]).length +
          " of 3",
      ),
    );
}
function workshop() {
  const m = $("moves");
  if (g.editing) {
    m.append(
      node(
        "p",
        "Touch any tile to toggle its color. Start with an archived pattern if you want to damage it by hand.",
      ),
    );
    m.append(
      blocks(
        ...g.patterns.map((p, i) =>
          button(
            "Copy " + nameAt(i),
            () => {
              customCue = p;
              saveFrame();
              setup(3);
            },
            "copy-" + i,
          ),
        ),
      ),
    );
    const pin = button(
      "Store this as my fourth crest",
      () => {
        if (customPatterns.includes(g.cloth)) {
          note(
            "This crest already has a card. Change a tile to create a new one.",
          );
          return;
        }
        customPatterns = [...recipes.map((r) => r.tiles), g.cloth];
        saveFrame();
        setup(3);
        note("Michi rebuilt the links with your fourth crest.");
      },
      "store-crest",
    );
    const select = node("select");
    select.id = "schedule";
    select.append(
      new Option("One stitch at a time", "sequential"),
      new Option("All stitches at once", "parallel"),
    );
    select.value = g.mode;
    select.onchange = () => {
      g.mode = select.value;
    };
    const label = node("label", "Shuttle schedule ");
    label.append(select);
    m.append(
      pin,
      label,
      button(
        "Run this repair",
        () => {
          g.run = repair(g.patterns, g.cue, g.mode);
          g.editing = false;
          g.inspection = "";
          g.feedback =
            "Your cue is on the frame. Move the shuttle through its recorded votes.";
          draw();
        },
        "run",
      ),
    );
    const depth = node("select");
    depth.id = "tears";
    for (const k of [1, 2, 3]) depth.append(new Option(String(k), String(k)));
    const lab = node("label", "Reversed tiles per test ");
    lab.append(depth);
    const auditBox = node("details"),
      summary = node("summary", "Test all damaged crests"),
      report = node("p");
    report.id = "audit-score";
    report.setAttribute("role", "status");
    auditBox.append(
      summary,
      node(
        "p",
        "Reverse exactly this many tiles in every possible position on each stored crest. Compare the selected shuttle schedule with the closest gallery card by number of differing tiles.",
      ),
      lab,
      button(
        "Run the moth trial",
        () => {
          const t = audit(g.patterns, Number(depth.value), g.mode);
          report.textContent =
            t.cases +
            " torn crests · " +
            g.mode +
            " shuttle: " +
            t.recovered +
            " original, " +
            t.other +
            " other stored, " +
            t.unwritten +
            " unwritten, " +
            t.cycle +
            " cycles. Closest card: " +
            t.nearestCorrect +
            " original, " +
            t.nearestWrong +
            " other, " +
            t.nearestTie +
            " tied. A tied lookup asks for more evidence.";
        },
        "audit",
      ),
      report,
    );
    m.append(auditBox);
    return;
  }
  const result = g.run,
    at = g.history.length - 1;
  if (at < result.history.length - 1)
    m.append(
      button(
        "Advance the shuttle",
        () => {
          update(result.history[at + 1]);
          g.inspection =
            "Update " + g.history.length + " · " + g.mode + " schedule.";
          draw();
        },
        "advance",
      ),
    );
  else {
    $("finish").append(
      node(
        "h3",
        result.status === "cycle"
          ? "The loom returned to an earlier cloth"
          : result.match.length
            ? "Exact stored pattern · " + nameAt(result.match[0])
            : "Stable cloth with no exact card",
      ),
    );
    const rec = {
      format: "kogin-1",
      patterns: g.patterns,
      cue: g.cue,
      mode: g.mode,
      result,
    };
    downloadURL = URL.createObjectURL(
      new Blob([JSON.stringify(rec, null, 2)], { type: "application/json" }),
    );
    const link = node("a", "Download my quilt record");
    link.href = downloadURL;
    link.download = "kogin-quilt.json";
    $("finish").append(
      link,
      node(
        "p",
        "Replay with node kogin.mjs --replay kogin-quilt.json using the tool below.",
      ),
    );
  }
  $("after").append(
    button(
      "Edit the same cue",
      () => {
        const mode = g.mode;
        setup(3);
        g.mode = mode;
        draw();
      },
      "edit",
    ),
  );
}
$("board").addEventListener("keydown", (e) => {
  const target = e.target.closest("[data-tile]");
  if (!target) return;
  const side = Math.sqrt(g.cloth.length),
    delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -side, ArrowDown: side }[
      e.key
    ];
  if (delta) {
    e.preventDefault();
    focusTile(
      (Number(target.dataset.tile) + delta + g.cloth.length) % g.cloth.length,
    );
  }
});
setup(
  [0, 1, 2].find((i) => !complete(i)) ?? 3,
  Math.max(
    0,
    orders.findIndex((o) => !stamps[o.id]),
  ),
);
