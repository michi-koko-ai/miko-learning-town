import {
  stops,
  orders,
  readStall,
  runClerk,
  inspect,
  search,
  fastestAffordable,
} from "./examples/ensoku/planner.mjs";
const $ = (id) => document.getElementById(id);
const { menu, solver, tickets } = JSON.parse($("picnic-data").textContent);
const memory = new Set();
function has(id) {
  try {
    return (
      memory.has(id) || localStorage.getItem("miko.ensoku.v1." + id) === "true"
    );
  } catch {
    return memory.has(id);
  }
}
function award(id) {
  memory.add(id);
  try {
    localStorage.setItem("miko.ensoku.v1." + id, "true");
  } catch {}
}
function quantity(value, unit) {
  return value + " " + unit + (value === 1 ? "" : "s");
}
function count(ids) {
  return ids.filter(has).length + " / " + ids.length;
}
function node(tag, message) {
  const e = document.createElement(tag);
  e.textContent = message;
  return e;
}
const ribbons = ["gap", "hidden", "proof"];
function scores() {
  $("charms").textContent = count(orders.map((o) => o.id)) + " station charms";
  $("ribbons").textContent = count(ribbons) + " inspector ribbons";
  const charms = ["✿ Picnic blossom", "♫ Express whistle", "✧ Bell spirit"];
  const earned = orders.flatMap((o, i) =>
    has(o.id) ? [node("li", charms[i])] : [],
  );
  $("collection").replaceChildren(...earned);
  $("collection").hidden = earned.length === 0;
  for (const [i, option] of [...$("order").options].entries())
    option.disabled = i > 0 && !has(orders[i - 1].id);
}
let round = 0,
  position = 0,
  choices = [null, null, null],
  observed = [null, null, null],
  completed = false;
const order = () => orders[round];
const gate = () => position === 3;
function trace(values) {
  values.forEach((s, i) => {
    $("f" + i).textContent = s;
  });
}
function clearVerdict() {
  completed = false;
  $("next").hidden = true;
  $("math").replaceChildren();
}
function showTicket() {
  $("tray").replaceChildren(
    ...choices.map((choice, i) =>
      node(
        "li",
        stops[i] + " · " + (menu[i][choice]?.name ?? "choose at the stall"),
      ),
    ),
  );
  const plan = inspect(menu, choices, order().budget, order().deadline);
  $("totals").textContent = plan
    ? plan.coins +
      " coins · " +
      plan.bells +
      " bells · " +
      plan.hearts +
      " hearts"
    : "Pick one train, one lunch and one destination.";
}
function showStall() {
  $("scene").style.setProperty("--x", 12.5 + position * 25 + "%");
  [...$("signs").children].forEach((b, i) =>
    b.setAttribute("aria-current", String(i === position)),
  );
  $("west").disabled = position === 0;
  $("east").disabled = gate();
  $("use").textContent = gate() ? "Check my outing" : "Read this stall";
  $("position").textContent = stops[position];
  $("stock").replaceChildren();
  $("gate-tools").hidden = !gate();
  if (gate()) {
    $("counter-name").textContent = "Meet the bell tanuki";
    $("stock").textContent =
      "Hand over a proposed ticket, or ask the conductor to check if any outing fits.";
    return;
  }
  $("counter-name").textContent = [
    "Read the timetable",
    "Open the picnic menu",
    "Inspect the destination map",
  ][position];
  if (!observed[position]) {
    $("stock").textContent =
      "Read this stall to see its three choices and prices.";
    return;
  }
  const group = position,
    list = node("div", "");
  list.className = "choices";
  for (const [i, item] of observed[group].entries()) {
    const b = node("button", item.name);
    b.append(
      node(
        "small",
        ["coin", "bell", "heart"]
          .map((unit) => quantity(item[unit + "s"], unit))
          .join(" · "),
      ),
    );
    b.dataset.option = String(i);
    b.setAttribute("aria-pressed", String(choices[group] === i));
    b.addEventListener("click", () => {
      clearVerdict();
      choices[group] = i;
      showTicket();
      showStall();
      $("stock")
        .querySelector('[data-option="' + i + '"]')
        .focus({ preventScroll: true });
      $("reply").textContent =
        item.name +
        " is on the ticket. " +
        (choices.every(Number.isInteger)
          ? "Walk to the bell gate to check your plan."
          : "Walk to the next stall to fill your ticket.");
      $("f3").textContent =
        "Saved " +
        item.name +
        " on Koko’s ticket. Her limits are " +
        order().budget +
        " coins and " +
        order().deadline +
        " bells.";
    });
    list.append(b);
  }
  $("stock").append(list);
}
function walk(i) {
  position = Math.max(0, Math.min(3, i));
  showStall();
  $("reply").textContent = gate()
    ? "At the gate. The tanuki checks both limits before comparing hearts."
    : "Michi arrived at " +
      stops[position] +
      ". " +
      (observed[position]
        ? "The menu is still in Koko’s case."
        : "Read the stall to collect its menu.");
}
function read() {
  if (gate()) {
    grade(false);
    return;
  }
  observed[position] = readStall(menu, position).options;
  showStall();
  trace([
    "Propose readStall(" + position + ").",
    "Only listed stalls 0–2 can be read.",
    stops[position] +
      " returns " +
      observed[position].length +
      " choices with coins, bells and hearts.",
    "The menu joins Koko’s case. Her " +
      order().budget +
      " coins and " +
      order().deadline +
      " bells still apply.",
  ]);
  $("reply").textContent =
    stops[position] + " returned three choices. Select one for the ticket.";
}
function succeed(msg) {
  award(order().id);
  completed = true;
  scores();
  $("reply").textContent = msg;
  $("next").hidden = false;
  $("next").textContent =
    round === 2 ? "Take the inspector’s desk →" : "Read Koko’s next order →";
}
function grade(ask) {
  clearVerdict();
  if (observed.some((r) => !r)) {
    $("reply").textContent =
      "A stall is still unread. Visit and read all three before making a claim about the full menu.";
    return;
  }
  const { budget, deadline } = order(),
    result = search(menu, budget, deadline, 3);
  if (ask) {
    if (result.feasible) {
      $("reply").textContent =
        result.feasible +
        " outings fit the current limits. Keep looking before asking Koko to change her order.";
      return;
    }
    const fastest = fastestAffordable(menu, budget);
    $("math").append(
      node(
        "p",
        "All 27 combinations checked. The fastest affordable outing takes " +
          fastest.bells +
          " bells: " +
          fastest.items.map((i) => i.name).join(" → ") +
          ".",
      ),
    );
    trace([
      "Ask whether an outing fits.",
      "Keep both the budget and deadline active.",
      "Search all 27 listed combinations.",
      "Save the unsatisfied request and ask Koko which limit she can change.",
    ]);
    succeed(
      "Bell spirit charm! Koko’s four-bell deadline rules out every affordable outing. She gets to decide what to change.",
    );
    return;
  }
  const plan = inspect(menu, choices, budget, deadline);
  if (!plan) {
    $("reply").textContent =
      "Your ticket is missing a choice. Choose a train, lunch and destination.";
    return;
  }
  for (const [key, limit] of [
    ["coins", budget],
    ["bells", deadline],
  ]) {
    const row =
      plan.items.map((x) => x[key]).join(" + ") + " = " + plan[key] + " " + key;
    $("math").append(
      node(
        "p",
        row +
          " · limit " +
          limit +
          " · " +
          (plan[key] <= limit ? "fits" : "over"),
      ),
    );
  }
  trace([
    "Propose " + plan.items.map((i) => i.name).join(" → ") + ".",
    "Check the ticket against Koko’s budget and deadline.",
    "Read the costs, times and points in all three selected records.",
    "Keep the checked ticket and Koko’s latest limits together.",
  ]);
  if (!plan.fits) {
    $("reply").textContent =
      "The tanuki keeps the gate closed. Read the two sums, then revise the ticket or check whether anything fits.";
    return;
  }
  $("math").append(
    node(
      "p",
      plan.items.map((o) => o.hearts).join(" + ") +
        " = " +
        plan.hearts +
        " hearts. The best feasible score is " +
        result.best +
        ".",
    ),
  );
  if (plan.hearts < result.best) {
    $("reply").textContent =
      "This outing fits! Koko can earn more hearts within the same limits. Try a different combination.";
    return;
  }
  succeed(
    (round === 0 ? "Picnic blossom charm! " : "Express whistle charm! ") +
      plan.hearts +
      " hearts is the best feasible score. " +
      result.winners.length +
      " ticket" +
      (result.winners.length === 1 ? " earns" : "s earn") +
      " it.",
  );
}
function start(i, carry) {
  round = i;
  clearVerdict();
  if (!carry) {
    observed = [null, null, null];
    choices = [null, null, null];
  }
  const o = order();
  $("order").value = String(i);
  $("order-name").textContent = o.title;
  $("skill").textContent = o.goal;
  $("guest").textContent = "“" + o.request + "”";
  $("hint").textContent = o.hint;
  $("limits").textContent = o.budget + " coins · " + o.deadline + " bells";
  showTicket();
  walk(carry ? 3 : 0);
  trace([
    "Choose which stall to read.",
    "A read-only tool can inspect any listed stall.",
    "Each menu lists coins, time and hearts.",
    carry
      ? "The previous proposal remains in Koko’s case. Check it against the new deadline."
      : "Start a case with Koko’s limits and preferences.",
  ]);
  $("reply").textContent = carry
    ? "Koko changed only the deadline. Test your previous ticket at the gate."
    : "Read the rail booth, choose a train and walk right.";
}
for (const [i, name] of stops.entries()) {
  const b = node("button", name);
  b.addEventListener("click", () => walk(i));
  $("signs").append(b);
}
for (const [i, o] of orders.entries())
  $("order").add(new Option(o.title, String(i)));
$("order").remove(0);
$("order").onchange = () => start(Number($("order").value), false);
$("use").onclick = read;
$("verify").onclick = () => grade(false);
$("ask").onclick = () => grade(true);
$("west").onclick = () => walk(position - 1);
$("east").onclick = () => walk(position + 1);
$("scene").onkeydown = (e) => {
  if (e.target !== $("scene")) return;
  if (["a", "ArrowLeft", "d", "ArrowRight", "Enter", "e"].includes(e.key)) {
    e.preventDefault();
    if (["Enter", "e"].includes(e.key)) read();
    else walk(position + (["a", "ArrowLeft"].includes(e.key) ? -1 : 1));
  }
};
$("next").onclick = () => {
  if (!completed) return;
  if (round < 2) {
    start(round + 1, true);
    $("guest").scrollIntoView({ block: "center" });
  } else {
    location.hash = "office";
    $("case").focus({ preventScroll: true });
  }
};
const challenges = { gap: [6, 8, 1], hidden: [6, 5, 1], proof: [6, 4, 3] };
for (const [id, low, high] of [
  ["budget", 2, 10],
  ["deadline", 3, 9],
  ["depth", 1, 3],
]) {
  for (let i = low; i <= high; i++) $(id).add(new Option(String(i), String(i)));
  $(id).onchange = renderOffice;
}
const settings = () =>
  ["budget", "deadline", "depth"].map((id) => Number($(id).value));
function renderOffice() {
  const [budget, deadline, depth] = settings(),
    result = search(menu, budget, deadline, depth);
  const match = Object.entries(challenges).find(
    ([, v]) => v[0] === budget && v[1] === deadline && v[2] === depth,
  );
  $("case").value = match?.[0] ?? "custom";
  $("pages").replaceChildren(
    ...menu.map((_, i) => {
      const page = readStall(menu, i, depth);
      return node(
        "span",
        stops[i] +
          " · " +
          page.options.map((o) => o.name).join(", ") +
          (page.more ? " · more rows available" : " · end of menu"),
      );
    }),
  );
  $("answer").textContent =
    quantity(depth ** 3, "combination") +
    " searched. Feasible outings: " +
    result.feasible +
    ". " +
    (result.best === null
      ? "The clerk found no outing."
      : "Best seen: " +
        result.best +
        " hearts. " +
        result.winners[0].items.map((i) => i.name).join(" → ") +
        ".");
  $("scope-feedback").textContent = "";
  $("audit").replaceChildren();
}
function preset(id) {
  if (!challenges[id]) return;
  challenges[id].forEach(
    (v, i) => ($(["budget", "deadline", "depth"][i]).value = String(v)),
  );
  renderOffice();
}
const custom = new Option("Custom ticket", "custom");
custom.disabled = true;
$("case").add(custom);
$("case").onchange = () => preset($("case").value);
for (const b of document.querySelectorAll("[data-claim]"))
  b.onclick = () => {
    $("audit").replaceChildren();
    const [budget, deadline, depth] = settings(),
      local = search(menu, budget, deadline, depth);
    const claim =
      (local.complete ? "full" : "partial") +
      "-" +
      (local.best === null ? "empty" : "best");
    if (b.dataset.claim !== claim) {
      $("scope-feedback").textContent =
        "Look at how many combinations the clerk read and whether any fit. Which part of the menu does that evidence cover?";
      return;
    }
    const record = (n) =>
        tickets.find(
          (t) =>
            t.budget === budget && t.deadline === deadline && t.depth === n,
        ),
      full = record(3),
      partial = record(depth);
    $("audit").replaceChildren(
      node("p", solver + " · same limits, two search spaces."),
      node(
        "p",
        "First clerk: " +
          quantity(depth ** 3, "combination") +
          " → " +
          quantity(partial.feasible, "feasible outing") +
          " → " +
          (partial.best === null
            ? "no feasible outing"
            : partial.best + " hearts") +
          ".",
      ),
      node(
        "p",
        "Full menu: 27 combinations → " +
          quantity(full.feasible, "feasible outing") +
          " → " +
          (full.best === null
            ? "no feasible outing"
            : full.best +
              " hearts. One best ticket: " +
              full.witness.map((index, g) => menu[g][index].name).join(" → ")) +
          ".",
      ),
    );
    $("scope-feedback").textContent = local.complete
      ? "Correct. Every listed combination was available."
      : "Correct. Another page may change what the clerk can claim.";
    if (challenges[$("case").value]) {
      award($("case").value);
      scores();
    }
  };
$("controls").disabled = false;
$("lab").disabled = false;
scores();
start(0, false);
preset("gap");

function showPin() {
  $("clerk-pin").textContent = has("conductor")
    ? "✦ Conductor’s pin collected"
    : "";
}
function resetClerk() {
  $("clerk-log").replaceChildren();
}
$("wiring").disabled = false;
$("clerk-depth").onchange = resetClerk;
$("strategy").onchange = resetClerk;
showPin();
$("run-clerk").onclick = () => {
  const depth = Number($("clerk-depth").value),
    strategy = $("strategy").value;
  const results = orders.map((o) => {
    const result = runClerk(menu, o, depth, strategy);
    const exact = tickets.find(
      (t) =>
        t.budget === o.budget && t.deadline === o.deadline && t.depth === 3,
    );
    const ok =
      exact.best === null
        ? result.status === "ask"
        : result.status === "offer" && result.plan.hearts === exact.best;
    const row = node("section", ""),
      heading = node(
        "h4",
        o.deadline + " bells · " + (ok ? "Passed" : "Revise the clerk"),
      );
    const trace =
      result.observations.map((r) => r.options.length).join(" + ") +
      " menu rows";
    const proposal = result.plan
      ? result.plan.items.map((i) => i.name).join(" → ")
      : "no candidate";
    const verdict = {
      blocked: "Harness blocked the ticket. It exceeds a limit.",
      incomplete:
        "More menu rows exist. The clerk needs another read before asking Koko to change her limits.",
      ask: "Every stall was read. Ask Koko which limit she wants to change.",
      offer: result.plan
        ? "Harness allows the offer. It earns " +
          result.plan.hearts +
          " hearts. Best on the full menu: " +
          exact.best +
          "."
        : "",
    };
    row.append(
      heading,
      node("p", trace + " → " + proposal + "."),
      node("p", verdict[result.status]),
    );
    return { row, ok };
  });
  const passed = results.filter((r) => r.ok).length;
  $("clerk-log").replaceChildren(
    node("p", passed + " / 3 guest requirements passed."),
    ...results.map((r) => r.row),
  );
  if (passed === 3) {
    award("conductor");
    showPin();
  }
};
