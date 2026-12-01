export const instruments = { bell: "Bell", drum: "Taiko", bamboo: "Bamboo" };
export const melody = ["bell", "drum", "bamboo", "drum"];
export const finish = 5;
export const policies = {
  cursor: {
    applied: "Saved score position",
    received: "Last dispatched event",
    pulse: "Heartbeat counter",
  },
  write: {
    atomic: "One score-and-position transaction",
    split: "Two separate commits",
  },
  repeat: { unique: "Use each cue ID once", append: "Append every delivery" },
  retention: {
    full: "Keep the entire score",
    short: "Keep only events after the storm cue",
  },
  gap: {
    handoff: "Hand off an unavailable gap",
    skip: "Skip to the earliest retained cue",
  },
};
export const defaults = {
  cursor: "received",
  write: "split",
  repeat: "append",
  retention: "full",
  gap: "skip",
};
export const cuts = {
  partial: "Half a frame",
  received: "After dispatch",
  effect: "Between score and position",
  committed: "After commit",
};
export function valid(p) {
  return (
    p &&
    Object.entries(policies).every(
      ([k, v]) => typeof p[k] === "string" && Object.hasOwn(v, p[k]),
    )
  );
}
export function contiguous(score) {
  let pos = 0;
  while (score.includes(pos + 1)) pos++;
  return pos;
}
function ink(score, id, repeat) {
  if (repeat === "append" || !score.includes(id)) score.push(id);
}
export function trial(policy, fault, cut) {
  const score = Array.from({ length: fault - 1 }, (_, i) => i + 1);
  let received = fault - 1,
    applied = fault - 1,
    sealed = false;
  if (cut !== "partial") received = fault;
  if (cut === "committed" || (cut === "effect" && policy.write === "split"))
    ink(score, fault, policy.repeat);
  if (cut === "committed") applied = fault;
  const before = { score: [...score], received, applied };
  const resume = { applied, received, pulse: 90 }[policy.cursor],
    floor = policy.retention === "full" ? 1 : fault + 1;
  let status,
    attempts = [];
  if (resume > finish) status = "invalid";
  else if (resume + 1 < floor && policy.gap === "handoff") status = "handoff";
  else {
    for (let id = Math.max(resume + 1, floor); id <= finish; id++) {
      attempts.push(id);
      received = id;
      if (id === finish) {
        sealed = true;
        break;
      }
      ink(score, id, policy.repeat);
      applied = contiguous(score);
    }
    status = score.join(",") === "1,2,3,4" ? "exact" : "damaged";
  }
  return {
    fault,
    cut,
    before,
    resume,
    floor,
    attempts,
    score,
    received,
    applied,
    sealed,
    status,
    missing: melody.map((_, i) => i + 1).filter((id) => !score.includes(id)),
    duplicates: score.filter((id, i) => score.indexOf(id) !== i),
  };
}
export function audit(policy) {
  if (!valid(policy)) throw new RangeError("Unknown rehearsal settings");
  const runs = [2, 3].flatMap((id) =>
    Object.keys(cuts).map((cut) => trial(policy, id, cut)),
  );
  const totals = { exact: 0, damaged: 0, handoff: 0, invalid: 0 };
  for (const r of runs) totals[r.status]++;
  return { policy: { ...policy }, runs, totals };
}
export function frameParts(id) {
  const name = id === finish ? "seal" : melody[id - 1],
    text =
      "id: " +
      id +
      "\nevent: cue\ndata: " +
      JSON.stringify({ name, label: "雨" }) +
      "\n\n";
  const bytes = new TextEncoder().encode(text),
    at = bytes.indexOf(0xe9) + 1;
  return [bytes.slice(0, at), bytes.slice(at, -1), bytes.slice(-1)];
}
// A lesson frame always has one explicit ID, one cue event and one JSON data line.
export function readFrame(id, count) {
  const decoder = new TextDecoder(),
    parts = frameParts(id);
  let text = "";
  for (const bytes of parts.slice(0, count))
    text += decoder.decode(bytes, { stream: true });
  const match = /^id: (\d+)\nevent: cue\ndata: (.+)\n\n$/.exec(text);
  return {
    text,
    bytes: parts.slice(0, count).reduce((n, v) => n + v.length, 0),
    lastBytes: [...(parts.slice(0, count).at(-1) || [])]
      .slice(-5)
      .map((n) => n.toString(16).padStart(2, "0"))
      .join(" "),
    event: match ? { id: Number(match[1]), ...JSON.parse(match[2]) } : null,
  };
}
export const chapters = {
  ribbon: {
    name: "Unfold the ribbon",
    level: "Beginner · Event framing",
    goal: "Assemble the first cue in three pieces. Strike each instrument only after its complete cue arrives.",
    example:
      "A chat client can receive half a character or half a tool update. It waits for the complete event before passing it to the application.",
  },
  wire: {
    name: "Cross the rain break",
    level: "Apprentice · Resume a stream",
    goal: "The rain cuts cue 2 in the middle of a character. Reconnect the same parade and recover the missing beat.",
    example:
      "A long-running agent can keep working after a tab disconnects. A retained event log lets a client request later events from an identified run.",
  },
  gap: {
    name: "Find the quiet beat",
    level: "Advanced · Received and applied",
    goal: "The stand receives cue 2, then restarts before recording it. Find the last position that proves the score is durable.",
    example:
      "A progress UI receives a reservation event before saving it. Resuming after the received event can leave a permanent hole in the saved view.",
  },
  echo: {
    name: "Calm the echo spirit",
    level: "Advanced · Duplicate delivery",
    goal: "Cue 2 reached the score, but its position was saved separately. Replay from the saved position and use the inked cue ID to quiet its echo.",
    example:
      "A retry can redeliver a completed event. A unique run and event identity can keep a transactional score from counting it twice.",
  },
  archive: {
    name: "Rescue the torn score",
    level: "Expert · Retained history",
    goal: "The archive now starts at cue 3. Decide what Koko can honestly report when the missing second cue is unavailable.",
    example:
      "A provider can expire old history. Retrieve a trustworthy snapshot or hand off the incomplete case with its missing range.",
  },
};
export function initial(chapter) {
  const first = chapter === "ribbon";
  return {
    chapter,
    score: first ? [] : [1],
    received: first ? 0 : 1,
    applied: first ? 0 : 1,
    next: first ? 1 : 2,
    parts: 0,
    phase: first ? "feed" : "storm",
    dedup: false,
    fromSaved: false,
    sealed: false,
    status: "",
    view: "",
    message: first
      ? "Pull the first piece of Michi’s score."
      : "Read the storm slip to see exactly where the connection broke.",
  };
}
export function play(s, action) {
  const n = { ...s, score: [...s.score] };
  const id = s.next;
  if (s.phase === "storm" && action === "storm") {
    n.phase = "resume";
    if (s.chapter === "wire") {
      n.view = readFrame(2, 1).text;
      n.message =
        "Rain cut the frame after byte E9. Its unfinished text was discarded. Cue 1 is the last dispatched event.";
    } else {
      n.received = 2;
      if (s.chapter === "echo") {
        n.score.push(2);
        n.message =
          "The ledger contains cue 2. A restart came before the second commit saved the position. Find the old receipt on replay.";
      } else
        n.message =
          s.chapter === "archive"
            ? "The stand lost cue 2 before saving. The archive has expired events 1 and 2."
            : "Cue 2 reached the stand, but its score write never committed. The transport remembers receiving 2.";
    }
  } else if (
    s.phase === "resume" &&
    ["applied", "received", "pulse"].includes(action)
  ) {
    const cursor = { applied: s.applied, received: s.received, pulse: 90 }[
      action
    ];
    if (cursor > finish) {
      n.message =
        "90 counts heartbeats on this connection. The stored score ends at event 5. Choose an event position.";
      return n;
    }
    const floor = s.chapter === "archive" ? 3 : 1;
    if (cursor + 1 < floor) {
      n.phase = "expired";
      n.message =
        "Position " +
        cursor +
        " needs cue " +
        (cursor + 1) +
        ", but retained history begins at " +
        floor +
        ". Choose what to do with the gap.";
    } else {
      n.next = cursor + 1;
      n.parts = 0;
      n.phase = "feed";
      n.view = "";
      n.fromSaved = action === "applied";
      n.message =
        "Reopened the same parade after event " +
        cursor +
        ". Pull its next complete frame.";
    }
  } else if (s.phase === "expired" && action === "keeper") {
    n.phase = "end";
    n.status = "charm";
    n.message =
      "Archive lantern earned. The keeper received the run ID, saved position 1 and missing cue 2. The score remains open.";
  } else if (s.phase === "expired" && action === "skip") {
    n.next = 3;
    n.phase = "feed";
    n.message =
      "The remaining archive starts at cue 3. Check the finished score for the missing beat.";
  } else if (s.phase === "feed" && action === "pull") {
    n.parts = s.chapter === "ribbon" && id === 1 ? s.parts + 1 : 3;
    const frame = readFrame(id, n.parts);
    n.view = frame.text;
    if (!frame.event) {
      n.message =
        n.parts === 1
          ? "The first byte of 雨 arrived. The decoder is waiting for the remaining bytes."
          : "The JSON is readable. One more newline closes this event.";
    } else {
      n.received = id;
      if (id === finish) {
        n.sealed = true;
        n.phase = "end";
        const complete = n.score.join(",") === "1,2,3,4";
        n.status =
          complete &&
          (s.chapter !== "echo" || (s.fromSaved && s.dedup)) &&
          s.chapter !== "archive"
            ? "charm"
            : "retry";
        n.message =
          n.status === "charm"
            ? "Parade charm earned. Michi sent the closing seal and all four cue IDs are in order."
            : complete
              ? "Four cues are present. Replay from the saved position and check the repeated cue’s receipt to demonstrate echo recovery."
              : "Michi sent a closing seal. The stored score still has a missing or repeated cue. Rehearse this squall again.";
      } else {
        n.phase = "ready";
        n.message =
          "Dispatched cue " +
          id +
          " · " +
          instruments[melody[id - 1]] +
          ". " +
          (s.score.includes(id)
            ? "Look for this cue’s receipt before recording it again."
            : "Strike its matching instrument to ink the score.");
      }
    }
  } else if (
    action === "receipt" &&
    s.phase === "ready" &&
    s.score.includes(id)
  ) {
    n.dedup = true;
    n.applied = contiguous(n.score);
    n.next++;
    n.parts = 0;
    n.phase = "feed";
    n.message =
      "Receipt found for cue " +
      id +
      ". Its original mark stays in place and the saved position catches up.";
  } else if (Object.hasOwn(instruments, action) && s.phase !== "end") {
    if (s.phase !== "ready") {
      n.message =
        "Koko holds the beat. A complete dispatched cue is needed before striking.";
      return n;
    }
    if (action !== melody[id - 1]) {
      n.message =
        "This cue calls for " +
        instruments[melody[id - 1]] +
        ". Try that instrument.";
      return n;
    }
    n.score.push(id);
    n.applied = contiguous(n.score);
    n.next++;
    n.parts = 0;
    n.phase = "feed";
    n.message =
      "Recorded cue " +
      id +
      " · " +
      instruments[action] +
      ". Pull the next cue.";
  } else return null;
  return n;
}
