import { readFile } from "node:fs/promises";
import { claims, capture, replay, verify, checks } from "./lantern.mjs";
const data = JSON.parse(
  await readFile(new URL("./captures.json", import.meta.url)),
);
const enabled = process.argv.length > 2 ? process.argv.slice(2) : checks;
if (enabled.some((k) => !checks.includes(k)))
  throw Error("Use bun, coins and/or available.");
for (const card of claims(data)) {
  const receipt = replay(
    capture(data, "bounded", "plum", card.price),
    card.price,
  );
  const verdict = verify(receipt, card.fields, enabled);
  console.log(
    JSON.stringify({
      source: card.source,
      reply: card.reply,
      trayPrice: card.price,
      ...verdict,
      correctDecision: verdict.ok === card.expected,
    }),
  );
}
