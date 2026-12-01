// Each performance starts from the same already-completed delivery for its ticket.
export const tickets = {
  lantern: {
    order: "B17",
    prop: "moon lantern",
    old: "Pine",
    live: "Willow",
    edit: "Plum",
  },
  mask: {
    order: "M42",
    prop: "fox mask",
    old: "Reed",
    live: "Cedar",
    edit: "Iris",
  },
};

export const cues = {
  inspect: "Read the old case",
  "before-read": "Replay before lookup",
  "after-read": "Replay after lookup",
  fork: "Fork and edit the case",
};

export const counters = {
  append: "Always hang a new receipt",
  "match-request": "Match order ID and desk",
};

export const effects = {
  quiet: "Only inspect the case",
  new: "Hang another receipt",
  reused: "Reuse the first receipt",
  conflict: "Refuse the changed request",
};

export const acts = [
  {
    id: "page",
    tier: "Beginner",
    name: "The folded page",
    ticket: "lantern",
    cue: "inspect",
    counter: "append",
    task: "Koko asks where the first lookup sent her. Show her the saved page without calling a tool or hanging another receipt.",
    lesson:
      "Inspection reads a checkpoint. A checkpoint is the runtime’s saved record of a job at a particular step.",
    hint: "The old case already contains the first lookup. Choose the cue that only opens it.",
  },
  {
    id: "reader",
    tier: "Intermediate",
    name: "The wandering desk",
    ticket: "lantern",
    cue: "before-read",
    counter: "append",
    task: "Find the desk in today’s register and deliver there. The festival keeper wants a second receipt for this rehearsal.",
    lesson:
      "The position of a checkpoint determines which tools run again. A new read can observe a changed world.",
    hint: "Place the cue upstream of the reader. Let the counter hang a new receipt.",
  },
  {
    id: "echo",
    tier: "Intermediate",
    name: "The echo on the bridge",
    ticket: "mask",
    cue: "after-read",
    counter: "append",
    task: "Stage the original mask delivery a second time, using the saved observation. Keep both delivery receipts.",
    lesson:
      "Resuming after a lookup reuses its saved observation. A later delivery tool can still run again.",
    hint: "Keep the old observation by placing your cue immediately after lookup.",
  },
  {
    id: "branch",
    tier: "Advanced",
    name: "A shadow named Plum",
    ticket: "lantern",
    cue: "fork",
    counter: "append",
    task: "Send a branch of B17 to Plum without editing the original page. Hang a receipt for the branch.",
    lesson:
      "A fork creates a new history from an edited checkpoint. Its value can differ from both the original and the current directory.",
    hint: "Edit a copy of the saved page. A fresh lookup would name Willow.",
  },
  {
    id: "twin",
    tier: "Advanced",
    name: "The twin ticket spirits",
    ticket: "mask",
    cue: "after-read",
    counter: "match-request",
    task: "Call the delivery tool again for the original mask destination. The audience should still have exactly one receipt.",
    lesson:
      "A repeated tool invocation can return an existing receipt when its operation ID and parameters agree.",
    hint: "Use the saved desk and select the counter that checks both fields.",
  },
  {
    id: "baku",
    tier: "Expert",
    name: "The receipt-eating Baku",
    ticket: "mask",
    cue: "before-read",
    counter: "match-request",
    task: "The Baku insists the updated register automatically reroutes a completed order. Read it again and prove how the counter handles a changed request under M42.",
    lesson:
      "An idempotent API may reject changed parameters under a reused key. Updating a completed delivery needs an explicit amendment supported by that service.",
    hint: "Get a fresh observation and carry the same order ID to a counter that compares destinations.",
  },
];

export function performance(ticket, cue, counter) {
  if (!Object.hasOwn(cues, cue) || !Object.hasOwn(counters, counter))
    throw RangeError("Unknown stage control");
  const calls = [],
    receipts = [ticket.old],
    frames = [];
  let desk = cue === "before-read" ? null : ticket.old;
  let result = null,
    effect = "quiet";
  function frame(stop, line) {
    frames.push({
      stop,
      line,
      desk,
      receipts: [...receipts],
      calls: calls.map((call) => [...call]),
      result,
      effect,
    });
  }
  if (cue === "inspect") {
    frame(
      "case",
      "Koko unfolds the original page. The saved lookup says " +
        desk +
        ". No tool runs.",
    );
    return frames;
  }
  if (cue === "fork") {
    desk = ticket.edit;
    frame(
      "case",
      "Michi copies the saved page onto a new branch and writes " +
        desk +
        ". The original page still says " +
        ticket.old +
        ".",
    );
  } else {
    frame(
      "case",
      cue === "before-read"
        ? "Koko opens the cue just before lookup. This case has no desk yet."
        : "Koko opens the cue just after lookup. The saved case already says " +
            desk +
            ".",
    );
  }
  if (cue === "before-read") {
    desk = ticket.live;
    calls.push(["lookup", desk]);
    frame(
      "register",
      "The lookup tool reads the live register and returns " +
        desk +
        " to the case.",
    );
  }
  calls.push(["deliver", desk]);
  if (counter === "append") {
    receipts.push(desk);
    result = "delivered " + desk;
    effect = "new";
    frame(
      "counter",
      "The delivery tool takes " +
        ticket.order +
        " to " +
        desk +
        ". The counter hangs another receipt.",
    );
  } else if (desk === receipts[0]) {
    result = "reused " + receipts[0];
    effect = "reused";
    frame(
      "counter",
      "The counter finds the same order and destination. It returns the existing " +
        receipts[0] +
        " receipt.",
    );
  } else {
    result = "conflict";
    effect = "conflict";
    frame(
      "counter",
      "The order ID matches, but " +
        desk +
        " differs from the original " +
        receipts[0] +
        ". The counter refuses the change.",
    );
  }
  return frames;
}

export function predictions(frame) {
  return {
    read: frame.calls.some(([name]) => name === "lookup") ? "yes" : "no",
    effect: frame.effect,
  };
}
