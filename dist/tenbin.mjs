import {
  names,
  shifts,
  policies,
  pick,
  score,
  trace,
  run,
  kitchensAt,
  festival,
  record,
} from "./examples/tenbin.mjs";
const el = (id) => document.getElementById(id);
const amount = (n, unit) => n + " " + unit + (n === 1 ? "" : "s");
const key = "miko-tenbin-v1";
const tracks = [
  [
    "One late bell",
    "Route four one-bell orders. Try the old board first. Replay with a notebook that counts Michi’s own dispatches. Watch the last finish time.",
  ],
  [
    "Two couriers",
    "Koko joins Michi. Run the same five orders with private notebooks, then with one shared notebook. Watch what Koko sees on ticket two.",
  ],
  [
    "The steam spirit",
    "The spirit has left long bowls simmering. Deliver every order by the kitchen’s deadline with as little waiting as the queued-work rule. Place the first ticket yourself. Clear both seatings to earn the brass bell.",
  ],
  [
    "My festival",
    "Design your own burst. Run different rules against the same pairs. Export the tickets and actual choices to reproduce your result.",
  ],
];
const criteria = [
  ["board", "private"],
  ["private", "shared"],
  ["morning", "evening"],
];
const hints = {
  board: "Read only the queue counts posted at the last bell.",
  private: "Add requests this courier has already sent to the posted count.",
  shared: "Add both couriers’ dispatches to the posted count.",
  work: "Add the known service time of all queued tickets, including both couriers’ dispatches.",
};
let stamps = {},
  stage = 0,
  seating = "morning";
try {
  const data = JSON.parse(localStorage.getItem(key));
  if (data?.stamps && typeof data.stamps === "object") stamps = data.stamps;
} catch {}
const cleared = (i) => criteria[i]?.every((k) => stamps[i + "-" + k] === true);
const unlocked = (i) => i === 0 || cleared(i - 1);
function storeStamp(id) {
  try {
    const latest = JSON.parse(localStorage.getItem(key));
    Object.assign(stamps, latest?.stamps || {});
  } catch {}
  stamps[id] = true;
  try {
    localStorage.setItem(key, JSON.stringify({ stamps, badge: cleared(2) }));
  } catch {}
}
const element = (tag, content, cls) => {
  const node = document.createElement(tag);
  if (content !== undefined) node.textContent = content;
  if (cls) node.className = cls;
  return node;
};
const action = (caption, fn) => {
  const b = element("button", caption);
  b.type = "button";
  b.addEventListener("click", fn);
  return b;
};
let shift = shifts[0],
  picks = [],
  firstByHand = false,
  serviceBell = 0,
  message = "",
  downloadURL = "";
let custom = festival([1, 4, 2, 1, 3], 17);
function loadShift(i, policy) {
  if (!unlocked(i)) return;
  stage = i;
  if (stage === 2) {
    const original = shifts[2];
    shift =
      seating === "morning"
        ? original
        : {
            name: "The evening steam spirit",
            initial: [
              original.initial[1],
              original.initial[0],
              original.initial[2],
            ],
            jobs: original.jobs.map((j) => ({
              ...j,
              pair: j.pair.map((w) => (w === 2 ? 2 : 1 - w)).reverse(),
            })),
          };
  } else shift = stage === 3 ? custom : shifts[stage];
  picks = [];
  serviceBell = 0;
  firstByHand = false;
  message = "";
  const allowed =
    stage === 0
      ? ["board", "private"]
      : stage === 1
        ? ["private", "shared"]
        : Object.keys(policies);
  el("rule").replaceChildren(...allowed.map((k) => new Option(policies[k], k)));
  el("rule").value = allowed.includes(policy) ? policy : allowed[0];
  render();
}
function dispatch(worker, manual) {
  if (picks.length >= shift.jobs.length) return;
  if (!picks.length) firstByHand = manual;
  picks.push(worker);
  const r = trace(shift, picks).receipts.at(-1);
  message =
    "Ticket " +
    r.ticket +
    " → " +
    names[worker] +
    ". It waits " +
    amount(r.wait, "bell") +
    " and finishes at bell " +
    r.finish +
    ".";
  if (picks.length === shift.jobs.length) finish();
  render();
  if (picks.length === shift.jobs.length)
    el("result-title").focus({ preventScroll: true });
  else if (manual)
    el("picks").querySelector("button")?.focus({ preventScroll: true });
}
function finish() {
  const rule = el("rule").value,
    result = trace(shift, picks);
  if (stage < 2) {
    const fixed = run(shift, rule);
    if (picks.every((w, i) => w === fixed.picks[i])) {
      storeStamp(stage + "-" + rule);
      message +=
        " You traced the " +
        policies[rule].toLowerCase() +
        " rule for the whole burst.";
    } else
      message +=
        " This was a hand-routed burst. Replay and follow the selected rule on every ticket to stamp its comparison.";
  } else if (stage === 2) {
    const target = run(shift, "work");
    if (
      firstByHand &&
      result.lastBell <= target.lastBell &&
      result.waiting <= target.waiting
    ) {
      storeStamp("2-" + seating);
      message +=
        " The spirit served its last guest in time. " +
        (cleared(2)
          ? "You earned the brass kitchen bell!"
          : "Open the evening seating for a fresh pair order.");
    } else message += " Recheck the first pair’s waiting work and try again.";
  }
}
function render() {
  if (downloadURL) {
    URL.revokeObjectURL(downloadURL);
    downloadURL = "";
  }
  const result = trace(shift, picks),
    done = picks.length === shift.jobs.length;
  const ticket = shift.jobs[picks.length],
    policy = el("rule").value;
  el("level").textContent =
    tracks[stage][0] + (stage === 2 ? " · " + seating : "");
  el("aim").textContent = tracks[stage][1];
  el("reward").textContent = cleared(2)
    ? "Brass kitchen bell earned"
    : criteria.filter((_, i) => cleared(i)).length + " of 3 shifts cleared";
  el("chapters").replaceChildren(
    ...tracks.map(([title], i) => {
      const b = action(title, () => {
        loadShift(i);
        el("level").focus();
      });
      b.disabled = !unlocked(i);
      if (i === stage) b.setAttribute("aria-current", "step");
      return b;
    }),
  );
  if (stage === 2 && cleared(2))
    el("chapters").append(
      action(
        seating === "morning"
          ? "Replay evening seating"
          : "Replay morning seating",
        () => {
          seating = seating === "morning" ? "evening" : "morning";
          loadShift(2, "work");
        },
      ),
    );
  el("workshop").hidden = stage !== 3;
  el("ticket").textContent = done
    ? "All tickets routed"
    : "Ticket " + (picks.length + 1) + " of " + shift.jobs.length;
  const target = stage === 2 ? run(shift, "work") : null;
  el("slip").textContent = done
    ? "Read the receipts below or replay the same draw."
    : (ticket.clerk ? "Koko" : "Michi") +
      " carries " +
      ticket.cost +
      " bell" +
      (ticket.cost === 1 ? "" : "s") +
      " of work. Pick " +
      ticket.pair.map((i) => names[i]).join(" or ") +
      "." +
      (target
        ? " Last finish ≤ " +
          target.lastBell +
          " bells. Total waiting ≤ " +
          target.waiting +
          "."
        : "");
  el("rule").disabled = picks.length > 0;
  el("rule-note").textContent =
    hints[policy] + " Ties go to the first kitchen on the ticket.";
  const scores = done ? null : score(shift, picks, policy);
  el("picks").replaceChildren(
    ...(done
      ? []
      : ticket.pair.map((i) =>
          action(
            names[i] +
              " · rule sees " +
              amount(scores[i], policy === "work" ? "bell" : "ticket"),
            () => dispatch(i, true),
          ),
        )),
  );
  el("auto").hidden = done;
  el("auto").disabled = stage === 2 && !picks.length;
  el("service").hidden = !done;
  el("advance").disabled = serviceBell >= result.lastBell;
  el("rewind").disabled = serviceBell === 0;
  el("clock").textContent =
    serviceBell === result.lastBell && done
      ? "Bell " + serviceBell + " · every kitchen is clear."
      : "Bell " + serviceBell + " of " + result.lastBell;
  el("queues").replaceChildren(
    ...kitchensAt(result.queues, serviceBell).map((q, i) => {
      const available = ticket?.pair.includes(i);
      const row = element(available ? "button" : "div", undefined, "window"),
        line = element("span", undefined, "queue");
      if (available) {
        row.type = "button";
        row.setAttribute(
          "aria-label",
          "Send ticket " + (picks.length + 1) + " to " + names[i],
        );
        row.addEventListener("click", () => dispatch(i, true));
      }
      if (picks.at(-1) === i && !serviceBell) row.classList.add("received");
      row.append(
        element(
          "b",
          names[i] +
            " · " +
            amount(q.length, "ticket") +
            " · " +
            amount(
              q.reduce((a, b) => a + b, 0),
              "bell",
            ) +
            " of work",
        ),
        line,
      );
      if (!q.length) line.append(element("span", "Ready", "empty"));
      else
        for (const cost of q) line.append(element("span", String(cost), "bun"));
      return row;
    }),
  );
  el("receipt").textContent = message;
  const pane = el("result");
  pane.replaceChildren();
  if (done) {
    const h = element(
      "h3",
      "Last finish at bell " +
        result.lastBell +
        " · " +
        result.waiting +
        " bells of total waiting",
    );
    h.id = "result-title";
    h.tabIndex = -1;
    pane.append(
      h,
      element(
        "p",
        "Total waiting adds the time before service for each new ticket. Last finish includes work already cooking.",
      ),
    );
    const table = element("table"),
      head = table.createTHead().insertRow();
    for (const title of ["Ticket", "Kitchen", "Wait", "Finish"])
      head.append(element("th", title));
    const body = table.createTBody();
    for (const r of result.receipts) {
      const row = body.insertRow();
      for (const v of [r.ticket, names[r.worker], r.wait, r.finish])
        row.insertCell().textContent = v;
    }
    pane.append(table);
    if (stage < 2) {
      const missing = criteria[stage].find(
        (k) => stamps[stage + "-" + k] !== true,
      );
      if (missing)
        pane.append(
          action("Try " + policies[missing] + " on this burst", () =>
            loadShift(stage, missing),
          ),
        );
    }
    if (stage === 3) {
      const file = new Blob([JSON.stringify(record(shift, picks), null, 2)], {
        type: "application/json",
      });
      downloadURL = URL.createObjectURL(file);
      const link = element("a", "Download my dispatch receipts");
      link.href = downloadURL;
      link.download = "tenbin-festival.json";
      pane.append(
        link,
        element(
          "p",
          "Run node tenbin.mjs --replay tenbin-festival.json beside the downloaded simulator.",
        ),
      );
    }
  }
  el("again").textContent = "Replay this burst";
  const evening = stage === 2 && stamps["2-morning"] && !stamps["2-evening"];
  el("next").hidden = stage === 3 || (!evening && !cleared(stage));
  el("next").textContent = evening
    ? "Face the evening spirit →"
    : stage === 2
      ? "Open my festival →"
      : "Open next shift →";
}
el("advance").onclick = () => {
  serviceBell++;
  render();
  if (el("advance").disabled) el("rewind").focus({ preventScroll: true });
};
el("rewind").onclick = () => {
  serviceBell = 0;
  render();
  el("advance").focus({ preventScroll: true });
};
el("rule").onchange = render;
el("auto").onclick = () =>
  dispatch(pick(shift, picks, el("rule").value), false);
el("again").onclick = () => loadShift(stage, el("rule").value);
el("next").onclick = () => {
  if (stage === 2 && !cleared(2)) {
    seating = "evening";
    loadShift(2, "work");
  } else loadShift(stage + 1);
  el("level").focus();
};
el("workshop").onsubmit = (e) => {
  e.preventDefault();
  try {
    custom = festival(
      el("costs")
        .value.split(",")
        .map((v) => Number(v.trim())),
      Number(el("seed").value),
    );
    el("form-error").textContent = "";
    loadShift(3, el("rule").value);
  } catch (error) {
    el("form-error").textContent = error.message;
  }
};
const resume = [0, 1, 2].find((i) => !cleared(i)) ?? 3;
if (resume === 2 && stamps["2-morning"]) seating = "evening";
const nextRule =
  resume < 2 ? criteria[resume].find((k) => !stamps[resume + "-" + k]) : "work";
loadShift(resume, nextRule);
