import {
  fields,
  shifts,
  schema,
  discover,
  testPlate,
  createRun,
  act,
} from "./examples/nafuda-piers.mjs";
const $ = (id) => document.getElementById(id),
  prefix = "miko-nafuda-v1/",
  cache = new Map();
function read(key, fallback) {
  if (cache.has(key)) return cache.get(key);
  try {
    const v = localStorage.getItem(prefix + key);
    return v === null ? fallback : JSON.parse(v);
  } catch {
    return fallback;
  }
}
function write(key, value) {
  cache.set(key, value);
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
  } catch {}
}
const allowed = (v) =>
  Array.isArray(v) ? fields.filter((f) => v.includes(f)) : [];
const initial = allowed(read("plate", [])),
  qualified = (p) => testPlate(p).every((t) => t.usable);
let plate = initial,
  practice = false,
  stage = "workshop",
  index = 0;
let run = null,
  draft = [],
  labTest = null,
  feedback = "";
const completed = new Map();
function replay(i, commands) {
  let s = createRun(i, plate);
  if (Array.isArray(commands))
    for (const command of commands)
      if (typeof command === "string") s = act(s, command).state;
  return s;
}
if (qualified(initial)) {
  for (let i = 0; i < shifts.length; i++) {
    const cmds = read("ticket/" + i, null);
    if (Array.isArray(cmds) && replay(i, cmds).done) completed.set(i, cmds);
  }
  const pending = shifts.findIndex((_, i) => !completed.has(i));
  if (pending === -1) {
    stage = "album";
    write("stamp", true);
  } else startGuest(pending);
} else plate = allowed(read("draft-plate", []));
function startGuest(i) {
  index = i;
  stage = "guest";
  const stored = practice ? [] : read("draft/" + i, []);
  draft = Array.isArray(stored)
    ? stored.filter((c) => typeof c === "string")
    : [];
  run = replay(i, draft);
  feedback = "";
}
function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function btn(text, key, action, cls) {
  const b = el("button", text, cls);
  b.type = "button";
  b.dataset.booth = key;
  b.onclick = action;
  return b;
}
function link(label, href, cls) {
  const a = el("a", label, cls);
  a.href = href;
  return a;
}
function table(rows, interactive = false) {
  const wrap = el("div", undefined, "board");
  for (const r of rows) {
    const card = el("div", undefined, "plate");
    card.append(el("b", r.name));
    if (r.landmark) card.append(el("span", "Beside the " + r.landmark));
    if (r.pier_id) card.append(el("span", "ID · " + r.pier_id));
    if (r.paint) card.append(el("span", "Paint · " + r.paint));
    if (interactive)
      card.append(
        btn("Read " + r.pier_id, "read:" + r.pier_id, () =>
          play("read:" + r.pier_id),
        ),
      );
    wrap.append(card);
  }
  return wrap;
}
function disclosure(label, node, open = false) {
  const d = el("details");
  d.open = open;
  d.append(el("summary", label), node);
  return d;
}
function json(v) {
  return el("pre", JSON.stringify(v, null, 2));
}
const labels = {
  pier_id: "Stamp the stable ID",
  landmark: "Stamp the landmark",
  paint: "Stamp the paint color",
};
function update(focus) {
  const open = [...$("work").querySelectorAll("details[open]")].map(
    (n) => n.querySelector("summary").textContent,
  );
  $("work").replaceChildren();
  const phase = stage === "workshop" ? 0 : stage === "guest" ? 1 : 2;
  [...document.querySelector(".trail").children].forEach((li, i) => {
    if (phase === i) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
  $("stage").textContent =
    (practice ? "Practice · " : "") +
    [
      "Michi’s carving bench",
      "Koko’s timetable window",
      "Passenger stamp book",
    ][phase];
  $("stamp").textContent =
    stage === "album"
      ? "Wharfkeeper stamp"
      : stage === "workshop"
        ? "Plate workshop"
        : "Passenger " + (index + 1) + " / " + shifts.length;
  if (stage === "workshop") workshop();
  else if (stage === "guest") guest();
  else album();
  $("feedback").textContent = feedback;
  for (const d of $("work").querySelectorAll("details"))
    if (open.includes(d.querySelector("summary").textContent)) d.open = true;
  if (focus === "title") $("station-title").focus({ preventScroll: true });
  else if (focus)
    [...$("work").querySelectorAll("button")]
      .find((b) => b.dataset.booth === focus)
      ?.focus({ preventScroll: true });
}
function workshop() {
  $("station-title").textContent = "Carve a useful search result";
  const panel = el("div", undefined, "panel"),
    tickets = el("div", undefined, "ticket"),
    layout = el("div", undefined, "layout");
  panel.append(
    el("h3", "Choose the markings"),
    el(
      "p",
      "Both wooden plates say Sakura Pier. Add markings so the passenger can identify one dock and Koko can call its timetable.",
    ),
  );
  const bank = el("div", undefined, "ink");
  for (const f of fields) {
    const b = btn(labels[f], f, () => {
      plate = plate.includes(f) ? plate.filter((x) => x !== f) : [...plate, f];
      if (!practice) write("draft-plate", plate);
      labTest = null;
      feedback = "";
      update(f);
    });
    b.setAttribute("aria-pressed", String(plate.includes(f)));
    bank.append(b);
  }
  panel.append(
    bank,
    btn(
      "Test the plates on both docks",
      "test",
      () => {
        labTest = testPlate(plate);
        const n = labTest.filter((t) => t.usable).length;
        feedback =
          n === 4
            ? "Both orders worked in either row order. The counter is ready."
            : !labTest[0].found
              ? "The passenger cannot pick a dock by landmark from these plates."
              : "The passenger can point to the dock. The timetable still needs its stable ID.";
        update(n === 4 ? "open" : "test");
      },
      "solid",
    ),
  );
  if (labTest) {
    const results = el("ul", undefined, "outcomes");
    for (const t of labTest)
      results.append(
        el(
          "li",
          (t.reverse ? "Pond listed first" : "Bakery listed first") +
            " · " +
            t.landmark +
            " → " +
            (t.usable
              ? t.pier_id
              : !t.found
                ? "no landmark match"
                : "missing timetable ID"),
        ),
      );
    panel.append(results);
    if (labTest.every((t) => t.usable))
      panel.append(
        btn(
          "Open the timetable window",
          "open",
          () => {
            if (!practice) write("plate", plate);
            startGuest(0);
            update("title");
          },
          "solid",
        ),
      );
  }
  const rows = discover("Sakura Pier", plate);
  tickets.append(
    el("h3", "Freshly printed plates"),
    table(rows),
    disclosure("See the returned JSON", json(rows)),
  );
  layout.append(panel, tickets);
  $("work").append(layout);
}
function play(action) {
  const before = run,
    res = act(run, action);
  run = res.state;
  feedback = res.text;
  if (run !== before) {
    draft.push(action);
    if (!practice) write("draft/" + index, draft);
    if (run.done) {
      completed.set(index, [...draft]);
      if (!practice) {
        write("ticket/" + index, draft);
        if (completed.size === shifts.length) write("stamp", true);
      }
    }
  }
  update(run.done ? "next" : action);
}
function guest() {
  const g = shifts[index];
  $("station-title").textContent = g.guest + "’s ferry ticket";
  const panel = el("div", undefined, "panel"),
    bench = el("div", undefined, "ticket"),
    layout = el("div", undefined, "layout");
  panel.append(
    el("p", "“" + g.query + "”", "prompt"),
    el(
      "p",
      "Passenger’s landmark · " +
        (g.given || run.asked ? g.landmark : "not yet known"),
    ),
  );
  if (!run.done) {
    const b = el("div", undefined, "actions");
    b.append(
      btn("Find Sakura Piers", "search", () => play("search")),
      btn("Ask which landmark", "ask", () => play("ask")),
    );
    panel.append(b);
  }
  if (run.found)
    panel.append(table(discover("Sakura Pier", plate, g.reverse), !run.done));
  else panel.append(el("p", "Michi can search the dock register by name."));
  bench.append(
    el("h3", "Timetable press"),
    el(
      "p",
      "Live timetable reads " +
        run.reads +
        " · Envelopes rejected before execution " +
        run.rejected,
    ),
  );
  if (!run.done) {
    const tools = el("div", undefined, "actions");
    tools.append(
      btn("Send without an ID", "missing", () => play("missing")),
      btn("Use the name as the ID", "name", () => play("name")),
    );
    bench.append(
      disclosure("Try two broken calls", tools),
      disclosure("Inspect the input schema", json(schema)),
    );
  }
  if (run.receipt) {
    const { args, result } = run.receipt;
    bench.append(
      el(
        "p",
        "Latest result · " +
          result.status +
          (result.time ? " · " + result.time : ""),
        "prompt",
      ),
      disclosure("See the actual arguments and result", json({ args, result })),
    );
  }
  if (run.done) {
    bench.append(
      el("p", "✦ " + g.guest + " stamped this ticket."),
      btn(
        index === shifts.length - 1
          ? "Open my stamp book"
          : "Welcome the next passenger",
        "next",
        () => {
          if (index === shifts.length - 1) {
            stage = "album";
            feedback = "";
          } else startGuest(index + 1);
          update("title");
        },
        "solid",
      ),
    );
  } else {
    const tell = el("div", undefined, "actions");
    tell.append(
      btn("Announce this time", "announce", () => play("announce"), "solid"),
      btn("Report this pier suspended", "closed", () => play("closed")),
    );
    bench.append(tell);
  }
  layout.append(panel, bench);
  $("work").append(layout);
  if (run.history.length) {
    const log = el("ol", undefined, "case-log");
    for (const e of run.history) {
      const li = el("li", e.text);
      li.value = e.n;
      log.append(li);
    }
    $("work").append(disclosure("Read Koko’s last 18 events", log));
  }
}
function album() {
  $("station-title").textContent = "Wharfkeeper stamp earned";
  const traces = shifts.map((_, i) => replay(i, completed.get(i)));
  const list = el("ol", undefined, "outcomes");
  for (const t of traces) {
    const g = shifts[t.index],
      r = t.receipt.result;
    list.append(
      el(
        "li",
        g.guest +
          " · " +
          g.landmark +
          " · " +
          r.pier_id +
          " · " +
          (r.time || "service suspended") +
          " · " +
          t.reads +
          " timetable " +
          (t.reads === 1 ? "read" : "reads") +
          (t.asked ? " · passenger clarified" : ""),
      ),
    );
  }
  const more = el("div", undefined, "actions");
  const onward = window.SchoolBrief?.courseStep("index.html#play/q05");
  if (onward) more.append(link(onward.label, onward.href, "next"));
  else
    more.append(
      link("Visit Clockwork Tool Theater", "midway.html#theater/1", "next"),
    );
  more.append(
    btn("Save the tool traces", "export", () => {
      const url = URL.createObjectURL(
        new Blob(
          [
            JSON.stringify(
              { version: 1, plate, schema, trials: testPlate(plate), traces },
              null,
              2,
            ),
          ],
          { type: "application/json" },
        ),
      );
      const a = link("Download", url);
      a.download = "nafuda-pier-traces.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }),
    btn("Try a different plate", "practice", () => {
      practice = true;
      plate = [];
      completed.clear();
      stage = "workshop";
      labTest = null;
      feedback = "Your wharf stamp is saved. Try another design.";
      update("title");
    }),
  );
  $("work").append(
    el(
      "p",
      "You built the search result, checked the passenger’s meaning, and used the timetable receipt to report the actual service.",
    ),
    list,
    more,
  );
}
$("enter").onclick = () => {
  $("counter").scrollIntoView({ block: "start" });
  $("station-title").focus({ preventScroll: true });
};
update();
