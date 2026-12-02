import {
  orders,
  stops,
  links,
  names,
  initial,
  actions,
  step,
  plan,
  ghost,
  delivered,
  replay,
  describe,
  label,
  asProblem,
  validate,
} from "./examples/onigiri.mjs";
const el = (id) => document.getElementById(id);
function node(tag, txt) {
  const n = document.createElement(tag);
  if (txt !== undefined) n.textContent = txt;
  return n;
}
function btn(id, txt, fn) {
  const b = node("button", txt);
  b.type = "button";
  b.id = id;
  b.onclick = fn;
  return b;
}
const key = "miko-onigiri-v1";
function read() {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
let saved = read();
function update(patch) {
  saved = { ...saved, ...read(), ...patch };
  try {
    localStorage.setItem(key, JSON.stringify(saved));
  } catch {}
}
const titles = [
  "The first lunch",
  "The spirit’s shortcut",
  "The ten-punch ticket",
  "A guest changes stations",
  "My timetable",
];
const aims = [
  "Deliver one plum lunch to Red Arch. Try a station or a basket action. Read the state changes after each move.",
  "Step through the rice spirit’s six-move plan twice at once. Find the first action the real train has to refuse, then inspect what the spirit still believes.",
  "Beat the timetable spirit. Both boxes start at the mill and both guests are at the café. Deliver both in at most ten legal moves to earn the train punch.",
  "Koko has a new pickup slip. Keep the moves Michi already made, compare the old and new goals, and finish from the train’s actual location.",
  "Change where the cats, lunchboxes and guests start. Drive, ask the planner for its next move, or export the domain, problem and completed trip.",
];
const originalNight = {
  id: "Evening shift",
  start: "mill",
  boxes: [
    { id: "plum", from: "mill", to: "cafe" },
    { id: "kelp", from: "arch", to: "mill" },
  ],
};
const nightPrefix = ["lift plum mill", "ride mill arch"];
let g,
  problemURL = "",
  receiptURL = "";
function custom() {
  if (saved.order) {
    try {
      validate(saved.order);
      if (saved.order.boxes.length === 2) return saved.order;
    } catch {}
  }
  return orders.relay;
}
function begin(i, order) {
  if (i > 0 && (saved.unlocked || 0) < i) return;
  const target =
    order ||
    (i === 0
      ? orders.first
      : i === 3
        ? originalNight
        : i === 4
          ? custom()
          : orders.relay);
  g = {
    i,
    order: target,
    facts: initial(target),
    frames: [],
    msg:
      i === 1
        ? "The spirit keeps old facts after every move. Ring the first punch."
        : "Read the kitchen ticket, then choose a move.",
    delta: null,
    seen: 0,
    caught: false,
    redirected: false,
  };
  if (i === 3) {
    g.frames = replay(target, nightPrefix);
    g.facts = g.frames.at(-1).facts;
    g.msg =
      "Two punches are already on this ticket. Koko waves a new slip at Red Arch.";
  }
  if (i === 4) fillSettings(target);
  render();
}
function unlock() {
  const unlocked = Math.max(
    saved.unlocked || 0,
    read().unlocked || 0,
    Math.min(g.i + 1, 4),
  );
  update({ unlocked, badge: unlocked >= 4 });
}
function addFactList(id, xs) {
  el(id).replaceChildren(...xs.map((f) => node("li", describe(f))));
}
function actualStop() {
  return g.facts.find((x) => x.startsWith("at ")).slice(3);
}
function markChange(frame) {
  el("change").replaceChildren();
  if (!frame) return;
  const lines = frame.ok
    ? [
        ["Added", frame.added],
        ["Removed", frame.removed],
      ]
    : [["Needed", frame.missing]];
  for (const [name, facts] of lines) {
    const p = node("p");
    p.append(
      node("b", name + " · "),
      document.createTextNode(
        facts.length ? facts.map(describe).join(", ") : "none",
      ),
    );
    el("change").append(p);
  }
}
function announce(text) {
  g.msg = text;
  el("message").textContent = text;
}
const stopX = { mill: 17, arch: 50, cafe: 83 };
function map() {
  const here = actualStop();
  const guestStop =
    g.i === 3
      ? "arch"
      : (
          g.order.boxes.find((b) => !g.facts.includes("delivered " + b.id)) ||
          g.order.boxes[0]
        ).to;
  el("keeper").style.left = stopX[guestStop] + 5 + "%";
  el("keeper").setAttribute(
    "aria-label",
    "Talk to Koko at " + names[guestStop],
  );
  el("rider").style.left = stopX[here] + "%";
  const holding = g.facts.find((x) => x.startsWith("carrying "));
  el("rider").dataset.loaded = String(!!holding);
  el("where").textContent =
    "Michi at " +
    names[here] +
    " · " +
    (holding ? names[holding.slice(9)] + " in basket" : "Basket empty");
  el("stops").replaceChildren(
    ...stops.map((s) => {
      const b = btn("ride-" + s, names[s], () => {
        if (s === here) {
          announce(
            "Michi is already at " +
              names[s] +
              ". Pick a basket action or another station.",
          );
          return;
        }
        if (!links.some(([a, z]) => a === here && z === s)) {
          announce(
            "No direct rail connects these stations. Ride through Red Arch.",
          );
          return;
        }
        take("ride " + here + " " + s);
      });
      b.style.left = stopX[s] + "%";
      b.setAttribute("aria-current", String(s === here));
      b.disabled = g.i === 1 || waiting() || finished();
      return b;
    }),
  );
  el("tickets").replaceChildren(
    ...g.order.boxes.map((b) =>
      node(
        "li",
        (g.facts.includes("delivered " + b.id) ? "✓ " : "") +
          names[b.id] +
          " · " +
          names[b.from] +
          " → " +
          names[b.to],
      ),
    ),
  );
}
const waiting = () => g.i === 3 && !g.redirected;
const finished = () => delivered(g.order, g.facts);
function take(id) {
  const card = actions(g.order).find((a) => a.id === id);
  if (!card) return;
  const frame = { action: id, ...step(g.facts, card) };
  g.delta = frame;
  if (frame.ok) {
    g.frames.push(frame);
    g.facts = frame.facts;
    g.msg = label(id) + ". Read which facts changed.";
  } else
    g.msg =
      "Move held. " +
      frame.missing.map(describe).join(" and ") +
      " must be true first. The ticket kept its last valid state.";
  render();
}
function undo() {
  if (g.frames.length <= (g.i === 3 ? nightPrefix.length : 0)) return;
  g.frames.pop();
  g.facts = g.frames.at(-1)?.facts || initial(g.order);
  g.delta = null;
  g.msg = "Undid one move. Compare the basket and the station.";
  render();
}
function changePickup() {
  const fromPlan = plan(g.order, g.facts);
  g.order = {
    ...originalNight,
    boxes: originalNight.boxes.map((b) =>
      b.id === "plum" ? { ...b, to: "arch" } : b,
    ),
  };
  g.redirected = true;
  g.msg =
    "Plum guest moved from Hillside Café to Red Arch. The old shortest plan began “" +
    label(fromPlan[0]) +
    "”. Check today’s ticket before moving.";
  render();
}
function hand() {
  const controls = el("controls");
  controls.replaceChildren();
  if (g.i === 1) {
    if (g.seen === 3 && !g.caught) {
      controls.append(
        node("p", "Which fact is missing from the real train at punch 3?"),
      );
      for (const f of ["empty", "at mill", "on-counter plum mill"])
        controls.append(
          btn("guess-" + f.replaceAll(" ", "-"), describe(f), () => {
            if (f !== "at mill") {
              announce(
                describe(f) + " is still true. Read the real train’s station.",
              );
              return;
            }
            g.caught = true;
            g.msg =
              "Exactly. Riding removed Michi at Rice Mill. The spirit kept that old location.";
            render();
          }),
        );
    } else if (g.seen < ghost.length)
      controls.append(
        btn(
          "punch",
          "Punch move " + (g.seen + 1) + " · " + label(ghost[g.seen]),
          () => {
            g.seen++;
            const real = replay(g.order, ghost.slice(0, g.seen)),
              frame = real.at(-1);
            g.facts = frame.facts;
            g.delta = frame;
            g.msg = frame.ok
              ? "Both trains accept this action. Compare their location facts."
              : g.seen === 3
                ? "The real train stopped on punch 3. What does loading at the mill require?"
                : "The spirit continues. The real train is still waiting at the café.";
            render();
          },
        ),
      );
    controls.append(btn("rewind", "Replay the spirit’s slip", () => begin(1)));
    return;
  }
  if (waiting()) {
    controls.append(
      btn("read-slip", "Read Koko’s changed pickup", changePickup),
    );
    return;
  }
  if (!finished()) {
    const group = node("div");
    group.className = "hand";
    for (const b of g.order.boxes) {
      group.append(
        btn("lift-" + b.id, "Load " + names[b.id], () =>
          take("lift " + b.id + " " + actualStop()),
        ),
        btn("serve-" + b.id, "Serve " + names[b.id], () =>
          take("serve " + b.id + " " + b.to),
        ),
      );
    }
    controls.append(
      group,
      btn("hint", "Ask Koko for one move", () => {
        const route = plan(g.order, g.facts);
        if (route?.length)
          announce(
            "A shortest route from here starts with “" +
              label(route[0]) +
              "”. " +
              route.length +
              " moves remain including this one.",
          );
      }),
    );
  }
  const back = btn("undo", "Undo one move", undo);
  back.disabled = g.frames.length <= (g.i === 3 ? nightPrefix.length : 0);
  controls.append(
    back,
    btn("restart", "Restart this shift", () =>
      begin(g.i, g.i === 4 ? g.order : undefined),
    ),
  );
}
function replaceURL(prev, text, type) {
  if (prev) URL.revokeObjectURL(prev);
  return URL.createObjectURL(new Blob([text], { type }));
}
// Audit this particular relaxed solution against the real rules. Equal lengths
// do not imply the two planners chose the same sequence.
function compareTimetables() {
  const real = plan(g.order);
  const optimistic = plan(g.order, initial(g.order), true);
  const audit = replay(g.order, optimistic);
  const details = node("details");
  details.id = "compare";
  details.append(
    node("summary", "Check the spirit’s shortest timetable for my order"),
  );
  details.append(
    node(
      "p",
      "Your trip took " +
        g.frames.length +
        " moves. The shortest real route needs " +
        real.length +
        ". The shortest relaxed route needs " +
        optimistic.length +
        ".",
    ),
  );
  const list = node("ol");
  for (const [i, id] of optimistic.entries()) {
    const checked = audit[i];
    const outcome = !checked
      ? "Real train already stopped"
      : checked.ok
        ? "Real train accepts"
        : "Real train holds · missing " +
          checked.missing.map(describe).join(", ");
    list.append(node("li", label(id) + " · " + outcome));
  }
  details.append(
    list,
    node(
      "p",
      audit.at(-1).ok
        ? "This particular relaxed route also delivers under the real rules."
        : "The first missing fact breaks this particular relaxed route. Its length alone cannot tell you which steps will run.",
    ),
  );
  return details;
}
function endings() {
  const box = el("finish");
  box.replaceChildren();
  if (receiptURL) {
    URL.revokeObjectURL(receiptURL);
    receiptURL = "";
  }
  if (g.i === 1) {
    if (g.seen !== 6 || !g.caught) return;
    box.append(
      node("h3", "The rice spirit hands over its timetable"),
      node(
        "p",
        "Its six punches delivered both boxes only in a world that kept every old fact. Use the real basket rules on the next shift.",
      ),
    );
  } else {
    if (!finished()) return;
    if (g.i === 2 && g.frames.length > 10) {
      box.append(
        node("h3", "Both lunches arrived in " + g.frames.length + " punches"),
        node(
          "p",
          "The contest allows ten. Undo a detour or restart to earn the punch.",
        ),
      );
      return;
    }
    box.append(
      node(
        "h3",
        g.i === 3
          ? "Golden rice whistle earned"
          : g.i === 2
            ? "Ten punches. Two warm lunches!"
            : "Delivery receipt",
      ),
      node(
        "p",
        g.frames.length +
          " valid moves · " +
          g.order.boxes
            .map((b) => names[b.id] + " served at " + names[b.to])
            .join(" · "),
      ),
    );
  }
  if (g.i < 4) {
    if ((saved.unlocked || 0) <= g.i) unlock();
    box.append(
      btn("next", "Next · " + titles[g.i + 1] + " →", () => {
        begin(g.i + 1);
        el("title").focus({ preventScroll: true });
      }),
    );
  } else {
    const record = {
      format: "onigiri-1",
      order: g.order,
      actions: g.frames.map((f) => f.action),
      frames: g.frames,
    };
    receiptURL = replaceURL(
      "",
      JSON.stringify(record, null, 2),
      "application/json",
    );
    const a = node("a", "Download my trip receipt");
    a.className = "ticket-printed";
    a.download = "onigiri-trip.json";
    a.href = receiptURL;
    box.append(a, compareTimetables());
  }
}
function render() {
  el("koko-says").hidden = true;
  const focus = document.activeElement?.id;
  el("title").textContent = titles[g.i];
  el("aim").textContent = aims[g.i];
  el("maker").hidden = g.i !== 4;
  el("message").textContent = g.msg;
  const simulated = g.i === 1;
  el("ghost-panel").hidden = !simulated;
  addFactList("facts", g.facts);
  markChange(g.delta);
  el("turn").textContent = simulated
    ? "Spirit punch " +
      g.seen +
      " of 6 · Real moves accepted " +
      Math.min(g.seen, 2)
    : "Ticket punches · " + g.frames.length;
  el("punches").hidden = g.i !== 2;
  if (g.i === 2)
    el("punches").replaceChildren(
      ...Array.from({ length: 10 }, (_, i) => {
        const l = node("li");
        if (i < g.frames.length) l.className = "punched";
        return l;
      }),
    );
  if (simulated) {
    const imagined = replay(g.order, ghost.slice(0, g.seen), true);
    addFactList("imagined", imagined.at(-1)?.facts || initial(g.order));
    el("history").replaceChildren(
      ...imagined.map((f, i) =>
        node(
          "li",
          i +
            1 +
            ". " +
            label(f.action) +
            (i < 2
              ? " · both accepted"
              : i === 2
                ? " · spirit accepted, real train held"
                : " · spirit only"),
        ),
      ),
    );
  } else
    el("history").replaceChildren(
      ...g.frames.map((f) =>
        node(
          "li",
          label(f.action) +
            " · Added " +
            f.added.map(describe).join(", ") +
            " · Removed " +
            f.removed.map(describe).join(", "),
        ),
      ),
    );
  map();
  hand();
  endings();
  el("badge").textContent = saved.badge
    ? "Golden rice whistle earned"
    : (saved.unlocked || 0) + " of 4 shifts cleared";
  el("chapters").replaceChildren(
    ...titles.map((t, i) => {
      const b = btn("shift-" + i, t, () => begin(i));
      b.disabled = i > (saved.unlocked || 0);
      if (i === g.i) b.setAttribute("aria-current", "step");
      return b;
    }),
  );
  problemURL = replaceURL(problemURL, asProblem(g.order), "text/plain");
  el("problem").href = problemURL;
  if (focus && !el(focus)?.disabled) el(focus)?.focus({ preventScroll: true });
}
function fillSettings(order) {
  const settings = el("settings");
  settings.replaceChildren();
  for (const [id, label, val] of [
    ["start", "Train starts", order.start],
    ...order.boxes.flatMap((b) => [
      ["from-" + b.id, names[b.id] + " counter", b.from],
      ["to-" + b.id, names[b.id] + " guest", b.to],
    ]),
  ]) {
    const lab = node("label", label),
      select = node("select");
    select.id = id;
    for (const s of stops) {
      const opt = node("option", names[s]);
      opt.value = s;
      select.append(opt);
    }
    select.value = val;
    lab.append(select);
    settings.append(lab);
  }
}
el("keeper").onclick = () => {
  let words;
  if (waiting()) {
    changePickup();
    words =
      "I’m picking up plum here at Red Arch. Keep the two punches you already made.";
  } else if (g.i === 1) {
    words =
      g.seen < 3
        ? "Watch the mill fact after you leave. Does the spirit erase it?"
        : "Trace the third punch with one paw on the train. Where would you have to be to load plum?";
  } else if (finished()) {
    words = "The kitchen tickets are signed. Check your delivery receipt.";
  } else {
    const moves = plan(g.order, g.facts);
    words =
      "From here I’d start with “" +
      label(moves[0]) +
      "”. A shortest trip has " +
      moves.length +
      " more " +
      (moves.length === 1 ? "move." : "moves.");
  }
  el("koko-says").textContent = "Koko · " + words;
  el("koko-says").hidden = false;
};
el("maker").onsubmit = (e) => {
  e.preventDefault();
  const order = {
    id: "My lunch line",
    start: el("start").value,
    boxes: ["plum", "kelp"].map((id) => ({
      id,
      from: el("from-" + id).value,
      to: el("to-" + id).value,
    })),
  };
  update({ order });
  begin(4, order);
};
if (new URLSearchParams(location.search).get("study") === "route-13")
  document.querySelector("[data-study-return]").textContent =
    "Search and optimization course";
begin(Math.max(0, Math.min(4, Number(saved.unlocked) || 0)));
