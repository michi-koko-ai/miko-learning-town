// Rendering for the removable parts in Koko's first-agent workbench.
const sockets = {
  model: ["Model", "Choose a move"],
  harness: ["Harness", "Check and dispatch"],
  tool: ["Register tool", "Read today's clue"],
  checkpoint: ["Runtime checkpoint", "Save across shifts"],
};
const predictions = {
  missing: "A permitted lookup with no reader",
  lost: "A clue seen by the first worker and lost by the next",
  goal: "Only the goal on the pinboard",
  proposal: "A proposed call waiting to run",
};
const commissions = [
  {
    job: "The baker gives you the words “plum” and “snow.” Write a new two-line invitation.",
    answer: "model",
    why: "All the ingredients are in the request. One generation produces the invitation.",
  },
  {
    job: "Print the same three shelf labels at opening time every day.",
    answer: "workflow",
    why: "The printer can follow the same three steps each morning.",
  },
  {
    job: "Investigate a missing parcel. Follow a scan, a keeper’s note or a guest’s new lead. The next useful lookup depends on what you discover.",
    answer: "agent",
    why: "A tool-using agent can pick the next lead from new evidence. Give it allowed tools and a handoff when the trail runs out.",
  },
];
const key = "miko-picnic-parts-v1";
const button = (kind, value, label, attrs = "") =>
  '<button type="button" data-kit-' +
  kind +
  '="' +
  value +
  '" ' +
  attrs +
  ">" +
  label +
  "</button>";

function readPassport() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    const repaired = new Set(
      Array.isArray(data?.repaired)
        ? data.repaired.filter((part) => Object.hasOwn(sockets, part))
        : [],
    );
    const jobs =
      repaired.size === 4 && Number.isInteger(data.jobs)
        ? Math.max(0, Math.min(3, data.jobs))
        : 0;
    return { repaired, jobs };
  } catch {
    return { repaired: new Set(), jobs: 0 };
  }
}

export function createPartsTray(stage, runTrial) {
  const passport = readPassport();
  let day = 0,
    selected = null,
    prediction = null,
    repairedTrial = false,
    jobFeedback = "",
    tabOnly = false,
    followedLink = false;
  function save() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          repaired: [...passport.repaired],
          jobs: passport.jobs,
        }),
      );
    } catch {
      tabOnly = true;
    }
  }
  function routeMap(observed) {
    const labels = [
      "Goal",
      "Proposal",
      "Dispatch",
      "Clue",
      "Restore",
      "Receipt",
    ];
    const stop = observed.receipt ? labels.length : observed.trace.length - 1;
    const lamps = labels.map((label, i) => {
      const state = i < stop ? "reached" : i === stop ? "stopped" : "waiting";
      const symbol =
        state === "reached" ? "✓" : state === "stopped" ? "×" : "·";
      return (
        '<li data-lamp="' +
        state +
        '"><span aria-hidden="true">' +
        symbol +
        "</span><b>" +
        label +
        "</b><small>" +
        state +
        "</small></li>"
      );
    });
    return (
      '<ol class="kit-route" aria-label="How far the clue traveled">' +
      lamps.join("") +
      "</ol>"
    );
  }
  function draw(focus) {
    const host = stage.querySelector(".kit-content");
    if (!host) return;
    const trial = selected ? runTrial(day, selected) : null;
    const correct = prediction && trial?.end === prediction;
    const showTrace = repairedTrial || prediction;
    const observed = repairedTrial ? runTrial(day) : trial;
    const tabs = Object.entries(sockets)
      .map(([id, [label, action]]) =>
        button(
          "part",
          id,
          "<b>" + label + "</b><small>" + action + "</small>",
          'aria-label="Unplug ' +
            label +
            '" aria-pressed="' +
            (selected === id && !repairedTrial) +
            '"',
        ),
      )
      .join("");
    const trace = showTrace
      ? routeMap(observed) +
        '<ol class="kit-trace" aria-label="What the two workers observed">' +
        observed.trace.map((s) => "<li>" + s + "</li>").join("") +
        "</ol>"
      : "";
    const question =
      trial && !repairedTrial
        ? '<h4 tabindex="-1" class="kit-question">With the ' +
          sockets[selected][0].toLowerCase() +
          ' unplugged, which evidence survives?</h4><div class="kit-guesses">' +
          Object.entries(predictions)
            .map(([id, label]) =>
              button(
                "guess",
                id,
                label,
                'aria-pressed="' + (prediction === id) + '"',
              ),
            )
            .join("") +
          "</div>"
        : "";
    let feedback = "";
    if (repairedTrial)
      feedback =
        "<strong>Both shifts completed the run.</strong> " + observed.receipt;
    else if (prediction)
      feedback = correct
        ? "<strong>You found the break.</strong> Fit the part back and compare the two shifts."
        : "<strong>Read the last trace entry.</strong> It shows what was left when the search stopped. Try another prediction.";
    const nextJob = commissions[passport.jobs];
    const mastery =
      passport.repaired.size < 4
        ? ""
        : '<section class="kit-commission"><h4 tabindex="-1" class="kit-job-title">' +
          (nextJob
            ? "A job from outside the bakery"
            : "You earned Koko’s mechanic bell!") +
          "</h4>" +
          (nextJob
            ? "<p>" +
              nextJob.job +
              '</p><p>Which helper would you build for this job?</p><div class="kit-guesses">' +
              [
                ["model", "One model reply"],
                ["workflow", "A fixed workflow"],
                ["agent", "A tool-using agent"],
              ]
                .map(([id, label]) => button("job", id, label))
                .join("") +
              "</div>"
            : '<div class="kit-prize" aria-hidden="true"><i></i><b>🔔</b></div><p>You traced four failures and matched three real jobs to a design. The missing-parcel investigation uses the same loop as Koko’s search.</p><p><a href="school.html#roadmap">Choose your next course</a> · <a href="field-note-102.html">Read the illustrated lesson</a></p>') +
          '<p role="status" class="kit-job-feedback">' +
          jobFeedback +
          "</p></section>";
    host.innerHTML =
      '<p>Michi gets one register read. At shift change the register closes. Koko must finish from the saved case. Unplug a part and predict what she can recover.</p><div class="kit-sockets">' +
      tabs +
      "</div>" +
      question +
      '<p tabindex="-1" class="kit-feedback" role="status">' +
      feedback +
      "</p>" +
      trace +
      (correct && !repairedTrial
        ? button(
            "repair",
            selected,
            "Fit the " + sockets[selected][0].toLowerCase() + " back in →",
          )
        : "") +
      '<p class="kit-stamps">Parts repaired · ' +
      passport.repaired.size +
      " / 4" +
      (passport.repaired.size === 4
        ? " · Commissions " + passport.jobs + " / 3"
        : "") +
      (tabOnly ? " · Saved in this tab" : "") +
      "</p>" +
      mastery;
    if (focus) host.querySelector(focus)?.focus({ preventScroll: true });
  }
  stage.addEventListener("click", (event) => {
    const b = event.target.closest(".kit-content button");
    if (!b) return;
    if (b.dataset.kitPart) {
      selected = b.dataset.kitPart;
      prediction = null;
      repairedTrial = false;
      draw(".kit-question");
    } else if (b.dataset.kitGuess) {
      prediction = b.dataset.kitGuess;
      draw(".kit-feedback");
    } else if (b.dataset.kitRepair) {
      repairedTrial = true;
      passport.repaired.add(selected);
      save();
      draw(".kit-feedback");
    } else if (b.dataset.kitJob) {
      const job = commissions[passport.jobs];
      if (!job) return;
      if (job.answer === b.dataset.kitJob) {
        passport.jobs++;
        jobFeedback = "Last commission signed. " + job.why;
        save();
        draw(".kit-job-title");
      } else {
        jobFeedback = [
          "The baker supplied both words. Which helper can finish in a single answer?",
          "All three labels and their order are known before work starts.",
          "Which helper can choose a different tool when a guest supplies a new lead?",
        ][passport.jobs];
        draw('[data-kit-job="' + b.dataset.kitJob + '"]');
      }
    }
  });
  return {
    mount(board, activeDay) {
      if (day !== activeDay) {
        selected = null;
        prediction = null;
        repairedTrial = false;
      }
      day = activeDay;
      const deep =
        !followedLink &&
        new URLSearchParams(location.search).get("lab") === "parts";
      if (deep) followedLink = true;
      board.insertAdjacentHTML(
        "afterend",
        '<details class="kit-tray"' +
          (deep ? " open" : "") +
          '><summary>Unplug a part of Koko’s agent <span>Model · Harness · Tool · Runtime</span></summary><div class="kit-content"></div></details>',
      );
      draw();
      if (deep)
        requestAnimationFrame(() =>
          stage.querySelector(".kit-tray summary")?.focus(),
        );
    },
  };
}
