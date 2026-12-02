/* A signed trial is keyed by the physical experiment. A slip can cite other slips. */
const trial = (result, weather, period, gate = "East") => ({
  result,
  weather,
  period,
  gate,
});
export const rounds = {
  dusk: {
    title: "The moth with three signatures",
    period: "before oiling",
    task: "The moth says three cats saw the wet East hinge stick. Find out how many separate tests they saw.",
    slips: ["lantern", "sketch", "basket"],
    notes: {
      lantern: {
        label: "Moth’s lantern",
        hint: "Copied from the minutes of wet test H7.",
        parents: ["minutes"],
      },
      minutes: { label: "Crew minutes", parents: ["H7"] },
      sketch: {
        label: "Koko’s sketch",
        hint: "Drawn while the crew ran H7.",
        parents: ["H7"],
      },
      basket: {
        label: "Baker’s bundle",
        hint: "The crew minutes and a dry trial.",
        parents: ["minutes", "D2"],
      },
    },
    trials: {
      H7: trial("stuck", "wet", "before oiling"),
      D2: trial("free", "dry", "before oiling"),
    },
    rigs: {
      mist: {
        label: "Mist the East hinge",
        id: "H11",
        record: trial("stuck", "wet", "before oiling"),
      },
      shade: {
        label: "Try the dry East hinge",
        id: "D8",
        record: trial("free", "dry", "before oiling"),
      },
    },
  },
  dawn: {
    title: "The moth at the morning bell",
    period: "after oiling",
    task: "Two slips say the repair worked. Check every delivery in the morning pouch before Koko reports what happened.",
    slips: ["ribbon", "roundup", "lost", "late"],
    notes: {
      ribbon: {
        label: "Ribbon on the gate",
        hint: "Wet retest H9, after oiling.",
        parents: ["H9"],
      },
      roundup: {
        label: "Michi’s morning digest",
        hint: "Post-repair tests H9 and H10, plus an older run.",
        parents: ["ribbon", "H10", "H7"],
      },
      lost: {
        label: "Loose moth wing",
        hint: "Its source tag has torn away.",
        parents: ["torn"],
      },
      late: {
        label: "Late keeper envelope",
        hint: "From a new wet retest, H12.",
        parents: ["H12"],
      },
    },
    trials: {
      H9: trial("free", "wet", "after oiling"),
      H10: trial("free", "wet", "after oiling"),
      H7: trial("stuck", "wet", "before oiling"),
      H12: trial("stuck", "wet", "after oiling"),
    },
    rigs: {},
  },
};
export const answers = {
  stuck: "Report repeated sticking",
  free: "Report repeated free swings",
  mixed: "Report mixed results",
};
export function start() {
  return { opened: [], sampled: [], marks: {}, pinned: null, verdict: null };
}

export function trace(note, notes, trials, path = []) {
  const chain = [...path, note];
  if (path.includes(note)) return [{ chain, warning: "circular citation" }];
  if (Object.hasOwn(trials, note))
    return [{ chain, id: note, record: trials[note] }];
  if (!Object.hasOwn(notes, note))
    return [{ chain, warning: "missing source" }];
  return notes[note].parents.flatMap((parent) =>
    trace(parent, notes, trials, chain),
  );
}
export function readDesk(round, state) {
  const trials = { ...round.trials };
  const fronts = [...state.opened];
  for (const rig of state.sampled) {
    const { id, record } = round.rigs[rig];
    trials[id] = record;
    fronts.push(id);
  }
  const paths = fronts.flatMap((id) => trace(id, round.notes, trials));
  const eligible = new Map();
  for (const { id, record } of paths) {
    if (
      record?.gate === "East" &&
      record.weather === "wet" &&
      record.period === round.period
    )
      eligible.set(id, record.result);
  }
  const outcomes = new Set(eligible.values());
  const report =
    eligible.size < 2 ? null : outcomes.size > 1 ? "mixed" : [...outcomes][0];
  return {
    paths,
    receipts: Object.fromEntries(eligible),
    report,
    unopened: round.slips.filter((id) => !state.opened.includes(id)),
  };
}

export function move(round, state, action, value) {
  const stay = (message) => ({ state, message });
  if (state.verdict) return stay("Koko already signed this report.");
  if (
    action === "guess" &&
    ["0", "1", "2"].includes(value) &&
    state.opened.length < round.slips.length
  ) {
    const pinned = state.pinned === value ? null : value;
    return {
      state: { ...state, pinned },
      message:
        pinned === null
          ? "Prediction unpinned."
          : "Prediction pinned. Choose a sealed slip and follow its thread.",
    };
  }
  if (action === "trace" && round.slips.includes(value)) {
    if (state.opened.includes(value))
      return stay("This thread is already on the board.");
    const next = { ...state, opened: [...state.opened, value], pinned: null };
    let message =
      "Follow the thread from " + round.notes[value].label + " to its source.";
    if (state.pinned !== null) {
      const before = readDesk(round, state).receipts,
        after = readDesk(round, next).receipts;
      const lit = Object.keys(after).filter((id) => !Object.hasOwn(before, id));
      const guess = Number(state.pinned);
      next.marks = { ...state.marks, [value]: { guess, lit } };
      message =
        (guess === lit.length
          ? "A dewdrop for Koko! "
          : "The moth reveals its thread. ") +
        "You predicted " +
        guess +
        ". New lanterns: " +
        lit.length +
        (lit.length ? " (" + lit.join(", ") + ")." : ".");
    }
    return { state: next, message };
  }
  if (action === "test" && Object.hasOwn(round.rigs, value)) {
    if (state.sampled.includes(value))
      return stay("That signed test is already on the board.");
    const rig = round.rigs[value];
    return {
      state: { ...state, sampled: [...state.sampled, value] },
      message:
        "You ran a fresh test. " +
        rig.id +
        " records a " +
        rig.record.weather +
        " hinge that " +
        (rig.record.result === "stuck" ? "stuck." : "swung free."),
    };
  }
  if (action === "report" && Object.hasOwn(answers, value)) {
    const board = readDesk(round, state);
    if (board.unopened.length)
      return stay(
        "Koko is keeping the report open. Unroll the remaining slips so a contrary test cannot be left out.",
      );
    if (!board.report)
      return stay(
        "Only " +
          Object.keys(board.receipts).length +
          " matching signed test so far. The crew asks for a second wet East trial.",
      );
    if (board.report !== value)
      return stay(
        board.report === "mixed"
          ? "One matching wet test stuck while others swung free. A single verdict would hide a result."
          : "Check each matching lantern. Its signed test records whether the hinge stuck or swung free.",
      );
    return {
      state: { ...state, verdict: value },
      message: "Koko signs the report and returns the moth’s lantern.",
    };
  }
  return stay("Choose a slip, rig or report on the board.");
}
export function restore(round, saved) {
  let s = start();
  if (!saved || typeof saved !== "object") return s;
  if (Array.isArray(saved.opened))
    for (const id of saved.opened) {
      if (!round.slips.includes(id) || s.opened.includes(id)) continue;
      const guess = saved.marks?.[id]?.guess;
      if (Number.isInteger(guess))
        s = move(round, s, "guess", String(guess)).state;
      s = move(round, s, "trace", id).state;
    }
  if (Array.isArray(saved.sampled))
    for (const rig of saved.sampled) {
      if (typeof rig === "string") s = move(round, s, "test", rig).state;
    }
  if (typeof saved.pinned === "string")
    s = move(round, s, "guess", saved.pinned).state;
  return typeof saved.verdict === "string"
    ? move(round, s, "report", saved.verdict).state
    : s;
}
if (
  typeof process !== "undefined" &&
  process.argv[1] &&
  import.meta.url === new URL("file://" + process.argv[1]).href
) {
  for (const [name, round] of Object.entries(rounds)) {
    const checked = restore(round, {
      opened: round.slips,
      sampled: name === "dusk" ? ["mist"] : [],
    });
    console.log(
      name,
      JSON.stringify(readDesk(round, checked).receipts),
      readDesk(round, checked).report,
    );
  }
}
