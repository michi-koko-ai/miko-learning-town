import {
  venues,
  scouts,
  protocols,
  respond,
  compatible,
  alternatives,
  scoreBoard,
  nextQuestion,
  audit,
} from "./yoriai-engine.mjs";
const el = (id) => document.getElementById(id);
const stage = {
  plum: "Plum Bough",
  reed: "Reed Pavilion",
  moon: "Moon Pier",
  jury: "Jury tie",
  defer: "Hold the curtain",
};
const titles = {
  vote: "Two matching votes",
  copies: "Count every copy",
  ledger: "Check originals in seat order",
  adaptive: "Ask the decisive original",
};
const charms = ["Sound bell", "Plum fan", "Seal ribbon", "Moon lantern"];
const key = "miko-yoriai-council-v1";
const fixtures = await fetch("examples/yoriai-shows.json").then((r) => {
  if (!r.ok) throw Error("Show book unavailable");
  return r.json();
});
const { practice } = fixtures;
const ids = practice.map((s) => s.id);
const choices = [...venues, "jury", "defer"];
let stored = {};
try {
  stored = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
let index = ids.includes(stored.show) ? ids.indexOf(stored.show) : 0;
const stamps = new Set(
  Array.isArray(stored.stamps)
    ? stored.stamps.filter((s) => [...ids, "keeper"].includes(s))
    : [],
);
let actions = [],
  decision = null,
  hint = false,
  lastReport,
  previous,
  downloadUrl;
const current = () => practice[index];
function canAsk(i, kind) {
  return (
    !decision &&
    actions.length < current().budget &&
    Number.isInteger(i) &&
    i >= 0 &&
    i < scouts.length &&
    ["vote", "slip"].includes(kind) &&
    !actions.some((a) => a.i === i && a.kind === kind)
  );
}
for (const a of Array.isArray(stored.actions) ? stored.actions : [])
  if (a && canAsk(a.i, a.kind)) actions.push({ i: a.i, kind: a.kind });
if (choices.includes(stored.decision)) decision = stored.decision;
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        show: current().id,
        actions,
        decision,
        stamps: [...stamps],
      }),
    );
  } catch {
    el("storage").hidden = false;
  }
}
function messages() {
  const s = current();
  return actions.map(({ i, kind }) =>
    respond(s.spec, i, kind, s.sealed[s.spec.owners[i]]),
  );
}
function button(attr, value, title, disabled = false) {
  return (
    '<button type="button" data-' +
    attr +
    '="' +
    value +
    '"' +
    (disabled ? " disabled" : "") +
    ">" +
    title +
    "</button>"
  );
}
function scoutNote(m, spec) {
  const ticket = spec.tickets[m.source];
  return (
    "<b>" +
    scouts[m.scout] +
    "</b> · " +
    (m.kind === "vote"
      ? "votes for " + stage[m.value]
      : "brings the " +
        ticket.name +
        " slip · +" +
        ticket.points +
        " to " +
        stage[m.value])
  );
}
function redraw() {
  const show = current(),
    { spec } = show,
    mail = messages(),
    worlds = compatible(spec, mail),
    possible = alternatives(worlds),
    scores = scoreBoard(spec, mail);
  el("stamps").textContent = stamps.size + " / 5 charms";
  el("shows").innerHTML = practice
    .map(
      (s, i) =>
        '<button type="button" data-show="' +
        i +
        '" aria-pressed="' +
        (index === i) +
        '">' +
        (stamps.has(s.id) ? "✓ " : "") +
        (i + 1) +
        ". " +
        s.title +
        "</button>",
    )
    .join("");
  el("brief").innerHTML =
    "<h3>" +
    show.title +
    "</h3><p><b>Your goal.</b> " +
    show.lesson +
    "</p><p>Choose the stage with the most points after every original inspection. If the leaders tie, send them to the jury. You have " +
    show.budget +
    " replies.</p>";
  el("board").innerHTML =
    '<h3>Stage scores</h3><p>Each score starts on the public program. Add points once per original slip.</p><div class="scores">' +
    venues
      .map(
        (v, i) =>
          '<div class="stage-' +
          v +
          '"><span class="crest" aria-hidden="true">' +
          ["✿", "≋", "☾"][i] +
          "</span>" +
          stage[v] +
          "<b>" +
          scores[i] +
          "</b><small>Started at " +
          spec.base[i] +
          "</small></div>",
      )
      .join("") +
    "</div>";
  el("scouts").innerHTML =
    '<h3>Ask the scouts</h3><p>A vote tells you which stage leads on that scout’s own board. A slip names the stage that earned the inspection points.</p><div class="scout-row">' +
    scouts
      .map((name, i) => {
        const t = spec.tickets[spec.owners[i]];
        const replies = mail
          .filter((m) => m.scout === i)
          .map(
            (m) =>
              '<span class="field-slip">' +
              (m.kind === "vote"
                ? "My vote · "
                : t.name + " slip · +" + t.points + " to ") +
              stage[m.value] +
              "</span>",
          )
          .join("");
        return (
          '<div class="scout"><h4>' +
          name +
          "</h4><small>" +
          t.name +
          " inspection</small><p>+" +
          t.points +
          " to one of " +
          t.options.map((v) => stage[v]).join(" / ") +
          '.</p><div class="actions">' +
          button("ask", i + "-vote", "Ask for vote", !canAsk(i, "vote")) +
          button("ask", i + "-slip", "Ask for slip", !canAsk(i, "slip")) +
          "</div>" +
          replies +
          "</div>"
        );
      })
      .join("") +
    "</div>";
  const remaining = show.budget - actions.length,
    missing = scouts.map((_, i) => i).filter((i) => canAsk(i, "vote"));
  el("notebook").innerHTML =
    "<b>" +
    remaining +
    " " +
    (remaining === 1 ? "reply" : "replies") +
    " left · " +
    worlds.length +
    " possible " +
    (worlds.length === 1 ? "assignment" : "assignments") +
    "</b>" +
    (mail.length
      ? "<ul>" +
        mail.map((m) => "<li>" + scoutNote(m, spec) + "</li>").join("") +
        "</ul>"
      : "<p>No messages yet. You can already see the common starting scores.</p>") +
    "<p>Still possible · <strong>" +
    possible.map((v) => stage[v]).join(" / ") +
    "</strong></p>";
  el("worlds").innerHTML =
    "<p>Each line is one example that fits all the public messages.</p><ul>" +
    possible
      .map((v) => {
        const w = worlds.find((x) => x.answer === v);
        return (
          "<li>" +
          w.values
            .map((val, j) => spec.tickets[j].name + " → " + stage[val])
            .join(", ") +
          " ⇒ <b>" +
          stage[v] +
          "</b></li>"
        );
      })
      .join("") +
    "</ul>";
  let note = "";
  if (hint) {
    const best = nextQuestion(spec, worlds);
    note =
      best.source === null
        ? "Every remaining assignment gives the same outcome."
        : "Ask for the " +
          spec.tickets[best.source].name +
          " original. Comparing every possible reply, this route needs at most " +
          best.depth +
          " more " +
          (best.depth === 1 ? "slip" : "slips") +
          " to settle the show.";
  }
  if (!decision) {
    el("choice").innerHTML =
      '<div class="actions">' +
      button(
        "group",
        "votes",
        "Hear all remaining votes",
        !missing.length || missing.length > remaining,
      ) +
      button("guide", "hint", "Ask Koko for a hint") +
      "</div>" +
      (note ? '<p role="status">' + note + "</p>" : "") +
      '<h3>Where will the curtain open?</h3><p>A stage earns a charm when every remaining assignment backs your choice. Hold the curtain if you need more evidence.</p><div class="actions">' +
      choices.map((v) => button("decide", v, stage[v])).join("") +
      "</div>";
  } else {
    const certified = possible.length === 1 && possible[0] === decision,
      correct = decision === show.answer;
    const final = show.sealed.map((value, j) => ({
      kind: "slip",
      source: j,
      value,
    }));
    const result = certified
      ? charms[index] + " earned"
      : decision === "defer"
        ? "Curtain held"
        : correct
          ? "Correct guess · more evidence needed"
          : "The curtain opened on the wrong result";
    const feedback = certified
      ? "Every assignment consistent with your messages agrees."
      : decision === "defer"
        ? possible.length === 1
          ? "The evidence already settled this show."
          : "The messages leave more than one outcome possible."
        : correct
          ? "Another assignment still fitted the same messages."
          : "Compare your messages with the original inspections below.";
    el("choice").innerHTML =
      '<article class="receipt" tabindex="-1"><h3>' +
      result +
      "</h3><p>" +
      feedback +
      "</p><p><b>Festival record.</b> " +
      final
        .map((m) => spec.tickets[m.source].name + " → " + stage[m.value])
        .join(" · ") +
      ". Final scores " +
      scoreBoard(spec, final).join(" / ") +
      " in stage order. Outcome · " +
      stage[show.answer] +
      '.</p></article><div class="actions">' +
      button("restart", "yes", "Rehearse again") +
      (index < practice.length - 1
        ? button("next", "yes", "Next rehearsal →")
        : '<a href="#festival">Run the festival week ↓</a>') +
      "</div>";
  }
}
function fresh(i) {
  index = i;
  actions = [];
  hint = false;
  decision = null;
  el("world-detail").open = false;
  save();
  redraw();
}
el("table").addEventListener("click", (event) => {
  const b = event.target.closest("button");
  if (!b || b.disabled) return;
  const d = b.dataset;
  if ("show" in d) {
    if (Number(d.show) !== index) fresh(Number(d.show));
    return;
  }
  if ("next" in d) {
    fresh(index + 1);
    el("brief").scrollIntoView({ block: "start" });
    return;
  }
  if ("restart" in d) {
    fresh(index);
    el("brief").scrollIntoView({ block: "start" });
    return;
  }
  if ("ask" in d) {
    const [n, kind] = d.ask.split("-"),
      i = Number(n);
    if (canAsk(i, kind)) actions.push({ i, kind });
    hint = false;
  }
  if ("group" in d) {
    const missing = scouts.map((_, i) => i).filter((i) => canAsk(i, "vote"));
    if (actions.length + missing.length <= current().budget)
      missing.forEach((i) => actions.push({ i, kind: "vote" }));
    hint = false;
  }
  if ("guide" in d) hint = true;
  if ("decide" in d && !decision && choices.includes(d.decide)) {
    decision = d.decide;
    const possible = alternatives(compatible(current().spec, messages()));
    if (
      possible.length === 1 &&
      possible[0] === decision &&
      decision === current().answer
    )
      stamps.add(current().id);
  }
  save();
  redraw();
  if (decision) el("choice").querySelector(".receipt").focus();
  else if ("ask" in d) {
    const focus =
      el("scouts").querySelector(
        '[data-ask^="' + d.ask.split("-")[0] + '-"]:enabled',
      ) || el("choice").querySelector("button:enabled");
    focus?.focus({ preventScroll: true });
  } else if ("guide" in d)
    el("choice").querySelector("[data-guide]").focus({ preventScroll: true });
});
function describe(r) {
  const c = r.counts;
  return (
    titles[r.mode] +
    " · limit " +
    r.budget +
    " · " +
    c.certified +
    " proved, " +
    c.wrong +
    " wrong, " +
    c.deferred +
    " held, " +
    c.replies +
    " replies."
  );
}
el("experiment").addEventListener("submit", (event) => {
  event.preventDefault();
  const mode = el("mode").value,
    budget = Number(el("budget").value);
  if (!protocols.includes(mode) || ![0, 1, 2, 3].includes(budget)) return;
  previous = lastReport;
  lastReport = audit(fixtures.audit, mode, budget);
  const r = lastReport,
    c = r.counts;
  const earned =
    mode === "adaptive" &&
    c.certified === fixtures.audit.length &&
    c.replies < audit(fixtures.audit, "ledger", 3).counts.replies;
  if (earned) {
    stamps.add("keeper");
    save();
    el("stamps").textContent = stamps.size + " / 5 charms";
  }
  el("report").innerHTML =
    "<article><h3>" +
    titles[mode] +
    "</h3><p>Limit " +
    budget +
    ' replies per show. “Proved” counts correct decisions supported by every compatible assignment.</p><div class="metrics">' +
    [
      ["right", "right"],
      ["certified", "proved"],
      ["wrong", "wrong"],
      ["deferred", "held"],
      ["replies", "replies"],
    ]
      .map(([k, v]) => "<b>" + c[k] + " " + v + "</b>")
      .join("") +
    "</div>" +
    (earned ? "<p><b>Lantern keeper charm earned.</b></p>" : "") +
    (previous ? "<p>Previous run · " + describe(previous) + "</p>" : "") +
    "<details><summary>Read all eight council records</summary>" +
    r.runs
      .map(
        (run, i) =>
          "<h4>" +
          fixtures.audit[i].title +
          "</h4><p>" +
          run.messages
            .map((m) => scoutNote(m, fixtures.audit[i].spec))
            .join(" · ") +
          (run.messages.length ? "" : "No replies") +
          "</p><p>Chair · " +
          stage[run.decision] +
          ". Festival · " +
          stage[run.answer] +
          ". Evidence allows " +
          run.possible.map((v) => stage[v]).join(" / ") +
          ".</p>",
      )
      .join("") +
    "</details></article>";
  el("download").hidden = false;
  el("download-status").textContent = "";
});
el("download").addEventListener("click", async () => {
  if (!lastReport) return;
  const config = [lastReport.mode, lastReport.budget];
  try {
    const response = await fetch("examples/yoriai_council.py");
    if (!response.ok) throw Error();
    const source = (await response.text())
      .replace(
        "SHOWS = None",
        "SHOWS = json.loads(" +
          JSON.stringify(JSON.stringify(fixtures.audit)) +
          ")",
      )
      .replace("CONFIG = None", "CONFIG = " + JSON.stringify(config));
    if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    downloadUrl = URL.createObjectURL(
      new Blob([source], { type: "text/x-python" }),
    );
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = "yoriai_council.py";
    a.click();
    el("download-status").textContent =
      "Run python3 yoriai_council.py for this experiment. Add --all to compare all 16 settings.";
  } catch {
    el("download-status").textContent =
      "The council program could not be fetched. Try downloading again.";
  }
});
redraw();
