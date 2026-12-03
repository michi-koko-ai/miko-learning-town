import { readFile } from "node:fs/promises";
import { orders, runClerk } from "./planner.mjs";
const depth = Number(process.argv[2] ?? 1),
  strategy = process.argv[3] ?? "first";
const menu = JSON.parse(
  await readFile(new URL("./menu.json", import.meta.url), "utf8"),
);
for (const order of orders) {
  const { observations, plan, status } = runClerk(menu, order, depth, strategy);
  console.log(
    JSON.stringify({
      guest: order.title,
      budget: order.budget,
      deadline: order.deadline,
      returnedRows: observations.map((r) => r.options.length),
      status,
      plan: plan?.items.map((i) => i.name) ?? null,
      hearts: plan?.hearts ?? null,
    }),
  );
}
