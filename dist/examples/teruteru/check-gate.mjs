import { readFileSync } from "node:fs";
import { passes } from "./parcel-rule.mjs";
const book = JSON.parse(readFileSync(process.argv[2], "utf8"));
if (
  book.edition !== 1 ||
  !Array.isArray(book.tickets) ||
  book.tickets.length !== 2 ||
  !book.tickets.every(passes) ||
  new Set(book.tickets.map((t) => t.round)).size !== 2
) {
  throw Error(
    "The book needs both shifts, working rules and the original delivery evidence.",
  );
}
console.log("Both rain bell seals replayed successfully.");
