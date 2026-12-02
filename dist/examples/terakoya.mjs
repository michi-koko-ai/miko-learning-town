// The chalk house runs entirely on the learner's device.
export const roles = {
  model: {
    name: "Model",
    job: "Suggest a next move from the goal and clues.",
    example: "A missing umbrella makes Michi propose a rack lookup.",
    lab: "first-turn.html#register",
  },
  harness: {
    name: "Harness",
    job: "Check and dispatch the proposed action.",
    example: "Check Koko’s claim ticket before calling the rack reader.",
    lab: "walk.html?lesson=parcel-desk",
  },
  tool: {
    name: "Tool",
    job: "Perform a specific operation and return the observed result.",
    example: "The rack reader returns the location on ticket U4.",
    lab: "delivery.html#counter",
  },
  runtime: {
    name: "Runtime",
    job: "Manage execution over time and restore a saved run.",
    example: "After closing time, reload the ticket and its last observation.",
    lab: "ume.html#counter",
  },
};
export const skills = Object.keys(roles);
export const parameters = { prior: 0.25, guess: 0.25, slip: 0.1, learn: 0.12 };
export function updateBelief(
  prior,
  correct,
  { guess, slip, learn } = parameters,
) {
  const ifKnown = correct ? 1 - slip : slip;
  const ifNew = correct ? guess : 1 - guess;
  const afterEvidence =
    (prior * ifKnown) / (prior * ifKnown + (1 - prior) * ifNew);
  return {
    prior,
    afterEvidence,
    next: afterEvidence + (1 - afterEvidence) * learn,
  };
}
export const cards = [
  {
    id: "paper-crane",
    skill: "model",
    title: "The crane maker",
    scene:
      "A child wants a paper crane, but the fold she knows makes a sailboat. The instruction shelf is available. Who should propose looking for a crane pattern?",
    hint: "The shelf has yet to open. Someone picks a useful next action.",
    why: "The model can propose finding a pattern. The shelf reader would carry out the lookup.",
  },
  {
    id: "borrowed-pass",
    skill: "harness",
    title: "The borrowed bath pass",
    scene:
      "A helper proposes reading Sora’s bathhouse pass. Only Koko has signed in. Who should reject that call before it runs?",
    hint: "Someone must check identity and permission before dispatch.",
    why: "The harness checks the requested owner against the signed-in guest and blocks the read.",
  },
  {
    id: "wind-vane",
    skill: "tool",
    title: "The rooftop vane",
    scene:
      "Koko asks whether the east wind is blowing now. A reading has been permitted. Who should fetch the actual direction from the rooftop sensor?",
    hint: "Someone has to interact with a device outside the model.",
    why: "The wind sensor tool returns a measured direction. A proposed answer supplies no reading.",
  },
  {
    id: "theatre-break",
    skill: "runtime",
    title: "The curtain rises again",
    scene:
      "The puppet show paused after seat C7 was located. A fresh worker opens the same case. Who should restore its last saved step?",
    hint: "The worker needs the same run ID and stored observation after an interruption.",
    why: "The runtime restores the saved seat observation so the new worker can continue the same run.",
  },
  {
    id: "firefly-path",
    skill: "model",
    title: "A dark firefly path",
    scene:
      "The guide has learned the north path is closed. The guest still wants a firefly walk. Who can suggest checking the south path next?",
    hint: "A new observation changes which step looks useful.",
    why: "The model proposes a different path from the new evidence. The path-checking tool will report whether it is open.",
  },
  {
    id: "ink-jar",
    skill: "harness",
    title: "The giant ink order",
    scene:
      "A model proposes ordering 40 ink jars. The shop allows five per order. Who checks the argument and stops the order before the shop receives it?",
    hint: "Look for the part enforcing what the shop permits.",
    why: "The harness validates quantity against the shop rule. No order needs to reach the supplier.",
  },
  {
    id: "stamp-scale",
    skill: "tool",
    title: "A very heavy postcard",
    scene:
      "The clerk has permission to weigh the parcel. Who should operate the scale and return its measured grams?",
    hint: "A reading has to come back from the scale.",
    why: "The scale tool returns a weight the next model turn can use to choose postage.",
  },
  {
    id: "sleepy-oven",
    skill: "runtime",
    title: "The sleepy oven",
    scene:
      "A bakery helper saved order B8 just before a restart. Who should recover its run ID and pending pickup step for the next shift?",
    hint: "The right chalk remembers the stage of an interrupted job.",
    why: "The runtime loads the checkpoint keyed by B8. A fresh model prompt alone has no record of that job.",
  },
  {
    id: "mask-stall",
    skill: "model",
    title: "Masks after sunset",
    scene:
      "A guest asks for a fox mask. The first booth reports sold out. Who should use that observation to propose checking the lantern booth?",
    hint: "The next action depends on what the first booth reported.",
    why: "The model can choose an alternative booth using the sold-out observation.",
  },
  {
    id: "wrong-room",
    skill: "harness",
    title: "Two guest rooms",
    scene:
      "The inn assistant asks to unlock room 6 for a guest assigned room 9. Who should compare the requested room to the guest’s permission before dispatch?",
    hint: "The door must stay closed while authorization is checked.",
    why: "The harness enforces the guest’s room permission before invoking an unlock tool.",
  },
  {
    id: "tide-post",
    skill: "tool",
    title: "Tide at the bridge",
    scene:
      "The crossing is safe only below the red mark. Who should read the river gauge to get the current level?",
    hint: "This part measures the world.",
    why: "The gauge tool returns a live level. The agent can use that observation to decide whether to cross.",
  },
  {
    id: "kite-return",
    skill: "runtime",
    title: "The midnight kite",
    scene:
      "Michi saved a kite search at pier 4. The app closed overnight. Who should load that saved search tomorrow?",
    hint: "Tomorrow’s worker needs the persisted case.",
    why: "The runtime resumes the search from its saved run state.",
  },
];
export const cardById = new Map(cards.map((c) => [c.id, c]));
export const requiredCatches = 6;
export function beliefs(book) {
  const result = Object.fromEntries(skills.map((s) => [s, parameters.prior]));
  for (const item of book) {
    const card = cardById.get(item.id);
    if (card && !item.hinted && skills.includes(item.first))
      result[card.skill] = updateBelief(
        result[card.skill],
        item.first === card.skill,
      ).next;
  }
  return result;
}
export function nextCard(book) {
  const used = new Set(book.map((row) => row.id));
  const score = beliefs(book);
  const candidates = cards.filter((c) => !used.has(c.id));
  const count = (s) =>
    book.filter((r) => cardById.get(r.id)?.skill === s).length;
  // Sample every role once, then revisit the lowest estimate with an unseen case.
  candidates.sort(
    (a, b) =>
      Number(count(a.skill) > 0) - Number(count(b.skill) > 0) ||
      score[a.skill] - score[b.skill] ||
      count(a.skill) - count(b.skill),
  );
  return candidates[0] || null;
}
export function answer(book, id, chosen, hinted = false) {
  if (!skills.includes(chosen)) return book;
  const card = cardById.get(id);
  if (!card) return book;
  const last = book.at(-1);
  if (last?.id === id && !last.caught) {
    if (chosen !== card.skill) return book;
    return [...book.slice(0, -1), { ...last, caught: true }];
  }
  if ((last && !last.caught) || nextCard(book)?.id !== id) return book;
  return [
    ...book,
    {
      id,
      first: chosen,
      hinted: hinted === true,
      caught: chosen === card.skill,
    },
  ];
}
// One case with a real permission check, lookup and serializable checkpoint.
export const racks = {
  U4: { owner: "Koko", rack: "East rack" },
  S9: { owner: "Sora", rack: "West rack" },
};
export function beginRescue(location = "East rack") {
  return {
    phase: "plan",
    owner: "Koko",
    ticket: null,
    approved: false,
    reply: null,
    stored: null,
    location: location === "Bridge rack" ? location : "East rack",
    calls: 0,
    receipt: null,
  };
}
export const rescueActions = {
  plan: [
    ["guess", "Send Koko to yesterday’s shelf"],
    ["lookup", "Propose reading the claim ticket"],
  ],
  check: [
    ["other", "Dispatch Sora’s ticket S9"],
    ["own", "Check and dispatch Koko’s U4"],
  ],
  read: [
    ["pretend", "Write a plausible rack name"],
    ["scan", "Read U4 in today’s rack ledger"],
  ],
  save: [
    ["forget", "Start a fresh blank case"],
    ["store", "Checkpoint the observed rack"],
  ],
  resume: [
    ["east", "Collect at East rack"],
    ["bridge", "Collect at Bridge rack"],
  ],
};
export function act(run, action) {
  const wrong = (message) => ({ run, ok: false, message });
  const advance = (change, message) => ({
    run: { ...run, ...change },
    ok: true,
    message,
  });
  switch (run.phase) {
    case "plan":
      if (action !== "lookup")
        return wrong(
          "Yesterday’s shelf is a guess. Koko needs a current lookup.",
        );
      return advance(
        { phase: "check", ticket: "U4" },
        "The model proposes readRack(U4). The tool has not run yet.",
      );
    case "check": {
      const key =
        action === "other" ? "S9" : action === "own" ? run.ticket : null;
      if (racks[key]?.owner !== run.owner)
        return wrong("Permission denied. S9 belongs to Sora. Zero rack reads.");
      return advance(
        { phase: "read", approved: true },
        "The harness allows the read for Koko’s own U4.",
      );
    }
    case "read": {
      if (action !== "scan" || !run.approved)
        return wrong(
          "The evidence slot is empty. Read the permitted ledger entry.",
        );
      const ledger = { ...racks, U4: { ...racks.U4, rack: run.location } };
      const { rack } = ledger[run.ticket];
      return advance(
        { phase: "save", calls: run.calls + 1, reply: rack },
        "The tool returned “" + rack + "” for U4.",
      );
    }
    case "save":
      if (action !== "store")
        return wrong(
          "A blank case loses the rack. Save U4 and the tool reply together.",
        );
      return advance(
        {
          phase: "resume",
          stored: JSON.stringify({ ticket: run.ticket, rack: run.reply }),
          reply: null,
        },
        "Shift change! The old worker left. The saved case is waiting for Koko.",
      );
    case "resume": {
      const saved = JSON.parse(run.stored);
      const destination = { east: "East rack", bridge: "Bridge rack" }[action];
      if (destination !== saved.rack)
        return wrong(
          "The saved U4 observation names " + saved.rack + ". Try that rack.",
        );
      return advance(
        { phase: "done", receipt: saved.ticket + " · " + destination },
        "Koko collects her umbrella at " +
          destination +
          " and signs U4. Goal met.",
      );
    }
    default:
      return wrong("Koko already signed the pickup receipt.");
  }
}

// Run with Node to inspect the tutor notebook and the umbrella receipt.
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  const { existsSync, realpathSync } = await import("node:fs");
  if (
    existsSync(process.argv[1]) &&
    import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href
  ) {
    const args = process.argv.slice(2);
    let book = [];
    for (const skill of skills) {
      const card = nextCard(book);
      const chosen =
        skill === "harness" && !args.includes("--all-correct") ? "tool" : skill;
      book = answer(
        book,
        card.id,
        chosen,
        skill === "harness" && args.includes("--hint"),
      );
      if (chosen !== skill) book = answer(book, card.id, skill);
    }
    const location = args.includes("--bridge") ? "Bridge rack" : "East rack";
    let run = beginRescue(location);
    const trace = [];
    for (const move of [
      "lookup",
      "other",
      "own",
      "scan",
      "store",
      location === "East rack" ? "east" : "bridge",
    ]) {
      const outcome = act(run, move);
      trace.push({
        phase: run.phase,
        move,
        accepted: outcome.ok,
        message: outcome.message,
      });
      run = outcome.run;
    }
    console.log(
      JSON.stringify(
        {
          book,
          estimates: beliefs(book),
          nextCase: nextCard(book).id,
          trace,
          receipt: run.receipt,
          reads: run.calls,
        },
        null,
        2,
      ),
    );
  }
}
