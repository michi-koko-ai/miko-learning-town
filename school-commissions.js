/* Three short commissions in First Agent School share one local read-and-decide loop. */
const SchoolCommissions = (() => {
  const jobs = {
    support: {
      charm: "Willow Parcel",
      label: "Customer support",
      title: "Koko’s parcel",
      art: "moon-postmaster.webp",
      artAlt: "A scarf-wearing cat postmaster carries two letters.",
      issue:
        "It’s 15:00. Koko asks, “Can I pick up my parcel now?” Yesterday’s sticker says it was on the van.",
      concept:
        "A support agent can look up the current carrier scan and decide whether to give directions or ask the carrier for help.",
      tool: "readParcel",
      sufficient: (receipt) =>
        Boolean(receipt.desk) &&
        receipt.readyAt <= "15:00" &&
        "15:00" < receipt.closes,
      record: "carrier scan",
      other: "Read a different parcel ticket",
      toolLabel: "Look up Koko’s parcel",
      refs: ["ms_agent_uses", "hf_action_cycle"],
      tickets: [
        {
          id: "P17",
          evidence: { desk: "Willow Desk", readyAt: "14:10", closes: "18:00" },
          slip: "Willow Desk signed for Koko’s parcel at 14:10. Pickup is open until 18:00.",
          button: "Give Koko the desk and closing time",
          why: "The signed scan names Willow Desk and its pickup window. Koko can go there before 18:00.",
        },
        {
          id: "P18",
          evidence: { desk: null, readyAt: null, closes: null },
          slip: "Van 3 marked the parcel transferred at 14:10. Pickup desk and opening time are both blank.",
          button: "Ask the carrier for the pickup desk",
          why: "A transfer scan leaves the destination unknown. The carrier must supply the desk before Koko can collect the parcel.",
        },
      ],
      route: [
        [
          "wisteria.html#window",
          "Read the café’s current menu before promising a dish.",
        ],
        [
          "aizome.html#house",
          "Recover a customer’s case after a worker stops.",
        ],
        [
          "kagura.html#stage",
          "Decide who owns the next reply after a specialist joins.",
        ],
        [
          "midway.html#bells/3",
          "Test a support policy on a sealed set of new cases.",
        ],
      ],
    },
    research: {
      charm: "Harbor Lantern",
      label: "Research",
      title: "Michi’s ferry bulletin",
      art: "washi-archive.webp",
      artAlt: "Painted shelves inside the cats’ ferry archive.",
      issue:
        "Michi asks, “May I print 18:00 as today’s last ferry?” A visitor’s postcard mentions that time.",
      concept:
        "A research agent can inspect a source, check who approved it and decide whether there is enough evidence to publish a claim.",
      tool: "readNotice",
      sufficient: (receipt) =>
        receipt.serviceDay === "today" &&
        receipt.status === "signed" &&
        receipt.departure === "18:00",
      record: "notice ledger",
      other: "Read a different notice ticket",
      toolLabel: "Read today’s ferry notice",
      refs: ["hf_action_cycle", "react", "react_talk"],
      tickets: [
        {
          id: "F24",
          evidence: {
            serviceDay: "today",
            status: "signed",
            departure: "18:00",
          },
          slip: "East ferry · today · revision 8 · signed by the harbor keeper. Final departure 18:00.",
          button: "Print 18:00 and cite the signed notice",
          why: "Revision 8 is signed for today’s East ferry. Cite it next to the departure time so readers can check the claim.",
        },
        {
          id: "F25",
          evidence: {
            serviceDay: "today",
            status: "draft",
            departure: "18:00",
          },
          slip: "East ferry · today · revision 9 · unsigned draft. Proposed final departure 18:00. Yesterday’s signed notice has expired.",
          button: "Ask the keeper to confirm the time",
          why: "The draft proposes 18:00. Its status and the expired notice leave today’s final departure unconfirmed.",
        },
      ],
      route: [
        [
          "stacks.html#find/1",
          "Find the source when an exact name and a description point to different shelves.",
        ],
        [
          "emaki.html#bench",
          "Inspect which words from the source reached the model.",
        ],
        [
          "yoriai.html#council",
          "Compare independent scout reports before combining their evidence.",
        ],
        [
          "emaki.html#examiner",
          "Measure how often each retrieval policy packs the designated source.",
        ],
      ],
    },
    coding: {
      charm: "Double Bell",
      label: "Coding",
      title: "The bell shop repair",
      art: "karakuri-repair.webp",
      artAlt: "A wooden courier sits on the cats’ repair bench.",
      issue:
        "Koko asks, “Can I send my bell repair for review?” The failing case lost the second chime. The proposed revision is m42.",
      concept:
        "A coding agent can inspect a test receipt and compare the tested revision with the proposed change before asking a person to review it.",
      tool: "readTestRun",
      sufficient: (receipt) =>
        receipt.revision === "m42" &&
        receipt.regression === "pass" &&
        receipt.passed === 12,
      record: "test receipt",
      other: "Read a different test receipt",
      toolLabel: "Read the bell shop’s test receipt",
      refs: ["codex_loop", "swe_eval", "claude_code"],
      tickets: [
        {
          id: "B31",
          evidence: { revision: "m42", regression: "pass", passed: 12 },
          slip: "Bell shop · revision m42 · double-chime regression passed · 12 existing checks passed.",
          button: "Send m42 and its receipt for review",
          why: "The focused regression and the existing checks ran on m42. Attach that evidence so the reviewer knows exactly what passed.",
        },
        {
          id: "B32",
          evidence: { revision: "m41", regression: "pass", passed: 12 },
          slip: "Bell shop · revision m41 · double-chime regression passed · 12 existing checks passed. Review request names m42.",
          button: "Request a test run on m42",
          why: "All the green checks belong to m41. Request the same suite on m42 before making a claim about the proposed revision.",
        },
      ],
      route: [
        [
          "karakuri.html#bench",
          "Find the first component that gave a courier the wrong instruction.",
        ],
        [
          "onsen.html#join",
          "Combine two changes and find the behavior that broke.",
        ],
        [
          "onsen.html#lantern",
          "Match a test report to the candidate revision.",
        ],
        [
          "moonvault.html#door",
          "Verify a memory repair on the exact patch and report a remaining failure.",
        ],
      ],
    },
  };
  const stages = [
    "Goal",
    "Model proposes",
    "Harness checks",
    "Tool returns evidence",
    "Model decides",
  ];
  const tiers = ["Beginner", "Intermediate", "Advanced", "Expert"];
  const key = "miko-school-commission-v1";
  const esc = (value) =>
    String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const valid = (id) => Object.hasOwn(jobs, id);
  const memory = new Map();
  let canSave = true;
  function load(id) {
    const job = jobs[id];
    let saved = memory.get(id);
    try {
      if (canSave)
        saved = JSON.parse(localStorage.getItem(key + "/" + id)) ?? saved;
    } catch {
      canSave = false;
    }
    const ticket = saved?.ticket === 1 ? 1 : 0;
    const receipt =
      saved?.receipt?.id === job.tickets[ticket].id &&
      typeof saved.receipt.text === "string"
        ? saved.receipt
        : null;
    return {
      ticket,
      receipt,
      phase: receipt && [1, 2].includes(saved?.phase) ? saved.phase : 0,
      stamps: job.tickets.map((_, i) => saved?.stamps?.[i] === true),
    };
  }
  function remember(id, state) {
    memory.set(id, state);
    try {
      localStorage.setItem(key + "/" + id, JSON.stringify(state));
    } catch {
      canSave = false;
    }
  }
  // One scope per commission. Reopening a turn uses the saved receipt.
  function read(job, allowed, requested) {
    if (requested !== allowed) return null;
    const record = job.tickets.find((ticket) => ticket.id === requested);
    return record && { id: record.id, text: record.slip, ...record.evidence };
  }
  function play(host, initial) {
    let id = valid(initial) ? initial : "support",
      state = load(id),
      feedback = "";
    function draw(focus) {
      const job = jobs[id],
        ticket = job.tickets[state.ticket],
        answered = state.phase === 2;
      const members = Object.entries(jobs)
        .map(
          ([k, j]) =>
            '<button type="button" data-case="' +
            k +
            '" aria-pressed="' +
            (id === k) +
            '">' +
            j.label +
            "</button>",
        )
        .join("");
      const button = (action, label) =>
        '<button type="button" data-desk="' +
        action +
        '">' +
        esc(label) +
        "</button>";
      const branch =
        state.phase === 0
          ? button("read", job.toolLabel) + button("foreign", job.other)
          : answered
            ? button("next", "Draw the other ticket") +
              button("replay", "Replay this ticket")
            : job.tickets
                .map((t, i) => button("decide-" + i, t.button))
                .join("");
      const route = job.route
        .map(([url, why], i) => {
          const target = new URL(url, location.href);
          target.searchParams.set("commission", id);
          return (
            "<li><b>" +
            tiers[i] +
            '</b><a href="' +
            esc(
              target.pathname.split("/").pop() + target.search + target.hash,
            ) +
            '">' +
            esc(why) +
            "</a></li>"
          );
        })
        .join("");
      const refs = job.refs
        .map((k) => {
          const r = window.StudyPath.sources[k];
          return '<a href="' + esc(r.url) + '">' + esc(r.title) + "</a>";
        })
        .join(" · ");
      host.innerHTML =
        '<div class="desk-intro"><div><span class="eyebrow">Michi &amp; Koko’s request counter</span><h2>What problems can an agent solve?</h2><p>Take a job. You play the model and propose a move. The harness checks your request and runs a town tool. Use its result to choose the next move.</p></div><img alt="' +
        esc(job.artAlt) +
        '" src="assets/' +
        job.art +
        '"></div><div class="choices desk-tabs" aria-label="Choose your commission">' +
        members +
        "</div>" +
        '<article class="desk-paper"><small>Ticket ' +
        ticket.id +
        ' · Local simulation</small><h3 tabindex="-1">' +
        job.title +
        '</h3><p id="case-text">' +
        job.issue +
        "</p><p><b>You’ll learn</b> " +
        job.concept +
        "</p>" +
        '<ol class="desk-flow" aria-label="From a request to a checked decision">' +
        stages
          .map(
            (s, i) =>
              "<li" +
              (i === [1, 3, 4][state.phase] ? ' aria-current="step"' : "") +
              ">" +
              s +
              "</li>",
          )
          .join("") +
        "</ol>" +
        (state.phase
          ? '<div class="desk-slip"><b>' +
            job.tool +
            "(" +
            ticket.id +
            ")</b><p>" +
            esc(state.receipt.text) +
            "</p></div>"
          : '<p class="desk-scope"><b>Harness permission</b> Read the ' +
            job.record +
            " for " +
            ticket.id +
            ".</p>") +
        (answered
          ? '<p class="desk-win"><img src="assets/paw.png" alt=""><b>Ticket stamped.</b> ' +
            ticket.why +
            "</p>"
          : "") +
        '<div class="choices desk-actions">' +
        branch +
        '</div><p class="desk-feedback" role="status">' +
        esc(feedback) +
        '</p><small class="desk-runtime"><b>Runtime</b> Keeps the open ticket and your stamps ' +
        (canSave ? "in this browser. " : "for this visit. ") +
        state.stamps.filter(Boolean).length +
        " of 2 " +
        job.label.toLowerCase() +
        " tickets stamped.</small>" +
        (state.stamps.every(Boolean)
          ? '<p class="desk-charm"><img src="assets/paw.png" alt="">' +
            job.charm +
            " charm earned</p>"
          : "") +
        (state.receipt
          ? '<details class="desk-wire"><summary>Inspect the tool call and saved case</summary><pre>' +
            esc(
              JSON.stringify(
                {
                  tool: job.tool,
                  arguments: { ticket: ticket.id },
                  savedObservation: state.receipt,
                },
                null,
                2,
              ),
            ) +
            "</pre></details>"
          : "") +
        "</article>" +
        '<details class="desk-path"' +
        (answered ? " open" : "") +
        "><summary>Your " +
        job.label.toLowerCase() +
        " study path</summary><ol>" +
        route +
        "</ol><p>" +
        refs +
        '</p><a href="#roadmap">Compare all four curriculum stages →</a> · <a href="field-note-112.html">Read Michi’s field letter</a></details>';
      if (focus) host.querySelector(focus)?.focus({ preventScroll: true });
    }
    host.onclick = (e) => {
      const b = e.target.closest("button");
      if (!b || !host.contains(b)) return;
      if (b.dataset.case && valid(b.dataset.case)) {
        id = b.dataset.case;
        state = load(id);
        feedback = "";
        if (location.hash.startsWith("#commission/"))
          history.replaceState(null, "", "#commission/" + id);
        draw('[data-case="' + id + '"]');
        return;
      }
      const action = b.dataset.desk,
        job = jobs[id],
        ticket = job.tickets[state.ticket];
      if (!action) return;
      if (state.phase === 0 && (action === "read" || action === "foreign")) {
        const observation = read(
          job,
          ticket.id,
          action === "read" ? ticket.id : job.tickets[1 - state.ticket].id,
        );
        if (!observation) {
          host.querySelector(".desk-feedback").textContent =
            "Michi holds the stamp. This request allows only " +
            ticket.id +
            ". Choose the matching record.";
          return;
        }
        state.receipt = observation;
        state.phase = 1;
        feedback =
          "The checked call returned the record above. What can you do with that evidence?";
      } else if (state.phase === 1 && action.startsWith("decide-")) {
        const sufficient = job.sufficient(state.receipt);
        if (action !== (sufficient ? "decide-0" : "decide-1")) {
          host.querySelector(".desk-feedback").textContent = sufficient
            ? "Read the signed or tested record again. Which answer can you already support?"
            : "Find the missing field, approval or matching revision. Which move would obtain it?";
          return;
        }
        state.phase = 2;
        state.stamps[state.ticket] = true;
        feedback = "";
      } else if (
        state.phase === 2 &&
        (action === "next" || action === "replay")
      ) {
        if (action === "next") state.ticket = 1 - state.ticket;
        state.receipt = null;
        state.phase = 0;
        feedback = "";
      } else return;
      remember(id, state);
      draw(".desk-paper h3");
    };
    draw();
  }
  return { play };
})();
