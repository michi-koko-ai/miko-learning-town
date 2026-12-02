import { readFileSync } from "node:fs";
import { validTicket } from "./engine.mjs";
import { deskPass } from "./invitation.mjs";
import { allTrials } from "./route-trials.mjs";
const args = process.argv.slice(2);
if (args[0] === "trials") {
  console.log(JSON.stringify(allTrials(), null, 2));
} else {
  if (args.length !== 2)
    throw Error(
      "Provide the three-ride railway book and the three-shift invitation book, or use trials.",
    );
  const [rail, paper] = args.map((file) =>
    JSON.parse(readFileSync(file, "utf8")),
  );
  function check(book, rows, passes) {
    if (
      book.edition !== 1 ||
      !Array.isArray(rows) ||
      rows.length !== 3 ||
      !rows.every(passes) ||
      new Set(rows.map((r) => r.id)).size !== 3
    )
      throw Error("This book cannot reproduce all three stamps.");
  }
  check(rail, rail.rides, validTicket);
  check(paper, paper.invitations, (r) => r && deskPass(r.id, r.commands));
  console.log("Three railway receipts and three invitation receipts replayed.");
}
