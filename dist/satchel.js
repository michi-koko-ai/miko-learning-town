(() => {
  const cases = JSON.parse(document.getElementById("cases").textContent);
  const levels = ["Beginner", "Intermediate", "Advanced", "Expert"];
  const el = (id) => document.getElementById(id);
  const mark = (id, text) => {
    el(id).textContent = text;
  };
  const cache = new Set();
  const prefix = "miko.study-satchel.v1/";
  let index = 0,
    ticket = 0,
    move = null,
    finished = false;
  const key = (i, t) => cases[i].unit + "/" + t;
  function stampText(i, t) {
    const task = cases[i],
      a = task.tickets[t].answer;
    return JSON.stringify([task.moves[a], task.witnesses[a]]);
  }
  function earned(i, t) {
    const id = key(i, t);
    if (cache.has(id)) return true;
    try {
      return localStorage.getItem(prefix + id) === stampText(i, t);
    } catch {
      return false;
    }
  }
  function count() {
    let seals = 0,
      orders = 0;
    cases.forEach((task, i) => {
      const pair = Number(earned(i, 0)) + Number(earned(i, 1));
      seals += Number(pair === 2);
      orders += pair;
    });
    for (const [i, button] of [...el("album").children].entries()) {
      const pair = Number(earned(i, 0)) + Number(earned(i, 1));
      button.dataset.complete = String(pair === 2);
      button.lastElementChild.textContent =
        pair === 2 ? "Pair sealed ✓" : pair + " of 2 stamps";
    }
    mark("tally", orders + " of 26 orders · " + seals + " of 13 paired seals");
  }
  function award() {
    const id = key(index, ticket);
    try {
      localStorage.setItem(prefix + id, stampText(index, ticket));
    } catch {
      cache.add(id);
    }
    count();
  }
  function options(id, texts, order, choose) {
    el(id).replaceChildren(
      ...order.map((n) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = texts[n];
        button.dataset.choice = String(n);
        button.setAttribute("aria-pressed", "false");
        button.onclick = () => choose(n, button);
        return button;
      }),
    );
  }
  function picked(id, button) {
    for (const item of el(id).children)
      item.setAttribute("aria-pressed", String(item === button));
  }
  function selectMove(n, button) {
    if (finished) return;
    const task = cases[index],
      test = task.tickets[ticket];
    move = n;
    picked("moves", button);
    if (n !== test.answer) {
      el("support").hidden = true;
      mark("note", "Try again. " + test.why);
      return;
    }
    el("support").hidden = false;
    mark(
      "note",
      "That move fits this order. Choose the evidence you would show Koko.",
    );
    el("witnesses").firstElementChild.focus();
  }
  function selectWitness(n, button) {
    const task = cases[index],
      test = task.tickets[ticket];
    if (finished || move !== test.answer) return;
    picked("witnesses", button);
    if (n !== test.answer) {
      mark(
        "note",
        "That clue belongs to the other order. Re-read this guest’s slip before giving Koko your reason.",
      );
      return;
    }
    finished = true;
    award();
    for (const button of [...el("moves").children, ...el("witnesses").children])
      button.disabled = true;
    mark(
      "note",
      earned(index, 1 - ticket)
        ? "Pair sealed! You explained both orders even though the right move changed."
        : "One order explained. Open the other order and look for the fact that changes the decision.",
    );
    el("flow").replaceChildren(
      ...test.flow.split(" → ").map((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        return li;
      }),
    );
    mark("why", test.why);
    el("explain").hidden = false;
    const both = earned(index, 1 - ticket);
    mark(
      "next",
      both
        ? index === cases.length - 1
          ? "Return to the first lesson"
          : "Open the next lesson"
        : "Open the other order",
    );
    el("next").onclick = () => {
      if (both) chooseUnit((index + 1) % cases.length);
      else {
        ticket = 1 - ticket;
        render(true);
      }
    };
    el("next").focus({ preventScroll: true });
  }
  function render(focus = false) {
    move = null;
    finished = false;
    const task = cases[index];
    el("lesson").value = String(index);
    mark("rank", levels[task.tier] + " · Unit " + (index + 1));
    mark("question", task.question);
    mark("setting", task.setting);
    mark("clue", task.tickets[ticket].clue);
    el("support").hidden = true;
    el("explain").hidden = true;
    mark(
      "note",
      earned(index, ticket)
        ? "You have practiced this order. You can explain it again or open another order."
        : "Read the order and choose a move.",
    );
    for (const switcher of document.querySelectorAll("[data-ticket]")) {
      switcher.disabled = false;
      switcher.setAttribute(
        "aria-pressed",
        String(Number(switcher.dataset.ticket) === ticket),
      );
    }
    options("moves", task.moves, [0, 1], selectMove);
    options(
      "witnesses",
      task.witnesses,
      (index + ticket) % 2 ? [0, 1] : [1, 0],
      selectWitness,
    );
    el("reading").href = task.reading.url;
    el("reading").textContent = task.reading.title;
    el("game").href = task.game;
    el("unit").href = task.unitUrl;
    el("lesson-links").open = false;
    count();
    if (focus) el("question").focus();
  }
  for (const [i, item] of cases.entries()) {
    const option = document.createElement("option");
    option.value = String(i);
    option.textContent = "Unit " + (i + 1) + " · " + item.question;
    el("lesson").append(option);
    const button = document.createElement("button"),
      title = document.createElement("strong"),
      progress = document.createElement("span");
    title.textContent = "Unit " + (i + 1);
    button.setAttribute(
      "aria-label",
      "Open unit " + (i + 1) + ". " + item.question,
    );
    button.append(title, progress);
    button.onclick = () => chooseUnit(i);
    el("album").append(button);
  }
  function chooseUnit(i) {
    index = i;
    ticket = 0;
    try {
      history.replaceState(null, "", "#" + cases[index].unit);
    } catch {}
    render(true);
  }
  function followUnit() {
    const found = cases.findIndex((item) => "#" + item.unit === location.hash);
    if (found >= 0) {
      index = found;
      ticket = 0;
      render();
      el("desk").scrollIntoView();
    }
  }
  window.addEventListener("hashchange", followUnit);
  el("lesson").disabled = false;
  el("lesson").onchange = () => chooseUnit(Number(el("lesson").value));
  document.querySelectorAll("[data-ticket]").forEach((button) => {
    button.onclick = () => {
      ticket = Number(button.dataset.ticket);
      render(true);
    };
  });
  window.addEventListener("storage", count);
  render();
  followUnit();
})();
