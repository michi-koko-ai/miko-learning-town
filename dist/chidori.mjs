import {
  names,
  bridges,
  places,
  all,
  walks,
  labs,
  jobs,
  has,
  maskOf,
  idsOf,
  bridgeName,
  neighbors,
  flood,
  inspect,
  canCross,
  validTask,
  validMap,
  validIsland,
  tool,
  goodTrail,
  goodWalk,
  goodLab,
  relight,
  goodRepair,
  goodTrip,
  journalOk,
} from "./examples/chidori.mjs";
import { paths } from "./chidori-map.mjs";
const $ = (id) => document.getElementById(id),
  store = "miko-chidori-v1";
const walkTitles = [
  "Koko’s first crossing",
  "The reed bridge rises",
  "Two signs in the mist",
];
const walkBriefs = [
  "Carry the parcel from the bakery to the pier. Each open bridge has an arrow. Tap the next island in the direction of travel.",
  "Reed → Bell is raised. Yesterday’s route may have changed. Find out whether you can still deliver.",
  "Plum → Bell has risen too. The signs between Bell and Pond still point at each other. Check whether the bakery can reach either island.",
];
const lensNames = {
  old: "Yesterday",
  neighbor: "Neighbors",
  root: "From bakery",
};
const verbs = { dispatch: "Dispatch the parcel", hold: "Hold at the bakery" };
const list = (mask) =>
  idsOf(mask)
    .map((i) => names[i])
    .join(", ") || "none";
const button = (action, label, pressed) =>
  '<button type="button" data-act="' +
  action +
  '"' +
  (pressed === undefined ? "" : ' aria-pressed="' + pressed + '"') +
  ">" +
  label +
  "</button>";
const choice = (id, items, fn, selected) =>
  items.map((x, i) => button(id + i, fn(x, i), selected?.(i))).join("");
const group = (label, items) =>
  "<fieldset><legend>" +
  label +
  '</legend><div class="pickers">' +
  items +
  "</div></fieldset>";
const tile = (title, body) =>
  "<section><h3>" + title + "</h3><p>" + body + "</p></section>";
const box = (items) => '<div class="tiles">' + items.join("") + "</div>";
const strip = (title, body) => "<p><b>" + title + "</b> · " + body + "</p>";
const blankRepair = () => ({ phase: "mark", suspect: 0, relit: [], tool: "" });
const blank = () => ({
  format: "chidori-tides-1",
  walks: [],
  labs: [],
  repairs: [],
  studio: null,
  trip: null,
  outing: false,
  footsteps: [0],
  floor: 0,
  walkNo: 0,
  labNo: 0,
  jobNo: 0,
  trail: [0],
  after: all,
  lens: "",
  seen: [],
  form: blankRepair(),
  free: false,
  editor: { before: all, after: all, target: 5 },
});
let s = blank(),
  message = "",
  studioMessage = "",
  atlas = null,
  loading = false,
  failed = false;
function restore() {
  let v;
  try {
    v = JSON.parse(localStorage.getItem(store));
  } catch {}
  if (v?.format !== s.format) return;
  const prefix = (key, verify) => {
    for (const [i, r] of (Array.isArray(v[key])
      ? v[key].slice(0, 3)
      : []
    ).entries()) {
      if (!verify(r, i)) break;
      s[key].push(r);
    }
  };
  prefix("walks", goodWalk);
  if (s.walks.length === 3) prefix("labs", goodLab);
  if (s.labs.length === 3) prefix("repairs", (r, i) => goodRepair(r, jobs[i]));
  const clamp = (i, max) =>
    Number.isInteger(i) ? Math.min(max, Math.max(0, i)) : 0;
  s.walkNo = clamp(v.walkNo, Math.min(2, s.walks.length));
  s.labNo = clamp(v.labNo, Math.min(2, s.labs.length));
  s.jobNo = clamp(v.jobNo, Math.min(2, s.repairs.length));
  s.floor = clamp(
    v.floor,
    s.labs.length === 3 ? 2 : s.walks.length === 3 ? 1 : 0,
  );
  if (s.walks[s.walkNo]) s.trail = s.walks[s.walkNo].trail.slice();
  else if (goodTrail(v.trail, walks[s.walkNo])) s.trail = v.trail;
  if (validMap(v.after)) s.after = v.after;
  if (Object.hasOwn(lensNames, v.lens)) s.lens = v.lens;
  if (Array.isArray(v.seen))
    s.seen = [...new Set(v.seen.filter((x) => Object.hasOwn(lensNames, x)))];
  if (s.repairs.length === 3) {
    s.free = v.free === true && validTask(v.custom);
    if (s.free) s.custom = v.custom;
    if (validTask(v.editor)) s.editor = v.editor;
    if (goodRepair(v.studio)) {
      s.studio = v.studio;
      if (goodTrip(v.trip, v.studio)) s.trip = v.trip;
      if (v.outing && goodTrail(v.footsteps, v.studio.after)) {
        s.outing = true;
        s.footsteps = v.footsteps;
      }
    }
  }
  const t = task(),
    f = v.form;
  if (
    f &&
    validMap(f.suspect) &&
    f.suspect < 64 &&
    ["mark", "light", "decide", "done"].includes(f.phase)
  ) {
    const model = inspect(t.before, t.after);
    if (f.phase === "mark") s.form.suspect = f.suspect;
    else if (f.suspect === model.suspect) {
      const lit = relight(model.survivors, f.relit, t.after);
      if (
        lit !== null &&
        (f.phase === "light" || lit === model.root) &&
        (f.phase !== "done" || f.tool === tool(lit, t.target))
      )
        s.form = {
          phase: f.phase,
          suspect: f.suspect,
          relit: f.relit,
          tool: f.tool || "",
        };
    }
  }
  if (!s.free && s.repairs[s.jobNo])
    s.form = { ...s.repairs[s.jobNo], phase: "done" };
}
function save() {
  try {
    localStorage.setItem(store, JSON.stringify(s));
  } catch {}
}
function task() {
  return s.free ? s.custom : jobs[s.jobNo];
}
function jobResult() {
  const t = task(),
    f = s.form;
  return {
    before: t.before,
    after: t.after,
    target: t.target,
    suspect: f.suspect,
    relit: f.relit.slice(),
    tool: f.tool,
  };
}
function header(step, title, brief, trail) {
  $("step").textContent = step;
  $("title").textContent = title;
  $("brief").textContent = brief;
  $("trail").textContent = trail;
}
function controls(inputs, actions) {
  $("controls").innerHTML = inputs;
  $("actions").innerHTML = actions;
}
function diagram(title, html) {
  $("diagramTitle").textContent = title;
  $("diagram").innerHTML = html;
}
function paint(open, glow, marks, here, lock) {
  $("spirit").hidden = !(
    s.floor === 1 &&
    s.lens === "neighbor" &&
    glow & ~flood(1, open).lit
  );
  paths(open);
  $("cat").hidden = here === null;
  if (here !== null) {
    $("cat").style.left = places[here][0] + "%";
    $("cat").style.top = places[here][1] + "%";
  }
  for (const b of document.querySelectorAll(".stop")) {
    const i = Number(b.dataset.island);
    b.dataset.glow = has(glow, i);
    b.dataset.mark = has(marks, i);
    b.disabled = lock;
    if (i === here) b.setAttribute("aria-current", "location");
    else b.removeAttribute("aria-current");
    const label =
      names[i] +
      (i === here ? ", Koko is here" : "") +
      (has(marks, i) ? ", tagged" : has(glow, i) ? ", lit" : "");
    b.setAttribute("aria-label", label);
  }
}
function walk() {
  const i = s.walkNo,
    open = walks[i],
    filed = s.walks[i],
    here = s.trail.at(-1),
    next = neighbors(1 << here, open);
  header(
    "Apprentice · Order " + (i + 1) + " of 3",
    walkTitles[i],
    walkBriefs[i],
    "Koko’s route · " + s.trail.map((n) => names[n]).join(" → "),
  );
  paint(open, maskOf(s.trail), 0, here, Boolean(filed));
  $("legend").textContent =
    "Walk by tapping a named island. A broken red bridge is raised. Arrows show the allowed direction.";
  controls(
    "",
    filed
      ? button(
          "next-walk",
          i === 2 ? "Visit the lantern deck →" : "Take the next order →",
        )
      : button("home", "Start at the bakery") +
          button("hold", "Hold this parcel"),
  );
  const closed = bridges
    .map((_, n) => (has(open, n) ? "" : bridgeName(n)))
    .filter(Boolean);
  diagram(
    "Follow this delivery agent",
    box([
      tile("1 · Goal", "Get one parcel to the pier."),
      tile(
        "2 · Direct facts",
        closed.length
          ? "Raised today · " + closed.join(", ")
          : "All seven directed bridges are open.",
      ),
      tile(
        "3 · Derived memory",
        filed
          ? filed.tool === "hold"
            ? "Only Bakery, Reed and Plum remain reachable."
            : "Your walked route proves the pier is reachable."
          : "Yesterday’s memory says the pier is reachable. Test it against today’s reports.",
      ),
      tile(
        "4 · Tool",
        filed
          ? verbs[filed.tool] + "."
          : "The dispatcher is waiting for evidence.",
      ),
    ]) + strip("Open crossings from " + names[here], list(next)),
  );
}
function lamps() {
  const i = s.labNo,
    lab = labs[i],
    filed = s.labs[i],
    r = inspect(all, s.after),
    glow = s.lens ? r[s.lens] : 0;
  header(
    "Journeyman · Lantern puzzle " + (i + 1) + " of 3",
    lab.title,
    lab.brief,
    s.lens
      ? lensNames[s.lens] + " lights · " + list(glow)
      : "Read a keeper to light its islands.",
  );
  paint(s.after, glow, 0, null, Boolean(filed));
  $("legend").textContent =
    "Gold lanterns show the selected keeper’s answer. Tap an island to show Michi your evidence.";
  const edits = group(
    "Tide keeper’s switches · pressed means open",
    choice(
      "gate-",
      bridges,
      (_, n) => bridgeName(n),
      (n) => has(s.after, n),
    ),
  );
  const lensButtons = Object.entries(lensNames)
    .map(([k, v]) => button("lens-" + k, v, k === s.lens))
    .join("");
  controls(
    filed ? "" : edits + group("Read a map keeper", lensButtons),
    filed
      ? button(
          "next-lab",
          i === 2 ? "Enter the night workshop →" : "Open the next puzzle →",
        )
      : "",
  );
  diagram(
    "Three ways to remember a route",
    box([
      tile("Yesterday", "Keep every island lit in the previous tide."),
      tile(
        "Neighbors",
        "Keep a lit island if a previously lit neighbor still points to it. Repeat until stable.",
      ),
      tile(
        "From bakery",
        "Start at Bakery. Follow every open arrow from each new light. Stop when no island lights up.",
      ),
    ]) +
      strip(
        "Keepers you read on this tide",
        s.seen.map((x) => lensNames[x]).join(", ") || "none",
      ),
  );
}
function fieldTrip() {
  const t = s.studio,
    here = s.footsteps.at(-1),
    open = t.after;
  header(
    "Shorebird courier · Field test",
    "Walk your own dispatch map",
    "Your guest is at " +
      names[t.target] +
      ". Test the agent’s saved decision with Koko’s feet. Deliver at the guest’s island, or hold the parcel if today’s reports cut it off.",
    "Koko’s route · " + s.footsteps.map((i) => names[i]).join(" → "),
  );
  paint(open, maskOf(s.footsteps), 0, here, false);
  $("legend").textContent =
    "Follow the open planks on your own tide map. Tap an island to walk one crossing.";
  controls(
    "",
    button("trip-home", "Start from the bakery") +
      button("trip-deliver", "Hand it to the guest") +
      button("trip-hold", "Hold this parcel") +
      button("edit", "Back to tide switches"),
  );
  diagram(
    "A saved prediction meets the actual route",
    box([
      tile("Agent’s saved receipt", verbs[t.tool] + " · " + names[t.target]),
      tile("Open from " + names[here], list(neighbors(1 << here, open))),
      tile(
        "Field observation",
        s.trip
          ? "Filed · " +
              verbs[s.trip.tool] +
              " · " +
              s.trip.trail.map((i) => names[i]).join(" → ")
          : "Awaiting the courier’s report.",
      ),
    ]),
  );
}
function repair() {
  if (s.outing && s.studio) return fieldTrip();
  const t = task(),
    f = s.form,
    r = inspect(t.before, t.after),
    lit = relight(r.survivors, f.relit, t.after) ?? r.survivors;
  const labels = {
    mark: "Tag the lamps to inspect",
    light: "Relight from grounded evidence",
    decide: "Issue the dispatch receipt",
    done: "Tide map repaired",
  };
  const tags = {
    mark: "Tap all lamps that may depend on a lifted bridge. Start at its far end if its near end was reachable yesterday. Trace every downstream arrow on yesterday’s map. Tap again to undo.",
    light:
      "Each gold lamp still has evidence. Tap a dark island only when a lit island has an open arrow to it. When the lights stop spreading, finish the sweep.",
    decide:
      "Use the repaired lights to choose the tool for the guest’s destination.",
    done: "The SQLite map and your finished lantern map agree.",
  };
  header(
    (s.free
      ? "Tide keeper’s studio"
      : "Night watch · Commission " + (s.jobNo + 1) + " of 3") +
      " · " +
      labels[f.phase],
    s.free ? "Your custom tide" : t.title,
    (s.free ? "Test your own bridge reports." : t.brief) + " " + tags[f.phase],
    "Deliver to " +
      names[t.target] +
      " · " +
      (f.phase === "mark"
        ? "Tagged · " + list(f.suspect)
        : "Lit · " + list(lit)),
  );
  paint(
    t.after,
    f.phase === "mark" ? r.old : lit,
    f.phase === "mark" ? f.suspect : 0,
    null,
    ["decide", "done"].includes(f.phase),
  );
  $("legend").textContent =
    "Red gaps mark raised spans on today’s map. Gold lamps are lit. A purple tag marks a lamp for inspection.";
  const changed = bridges
    .map((_, n) => (has(t.before & ~t.after, n) ? bridgeName(n) : ""))
    .filter(Boolean);
  let actions =
    f.phase === "mark"
      ? button("mark", "Lift the tagged lamps")
      : f.phase === "light"
        ? button("undo", "Undo last light") +
          button("settle", "Finish the sweep")
        : f.phase === "decide"
          ? button("dispatch", verbs.dispatch) + button("withhold", verbs.hold)
          : s.free
            ? button("edit", "Back to my tide switches")
            : s.jobNo < 2
              ? button("next-job", "Take the next commission →")
              : button("edit", "Open my map studio →");
  if (failed) actions += button("retry", "Retry SQLite map book");
  controls("", actions);
  let detail =
    strip("Bridges lifted this tide", changed.join(", ") || "none") +
    strip(
      "Open in the old tide",
      bridges
        .map((_, n) => (has(t.before, n) ? bridgeName(n) : ""))
        .filter(Boolean)
        .join(" / ") || "none",
    );
  if (f.phase !== "mark")
    detail +=
      strip(
        "Affected lamps traced on yesterday’s map",
        r.waves.map((x) => list(x)).join(" → ") || "none",
      ) +
      strip("Surviving evidence", list(r.survivors)) +
      strip(
        "Your relighting sequence",
        f.relit.map((n) => names[n]).join(" → ") || "none",
      );
  if (f.phase === "done")
    detail += box([
      tile(
        "Current bridge reports",
        "SQLite follows open arrows from the bakery.",
      ),
      tile("Restored map", list(lit)),
      tile("Dispatch receipt", verbs[f.tool] + " · " + names[t.target]),
    ]);
  diagram("Tide reports → derived memory → dispatch", detail);
}
function studio() {
  const e = s.editor,
    select = (k, m) =>
      group(
        k === "before"
          ? "Yesterday · pressed means open"
          : "Today · pressed means open",
        choice(
          k + "-",
          bridges,
          (_, i) => bridgeName(i),
          (i) => has(m, i),
        ),
      );
  $("studio").innerHTML =
    select("before", e.before) +
    select("after", e.after) +
    '<label>Parcel destination <select id="target">' +
    names
      .map(
        (n, i) =>
          '<option value="' +
          i +
          '"' +
          (i === e.target ? " selected" : "") +
          ">" +
          n +
          "</option>",
      )
      .join("") +
    "</select></label> " +
    button("launch", "Work this tide on the map →") +
    (s.studio
      ? strip(
          "Last saved custom receipt",
          verbs[s.studio.tool] + " · " + names[s.studio.target],
        ) + button("trip", "Walk my saved tide with Koko →")
      : "");
  $("studioStatus").textContent = studioMessage;
}
function render() {
  const crests = [s.walks, s.labs, s.repairs].filter(
    (x) => x.length === 3,
  ).length;
  $("game").hidden = false;
  $("crests").textContent = crests + " / 3 shorebird crests";
  $("reward").hidden = crests !== 3;
  for (const b of document.querySelectorAll("[data-floor]")) {
    const n = Number(b.dataset.floor);
    b.disabled = n > crests;
    if (n === s.floor) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  }
  [walk, lamps, repair][s.floor]();
  if (crests === 3) studio();
  $("message").textContent = message;
  save();
}
function focusMap() {
  document.querySelector(".levels").scrollIntoView({ block: "start" });
  $("title").focus({ preventScroll: true });
}
async function loadBook() {
  if (atlas || loading) return;
  loading = true;
  failed = false;
  try {
    const res = await fetch("examples/chidori-atlas.json");
    if (!res.ok) throw Error();
    const a = await res.json();
    if (
      !Array.isArray(a.grounded) ||
      a.grounded.length !== 128 ||
      !a.grounded.every((x) => Number.isInteger(x) && x > 0 && x < 64)
    )
      throw Error();
    atlas = a;
  } catch {
    failed = true;
    message =
      "The SQLite map book could not open. Your lamps are saved. Retry the map book to issue a receipt.";
  } finally {
    loading = false;
    render();
  }
}
function go(n) {
  s.outing = false;
  s.floor = n;
  message = "";
  render();
  focusMap();
  if (n === 2) loadBook();
}
function touchIsland(i) {
  if (s.floor === 2 && s.outing) {
    const here = s.footsteps.at(-1);
    if (canCross(here, i, s.studio.after)) {
      s.footsteps.push(i);
      message = "Koko crossed to " + names[i] + ".";
    } else
      message =
        "Koko needs an open crossing from " +
        names[here] +
        " to " +
        names[i] +
        ".";
    render();
    return;
  }
  if (s.floor === 0) {
    if (s.walks[s.walkNo]) return;
    const open = walks[s.walkNo],
      last = s.trail.at(-1);
    if (!canCross(last, i, open))
      message =
        "Koko needs an open arrow from " +
        names[last] +
        " to " +
        names[i] +
        ".";
    else {
      s.trail.push(i);
      message = "Crossed to " + names[i] + ".";
      if (i === 5) {
        s.walks[s.walkNo] = { trail: s.trail.slice(), tool: "dispatch" };
        message =
          "Parcel delivered. The route you walked proves today’s promise.";
      }
    }
  } else if (s.floor === 1) {
    if (s.labs[s.labNo]) return;
    const lab = labs[s.labNo],
      record = { after: s.after, lenses: s.seen.slice(), witness: i };
    if (s.after !== lab.after)
      message = "Check the bridge switches against Michi’s tide report.";
    else if (!lab.lenses.every((k) => s.seen.includes(k)))
      message = "Read the keepers named on this puzzle, then tap your witness.";
    else if (!goodLab(record, s.labNo))
      message = "Trace the arrows again. " + lab.brief;
    else {
      s.labs[s.labNo] = record;
      message = [
        "Pier is the only lamp that loses its last incoming plank.",
        "Pond and Bell keep each other lit even though both entrances from town are raised.",
        "Plum → Bell still has a path from the bakery. The delivery promise survives.",
      ][s.labNo];
    }
  } else {
    const f = s.form,
      t = task(),
      r = inspect(t.before, t.after);
    if (f.phase === "mark") {
      if (!has(r.old, i)) message = "That lamp was already dark yesterday.";
      else {
        f.suspect ^= 1 << i;
        message = "Updated the inspection tags.";
      }
    } else if (f.phase === "light") {
      const lit = relight(r.survivors, f.relit, t.after);
      if (has(lit, i)) message = "That lamp already has evidence.";
      else if (!has(neighbors(lit, t.after), i))
        message = "No lit predecessor reaches " + names[i] + " on today’s map.";
      else {
        f.relit.push(i);
        message = "A grounded open crossing relit " + names[i] + ".";
      }
    }
  }
  render();
}
function act(a) {
  if (a === "home") {
    s.trail = [0];
    message = "Koko is back at the bakery for a fresh walk.";
  } else if (a === "hold") {
    const open = walks[s.walkNo];
    if (has(flood(1, open).lit, 5))
      message = "A grounded route still reaches the pier. Try walking it.";
    else {
      s.walks[s.walkNo] = { trail: s.trail.slice(), tool: "hold" };
      message =
        "Parcel held. Bell and Pond point to each other, but neither has a route from the bakery.";
    }
  } else if (a === "next-walk") {
    if (s.walkNo === 2) return go(1);
    s.walkNo++;
    s.trail = s.walks[s.walkNo]?.trail.slice() || [0];
    message = "";
  } else if (a.startsWith("gate-")) {
    s.after ^= 1 << Number(a.slice(5));
    s.lens = "";
    s.seen = [];
    message = "Tide report changed. Read the keepers again.";
  } else if (a.startsWith("lens-")) {
    s.lens = a.slice(5);
    if (!s.seen.includes(s.lens)) s.seen.push(s.lens);
    message = "The map is showing " + lensNames[s.lens] + ".";
  } else if (a === "next-lab") {
    if (s.labNo === 2) return go(2);
    s.labNo++;
    s.after = all;
    s.lens = "";
    s.seen = [];
    message = "";
  } else if (a === "mark") {
    const r = inspect(task().before, task().after);
    if (s.form.suspect !== r.suspect)
      message =
        s.form.suspect & ~r.suspect
          ? "One of your tags has no dependency on a removed crossing."
          : "The old map has another downstream lamp to inspect.";
    else {
      s.form.phase = "light";
      message =
        "Lifted the affected lamps. Use today’s bridges to prove which ones can return.";
    }
  } else if (a === "undo") {
    s.form.relit.pop();
    message = "Undid the last new light.";
  } else if (a === "settle") {
    const t = task(),
      r = inspect(t.before, t.after);
    if (relight(r.survivors, s.form.relit, t.after) !== r.root)
      message = "At least one more lamp has a grounded incoming crossing.";
    else {
      s.form.phase = "decide";
      message = "The lights have stopped spreading. Is the guest reachable?";
    }
  } else if (a === "dispatch" || a === "withhold") {
    const t = task(),
      decision = a === "dispatch" ? "dispatch" : "hold",
      rec = { ...jobResult(), tool: decision };
    if (!goodRepair(rec))
      message =
        "Check whether your guest’s island is lit before filing this receipt.";
    else if (!atlas) {
      loadBook();
      message = failed
        ? "Retry the SQLite book to file the receipt."
        : "Opening the SQLite map book. File the receipt when it is ready.";
    } else if (
      tool(atlas.grounded[t.after], t.target) !== decision ||
      atlas.grounded[t.after] !== inspect(t.before, t.after).root
    )
      message =
        "The saved reference disagrees with this repaired map. Review the tide settings.";
    else {
      s.form.tool = decision;
      s.form.phase = "done";
      if (s.free) {
        s.studio = rec;
        s.trip = null;
      } else s.repairs[s.jobNo] = rec;
      message =
        "Matched the SQLite map. " +
        verbs[decision] +
        " · " +
        names[t.target] +
        ".";
    }
  } else if (a === "retry") {
    loadBook();
    message = "Opening the SQLite map book.";
  } else if (a === "next-job") {
    s.jobNo++;
    s.form = blankRepair();
    message = "";
  } else if (a === "trip") {
    s.outing = true;
    s.floor = 2;
    s.footsteps = [0];
    message = "The courier is ready.";
    render();
    focusMap();
    return;
  } else if (a === "trip-home") {
    s.footsteps = [0];
    message = "Koko returned to the bakery.";
  } else if (a === "trip-deliver" || a === "trip-hold") {
    const trip = {
      trail: s.footsteps.slice(),
      tool: a === "trip-hold" ? "hold" : "dispatch",
    };
    if (goodTrip(trip, s.studio)) {
      s.trip = trip;
      message = "Filed the field observation with your custom receipt.";
    } else
      message =
        trip.tool === "hold"
          ? "The guest still has a route from town."
          : "Walk to the guest’s island before handing over the parcel.";
  } else if (a === "edit") {
    s.outing = false;
    render();
    $("reward").scrollIntoView({ block: "start" });
    document
      .querySelector('[data-act="before-0"]')
      .focus({ preventScroll: true });
    return;
  } else if (a.startsWith("before-") || a.startsWith("after-")) {
    const [side, idx] = a.split("-"),
      bit = 1 << Number(idx);
    if (side === "before") {
      s.editor.before ^= bit;
      if (s.editor.before & bit) s.editor.after |= bit;
      else s.editor.after &= ~bit;
      studioMessage =
        "Updated yesterday’s report and the starting state of that span.";
    } else if (s.editor.before & bit) {
      s.editor.after ^= bit;
      studioMessage = "Updated today’s report.";
    } else
      studioMessage =
        "This span was already closed yesterday. Open it in yesterday’s map to include it in a closure experiment.";
  } else if (a === "launch") {
    s.free = true;
    s.custom = { ...s.editor };
    s.form = blankRepair();
    return go(2);
  }
  render();
}
for (const [i, [x, y]] of places.entries()) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "stop";
  b.dataset.island = i;
  b.style.left = x + "%";
  b.style.top = y + "%";
  b.textContent = names[i];
  b.onclick = () => touchIsland(i);
  $("basin").append(b);
}
$("game").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.floor !== undefined) return go(Number(b.dataset.floor));
  if (!b.dataset.act) return;
  const a = b.dataset.act;
  act(a);
  if (["next-lab", "next-walk", "next-job", "mark", "settle"].includes(a))
    $("title").focus({ preventScroll: true });
  else if (!["launch", "edit"].includes(a) && !b.isConnected)
    document
      .querySelector('[data-act="' + a + '"]')
      ?.focus({ preventScroll: true });
});
$("studio").addEventListener("change", (e) => {
  if (e.target.id === "target") {
    s.editor.target = Number(e.target.value);
    save();
  }
});
$("journal").onclick = () => {
  const j = {
    format: s.format,
    walks: s.walks,
    labs: s.labs,
    repairs: s.repairs,
    studio: s.studio,
    trip: s.trip,
  };
  if (!journalOk(j)) return;
  const u = URL.createObjectURL(
      new Blob([JSON.stringify(j, null, 2)], { type: "application/json" }),
    ),
    a = document.createElement("a");
  a.href = u;
  a.download = "chidori-journal.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
};
restore();
render();
if (s.floor === 2) loadBook();
