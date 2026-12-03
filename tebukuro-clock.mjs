export function openPlatformClock(pi, award) {
  const id = (name) => document.getElementById(name);
  const names = {
    K: "Check in Koko",
    M: "Check in Michi",
    k: "Open Koko’s drawer",
    m: "Open Michi’s drawer",
  };
  const policy = () => id("binding").value;
  const matches = (sequence, binding) =>
    pi.shifts.find(
      (s) => s.binding === binding && s.schedule.startsWith(sequence),
    );
  let sequence = "",
    opposite;
  function paint() {
    const shift = matches(sequence, policy());
    const beats = shift.events.slice(0, sequence.length);
    [...id("bells").children].forEach((lamp, i) => {
      const event = beats[i];
      lamp.className = event
        ? event.kind === "admit"
          ? "arrived"
          : event.correct
            ? "delivered"
            : "missed"
        : "";
      lamp.textContent =
        i +
        1 +
        " · " +
        (event
          ? names[event.move] +
            (event.kind === "serve" ? " → " + event.answer : "")
          : "Ready");
    });
    for (const b of document.querySelectorAll("[data-beat]")) {
      const v = b.dataset.beat;
      b.disabled =
        sequence.includes(v) ||
        (v === v.toLowerCase() && !sequence.includes(v.toUpperCase()));
    }
    const last = beats.at(-1);
    id("beat-result").textContent = !last
      ? "Try checking in both guests before you open either drawer."
      : last.kind === "admit"
        ? last.guest +
          " checks in with " +
          last.badge +
          ". " +
          (policy() === "desk-board"
            ? "The shared board now shows this tag."
            : "This tag stays on that order.")
        : last.guest +
          "’s clerk read " +
          last.read.shelf +
          " and handed over " +
          last.answer +
          ". " +
          (last.correct
            ? "The mittens fit."
            : "Those mittens belong to the other guest.");
    const complete = sequence.length === 4;
    id("binding").disabled = sequence.length > 0 && !complete;
    id("replay").disabled = !complete;
    id("reset-shift").disabled = !sequence;
    if (!complete) {
      id("score").textContent = "";
      return;
    }
    let note = shift.delivered + " of 2 orders got the right mittens. ";
    if (
      opposite &&
      opposite.schedule === shift.schedule &&
      opposite.delivered !== shift.delivered
    ) {
      award("clock");
      note +=
        "Same four bells, different result. The per-order binding fixed the crossed delivery. Station clock earned!";
    } else if (sequence[1] === sequence[1].toLowerCase())
      note +=
        "Both orders ran one at a time. Try checking in both guests first.";
    else
      note +=
        "Keep these four bells and replay with the other setup to compare.";
    id("score").textContent = note;
  }
  for (const b of document.querySelectorAll("[data-beat]"))
    b.onclick = () => {
      sequence += b.dataset.beat;
      paint();
    };
  id("binding").onchange = () => {
    opposite =
      sequence.length === 4
        ? matches(
            sequence,
            policy() === "per-order" ? "desk-board" : "per-order",
          )
        : undefined;
    paint();
  };
  id("reset-shift").onclick = () => {
    sequence = "";
    opposite = undefined;
    paint();
  };
  id("replay").onclick = () => {
    opposite = matches(sequence, policy());
    id("binding").value =
      policy() === "desk-board" ? "per-order" : "desk-board";
    paint();
  };
  id("binding").disabled = false;
  paint();
  for (const shared of pi.shifts.filter((s) => s.binding === "desk-board")) {
    const row = document.createElement("tr");
    for (const data of [
      [...shared.schedule].map((x) => names[x]).join(" → "),
      shared.delivered + "/2",
      matches(shared.schedule, "per-order").delivered + "/2",
    ]) {
      const td = document.createElement("td");
      td.textContent = data;
      row.append(td);
    }
    id("all-shifts").append(row);
  }
  const inspection = [
    {
      schedule: "KMkm",
      guest: "Koko",
      other: "Michi",
      text: "Koko checks in first. Michi checks in second. Koko’s clerk reads before Michi’s.",
    },
    {
      schedule: "MKmk",
      guest: "Michi",
      other: "Koko",
      text: "A second slip! Michi checks in first this time. Koko checks in second. Michi’s clerk reads first.",
    },
  ];
  let caseIndex = 0;
  function inspector() {
    const current = inspection[caseIndex],
      shift = matches(current.schedule, "desk-board");
    const event = shift.events.find(
      (e) => e.kind === "serve" && e.guest === current.guest,
    );
    id("inspect-slip").textContent =
      current.text + " Locate the first wrong value.";
    id("pi-event").textContent = JSON.stringify(event.eventResult, null, 2);
    id("pi-wire").textContent = JSON.stringify(
      pi.inspectorWire[current.schedule],
      null,
      2,
    );
    id("inspect-choices").replaceChildren();
    id("inspector").classList.remove("caught");
    const options = [
      [
        "Proposed compartment · mittens",
        "The guest asked for mittens, and both models chose the right compartment.",
      ],
      ["Shelf read locally · " + event.read.shelf, ""],
      [
        "Tool output · " + event.answer,
        "The reply already contains the other guest’s mittens. Look one step earlier.",
      ],
    ];
    if (caseIndex === 1) options.reverse();
    for (const [label, hint] of options) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.onclick = () => {
        if (hint) {
          id("inspect-result").textContent = hint;
          return;
        }
        id("inspector").classList.add("caught");
        id("inspect-result").textContent =
          "Found it. " +
          current.guest +
          "’s tool picked up " +
          current.other +
          "’s tag before it read the drawer.";
        for (const choice of id("inspect-choices").children)
          choice.disabled = true;
        const next = document.createElement("button");
        next.type = "button";
        next.textContent =
          caseIndex === 0
            ? "Inspect the other arrival order →"
            : "Restamp the claim slips";
        if (caseIndex === 1) {
          award("snow");
          id("inspect-result").textContent += " Snow sprite pin earned!";
        }
        next.onclick = () => {
          caseIndex = (caseIndex + 1) % inspection.length;
          id("inspect-result").textContent = "";
          inspector();
          id("inspect-choices").firstElementChild.focus();
        };
        id("inspect-choices").append(next);
      };
      id("inspect-choices").append(b);
    }
  }
  inspector();
}
