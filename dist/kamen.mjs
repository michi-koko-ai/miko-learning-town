import {
  cats,
  masks,
  markets,
  permutations,
  openMarket,
  offers,
  bid,
  finish,
  receipt,
} from "./examples/mask-exchange.mjs";
const $ = (id) => document.getElementById(id);
const q = (ticks) => String(ticks / 4);
const titles = { lantern: "Fox fan", echo: "Echo bell", moon: "Moon seal" };
const prefix = "miko-mask-exchange-v1/";
function read(k) {
  try {
    return JSON.parse(localStorage.getItem(prefix + k));
  } catch {
    return null;
  }
}
function save(k, v) {
  try {
    localStorage.setItem(prefix + k, JSON.stringify(v));
  } catch {
    /* The market still plays without storage. */
  }
}
const allowed = Object.keys(titles).concat("free");
const resumed = read("run") || {};
let stage = allowed.includes(resumed.stage) ? resumed.stage : "lantern";
let eps,
  order,
  game,
  feedback = "";
let history = Array.isArray(read("trials"))
  ? read("trials").filter((x) => x === 1 || x === 12)
  : [];
const icons = ["🦊", "🐇", "🐦"];
const act = (id, label) =>
  '<button type="button" data-act="' + id + '">' + label + "</button>";
function defaultE() {
  return { lantern: 1, echo: 0, moon: 12, free: 1 }[stage];
}
function start(step = defaultE(), index = 0, turns = 0) {
  const board = markets[stage === "free" ? "moon" : stage];
  const choices = permutations(board.map((_, i) => i));
  const steps = {
    lantern: [1],
    echo: [0, 1],
    moon: [1, 12],
    free: [0, 1, 4, 12],
  }[stage];
  eps = steps.includes(step) ? step : defaultE();
  order = Number.isInteger(index) && choices[index] ? index : 0;
  game = openMarket(board, eps, choices[order]);
  if (Number.isInteger(turns))
    for (let i = 0; i < Math.min(turns, 500) && offers(game).length; i++)
      bid(game, offers(game)[0].j);
  $("stage").value = stage;
  draw();
}
function award(key) {
  save(key, true);
  sessionAwards.add(key);
}
const sessionAwards = new Set(
  Object.keys(titles).filter((k) => read(k) === true),
);
const task = {
  lantern:
    "Michi earns 9 points at Fox and 8 at Rabbit. Koko earns 9 at Fox but only 1 at Rabbit. Help them exchange stalls and beat the first-come score of 10.",
  echo: "An Echo Tanuki has enchanted three identical bid cards. Ring with a zero minimum raise until the same market returns. Then try a quarter-point raise to break the echo.",
  moon: "Pip must open the festival in three bells. Michi wants the highest crew score. Run the same three cards twice, then choose a shift for each keeper.",
  free: "Choose who bids first and how much a bid must raise the price. Predict who will be sent to the back of the queue and compare your score with every possible assignment.",
};
function actor(i) {
  if (i === null)
    return '<span class="actor empty" aria-hidden="true">◇</span>';
  return (
    '<span class="actor cat' +
    i +
    '" aria-hidden="true">' +
    (i === 2 ? "🐱" : "") +
    "</span>"
  );
}
function draw() {
  const n = game.values.length,
    next = offers(game),
    r = receipt(game);
  if (r && stage === "lantern") award("lantern");
  if (game.repeat && stage === "echo") award("sawEcho");
  if (r && stage === "echo" && eps === 1 && sessionAwards.has("sawEcho"))
    award("echo");
  if (r && stage === "moon" && !history.includes(eps)) {
    history.push(eps);
    save("trials", history);
  }
  $("mission").innerHTML =
    (stage === "echo"
      ? '<img src="assets/foe-tanuki.webp" alt="The Echo Tanuki holds a folded bid slip under its leafy hood.">'
      : "") +
    "<span>" +
    task[stage] +
    "</span>";
  $("bell").textContent =
    "🔔 " + game.log.length + " bids · Minimum raise " + q(eps);
  $("queue").textContent =
    "Waiting · " +
    (game.queue.map((i) => cats[i]).join(" → ") || "All stalls staffed");
  $("controls").innerHTML =
    stage === "free"
      ? '<label>Minimum raise<select id="increment">' +
        [0, 1, 4, 12]
          .map(
            (x) =>
              '<option value="' +
              x +
              '" ' +
              (x === eps ? "selected" : "") +
              ">" +
              q(x) +
              " points</option>",
          )
          .join("") +
        '</select></label><label>Bidding order<select id="order">' +
        permutations([0, 1, 2])
          .map(
            (a, i) =>
              '<option value="' +
              i +
              '" ' +
              (i === order ? "selected" : "") +
              ">" +
              a.map((k) => cats[k]).join(" → ") +
              "</option>",
          )
          .join("") +
        "</select></label>"
      : "";
  const current = game.queue[0];
  $("board").innerHTML =
    '<div class="stalls" style="--stalls:' +
    n +
    '">' +
    masks
      .slice(0, n)
      .map(
        (m, j) =>
          '<section class="stall">' +
          actor(game.owners[j]) +
          "<b>" +
          icons[j] +
          " " +
          m +
          "</b><small>Price " +
          q(game.prices[j]) +
          "</small><small>" +
          (game.owners[j] === null
            ? "Open stall"
            : "Keeper " + cats[game.owners[j]]) +
          "</small>" +
          (next.length
            ? "<small>" +
              cats[current] +
              " values it at " +
              game.values[current][j] +
              "</small><strong>Net " +
              q(game.values[current][j] * 4 - game.prices[j]) +
              "</strong><br>" +
              act("bid" + j, "Bid " + m)
            : "") +
          "</section>",
      )
      .join("") +
    "</div>";
  $("turn").innerHTML = next.length
    ? "<h3>" +
      cats[current] +
      " raises a fan</h3><p>Pick the largest <b>net value</b> (value minus current price). On a tie choose the leftmost mask. The raise is the gap to the second choice plus " +
      q(eps) +
      ".</p>"
    : "";
  $("actions").innerHTML =
    (next.length && game.log.length
      ? act("finish", "Ring through the remaining bids")
      : "") +
    (game.repeat && stage === "echo"
      ? act("quarter", "Break the echo · use 0.25")
      : "") +
    (r && stage === "moon"
      ? act("switch", "Replay with a " + (eps === 12 ? "0.25" : "3") + " raise")
      : "") +
    (r && stage === "lantern" ? act("echo", "Meet the Echo Tanuki →") : "") +
    (r && stage === "echo" && sessionAwards.has("echo")
      ? act("moon", "Climb to the Moonseal trial →")
      : "") +
    (game.log.length ? act("restart", "Rewind this shift") : "");
  const ticket = game.repeat
    ? '<div class="receipt"><h3>The tanuki caught its tail!</h3><p>After bids ' +
      game.repeat.from +
      " and " +
      game.repeat.to +
      " the owners, prices and waiting order match exactly. The same choices will repeat forever under this rule. A positive minimum raise makes a repeatedly chosen stall more expensive.</p></div>"
    : r
      ? '<div class="receipt"><h3>' +
        r.earned +
        " crew points in " +
        game.log.length +
        " bids</h3><p>" +
        game.owners
          .map(
            (i, j) =>
              cats[i] + " at " + masks[j] + " earns " + game.values[i][j],
          )
          .join(" + ") +
        ". Prices moved the bids. The crew earns the original job values.</p>" +
        cert(r) +
        "</div>"
      : "";
  const judge =
    stage === "moon" && history.length === 2 && r
      ? '<section class="receipt"><h3>Give the keepers their tickets</h3><p>Pip can afford three bells. Michi can wait for all 19 points. Which minimum raise goes on each ticket?</p><div class="stakes">' +
        act("judgeA", "Pip 3 · Michi 0.25") +
        act("judgeB", "Pip 0.25 · Michi 3") +
        "</div></section>"
      : "";
  $("result").innerHTML = ticket + judge;
  $("ledger").innerHTML =
    game.log
      .map(
        (e) =>
          "<li>" +
          cats[e.cat] +
          " bids at " +
          masks[e.j] +
          ". Raise (" +
          q(e.best) +
          " − " +
          q(e.second) +
          ") + " +
          q(eps) +
          " = " +
          q(e.raise) +
          ". Price " +
          q(e.start) +
          " → " +
          q(e.price) +
          ". " +
          (e.old === null
            ? "An open stall gains a keeper."
            : cats[e.old] + " rejoins the queue.") +
          "</li>",
      )
      .join("") || "<li>Waiting for the first bid.</li>";
  $("feedback").textContent = feedback;
  $("pouch").textContent =
    "Reward pouch · " +
    (Object.keys(titles)
      .filter((x) => sessionAwards.has(x))
      .map((x) => titles[x])
      .join(" · ") || "Your first fox fan awaits.");
  save("run", { stage, eps, order, turns: game.log.length });
}
function cert(r) {
  const rows = r.ranks
    .map(
      (x) =>
        "<tr>" +
        x.order.map((j) => "<td>" + masks[j] + "</td>").join("") +
        "<td>" +
        x.value +
        "</td></tr>",
    )
    .join("");
  return (
    "<details><summary>Could another assignment earn more?</summary><p>Try every one-to-one assignment. The best crew earns " +
    r.ranks[0].value +
    ". Your gap is " +
    (r.ranks[0].value - r.earned) +
    ".</p><table><thead><tr>" +
    cats
      .slice(0, game.values.length)
      .map((x) => "<th>" + x + "</th>")
      .join("") +
    "<th>Score</th></tr></thead><tbody>" +
    rows +
    "</tbody></table><p>There is also a price bound. Add every stall price and every cat’s best net value. This gives " +
    q(r.boundQ) +
    ", an upper bound because no assignment can use a stall twice. With whole-point values the best score is at most " +
    Math.floor(r.boundQ / 4) +
    ".</p></details>"
  );
}
$("stage").onchange = (e) => {
  stage = e.target.value;
  feedback = "";
  start();
};
$("controls").onchange = (e) => {
  const id = e.target.id;
  feedback = "A fresh shift begins with these rules.";
  start(Number($("increment").value), Number($("order").value));
  $(id).focus({ preventScroll: true });
};
$("counter").addEventListener("click", (e) => {
  const target = e.target.closest("[data-act]");
  if (!target) return;
  const a = target.dataset.act;
  if (a.startsWith("bid")) {
    const j = Number(a.slice(3)),
      top = offers(game)[0];
    if (!top) return;
    if (!bid(game, j)) {
      feedback =
        top.net === game.values[game.queue[0]][j] * 4 - game.prices[j]
          ? "These stalls tie. Try the leftmost of the tied masks."
          : "That stall leaves fewer points after its price. Compare the net values and try again.";
    } else {
      const t = game.log.at(-1);
      feedback =
        cats[t.cat] +
        " wins " +
        masks[t.j] +
        " at " +
        q(t.price) +
        ". " +
        (t.old === null
          ? "The stall was open."
          : cats[t.old] + " drops the mask and goes back in line.");
    }
  } else if (a === "finish") {
    finish(game);
    feedback = "The ledger records each bid in order.";
  } else if (a === "quarter" || a === "switch" || a === "restart") {
    feedback = "Prices reset. Follow the waiting crew.";
    start(
      a === "quarter" ? 1 : a === "switch" ? (eps === 12 ? 1 : 12) : eps,
      order,
    );
    $("board").querySelector("button")?.focus({ preventScroll: true });
    return;
  } else if (a === "echo" || a === "moon") {
    stage = a;
    feedback = "";
    start();
    $("board").querySelector("button")?.focus({ preventScroll: true });
    return;
  } else if (a === "judgeA") {
    award("moon");
    feedback =
      "Moon seal earned! Pip opens in 3 bids for 15 points. Michi takes 5 bids for 19 points.";
  } else if (a === "judgeB") {
    feedback =
      "Pip’s deadline is three bids. The quarter-point run took five. Try swapping the tickets.";
  }
  draw();
  const nextButton =
    document.querySelector('[data-act="' + a + '"]') ||
    $("board").querySelector("button") ||
    $("actions").querySelector("button") ||
    $("stage");
  if (!document.contains(target)) nextButton.focus({ preventScroll: true });
});
if (read("sawEcho") === true) sessionAwards.add("sawEcho");
start(resumed.eps, resumed.order, resumed.turns);
