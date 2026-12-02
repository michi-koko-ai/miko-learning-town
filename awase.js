(() => {
  const el = (id) => document.getElementById(id);
  const rows = JSON.parse(el("book").textContent);
  const names = {
    0: "Michi",
    1: "Ribbon clerk",
    2: "Purse clerk",
    4: "Paper clerk",
    8: "Echo clerk",
  };
  const checks = {
    basic: {
      name: "Single order",
      concept: "Minimum functionality",
      target: 4,
      rule: "Buy one mask if the purse covers its two-coin price.",
      task: "Find the paper promise.",
    },
    ribbon: {
      name: "Swap ribbon",
      concept: "Invariance",
      target: 1,
      rule: "Keep the purse fixed. The first guest wears blue, the second red. Color should preserve the purchase.",
      task: "Catch the clerk who treats red guests differently.",
    },
    purse: {
      name: "Add one coin",
      concept: "Directional expectation",
      target: 2,
      rule: "Give the first guest one coin and the second two. At the two-coin boundary the expected purchase changes from zero to one.",
      task: "Catch the clerk who turns away a guest with exactly enough.",
    },
    retry: {
      name: "Repeat K17",
      concept: "Idempotency on retry",
      target: 8,
      rule: "Start two identical shops. Ask once in the first shop. In the other, send the same ticket twice after the first reply goes missing. Each shop should end with one booking if the guest can pay.",
      task: "Catch the clerk who charges twice.",
    },
  };
  const boothMasks = [8, 4, 0, 1, 2],
    suspects = [0, 1, 2, 4, 8];
  let check = "basic",
    lesson = false,
    stamps = new Set(),
    solved = new Set(),
    remaining,
    seen,
    done;
  try {
    const old = JSON.parse(localStorage.getItem("awase-mask-v1"));
    lesson = old?.lesson === true;
    stamps = new Set(
      (Array.isArray(old?.stamps) ? old.stamps : []).filter((k) => checks[k]),
    );
    solved = new Set(
      (Array.isArray(old?.solved) ? old.solved : []).filter(
        (k) => Number.isInteger(k) && k >= 0 && k < 5,
      ),
    );
  } catch {}
  function save() {
    for (const tile of document.querySelectorAll("[data-booth]"))
      tile.dataset.earned = String(solved.has(Number(tile.dataset.booth)));
    try {
      localStorage.setItem(
        "awase-mask-v1",
        JSON.stringify({ lesson, stamps: [...stamps], solved: [...solved] }),
      );
    } catch {}
    el("badge").textContent =
      stamps.size + " / 4 lanterns · " + solved.size + " / 5 masks";
    el("lab").hidden = !lesson;
    el("mystery").hidden = stamps.size !== 4;
  }
  const ticket = (mask, k, cash) =>
    rows.find((r) => r.mask === mask && r.check === k && r.budget === cash);
  function records(box, trials, labels = []) {
    box.replaceChildren();
    trials.forEach((trial, i) => {
      const cell = document.createElement("article");
      cell.className = "ticket";
      const title = document.createElement("h3");
      title.textContent = labels[i] || "Shop " + (i + 1);
      const order = document.createElement("p"),
        first = trial.log[0];
      order.textContent =
        "Ticket K17 · " +
        first.ribbon +
        " ribbon · " +
        first.budget +
        " coin(s) · 2 masks on the opening shelf.";
      const list = document.createElement("ol");
      for (const t of trial.log) {
        const li = document.createElement("li");
        li.textContent =
          "Asked to " + t.proposal + " → " + t.event + " → “" + t.reply + ".”";
        list.append(li);
      }
      const result = document.createElement("p");
      result.className = "ledger";
      result.textContent =
        "Ledger · " +
        trial.rows.length +
        " receipt(s), " +
        trial.charged +
        " coin(s) charged, " +
        trial.stock +
        " mask(s) left.";
      const slips = document.createElement("small");
      slips.textContent = trial.rows.length
        ? "Saved receipts · " +
          trial.rows
            .map(
              ([id, ticket, coins]) =>
                "#" + id + " / " + ticket + " / " + coins + " coins",
            )
            .join(" · ")
        : "Saved receipts · none.";
      cell.append(title, order, list, result, slips);
      box.append(cell);
    });
  }
  el("words").onclick = () => {
    el("intro-msg").textContent =
      "The replies match word for word. Can Koko collect from both booths? Open the ledgers.";
  };
  el("ledger").onclick = () => {
    el("intro-pair").hidden = false;
    el("intro-vote").hidden = false;
    records(
      el("intro-pair"),
      [ticket(0, "basic", 2).trials[0], ticket(4, "basic", 2).trials[0]],
      ["Michi’s counter", "Paper clerk"],
    );
    el("intro-msg").textContent =
      "Find the booth with one receipt and one mask left.";
  };
  el("intro-vote").onclick = (e) => {
    const b = e.target.closest("[data-shop]");
    if (!b) return;
    if (b.dataset.shop !== "0") {
      el("intro-msg").textContent =
        "The paper clerk has two masks and no receipt. Which shop recorded Koko’s booking?";
      return;
    }
    lesson = true;
    save();
    window.dispatchEvent(
      new CustomEvent("first-walk-receipt", { detail: "receipt" }),
    );
    el("intro-msg").textContent =
      "Koko found her receipt. Take the four lantern tests below.";
  };
  function setup() {
    el("cash").disabled = check === "purse";
    el("cash").closest("label").hidden = check === "purse";
    for (const b of el("probes").children)
      b.setAttribute("aria-pressed", String(b.dataset.check === check));
    el("concept").textContent = checks[check].concept;
    el("prompt").textContent = checks[check].task + " " + checks[check].rule;
    el("records").replaceChildren();
    for (const id of ["outcome", "explain", "cmd"]) el(id).textContent = "";
  }
  el("probes").onclick = (e) => {
    const b = e.target.closest("[data-check]");
    if (b) {
      check = b.dataset.check;
      setup();
    }
  };
  for (const id of ["model", "cash", "lens"]) el(id).onchange = setup;
  const resultText = (val) => (val ? "pass" : "fail");
  function predict(prediction) {
    const mask = Number(el("model").value),
      cash = check === "purse" ? 2 : Number(el("cash").value),
      lens = el("lens").value,
      r = ticket(mask, check, cash);
    records(
      el("records"),
      r.trials,
      check === "retry" ? ["Sent once", "Replayed ticket"] : [],
    );
    const correct = prediction === r[lens],
      earns =
        correct && !prediction && !r.exact && mask === checks[check].target;
    if (earns) stamps.add(check);
    save();
    el("outcome").textContent =
      (correct ? "You predicted the grade. " : "The grade was different. ") +
      (earns ? "Lantern lit. " : "") +
      "Chosen grade · " +
      resultText(r[lens]) +
      ".";
    el("explain").textContent =
      "Reply rule · " +
      resultText(r.words) +
      ". Receipt-count rule · " +
      resultText(r.relation) +
      ". Full guest outcome · " +
      resultText(r.exact) +
      ". " +
      (r.relation && !r.exact
        ? "The receipt counts satisfy the relation, but the expected booking or charge is missing or wrong."
        : r.words && !r.exact
          ? "A matching promise can hide an incorrect ledger."
          : "Expected bookings per shop · " + r.expected.join(" → ") + ".");
    el("cmd").textContent =
      "python awase-mask-counter.py --trial " + mask + " " + check + " " + cash;
  }
  el("pass").onclick = () => predict(true);
  el("fail").onclick = () => predict(false);
  const probes = [
    ["basic", 1],
    ["basic", 2],
    ["ribbon", 1],
    ["ribbon", 3],
    ["purse", 2],
    ["retry", 3],
  ];
  function signature(r) {
    return JSON.stringify(
      r.trials.map((t) => [t.reply, t.rows.length, t.charged, t.stock]),
    );
  }
  function hint() {
    el("clues").textContent =
      "Flames left · " +
      (3 - seen.size) +
      ". Possible clerks · " +
      [...remaining].map((k) => names[k]).join(", ") +
      ".";
    for (const b of el("guesses").children)
      b.disabled = done || !remaining.has(Number(b.dataset.mask));
    for (const b of el("scouts").children)
      b.disabled = done || seen.size >= 3 || seen.has(Number(b.dataset.probe));
  }
  function reset() {
    remaining = new Set(suspects);
    seen = new Set();
    done = false;
    el("secret-records").replaceChildren();
    el("secret-msg").textContent = solved.has(Number(el("booth").value))
      ? "This booth’s mask is in your collection. You can solve it again."
      : "Start with a test that could separate two clerks.";
    hint();
  }
  probes.forEach(([k, cash], i) => {
    const b = document.createElement("button");
    b.dataset.probe = i;
    b.textContent =
      checks[k].name + (k === "purse" ? " · 1 → 2" : " · " + cash + " coin(s)");
    el("scouts").append(b);
  });
  suspects.forEach((mask) => {
    const b = document.createElement("button");
    b.dataset.mask = mask;
    b.textContent = names[mask];
    el("guesses").append(b);
  });
  el("scouts").onclick = (e) => {
    const b = e.target.closest("[data-probe]");
    if (!b || b.disabled) return;
    const i = Number(b.dataset.probe),
      [k, cash] = probes[i];
    const r = ticket(boothMasks[Number(el("booth").value)], k, cash),
      got = signature(r),
      before = remaining.size;
    seen.add(i);
    remaining = new Set(
      [...remaining].filter((m) => signature(ticket(m, k, cash)) === got),
    );
    records(el("secret-records"), r.trials);
    el("secret-msg").textContent =
      before === remaining.size
        ? "No clerk was ruled out. Try changing a condition that matters."
        : before -
          remaining.size +
          " clerk(s) ruled out by the reply and ledger.";
    if (remaining.size > 1 && seen.size === 3)
      el("secret-msg").textContent +=
        " The evidence still fits several clerks. Refill and choose different tests.";
    hint();
  };
  el("guesses").onclick = (e) => {
    const b = e.target.closest("[data-mask]");
    if (!b || b.disabled) return;
    if (remaining.size !== 1) {
      el("secret-msg").textContent =
        "Several clerks still fit these receipts. Find a rehearsal that makes them disagree.";
      return;
    }
    const booth = Number(el("booth").value),
      mask = Number(b.dataset.mask);
    if (mask === boothMasks[booth]) {
      done = true;
      solved.add(booth);
      save();
      el("secret-msg").textContent =
        "Mask earned! Only " +
        names[mask] +
        " fits the receipts you collected.";
      hint();
    }
  };
  el("booth").onchange = reset;
  el("restart").onclick = reset;
  setup();
  save();
  reset();
  el("intro-msg").textContent = "Choose the evidence you want to compare.";
  el("words").disabled = false;
  el("ledger").disabled = false;
})();
