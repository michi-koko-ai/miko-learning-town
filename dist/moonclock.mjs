import {
  dispatch,
  firstShift,
  platformBeats,
  move,
  restore,
} from "./examples/moonclock.mjs";
const key = "miko-moonclock-v1",
  badge = key + "/watch";
const clockName = { bell: "Festival bell", reply: "Reply bell" };
const button = (a, label, v = "", extra = "") =>
  `<button type="button" data-post="${a}" data-value="${v}" ${extra}>${label}</button>`;
const beats = (n) => n + (n === 1 ? " beat" : " beats");
const pressed = (on) => `aria-pressed="${on}"`;
const options = (start, end, selected) =>
  Array.from(
    { length: end - start + 1 },
    (_, i) =>
      `<option${start + i === selected ? " selected" : ""}>${start + i}</option>`,
  ).join("");
function tally(clock, rest, interval = 2) {
  const { rows, sorted, rank, p90 } = dispatch({ clock, rest, interval });
  return `<article class="post-tally"><b>${clockName[clock]}</b><strong>${beats(p90)}</strong><span>p90 · ticket ${rank} of ${rows.length} in sorted order</span><details><summary>See the sorted response times</summary><ol class="post-values">${sorted.map((v, i) => `<li${i === rank - 1 ? ' aria-current="true"' : ""}>${v}</li>`).join("")}</ol></details></article>`;
}
function counterScene(beat, rows, rest, signal = "") {
  const queue = rows.filter((r) => r.arrival <= beat && r.begin > beat);
  const worker = rows.find((r) => r.begin <= beat && r.finish > beat);
  const closed = beat >= 4 && beat < 4 + rest;
  return `<div class="post-scene" role="group" aria-label="Mail platform at beat ${beat}"><div class="post-clock">◷ Beat ${beat}</div>${signal}<div class="post-cast" aria-hidden="true"><i></i><i></i></div><div class="post-desk"><b>${closed ? "Stamp asleep" : worker ? "Stamping a ticket" : "Stamp ready"}</b><span>${queue.length} waiting · ${rows.filter((r) => r.finish <= beat).length} delivered</span></div></div>
 <div class="post-queue" aria-label="Guests waiting"><strong>Test queue</strong>${queue.length ? queue.map((r) => `<span>✉ ${r.arrival}</span>`).join("") : "<span>No waiting tickets</span>"}</div>`;
}
function platform(s) {
  const final = s.phase === "manifest",
    t = final ? 8 : platformBeats[s.choices.length];
  const incoming = t % 2 === 0;
  const signal = final
    ? ""
    : '<div class="post-signal"><span aria-hidden="true">' +
      (incoming ? "✉" : "♩") +
      "</span>" +
      (incoming ? "Ferry bell · new courier" : "Quiet beat · no new courier") +
      "</div>";
  const { rows } = firstShift(s.choices);
  return (
    counterScene(t, rows, 8, signal) +
    `<p>Five independent couriers reach Michi on beats <b>0, 2, 4, 6 and 8</b>. A soot sprite puts the stamp to sleep from beat 4 until beat 12. Punch one test ticket per new courier. A guest already waiting keeps the same ticket.</p>
 <ol class="post-bells" aria-label="Festival manifest">${platformBeats.map((b, i) => `<li ${!final && b === t ? 'aria-current="step"' : ""}><strong>${b}</strong>${s.choices[i] === "ring" ? "✉ Filed" : s.choices[i] === "hold" ? "Passed" : "·"}</li>`).join("")}</ol>` +
    (final
      ? `<h3>${rows.length} test tickets for 5 real arrivals</h3><div class="post-actions">${button("file", "Seal this manifest")}${button("reset", "Replay the five bells")}</div>`
      : `<div class="post-actions">${button("ring", "Punch an arrival ticket")}${button("hold", "Let this beat pass")}</div>`)
  );
}
function punchboard(s) {
  const ticks = [4, 6, 8, 10, 12, 14];
  const row = (clock) => {
    const arrived = new Set(dispatch({ clock }).rows.map((r) => r.arrival));
    return (
      '<tr><th scope="row">' +
      clockName[clock] +
      "</th>" +
      ticks
        .map((t) => {
          const filed = arrived.has(t);
          return (
            "<td>" +
            button(
              "ticket",
              filed ? "✉" : "·",
              clock + "/" + t,
              pressed(s.beat === t && s.clock === clock) +
                ' aria-label="' +
                clockName[clock] +
                ", beat " +
                t +
                ", " +
                (filed ? "ticket issued" : "no ticket") +
                '"',
            ) +
            "</td>"
          );
        })
        .join("") +
      "</tr>"
    );
  };
  return (
    '<table class="post-board"><caption>Tap a square to inspect its receipt. An envelope marks an arrival.</caption><thead><tr><th scope="col">Beat</th>' +
    ticks.map((t) => '<th scope="col">' + t + "</th>").join("") +
    "</tr></thead><tbody>" +
    row("bell") +
    row("reply") +
    "</tbody></table>"
  );
}
function clocks(s) {
  const { rows } = dispatch({ clock: s.clock }),
    r = rows.find((row) => row.arrival === s.beat);
  const stamps = r
    ? `<ol class="post-flow"><li><small>Arrival</small><b>${r.arrival}</b></li><li><small>Stamp starts</small><b>${r.begin}</b></li><li><small>Delivered</small><b>${r.finish}</b></li></ol>`
    : `<p class="post-slip">The ${clockName[s.clock].toLowerCase()} issued no ticket at beat ${s.beat}.</p>`;
  return (
    `<p>Inspect beat <b>8</b> under each clock. The festival bell uses an <b>open workload</b>. It sends a delivery every two beats. The reply bell uses a <b>closed workload</b>. It waits for each delivery, rests one beat, then sends the next.</p>
 ${punchboard(s)}<div class="post-actions">${Object.entries(clockName)
   .map(([k, v]) => button("clock", v, k, pressed(k === s.clock)))
   .join("")}</div>
 <label class="post-select">Inspect a beat <select data-post-select="inspect">${options(0, 39, s.beat)}</select></label>` +
    counterScene(s.beat, rows, 8) +
    stamps +
    `<h3>What can you file for the courier due at beat 8?</h3><div class="post-actions">${button("pin", "One beat", "1")}${button("pin", "Seven beats", "7")}${button("pin", "No ticket was issued", "absent")}</div>
 <p><b>Pinned receipts</b> · ${s.pins.length ? s.pins.map((id) => clockName[id] + (id === "bell" ? " — 7 beats" : " — no request")).join(" / ") : "Your envelope is empty."}</p>`
  );
}
function repair(s) {
  const selected = s.records.includes(s.rest);
  return (
    `<p>Twenty independent agent jobs arrive during a 40-beat shift. Koko promises a <b>p90 of at most three beats</b>. Find the longest rest Michi can give the stamp. Rehearse that setting and the next longer one to prove the boundary.</p>
 <p class="post-slip"><b>How to read p90</b> Sort every ticket by delivery time minus arrival time. Count up to 90% of the tickets and round the rank up. With 20 tickets, read the 18th.</p>
 <label class="post-select">Stamp rests from beat 4 for <select data-post-select="rest">${options(0, 10, s.rest)}</select> beats</label>
 <div class="post-actions">${button("measure", "Rehearse both clocks")}${button("award", "Claim the pocket watch")}</div>` +
    (selected
      ? `<div class="post-tallies">${tally("bell", s.rest)}${tally("reply", s.rest)}</div>`
      : "<p>Run this setting to see both sets of tickets.</p>") +
    `<table><caption>Filed rehearsals</caption><thead><tr><th>Rest</th><th>Festival p90</th><th>Reply p90</th></tr></thead><tbody>${
      [...s.records]
        .sort((a, b) => a - b)
        .map(
          (n) =>
            `<tr><th>${n}</th><td>${dispatch({ rest: n }).p90}</td><td>${dispatch({ clock: "reply", rest: n }).p90}</td></tr>`,
        )
        .join("") || '<tr><td colspan="3">No rehearsals filed yet.</td></tr>'
    }</tbody></table>`
  );
}
function free(s, interval) {
  return (
    `<p>Koko clips the <b>Moonclock Pocket Watch</b> to your passport. Try spacing the arrivals farther apart. Which queue has time to empty before the next guest?</p>
 <label class="post-select">Festival interval <select data-post-select="interval">${options(1, 8, interval)}</select> beats</label>
 <label class="post-select">Stamp rest <select data-post-select="rest">${options(0, 10, s.rest)}</select> beats</label>
 <p>The reply bell thinks for ${beats(interval - 1)} after each delivery. With an awake stamp, both clocks have the same pace.</p><div class="post-tallies">${tally("bell", s.rest, interval)}${tally("reply", s.rest, interval)}</div>
 <details><summary>Read the festival manifest</summary><table><thead><tr><th>Arrive</th><th>Start</th><th>Finish</th><th>Elapsed</th></tr></thead><tbody>${dispatch(
   { rest: s.rest, interval },
 )
   .rows.map(
     (r) =>
       `<tr><td>${r.arrival}</td><td>${r.begin}</td><td>${r.finish}</td><td>${r.latency}</td></tr>`,
   )
   .join("")}</tbody></table></details>` +
    button("replay", "Play the three shifts again")
  );
}
function openPost(root, chime) {
  let log = [],
    interval = 2,
    status = "";
  try {
    const data = JSON.parse(localStorage.getItem(key));
    log = Array.isArray(data?.log) ? data.log : [];
    if (
      Number.isInteger(data?.interval) &&
      data.interval >= 1 &&
      data.interval <= 8
    )
      interval = data.interval;
  } catch {}
  let s = restore(log);
  const route = new URLSearchParams(location.search).get("study");
  const back = window.SchoolGuides?.routes[route]?.labs?.includes(
    "midway.html#moonclock",
  )
    ? route
    : "route-11";
  root.innerHTML = `<article class="moon-post"><header><p>Moonlight Midway · Night mail</p><h1>The Moonclock Mail Train</h1><p>Can a sleeping stamp hide a long queue? Michi and Koko keep two clocks at the same station. Help them find whose wait disappeared.</p></header><ol class="post-shifts" aria-label="Station shifts"></ol><section class="post-work"><h2 id="post-title" tabindex="-1"></h2><div id="post-game"></div><p id="post-status" role="status" aria-live="polite" tabindex="-1"></p></section>
 <details class="post-how"><summary>Trace one agent job</summary><ol><li>A ferry timetable schedules a new agent run every two beats.</li><li>The harness admits each independent job and records its arrival.</li><li>One tool worker takes the oldest waiting request. A service stamp takes one beat.</li><li>The runtime records delivery. Arrival to delivery includes the queue.</li></ol><p>When one agent needs the previous tool result to choose its next call, a reply-paced test models that dependency. Scheduled jobs from independent users need their own arrival clock.</p></details>
 <footer><a href="#midway">Midway booths</a><a href="school.html#unit/${back}">Return to study unit</a><a href="field-note-128.html">Field letter and readings</a><a download href="examples/moonclock.mjs">Download the timetable</a></footer></article>`;
  const at = (id) => root.querySelector("#" + id);
  const phases = [
    "Take the night mail",
    "Find the missing wait",
    "Repair the timetable",
  ];
  function render(focus) {
    const i = ["platform", "manifest"].includes(s.phase)
      ? 0
      : ["receipts", "purpose"].includes(s.phase)
        ? 1
        : 2;
    root.querySelector(".post-shifts").innerHTML = phases
      .map(
        (name, j) =>
          `<li ${j === i ? 'aria-current="step"' : ""}>${j < i || s.phase === "free" ? "★" : "◇"} ${name}</li>`,
      )
      .join("");
    at("post-title").textContent =
      s.phase === "free" ? "The clockmaker’s bench" : phases[i];
    at("post-game").innerHTML =
      i === 0
        ? platform(s)
        : s.phase === "receipts"
          ? clocks(s)
          : s.phase === "purpose"
            ? `<p class="post-slip"><b>Coordinated omission</b> · The reply-paced test stopped sending while the stamp slept. It missed guests who would have arrived independently, so their delays never entered its report.</p><h3>Choose a clock for one investigating agent</h3><p>Michi reads a parcel record. The keeper named in that result determines which desk she can call next. Which clock should represent this run?</p><div class="post-actions">${button("purpose", "Festival bell", "bell")}${button("purpose", "Reply bell", "reply")}</div>`
            : s.phase === "repair"
              ? repair(s)
              : free(s, interval);
    at("post-status").textContent = status;
    if (focus)
      (root.querySelector(focus) || at("post-status")).focus({
        preventScroll: !["#post-title", "#post-status"].includes(focus),
      });
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ log, interval }));
      if (s.phase === "free") localStorage.setItem(badge, "true");
    } catch {
      status +=
        " Progress lasts for this visit while browser storage is unavailable.";
    }
  }
  function apply(action, value, focus) {
    const old = s;
    if (action === "replay" && s.phase === "free") {
      log = [];
      s = restore(log);
      status = "Michi rewound the station clock.";
    } else if (action === "interval" && s.phase === "free") {
      interval = value;
      status = "Both timetables now use the new interval.";
    } else {
      const result = move(s, action, value);
      s = result.state;
      status = result.message;
      if (s !== old) log.push([action, value]);
    }
    if (s !== old && (action === "ring" || s.phase !== old.phase))
      chime(s.phase === "free" ? 3 : action === "ring" ? 0 : 2);
    save();
    render(old.phase !== s.phase ? "#post-title" : focus);
  }
  const click = (e) => {
    const b = e.target.closest("[data-post]");
    if (b)
      apply(
        b.dataset.post,
        b.dataset.value,
        `[data-post="${b.dataset.post}"][data-value="${b.dataset.value}"]`,
      );
  };
  const change = (e) => {
    const select = e.target.closest("[data-post-select]");
    if (select)
      apply(
        select.dataset.postSelect,
        Number(select.value),
        `[data-post-select="${select.dataset.postSelect}"]`,
      );
  };
  root.addEventListener("click", click);
  root.addEventListener("change", change);
  render();
  return () => {
    root.removeEventListener("click", click);
    root.removeEventListener("change", change);
  };
}

export { openPost };
