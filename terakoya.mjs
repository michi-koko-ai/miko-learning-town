import {
  roles,
  skills,
  parameters,
  updateBelief,
  beliefs,
  cards,
  cardById,
  nextCard,
  answer,
  requiredCatches,
  beginRescue,
  rescueActions,
  act,
} from "./examples/terakoya.mjs";
const key = "miko-terakoya-v1",
  $ = (s) => document.querySelector(s),
  pct = (p) => Math.round(100 * p) + "%";
const defaults = () => ({
  screen: "lesson",
  shown: [],
  book: [],
  hintId: null,
  run: null,
  badge: false,
});
function read() {
  const clean = defaults();
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved) return clean;
    clean.shown = skills.filter((s) => saved.shown?.includes(s));
    for (const row of Array.isArray(saved.book) ? saved.book : []) {
      if (!row || typeof row.id !== "string") break;
      const previous = clean.book;
      clean.book = answer(previous, row.id, row.first, row.hinted);
      if (previous === clean.book) break;
      if (row.caught)
        clean.book = answer(clean.book, row.id, cardById.get(row.id).skill);
    }
    if (typeof saved.hintId === "string") clean.hintId = saved.hintId;
    const run = saved.run;
    if (
      run &&
      (Object.hasOwn(rescueActions, run.phase) || run.phase === "done") &&
      ["East rack", "Bridge rack"].includes(run.location) &&
      run.owner === "Koko"
    ) {
      const canonical = beginRescue(run.location);
      let expected = canonical;
      for (const move of [
        "lookup",
        "own",
        "scan",
        "store",
        run.location === "Bridge rack" ? "bridge" : "east",
      ]) {
        if (expected.phase === run.phase) break;
        expected = act(expected, move).run;
      }
      if (Object.keys(expected).every((k) => run[k] === expected[k]))
        clean.run = expected;
    }
    const enough = clean.book.filter((r) => r.caught).length >= requiredCatches;
    clean.screen =
      clean.shown.length === 4 && saved.screen !== "lesson" ? "hunt" : "lesson";
    if (enough && saved.screen === "rescue" && clean.run)
      clean.screen = "rescue";
    clean.badge = enough && saved.badge === true;
  } catch {}
  return clean;
}
let game = read();
let role = game.shown.at(-1) || "model",
  message = "";
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(game));
  } catch {}
}
function cmd(action, label, cls = "") {
  return (
    '<button type="button" class="' +
    cls +
    '" data-act="' +
    action +
    '">' +
    label +
    "</button>"
  );
}
function currentCard() {
  const last = game.book.at(-1);
  return last && !last.caught ? cardById.get(last.id) : nextCard(game.book);
}
const caught = () => game.book.filter((r) => r.caught).length;
const spirits = [
  ["Crinkle", "•ᴗ•"],
  ["Steam Puff", "˘◡˘"],
  ["Gust", "°◇°"],
  ["Velvet", "•ω•"],
  ["Flicker", "✧ᴗ✧"],
  ["Inky", "•⌓•"],
  ["Dimple", "˙ᵕ˙"],
  ["Cinder", "◕ᴗ◕"],
  ["Foxy", "ᵔᴥᵔ"],
  ["Latch", "°ω°"],
  ["Ripple", "•◡•"],
  ["Tailwind", "˘ᴗ˘"],
];
function ink(card) {
  const i = cards.indexOf(card),
    [name, face] = spirits[i];
  return (
    '<span class="spirit" role="img" aria-label="' +
    name +
    ' the ink spirit" style="--ink-hue:' +
    ((278 + i * 37) % 360) +
    '">' +
    face +
    "</span>"
  );
}
function collection() {
  const entries = game.book.filter((r) => r.caught);
  $("#album").hidden = entries.length === 0;
  $("#album-title").textContent =
    "Open my spirit sketchbook · " + entries.length + " / " + cards.length;
  $("#sketches").innerHTML = entries
    .map((r) => {
      const card = cardById.get(r.id),
        name = spirits[cards.indexOf(card)][0];
      return (
        '<details class="sketch"><summary>' +
        ink(card) +
        "<strong>" +
        name +
        "</strong></summary><p><b>" +
        card.title +
        "</b> · " +
        card.why +
        "</p></details>"
      );
    })
    .join("");
}
function notebook() {
  const score = beliefs(game.book),
    active = currentCard();
  $("#book").innerHTML =
    '<div class="scores">' +
    skills
      .map((s) => {
        const independent = game.book.filter(
          (r) => cardById.get(r.id).skill === s && !r.hinted,
        ).length;
        return (
          "<div><b>" +
          roles[s].name +
          "</b>" +
          pct(score[s]) +
          (independent ? " estimate" : " starting assumption") +
          "<small>" +
          independent +
          " independent " +
          (independent === 1 ? "answer" : "answers") +
          '</small><a href="' +
          roles[s].lab +
          '">Practice this job →</a></div>'
        );
      })
      .join("") +
    "</div>";
  const pending = game.book.at(-1),
    p = document.createElement("p");
  if (pending && !pending.caught)
    p.textContent =
      "Finish the open case. A retry uses the clue on the board and leaves the first answer in the notebook.";
  else if (active) {
    const sampled = new Set(game.book.map((r) => cardById.get(r.id).skill))
      .size;
    p.textContent =
      sampled < 4
        ? "Koko opens one case for each of the four jobs before she chooses extra practice."
        : "Koko selected the next unused case from the role with the lowest estimate that still has a fresh case. Ties go to the less-practiced role, then deck order.";
  } else
    p.textContent =
      "All twelve case scenes are in the sketchbook. Choose a practice room above to keep learning.";
  $("#book").append(p);
  collection();
  if (game.book.length) {
    const row = game.book.at(-1),
      card = cardById.get(row.id),
      last = document.createElement("p");
    if (row.hinted)
      last.textContent =
        card.title +
        " was guided practice. Koko saved the visit and kept the prior estimate.";
    else {
      const proof = updateBelief(
        beliefs(game.book.slice(0, -1))[card.skill],
        row.first === card.skill,
      );
      last.textContent =
        card.title +
        " · First choice: " +
        roles[row.first].name +
        ". Evidence for " +
        roles[card.skill].name +
        ": " +
        pct(proof.prior) +
        " before → " +
        pct(proof.afterEvidence) +
        " after that answer → " +
        pct(proof.next) +
        " allowing for learning during practice.";
    }
    $("#book").append(last);
  }
}
function arithmetic() {
  const guess = Number($("#guess").value) / 100,
    choice = $("#outcome").value;
  $("#guess-value").textContent = pct(guess);
  const result = updateBelief(parameters.prior, choice === "yes", {
    ...parameters,
    guess,
  });
  const values =
    choice === "hint"
      ? ["25% prior", "Guided practice", "25% retained"]
      : [
          "25% prior",
          pct(result.afterEvidence) + " after evidence",
          pct(result.next) + " next prior",
        ];
  $("#calculation").innerHTML =
    '<p class="math-flow">' +
    values
      .map((v) => "<b>" + v + "</b>")
      .join('<span aria-hidden="true">→</span>') +
    "</p>";
}
function render(focus = false) {
  const stage = $("#stage"),
    advance = $("#advance"),
    title = $("#title");
  advance.replaceChildren();
  $("#chapter").textContent = {
    lesson: "Floor 1 · Meet the four chalks",
    hunt: "Floor 2 · Ink spirit hunt",
    rescue: "Floor 3 · The umbrella spirit",
  }[game.screen];
  $("#tally").textContent = caught() + " / " + cards.length + " caught";
  if (game.screen === "lesson") {
    title.textContent = "Four jobs, one umbrella";
    stage.innerHTML =
      '<p>An <strong>agent</strong> works toward a goal by choosing a move, acting and checking what happened. Koko wants her umbrella back. Try each job in her agent.</p><div class="steps" aria-label="The four jobs">' +
      skills
        .map(
          (s, i) =>
            '<button data-role="' +
            s +
            '" aria-pressed="' +
            (game.shown.includes(s) && role === s) +
            '">' +
            (i + 1) +
            " · " +
            roles[s].name +
            (game.shown.includes(s) ? " ✓" : "") +
            "</button>",
        )
        .join("") +
      '</div><div class="receipt" id="example">' +
      (game.shown.length
        ? "<b>" +
          roles[role].name +
          "</b> · " +
          roles[role].job +
          " " +
          roles[role].example
        : "Koko has ticket U4. A chalk mark on yesterday’s shelf cannot tell her where her umbrella is now.") +
      "</div>";
    if (game.shown.length === 4)
      advance.innerHTML = cmd("hunt", "Open the spirit sketchbook →", "ready");
  } else if (game.screen === "hunt") {
    const last = game.book.at(-1),
      card = currentCard(),
      celebrate =
        last?.caught &&
        !(card && ["open:" + card.id, "hint:" + card.id].includes(game.hintId));
    if (celebrate || !card) {
      title.textContent = "A new sketchbook friend";
      const solved = cardById.get(last.id);
      stage.innerHTML =
        '<div class="case-head">' +
        ink(solved) +
        "<h3>" +
        solved.title +
        "</h3></div><p>" +
        solved.why +
        '</p><span class="caught">Spirit caught · ' +
        caught() +
        " of " +
        cards.length +
        "</span>";
      if (caught() >= requiredCatches)
        advance.innerHTML = cmd(
          "rescue",
          game.badge
            ? "Replay the umbrella rescue"
            : "Face the umbrella spirit →",
          "ready",
        );
      if (card)
        advance.insertAdjacentHTML(
          "beforeend",
          " " +
            cmd(
              "next",
              "Track another spirit",
              caught() < requiredCatches ? "ready" : "quiet",
            ),
        );
    } else {
      title.textContent = card.title;
      stage.innerHTML =
        '<div class="case-head">' +
        ink(card) +
        '<p>Choose the chalk for this job · Six catches open the umbrella rescue</p></div><p id="case">' +
        card.scene +
        '</p><div class="role-buttons">' +
        skills
          .map(
            (s) =>
              '<button data-guess="' +
              s +
              '"><span class="stick ' +
              s +
              '" aria-hidden="true"></span>' +
              roles[s].name +
              "</button>",
          )
          .join("") +
        "</div>" +
        cmd("hint", "Ask Michi for a clue", "quiet");
      if (!message && game.hintId === "hint:" + card.id)
        message = "Michi’s clue · " + card.hint;
    }
  } else {
    const r = game.run;
    title.textContent =
      r.phase === "done"
        ? "Koko signs the receipt"
        : "Get Koko’s umbrella back";
    const order = ["plan", "check", "read", "save", "resume"],
      labels = ["Model", "Harness", "Tool", "Runtime", "Decide"];
    stage.innerHTML =
      '<div class="rescue-flow" aria-label="Agent rescue flow">' +
      order
        .map(
          (s, i) =>
            "<span " +
            (s === r.phase ? 'aria-current="step"' : "") +
            ">" +
            labels[i] +
            "</span>",
        )
        .join("") +
      "</div>";
    let detail = "";
    if (r.phase === "plan")
      detail =
        '<label>Set today’s ledger entry for U4 <select id="location"><option ' +
        (r.location === "East rack" ? "selected" : "") +
        ">East rack</option><option " +
        (r.location === "Bridge rack" ? "selected" : "") +
        ">Bridge rack</option></select></label>";
    if (r.phase === "resume" || r.phase === "done")
      detail =
        '<p class="receipt"><b>Restored shift slip</b> · U4 · ' +
        JSON.parse(r.stored).rack +
        "</p>";
    const task = {
      plan: "Koko last saw her umbrella at the bakery. What should her model propose?",
      check:
        "Michi is signed in for Koko. Which request can her harness dispatch?",
      read: "The call passed the ticket check. Where will a current observation come from?",
      save: "The night worker is leaving. Which action lets another worker continue?",
      resume:
        "A new worker opened the saved case. Follow its observation and collect the umbrella.",
      done: "You carried a real tool reply across a shift change and used it to stop the search.",
    };
    stage.insertAdjacentHTML(
      "beforeend",
      "<p>" +
        task[r.phase] +
        "</p>" +
        detail +
        '<p class="trace">U4 · rack reads ' +
        r.calls +
        (r.reply ? " · observed " + r.reply : "") +
        "</p>",
    );
    if (r.phase === "done") {
      stage.insertAdjacentHTML(
        "beforeend",
        '<p class="caught">✦ Ink-Paw Chalk earned · ' + r.receipt + "</p>",
      );
      advance.innerHTML =
        cmd("again", "Try the other rack", "ready") +
        ' <a href="school.html#first-agent">Build a bakery agent →</a> · <a href="walk.html#at/konpeito.html%23shop">Take the Sugar-Star Abacus challenge →</a>';
      if (currentCard())
        advance.insertAdjacentHTML(
          "beforeend",
          " " + cmd("next", "Catch more spirits", "quiet"),
        );
    } else
      stage.insertAdjacentHTML(
        "beforeend",
        '<div class="choices">' +
          rescueActions[r.phase].map(([a, n]) => cmd("run-" + a, n)).join("") +
          "</div>",
      );
  }
  $("#status").textContent = message;
  notebook();
  save();
  if (focus) title.focus({ preventScroll: false });
}
$("#slate").addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button) return;
  const action = button.dataset.act;
  message = "";
  if (button.dataset.role) {
    role = button.dataset.role;
    if (!game.shown.includes(role)) game.shown.push(role);
    render();
    $("#stage [data-role=" + role + "]").focus({ preventScroll: true });
    return;
  }
  if (button.dataset.guess) {
    const card = currentCard();
    if (!card) return;
    const attempted = button.dataset.guess;
    game.book = answer(
      game.book,
      card.id,
      attempted,
      game.hintId === "hint:" + card.id,
    );
    if (attempted === card.skill) {
      game.hintId = null;
      message = "The spirit jumps into Koko’s sketchbook.";
      render(true);
    } else {
      message =
        roles[attempted].name +
        " would " +
        roles[attempted].job[0].toLowerCase() +
        roles[attempted].job.slice(1) +
        " " +
        card.hint;
      render();
      $("#stage [data-guess=" + attempted + "]").focus({ preventScroll: true });
    }
    return;
  }
  if (action === "hint") {
    const card = currentCard();
    if (!card) return;
    game.hintId = "hint:" + card.id;
    render();
    $("#stage [data-act=hint]").focus({ preventScroll: true });
    return;
  }
  if (action === "hunt" || action === "next") {
    game.screen = "hunt";
    game.hintId = "open:" + currentCard()?.id;
  } else if (action === "rescue" || action === "again") {
    game.screen = "rescue";
    game.run = beginRescue(
      action === "again" && game.run?.location === "East rack"
        ? "Bridge rack"
        : "East rack",
    );
  } else if (action?.startsWith("run-") && game.run) {
    const result = act(game.run, action.slice(4));
    game.run = result.run;
    message = result.message;
    if (game.run.phase === "done") game.badge = true;
    render(result.ok);
    if (!result.ok)
      $("#stage [data-act=" + action + "]")?.focus({ preventScroll: true });
    return;
  }
  render(true);
});
$("#slate").addEventListener("change", (e) => {
  if (e.target.id === "location") {
    game.run = beginRescue(e.target.value);
    save();
  }
});
$("#guess").addEventListener("input", arithmetic);
$("#outcome").addEventListener("change", arithmetic);
render();
arithmetic();
