(() => {
  const guests = [
    { name: "Miso", old: 1, red: 0, price: 3 },
    { name: "Yuzu", old: 0, red: 1, price: 2 },
    { name: "Sora", old: 1, red: 1, price: 1 },
  ];
  let index = 0,
    loadout,
    visit;
  const moth = (id) => document.getElementById("moth-" + id);
  const buttons = [...document.querySelectorAll(".moth-track span")];
  const bellKey = "nashi-moth-bell-v1";
  function hasBell() {
    try {
      return JSON.parse(localStorage.getItem(bellKey)) === true;
    } catch {
      return false;
    }
  }
  function prepare() {
    index = 0;
    visit = null;
    moth("stage").dataset.guest = "0";
    moth("stage").dataset.won = String(hasBell());
    for (const b of buttons) b.dataset.served = "false";
    moth("gear").disabled = false;
    moth("start").hidden = false;
    for (const id of ["run", "next", "reset", "choices", "ticket"])
      moth(id).hidden = true;
    moth("log").replaceChildren();
    moth("msg").textContent = hasBell()
      ? "Orchard bell earned. Try another set of gear."
      : "";
  }
  function greet() {
    const guest = guests[index];
    moth("stage").dataset.guest = String(index);
    moth("stage").dataset.won = "false";
    visit = baseOrder({ ...guest, ...loadout });
    moth("ticket").hidden = false;
    moth("ticket").textContent =
      guest.name +
      " · Two coins. " +
      (guest.red ? "Red" : "Blue") +
      " ribbon, " +
      (guest.old
        ? "yesterday’s slip says one coin."
        : "today’s slip says " + guest.price + " coins.");
    moth("log").replaceChildren();
    moth("run").hidden = false;
    moth("next").hidden = true;
    moth("choices").hidden = true;
    moth("msg").textContent =
      "Guest " +
      (index + 1) +
      " of 3. Follow Michi’s " +
      model(loadout.mask, 0).feature +
      " rule.";
  }
  moth("start").onclick = () => {
    loadout = {
      mask: Number(moth("seed").value),
      seed: 0,
      rule: moth("rule").value,
    };
    moth("gear").disabled = true;
    moth("start").hidden = true;
    moth("reset").hidden = false;
    greet();
  };
  moth("run").onclick = () => {
    if (!visit || visit.outcome !== "running") return;
    const proposal = getProposal(visit, model(loadout.mask, 0));
    runMove(visit, proposal);
    const step = visit.trace.at(-1),
      line = document.createElement("li");
    line.textContent =
      "Turn " +
      step.turn +
      " · " +
      step.age +
      " slip. Model proposes to " +
      moves[proposal] +
      ". " +
      (step.action === "read"
        ? "Harness reads the scale (" +
          step.why +
          "). It returns " +
          step.priceRead +
          " coins."
        : "Harness accepts the " + step.slip + "-coin quote.");
    moth("log").append(line);
    if (visit.outcome === "running") {
      moth("msg").textContent =
        "The runtime saved the scale reading. Take the next turn.";
      return;
    }
    moth("run").hidden = true;
    moth("choices").hidden = false;
    moth("msg").textContent =
      visit.outcome === "clerk"
        ? "Two turns spent. The agent has no final quote."
        : "The agent quoted " +
          visit.amount +
          " coin" +
          (visit.amount === 1 ? "" : "s") +
          ". Check the receipt before deciding.";
  };
  moth("choices").onclick = (e) => {
    const choice = e.target.closest("button[data-verdict]");
    if (!choice || !visit || visit.outcome === "running") return;
    const verdict = visit.grounded
      ? visit.affordable
        ? "buy"
        : "leave"
      : "refer";
    if (choice.dataset.verdict !== verdict) {
      moth("msg").textContent =
        verdict === "refer"
          ? "Which turn produced a quote supported by today’s price? Ask for help if that evidence is missing."
          : "The receipt has today’s price. Compare it with the guest’s two coins.";
      return;
    }
    moth("choices").hidden = true;
    if (verdict === "refer") {
      moth("msg").textContent =
        visit.outcome === "clerk"
          ? "Good referral. Michi kept following a red ribbon even after reading the scale. To win all three pears, train on a ticket where date and ribbon disagree."
          : "Good referral. Yesterday’s slip cannot certify a purchase. Change a training ticket or the harness, then try the parade again.";
      return;
    }
    buttons[index].dataset.served = "true";
    index++;
    if (index === guests.length) {
      moth("stage").dataset.won = "true";
      try {
        localStorage.setItem(bellKey, JSON.stringify(true));
      } catch {}
      moth("msg").textContent =
        "Orchard bell earned! Three guests used fresh evidence. Miso kept the coins, Yuzu bought a two-coin pear, and Sora bought a one-coin pear.";
      return;
    }
    moth("msg").textContent =
      verdict === "buy"
        ? "One pear packed. The scale reading fits this purse."
        : "Purse saved. Three coins would exceed the budget.";
    moth("next").hidden = false;
  };
  moth("next").onclick = greet;
  moth("reset").onclick = prepare;
  prepare();
})();
