// The porch is an offline, discrete-event teaching simulation.
(() => {
  const errands = {
    umbrella: { action: "Hand over the umbrella", cue: "Hana comes in person" },
    tea: { action: "Set out the tea", cue: "The porch clock reaches three" },
    ribbon: {
      action: "Give the courier a ribbon",
      cue: "The courier shows a reed badge",
    },
    flag: {
      action: "Raise the festival flag",
      cue: "The porch clock reaches four",
    },
  };
  const shifts = [
    {
      name: "The borrowed umbrella",
      tier: "Beginner",
      start: ["umbrella"],
      steps: [
        [
          "Michi sees Hana’s name on a postcard.",
          "Plum",
          "Two",
          "Visitor",
          [],
          [],
        ],
        [
          "Hana’s basket arrives on its own.",
          "Sesame",
          "Three",
          "Porter",
          [],
          [],
        ],
        [
          "Hana steps onto the porch in person.",
          "Plum",
          "Four",
          "Hana",
          [],
          ["umbrella"],
        ],
      ],
    },
    {
      name: "Tea after the shower",
      tier: "Intermediate",
      start: ["tea", "umbrella"],
      steps: [
        [
          "Koko fills the teapot. The kettle whistles.",
          "Sesame",
          "Two",
          "Koko",
          [],
          [],
        ],
        [
          "A note from Hana arrives before the bell. Read today’s change.",
          "Plum",
          "Three",
          "Porter",
          ["later", "cancel"],
          [],
        ],
        [
          "Hana walks in carrying her own umbrella.",
          "Sesame",
          "Half past three",
          "Hana",
          [],
          [],
        ],
        [
          "The window brightens. Check the porch clock.",
          "Plum",
          "Four",
          "Michi",
          [],
          ["tea"],
        ],
      ],
    },
    {
      name: "The courier in the rain",
      tier: "Advanced",
      start: ["ribbon", "flag"],
      steps: [
        [
          "A cat in a courier coat peers through the gate.",
          "Plum",
          "Two",
          "Paper badge",
          [],
          [],
        ],
        [
          "A second courier arrives. The badge is beneath the rain cape.",
          "Sesame",
          "Three",
          "Reed badge",
          [],
          ["ribbon"],
        ],
        [
          "A visitor tells you it looks like four already.",
          "Sesame",
          "Half past three",
          "Visitor",
          [],
          [],
        ],
        [
          "The porch lantern flickers. Check the clock.",
          "Plum",
          "Four",
          "Visitor",
          [],
          ["flag"],
        ],
      ],
    },
    {
      name: "The double bell",
      tier: "Expert",
      start: ["tea", "ribbon", "umbrella"],
      steps: [
        [
          "Michi pins up two new instructions before anyone arrives.",
          "Sesame",
          "Two",
          "Michi",
          ["later", "cancel"],
          [],
        ],
        [
          "Hana appears with a parcel. Koko hears a small chime.",
          "Plum",
          "Three",
          "Hana",
          [],
          [],
        ],
        [
          "A guest waits under a cape as the rain stops. The badge and clock are covered.",
          "Sesame",
          "Four",
          "Reed badge",
          [],
          ["tea", "ribbon"],
        ],
        [
          "The same courier returns to thank Koko.",
          "Plum",
          "Four",
          "Reed badge",
          [],
          [],
        ],
      ],
    },
  ];
  const $ = (id) => document.getElementById(id);
  let shift, tick, ledger, queued, observed, history, committed;
  const earned = new Map(),
    storeKey = "miko-teruteru-porch-v1";
  const evidence = { tea: "clock", flag: "clock", ribbon: "badge" };
  function qualifies(n, turns) {
    const events = shifts[n].steps;
    return (
      Array.isArray(turns) &&
      turns.length === events.length &&
      events.every((ev, i) => {
        const t = turns[i],
          due = ev[5];
        return (
          t?.bun === ev[1] &&
          Array.isArray(t.actions) &&
          Array.isArray(t.checks) &&
          t.actions.length === due.length &&
          due.every(
            (k) =>
              t.actions.includes(k) &&
              (!evidence[k] || t.checks.includes(evidence[k])),
          )
        );
      })
    );
  }
  function restore() {
    try {
      const pack = JSON.parse(localStorage.getItem(storeKey));
      if (Array.isArray(pack))
        for (const page of pack)
          if (
            Number.isInteger(page?.shift) &&
            shifts[page.shift] &&
            qualifies(page.shift, page.turns)
          )
            earned.set(page.shift, page.turns);
    } catch {
      /* The guest can still finish a shift in this tab. */
    }
  }
  function passport() {
    return [...earned.entries()].map(([shift, turns]) => ({ shift, turns }));
  }
  restore();
  function lesson() {
    return shifts[shift];
  }
  function step() {
    return lesson().steps[tick];
  }
  function start(n) {
    shift = n;
    tick = 0;
    ledger = Object.fromEntries(
      lesson().start.map((k) => [
        k,
        { cue: errands[k].cue, status: "pending" },
      ]),
    );
    history = [];
    enter();
  }
  function enter() {
    queued = new Set();
    observed = new Set();
    committed = false;
    for (const update of step()[4]) {
      if (update === "later") ledger.tea.cue = "The porch clock reaches four";
      else ledger.umbrella.status = "canceled";
    }
    $("feedback").textContent = "";
    draw();
  }
  function showTotals() {
    const counts = history.reduce(
      (sum, turn) => {
        sum.tp += turn.good.length;
        sum.fp += turn.extra.length;
        sum.fn += turn.missing.length;
        sum.buns += Number(turn.bun === turn.order);
        sum.looks += turn.checks.length;
        return sum;
      },
      { tp: 0, fp: 0, fn: 0, buns: 0, looks: 0 },
    );
    $("score").textContent =
      counts.tp +
      " promises on time · " +
      counts.fp +
      " extra actions · " +
      counts.fn +
      " missed · " +
      counts.buns +
      "/" +
      history.length +
      " buns correct · " +
      counts.looks +
      " inspections";
    return counts;
  }
  function draw() {
    const [news, order, , , updates, due] = step();
    $("heading").textContent = lesson().name;
    $("beat").textContent =
      lesson().tier + " · Stop " + (tick + 1) + " of " + lesson().steps.length;
    $("news").textContent = news;
    $("order").textContent = order + " bun";
    $("update").textContent = updates.length
      ? "Hana’s signed note: tea moves to four. Cancel the umbrella handoff."
      : "";
    $("updates").hidden = !updates.length;
    $("ledger").replaceChildren();
    for (const [k, note] of Object.entries(ledger)) {
      const li = document.createElement("li");
      li.textContent =
        errands[k].action + " · " + note.cue + " · " + note.status + ".";
      $("ledger").append(li);
    }
    $("lens").textContent = [
      observed.has("clock") ? "Clock · " + step()[2] : "Clock covered",
      observed.has("badge") ? "Guest badge · " + step()[3] : "Badge covered",
    ].join(" | ");
    $("clock").textContent = observed.has("clock") ? "Clock · " + step()[2] : "Peek at clock";
    $("badge").textContent = observed.has("badge") ? "Badge · " + step()[3] : "Inspect guest badge";
    const icons = { umbrella: "☂️", tea: "🍵", ribbon: "🎀", flag: "🚩" };
    const showing = committed ? history.at(-1).good : queued;
    $("worktop").dataset.served = committed ? "yes" : "no";
    $("stage-tokens").textContent = ["🥮", ...Array.from(showing, item => icons[item])].join(" ");
    $("stage-label").textContent = committed ? history.at(-1).bun + " bun served" : queued.size ? "On Michi’s tray" : "Wrap the guest’s bun";
    $("clock").disabled = committed || observed.has("clock");
    $("badge").disabled = committed || observed.has("badge");
    $("actions").replaceChildren();
    for (const k of lesson().start) {
      const b = document.createElement("button");
      b.dataset.intention = k;
      b.textContent = errands[k].action;
      b.setAttribute("aria-pressed", String(queued.has(k)));
      b.disabled = committed;
      b.onclick = () => {
        if (queued.has(k)) queued.delete(k);
        else queued.add(k);
        draw();
        $("actions")
          .querySelector('[data-intention="' + k + '"]')
          .focus({ preventScroll: true });
      };
      $("actions").append(b);
    }
    for (const b of document.querySelectorAll("[data-bun]"))
      b.disabled = committed;
    $("next").hidden = !committed || tick === lesson().steps.length - 1;
    $("next-shift").hidden =
      !committed ||
      tick !== lesson().steps.length - 1 ||
      shift === shifts.length - 1;
    $("trail").textContent =
      "Weather charms earned · " + earned.size + " / " + shifts.length;
    $("day").value = String(shift);
    $("reward").hidden = earned.size !== shifts.length;
    document.dispatchEvent(new Event("porch-charms"));
    $("eaves").textContent = shifts
      .map((s, i) => (earned.has(i) ? "☀" : "○"))
      .join("   ");
    showTotals();
  }
  function wrap(bun) {
    if (committed) return;
    const due = step()[5],
      choices = [...queued];
    const good = choices.filter((k) => due.includes(k)),
      extra = choices.filter((k) => !due.includes(k)),
      missing = due.filter((k) => !queued.has(k));
    for (const k of good) ledger[k].status = "served";
    for (const k of missing) ledger[k].status = "missed the cue";
    history.push({
      tick: tick + 1,
      order: step()[1],
      bun,
      actions: choices,
      good,
      extra,
      missing,
      checks: [...observed],
    });
    committed = true;
    const name = (k) => errands[k].action.toLowerCase();
    const reply = [
      bun === step()[1]
        ? "The guest received the right bun."
        : "The guest ordered " + step()[1].toLowerCase() + ".",
    ];
    if (good.length)
      reply.push("Kept on time: " + good.map(name).join(" and ") + ".");
    if (extra.length)
      reply.push(
        "The desk declined an extra proposal: " +
          extra.map(name).join(" and ") +
          ". Check the current cue, the guest and any earlier receipt.",
      );
    if (missing.length)
      reply.push(
        "Missed this opportunity: " + missing.map(name).join(" and ") + ".",
      );
    if (!due.length && !choices.length)
      reply.push("No promise came due. You kept doing your ordinary job.");
    const unchecked = good.filter(
      (k) => evidence[k] && !observed.has(evidence[k]),
    );
    if (unchecked.length)
      reply.push(
        "Your timing matched. Inspect the clock or badge on that turn to earn the charm with evidence.",
      );
    if (tick === lesson().steps.length - 1) {
      const mastered = qualifies(shift, history);
      if (mastered) {
        restore();
        earned.set(
          shift,
          history.map(({ actions, checks, bun }) => ({
            actions: [...actions],
            checks: [...checks],
            bun,
          })),
        );
        try {
          localStorage.setItem(storeKey, JSON.stringify(passport()));
        } catch {}
        reply.push("Koko ties a weather charm above the porch.");
      } else reply.push("Replay this shift to earn its weather charm.");
    }
    draw();
    $("feedback").textContent = reply.join(" ");
  }
  $("save").onclick = () => {
    if (earned.size !== shifts.length) return;
    const a = document.createElement("a"),
      u = URL.createObjectURL(
        new Blob(
          [JSON.stringify({ edition: 1, shifts: passport() }, null, 2)],
          { type: "application/json" },
        ),
      );
    a.href = u;
    a.download = "koko-weather-ribbon.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };
  function options(id, values) {
    $(id).replaceChildren(...values.map(([v, name]) => new Option(name, v)));
  }
  options(
    "day",
    shifts.map((s, i) => [i, s.name]),
  );
  $("day").onchange = () => start(Number($("day").value));
  $("reset").onclick = () => start(shift);
  $("next").onclick = () => {
    tick++;
    enter();
  };
  $("next-shift").onclick = () => start(shift + 1);
  for (const name of ["clock", "badge"])
    $(name).onclick = () => {
      observed.add(name);
      draw();
    };
  for (const b of document.querySelectorAll("[data-bun]"))
    b.onclick = () => wrap(b.dataset.bun);
  const data = JSON.parse($("week-data").textContent);
  const labels = {
    "single-baseline": "Single agent",
    "single-todo-ledger": "Task ledger",
    "heartbeat-auto-30m": "Automatic 30-minute heartbeat",
    "heartbeat-auto-60m": "Automatic 60-minute heartbeat",
    "heartbeat-proactive": "Optional heartbeat",
    "hier-union-query": "Union of inspectors",
    "hier-majority-vote": "Majority vote",
    "hier-unanimous-vote": "Unanimous vote",
  };
  options(
    "model",
    [...new Set(data.rows.map((r) => r.model))].map((v) => [v, v]),
  );
  options("setup", Object.entries(labels));
  $("model").value = "gpt-54";
  $("setup").value = "heartbeat-proactive";
  function compare() {
    const model = $("model").value,
      setup = $("setup").value,
      tbody = $("metrics");
    tbody.replaceChildren();
    for (const key of [...new Set(["single-baseline", setup])]) {
      const row = data.rows.find((r) => r.model === model && r.setup === key);
      const tr = document.createElement("tr");
      const f1 = (100 * 2 * row.tp) / (2 * row.tp + row.fp + row.fn);
      for (const val of [
        labels[key],
        row.tp,
        row.fp,
        row.fn,
        row.queries,
        f1.toFixed(1) + "%",
      ]) {
        const td = document.createElement("td");
        td.textContent = val;
        tr.append(td);
      }
      tbody.append(tr);
    }
    const row = data.rows.find((r) => r.model === model && r.setup === setup);
    $("reading").textContent = row.replay
      ? "The authors derived this vote by replaying their union-query run."
      : "The authors recorded model decisions for this configuration.";
    $("log").href =
      "https://github.com/genglinliu/PMBench/blob/" +
      data.revision +
      "/" +
      row.source;
  }
  $("model").onchange = $("setup").onchange = compare;
  const ribbons = JSON.parse($("ribbon-data").textContent);
  function desk() {
    const row = ribbons.find(
      (r) => r.edition === $("edition").value && r.policy === $("policy").value,
    );
    $("desk-outcome").textContent =
      "Expected recipient · " +
      (row.expected || "nobody") +
      ". Actual handoff · " +
      (row.guest || "nobody") +
      ". Badge inspections · " +
      row.inspections +
      ".";
    $("desk-turns").replaceChildren();
    for (const [i, t] of row.turns.entries()) {
      const li = document.createElement("li");
      li.textContent =
        "Stop " +
        (i + 1) +
        " · target " +
        t.target +
        " · " +
        t.status +
        " · " +
        (t.receipt || "no handoff") +
        ".";
      $("desk-turns").append(li);
    }
  }
  $("edition").onchange = $("policy").onchange = desk;
  desk();
  start(0);
  compare();
  $("porch-controls").disabled = false;
})();
