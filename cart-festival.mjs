import {
  bags,
  cats,
  jobs,
  move,
  names,
  policyBaseline,
  replace,
  restore,
  score,
  shifts,
  trainedPolicy,
  trainingStep,
} from "./examples/cart-crew.mjs";
const key = "miko-festival-cart-v1",
  stamp = "miko-orchard-v1/badge/carts";
const places = { plum: 21, rest: 50, moon: 79 };
const descriptions = [
  "Could one dispatcher handle both jobs? Compare what arrived when one helper stepped aside.",
  "If a job needs two specialists, removing either can break the same delivery. Their two contributions can overlap.",
  "A policy is a rule for choosing actions. A four-ribbon bag makes Koko’s action probabilities visible.",
];
const fnButton = (action, label, a = "", b = "", attrs = "") =>
  '<button type="button" data-cart="' +
  action +
  '" data-a="' +
  a +
  '" data-b="' +
  b +
  '" ' +
  attrs +
  ">" +
  label +
  "</button>";
export function openFestival(root) {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {}
  let log = Array.isArray(saved) ? saved : [],
    s = restore(log),
    active = "Michi",
    message = "",
    storageOK = true;
  const study =
    new URLSearchParams(location.search).get("study") === "route-13"
      ? "route-13"
      : "route-08";
  root.innerHTML =
    '<article class="cart-festival"><div class="cart-intro"><p class="cart-kicker">Swarm Orchard · Festival yard</p><h1>The Twin-Bell Cart Pull</h1><p>Two cats pull the festival carts. A tanuki counts the bells. Which of Koko’s moves actually helped?</p></div><div class="cart-body"><section class="cart-play"><div id="cart-mission"></div><div id="cart-scene" aria-label="The plum cart, rest spot and moon cart in the orchard"><div class="cart-banner" id="cart-score"></div>' +
    cats
      .map(
        (c) =>
          '<div class="orchard-cat ' +
          c.toLowerCase() +
          '" id="cart-' +
          c.toLowerCase() +
          '" aria-hidden="true"><i></i><span>' +
          c +
          "</span></div>",
      )
      .join("") +
    '<div id="cart-docks"></div></div><div id="cart-controls"></div><p tabindex="-1" id="cart-say" role="status" aria-atomic="true"></p></section><aside class="cart-side"><h2>Bell receipts</h2><div id="cart-slips"></div><div id="cart-bag"></div></aside></div><section id="cart-judge"></section><details class="cart-how"><summary>See the agent experiment step by step</summary><ol><li><b>Dispatch →</b> The harness sends Michi to Plum and Koko to Moon.</li><li><b>Observe →</b> A shared evaluator awards 6 + 4 = 10 bells on the two small carts.</li><li><b>Replay →</b> Start from the same yard. Keep Michi at Plum and change only Koko to Rest. The evaluator now awards 6.</li><li><b>Credit →</b> Under this rest comparison, Koko added 10 − 6 = 4 bells. In the last shift, compare against all actions weighted by her policy.</li></ol><p>The yard is a one-step simulator with known returns. In COMA a centralized critic estimates joint action values for the policy update. <a href="https://arxiv.org/abs/1705.08926">Read the original paper</a>.</p></details><footer><a href="#grove">Swarm Orchard outings</a><a href="school.html#unit/' +
    study +
    '">Return to study unit</a><a href="field-note-126.html">Letter and sources</a><a href="examples/cart-crew.mjs" download>Download the runnable cart rules</a></footer></article>';
  const at = (id) => root.querySelector("#" + id);
  const observed = () =>
    s.last ? replace(s.crew, ...s.last.split("/")) : s.crew;
  function keep() {
    try {
      localStorage.setItem(key, JSON.stringify(log));
      if (s.phase === "graduate" || (s.phase === "won" && s.shift === 2))
        localStorage.setItem(stamp, "true");
    } catch {
      storageOK = false;
    }
  }
  function render(focus) {
    const setup = s.phase === "yard",
      graduate = s.phase === "graduate",
      canReplay = ["rewind", "credit", "mean", "advantage"].includes(s.phase);
    const shift = shifts[s.shift],
      shown = observed(),
      award = s.phase === "won" || graduate;
    const selected = setup || s.shift === 1 ? active : "Koko";
    const status = setup
      ? "Crew rehearsal"
      : s.last
        ? "What-if replay"
        : "Signed delivery";
    at("cart-mission").innerHTML =
      (s.shift === 2
        ? '<img class="cart-tanuki" src="assets/foe-tanuki.webp" alt="The echo tanuki">'
        : "") +
      '<p class="cart-kicker">Shift ' +
      (s.shift + 1) +
      " of 3 · " +
      shift.concept +
      '</p><h2 tabindex="-1">' +
      shift.title +
      "</h2><p><b>You’ll learn</b> " +
      shift.goal +
      "</p><p>" +
      shift.rule +
      "</p>";
    at("cart-score").textContent =
      status + " · " + score(s.shift, ...shown).total + " bells";
    const docks = ["plum", "rest", "moon"]
      .map((j) =>
        fnButton(
          setup ? "place" : "try",
          names[j],
          selected,
          j,
          setup || canReplay
            ? 'aria-label="' +
                (setup ? "Assign " : "Replay ") +
                selected +
                " at " +
                names[j] +
                '"'
            : "disabled",
        ),
      )
      .join("");
    at("cart-docks").innerHTML = docks;
    cats.forEach((cat, i) => {
      const sprite = at("cart-" + cat.toLowerCase());
      sprite.style.left = places[shown[i]] + (i ? 6.5 : -6.5) + "%";
      sprite.style.top = (i ? 64 : 63) + "%";
    });
    let help = setup
      ? shift.order
      : s.phase === "rewind"
        ? s.shift === 0
          ? "Replay Koko at Rest. Keep Michi on the original cart."
          : s.shift === 1
            ? "Try resting Michi and resting Koko in separate replays. Each replay begins from the signed delivery."
            : "Try Rest and Moon for Koko. Her original Plum receipt supplies the third outcome."
        : "The signed shift stays in the receipt book while you compare.";
    let buttons = "";
    if (setup || (canReplay && s.shift === 1)) {
      buttons = cats
        .map((cat) =>
          fnButton(
            "select",
            cat,
            cat,
            "",
            'aria-pressed="' + (selected === cat) + '"',
          ),
        )
        .join("");
    }
    at("cart-controls").innerHTML = award
      ? '<p class="cart-kicker">Delivery filed · ' + shift.reward + "</p>"
      : "<p><b>" +
        (setup ? "Dispatch" : "Rewind") +
        "</b> " +
        help +
        '</p><div class="cart-actions">' +
        buttons +
        (setup || canReplay
          ? "<span>" +
            (setup ? "Choose a spot above for " : "Changing only ") +
            selected +
            ".</span>"
          : "") +
        (setup ? fnButton("ring", "Ring the dispatch bell") : "") +
        "</div>";
    const actual = score(s.shift, ...s.crew);
    const display = (crew, pay) =>
      "Michi · " +
      names[crew[0]] +
      " / Koko · " +
      names[crew[1]] +
      "<small>Plum " +
      pay.plum +
      " + Moon " +
      pay.moon +
      " = <b>" +
      pay.total +
      " bells</b></small>";
    const receipts = s.trials
      .map((id) => {
        const crew = replace(s.crew, ...id.split("/"));
        return (
          "<li><b>Rewind " +
          id.split("/")[0] +
          "</b><span>" +
          display(crew, score(s.shift, ...crew)) +
          "</span></li>"
        );
      })
      .join("");
    at("cart-slips").innerHTML = setup
      ? "<p>Ring the bell to record both cats’ jobs and what the crew delivered.</p>"
      : '<ol><li class="actual"><b>Signed shift</b><span>' +
        display(s.crew, actual) +
        "</span></li>" +
        receipts +
        "</ol>";
    at("cart-bag").innerHTML = "";
    if (s.shift === 2 && !setup) {
      const ribbonNames = bags[s.bag].flatMap((n, i) => Array(n).fill(jobs[i]));
      const slipFor = (j) =>
        j === "plum" || s.trials.includes("Koko/" + j)
          ? score(2, s.crew[0], j).total
          : "?";
      at("cart-bag").innerHTML =
        '<h3>Koko’s policy bag</h3><p>Each ribbon has a 1 in 4 chance. Its number is the crew return if Koko takes that action.</p><div class="ribbon-bag">' +
        ribbonNames
          .map(
            (j) =>
              '<span class="r-' +
              j +
              '">' +
              names[j] +
              "<b>" +
              slipFor(j) +
              "</b></span>",
          )
          .join("") +
        "</div>";
    }
    let question = "",
      choices = [];
    if (s.phase === "credit") {
      question =
        s.shift === 0
          ? "How many extra bells did Koko add compared with resting?"
          : "Each cat takes a separate rest. What do their two lost-delivery amounts add up to?";
      choices = s.shift === 0 ? [0, 4, 6, 10] : [0, 6, 12, 24];
    }
    if (s.phase === "mean") {
      question =
        "How many bells does this four-ribbon bag earn on average with Michi fixed at Plum?";
      choices = [6, 7, 8, 10];
    }
    if (s.phase === "advantage") {
      question =
        "The shift earned 6. Compared with the bag average of " +
        policyBaseline(2, s.crew, bags[s.bag]) +
        ", what is Koko’s advantage for choosing Plum?";
      choices = [-2, -1, 0, 2];
    }
    const note = graduate
      ? "You earned the Twin-Bell Charm"
      : award
        ? shift.reward + " earned"
        : question || "";
    let judgment = note ? '<h2 tabindex="-1">' + note + "</h2>" : "";
    if (question)
      judgment +=
        '<div class="cart-actions">' +
        choices
          .map((n) => fnButton("predict", String(n) + " bells", n))
          .join("") +
        "</div>";
    if (s.phase === "swap")
      judgment =
        "<h2>Change the policy</h2><p>Koko has been choosing Plum more often. Replace one Moon ribbon with a Plum ribbon, then judge the same recorded choice again.</p>" +
        fnButton("swap", "Swap one ribbon");
    if (award)
      judgment +=
        "<p>" +
        [
          "The signed shift earned ten. Resting Koko keeps only Michi’s cart. The gap belongs to Koko under this comparison.",
          "Both cats were necessary for one 12-bell cart. Each removal costs 12. Their two differences sum to 24 even though the town pays 12 once.",
          "The same Plum action earned 6. With two Moon ribbons Koko’s baseline was 8 and her advantage was −2. With one Moon ribbon they were 7 and −1.",
        ][s.shift] +
        "</p>";
    if (graduate)
      judgment +=
        "<p><b>Try this outside town</b> In a two-agent research team, keep Michi’s evidence fixed. Compare identical evaluation cases with Koko checking a second source, repeating Michi’s source, or sitting out. Record which outcome changes. In an open-ended run, changing Koko can also change Michi’s later actions.</p>" +
        fnButton("reset", "Rehearse the festival again");
    else if (award)
      judgment += fnButton(
        "next",
        s.shift === 2
          ? "Claim the twin-bell charm"
          : "Collect pin and open next shift",
      );
    if (graduate) {
      const policy = trainedPolicy(s.updates);
      const raw = trainingStep(policy, false),
        centered = trainingStep(policy, true);
      judgment +=
        '<section class="cart-train"><h3>Teach Koko a delivery policy</h3><p>Michi stays at Plum. One update tries each of Koko’s three actions, weights the outcomes by her current choices, and nudges her policy toward higher returns. Her training starts with the second ribbon bag.</p><div class="cart-chances">' +
        jobs
          .map(
            (job, i) =>
              "<div><span>" +
              names[job] +
              '</span><meter min="0" max="1" value="' +
              policy[i] +
              '">' +
              (100 * policy[i]).toFixed(1) +
              "%</meter><b>" +
              (100 * policy[i]).toFixed(1) +
              "%</b></div>",
          )
          .join("") +
        '</div><p id="cart-average">Update ' +
        s.updates +
        " of 8 · expected crew return <b>" +
        centered.mean.toFixed(2) +
        " bells</b></p>" +
        fnButton(
          "train",
          "Teach Koko one update",
          "",
          "",
          s.updates >= 8 ? "disabled" : "",
        ) +
        (s.updates ? fnButton("restart-training", "Reset training") : "") +
        "<details><summary>Why keep the baseline?</summary><p>In this one-turn example the average update direction is the same with either scoring rule. Individual draws vary. At this policy, the total variance across the three logit-gradient components is " +
        raw.spread.toFixed(2) +
        " with the team score and " +
        centered.spread.toFixed(2) +
        " after subtracting the policy average. The yard computes all three possible draws exactly.</p></details></section>";
    }
    at("cart-judge").innerHTML = judgment;
    at("cart-judge").hidden = !judgment;
    at("cart-say").textContent =
      (message || descriptions[s.shift]) +
      (!storageOK ? " Progress is held only in this tab." : "");
    if (focus) {
      const dest = root.querySelector(focus) || at("cart-say");
      dest.focus({
        preventScroll:
          focus.includes("[data-cart=") && !["won", "swap"].includes(s.phase),
      });
    }
  }
  function click(e) {
    const b = e.target.closest("[data-cart]");
    if (!b) return;
    const { cart: op, a, b: job } = b.dataset;
    if (op === "select") {
      active = a;
      message = "Select a cart or Rest for " + active + ".";
      render('[data-cart="select"][data-a="' + a + '"]');
      return;
    }
    if (op === "reset") {
      log = [];
      s = restore(log);
      active = "Michi";
      message = "The yard is ready.";
      keep();
      render("#cart-mission h2");
      return;
    }
    const args = op === "predict" ? [op, Number(a)] : [op, a, job];
    const result = move(s, ...args);
    const before = s.phase;
    if (result.state !== s) {
      log.push(args);
      s = result.state;
      keep();
    }
    message = result.text;
    if (op === "next" || (op === "ring" && s.phase !== "yard"))
      active = op === "next" ? "Michi" : "Koko";
    let focus =
      '[data-cart="' + op + '"][data-a="' + a + '"][data-b="' + job + '"]';
    if (op === "train" && s.updates === 8)
      focus = '[data-cart="restart-training"]';
    if (op === "next")
      focus = s.phase === "graduate" ? "#cart-judge h2" : "#cart-mission h2";
    else if (before !== s.phase)
      focus =
        s.phase === "rewind"
          ? '[data-cart="try"][data-b="rest"]'
          : s.phase === "swap"
            ? '[data-cart="swap"]'
            : "#cart-judge h2";
    render(focus);
  }
  root.addEventListener("click", click);
  render();
  return () => root.removeEventListener("click", click);
}
