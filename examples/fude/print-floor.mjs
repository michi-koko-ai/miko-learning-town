export const locations = ["Willow Bridge", "Koi Pond", "Moon Garden"];
export const orders = [
  {
    id: "collector",
    name: "The festival archivist",
    edition: "saved",
    readable: true,
    task: "Deliver the invitation already in the festival archive.",
    goal: "Read the saved file when the guest asks what was published.",
  },
  {
    id: "painter",
    name: "Koko at the easel",
    edition: "draft",
    readable: true,
    task: "Carry Koko’s open invitation to the lantern makers.",
    goal: "Read the editor’s buffer when the guest asks about an unsaved change.",
  },
  {
    id: "visitor",
    name: "The umbrella maker",
    edition: "draft",
    readable: false,
    task: "Find Koko’s newest invitation while the easel hatch is closed.",
    goal: "Ask the editor for the missing text when a client does not offer a buffer reader.",
  },
  {
    id: "moth",
    name: "The hurried moon moth",
    edition: "draft",
    readable: true,
    changes: true,
    task: "Read the draft and check again if Koko changes the meeting place.",
    goal: "Explain why the right tool can still return a reading that becomes old.",
  },
  {
    id: "twins",
    name: "Michi’s archive twins",
    edition: "saved",
    readable: true,
    same: true,
    task: "Certify the archived invitation. Both sheets happen to have the same words.",
    goal: "Use evidence from the edition that the guest actually asked about.",
  },
];
export function fresh(id) {
  const job = orders.find((j) => j.id === id);
  if (!job) throw new Error("Unknown invitation");
  return {
    id,
    station: "press",
    draft: locations[1],
    saved: job.same ? locations[1] : locations[0],
    receipt: null,
    changed: false,
    done: false,
    feedback: "The little press needs a reading. Walk to a station.",
    trace: [],
  };
}
export function step(current, action) {
  const job = orders.find((j) => j.id === current.id);
  const next = { ...current, trace: [...current.trace] };
  if (next.done) return next;
  function say(line) {
    next.feedback = line;
  }
  function log(line) {
    next.trace.push(line);
    say(line);
  }
  if (["archive", "easel", "press"].includes(action)) {
    next.station = action;
    say(
      {
        archive: "Archive drawer · read the saved invitation.",
        easel: "Wet-ink easel · inspect Koko’s open draft.",
        press: "Hand press · check the reading before sending the invitation.",
      }[action],
    );
    return next;
  }
  if (action === "read" && next.station === "archive") {
    next.receipt = { edition: "saved", source: "archive", text: next.saved };
    log("Archive → " + next.saved + ". The saved file supplied this reading.");
  } else if (action === "read" && next.station === "easel") {
    if (!job.readable) {
      log(
        "The editor did not advertise a draft reader. Ask Koko at the easel to show her invitation.",
      );
      return next;
    }
    next.receipt = { edition: "draft", source: "editor", text: next.draft };
    log("Editor → " + next.draft + ". The client supplied the open draft.");
    if (job.changes && !next.changed) {
      next.changed = true;
      next.draft = locations[2];
      log(
        "Edit bell! Koko changed the open draft after the reading. Your slip still says " +
          next.receipt.text +
          ".",
      );
    }
  } else if (action === "ask" && next.station === "easel" && !job.readable) {
    next.receipt = { edition: "draft", source: "guest", text: next.draft };
    log(
      "Koko shared her open draft → " +
        next.draft +
        ". Her message supplied this reading.",
    );
  } else if (action === "stamp" && next.station === "press") {
    const r = next.receipt;
    if (!r)
      log("The press is empty. Bring a slip from one of the two stations.");
    else if (r.edition !== job.edition)
      log(
        "Wrong edition. You brought the " +
          r.edition +
          " invitation. This guest asked for the " +
          job.edition +
          " edition.",
      );
    else if (r.text !== next[job.edition])
      log(
        "The meeting place changed after this reading. Take another reading before stamping.",
      );
    else {
      next.done = true;
      log(
        "Seal earned! Send the guest to " +
          r.text +
          ". Your " +
          r.source +
          " slip supports these directions.",
      );
    }
  } else say("Walk to the station that offers this action.");
  return next;
}
