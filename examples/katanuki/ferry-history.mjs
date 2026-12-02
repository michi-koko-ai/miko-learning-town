import { check, paths } from "./history.mjs";

export const landings = [
  {
    id: "lantern",
    name: "Lantern Pier",
    lost: "Koko",
    values: ["bag", "empty"],
    clue: "Two booking agents arrive together. Michi receives a seat. Ink covers Koko’s reply.",
    lesson:
      "A seat for Koko would sell the last seat twice. A waitlist slip would explain the whole shift. Ask Koko for her copy before reporting a double booking.",
    ops: [
      { id: "Michi", kind: "claim", call: 1, end: 4, out: "bag" },
      { id: "Koko", kind: "claim", call: 2, end: 3 },
    ],
  },
  {
    id: "reed",
    name: "Reed Bridge",
    lost: "Clerk",
    values: ["0", "1"],
    clue: "The clerk counts the free seats while Koko books the last one. The count on the receipt has faded.",
    lesson:
      "A count of one fits before the booking. A count of zero fits after it. Both counts are possible because the calls overlap.",
    ops: [
      { id: "Clerk", kind: "read", call: 1, end: 4 },
      { id: "Koko", kind: "claim", call: 2, end: 3, out: "bag" },
    ],
  },
  {
    id: "moon",
    name: "Moon Gate",
    lost: "Clerk",
    values: ["0", "1"],
    clue: "Michi and Koko each receive a seat. The crew releases another only after both bookings end. A later count is smudged.",
    lesson:
      "Both seat promises were already on paper when the crew released the extra seat. Either reading leaves the earlier double booking unexplained.",
    ops: [
      { id: "Michi", kind: "claim", call: 1, end: 4, out: "bag" },
      { id: "Koko", kind: "claim", call: 2, end: 3, out: "bag" },
      { id: "Crew", kind: "refill", call: 5, end: 6, out: "added" },
      { id: "Clerk", kind: "read", call: 7, end: 8 },
    ],
  },
];

export function reading(landing, value) {
  if (!landing.values.includes(value))
    throw new Error("Unknown manifest reading");
  return {
    id: landing.id + "-" + value,
    start: 1,
    label: landing.name,
    ops: landing.ops.map((op, client) => ({
      ...op,
      client,
      out: op.id === landing.lost ? value : op.out,
    })),
  };
}

export function validFinding(landing, value, finding) {
  if (!finding) return false;
  const p = reading(landing, value);
  if (finding.impossible === true) return paths(p).length === 0;
  return (
    Array.isArray(finding.order) &&
    finding.order.length === p.ops.length &&
    !check(p, finding.order).reason
  );
}

export function conclusion(landing) {
  const count = landing.values.filter(
    (value) => paths(reading(landing, value)).length > 0,
  ).length;
  return count === 0
    ? "neither"
    : count === landing.values.length
      ? "both"
      : "missing";
}

export function validCrossing(landing, crossing) {
  return (
    crossing?.id === landing.id &&
    crossing.verdict === conclusion(landing) &&
    landing.values.every((value) =>
      validFinding(landing, value, crossing.findings?.[value]),
    )
  );
}

export function ferryWords(text) {
  return String(text)
    .replaceAll("bag", "seat")
    .replaceAll("empty", "waitlist")
    .replaceAll("added", "released")
    .replaceAll("claim", "book")
    .replaceAll("refill", "release")
    .replaceAll("on the tray", "free seats");
}
