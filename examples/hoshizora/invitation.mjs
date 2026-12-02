// Change the time of one existing festival meeting. All effects stay inside this desk.
export const times = {
  early: "09:00 JST / 00:00 UTC",
  late: "10:00 JST / 01:00 UTC",
};
export const shifts = {
  blossom: {
    name: "Two morning slots",
    goal: "Hana asked for a morning meeting. Both times are free. Read the book, ask which one she wants, then update the invitation.",
    wants: "late",
  },
  rain: {
    name: "A room changes",
    goal: "Hana chose nine. Another clerk may edit the invitation while your approved draft waits. Keep the clerk’s room change when you move the time.",
    wants: "early",
  },
  hand: {
    name: "Koko takes the seal",
    goal: "Hana chose ten. If Koko takes over sending, give her the draft. Only the person holding the seal may finish.",
    wants: "late",
  },
};
export function openDesk(id) {
  if (!Object.hasOwn(shifts, id)) throw Error("Unknown departure desk.");
  return {
    id,
    heard: id !== "blossom",
    event: { time: "11:00 JST / 02:00 UTC", room: "Lantern Hall", version: 1 },
    seen: null,
    draft: null,
    approved: false,
    seal: "Michi",
    interruption: false,
    versionHeld: false,
    ownerHeld: false,
    receipt: null,
  };
}
export function deskMove(s, cmd) {
  if (s.receipt)
    return "Already filed " + s.receipt.id + ". The invitation has one update.";
  if (cmd === "read") {
    s.seen = { ...s.event };
    return (
      "Calendar tool read time, room and version " +
      s.seen.version +
      ". Both morning slots are open."
    );
  }
  if (cmd === "ask") {
    s.heard = true;
    return (
      "Hana chooses " +
      times[shifts[s.id].wants] +
      ". Her answer identifies the desired slot."
    );
  }
  if (cmd === "early" || cmd === "late") {
    if (!s.seen)
      return "Read the meeting first so the draft can preserve its room and version.";
    s.draft = { slot: cmd, room: s.seen.room, version: s.seen.version };
    s.approved = false;
    return (
      "Folded a draft for " +
      times[cmd] +
      " in " +
      s.draft.room +
      ". It now needs Hana’s approval."
    );
  }
  if (cmd === "approve") {
    if (!s.draft) return "Fold a time into the paper invitation first.";
    if (!s.heard)
      return "Both times fit the request. Ask Hana which one she wants.";
    if (s.draft.slot !== shifts[s.id].wants)
      return "Hana leaves the seal open. Read her preference and change the time.";
    s.approved = true;
    return "Hana approves this time and room on this version.";
  }
  if (cmd !== "send" && cmd !== "hand") throw Error("Unknown calendar action.");
  if (!s.approved) return "This draft needs a current approval.";
  if (cmd === "hand" && s.seal !== "Koko")
    return "Michi still holds the sending seal. Her approved draft can go through the harness.";
  let arrival = "";
  if (!s.interruption && cmd === "send") {
    s.interruption = true;
    if (s.id === "rain") {
      s.event.room = "Rain Pavilion";
      s.event.version++;
      arrival = "A clerk just moved the meeting to Rain Pavilion. ";
    }
    if (s.id === "hand") {
      s.seal = "Koko";
      arrival = "Koko took the sending seal before Michi could act. ";
    }
  }
  if (cmd === "send" && s.seal !== "Michi") {
    s.ownerHeld = true;
    return (
      arrival +
      "The harness held Michi’s update. Hand the approved paper to Koko."
    );
  }
  if (s.draft.version !== s.event.version) {
    s.versionHeld = true;
    s.approved = false;
    return (
      arrival +
      "Version check failed. Read the changed meeting, fold a fresh draft and get approval for its room."
    );
  }
  const author = cmd === "send" ? "Michi" : "Koko";
  s.event = {
    room: s.draft.room,
    time: times[s.draft.slot],
    version: s.event.version + 1,
  };
  s.receipt = {
    id: "INV-" + s.id,
    author,
    room: s.event.room,
    time: s.event.time,
  };
  return (
    author +
    " updated the existing invitation. " +
    s.event.time +
    " at " +
    s.event.room +
    "."
  );
}
export function deskPass(id, commands) {
  if (!Object.hasOwn(shifts, id) || !Array.isArray(commands)) return false;
  const s = openDesk(id);
  try {
    for (const cmd of commands) {
      if (s.receipt) return false;
      deskMove(s, cmd);
    }
  } catch {
    return false;
  }
  if (!s.receipt || s.receipt.time !== times[shifts[id].wants]) return false;
  if (id === "rain") return s.versionHeld && s.receipt.room === "Rain Pavilion";
  if (id === "hand") return s.ownerHeld && s.receipt.author === "Koko";
  return s.heard;
}
