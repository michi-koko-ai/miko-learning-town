import {
  pool,
  seed,
  exam,
  rules,
  route,
  labels,
  fit,
  vote,
  dispatch,
  testShift,
  marketShift,
  auditRack,
  race,
  makeCard,
  groups,
  solve,
  duel,
} from "./examples/komon-dispatch.mjs";
const $ = (id) => document.getElementById(id),
  key = "miko-komon/v1";
function read(k) {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
}
function save(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}
function node(tag, txt, cls) {
  const e = document.createElement(tag);
  if (txt !== undefined) e.textContent = txt;
  if (cls) e.className = cls;
  return e;
}
const safe = (fn, fallback) => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};
const saved = read(key) ?? {},
  ids = safe(() => {
    labels(saved.ids);
    return saved.ids.slice();
  }, []);
let material = saved.material === true,
  ran = saved.ran === true,
  current = pool.find((t) => t.id === saved.current) ?? pool[0],
  seedId = saved.seedId === 1 ? 1 : 0,
  manualMove = ["regular", "specialist"].includes(saved.manualMove)
    ? saved.manualMove
    : null;
const paws = new Set(
  Array.isArray(saved.paws) ? saved.paws.filter((n) => n === 0 || n === 1) : [],
);
const draft = safe(
  () => makeCard(saved.draft.minutes, saved.draft.glass),
  makeCard(7, false),
);
let match = safe(() => {
  const c = makeCard(saved.match.card.minutes, saved.match.card.glass);
  const d = duel(c, saved.match.history),
    claim = saved.match.claim;
  const claimed =
    d.status === "identified" &&
    claim?.cutoff === d.crew[0].cutoff &&
    claim?.glass === d.crew[0].glass;
  return {
    card: c,
    history: saved.match.history.slice(),
    claim: claimed ? claim : null,
  };
}, null);
let seal = safe(
  () =>
    testShift(read(key + "/seal").ids, read(key + "/seal").material).correct ===
    24,
  false,
);
let feather = safe(() => {
  const f = read(key + "/feather"),
    d = duel(f.card, f.history);
  return (
    d.status === "identified" &&
    d.crew[0].cutoff === f.cutoff &&
    d.crew[0].glass === f.glass
  );
}, false);
function persist() {
  save(key, {
    ids,
    material,
    current: current.id,
    seedId,
    manualMove,
    paws: [...paws],
    ran,
    draft,
    match,
  });
}
function counted(n, noun) {
  return n + " " + noun + (n === 1 ? "" : "s");
}
function ticket(t) {
  return t.minutes + " min · " + (t.glass ? "glass" : "ordinary");
}
function name(id) {
  return id === "made" ? "Your card" : id[0].toUpperCase() + id.slice(1);
}
function ruleText(r) {
  return "below " + r.cutoff + " min" + (r.glass ? " or any glass" : "");
}
function addTicket(parent, t, handler) {
  const b = node("button", undefined, "ticket");
  b.type = "button";
  b.dataset.id = t.id;
  b.append(
    node("b", name(t.id)),
    node("span", t.minutes + " min"),
    node("small", t.glass ? "Glass" : "Ordinary"),
  );
  b.onclick = handler;
  parent.append(b);
  return b;
}
function trace(events) {
  const ol = node("ol", undefined, "trace");
  for (const ev of events) {
    const li = node("li");
    li.append(node("b", ev.role), document.createTextNode(ev.detail));
    ol.append(li);
  }
  return ol;
}
function option(select, value, display) {
  const o = node("option", display);
  o.value = value;
  select.append(o);
}
function renderDock() {
  const t = seed[seedId];
  document
    .querySelectorAll("[data-seed]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.seed) === seedId)),
    );
  $("order").textContent =
    name(t.id) +
    " is an ordinary crate with " +
    t.minutes +
    " minutes left. The master marked it for the " +
    t.label +
    " crew.";
  $("yard").dataset.desk = manualMove ?? "waiting";
  document
    .querySelectorAll("[data-send]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.send === manualMove)),
    );
  $("dock-trace").replaceChildren();
  if (manualMove) {
    const r = dispatch(t, {
      reply: manualMove,
      regular: Number(manualMove === "regular"),
      specialist: Number(manualMove === "specialist"),
    });
    r.events[0].detail =
      "You propose the " + manualMove + " crew for " + name(t.id) + ".";
    $("dock-trace").append(trace(r.events));
    $("dock-msg").textContent = r.excess
      ? "Delivered, but the padded table was used for an ordinary crate with time to spare."
      : r.result === "exception"
        ? "The crate is held. The regular crew cannot prepare this urgent load."
        : "Delivered with the intended crew. This job earns a paw.";
  } else
    $("dock-msg").textContent = "Take the model’s role and propose the crew.";
  $("dock-paws").textContent = paws.size + " / 2 loading stamps";
}
document.querySelectorAll("[data-seed]").forEach(
  (b) =>
    (b.onclick = () => {
      seedId = Number(b.dataset.seed);
      manualMove = null;
      renderDock();
      persist();
    }),
);
document.querySelectorAll("[data-send]").forEach(
  (b) =>
    (b.onclick = () => {
      manualMove = b.dataset.send;
      if (manualMove === seed[seedId].label) paws.add(seedId);
      renderDock();
      persist();
    }),
);
function renderBench() {
  const rows = labels(ids),
    crew = fit(rows, material),
    v = vote(crew, current);
  for (const b of $("tickets").children) {
    b.setAttribute("aria-pressed", String(b.dataset.id === current.id));
    b.dataset.bought = String(ids.includes(b.dataset.id));
    const t = pool.find((t) => t.id === b.dataset.id);
    b.querySelector("small").textContent =
      (t.glass ? "Glass" : "Ordinary") + (ids.includes(t.id) ? " · Filed" : "");
  }
  $("glass").checked = material;
  $("votes").textContent =
    name(current.id) +
    " · " +
    counted(v.regular, "regular vote") +
    " · " +
    counted(v.specialist, "specialist vote") +
    ". " +
    (!crew.length
      ? "No candidate explains the labels. Try the glass feature."
      : v.reply === "review"
        ? "The crews are tied."
        : "The provisional route is " + v.reply + ".");
  $("flags").replaceChildren(
    ...crew.map((rule) => {
      const action = route(rule, current),
        flag = node("li");
      flag.dataset.route = action;
      flag.append(
        node("b", "< " + rule.cutoff + (rule.glass ? " or glass" : "")),
        node("span", action),
      );
      return flag;
    }),
  );
  $("ask").disabled = ids.length === 3 || ids.includes(current.id);
  $("ask").textContent = ids.includes(current.id)
    ? "Label in notebook"
    : ids.length === 3
      ? "All three stamps spent"
      : "Ask about " + name(current.id) + " · 1 stamp";
  $("budget").textContent =
    3 -
    ids.length +
    " / 3 stamps left · " +
    counted(crew.length, "candidate rule");
  $("labels").replaceChildren(
    ...rows.map((t) =>
      node("li", name(t.id) + " · " + ticket(t) + " → " + t.label),
    ),
  );
  $("candidates").textContent = crew.length
    ? "Consistent rules · " + crew.map(ruleText).join(" / ")
    : "The notebook contains evidence that none of these rules can explain.";
  $("fresh").disabled = !ids.length && !material;
}
for (const t of pool)
  addTicket($("tickets"), t, () => {
    current = t;
    $("ask-msg").textContent = ids.includes(t.id)
      ? "This label is already in your book."
      : "Read the votes before spending a stamp.";
    renderBench();
    persist();
  });
function invalidate() {
  $("market-result").textContent = "Choose before uncovering the results.";
  ran = false;
  $("races").replaceChildren();
  renderBench();
  renderExam();
  persist();
}
$("ask").onclick = () => {
  if (ids.length === 3 || ids.includes(current.id)) return;
  const before = fit(labels(ids), material).length;
  ids.push(current.id);
  const rows = labels(ids);
  $("ask-msg").textContent =
    "The master chose " +
    rows.at(-1).label +
    ". The committee went from " +
    before +
    " to " +
    fit(rows, material).length +
    " consistent rules.";
  invalidate();
};
$("glass").onchange = () => {
  material = $("glass").checked;
  $("ask-msg").textContent =
    "Refitted the candidate rules from the same purchased labels.";
  invalidate();
};
$("fresh").onclick = () => {
  ids.length = 0;
  material = false;
  current = pool[0];
  $("ask-msg").textContent = "A fresh shift starts with the two old tickets.";
  invalidate();
};
function renderExam() {
  $("seal").hidden = !seal;
  $("receipts").hidden = !ran;
  if (!ran) {
    $("score").textContent = "Run the 24 shipments to check this notebook.";
    return;
  }
  const book = testShift(ids, material);
  $("score").textContent =
    book.correct +
    " / 24 correct routes · " +
    book.delivered +
    " delivered · " +
    book.review +
    " held for review · " +
    book.excess +
    " extra specialist calls";
  if (book.correct === 24) {
    seal = true;
    save(key + "/seal", { ids: [...ids], material });
    $("seal").hidden = false;
  }
  const value = $("inspect").value;
  $("inspect").replaceChildren();
  for (const [i, t] of exam.entries()) {
    const r = book.receipts[i];
    option($("inspect"), i, ticket(t) + " · " + r.reply + " → " + r.result);
  }
  $("inspect").value = value !== "" ? value : "0";
  const r = book.receipts[Number($("inspect").value)];
  $("run-trace").replaceChildren(
    node(
      "p",
      "The master chose " +
        r.wanted +
        ". " +
        (r.excess
          ? "The specialist took an unnecessary booking."
          : "The recorded outcome was " + r.result + "."),
    ),
    trace(r.events),
  );
}
$("inspect").onchange = renderExam;
$("run").onclick = () => {
  ran = true;
  renderExam();
  persist();
};
$("download").onclick = () => {
  if (!ran) return;
  const a = node("a"),
    url = URL.createObjectURL(
      new Blob([JSON.stringify(testShift(ids, material), null, 2)], {
        type: "application/json",
      }),
    );
  a.href = url;
  a.download = "komon-shift.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$("race").onclick = () => {
  $("races").replaceChildren();
  for (const [policy, title] of [
    ["arrival", "Arrival order"],
    ["disagreement", "Most disagreement"],
    ["coverage", "Cargo coverage"],
  ]) {
    const b = race(material, policy),
      line = node("div", undefined, "result");
    line.append(
      node("strong", title + " · " + b.correct + " / 24 correct"),
      node(
        "span",
        "Asked " +
          (b.ids.map(name).join(" → ") || "nobody") +
          ". Used " +
          b.ids.length +
          " stamps. " +
          b.crew.length +
          " rules remain.",
      ),
    );
    $("races").append(line);
  }
};
document.querySelectorAll("[data-guess]").forEach(
  (b) =>
    (b.onclick = () => {
      const crew = fit(labels(ids), material),
        morning = marketShift(crew, 1),
        night = marketShift(crew, 3);
      const correct =
        morning.correct === night.correct
          ? "same"
          : morning.correct < night.correct
            ? "morning"
            : "night";
      $("market-result").textContent =
        (correct === b.dataset.guess
          ? "Your prediction fits. "
          : "Try the figures against your prediction. ") +
        "Morning scored " +
        morning.correct +
        " / 48. Lantern night scored " +
        night.correct +
        " / 48. The same routing rules saw the same departure times in both shifts.";
    }),
);
$("predict").disabled = false;
$("audit").disabled = false;
$("audit").onclick = () => {
  const audit = auditRack(draft),
    out = $("audit-results");
  out.replaceChildren(
    node(
      "p",
      audit.twins.length
        ? "These rules share complete answer sheets. No sequence of questions on this rack can tell each pair apart."
        : "Each mask has one surviving rule. The longest adaptive path takes " +
            audit.depth +
            " questions.",
    ),
  );
  const line = (caption, answers) => {
    const d = node("details");
    d.append(
      node("summary", caption),
      node("p", answers.map((t) => name(t.id) + " → " + t.reply).join(" · ")),
    );
    out.append(d);
  };
  for (const pair of audit.twins)
    line(pair.group.map(ruleText).join(" and "), pair.answers);
  for (const path of audit.paths)
    line(
      ruleText(path.secret) + " · " + path.questions.length + " questions",
      path.questions,
    );
};
function renderDraft() {
  $("audit-results").replaceChildren();
  const rack = [...pool, draft],
    distinct = groups(rack).length,
    low = rules.find((r) => r.cutoff === 4 && !r.glass),
    high = rules.find((r) => r.cutoff === 6 && !r.glass);
  $("split").textContent =
    "On your ticket, cutoff 4 says " +
    route(low, draft) +
    " and cutoff 6 says " +
    route(high, draft) +
    ". The whole rack distinguishes " +
    distinct +
    " / 10 answer patterns.";
}
for (let i = 1; i <= 16; i++) option($("minutes"), i, i);
$("minutes").value = draft.minutes;
$("material").value = draft.glass ? "glass" : "plain";
for (const id of ["minutes", "material"])
  $(id).onchange = () => {
    Object.assign(
      draft,
      makeCard(Number($("minutes").value), $("material").value === "glass"),
    );
    renderDraft();
    persist();
  };
for (const n of [4, 6, 8, 10, 12]) option($("cutoff"), n, n);
function renderDuel() {
  $("heron-prize").hidden = !feather;
  document.querySelector(".rafters").dataset.won = String(feather);
  $("duel-play").hidden = !match;
  if (!match) return;
  const d = duel(match.card, match.history);
  $("duel-state").textContent =
    "Your card shows " +
    ticket(match.card) +
    ". " +
    (4 - match.history.length) +
    " / 4 questions left · " +
    d.crew.length +
    (d.crew.length === 1 ? " possible rule. " : " possible rules. ") +
    (d.status === "identified"
      ? match.claim
        ? "Feather earned. You identified the heron’s rule."
        : "Name the survivor to claim the feather."
      : d.status === "spent"
        ? "The heron keeps its mask. Try another question sequence or print a new card."
        : "Choose a ticket to ask the heron about.");
  $("questions").replaceChildren();
  for (const t of [...pool, match.card]) {
    const b = addTicket($("questions"), t, () => {
      match.history.push(t.id);
      $("advice").textContent = "";
      renderDuel();
      persist();
    });
    b.disabled = d.status !== "playing" || match.history.includes(t.id);
  }
  $("answers").replaceChildren(
    ...d.turns.map((t) =>
      node(
        "li",
        name(t.id) + " → " + t.reply + " · " + counted(t.left, "possible rule"),
      ),
    ),
  );
  $("remaining").replaceChildren(
    ...rules.map((r) => {
      const active = d.crew.includes(r),
        mask = node("li");
      mask.dataset.active = String(active);
      mask.setAttribute(
        "aria-label",
        ruleText(r) + (active ? ", still possible" : ", eliminated"),
      );
      mask.append(
        node("b", (active ? "✓ " : "× ") + r.cutoff + " min"),
        node("span", r.glass ? "plus glass" : "clock only"),
      );
      return mask;
    }),
  );
  $("questions").hidden = d.status !== "playing";
  $("hint").hidden = d.status !== "playing";
  $("claim").hidden = d.status === "spent" || !!match.claim;
  $("refold").hidden = d.status === "playing";
  $("hint").disabled = d.status !== "playing";
  $("claim").disabled = d.status === "spent";
}
$("enter").onclick = () => {
  match = { card: { ...draft }, history: [] };
  $("advice").textContent =
    "The heron may answer with either crew while both have supporting rules.";
  renderDuel();
  persist();
};
$("hint").onclick = () => {
  const d = duel(match.card, match.history),
    plan = solve(d.crew, d.available);
  $("advice").textContent = plan.id
    ? "Try " +
      name(plan.id) +
      ". An optimal continuation needs at most " +
      plan.depth +
      " more questions from here."
    : "Some remaining rules answer every available ticket alike. Try printing a boundary ticket.";
};
$("name-rule").onclick = () => {
  if (!match) return;
  const d = duel(match.card, match.history),
    cutoff = Number($("cutoff").value),
    glass = $("claim-glass").checked;
  if (d.status !== "identified")
    $("advice").textContent =
      "Several rules still fit. An unsupported guess cannot earn the feather.";
  else if (d.crew[0].cutoff !== cutoff || d.crew[0].glass !== glass)
    $("advice").textContent =
      "That rule conflicts with a stamped answer. Check the remaining rule.";
  else {
    feather = true;
    match.claim = { cutoff, glass };
    persist();
    save(key + "/feather", { ...match, cutoff, glass });
    save("miko-komon-feather-v1", true);
    $("advice").textContent =
      "The heron accepts your proof. You can fold a new duel and keep your feather.";
    renderDuel();
  }
};
for (const id of ["manual", "bench", "run", "race", "printshop"])
  $(id).disabled = false;
renderDock();
renderBench();
renderExam();
renderDraft();
renderDuel();
