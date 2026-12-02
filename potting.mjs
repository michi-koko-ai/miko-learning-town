import {
  openBeds,
  soilNames,
  policyNames,
  tournament,
} from "./examples/potting.mjs";
const $ = (id) => document.getElementById(id);
const key = "miko-potting-bench-v1";
const beds = ["Plum pot", "Moon pot"];
const verbs = {
  clip: "Read clip",
  finger: "Hand probe",
  water: "Pour once",
  wick: "Wick once",
};
const sample = ["clip", "water", "clip"];
function plant(i, label, reading, selected, interactive) {
  const tag = interactive ? "button" : "div";
  const attrs = interactive
    ? ' type="button" data-move="bed-' +
      i +
      '" aria-label="Walk to ' +
      beds[i] +
      '" aria-pressed="' +
      selected +
      '"'
    : "";
  return (
    "<" +
    tag +
    attrs +
    ' class="plant ' +
    (selected ? "selected" : "") +
    '"><span class="tag">' +
    beds[i] +
    '</span><span class="sprout" aria-hidden="true"><span></span><i></i></span><span class="vase vase' +
    i +
    '" aria-hidden="true"></span><b>' +
    label +
    "</b><small>" +
    reading +
    "</small></" +
    tag +
    ">"
  );
}
function btn(cmd, label, active) {
  return (
    '<button type="button" data-move="' +
    cmd +
    '"' +
    (typeof active === "boolean" ? ' aria-pressed="' + active + '"' : "") +
    ">" +
    label +
    "</button>"
  );
}
function receipt(item) {
  const action = verbs[item.action];
  return (
    beds[item.pot] +
    " · " +
    action +
    (item.reading === null
      ? " → action recorded"
      : " → " + soilNames[item.reading])
  );
}
function readSave() {
  try {
    const s = JSON.parse(localStorage.getItem(key));
    return {
      events: Array.isArray(s?.events) ? s.events : [],
      earned: s?.earned === true,
    };
  } catch {
    return { events: [], earned: false };
  }
}
let events = [],
  earned = false,
  phase,
  env,
  demo,
  target,
  policy,
  result,
  seenFault,
  lastInspection;
function reset() {
  phase = "demo";
  env = openBeds([0, 1]);
  demo = 0;
  target = 0;
  policy = "clock";
  result = null;
  seenFault = false;
  lastInspection = null;
}
function perform(cmd) {
  if (phase === "demo") {
    if (cmd === "demo" && demo < sample.length) {
      const item = env.step(0, sample[demo++]);
      return (
        receipt(item) +
        ". " +
        [
          "The reading reveals something the pot’s shape cannot tell you.",
          "Water changed the soil. The old slip is out of date.",
          "Damp. Michi can stop after one pour.",
        ][demo - 1]
      );
    }
    if (cmd === "shift" && demo === sample.length) {
      phase = "shift";
      env = openBeds([1, 0]);
      return "Your turn. The pot colors identify the seedlings. Use a sensor to learn what is under the surface.";
    }
  }
  if (phase === "shift") {
    if (cmd === "reset") {
      env = openBeds([1, 0]);
      target = 0;
      lastInspection = null;
      return "The two pots are back in their morning state.";
    }
    if (cmd === "bed-0" || cmd === "bed-1") {
      target = Number(cmd.slice(-1));
      return "Michi walks to the " + beds[target].toLowerCase() + ".";
    }
    if (Object.hasOwn(verbs, cmd)) {
      lastInspection = null;
      const item = env.step(target, cmd);
      return (
        receipt(item) +
        (item.reading === null
          ? ". Take a fresh reading after changing the soil."
          : ".")
      );
    }
    if (cmd === "grade") {
      lastInspection = env.harvest();
      if (lastInspection.healthy === 2 && lastInspection.claimed === 2) {
        phase = "rules";
        return "Two damp pots with fresh readings. Can the same rule handle a different morning?";
      }
      return (
        "Gardener’s check found " +
        lastInspection.healthy +
        " of 2 damp pots and " +
        lastInspection.claimed +
        " of 2 fresh damp readings. " +
        (lastInspection.healthy < 2
          ? "Water a dry pot or wick a soaked one."
          : "Read the changed pots once more.")
      );
    }
  }
  if (phase === "rules" || phase === "fault" || phase === "free") {
    if (cmd.startsWith("rule-") && Object.hasOwn(policyNames, cmd.slice(5))) {
      policy = cmd.slice(5);
      result = null;
      return (
        "Selected “" +
        policyNames[policy] +
        "”. Release the morning shifts to test it."
      );
    }
    if (cmd === "race") {
      result = tournament(policy, phase !== "rules");
      if (
        phase === "fault" &&
        policy === "clip" &&
        result.green > result.healthy
      )
        seenFault = true;
      return (
        result.healthy +
        " of 4 mornings finished with both pots damp. " +
        result.green +
        " of 4 had two green readings."
      );
    }
    if (cmd === "frost" && phase === "rules" && result?.healthy === 4) {
      phase = "fault";
      policy = "clip";
      result = null;
      return "Frost jammed the Plum clip on damp. Try the old clip rule and open a failed morning.";
    }
    if (
      cmd === "earn" &&
      phase === "fault" &&
      seenFault &&
      policy === "finger" &&
      result?.healthy === 4
    ) {
      phase = "free";
      earned = true;
      return "Koko pins the morning-glory charm to your apron. The hand probe caught the dry Plum pot.";
    }
  }
  return null;
}
function restore() {
  const saved = readSave();
  reset();
  events = [];
  earned = saved.earned;
  for (const cmd of saved.events)
    if (typeof cmd === "string" && perform(cmd) !== null) events.push(cmd);
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ events, earned }));
  } catch {}
}
const labTitle = {
  demo: "Michi shows you one pot",
  shift: "Keep both seedlings healthy",
  rules: "Race four spring mornings",
  fault: "Catch the frost sprite",
  free: "Morning-glory charm earned",
};
const goals = {
  demo: "Watch one complete agent turn. Michi will read the Plum pot, water it if it is dry, then check what changed.",
  shift:
    "Both pots must finish damp. Choose a pot, read its soil, and change only what it needs. Give Koko a fresh reading for each pot.",
  rules:
    "Choose a policy, the rule for picking an action from a reading. Test the same rule on every dry or damp starting pair.",
  fault:
    "The Plum clip now says damp for every soil state. Run the clip rule to expose the error, then find a rule that keeps all four mornings healthy.",
  free: "Try the other policies with the stuck clip. Open a morning to compare what Michi saw with the soil Koko inspected.",
};
const phaseLabel = {
  demo: "Worked example",
  shift: "Your first agent shift",
  rules: "Compare policies",
  fault: "Sensor fault",
  free: "Open greenhouse",
};
function render(msg = "") {
  $("shift").textContent = phaseLabel[phase];
  $("mission").textContent = labTitle[phase];
  $("goal").textContent = goals[phase];
  $("response").textContent = msg;
  let scene = "",
    next = "";
  if (phase === "demo" || phase === "shift") {
    const { slips, trail, pours } = env.view();
    const pots = (phase === "demo" ? [0] : [0, 1])
      .map((i) => {
        const slip = slips[i];
        return plant(
          i,
          slip ? soilNames[slip.reading] : "No fresh reading",
          slip
            ? slip.sensor === "clip"
              ? "Clip reading"
              : "Hand reading"
            : "Soil hidden",
          target === i,
          phase === "shift",
        );
      })
      .join("");
    scene = '<div class="sill">' + pots + "</div>";
    if (phase === "demo") {
      scene +=
        '<ol class="steps">' +
        ["Read the clip", "Water the dry pot", "Check the result"]
          .map(
            (v, i) =>
              '<li class="' +
              (i < demo ? "done" : i === demo ? "current" : "") +
              '">' +
              v +
              (i < demo ? " ✓" : "") +
              "</li>",
          )
          .join("") +
        "</ol>";
      next =
        demo < 3
          ? btn(
              "demo",
              [
                "Read the Plum clip",
                "Tip Michi’s watering can",
                "Read the soil again",
              ][demo],
            )
          : btn("shift", "Take over two pots →");
    } else {
      scene +=
        '<div class="controls" aria-label="Garden tools">' +
        Object.entries(verbs)
          .map(([id, v]) => btn(id, v))
          .join("") +
        "</div>";
      if (lastInspection)
        scene +=
          '<p class="inspection"><b>Koko’s soil inspection</b> ' +
          lastInspection.soil
            .map((n, i) => beds[i] + " · " + soilNames[n])
            .join(" / ") +
          "</p>";
      next =
        btn("grade", "Call Koko to inspect") +
        btn("reset", "Reset this morning");
    }
    scene +=
      '<div class="ledger"><strong>Bench log · ' +
      pours +
      " pour" +
      (pours === 1 ? "" : "s") +
      "</strong><ol>" +
      trail
        .slice(-4)
        .map((e) => "<li>" + receipt(e) + "</li>")
        .join("") +
      "</ol></div>";
  } else {
    scene =
      (phase === "fault" || phase === "free"
        ? '<div class="pest"><i aria-hidden="true"></i><span><b>Frost sprite</b> · Plum’s clip is stuck on damp.</span></div>'
        : "") +
      '<div class="policies">' +
      Object.entries(policyNames)
        .map(([id, v]) => btn("rule-" + id, v, policy === id))
        .join("") +
      "</div>";
    const summary = {
      clock: "Pour once into each pot, then read both clips.",
      leave: "Leave the soil alone, then read both clips.",
      clip: "Read the clip. Water dry soil, wick soaked soil and take a final clip reading.",
      finger:
        "Use the independent hand probe. Water dry soil, wick soaked soil and take a final hand reading.",
    };
    scene +=
      "<p>" +
      summary[policy] +
      '</p><div class="controls">' +
      btn("race", "Run four mornings") +
      "</div>";
    if (result) {
      scene +=
        '<div class="scores"><b>' +
        result.healthy +
        "/4 healthy mornings</b><b>" +
        result.green +
        "/4 green reports</b><b>" +
        result.pours +
        ' total pours</b></div><div class="runs">' +
        result.runs
          .map(
            (r, i) =>
              "<details><summary>Morning " +
              (i + 1) +
              " · " +
              r.layout.map((n) => soilNames[n]).join(" + ") +
              " → " +
              (r.healthy === 2 ? "healthy" : "miss") +
              "</summary><ol>" +
              r.trail.map((e) => "<li>" + receipt(e) + "</li>").join("") +
              "</ol><b>Actual soil · " +
              r.soil.map((n) => soilNames[n]).join(" + ") +
              "</b></details>",
          )
          .join("") +
        "</div>";
    }
    if (phase === "rules" && result?.healthy === 4)
      next = btn("frost", "Meet the frost sprite →");
    if (
      phase === "fault" &&
      seenFault &&
      policy === "finger" &&
      result?.healthy === 4
    )
      next = btn("earn", "Collect the morning-glory charm");
    if (phase === "free")
      next =
        '<a class="button" href="walk.html#at/potting.html%23bench">Back to the street</a> ' +
        btn("replay", "Play again");
  }
  if (phase === "free")
    scene =
      '<figure class="reward"><img src="assets/reward-garden.webp" width="720" height="480" alt="Michi and Koko inspecting the healthy seedlings in their moonlit nursery."><figcaption><b>Morning-glory charm</b><br>Two healthy pots, even with a frozen clip.</figcaption></figure>' +
      scene;
  $("scene").innerHTML = scene;
  $("next").innerHTML = next;
}
restore();
render();
$("game").addEventListener("click", (e) => {
  const el = e.target.closest("[data-move]");
  if (!el) return;
  const cmd = el.dataset.move,
    oldPhase = phase;
  if (cmd === "replay" && phase === "free") {
    reset();
    events = [];
    save();
    render("The bench is ready. Your charm stays in the passport.");
    $("mission").focus();
    return;
  }
  const msg = perform(cmd);
  if (msg === null) return;
  events.push(cmd);
  save();
  render(msg);
  const applied = cmd === "demo" && demo === 2 ? "water" : cmd;
  if (applied === "water" || applied === "wick") {
    $("scene")
      .querySelector(".plant.selected")
      ?.classList.add("used-" + applied);
  }
  if (oldPhase !== phase) $("mission").focus();
  else {
    const replacement =
      $("game").querySelector('[data-move="' + cmd + '"]') ||
      $("next").querySelector("button");
    replacement?.focus({ preventScroll: true });
  }
});
window.addEventListener("storage", (e) => {
  if (e.key === key || e.key === null) {
    restore();
    render("The other window updated the bench.");
  }
});
