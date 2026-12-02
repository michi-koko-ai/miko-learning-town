import {
  desk,
  fresh,
  gates,
  key,
  presets,
  restore,
  ribbons,
  sameSet,
  unlocked,
  validRecord,
  winds,
} from "./examples/suzumushi.mjs";

const $ = (id) => document.getElementById(id),
  storeKey = "miko-suzumushi-post-v1";
const names = ["Morning post", "Moth tower", "Chime workshop"];
const descriptions = {
  festival: "The clerk moves both guests and adds an ink invitation.",
  river:
    "The clerk moves peach and adds an ink invitation. Plum stays at the morning gate.",
  hill: "The clerk moves plum. Peach stays put and the two notices stay on the shelf.",
};
let book,
  state,
  picks = new Set(),
  message = "";
function saved() {
  try {
    return JSON.parse(localStorage.getItem(storeKey));
  } catch {
    return null;
  }
}
function persist() {
  try {
    const prior = saved();
    for (const r of Array.isArray(prior?.records) ? prior.records : []) {
      if (
        validRecord(book, r) &&
        !state.records.some((x) => key(x.config) === key(r.config))
      )
        state.records.push(r);
    }
    localStorage.setItem(storeKey, JSON.stringify(state));
  } catch {}
}
function node(tag, txt, cls) {
  const e = document.createElement(tag);
  if (txt !== undefined) e.textContent = txt;
  if (cls) e.className = cls;
  return e;
}
function button(box, id, label, fn, cls = "") {
  const b = node("button", label, cls);
  b.type = "button";
  b.dataset.action = id;
  b.addEventListener("click", fn);
  box.append(b);
  return b;
}
function group(parent, cls = "actions") {
  const e = node("div", undefined, cls);
  parent.append(e);
  return e;
}
function select(box, field, label, options, chosen, fn) {
  const wrap = node("label", label + " "),
    sel = node("select");
  sel.dataset.field = field;
  for (const [value, title] of options) {
    const o = node("option", title);
    o.value = value;
    sel.append(o);
  }
  sel.value = chosen;
  sel.addEventListener("change", () => fn(sel.value));
  wrap.append(sel);
  box.append(wrap);
}
function toast(t) {
  message = t;
  $("msg").textContent = t;
}
function update(t = "", focus) {
  message = t;
  persist();
  render();
  if (focus)
    document
      .querySelector('[data-action="' + focus + '"]')
      ?.focus({ preventScroll: true });
}
function line(text) {
  $("wire").append(node("li", text));
}
function setFloor(i) {
  if (!state || i > unlocked(state.records)) return;
  state.floor = i;
  picks = new Set();
  update();
  $("heading").focus({ preventScroll: true });
}
function stamp(r, d) {
  if (!d.done) return;
  const record = {
    config: { ...r.config },
    prediction: [...r.prediction],
    actions: r.actions.map((x) => [...x]),
    receipts: { ...d.receipts },
  };
  state.records = state.records.filter((x) => key(x.config) !== key(r.config));
  state.records.push(record);
}
function render() {
  const floor = state.floor,
    r = state.active[floor],
    c = r.config,
    s = book[key(c)],
    d = desk(s, r.actions);
  const done = d.done,
    forecast = r.evening && r.prediction === null,
    box = $("station");
  const phase = !r.started
    ? "start"
    : !r.evening
      ? "morning"
      : c.gap && !r.retied
        ? "gap"
        : forecast
          ? "forecast"
          : done
            ? "done"
            : "deliver";
  box.inert = false;
  box.replaceChildren();
  $("receipts").replaceChildren();
  $("wire").replaceChildren();
  $("msg").textContent = message;
  for (const b of document.querySelectorAll("[data-floor]")) {
    const i = Number(b.dataset.floor);
    b.disabled = i > unlocked(state.records);
    b.setAttribute("aria-pressed", String(i === floor));
  }
  $("earned").textContent =
    floor === 2
      ? state.records.length + " / 48 delivery routes recorded"
      : Object.keys(d.receipts).length +
        " of " +
        s.newCatalog.length +
        " invitations delivered this shift";
  $("save-journal").disabled = !state.records.length;
  $("job").textContent = {
    start: "Set up your shift",
    morning: "Open the morning post",
    gap: "A moth unhooked the cord",
    forecast: "Tune the chime rack",
    deliver: "Find the evening gates",
    done: "Invitations delivered",
  }[phase];
  $("heading").textContent =
    phase === "done"
      ? [
          "Plum ribbon earned",
          "Glass moth charm earned",
          "Bellmaker’s seal earned",
        ][floor]
      : names[floor];
  $("brief").textContent = [
    "Find plum’s morning gate. Then use the evening messages to deliver the festival invitations.",
    "The wind knocks a listening cord loose. Recover the guests’ current gates when the cord is tied again.",
    "Choose the clerk’s moves and the harness’s filters. Predict which chimes reach Koko, then deliver the invitations.",
  ][floor];
  if (phase === "done")
    $("brief").textContent =
      "Every invitation reached the gate on its evening notice.";
  const selected = r.selected,
    freshGate = selected && d.read[selected];
  $("flow-goal").textContent = selected
    ? "Where should Koko take the " + selected + " invitation?"
    : "Where should Koko take the first invitation?";
  $("flow-server").textContent = r.evening
    ? descriptions[c.wind]
    : "Plum and peach have morning notices.";
  $("flow-heard").textContent =
    r.prediction !== null
      ? (s.heard.join(", ") || "No guest or catalog signal") +
        " · closing tap received"
      : r.started
        ? "Watching " +
          (ribbons[c.ribbon].join(" + ") || "no guest") +
          (c.catalog ? " and the catalog" : "")
        : "Choose a listening ribbon";
  $("flow-read").textContent = freshGate
    ? selected + " notice → " + freshGate
    : selected && r.morning.includes(selected)
      ? selected + " morning slip → " + s.morning[selected]
      : "No slip selected";
  $("flow-act").textContent =
    selected && d.receipts[selected]
      ? "Delivered at " + d.receipts[selected]
      : freshGate
        ? "Ready to walk to " + freshGate
        : "Waiting for the current gate";
  if (r.started)
    line(
      "subscriptions/listen · acknowledged " +
        (ribbons[c.ribbon].join(" + ") || "no guest") +
        (c.catalog ? " + catalog" : "") +
        " + closing clock",
    );
  if (r.listed) line("resources/list → " + s.firstCatalog.join(", "));
  for (const g of r.morning)
    line("resources/read · " + g + " → " + s.morning[g]);
  if (r.evening && c.gap)
    line("Morning listening stream closed before the clerk’s edits.");
  if (r.retied) line("New subscriptions/listen stream acknowledged.");
  if (r.prediction !== null) {
    for (const event of s.heard)
      line(
        event === "catalog"
          ? "notifications/resources/list_changed"
          : "notifications/resources/updated · " + event,
      );
    line("Closing clock tick · end of this screening");
  }
  for (const [act, g, gate] of r.actions) {
    if (act === "list") line("resources/list → " + s.newCatalog.join(", "));
    if (act === "read") line("resources/read · " + g + " → " + s.evening[g]);
    if (act === "deliver") {
      line("Invited " + g + " at " + gate);
      $("receipts").append(node("span", "✓ " + g + " · " + gate));
    }
  }
  if (phase === "start") {
    if (floor === 2) {
      const fields = group(box, "rack");
      const settings = [
        ["wind", "Evening shift", winds.map((x) => [x, x + " wind"]), c.wind],
        [
          "ribbon",
          "Guest ribbon",
          Object.keys(ribbons).map((x) => [
            x,
            x === "quiet" ? "No guest notices" : x,
          ]),
          c.ribbon,
        ],
        [
          "catalog",
          "Catalog bell",
          [
            ["on", "On"],
            ["off", "Off"],
          ],
          c.catalog ? "on" : "off",
        ],
        [
          "gap",
          "Listening cord",
          [
            ["on", "Taken down during edits"],
            ["off", "Stays tied"],
          ],
          c.gap ? "on" : "off",
        ],
      ];
      for (const [field, label, options, value] of settings)
        select(fields, field, label, options, value, (v) => {
          c[field] = ["catalog", "gap"].includes(field) ? v === "on" : v;
          persist();
          $("forecast-info").textContent = descriptions[c.wind];
        });
    }
    const p = node("p", descriptions[c.wind], "operator");
    p.id = "forecast-info";
    box.append(p);
    box.append(
      node(
        "p",
        "Guest ribbon · " +
          (floor === 2
            ? "Choose one or more notices above."
            : ribbons[c.ribbon].join(" and ") +
              ". Catalog changes are also enabled."),
      ),
    );
    button(
      box,
      "start",
      "Tie the listening cord",
      () => {
        r.started = true;
        update(
          "The server acknowledged the filter. Open the catalog to find a resource.",
          "list",
        );
      },
      "primary",
    );
    return;
  }
  if (phase === "gap") {
    box.append(
      node(
        "p",
        "Michi can see the clerk changing the signs. Koko’s old listening stream has closed. Her notebook still has its morning slip.",
      ),
    );
    button(box, "trust", "Travel with the morning slip", () =>
      toast(
        "The notebook predates the break. Reopen the listener and read the gate you need.",
      ),
    );
    button(
      box,
      "retie",
      "Tie a new listening cord",
      () => {
        r.retied = true;
        update(
          "The new listening stream is open. Predict the guest and catalog messages it will receive.",
          "guess-plum",
        );
      },
      "primary",
    );
    return;
  }
  if (phase === "forecast") {
    box.append(node("p", descriptions[c.wind], "operator"));
    box.append(
      node(
        "p",
        c.gap
          ? "The clerk finished while your cord was down. Which guest or catalog signals will the new stream deliver before its closing tap?"
          : "Which guest or catalog signals will your harness hear before the closing tap?",
      ),
    );
    const choices = group(box, "chimes");
    for (const sig of ["plum", "peach", "catalog"]) {
      const b = button(
        choices,
        "guess-" + sig,
        sig === "catalog" ? "Catalog bell" : sig + " bell",
        () => {
          if (picks.has(sig)) picks.delete(sig);
          else picks.add(sig);
          b.setAttribute("aria-pressed", String(picks.has(sig)));
          toast("");
        },
      );
      b.setAttribute("aria-pressed", String(picks.has(sig)));
    }
    box.append(
      node(
        "small",
        "Select all the bells you expect. Leave them all quiet to predict silence.",
      ),
    );
    button(
      box,
      "predict",
      "Strike the closing clock",
      () => {
        if (!sameSet([...picks], s.heard)) {
          toast(
            c.gap
              ? "A fresh listening stream starts with its acknowledgment. The clerk’s edits happened on the earlier shift."
              : "Trace each signal. Did that guest’s notice change, and was its URI on your ribbon? A catalog bell needs both a changed list and an enabled catalog filter.",
          );
          return;
        }
        r.prediction = [...picks];
        picks = new Set();
        update(
          "You matched the SDK capture. Read the gates you need. The clock only marks the end of this trial.",
          "list",
        );
      },
      "primary",
    );
    return;
  }
  if (phase === "done") {
    box.append(
      node(
        "p",
        "Koko delivered " +
          s.newCatalog.length +
          " invitations. " +
          (c.gap
            ? "After the listening gap, fresh reads recovered the guests’ current meeting places."
            : "The harness turned each fresh read into a delivery decision."),
      ),
    );
    if (floor < 2)
      button(
        box,
        "next",
        floor === 0 ? "Climb to Moth Tower" : "Enter the chime workshop",
        () => setFloor(floor + 1),
        "primary",
      );
    button(
      box,
      "replay",
      floor === 2 ? "Design another shift" : "Replay this shift",
      () => {
        state.active[floor] = fresh(c);
        picks = new Set();
        update("", "start");
      },
    );
    return;
  }
  const evening = phase === "deliver";
  button(
    box,
    "list",
    evening ? "List the evening notices" : "List the morning notices",
    () => {
      if (evening) {
        if (!d.listed) r.actions.push(["list"]);
      } else r.listed = true;
      update(
        evening
          ? "The fresh catalog names " +
              s.newCatalog.join(", ") +
              ". Read a notice to see its contents."
          : "The drawer names two accessible resources. Read a notice to learn where a guest is.",
        "guest-" + (r.selected || s.firstCatalog[0]),
      );
    },
  );
  if (r.listed) {
    const drawers = group(box);
    for (const g of evening ? d.known : s.firstCatalog) {
      const b = button(drawers, "guest-" + g, g + " notice", () => {
        r.selected = g;
        update("", "read");
      });
      b.setAttribute("aria-pressed", String(selected === g));
    }
  }
  if (selected) {
    const morning = r.morning.includes(selected) ? s.morning[selected] : null;
    box.append(
      node(
        "p",
        selected +
          " invitation · " +
          (freshGate
            ? freshGate + " (evening slip)"
            : morning
              ? morning + " (morning slip)"
              : "Contents unknown"),
        "current-slip",
      ),
    );
    button(box, "read", "Read " + selected + " notice", () => {
      if (evening) {
        if (!Object.hasOwn(d.read, selected))
          r.actions.push(["read", selected]);
      } else if (!r.morning.includes(selected)) r.morning.push(selected);
      update(
        "The " +
          (evening ? "evening" : "morning") +
          " notice names " +
          (evening ? s.evening : s.morning)[selected] +
          ".",
        evening ? "read" : "ring",
      );
    });
  }
  if (!evening && r.morning.length) {
    button(
      box,
      "ring",
      "Ring the evening bell",
      () => {
        r.evening = true;
        update("", c.gap ? "retie" : "guess-plum");
      },
      "primary",
    );
  }
  if (evening && selected && !Object.hasOwn(d.receipts, selected)) {
    box.append(node("h3", "Walk Koko to the gate"));
    const yard = group(box, "courtyard");
    const sprite = node("span", undefined, "courier");
    sprite.setAttribute("aria-hidden", "true");
    yard.append(sprite);
    function move(i) {
      sprite.style.left = 10 + i * 20 + "%";
    }
    move(Math.max(0, gates.indexOf(r.gate)));
    const stops = group(yard, "stops");
    for (const [i, place] of gates.entries())
      button(stops, "gate-" + i, place, () => {
        sprite.style.setProperty(
          "--facing",
          gates.indexOf(r.gate) > i ? -1 : 1,
        );
        sprite.classList.add("walking");
        sprite.onanimationend = () => sprite.classList.remove("walking");
        r.gate = place;
        move(i);
        persist();
        if (!freshGate) {
          toast(
            "Koko needs a fresh slip. Read the evening notice before promising this gate.",
          );
          return;
        }
        if (place !== freshGate) {
          toast(
            "Koko reached " +
              place +
              ". The " +
              selected +
              " slip says " +
              freshGate +
              ". Try that gate.",
          );
          return;
        }
        r.actions.push(["deliver", selected, place]);
        const result = desk(s, r.actions);
        stamp(r, result);
        persist();
        const delivered =
          "Koko delivered the " + selected + " invitation at " + place + ".";
        toast(delivered);
        box.inert = true;
        const delay = matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : 450;
        setTimeout(() => {
          if (state.floor === floor && state.active[floor] === r) {
            update(
              delivered,
              result.done ? (floor === 2 ? "replay" : "next") : "list",
            );
          }
        }, delay);
      });
  }
}

for (const b of document.querySelectorAll("[data-floor]"))
  b.onclick = () => setFloor(Number(b.dataset.floor));
$("save-journal").onclick = () => {
  const file = new Blob(
    [
      JSON.stringify(
        { format: "suzumushi-post-1", rounds: state.records },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const url = URL.createObjectURL(file),
    a = node("a");
  a.href = url;
  a.download = "suzumushi-journal.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};
async function open() {
  try {
    const response = await fetch(
      new URL("./examples/suzumushi-native.json", import.meta.url),
    );
    if (!response.ok) throw Error();
    const data = await response.json();
    if (Object.keys(data.shifts).length !== 48) throw Error();
    book = data.shifts;
    state = restore(book, saved());
    render();
  } catch {
    $("heading").textContent = "The library book is still closed";
    $("brief").textContent = "Fetch the recorded shifts to open the post desk.";
    $("station").replaceChildren();
    button($("station"), "retry", "Fetch the book again", open);
  }
}
open();
