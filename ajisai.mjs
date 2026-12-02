import { mountStudio } from "./ajisai-studio.mjs";

const $ = (id) => document.getElementById(id),
  book = JSON.parse($("archive").textContent),
  practice = book.decks.practice.filter((x) => x.score === 0.95),
  seen = new Set(),
  marks = new Set();
let route = [],
  cursor = 0,
  automatic = 0,
  wrong = 0,
  clerks = 0,
  settings = null;
const pct = (n) => Math.round(n * 1000) / 10 + "%";
try {
  for (const k of JSON.parse(
    localStorage.getItem("miko-ajisai-screens") || "[]",
  ))
    if (["clear", "rain"].includes(k)) marks.add(k);
} catch {}
function showChart(venue) {
  const deck = book.decks[venue];
  const bands = $("bands");
  bands.replaceChildren();
  for (const stamp of [0.6, 0.8, 0.95]) {
    const group = deck.filter((t) => t.score === stamp),
      hits = group.filter((t) => t.proposed === t.actual).length;
    const row = document.createElement("p");
    row.className = "band";
    const tag = document.createElement("b");
    tag.textContent = pct(stamp);
    const lights = document.createElement("span");
    lights.className = "lamps";
    lights.setAttribute("aria-hidden", "true");
    for (let i = 0; i < group.length; i++) {
      const lamp = document.createElement("i");
      if (i < hits) lamp.className = "lit";
      lights.append(lamp);
    }
    const total = document.createElement("span");
    total.textContent = hits + " / " + group.length;
    row.setAttribute(
      "aria-label",
      pct(stamp) + " stamp, " + hits + " of " + group.length + " correct",
    );
    row.append(tag, lights, total);
    bands.append(row);
  }
}
$("chart-deck").onchange = () => showChart($("chart-deck").value);
function badge() {
  $("workshop").hidden = marks.size === 0;
  $("badge").textContent = marks.size + " / 2 weather fans";
}
badge();
for (let i = 0; i <= 8; i++) $("wins").add(new Option(String(i), String(i)));
for (const n of ["0.5", "0.6", "0.75", "0.8", "0.875", "0.9", "0.95", "1.0"])
  $("cut").add(new Option(pct(Number(n)), n));
$("cut").value = "0.9";
for (const [i, t] of practice.entries()) {
  const b = document.createElement("button");
  b.className = "fan";
  b.textContent = "Fan " + (i + 1);
  b.setAttribute("aria-label", "Turn over fan " + (i + 1));
  b.onclick = () => {
    const hit = t.proposed === t.actual;
    seen.add(i);
    rememberPractice();
    b.className = "fan " + (hit ? "open" : "miss");
    b.textContent = (hit ? "✓ " : "× ") + (i + 1);
    b.setAttribute("aria-label", "Inspect fan " + (i + 1));
    $("picked").textContent =
      "Fan " +
      (i + 1) +
      " · Model proposed " +
      t.proposed +
      " at 95%. The guest visited " +
      t.actual +
      ".";
    $("counts").textContent = seen.size + " / 8 practice fans inspected.";
  };
  $("fans").append(b);
}
$("grade").onclick = () => {
  if (seen.size < 8) {
    $("lesson-msg").textContent =
      "Turn over every practice fan before counting this group.";
    return;
  }
  if (
    $("wins").value !==
    String(practice.filter((t) => t.actual === t.proposed).length)
  ) {
    $("lesson-msg").textContent =
      "Count the check marks. One of these eight forecasts sent Koko to the other booth.";
    return;
  }
  $("review").hidden = true;
  rememberPractice();
  $("reliability").hidden = false;
  showChart("practice");
  $("parade").hidden = false;
  $("banner").textContent =
    "Parade floor · Turn practice evidence into a routing rule.";
  $("mapping").textContent =
    "Practice fit · 60% → 50%, 80% → 75%, 95% → 87.5%. The last figure comes from your seven matches in eight tickets.";
  $("counts").textContent = "";
  preview();
  $("roll").focus({ preventScroll: true });
};
$("practice-loading").hidden = true;
$("grade").disabled = false;
$("wins").disabled = false;
function preview() {
  const adjusted = $("mode").value === "fitted";
  $("policy").textContent =
    "Use " +
    (adjusted ? "the practice-adjusted score" : "the model stamp") +
    ". Route automatically at " +
    pct(Number($("cut").value)) +
    " or higher. Apply the same rule to every ticket in this shift.";
}
for (const k of ["mode", "venue", "cut"]) $(k).onchange = preview;
function advance() {
  const t = route[cursor];
  if (!t) {
    finish();
    return;
  }
  const s = settings.mode === "raw" ? t.score : book.mapped[String(t.score)];
  $("guest").textContent = "Tanuki " + (cursor + 1) + " of " + route.length;
  $("line").textContent =
    "Michi proposes " +
    t.proposed +
    ". Model stamp " +
    pct(t.score) +
    ". Routing score " +
    pct(s) +
    " · minimum " +
    pct(Number(settings.cut)) +
    ".";
}
function choose(auto) {
  const t = route[cursor];
  if (!t) return;
  const val = settings.mode === "raw" ? t.score : book.mapped[String(t.score)];
  if (auto !== val >= Number(settings.cut)) {
    $("clue").textContent =
      val >= Number(settings.cut)
        ? "The score meets your minimum. Send Koko with the model."
        : "This score falls below your minimum. Let the clerk check the ticket.";
    return;
  }
  const bad = auto && t.proposed !== t.actual;
  const gate = auto ? t.proposed : t.actual;
  $("escort-token").dataset.booth = gate;
  $("guest-token").dataset.booth = t.actual;
  $("puppet-caption").textContent =
    "Ticket " +
    (cursor + 1) +
    " · Koko went to " +
    gate +
    ". The tanuki appeared at " +
    t.actual +
    ". " +
    (bad
      ? "The puppet escaped her escort."
      : "They met under the booth lantern.");
  if (auto) {
    automatic++;
    if (bad) wrong++;
  } else clerks++;
  const mark = $("trail").children[cursor];
  mark.className = auto ? (bad ? "wrong" : "auto") : "clerk";
  mark.textContent = auto ? (bad ? "×" : "✓") : "C";
  mark.setAttribute(
    "aria-label",
    "Ticket " +
      (cursor + 1) +
      " · " +
      (auto
        ? bad
          ? "automatic, wrong"
          : "automatic, correct"
        : "clerk checked"),
  );
  const inspect = document.createElement("button");
  inspect.type = "button";
  inspect.textContent = mark.textContent;
  inspect.setAttribute(
    "aria-label",
    "Inspect " +
      t.id +
      " · " +
      (auto
        ? bad
          ? "incorrect automatic route"
          : "correct automatic route"
        : "checked by clerk"),
  );
  const mode = settings.mode,
    cut = settings.cut;
  inspect.onclick = () => {
    const out = $("ticket-trace");
    out.hidden = false;
    const gate = auto ? t.proposed : t.actual;
    out.textContent =
      t.id +
      " · Model proposed " +
      t.proposed +
      " at " +
      pct(t.score) +
      ". Harness compared " +
      pct(val) +
      " with " +
      pct(Number(cut)) +
      ". " +
      (auto ? "Automatic escort" : "Clerk read the ticket") +
      " → " +
      gate +
      ". Guest appeared at " +
      t.actual +
      ".";
    const cmd = document.createElement("code");
    cmd.textContent =
      "python ajisai.py --ticket " +
      t.id +
      " --score " +
      mode +
      " --minimum " +
      cut;
    out.append(cmd);
  };
  mark.replaceChildren(inspect);
  $("clue").textContent =
    (auto
      ? "Koko followed " + t.proposed + "."
      : "The clerk read the ticket.") +
    " The tanuki appeared at " +
    t.actual +
    ".";
  cursor++;
  keepParade();
  $("counts").textContent =
    automatic +
    " automatic · " +
    wrong +
    " wrong · " +
    clerks +
    " checked by the clerk.";
  $("rest").disabled = cursor < 3 || $("auto").disabled;
  advance();
}
$("auto").onclick = () => choose(true);
$("manual").onclick = () => choose(false);
$("roll").onclick = () => {
  settings = {
    venue: $("venue").value,
    mode: $("mode").value,
    cut: $("cut").value,
  };
  $("puppet-stage").hidden = false;
  $("puppet-stage").dataset.weather = settings.venue;
  for (const id of ["escort-token", "guest-token"]) delete $(id).dataset.booth;
  $("puppet-caption").textContent =
    "Koko and the paper tanuki are waiting between the booths.";
  const deck = book.decks[settings.venue];
  route = Array.from(
    { length: 24 },
    (_, i) => deck[(i % 3) * 8 + Math.floor(i / 3)],
  );
  cursor = automatic = wrong = clerks = 0;
  for (const k of ["auto", "manual"]) $(k).disabled = false;
  $("rest").disabled = true;
  $("counts").textContent = "0 automatic · 0 wrong · 0 checked by the clerk.";
  for (const k of ["mode", "cut", "venue", "roll"]) $(k).disabled = true;
  $("receipt").hidden = true;
  $("referee").hidden = false;
  $("ticket-trace").hidden = true;
  $("clue").textContent = "Route the first tanuki.";
  $("trail").replaceChildren(
    ...route.map(() => {
      const a = document.createElement("li");
      a.textContent = "·";
      return a;
    }),
  );
  keepParade();
  advance();
  $("auto").focus({ preventScroll: true });
};
$("rest").onclick = async () => {
  for (const k of ["auto", "manual", "rest"]) $(k).disabled = true;
  while (cursor < route.length) {
    const t = route[cursor],
      val = settings.mode === "raw" ? t.score : book.mapped[String(t.score)];
    choose(val >= Number(settings.cut));
    if (cursor < route.length)
      await new Promise((done) =>
        setTimeout(
          done,
          matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 85,
        ),
      );
  }
};
function finish() {
  const expected =
    book.results[settings.venue][settings.mode].cuts[settings.cut];
  if (
    automatic !== expected.automatic ||
    wrong !== expected.wrong ||
    clerks !== expected.clerk
  )
    throw Error("Receipt differs from workshop");
  $("referee").hidden = true;
  $("receipt").hidden = false;
  $("result").textContent =
    automatic +
    " of 24 routed automatically · " +
    wrong +
    " wrong · " +
    clerks +
    " sent to the clerk.";
  $("rates").textContent =
    "Coverage " +
    pct(automatic / 24) +
    ". " +
    (automatic
      ? "Error among automatic routes " + pct(wrong / automatic) + "."
      : "Error among automatic routes is undefined because there were no automatic routes.");
  const select = $("chart-deck");
  if (
    !Array.from(select.options).some(
      (option) => option.value === settings.venue,
    )
  )
    select.add(
      new Option(
        settings.venue === "rain" ? "Rainy evening" : "Clear afternoon",
        settings.venue,
      ),
    );
  select.value = settings.venue;
  showChart(settings.venue);
  marks.add(settings.venue);
  try {
    localStorage.setItem("miko-ajisai-screens", JSON.stringify([...marks]));
  } catch {}
  badge();
  $("again").focus({ preventScroll: true });
}
$("again").onclick = () => {
  settings = null;
  $("puppet-stage").hidden = true;
  keepParade();
  for (const k of ["mode", "cut", "venue", "roll"]) $(k).disabled = false;
  $("receipt").hidden = true;
  $("trail").replaceChildren();
  $("ticket-trace").hidden = true;
  preview();
  $("venue").focus();
};

function rememberPractice() {
  try {
    localStorage.setItem(
      "miko-ajisai-practice-v1",
      JSON.stringify({ seen: [...seen], passed: $("review").hidden }),
    );
  } catch {}
}
try {
  const saved = JSON.parse(localStorage.getItem("miko-ajisai-practice-v1"));
  if (Array.isArray(saved?.seen))
    for (const i of new Set(saved.seen))
      if (Number.isInteger(i) && i >= 0 && i < 8) $("fans").children[i].click();
  if (saved?.passed && seen.size === 8) {
    $("wins").value = "7";
    $("grade").click();
  }
} catch {}
for (const name of marks)
  if (!Array.from($("chart-deck").options).some((o) => o.value === name))
    $("chart-deck").add(
      new Option(name === "rain" ? "Rainy evening" : "Clear afternoon", name),
    );
mountStudio(book);

function keepParade() {
  try {
    if (settings)
      localStorage.setItem(
        "miko-ajisai-parade-v1",
        JSON.stringify({ ...settings, cursor }),
      );
    else localStorage.removeItem("miko-ajisai-parade-v1");
  } catch {}
}
try {
  const saved = JSON.parse(localStorage.getItem("miko-ajisai-parade-v1"));
  if (
    $("review").hidden &&
    saved &&
    Number.isInteger(saved.cursor) &&
    saved.cursor >= 0 &&
    saved.cursor <= 24 &&
    ["venue", "mode", "cut"].every((id) =>
      [...$(id).options].some((o) => o.value === saved[id]),
    )
  ) {
    for (const id of ["venue", "mode", "cut"]) $(id).value = saved[id];
    $("roll").click();
    for (let i = 0; i < saved.cursor; i++) {
      const ticket = route[i],
        score =
          settings.mode === "raw"
            ? ticket.score
            : book.mapped[String(ticket.score)];
      choose(score >= Number(settings.cut));
    }
  }
} catch {}
