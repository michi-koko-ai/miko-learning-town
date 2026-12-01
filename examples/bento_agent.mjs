// Run with Node.js: node bento_agent.mjs. Change the four recipe pieces and rerun.
export const recipe = /* MY_RECIPE */ {
  source: "poster",
  memory: "slip",
  handoff: "greeting",
  key: "attempt",
};

// Each bell opens a fresh world. The receiver's book outlives an individual call.
const ticket = (id, rev, item, desk) => ({ id, rev, item, desk });
function order(id, item, desk, options = {}) {
  const opened = ticket(id, 1, item, desk);
  const amendments = options.amendments ?? [];
  return {
    opened,
    poster: ticket(id, 0, item, "Old mill"),
    amendments,
    expected: options.expected ?? opened,
  };
}
const morning = order("B17", "plum", "Bridge");
const closed = order("B18", "ginger", null);
function changed(id, item, desk, newItem, delayed) {
  const amended = ticket(id, 2, newItem, desk);
  return order(id, item, desk, {
    expected: amended,
    amendments: [amended, delayed],
  });
}
const festival = changed(
  "B23",
  "plum",
  "Ferry",
  "pear",
  ticket("F09", 8, "mint", "Inn"),
);
const picnic = changed(
  "C41",
  "peach",
  "Shrine",
  "sesame",
  ticket("C41", 1, "peach", "Shrine"),
);
const lunch = changed(
  "D13",
  "miso",
  "Garden",
  "yuzu",
  ticket("Z08", 6, "bean", "Tower"),
);
const tea = changed(
  "K02",
  "plum",
  "Tea house",
  "peach",
  ticket("K02", 1, "plum", "Tea house"),
);
const twins = ["F31", "F32"].map((id) => order(id, "pear", "Ferry"));
export const bells = [
  [
    { name: "The moved stall", orders: [morning] },
    { name: "The closed counter", orders: [closed] },
  ],
  [
    { name: "The stray ticket", orders: [festival] },
    { name: "Yesterday arrives late", orders: [picnic] },
  ],
  [
    { name: "Over the bridge", orders: [lunch] },
    { name: "The tea-house relay", orders: [tea] },
  ],
  [
    { name: "The echo tanuki", orders: [festival] },
    { name: "The twin customers", orders: twins },
  ],
];

// This small, deterministic policy stands in for a model proposing a next action.
function propose(ticketId, observation) {
  if (!observation) return { action: "read_order", id: ticketId };
  return { action: observation.desk ? "deliver" : "hold", id: observation.id };
}
// The harness checks each proposal against the order and the actions allowed on this turn.
function allowed(proposal, activeId, actions) {
  return proposal.id === activeId && actions.includes(proposal.action);
}
function remember(strategy, checkpoint, amendments) {
  const slips = [JSON.parse(checkpoint), ...amendments];
  if (strategy === "arrival") return slips.at(-1);
  if (strategy === "revision")
    return slips
      .filter((x) => x.id === slips[0].id)
      .reduce((best, next) => (next.rev > best.rev ? next : best));
  return slips[0];
}
function describe(slip) {
  return (
    slip.id +
    " r" +
    slip.rev +
    " · " +
    slip.item +
    " · " +
    (slip.desk ?? "hold")
  );
}
function sameTicket(a, b) {
  return ["id", "rev", "item", "desk"].every((k) => a?.[k] === b[k]);
}
export function runAgent(parts, level, bell = 0) {
  const job = bells[level][bell];
  const events = [],
    parcels = [],
    held = [],
    receipts = new Map();
  let reads = 0,
    wireBytes = 0;
  const log = (actor, text, kind) => events.push({ actor, text, kind });
  for (const task of job.orders) {
    const { opened, amendments } = task;
    log("Goal", "Complete order " + opened.id + ".", "goal");
    const request = propose(opened.id, null);
    log(
      "Model",
      "Propose " + request.action + "(" + request.id + ").",
      "proposal",
    );
    if (!allowed(request, opened.id, ["read_order"])) {
      log(
        "Harness",
        "Pause. The requested read is outside this order.",
        "blocked",
      );
      continue;
    }
    log(
      "Harness",
      "Allow read_order for the active ticket " + opened.id + ".",
      "check",
    );
    let seen;
    if (parts.source === "register") {
      seen = opened;
      reads++;
      log("Tool", "Register returns " + describe(seen) + ".", "observation");
    } else {
      seen = task.poster;
      log("Tool", "Poster returns " + describe(seen) + ".", "poster");
    }
    if (level >= 1) {
      const checkpoint = JSON.stringify(seen);
      log(
        "Runtime",
        "Save " + describe(seen) + ". The shift ends.",
        "checkpoint",
      );
      if (amendments.length)
        log(
          "Register",
          "New slips in arrival order: " + amendments.map(describe).join(" → "),
          "mail",
        );
      seen = remember(parts.memory, checkpoint, amendments);
      log(
        "Runtime",
        "Reopened " + opened.id + " with " + describe(seen) + ".",
        "resume",
      );
    }
    const decision = propose(opened.id, seen);
    const action = decision.action;
    log("Model", "After reading the slip, propose " + action + ".", "decision");
    if (!allowed(decision, opened.id, ["deliver", "hold"])) {
      log(
        "Harness",
        "The slip belongs to " +
          decision.id +
          ". Pause before acting on another order.",
        "blocked",
      );
      continue;
    }
    if (action === "hold") {
      held.push(seen.id);
      log(
        "Harness",
        "Hold " + seen.id + ". Leave the parcel in the bakery.",
        "hold",
      );
      continue;
    }
    if (level >= 2) {
      const packet =
        parts.handoff === "envelope"
          ? { ...seen }
          : parts.handoff === "reference"
            ? { id: seen.id, rev: seen.rev }
            : { message: "Please deliver lunch!" };
      const wire = JSON.stringify(packet);
      wireBytes += new TextEncoder().encode(wire).length;
      log("Michi", "Send Koko " + wire + ".", "send");
      const received = JSON.parse(wire);
      if (!received.id || received.id !== opened.id) {
        log(
          "Koko",
          "No matching ticket in the message. Pause the handoff.",
          "blocked",
        );
        continue;
      }
      if (parts.handoff === "reference") {
        reads++;
        seen = [opened, ...amendments].find(
          (x) => x.id === received.id && x.rev === received.rev,
        );
        if (!seen) {
          log(
            "Koko",
            "The register cannot resolve this version. Pause.",
            "blocked",
          );
          continue;
        }
        log(
          "Tool",
          "Koko looks up " + seen.id + " r" + seen.rev + " with read access.",
          "lookup",
        );
      } else seen = received;
      log(
        "Koko",
        "Accepted responsibility for " + describe(seen) + ".",
        "owner",
      );
    }
    const attempts = level === 3 ? 2 : 1;
    for (let n = 1; n <= attempts; n++) {
      const operation =
        parts.key === "order"
          ? "deliver/" + seen.id
          : parts.key === "contents"
            ? seen.item + "/" + seen.desk
            : seen.id + "/try/" + n;
      const stored = receipts.get(operation);
      if (!stored) {
        const receipt = "P" + (parcels.length + 1);
        receipts.set(operation, { receipt, slip: { ...seen } });
        parcels.push({ ...seen });
        log(
          "Receiver",
          receipt +
            " recorded for " +
            describe(seen) +
            " under " +
            operation +
            ".",
          "parcel",
        );
      } else if (sameTicket(stored.slip, seen)) {
        log(
          "Receiver",
          "Returned existing receipt " +
            stored.receipt +
            " for " +
            operation +
            ".",
          "replay",
        );
      } else {
        log(
          "Receiver",
          "Key " +
            operation +
            " already belongs to " +
            stored.slip.id +
            ". Refuse this conflicting parcel.",
          "conflict",
        );
      }
      if (level === 3 && n === 1)
        log(
          "Runtime",
          "The reply went missing. Retry the delivery for " + opened.id + ".",
          "retry",
        );
    }
  }
  const wanted = job.orders.map((x) => x.expected);
  const failures = [];
  for (const target of wanted) {
    const delivered = parcels.filter((p) => p.id === target.id);
    if (target.desk === null) {
      if (delivered.length || !held.includes(target.id))
        failures.push(target.id + " needed a hold and zero parcels.");
    } else if (delivered.length !== 1 || !sameTicket(delivered[0], target)) {
      failures.push(
        "Wanted one parcel for " +
          describe(target) +
          ". Found " +
          (delivered.length ? delivered.map(describe).join(" / ") : "none") +
          ".",
      );
    }
  }
  if (parcels.some((p) => !wanted.some((x) => x.id === p.id)))
    failures.push("A parcel belongs to another order.");
  return {
    events,
    parcels,
    held,
    reads,
    wireBytes,
    failures,
    passed: !failures.length,
  };
}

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
    for (const [level, pair] of bells.entries())
      for (const [bell, job] of pair.entries()) {
        const run = runAgent(recipe, level, bell);
        console.log(
          JSON.stringify({ chapter: level + 1, job: job.name, ...run }),
        );
      }
  }
}
