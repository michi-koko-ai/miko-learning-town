export const map = ["....#", ".#...", "...#.", "#...."];
export const squares = map
  .join("")
  .split("")
  .flatMap((tile, i) => (tile === "." ? [i] : []));
export const directions = ["north", "east", "south", "west"];
export const places = {
  0: "Post office",
  1: "Willow path",
  2: "Red bridge",
  3: "Plum bakery",
  5: "Tea lane",
  7: "Bell square",
  8: "Potters’ lane",
  9: "Blue cottage",
  10: "Ink shop",
  11: "Heron lane",
  12: "Hillside shrine",
  14: "Stone steps",
  16: "Lantern path",
  17: "Rail station",
  18: "Red mailbox",
  19: "Pond gate",
};
export const orders = [
  {
    id: "ink",
    title: "The frog’s short ticket",
    start: 0,
    goal: 12,
    limit: 2,
    guide:
      "The frog promised the shrine in two moves. Try south, south to the ink shop before the bell. File what actually happened.",
    skill: "Keep the original delivery score when you reuse a missed trip.",
    gift: "Ink frog charm",
  },
  {
    id: "bridge",
    title: "A route through the bridge",
    start: 0,
    goal: 3,
    limit: 6,
    guide:
      "Deliver to the plum bakery. East, east, east crosses the red bridge. Then practice an earlier move whose new destination still lies ahead.",
    skill:
      "Choose a goal from the future of this trip and score the selected move.",
    gift: "Plum bridge charm",
  },
  {
    id: "apprentice",
    title: "The lantern apprentice",
    start: 9,
    goal: 17,
    limit: 6,
    guide:
      "Walk from the blue cottage to the rail station via the red mailbox. Try south, south, west, west. Teach the apprentice to find that mailbox from your own footsteps.",
    skill:
      "Train a goal-conditioned policy on alternate goals from one recorded journey.",
    gift: "Postmaster frog charm",
  },
];
export function step(s, a) {
  const x = s % 5,
    y = Math.floor(s / 5);
  const offsets = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const [dx, dy] = offsets[a],
    col = x + dx,
    row = y + dy;
  if (col < 0 || col >= 5 || row < 0 || row >= 4 || map[row][col] === "#")
    return s;
  return row * 5 + col;
}
export function reward(end, goal) {
  return Number(end === goal);
}
export function nextStep(trip, a) {
  const from = trip.moves.at(-1)?.to ?? trip.start;
  return { from, a, to: step(from, a) };
}
export function succeeded(trip) {
  return trip.moves.some((m) => m.to === trip.goal);
}
export function futureGoals(trip, index) {
  return [...new Set(trip.moves.slice(index).map((m) => m.to))];
}
export function checkCopy(order, trip, index, goal, score) {
  if (!trip.moves[index]) return "Pick a recorded move.";
  if (goal === trip.goal)
    return "The original goal is already on the guest ticket. Choose a different practice destination.";
  if (!futureGoals(trip, index).includes(goal))
    return "Michi did not reach that tile on this move or later. Read the rest of this trip before choosing a practice goal.";
  if (
    order.id === "ink" &&
    (trip.moves[index].from === trip.moves[index].to ||
      trip.moves[index].to !== goal)
  )
    return "Choose a move that changed squares, then use the square it reached as your practice goal.";
  if (order.id === "bridge" && trip.moves[index].to === goal)
    return "This bridge lesson asks for a later destination. Use move 1 and a goal reached on a later move.";
  if (order.id === "apprentice" && goal !== 18)
    return "The apprentice’s practice order asks for the red mailbox.";
  if (score !== reward(trip.moves[index].to, goal))
    return "Compare where this one move ended with the practice destination. An immediate reward of one means they match.";
  return "";
}
export function lookupRoute(actions, start, goal, limit = 6) {
  const trace = [start];
  for (let i = 0; i < limit && trace.at(-1) !== goal; i++) {
    const from = trace.at(-1),
      a = Number(
        actions[squares.indexOf(goal) * squares.length + squares.indexOf(from)],
      );
    trace.push(step(from, a));
  }
  return trace;
}
export function trainNotebook(trip, withFuture) {
  const table = new Map();
  const row = (s, g) => {
    const key = s + ":" + g;
    if (!table.has(key)) table.set(key, [0, 0, 0, 0]);
    return table.get(key);
  };
  // Exhaustively revisit this single student episode. The larger experiment samples randomly.
  for (let pass = 0; pass < 32; pass++) {
    for (let i = trip.moves.length - 1; i >= 0; i--) {
      const { from, a, to } = trip.moves[i];
      const goals = withFuture
        ? new Set([trip.goal, ...futureGoals(trip, i)])
        : [trip.goal];
      for (const g of goals) {
        const values = row(from, g),
          target = to === g ? 1 : 0.9 * Math.max(...row(to, g));
        values[a] += 0.5 * (target - values[a]);
      }
    }
  }
  return squares
    .flatMap((g) =>
      squares.map((s) => {
        const values = row(s, g);
        return values.indexOf(Math.max(...values));
      }),
    )
    .join("");
}
export const races = [
  { id: "bakery", name: "Race to the plum bakery", start: 0, goal: 3 },
  { id: "station", name: "Race from the stone steps", start: 14, goal: 17 },
];
export function compare(record, start, goal) {
  const original = lookupRoute(record.original.actions, start, goal),
    future = lookupRoute(record.future.actions, start, goal);
  const a = original.at(-1) === goal,
    b = future.at(-1) === goal;
  return {
    original,
    future,
    outcome: a ? (b ? "both" : "original") : b ? "future" : "neither",
  };
}
