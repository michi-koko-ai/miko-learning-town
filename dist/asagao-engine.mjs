// Each frost is one retention check. Advancing the clock alone never removes a note.
export const editions = ["paper", "pinned"];
export function retention(edition, nights, strength) {
  if (
    !editions.includes(edition) ||
    !Number.isInteger(nights) ||
    nights < 0 ||
    !Number.isInteger(strength) ||
    strength < 1
  )
    throw new RangeError("Unknown bed, age or strength.");
  return Math.exp(
    edition === "paper" ? -nights / strength : (-nights / 5) * strength,
  );
}
export function frost(edition, nights, strength, ticket) {
  if (!Number.isInteger(ticket) || ticket < 0 || ticket > 99)
    throw new RangeError("Use a weather ticket from 0 to 99.");
  const chance = retention(edition, nights, strength);
  return { chance, kept: ticket / 100 <= chance };
}
export const strengths = [1, 3];
export function beds(age, ticket) {
  return editions.map((edition) =>
    strengths.map((strength) => frost(edition, age, strength, ticket)),
  );
}
function signature(result) {
  return result
    .map((row) => row.map((test) => (test.kept ? "1" : "0")).join(""))
    .join("/");
}
export const mothTickets = [30, 20, 4];
export function mothGarden(days) {
  let swept = true,
    finalOnly = true;
  const trail = [];
  for (let day = 1; day <= days; day++) {
    const draw = mothTickets[day - 1],
      check = frost("paper", day, 1, draw);
    const inspected = swept;
    if (swept) swept = check.kept;
    if (day === mothTickets.length) finalOnly = check.kept;
    trail.push({
      day,
      draw,
      chance: check.chance,
      inspected,
      swept,
      finalOnly,
    });
  }
  return trail;
}
export function opening() {
  return {
    step: "plant",
    day: 0,
    last: 0,
    strength: 1,
    tested: false,
    won: false,
    mothDay: 0,
    mothPin: false,
    age: 0,
    ticket: 40,
    report: null,
    message: "Koko has a delivery for the morning market.",
  };
}
export function act(state, move, value) {
  const next = (patch, message) => ({ ...state, ...patch, message });
  const hint = (message) => next({}, message);
  switch (state.step) {
    case "plant":
      if (move === "plant")
        return next(
          { step: "day1", day: 1 },
          "Filed Koko’s day-zero note under order A7. One night passes.",
        );
      break;
    case "day1":
      if (move === "recall")
        return next(
          { step: "frost", day: 3, last: 1, strength: 2 },
          "Michi used the note on day one to answer the courier. Its strength rose to 2. Two more nights pass.",
        );
      if (move === "skip")
        return next(
          { step: "frost", day: 3 },
          "Michi left the note on its shelf. The clerk returns on day three.",
        );
      break;
    case "frost":
      if (move === "shake") {
        const result = frost(
          "paper",
          state.day - state.last,
          state.strength,
          30,
        );
        return next(
          { step: result.kept ? "order" : "wilt", tested: true },
          result.kept
            ? "The bloom opens. The surviving note says West awning, recorded on day zero."
            : "The slip faded from this bed. Try using it when the courier asks on day one.",
        );
      }
      break;
    case "wilt":
      if (move === "rewind")
        return next(
          { step: "day1", day: 1, last: 0, strength: 1, tested: false },
          "Back at the courier’s question on day one.",
        );
      break;
    case "order":
      if (move === "west")
        return hint(
          "That slip came from day zero. Check the guest’s delivery order for a later change.",
        );
      if (move === "open")
        return next(
          { step: "deliver" },
          "Koko’s signed amendment · order A7 · day 3 · East awning, behind the tea stall.",
        );
      break;
    case "deliver":
      if (move === "west")
        return hint(
          "The same order has a newer signed amendment. Which awning did Koko request today?",
        );
      if (move === "east")
        return next(
          { step: "trial" },
          "Koko takes the pot at the east awning. You earned the Courier Blossom. Now investigate two nursery beds.",
        );
      break;
    case "trial":
      if (move === "age" && Number.isInteger(value) && value >= 0 && value <= 6)
        return next(
          { age: value, report: null },
          "Both beds now have the same age. Choose a prediction and ring the frost bell.",
        );
      if (
        move === "weather" &&
        Number.isInteger(value) &&
        value >= 0 &&
        value <= 99
      )
        return next(
          { ticket: value, report: null },
          "This weather ticket will be used for all four pots.",
        );
      if (
        move === "predict" &&
        ["reverse", "same", "neither"].includes(value)
      ) {
        const result = signature(beds(state.age, state.ticket));
        const divides = result === "01/10",
          same = result.split("/")[0] === result.split("/")[1];
        const correct =
          value === (divides ? "reverse" : same ? "same" : "neither");
        const gotPin = correct && divides;
        const feedback = gotPin
          ? "Mirror Blossom earned! Only strength 3 survives in the paper bed. Only strength 1 survives in the pinned bed."
          : correct
            ? "Your prediction matches. Find a frost where each bed keeps exactly one pot and the winners differ."
            : "Inspect the four bloom results. Move the weather ticket or try a different prediction.";
        return next(
          {
            report: { result, value, correct, feedback },
            won: state.won || gotPin,
          },
          feedback,
        );
      }
      if (
        move === "moth-night" &&
        state.won &&
        state.mothDay < mothTickets.length
      )
        return next(
          { mothDay: state.mothDay + 1 },
          "The moth delivered the next weather ticket.",
        );
      if (
        move === "moth-judge" &&
        state.won &&
        state.mothDay === mothTickets.length
      ) {
        if (value === "final-only")
          return next(
            { mothPin: true },
            "Moon Moth Seal earned. The nightly bed lost its note on day two. The market-day bed first checked on day three and kept its note.",
          );
        return hint(
          "Read the second night. Once a loader drops an entry, a later gentle frost cannot bring it back.",
        );
      }
      if (move === "replant")
        return {
          ...opening(),
          message: "A fresh order is ready in the nursery.",
        };
      break;
  }
  return state;
}
export function replay(log) {
  if (!Array.isArray(log)) return opening();
  return log.reduce(
    (s, row) => (Array.isArray(row) ? act(s, row[0], row[1]) : s),
    opening(),
  );
}
