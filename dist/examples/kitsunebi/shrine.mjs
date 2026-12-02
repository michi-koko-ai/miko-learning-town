// A wish is a short replay of player actions. Correct predictions count only after the player produces the evidence.
export const limit = 64;
export const answers = ["bad", "prefix", "cycle"];
export const methods = ["moment", "scan", "atomic"];
export const skies = ["open", "blink", "closed"];
export const jobs = [
  {
    method: "moment",
    gate: "blink",
    name: "Miss two flashes",
    cue: "Issue a coin, then turn the lamp twice without collecting. The same waiting state can repeat.",
  },
  {
    method: "scan",
    gate: "blink",
    name: "Race the separate clerk",
    cue: "Issue a coin and let two lamp changes pass before the clerk scans. No invitation is waiting.",
  },
  {
    method: "atomic",
    gate: "blink",
    name: "Take an invitation into the dark",
    cue: "Issue while the lamp is lit. Turn it off and collect using the saved invitation.",
  },
  {
    method: "atomic",
    gate: "closed",
    name: "Find the repair’s limit",
    cue: "Issue a coin at the permanently closed gate and inspect the pickup window.",
  },
];
function tapeOK(t) {
  return (
    Array.isArray(t) &&
    t.length <= limit &&
    t.every((action) => typeof action === "string")
  );
}
export function canJudge(i, s) {
  if (s.spoken || s.picked) return false;
  if (i === 0) return s.coins === 2;
  if (i === 1) return s.coins === 1 && s.waits >= 3;
  return s.coins === 1 && s.turns >= 2 && s.gate;
}
export function wishAllowed(i, s) {
  return {
    issue: !s.picked && s.coins < (i === 0 ? 2 : 1),
    turn: i === 2 && !s.picked && s.coins > 0,
    wait: !s.picked,
    pickup: s.gate && s.coins > 0 && !s.picked,
  };
}
export function wish(i, tape) {
  if (![0, 1, 2].includes(i) || !tapeOK(tape)) return null;
  const s = {
    coins: 0,
    gate: true,
    picked: false,
    waits: 0,
    turns: 0,
    spoken: false,
    won: false,
  };
  for (const action of tape) {
    if (action === answers[i] && canJudge(i, s)) {
      s.spoken = true;
    } else if (wishAllowed(i, s)[action] !== true) return null;
    else if (action === "issue") {
      s.coins++;
      if (s.coins === 1) s.waits = 0;
    } else if (action === "turn") {
      s.gate = !s.gate;
      s.turns++;
    } else if (action === "wait") s.waits++;
    else s.picked = true;
    s.won = s.spoken && (i !== 1 || s.picked);
  }
  return s;
}
export function deskAllowed(method, gate, s) {
  return {
    issue: !s.issued,
    turn: gate === "blink" && !s.picked,
    scan: method === "scan" && s.open && s.issued && !s.invite && !s.picked,
    pickup: !s.picked && s.issued && (method === "moment" ? s.open : s.invite),
    inspect: true,
  };
}
export function desk(method, gate, tape) {
  if (!methods.includes(method) || !skies.includes(gate) || !tapeOK(tape))
    return null;
  const s = {
    issued: false,
    open: gate !== "closed",
    picked: false,
    invite: false,
    turns: 0,
    inspected: false,
    darkPickup: false,
  };
  for (const a of tape) {
    if (deskAllowed(method, gate, s)[a] !== true) return null;
    if (a === "issue") s.issued = true;
    if (a === "turn") {
      s.open = !s.open;
      if (s.issued) s.turns++;
    }
    if (a === "scan") s.invite = true;
    if (a === "pickup") {
      s.picked = true;
      s.darkPickup = !s.open;
    }
    if (a === "inspect" && s.issued) s.inspected = true;
    if (
      method === "atomic" &&
      s.open &&
      s.issued &&
      (a === "turn" || a === "issue")
    )
      s.invite = true;
  }
  return s;
}
export function guaranteed(method, gate) {
  return gate === "open" || (gate === "blink" && method === "atomic");
}
export function qualifies(job, tape, answer) {
  if (!job) return false;
  const { method, gate } = job,
    s = desk(method, gate, tape);
  if (!s || answer !== (guaranteed(method, gate) ? "yes" : "no")) return false;
  if (gate === "closed")
    return s.issued && s.inspected && !s.invite && !s.picked;
  if (method === "atomic") return s.invite && s.darkPickup;
  return s.turns >= 2 && !s.invite && !s.picked;
}
export const bossActions = [
  ["seal", "twins"],
  ["ribbon", "flash", "claim"],
  ["listen", "beat", "refer", "announce"],
];
export const bossLabels = {
  seal: "Stamp the unique ticket",
  twins: "Run the twin calls",
  ribbon: "Tie the invitation ribbon",
  flash: "Flash the gate on and off",
  claim: "Collect in the dark",
  listen: "Inspect the shutter",
  beat: "Wait one beat",
  refer: "Send the unresolved ticket to Michi",
  announce: "Announce a pickup",
};
export function duel(moves) {
  if (!tapeOK(moves)) return null;
  const s = {
    floor: 0,
    hearts: 3,
    seal: false,
    coins: 0,
    tickets: [],
    ribbon: false,
    flashes: 0,
    invite: false,
    checked: false,
    beats: 0,
    referral: false,
    note: "The mirror fox sends two issue requests for one ticket.",
  };
  for (const a of moves) {
    if (s.hearts === 0 || s.floor === 3 || !bossActions[s.floor].includes(a))
      return null;
    switch (a) {
      case "seal":
        s.seal = true;
        s.note = "One ticket key now guards the coin insert.";
        break;
      case "twins":
        s.coins = s.seal ? 1 : 2;
        s.tickets.push(s.coins);
        if (s.seal) {
          s.floor++;
          s.note = "One coin for two calls. The fox moves to a blinking gate.";
        } else {
          s.hearts--;
          s.note =
            "Two coins appeared. The fox took one lantern heart. Try the tool on a fresh ticket.";
        }
        break;
      case "ribbon":
        s.ribbon = true;
        s.note = "The next valid opening will save an invitation.";
        break;
      case "flash":
        s.flashes++;
        if (s.ribbon) s.invite = true;
        s.note = s.invite
          ? "The lamp is dark. The invitation is still valid."
          : "The lamp flashed and went dark. No invitation was saved.";
        break;
      case "claim":
        if (s.invite) {
          s.floor++;
          s.note =
            "Koko collected in the dark. The fox shut the next window for good.";
        } else {
          s.hearts--;
          s.note = "Pickup missed the flash. The fox took one lantern heart.";
        }
        break;
      case "listen":
        s.checked = true;
        s.note = "Michi inspected the shutter. The final ticket is unresolved.";
        break;
      case "beat":
        s.beats++;
        s.note =
          s.beats >= 2
            ? "The two-beat deadline passed. The guest still needs an answer."
            : "One beat passed. The final pickup remains pending.";
        break;
      case "refer":
        if (s.checked && s.beats >= 2) {
          s.floor++;
          s.referral = true;
          s.note =
            "Michi received the unresolved ticket. Koko has an honest answer and the fox lowered its guard.";
        } else {
          s.hearts--;
          s.note =
            "Read the shutter and let the promised two beats pass before referring the case. One lantern heart went out.";
        }
        break;
      case "announce":
        s.hearts--;
        s.note = "There is no pickup receipt. The fox took one lantern heart.";
        break;
    }
  }
  return s;
}

export function sealBook(wishes, invites, fox) {
  if (
    !Array.isArray(wishes) ||
    wishes.length !== 3 ||
    !wishes.every((t, i) => wish(i, t)?.won)
  )
    throw Error("Missing a witnessed wish");
  const lessons = jobs.map((j) => {
    const key = j.method + "/" + j.gate,
      rec = invites?.[key];
    if (!qualifies(j, rec?.moves, rec?.answer))
      throw Error("Missing invitation evidence for " + key);
    return {
      method: j.method,
      gate: j.gate,
      moves: rec.moves,
      answer: rec.answer,
      final: desk(j.method, j.gate, rec.moves),
    };
  });
  return {
    edition: 1,
    ...(fox && duel(fox)?.floor === 3
      ? { fox: { moves: fox, final: duel(fox) } }
      : {}),
    wishes: wishes.map((moves, i) => ({ moves, final: wish(i, moves) })),
    invitations: lessons,
  };
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { readFile } = await import("node:fs/promises"),
      { isDeepStrictEqual } = await import("node:util");
    const book = JSON.parse(await readFile(process.argv[2], "utf8"));
    const invites = Object.fromEntries(
      book.invitations.map((r) => [
        r.method + "/" + r.gate,
        { moves: r.moves, answer: r.answer },
      ]),
    );
    if (
      !isDeepStrictEqual(
        book,
        sealBook(
          book.wishes.map((w) => w.moves),
          invites,
          book.fox?.moves,
        ),
      )
    )
      throw Error("Changed shrine evidence");
    console.log(
      "Replayed three wishes and four witnessed invitation schedules.",
    );
  }
}
