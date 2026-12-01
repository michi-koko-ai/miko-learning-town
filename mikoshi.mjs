import {
  cats,
  shifts,
  replay,
  start,
  step,
  run,
  shortage,
  solutions,
} from "./mikoshi-engine.mjs";

const stage = document.querySelector("#stage"),
  shiftSelect = document.querySelector("#shift"),
  message = document.querySelector("#message");
const key = "miko-mikoshi-guild-v1";
const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
};
let book = read(),
  earned = new Set(
    Array.isArray(book.seals)
      ? book.seals.filter((id) => shifts.some((s) => s.id === id))
      : [],
  );
let shift,
  state,
  history,
  selected = null,
  justStored = true;
const group = (s) => (shifts.indexOf(s) < 3 ? "hall" : "bells");
const initial = () => (location.hash === "#bells" ? "bells" : "hall");
function entry(g) {
  return (
    shifts.find((s) => group(s) === g && s.id === book.active?.[g]) ||
    shifts.find((s) => group(s) === g)
  );
}
function persist() {
  try {
    const latest = read();
    earned = new Set([
      ...earned,
      ...(Array.isArray(latest.seals)
        ? latest.seals.filter((id) => shifts.some((s) => s.id === id))
        : []),
    ]);
    book = {
      seals: [...earned],
      active: { ...latest.active, [group(shift)]: shift.id },
      rounds: { ...latest.rounds, [shift.id]: history },
    };
    localStorage.setItem(key, JSON.stringify(book));
  } catch {
    justStored = false;
    book = {
      ...book,
      seals: [...earned],
      rounds: { ...book.rounds, [shift.id]: history },
      active: { ...book.active, [group(shift)]: shift.id },
    };
  }
}
function open(s) {
  shift = s;
  const restored = replay(s, book.rounds?.[s.id]);
  state = restored.state;
  history = restored.history;
  selected = null;
  shiftSelect.value = s.id;
  message.textContent = "";
  draw();
}
function button(verb, text, attrs = "", cls = "secondary") {
  return (
    '<button type="button" data-move="' +
    verb +
    '" class="' +
    cls +
    '" ' +
    attrs +
    ">" +
    text +
    "</button>"
  );
}
function quoteTable() {
  return (
    '<div class="tablewrap"><table class="quotes"><caption>Worker bids in cat-minutes</caption><thead><tr><th scope="col">Job</th>' +
    cats.map((c) => '<th scope="col">' + c + "</th>").join("") +
    "</tr></thead><tbody>" +
    shift.jobs
      .map(
        (j, i) =>
          '<tr><th scope="row">' +
          j +
          "</th>" +
          shift.bids[i]
            .map((v) => "<td>" + (v === null ? "No bid" : v) + "</td>")
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></div>"
  );
}
function bidding() {
  const chosen = cats
    .map((c, i) =>
      button(
        "pick",
        '<i aria-hidden="true" class="portrait p' +
          i +
          '"></i>' +
          c +
          "<span>Ribbon " +
          (i + 1) +
          "</span>",
        'data-cat="' +
          i +
          '" draggable="true" aria-pressed="' +
          (i === selected) +
          '" aria-label="Pick ' +
          c +
          '’s ribbon"',
        "catpick",
      ),
    )
    .join("");
  const slots = shift.jobs
    .map(
      (j, i) =>
        "<div>" +
        button(
          "tie",
          "<b>" +
            j +
            "</b><small>" +
            (state.picks[i] === null
              ? "Tie a ribbon here"
              : cats[state.picks[i]] + " holds the job") +
            "</small>",
          'data-job="' + i + '"',
          "job",
        ) +
        (state.picks[i] === null
          ? ""
          : button(
              "untie",
              "Untie " + cats[state.picks[i]],
              'data-job="' + i + '"',
            )) +
        "</div>",
    )
    .join("");
  const set = shortage(shift.bids, state.short);
  return (
    quoteTable() +
    '<h4>Tie the award ribbons</h4><p>Pick a cat, then a job. You can also drag a cat’s ribbon onto a job. Untie a ribbon to free its worker.</p><div class="crew">' +
    chosen +
    '</div><div class="ribbons">' +
    slots +
    '</div><div class="actions">' +
    button("award", "Send awards and start the clock", "", "primary") +
    (shift.jobs.length > 1
      ? button("greedy", "Try quickest free cat in job order")
      : "") +
    '</div><details class="shortage" ' +
    (state.short.length || shift.goal === "cover" ? "open" : "") +
    '><summary>Can the crew cover these jobs?</summary><p>Mark jobs that compete for too few qualified workers. Each cat can carry one ribbon.</p><div class="kit-controls">' +
    shift.jobs
      .map((j, i) =>
        button(
          "mark",
          j,
          'data-job="' + i + '" aria-pressed="' + state.short.includes(i) + '"',
        ),
      )
      .join("") +
    "</div><p>" +
    set.needed +
    (set.needed === 1 ? " selected job · " : " selected jobs · ") +
    set.workers.length +
    (set.workers.length === 1 ? " possible worker" : " possible workers") +
    (set.workers.length
      ? " (" + set.workers.map((i) => cats[i]).join(", ") + ")"
      : "") +
    "</p>" +
    button("report", "Send shortage report") +
    "</details>"
  );
}
function race(previous) {
  const r = run(shift, state),
    phase = state.phase;
  const lanes = r.rows
    .map((row) => {
      const arrived = row.actual <= state.time;
      const position = (t) => Math.min(100, Math.round((100 * t) / row.actual));
      return (
        '<div class="lane"><b>' +
        cats[row.cat] +
        '</b><div class="road" role="img" aria-label="' +
        cats[row.cat] +
        (arrived ? " arrived" : " traveling") +
        '"><span class="runner cat' +
        row.cat +
        '" style="left:' +
        position(state.time) +
        '%" data-from="' +
        position(previous ?? state.time) +
        '%" aria-hidden="true">' +
        (row.cat === 2 ? '<i class="portrait p2"></i>' : "") +
        "</span></div></div>"
      );
    })
    .join("");
  const rows = r.rows
    .map(
      (row) =>
        '<tr><th scope="row">' +
        shift.jobs[row.job] +
        "</th><td>" +
        cats[row.cat] +
        "</td><td>" +
        row.quoted +
        "</td><td>" +
        (row.actual <= state.time
          ? "Minute " + row.actual
          : state.time >= row.quoted
            ? "🌧 Bid due · still out"
            : "On the road") +
        "</td></tr>",
    )
    .join("");
  const audit =
    '<form class="ledger" id="ledger"><label>Total labor<input name="work" type="number" min="0" step="1" required></label><label>Last arrival<input name="last" type="number" min="0" step="1" required></label><button class="primary" type="submit">Sign the receipts</button></form>';
  const compare =
    phase === "review"
      ? '<div class="award"><b>Books balanced. Try a different award.</b><p>This run used ' +
        r.work +
        " cat-minutes and finished at minute " +
        r.last +
        ". " +
        shift.clue +
        "</p>" +
        button("retry", "Reopen the bid board", "", "primary") +
        "</div>"
      : "";
  return (
    '<p class="phase">Festival clock · minute ' +
    state.time +
    '</p><div class="lanes">' +
    lanes +
    '</div><div class="tablewrap"><table class="receipts"><caption>Awards and arrivals</caption><thead><tr><th>Job</th><th>Worker</th><th>Bid</th><th>Receipt</th></tr></thead><tbody>' +
    rows +
    "</tbody></table></div>" +
    (phase === "race"
      ? button("tick", "Ring the next clock bell", "", "primary")
      : phase === "audit"
        ? audit
        : compare)
  );
}
function sealed() {
  const shortageProof =
    shift.goal === "cover" ? shortage(shift.bids, state.short) : null;
  const r = shortageProof ? null : run(shift, state);
  const note = shortageProof
    ? "The marked " +
      shortageProof.needed +
      " jobs share only " +
      shortageProof.workers.length +
      " eligible worker" +
      (shortageProof.workers.length === 1 ? "" : "s") +
      ". Request more capacity or schedule another shift."
    : r.rows
        .map((x) => cats[x.cat] + " → " + shift.jobs[x.job].toLowerCase())
        .join(" · ") +
      ". Quoted labor " +
      r.quoted +
      " cat-minutes. Actual labor " +
      r.work +
      ". Last arrival at minute " +
      r.last +
      ".";
  const more = shifts[(shifts.indexOf(shift) + 1) % shifts.length];
  return (
    '<div class="sealed"><h3>✦ ' +
    (earned.size === shifts.length
      ? "Festival ribbon master"
      : "Guild seal earned") +
    "</h3><p>" +
    note +
    "</p><p>Guild passport · " +
    earned.size +
    " / " +
    shifts.length +
    ' seals</p><div class="actions">' +
    button("next", "Open " + more.title.toLowerCase(), "", "primary") +
    button("reset", "Replay this shift") +
    "</div>" +
    (earned.size === shifts.length
      ? '<a href="assets/mikoshi-guild.webp" download="michi-koko-guild-print.webp">Keep the guild print</a>'
      : "") +
    "</div>"
  );
}
function awardTable() {
  const options = solutions(shift.bids);
  if (!options.length) return "";
  const cheapest = Math.min(...options.map((o) => o.work)),
    fastest = Math.min(...options.map((o) => o.last));
  const rows = options
    .map((o) => {
      const flags = [
        o.work === cheapest ? "Lowest labor" : "",
        o.last === fastest ? "Earliest finish" : "",
      ].filter(Boolean);
      const picked = o.order.every((w, j) => state.picks[j] === w);
      return (
        "<tr><td>" +
        o.order.map((w) => cats[w]).join(" → ") +
        (picked ? " <b>(your crew)</b>" : "") +
        "</td><td>" +
        o.work +
        "</td><td>" +
        o.last +
        "</td><td>" +
        flags.join(" · ") +
        "</td></tr>"
      );
    })
    .join("");
  return (
    '<details class="guide award-table"><summary>Compare every feasible crew</summary><p>Worker order follows the job list. These are predictions from the bid board. A receipt records each actual finish.</p><div class="tablewrap"><table class="receipts"><thead><tr><th>Workers in job order</th><th>Total bid</th><th>Last bid</th><th>Best for</th></tr></thead><tbody>' +
    rows +
    "</tbody></table></div></details>"
  );
}
function draw(previous) {
  const phase = state.phase;
  const content =
    phase === "notice"
      ? "<p>The guild needs " +
        shift.jobs.map((j) => j.toLowerCase()).join(", ") +
        ". Posting the notice lets each worker decide which jobs they can take.</p>" +
        button("post", "Post the job notice", "", "primary")
      : phase === "bids"
        ? bidding()
        : phase === "sealed"
          ? sealed()
          : race(previous);
  stage.innerHTML =
    '<p class="phase">Shift ' +
    (shifts.indexOf(shift) + 1) +
    " of " +
    shifts.length +
    " · " +
    {
      notice: "Announcement",
      bids: "Bids and awards",
      race: "Dispatched",
      audit: "Verify receipts",
      review: "Compare awards",
      sealed: "Completed",
    }[phase] +
    '</p><h3 tabindex="-1" id="name">' +
    shift.title +
    '</h3><p class="objective"><b>Your objective</b> ' +
    shift.lesson +
    "</p>" +
    content +
    (phase === "review" || phase === "sealed" ? awardTable() : "");
  if (
    previous !== undefined &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    for (const token of stage.querySelectorAll(".runner"))
      token.animate(
        [{ left: token.dataset.from }, { left: token.style.left }],
        { duration: 480, easing: "ease-out" },
      );
}
function move(action) {
  const old = state,
    ret = step(shift, state, action);
  message.textContent =
    ret.note + (justStored ? "" : " Progress stays in this tab.");
  if (ret.state === state) return;
  state = ret.state;
  history.push(action);
  if (state.phase === "sealed") earned.add(shift.id);
  persist();
  draw(action[0] === "tick" ? old.time : undefined);
  const target =
    old.phase !== state.phase
      ? "#name"
      : action[0] === "tick"
        ? "[data-move=tick]"
        : action[0] === "mark"
          ? '[data-move=mark][data-job="' + action[1] + '"]'
          : action[0] === "tie"
            ? '[data-move=tie][data-job="' + action[1] + '"]'
            : null;
  if (target) stage.querySelector(target)?.focus({ preventScroll: true });
}
function choose(s) {
  const anchor = "#" + group(s);
  const changed = location.hash !== anchor;
  open(s);
  persist();
  if (changed) {
    window.history.replaceState(null, "", anchor);
    window.dispatchEvent(new Event("hashchange"));
  }
}
stage.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-move]");
  if (!b) return;
  const verb = b.dataset.move,
    cat = Number(b.dataset.cat),
    job = Number(b.dataset.job);
  if (verb === "pick") {
    selected = cat;
    draw();
    stage
      .querySelector('[data-move=pick][data-cat="' + cat + '"]')
      .focus({ preventScroll: true });
    message.textContent = cats[cat] + " has a ribbon ready. Choose a job.";
    return;
  }
  if (verb === "tie") {
    if (selected === null) {
      message.textContent = "Pick one cat’s ribbon first.";
      return;
    }
    move(["tie", job, selected]);
    return;
  }
  if (verb === "next") {
    choose(shifts[(shifts.indexOf(shift) + 1) % shifts.length]);
    stage.querySelector("#name").focus();
    return;
  }
  if (verb === "reset") {
    history = [];
    state = start(shift);
    selected = null;
    persist();
    draw();
    message.textContent =
      "Job slips reopened. Your seal stays in the passport.";
    return;
  }
  move(verb === "mark" || verb === "untie" ? [verb, job] : [verb]);
});
stage.addEventListener("submit", (e) => {
  if (e.target.id !== "ledger") return;
  e.preventDefault();
  const data = new FormData(e.target);
  move(["sign", Number(data.get("work")), Number(data.get("last"))]);
});
stage.addEventListener("dragstart", (e) => {
  const t = e.target.closest("[data-move=pick]");
  if (t) {
    selected = Number(t.dataset.cat);
    e.dataTransfer.setData("text/plain", "guild-ribbon-" + selected);
    e.dataTransfer.effectAllowed = "copy";
  }
});
stage.addEventListener("dragover", (e) => {
  if (e.target.closest("[data-move=tie]")) e.preventDefault();
});
stage.addEventListener("drop", (e) => {
  const target = e.target.closest("[data-move=tie]");
  if (!target) return;
  e.preventDefault();
  const m = /^guild-ribbon-([012])$/.exec(e.dataTransfer.getData("text/plain"));
  if (m) move(["tie", Number(target.dataset.job), Number(m[1])]);
});
document.querySelector("#start-shift").addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  e.preventDefault();
  document.querySelector("#dispatch").scrollIntoView();
  shiftSelect.focus({ preventScroll: true });
});
shiftSelect.innerHTML = shifts
  .map((s) => '<option value="' + s.id + '">' + s.title + "</option>")
  .join("");
shiftSelect.addEventListener("change", () =>
  choose(shifts.find((s) => s.id === shiftSelect.value)),
);
window.addEventListener("hashchange", () => {
  if (["#hall", "#bells"].includes(location.hash) && group(shift) !== initial())
    open(entry(initial()));
});
open(entry(initial()));
