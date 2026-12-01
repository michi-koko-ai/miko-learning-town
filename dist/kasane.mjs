import {
  bindings,
  moves,
  recall,
  watch,
  journey,
  routes,
} from "./kasane-engine.mjs";
const el = (id) => document.getElementById(id),
  key = "miko-kasane-stair-v1";
const badges = {
  moth: "Silk lantern",
  moss: "Moss bell",
  fox: "Moon cord",
  gate: "Echo key",
  keeper: "Route compass",
};
const mark = { pearl: "● Pearl", stripe: "≋ Stripes", knot: "✣ Knot" };
const bindingText = {
  shared: "Every family reads the newest move for this mark.",
  family: "Only this family reads what you store here.",
  layered:
    "Share a new mark. When a family conflicts with the common move, keep an exception for that family.",
};
const pp = (n) => (n > 0 ? "+" : "") + Number((100 * n).toFixed(1)) + " pp",
  pct = (n) => Number((100 * n).toFixed(1)) + "%";
const button = (attr, value, name) =>
  '<button type="button" data-' +
  attr +
  '="' +
  value +
  '">' +
  name +
  "</button>";
const options = () =>
  Object.entries(bindings)
    .map(([k, v]) => '<option value="' + k + '">' + v + "</option>")
    .join("");
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
function metrics(m) {
  return (
    '<div class="metrics"><b>Final accuracy · ' +
    pct(m.accuracy) +
    "</b><b>Backward transfer · " +
    pp(m.backward) +
    "</b><b>Forward transfer · " +
    pp(m.forward) +
    "</b></div>"
  );
}
function size(n, name) {
  return n + " " + name + (n === 1 ? "" : "s");
}
async function load() {
  const result = await fetch("examples/kasane-floors.json");
  if (!result.ok) throw Error();
  const { floors } = await result.json(),
    ids = floors.map((f) => f.id),
    byId = Object.fromEntries(floors.map((f) => [f.id, f]));
  let data = {};
  try {
    data = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  let plan = [];
  for (const mode of Array.isArray(data.plan) ? data.plan : []) {
    if (plan.length === 3 || !Object.hasOwn(bindings, mode)) break;
    plan.push(mode);
  }
  const pending = floors[plan.length];
  let beat =
    Number.isInteger(data.beat) && data.beat >= 0 && pending
      ? Math.min(data.beat, pending.lessons.length)
      : 0;
  let visit =
    Number.isInteger(data.visit) &&
    data.visit >= 0 &&
    data.visit <= Math.min(2, plan.length)
      ? data.visit
      : Math.min(2, plan.length);
  let checked = new Set(
    plan.length === 3 && Array.isArray(data.checked)
      ? data.checked.filter((id) => ids.includes(id))
      : [],
  );
  const earned = new Set(
    Array.isArray(data.earned)
      ? data.earned.filter((v) => Object.hasOwn(badges, v))
      : [],
  );
  let selected = [plan.length, 0],
    lastBattle = null,
    lastTrial = null,
    oldTrial = null,
    blobUrl;
  function save() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          plan,
          beat,
          visit,
          checked: [...checked],
          earned: [...earned],
        }),
      );
    } catch {
      el("save-error").hidden = false;
    }
  }
  function say(text, error = false) {
    el("signal").textContent = text;
    el("signal").dataset.error = String(error);
  }
  function ringEffect(symbol) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const spark = document.createElement("span");
    spark.className = "spell-spark";
    spark.setAttribute("aria-hidden", "true");
    spark.textContent = symbol;
    el("shrine-map").append(spark);
    const motion = spark.animate(
      [
        { transform: "translate(-20%,0) scale(.9)", opacity: 1 },
        { transform: "translate(10%,-40px) scale(1.35)", opacity: 0 },
      ],
      { duration: 700, easing: "ease-out" },
    );
    motion.onfinish = () => spark.remove();
  }
  function focusScene() {
    const heading = el("arena").querySelector("h3");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
  const report = () => journey(floors, ids, plan);
  function markCount() {
    el("charms").textContent = earned.size + " / 5 charms";
  }
  function rows(traces) {
    return (
      '<ul class="marks">' +
      traces
        .map(
          (t) =>
            '<li class="' +
            (t.ok ? "" : "miss") +
            '"><b>' +
            (t.ok ? "✓ " : "↺ ") +
            t.name +
            "</b> · " +
            mark[t.cue] +
            " → " +
            t.move +
            " (" +
            t.source +
            "). " +
            (t.ok ? "Guard calmed." : "The guard wanted " + t.expected + ".") +
            "</li>",
        )
        .join("") +
      "</ul>"
    );
  }
  function notebook(notes) {
    el("notes").innerHTML = notes.length
      ? "<ul>" +
        notes
          .map(
            (n) =>
              "<li><b>" +
              (n.scope === "town" ? "Shared ribbon" : byId[n.scope].spirit) +
              " · " +
              mark[n.cue] +
              "</b> → " +
              moves[n.move] +
              "</li>",
          )
          .join("") +
        "</ul><p>Michi checks the family note first, then the shared ribbon. With neither, Michi rings the bell.</p>"
      : "<p>The notebook is empty. Michi rings the bell by default. The baseline row records how often that works.</p>";
  }
  function census(run) {
    const [r, c] = selected;
    el("matrix").innerHTML =
      '<div class="table-box"><table><caption>Guards calmed out of four</caption><thead><tr><th scope="col">Notebook checkpoint</th>' +
      floors.map((f) => '<th scope="col">' + f.spirit + "</th>").join("") +
      "</tr></thead><tbody>" +
      run.matrix
        .map(
          (row, i) =>
            '<tr><th scope="row">' +
            (i ? "After " + floors[i - 1].spirit : "Empty notebook") +
            "</th>" +
            row
              .map(
                (v, j) =>
                  '<td><button type="button" data-cell="' +
                  i +
                  "-" +
                  j +
                  '" aria-label="' +
                  (i ? "After " + floors[i - 1].spirit : "Empty notebook") +
                  ", " +
                  floors[j].spirit +
                  ", " +
                  v +
                  ' of 4" aria-pressed="' +
                  (r === i && c === j) +
                  '" class="' +
                  (v === 4 ? "full" : v === 0 ? "empty" : "") +
                  '">' +
                  v +
                  " / 4</button></td>",
              )
              .join("") +
            "</tr>",
        )
        .join("") +
      "</tbody></table></div>";
    const snap = journey(floors, ids, plan.slice(0, r));
    el("sample").innerHTML =
      "<article><h3>" +
      floors[c].spirit +
      " · " +
      (r ? "after " + floors[r - 1].spirit : "empty notebook") +
      "</h3>" +
      rows(watch(snap.notes, floors[c])) +
      "</article>";
    if (run.metrics)
      el("sample").innerHTML +=
        metrics(run.metrics) +
        "<p><b>Backward transfer.</b> Compare each earlier floor’s final score with its own score just after training. Moth " +
        pp(run.metrics.old[0]) +
        ", moss " +
        pp(run.metrics.old[1]) +
        ".</p><p><b>Forward transfer.</b> Compare each later floor just before its lesson with its empty-book score. Moss " +
        pp(run.metrics.ahead[0]) +
        ", fox " +
        pp(run.metrics.ahead[1]) +
        ". “pp” means percentage points.</p>";
  }
  function draw() {
    const run = report(),
      idx = plan.length,
      f = floors[idx];
    markCount();
    notebook(run.notes);
    const surface = el("shrine-map");
    surface.style.setProperty("--walk-x", [16, 50, 84][visit] + "%");
    surface.style.setProperty("--walk-y", [9, 22, 35][visit] + "%");
    for (const [i, gate] of [
      ...el("steps").querySelectorAll("button"),
    ].entries()) {
      gate.disabled = i > idx;
      gate.setAttribute("aria-current", i === visit ? "location" : "false");
      gate.textContent =
        (i > idx ? "Locked · " : i < idx ? "✓ " : "") +
        (i + 1) +
        ". " +
        floors[i].title;
    }
    if (f && visit !== idx) {
      const old = floors[visit];
      el("arena").innerHTML =
        '<article class="ledger"><small>On the path · ' +
        old.title +
        "</small><h3>Walk to " +
        f.title +
        "</h3><p>The current notebook calms " +
        run.matrix.at(-1)[visit] +
        " / 4 " +
        old.spirit.toLowerCase() +
        " guards here. The next lesson waits on landing " +
        (idx + 1) +
        ".</p>" +
        button("travel", idx, "Walk to " + f.title + " →") +
        "<details><summary>Replay these four guards</summary>" +
        rows(watch(run.notes, old)) +
        "</details></article>";
    } else if (f) {
      const lesson = f.lessons[beat];
      const art =
        '<img class="portrait" src="assets/' +
        f.sprite +
        '.webp" alt="' +
        f.spirit +
        '">';
      if (lesson) {
        const advice = recall(run.notes, f.id, lesson.cue);
        el("arena").innerHTML =
          "<p><b>What you’re learning.</b> " +
          f.purpose +
          '</p><div class="battle"><div class="arena-sides"><div><small>Floor ' +
          (idx + 1) +
          " · " +
          f.title +
          "</small><h3>" +
          f.spirit +
          '</h3><span class="mark">' +
          mark[lesson.cue] +
          '</span><span class="progress">Customs discovered · ' +
          beat +
          " / " +
          f.lessons.length +
          "</span></div>" +
          art +
          "</div></div><p><b>Keeper’s clue.</b> " +
          lesson.clue +
          "</p><p><b>Michi’s current move.</b> " +
          moves[advice.move] +
          " · " +
          advice.source +
          '.</p><div class="actions">' +
          button("move", "bell", "Ring the bell") +
          button("move", "fan", "Unfold the fan") +
          button("move", "notebook", "Try Michi’s current move") +
          "</div>";
      } else {
        el("arena").innerHTML =
          "<p><b>Choose what the agent will remember.</b> The keeper showed " +
          size(f.lessons.length, "custom") +
          '. Bind them to the notebook, then Koko will retest every landing.</p><div class="battle"><div class="arena-sides"><div><small>' +
          f.title +
          " · Memory forge</small><h3>Bind the guardian’s lesson</h3><p>" +
          f.lessons.map((l) => mark[l.cue] + " → " + l.move).join(" · ") +
          "</p></div>" +
          art +
          '</div></div><div class="actions">' +
          Object.entries(bindings)
            .map(([v, t]) => button("bind", v, t))
            .join("") +
          '</div><ul class="option-note">' +
          Object.entries(bindingText)
            .map(([v, t]) => "<li><b>" + bindings[v] + ".</b> " + t + "</li>")
            .join("") +
          "</ul>";
      }
    } else {
      const victories = floors.filter(
        (v, i) => checked.has(v.id) && run.matrix[3][i] === 4,
      ).length;
      el("arena").innerHTML =
        '<div class="battle"><div class="arena-sides"><div><small>Final guardian · ' +
        victories +
        " / 3 echoes restored</small><h3>" +
        (victories === 3 ? "The Echo Gate is open" : "The fox’s Echo Gate") +
        '</h3><p>Send Michi back alone. Each ward opens when the notebook calms all four guards on its floor. The test run leaves the pages untouched.</p></div><img class="portrait" src="assets/foe-kitsune.webp" alt="Moon fox guarding the final door"></div></div><div class="actions">' +
        floors
          .map((v, i) =>
            button(
              "return",
              v.id,
              (checked.has(v.id)
                ? run.matrix[3][i] === 4
                  ? "✓ "
                  : "↺ "
                : "") +
                "Revisit " +
                v.title,
            ),
          )
          .join("") +
        "</div>" +
        (lastBattle
          ? '<article class="ledger"><h3>' +
            byId[lastBattle].title +
            " · " +
            run.matrix[3][ids.indexOf(lastBattle)] +
            " / 4 calm</h3>" +
            rows(watch(run.notes, byId[lastBattle])) +
            "</article>"
          : "") +
        '<details class="rewind"><summary>Rebind a lesson and challenge the gate again</summary><p>Restore the notebook from just before that lesson. Keep its demonstrations ready at the forge. You can discover and bind later lessons again.</p><div class="actions">' +
        floors
          .map((v, i) => button("rewind", i, "Rebind " + v.spirit))
          .join("") +
        "</div></details>" +
        (victories === 3
          ? '<a class="primary" href="#tower">Take the six-route trial ↓</a>'
          : "");
    }
    census(run);
  }
  el("steps").innerHTML = floors
    .map(
      (f, i) =>
        '<li><button type="button" data-travel="' +
        i +
        '">' +
        f.title +
        "</button></li>",
    )
    .join("");
  function walk(n) {
    if (!Number.isInteger(n) || n < 0 || n > Math.min(2, plan.length)) return;
    visit = n;
    if (plan.length !== 3) {
      save();
      draw();
      say("Arrived at " + floors[n].title + ".");
      return;
    }
    lastBattle = ids[n];
    checked.add(lastBattle);
    const run = report(),
      s = run.matrix[3][ids.indexOf(lastBattle)];
    const open = checked.size === 3 && run.matrix[3].every((v) => v === 4);
    if (open) {
      earned.add("gate");
      ringEffect("✦");
    }
    selected = [3, ids.indexOf(lastBattle)];
    save();
    draw();
    say(
      open
        ? "Echo key earned. Michi passed all twelve guards with the final notebook."
        : s === 4
          ? "The ward lights up. Visit another landing to test what the notebook retained."
          : "This ward is still closed. Compare the final row with the earlier notebook, then rebind at the forge.",
      s !== 4,
    );
  }
  el("shrine-map").addEventListener("keydown", (ev) => {
    if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
    ev.preventDefault();
    walk(visit + (ev.key === "ArrowRight" ? 1 : -1));
  });
  el("encounter").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    const d = b.dataset,
      idx = plan.length,
      f = floors[idx];
    if (d.move && f && visit === idx && beat < f.lessons.length) {
      const l = f.lessons[beat],
        chosen =
          d.move === "notebook"
            ? recall(report().notes, f.id, l.cue).move
            : d.move;
      if (chosen !== l.move) {
        say(
          "The " +
            f.spirit.toLowerCase() +
            " stays alert. Your " +
            chosen +
            " did not soothe the " +
            l.cue +
            " mark. Read the keeper’s clue and try again.",
          true,
        );
        return;
      }
      beat++;
      save();
      draw();
      focusScene();
      ringEffect(chosen === "bell" ? "♫" : "❧");
      say(
        f.spirit +
          " calmed. You discovered " +
          mark[l.cue] +
          " → " +
          chosen +
          ". " +
          (beat === f.lessons.length
            ? "Choose a binding at the forge."
            : "A new mark appears."),
      );
      return;
    }
    if (
      d.bind &&
      visit === idx &&
      f &&
      beat === f.lessons.length &&
      Object.hasOwn(bindings, d.bind)
    ) {
      plan.push(d.bind);
      beat = 0;
      earned.add(f.id);
      selected = [plan.length, idx];
      save();
      draw();
      focusScene();
      ringEffect("✦");
      const line = report().matrix.at(-1);
      say(
        f.seal +
          " charm earned. Koko retested the moth, moss and fox guards: " +
          line.join(" / ") +
          " calm respectively, out / 4 each.",
      );
      return;
    }
    if (d.travel !== undefined) {
      walk(+d.travel);
      return;
    }
    if (idx === 3 && ids.includes(d.return)) {
      walk(ids.indexOf(d.return));
      return;
    }
    if (idx === 3 && d.rewind !== undefined && [0, 1, 2].includes(+d.rewind)) {
      const n = +d.rewind;
      plan = plan.slice(0, n);
      beat = floors[n].lessons.length;
      visit = n;
      selected = [n, n];
      checked.clear();
      lastBattle = null;
      save();
      draw();
      say(
        "Restored the checkpoint before " +
          floors[n].title +
          ". Choose how to store the observed customs.",
      );
      return;
    }
  });
  el("matrix").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-cell]");
    if (!b) return;
    selected = b.dataset.cell.split("-").map(Number);
    census(report());
    el("matrix")
      .querySelector('[data-cell="' + b.dataset.cell + '"]')
      .focus({ preventScroll: true });
  });
  const sequences = routes(ids);
  el("binding-settings").innerHTML = floors
    .map(
      (f) =>
        "<label>" +
        f.spirit +
        ' binding<select id="binding-' +
        f.id +
        '">' +
        options() +
        "</select></label>",
    )
    .join("");
  el("route").innerHTML = sequences
    .map(
      (s) =>
        '<option value="' +
        s.join("-") +
        '">' +
        s.map((v) => byId[v].spirit).join(" → ") +
        "</option>",
    )
    .join("");
  const evaluate = (order) =>
    journey(
      floors,
      order,
      order.map((id) => el("binding-" + id).value),
    );
  const total = (r) => sum(r.matrix.at(-1));
  function trail(r) {
    return r.order.map((id) => byId[id].spirit).join(" → ");
  }
  el("trial").addEventListener("submit", (ev) => {
    ev.preventDefault();
    oldTrial = lastTrial;
    lastTrial = evaluate(el("route").value.split("-"));
    const r = lastTrial;
    el("audit").innerHTML =
      "<article><h3>" +
      trail(r) +
      "</h3><p>Final checkpoint · " +
      total(r) +
      " / 12 calm. The notebook occupies " +
      size(r.notes.length, "slot") +
      ".</p>" +
      metrics(r.metrics) +
      (oldTrial
        ? "<p>Previous run · " +
          trail(oldTrial) +
          " · " +
          total(oldTrial) +
          " / 12 calm.</p>"
        : "") +
      "<details><summary>Read this route’s checkpoints</summary><ol>" +
      r.matrix
        .map(
          (row, i) =>
            "<li>" +
            (i ? "After " + byId[r.order[i - 1]].spirit : "Empty notebook") +
            " · " +
            row.join(" / ") +
            " guards calm in the displayed route order.</li>",
        )
        .join("") +
      "</ol></details></article>";
    el("download").hidden = false;
    el("download-status").textContent = "";
  });
  el("sweep").addEventListener("click", () => {
    const guess = el("prediction").value;
    if (!guess) {
      el("sweep-result").innerHTML =
        "<p>Choose your prediction above, then test the same bindings on every route.</p>";
      return;
    }
    const records = sequences.map(evaluate),
      scores = records.map(total),
      low = Math.min(...scores),
      high = Math.max(...scores);
    const answer = low !== high ? "varies" : low === 12 ? "perfect" : "same",
      won = answer === guess;
    if (won) {
      earned.add("keeper");
      save();
      markCount();
    }
    el("sweep-result").innerHTML =
      "<article><h3>" +
      (won ? "Route compass earned" : "Examine the route results") +
      "</h3><p>Same bindings, same guards. Final counts run from " +
      low +
      " to " +
      high +
      ' out of twelve.</p><div class="table-box"><table><thead><tr><th>Training order</th><th>Final</th><th>Backward</th><th>Forward</th></tr></thead><tbody>' +
      records
        .map(
          (r) =>
            "<tr><th>" +
            r.order.join(" → ") +
            "</th><td>" +
            total(r) +
            " / 12</td><td>" +
            pp(r.metrics.backward) +
            "</td><td>" +
            pp(r.metrics.forward) +
            "</td></tr>",
        )
        .join("") +
      "</tbody></table></div></article>";
  });
  el("download").addEventListener("click", async () => {
    if (!lastTrial) return;
    const choices = [lastTrial.order, lastTrial.plan];
    try {
      const response = await fetch("examples/kasane_notebook.py");
      if (!response.ok) throw Error();
      const source = (await response.text())
        .replace(
          "FLOORS = None",
          "FLOORS = json.loads(" + JSON.stringify(JSON.stringify(floors)) + ")",
        )
        .replace("CHOICES = None", "CHOICES = " + JSON.stringify(choices));
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      blobUrl = URL.createObjectURL(
        new Blob([source], { type: "text/x-python" }),
      );
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = "kasane_notebook.py";
      a.click();
      el("download-status").textContent =
        "Run python3 kasane_notebook.py. Add --all to replay all 162 combinations.";
    } catch {
      el("download-status").textContent =
        "The download could not be prepared. Try again.";
    }
  });
  draw();
  say(
    plan.length || beat
      ? "Your notebook is open at the saved checkpoint."
      : "The empty notebook always rings the bell. Help Michi learn the first moth’s custom.",
  );
}
load().catch(() => {
  el("signal").innerHTML =
    'The shrine could not open its floor book. <button id="retry-load" type="button">Try again</button>';
  el("retry-load").onclick = () => location.reload();
});
