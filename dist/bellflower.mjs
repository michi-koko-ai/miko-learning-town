import {
  shops,
  tickets,
  policies,
  replay,
  call,
  propose,
  compare,
} from "./examples/bellflower-run.mjs";

const STORE = "miko-bellflower-v1";
const names = Object.fromEntries(
  Object.entries(shops).map(([id, shop]) => [shop.door, id]),
);
const actions = {
  collect: "Pick up bun and read slip",
  offer: "Offer bun here",
  ask: "Ask baker to investigate",
};
const aims = [
  "Start an agent run. A proposal becomes an action when the harness calls a tool.",
  "Use a fresh observation. Two similar orders can lead to different doors.",
  "Replan after a tool reply. A forwarding slip changes the next allowed destination.",
  "Carry state across places. Keep the revised slip while crossing to the lantern.",
  "Recognize missing evidence. A human handoff needs its own outcome in the record.",
];
const lessons = [
  "A customer wants a parcel delivered. A model can suggest a desk, but the receiver must sign.",
  "A support agent looks up the current pickup desk for each order, even when yesterday’s orders looked alike.",
  "An appointment agent reads a room change from the calendar and updates its next action.",
  "A courier worker can restart between calls. Its saved order and newest address tell the next worker where to continue.",
  "A support agent opens an investigation when tracking loses the recipient. That case stays open until someone confirms delivery.",
];
const needComparisons = ["fixed:3", "feedback:2", "feedback:3"];
function safeRead() {
  try {
    return JSON.parse(localStorage.getItem(STORE)) || {};
  } catch {
    return {};
  }
}
function matching(where, run) {
  if (!where || run.status !== "running") return null;
  if (where === "bakery") {
    if (!run.revision) return "collect";
    if (run.revision === 2 && !run.authorized) return "ask";
  } else if (run.revision) return "offer";
  return null;
}
export function bunRun(travel) {
  const $ = (id) => document.getElementById(id);
  const panel = $("bun-errand"),
    frame = $("street-frame"),
    hud = $("bun-hud");
  const intro = document.createElement("section");
  intro.id = "bun-intro";
  intro.hidden = true;
  frame.before(intro);
  const compactMap = matchMedia("(max-width:700px)");
  function dockOrder() {
    if (compactMap.matches) frame.after(hud);
    else frame.append(hud);
  }
  compactMap.addEventListener("change", dockOrder);
  dockOrder();
  hud.innerHTML =
    '<span id="bun-map-place"></span><strong id="bun-map-note"></strong><button id="bun-map-act" type="button">Read order</button><button id="bun-log" type="button">Order book ↓</button>';
  $("bun-map-act").onclick = () => interact(travel.current());
  $("bun-log").onclick = () => panel.scrollIntoView({ block: "start" });
  const save = safeRead();
  const runs = tickets.map((job, i) => replay(job, save.runs?.[i]));
  const completed = (r) => ["delivered", "referred"].includes(r.status);
  const indexMax = runs.findIndex((r) => !completed(r));
  let index = Number.isInteger(save.index)
    ? Math.min(Math.max(0, save.index), indexMax < 0 ? 4 : indexMax)
    : 0;
  let seen = new Set(
    Array.isArray(save.seen)
      ? save.seen.filter((v) => /^(fixed|first|feedback):[23]$/.test(v))
      : [],
  );
  let won = Boolean(
    save.won &&
    runs.every(completed) &&
    needComparisons.every((k) => seen.has(k)),
  );
  let active = false,
    near = "",
    status = "",
    latest = null;
  const job = () => tickets[index],
    run = () => runs[index],
    place = () => names[near];
  function persist() {
    try {
      localStorage.setItem(
        STORE,
        JSON.stringify({
          index,
          runs: runs.map((r) =>
            r.events.map(({ tool, where }) => ({ tool, where })),
          ),
          seen: [...seen],
          won,
        }),
      );
    } catch {
      status =
        "This browser could not save. The order still works in this tab.";
    }
  }
  function toggleUrl(on) {
    const u = new URL(location.href);
    if (on) {
      u.searchParams.set("lesson", "bun-run");
      u.hash = "";
    } else u.searchParams.delete("lesson");
    history.replaceState(history.state, "", u);
  }
  function progress() {
    return (
      '<ol class="bun-stamps" aria-label="Delivery book">' +
      tickets
        .map(
          (j, i) =>
            "<li" +
            (i === index ? ' aria-current="step"' : "") +
            "><span>" +
            (completed(runs[i]) ? "✿" : "◇") +
            "</span> " +
            j.id +
            "</li>",
        )
        .join("") +
      "</ol>"
    );
  }
  function heading() {
    intro.innerHTML =
      '<div><p class="bun-over">Bakery Lane · Walking lesson ' +
      (index + 1) +
      ' of 5</p><h2 id="bun-title">Bellflower Bun Run</h2><p><b>Your problem</b> Koko has one bun. Where is the keeper who can sign for it?</p><p><b>You’ll learn</b> ' +
      aims[index] +
      '</p></div><div class="bun-paper"><b>How an agent works</b><ol class="bun-flow"><li>Goal</li><li>Model proposes</li><li>Harness checks</li><li>Tool replies</li><li>Choose again</li></ol><small>Runtime · Runs each turn and saves the latest slip. This town uses a scripted courier in the model’s role.</small></div>';
  }
  function destination() {
    const step = propose(run().events);
    if (run().status === "delivered")
      return "Signed delivery · " + run().receipt;
    if (run().status === "referred")
      return "Open investigation · " + run().caseNumber;
    if (run().status === "exhausted")
      return "Tool budget used · Retry at the bakery";
    if (step.tool === "collect")
      return "At the bakery, pick up the bun and read the order.";
    if (index >= 2 && run().revision > 0)
      return "Read the latest reply and choose your next door.";
    if (step.tool === "ask")
      return "Return to the bakery to open an investigation.";
    return "Carry the bun to " + shops[step.where].name + ".";
  }
  function position(door) {
    near = door;
    const where = place(),
      tool = matching(where, run());
    const loc = where ? shops[where].name : "On the path";
    const bag = run().revision && !completed(run());
    frame.classList.toggle("bun-carry", Boolean(bag));
    const line = "✿ " + (bag ? "Bun in bag" : "Courier shift") + " · " + loc;
    const mapPlace = $("bun-map-place"),
      mapNote = $("bun-map-note"),
      mapAct = $("bun-map-act");
    if (mapPlace.textContent !== line) mapPlace.textContent = line;
    const recent = run().events.at(-1);
    const note =
      index >= 2 && recent && run().status === "running"
        ? recent.note
        : destination();
    if (mapNote.textContent !== note) mapNote.textContent = note;
    mapAct.hidden = !tool;
    if (tool && mapAct.textContent !== actions[tool])
      mapAct.textContent = actions[tool];
    if (!$("bun-act")) return;
    const act = $("bun-act"),
      label = tool ? actions[tool] : "Walk to a delivery door";
    if (act.textContent !== label) act.textContent = label;
    act.disabled = !tool;
    const standing = $("bun-standing");
    if (standing.textContent !== loc) standing.textContent = loc;
  }
  function routeButtons() {
    const step = propose(run().events);
    if (run().status !== "running" || !step) return "";
    if (step.where === "bridge")
      return '<button data-bun="bridge">Take the path to Willow Footbridge</button><small>On the bridge, tap the middle lantern or walk up to it.</small>';
    return '<button data-bun="map">Walk on the map ↑</button>';
  }
  function desk() {
    const r = run(),
      event = r.events.at(-1);
    const suggested = propose(r.events);
    const hint =
      r.status === "running" && suggested
        ? "<details><summary>Ask Michi for a hint</summary><p>My proposal is " +
          actions[suggested.tool].toLowerCase() +
          " at " +
          shops[suggested.where].name +
          ". Check the newest slip before you go.</p></details>"
        : "";
    const trace = r.events
      .map(
        (e, i) =>
          "<li><b>" +
          String(i + 1) +
          ". " +
          e.tool +
          "(" +
          e.where +
          ")</b> → " +
          e.note +
          "</li>",
      )
      .join("");
    let next = "";
    if (completed(r) && index < tickets.length - 1)
      next =
        '<button data-bun="next">Take order ' +
        tickets[index + 1].id +
        " →</button>";
    if (r.status === "exhausted")
      next =
        '<p>Five calls spent. The keeper still has no delivery receipt. Walk a fresh copy of this order and use the latest signed slip.</p><button data-bun="retry">Retry this order</button>';
    panel.innerHTML =
      '<div class="bun-book">' +
      progress() +
      "<h3>" +
      job().id +
      " · " +
      job().title +
      '</h3><div class="bun-columns"><section><p class="bun-over">Your next move</p><p id="bun-direction">' +
      destination() +
      "</p>" +
      hint +
      '<p>Tap a building sign to walk there, then use the action below. Keyboard players can move with the arrows and press E at a door.</p><p>Standing at <strong id="bun-standing"></strong> · ' +
      r.events.length +
      " / " +
      r.budget +
      ' tool calls</p><div class="bun-controls">' +
      (r.status === "running"
        ? '<button id="bun-act" class="bun-primary" data-bun="act"></button>' +
          routeButtons()
        : "") +
      next +
      '</div></section><section class="bun-slip"><p class="bun-over">Latest tool reply</p><p id="bun-slip">' +
      (event
        ? event.note
        : "Your bag is empty. The signed order is waiting at the bakery.") +
      "</p><details><summary>Read the runtime record (" +
      r.events.length +
      ")</summary><ol>" +
      (trace || "<li>No tool has run yet.</li>") +
      '</ol></details></section></div><p class="bun-example"><b>Outside town</b> ' +
      lessons[index] +
      '</p><details><summary>How would I build this?</summary><p>Give the agent a goal and a stopping rule. Pass the newest tool reply to the model. The harness checks the requested action and its inputs. A tool reads the order, offers the parcel or opens a case. The runtime stores the call and its reply so the next turn can resume.</p><p>For B03 the first slip says school → the school issues a revised slip → the archive signs. A proposed route alone cannot prove receipt.</p><button data-bun="lane">Find Bakery Lane again</button> · <a href="school.html#first-agent">Build the four parts at agent school</a> · <a href="field-note-114.html">Read the research and flow diagram</a></details><div id="bun-audit"></div><p id="bun-message" role="status"></p><button data-bun="pause">Pause and explore town</button></div>';
    position(travel.current());
    if (runs.every(completed)) audit();
    $("bun-message").textContent = status;
  }
  function audit() {
    const a = $("bun-audit");
    a.innerHTML =
      '<section class="bun-exam"><p class="bun-over">Expert commission · Lantern inspector</p><h3>Which courier earns a delivery receipt?</h3><p>Run all eight orders with the same starting desks and destinations. Try the printed route with three calls, then read every reply with two and three calls. A human investigation still has an open delivery.</p><label>Courier <select id="bun-policy">' +
      Object.entries(policies)
        .map(([k, v]) => '<option value="' + k + '">' + v + "</option>")
        .join("") +
      '</select></label> <label>Tool budget <select id="bun-budget"><option>3</option><option>2</option></select></label> <button data-bun="compare">Run eight orders</button><div id="bun-results"></div><p id="bun-trials"></p><p><b>With feedback and three calls, what can Koko promise?</b></p><div class="bun-controls"><button data-bun="guess-all">Eight signed deliveries</button><button data-bun="guess-split">Six signed deliveries and two open cases</button></div><section id="bun-reward"></section></section>';
    if (latest) {
      $("bun-policy").value = latest.policy;
      $("bun-budget").value = String(latest.budget);
      report();
    } else trials();
    if (won) reward();
  }
  function trials() {
    $("bun-trials").textContent =
      "Inspector’s trials · " +
      needComparisons
        .map((k) => {
          const [p, b] = k.split(":");
          return (seen.has(k) ? "✓ " : "○ ") + policies[p] + " (" + b + ")";
        })
        .join(" · ");
  }
  function report() {
    const { delivered, referred, results, calls } = latest.score;
    const rows = results
      .map(
        ({ job: j, run: r }) =>
          "<li>" +
          j.id +
          " · " +
          r.events
            .map((e) => e.tool + "(" + e.where + ") → " + e.kind)
            .join(" / ") +
          "</li>",
      )
      .join("");
    $("bun-results").innerHTML =
      "<p><b>" +
      delivered +
      " signed · " +
      referred +
      " referred · " +
      (8 - delivered - referred) +
      " unresolved</b><br>" +
      calls +
      " tool calls across eight orders.</p><details><summary>Inspect the eight traces</summary><ol>" +
      rows +
      "</ol></details>";
    trials();
  }
  function reward() {
    $("bun-reward").innerHTML =
      '<figure><img src="assets/bellflower-route.webp" alt="Michi and Koko carry a wrapped bun across the flower-lined bridge."><figcaption>Bellflower courier postcard · Four signed orders and one investigation on your shift</figcaption></figure><a href="assets/bellflower-route.webp" download="bellflower-courier.webp">Save your postcard</a> · <button data-bun="record">Save your run record</button> · <a download href="examples/bellflower-run.mjs">Download the courier program</a> · <a href="school.html#roadmap">Continue your study path</a>';
  }
  function notify(msg) {
    status = msg;
    $("bun-message").textContent = msg;
  }
  function interact(door) {
    const where = names[door];
    if (!where) return false;
    const tool = matching(where, run());
    if (!tool) {
      notify(
        "No pending tool call at " + shops[where].name + ". " + destination(),
      );
      return true;
    }
    runs[index] = call(job(), run(), tool, where);
    status = run().events.at(-1).note;
    persist();
    desk();
    return true;
  }
  function open() {
    active = true;
    status = "";
    toggleUrl(true);
    document.body.classList.add("on-bun-run");
    intro.hidden = panel.hidden = hud.hidden = false;
    $("bun-bakery-start").hidden = true;
    if (!run().events.length) travel.home();
    heading();
    desk();
    intro.scrollIntoView({ block: "start" });
  }
  function pause() {
    active = false;
    toggleUrl(false);
    document.body.classList.remove("on-bun-run");
    intro.hidden = panel.hidden = hud.hidden = true;
    frame.classList.remove("bun-carry");
    const cardIsBakery = new URL($("door-enter").href).hash === "#bakery";
    $("bun-bakery-start").hidden = !cardIsBakery;
    travel.focus();
  }
  panel.addEventListener("click", (e) => {
    const key = e.target.closest("[data-bun]")?.dataset.bun;
    if (!key) return;
    if (key === "act") interact(travel.current());
    if (key === "map") travel.focus();
    if (key === "bridge") {
      if (frame.dataset.kind !== "bridge") travel.bridge();
      travel.focus();
    }
    if (key === "lane") {
      travel.home();
      travel.focus();
    }
    if (key === "pause") pause();
    if (key === "next" || key === "retry") {
      if (key === "next") index++;
      else runs[index] = replay(job(), []);
      status = "";
      persist();
      travel.home();
      heading();
      desk();
      travel.focus();
    }
    if (key === "compare") {
      const policy = $("bun-policy").value,
        budget = Number($("bun-budget").value);
      latest = { policy, budget, score: compare(policy, budget) };
      seen.add(policy + ":" + budget);
      persist();
      report();
      notify("Inspector finished eight orders.");
    }
    if (key === "guess-all")
      notify(
        "Check the two smudged slips. Each has a case number. Did either keeper sign?",
      );
    if (key === "guess-split") {
      if (!needComparisons.every((k) => seen.has(k)))
        notify("Run the three marked trials to support your answer.");
      else {
        won = true;
        persist();
        reward();
        notify(
          "Courier seal earned. The signed receipts and open investigations are counted separately.",
        );
      }
    }
    if (key === "record") {
      const data = {
        town: "Bellflower Bun Run",
        street: runs,
        inspections: [...seen].map((k) => {
          const [policy, b] = k.split(":");
          return { policy, budget: Number(b), ...compare(policy, Number(b)) };
        }),
      };
      const u = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      const a = document.createElement("a");
      a.href = u;
      a.download = "bellflower-run.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    }
  });
  return {
    get active() {
      return active;
    },
    position,
    interact,
    open,
    pause,
  };
}
