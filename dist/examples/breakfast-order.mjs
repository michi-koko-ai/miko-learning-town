// A tiny deterministic stand-in for a model makes each lesson replayable.
export const orders = [
  { id: "plum", bun: "plum", guest: "Koko", budget: 2, stock: 2, price: 2 },
  {
    id: "sesame",
    bun: "sesame",
    guest: "Michi",
    budget: 3,
    stock: 0,
    price: 2,
  },
  { id: "peach", bun: "peach", guest: "Koko", budget: 2, stock: 3, price: 4 },
];

export function modelProposal(order, observation) {
  if (!observation) return { tool: "readTray", bun: order.bun };
  if (observation.stock === 0) return { answer: "sold-out" };
  if (observation.price > order.budget) return { answer: "over-budget" };
  return { answer: "offer" };
}

// The tool reads the bakery's current state. It has no checkout operation.
export function readTray(shelves, bun) {
  const tray = shelves.find((row) => row.bun === bun);
  if (!tray) throw new Error("The requested tray is missing.");
  return { bun, stock: tray.stock, price: tray.price };
}

// The harness checks the proposed tool and its arguments before dispatch.
export function dispatch(call, order, shelves) {
  if (call.tool !== "readTray" || call.bun !== order.bun) {
    return { allowed: false };
  }
  return { allowed: true, observation: readTray(shelves, call.bun) };
}

export function checkpoint(order, observation) {
  return {
    orderId: order.id,
    bun: order.bun,
    budget: order.budget,
    observation: { ...observation },
  };
}

export function resume(order, record) {
  if (
    record?.orderId !== order.id ||
    record.bun !== order.bun ||
    record.budget !== order.budget ||
    record.observation?.bun !== order.bun ||
    !Number.isInteger(record.observation.stock) ||
    record.observation.stock < 0 ||
    !Number.isInteger(record.observation.price) ||
    record.observation.price < 0
  )
    return null;
  return record.observation;
}

export function runOrder(order, shelves) {
  const call = modelProposal(order, null);
  const result = dispatch(call, order, shelves);
  if (!result.allowed) return { stopped: "blocked" };
  const record = checkpoint(order, result.observation);
  return { call, record, final: modelProposal(order, resume(order, record)) };
}

if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  if (pathToFileURL(process.argv[1]).href === import.meta.url) {
    const id = process.argv[2];
    const selected = id ? orders.filter((order) => order.id === id) : orders;
    if (!selected.length) {
      console.error("Choose plum, sesame or peach.");
      process.exitCode = 1;
    }
    for (const order of selected) {
      console.log(
        JSON.stringify(
          {
            guest: order.guest,
            budget: order.budget,
            ...runOrder(order, orders),
          },
          null,
          2,
        ),
      );
    }
  }
}
