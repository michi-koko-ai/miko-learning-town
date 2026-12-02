import {
  dishes,
  policies,
  parade,
  season,
  recipe,
  morning,
  move,
  restore,
  run,
  offlineReads,
} from "./examples/recipe-shelf.mjs";
const saveKey = "miko-recipe-counter-v1",
  badge = "miko-cafe-v1/badge/shelf";
const caps = ["Morning ledger", "The crane parade", "Dusk at the tea shop"];
const goals = [
  "Learn when a tool result is fresh enough to reuse.",
  "Serve a parade of one-time guests without displacing the regulars’ recipes.",
  "Choose a cache admission policy when the crowd changes.",
];
const symbols = { P: "✿", T: "❧", K: "◇", Y: "☀", S: "✣", M: "◒" };
const button = (action, label, value = "", attrs = "") =>
  '<button type="button" data-recipe="' +
  action +
  '" data-value="' +
  value +
  '" ' +
  attrs +
  ">" +
  label +
  "</button>";
const card = (id, extra = "") =>
  id
    ? '<div class="recipe-card dish-' +
      id +
      '"><i aria-hidden="true">' +
      symbols[id] +
      "</i><strong>" +
      dishes[id] +
      "</strong><small>" +
      extra +
      "</small></div>"
    : '<div class="recipe-card vacant"><i aria-hidden="true">◇</i><span>Empty clip</span></div>';
function chips(trace, next = -1) {
  return [...trace]
    .map(
      (id, i) =>
        '<span class="order-chip dish-' +
        id +
        '" ' +
        (i === next ? 'aria-current="step"' : "") +
        ">" +
        dishes[id] +
        "</span>",
    )
    .join("");
}
function explain(row) {
  if (row.event === "hit")
    return (
      dishes[row.id] +
      " was already on the shelf. It moved to the most recently used end."
    );
  if (row.event === "pass")
    return (
      dishes[row.id] +
      " came from the ledger. Its tally of " +
      row.candidateCount +
      " did not beat " +
      dishes[row.victim] +
      " at " +
      row.victimCount +
      ". Both clips stayed."
    );
  if (!row.removed) return "An empty clip took " + dishes[row.id] + ".";
  return (
    dishes[row.id] +
    " took the least recently used clip from " +
    dishes[row.removed] +
    ". Before any fading, the two tallies were " +
    row.candidateCount +
    " and " +
    row.victimCount +
    "."
  );
}
function compare(trace, which, step) {
  const row = run(trace, which).rows[step - 1];
  return (
    '<div class="observed"><b>Guest ' +
    step +
    " · " +
    dishes[row.id] +
    "</b><p>" +
    explain(row) +
    (row.faded
      ? " After serving this guest, halve all tallies and round down."
      : "") +
    "</p><p><small>Clips after service, oldest first</small><br>" +
    row.shelf.map((id) => dishes[id]).join(" → ") +
    "</p></div>"
  );
}
export function openCounter(root) {
  let load;
  try {
    load = JSON.parse(localStorage.getItem(saveKey));
  } catch {}
  let log = Array.isArray(load) ? load : [],
    s = restore(log),
    text = "",
    storage = true;
  let observed = s.view || "aging",
    step = 17,
    custom = parade;
  const unit = new URLSearchParams(location.search).get("study");
  const door = "cafe.html#shelf";
  const guide = window.SchoolGuides;
  const back = guide?.routes[unit]?.labs.includes(door)
    ? unit
    : guide?.units[door] || "route-05";
  root.innerHTML =
    '<article class="recipe-counter"><header class="recipe-welcome"><div><p class="recipe-kicker">Mochi Cache Café · Kitchen annex</p><h1>The Two-Clip Tea Rail</h1><p>A guest asks how many scoops go into plum mochi. Michi can look it up once. Koko wants to keep the answer on a clip for the next guest. What happens when the recipe changes?</p></div><img src="assets/recipe-shelf.webp" alt="Michi points to plum and tea cards while Koko reads the bound ledger and a paper crane brings new orders."></header><ol class="recipe-shifts" aria-label="Kitchen shifts"></ol><section class="recipe-desk"><div id="shelf-goal"></div><div id="shelf-game"></div><p id="shelf-news" role="status" aria-atomic="true" tabindex="-1"></p><div id="shelf-prize"></div></section><details class="shelf-flow"><summary>Follow the read through an agent</summary><ol><li><b>Goal →</b> Koko wants today’s plum recipe. The model proposes reading Plum.</li><li><b>Harness →</b> Check the café’s edition notice. A matching cached tool result can supply the observation immediately.</li><li><b>Tool →</b> On a miss, read the signed ledger. Return the result to the model even if no clip is available.</li><li><b>Next turn →</b> The agent answers with the current scoop count. Its runtime keeps a copy if the shelf rule admits it.</li></ol><p>The ledger is durable. The two clips are temporary copies of tool results. The café’s rice press in the next room demonstrates model prefix caching.</p></details><footer><a href="#kitchen">Café counters</a><a href="school.html#unit/' +
    back +
    '">Return to study unit</a><a href="field-note-127.html">Field letter and readings</a><a download href="examples/recipe-shelf.mjs">Download the runnable shelf</a></footer></article>';
  const at = (id) => root.querySelector("#" + id);
  const rail = (a, b) =>
    '<section class="brass-rail" aria-label="The two cache slots, oldest first">' +
    a +
    b +
    "</section>";
  function keep() {
    try {
      localStorage.setItem(saveKey, JSON.stringify(log));
      if (s.phase === "prize" || (s.chapter === 2 && s.phase === "won"))
        localStorage.setItem(badge, "true");
    } catch {
      storage = false;
    }
  }
  function morningGame() {
    const order = morning[Math.min(s.step, morning.length - 1)];
    return (
      "<p><b>Edition notice</b> Plum · " +
      order.edition +
      ". Michi receives this trusted notice before deciding whether to reuse a card.</p>" +
      rail(
        card(
          s.card?.id,
          s.card
            ? "Edition " + s.card.edition + " · " + s.card.scoops + " scoops"
            : "",
        ),
        card(null),
      ) +
      '<div class="shelf-ledger"><b>Signed recipe ledger</b><span>Available at the counter · current edition ' +
      order.edition +
      "</span></div><p>" +
      (s.phase === "play"
        ? order.tip
        : s.phase === "portion"
          ? "How many scoops should the agent tell the guest to use now?"
          : "Opening shift signed.") +
      "</p>" +
      (s.phase === "play"
        ? '<div class="shelf-actions">' +
          button("ledger", "Read ledger & clip") +
          button("shelf", "Use clipped recipe") +
          button("clear", "Clear both clips") +
          "</div>"
        : s.phase === "portion"
          ? '<div class="shelf-actions">' +
            [2, 4, 6].map((n) => button("portion", n + " scoops", n)).join("") +
            "</div>"
          : "") +
      '<p class="shelf-counts">' +
      s.reads +
      " ledger reads · " +
      s.hits +
      " matching cache hits</p>"
    );
  }
  function paradeGame() {
    const st = s.rail,
      id = parade[s.guest],
      hit = st.shelf.includes(id),
      done = s.guest === parade.length;
    return (
      "<p>Koko starts with two regulars. The warmup served <b>Plum → Tea</b> three times. Four paper cranes each bring a different special before the regulars return.</p>" +
      rail(card(st.shelf[0], "Older clip"), card(st.shelf[1], "Newer clip")) +
      '<div class="guest-line">' +
      chips(parade.slice(6), s.guest - 6) +
      "</div><p><b>" +
      (done
        ? "Parade complete"
        : "Guest " +
          (s.guest + 1) +
          " of " +
          parade.length +
          " · " +
          dishes[id]) +
      "</b> " +
      (done
        ? "Check your receipt."
        : hit
          ? "The matching recipe is ready. Serve it and move its clip to the newer end."
          : "Fetch this recipe. Clipping it evicts " +
            dishes[st.shelf[0]] +
            ". Passing it along still feeds the guest.") +
      "</p>" +
      (done
        ? '<div class="shelf-actions">' +
          (s.phase === "audit"
            ? button("stamp", "Sign the parade receipt") +
              button("replay", "Replay the parade")
            : "") +
          "</div>"
        : '<div class="shelf-actions">' +
          (hit
            ? button("order", "Serve the matching card", "clip")
            : button("order", "Serve & clip", "clip") +
              button("order", "Serve without clipping", "pass")) +
          "</div>") +
      '<p class="shelf-counts">' +
      st.reads +
      " ledger reads · " +
      st.hits +
      " cache hits · " +
      st.turn +
      " guests served</p>" +
      (done
        ? "<p>With the entire queue known, the fewest possible ledger reads is " +
          offlineReads(parade) +
          ". Always clipping on a miss needs " +
          run(parade, "lru").state.reads +
          ".</p>"
        : "")
    );
  }
  function table(trace, samples) {
    return (
      "<table><thead><tr><th>Rail rule</th><th>Ledger reads</th><th>Hits</th></tr></thead><tbody>" +
      Object.entries(policies)
        .map(
          ([id, name]) =>
            '<tr><th scope="row">' +
            name +
            "</th><td>" +
            (Object.hasOwn(samples, id) ? samples[id] : "—") +
            "</td><td>" +
            (Object.hasOwn(samples, id) ? trace.length - samples[id] : "—") +
            "</td></tr>",
        )
        .join("") +
      "</tbody></table>"
    );
  }
  function seasonGame() {
    const choices = Object.entries(policies);
    let answer = "";
    if (s.phase === "choose")
      answer =
        '<h3>Which rule used the fewest ledger reads after the crowd switched?</h3><div class="shelf-actions">' +
        choices.map(([id, name]) => button("best", name, id)).join("") +
        "</div>";
    if (s.phase === "witness")
      answer =
        "<h3>Why did two rails treat Koi differently?</h3><p>Run each tally and slide to guest 19, Koi’s second visit. Pin both receipts to compare what happened to Plum’s clip.</p>";
    if (s.phase === "explain")
      answer =
        '<h3>Why did the fading tally beat the lifetime tally?</h3><div class="shelf-actions">' +
        button("explain", "Earlier requests lose weight", "aging") +
        button("explain", "The ledger gained more clips", "clips") +
        button("explain", "Koi’s recipe changed", "recipe") +
        "</div>";
    const pinned = (s.witnesses || [])
      .map(
        (id) =>
          "<li><strong>" +
          policies[id] +
          "</strong> · " +
          explain(run(season, id).rows[18]) +
          "</li>",
      )
      .join("");
    const inspected = Object.hasOwn(s.samples, observed);
    return (
      '<p>Sixteen alternating Plum and Tea orders warm the rail. The next sixteen alternate Koi and Yuzu. Every policy receives the same 32 orders and two empty clips.</p><ul class="shelf-rules"><li><b>Always clip</b> On a miss, keep the new card. When full, evict the least recently used card.</li><li><b>Lifetime tally</b> Count every request. On a full rail, admit only if the new count beats the oldest card’s count.</li><li><b>Fading tally</b> Use the same contest. After every fourth guest, halve all counts and round down.</li></ul>' +
      '<div class="shelf-actions">' +
      choices
        .map(([id, name]) =>
          button(
            "race",
            "Run " + name,
            id,
            s.phase === "won" ? "disabled" : "",
          ),
        )
        .join("") +
      "</div>" +
      table(season, s.samples) +
      (inspected
        ? '<section class="shelf-trace"><label for="receipt-step">Inspect ' +
          policies[observed] +
          ' · guest <output id="guest-value">' +
          step +
          '</output></label><input type="range" min="1" max="32" id="receipt-step" value="' +
          step +
          '"><div id="guest-detail">' +
          compare(season, observed, step) +
          "</div>" +
          (s.phase === "witness" ? button("pin", "Pin this receipt") : "") +
          "</section>"
        : "") +
      (pinned
        ? '<section aria-label="Pinned receipts"><h3>Pinned receipts</h3><ul class="shelf-receipts">' +
          pinned +
          "</ul></section>"
        : "") +
      answer
    );
  }
  function sandbox() {
    const samples = Object.fromEntries(
      Object.keys(policies).map((p) => [p, run(custom, p).state.reads]),
    );
    return (
      '<section class="shelf-lab"><h3>Make your own guest queue</h3><p>Tap dishes to append guests. Each rule starts cold. The future-aware minimum tests every legal keep or pass choice for the whole queue.</p><div class="guest-line">' +
      (chips(custom) || "The counter is empty.") +
      '</div><div class="shelf-actions">' +
      Object.entries(dishes)
        .map(([id, name]) =>
          button("append", name, id, custom.length >= 32 ? "disabled" : ""),
        )
        .join("") +
      button("clear-queue", "Clear queue") +
      button("set-queue", "Load crane parade", "parade") +
      button("set-queue", "Load dusk rush", "season") +
      "</div>" +
      table(custom, samples) +
      "<p><b>Future-aware minimum · " +
      offlineReads(custom) +
      " ledger reads</b></p></section>"
    );
  }
  function render(focus) {
    const finished = s.phase === "prize";
    root.querySelector(".recipe-shifts").innerHTML = caps
      .map(
        (name, i) =>
          "<li " +
          (s.chapter === i ? 'aria-current="step"' : "") +
          ">" +
          (i < s.chapter || (i === s.chapter && (s.phase === "won" || finished))
            ? "✦ "
            : "◇ ") +
          name +
          "</li>",
      )
      .join("");
    at("shelf-goal").innerHTML =
      '<p class="recipe-kicker">Shift ' +
      (s.chapter + 1) +
      ' of 3</p><h2 tabindex="-1">' +
      (finished ? "The Brass Recipe Clip" : caps[s.chapter]) +
      "</h2><p><b>Your challenge</b> " +
      goals[s.chapter] +
      "</p>";
    at("shelf-game").innerHTML = finished
      ? sandbox()
      : s.chapter === 0
        ? morningGame()
        : s.chapter === 1
          ? paradeGame()
          : seasonGame();
    at("shelf-news").textContent =
      (text ||
        [
          "Koko opens the ledger at the Plum page.",
          "The paper cranes have arrived.",
          "Run each rail rule, then inspect a receipt from the new crowd.",
        ][s.chapter]) + (!storage ? " Progress is held only in this tab." : "");
    at("shelf-prize").innerHTML =
      s.phase === "won"
        ? button(
            "next",
            s.chapter === 2
              ? "Claim the Brass Recipe Clip"
              : "Collect pin and open next shift",
          )
        : finished
          ? "<p><b>Try it outside town</b> An order-status agent can cache the result of a read. Choose a freshness signal and measure both source calls and incorrect answers before reusing it.</p>" +
            button("restart", "Play the shifts again")
          : "";
    if (focus)
      (root.querySelector(focus) || at("shelf-news")).focus({
        preventScroll: focus.startsWith("[data-recipe"),
      });
  }
  function click(e) {
    const btn = e.target.closest("[data-recipe]");
    if (!btn) return;
    const { recipe: action, value } = btn.dataset;
    if (action === "restart") {
      log = [];
      s = restore(log);
      text = "The ledger is open.";
      keep();
      render("#shelf-goal h2");
      return;
    }
    if (
      s.phase === "prize" &&
      ["append", "clear-queue", "set-queue"].includes(action)
    ) {
      if (
        action === "append" &&
        Object.hasOwn(dishes, value) &&
        custom.length < 32
      )
        custom += value;
      if (action === "clear-queue") custom = "";
      if (action === "set-queue") custom = value === "season" ? season : parade;
      text = "Compared all rules on " + custom.length + " orders.";
      keepLab();
      render(
        '[data-recipe="' + action + '"][data-value="' + value + '"]:enabled',
      );
      return;
    }
    const prev = s;
    const entry = action === "pin" ? [action, observed, step] : [action, value];
    const result = move(s, ...entry);
    s = result.state;
    text = result.text;
    if (action === "race" && Object.hasOwn(s.samples, value)) {
      observed = value;
      step = 17;
    }
    if (s !== prev) {
      log.push(entry);
      keep();
    }
    let focus = '[data-recipe="' + action + '"][data-value="' + value + '"]';
    if (action === "next") focus = "#shelf-goal h2";
    else if (s.phase === "won") focus = '[data-recipe="next"]';
    else if (s.phase !== prev.phase || (s.chapter === 1 && action === "order"))
      focus = "#shelf-news";
    render(focus);
  }
  // The custom queue is separate from the durable course badge and the shift history.
  function keepLab() {
    try {
      localStorage.setItem(saveKey + "/queue", custom);
    } catch {
      storage = false;
    }
  }
  try {
    const q = localStorage.getItem(saveKey + "/queue");
    if (typeof q === "string" && /^[PTKYSM]{0,32}$/.test(q)) custom = q;
  } catch {}
  function scrub(e) {
    if (e.target.id !== "receipt-step") return;
    step = Number(e.target.value);
    at("guest-value").textContent = step;
    at("guest-detail").innerHTML = compare(season, observed, step);
  }
  root.addEventListener("click", click);
  root.addEventListener("input", scrub);
  render();
  return () => {
    root.removeEventListener("click", click);
    root.removeEventListener("input", scrub);
  };
}
