import { start, act } from "./engine.mjs";

export const strategies = {
  first: "Ask at the depot",
  fork: "Take shared track, then ask",
  moon: "Assume Moon at a fork",
};
// All strategies see the same two possible destinations and the same conductor's announcements.
export function rideTrial(strategy, destination, announcement) {
  if (
    !Object.hasOwn(strategies, strategy) ||
    !["moon", "bloom"].includes(destination) ||
    typeof announcement !== "boolean"
  )
    throw Error("Unknown railway trial.");
  const s = start("mist");
  s.target = destination;
  let questions = 0,
    revealed = false;
  const ask = () => {
    questions++;
    act(s, "ask");
  };
  act(s, "delegate");
  if (strategy === "first") ask();
  for (let i = 0; i < 16 && !s.delivered; i++) {
    if (s.place === "fork" && announcement && !revealed) {
      revealed = true;
      if (!s.known) {
        s.known = true;
        s.revision++;
      }
      s.log.push({
        place: s.place,
        command: "announcement",
        msg: "The conductor reads the ticket aloud: " + destination + ".",
      });
    }
    if (s.place === "moon" || s.place === "bloom") {
      act(s, "ring");
      if (s.delivered) break;
      if (!s.known) ask();
    }
    if (!s.known && s.place === "fork" && strategy === "fork") ask();
    act(s, !s.known && strategy === "moon" ? "guess" : "propose");
    if (!s.pending) throw Error("A proposed trip could not leave its stop.");
    act(s, "dispatch");
  }
  if (!s.delivered) throw Error("Trip failed to finish.");
  return {
    strategy,
    destination,
    announcement,
    questions,
    edges: s.steps,
    wrong: s.mistakenDrops,
    trace: s.log.map((row) => row.msg),
  };
}
export function allTrials() {
  return Object.keys(strategies).flatMap((policy) =>
    ["moon", "bloom"].flatMap((goal) =>
      [false, true].map((clue) => rideTrial(policy, goal, clue)),
    ),
  );
}
