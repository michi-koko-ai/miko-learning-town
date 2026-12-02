// Suriban Print Shop. Run with Node or import the same experiment in the browser.
export const shops = {
  Plum: { find: "moon", reserve: "bell" },
  Kiri: { find: "leaf", reserve: "star" },
  Ume: { find: "star", reserve: "fish" },
  Fuji: { find: "fish", reserve: "moon" },
};
export const intentText = { find: "Find a seat", reserve: "Reserve a seat" };
export const desks = {
  order: "Ticket file",
  shop: "Shop handbook",
  labels: "Live sign reader",
};
export const shifts = {
  copy: "Carbon copies",
  familiar: "New orders · familiar shops",
  away: "New orders · new shops",
};
const intents = Object.keys(intentText);
function issue(shop, batch, intent, print) {
  const order =
    shop.slice(0, 2).toUpperCase() +
    "-" +
    (batch * 10 + intents.indexOf(intent));
  return { print, order, shop, intent };
}
function batch(names, day, prefix) {
  return names.flatMap((shop) =>
    intents.map((intent) =>
      issue(shop, day, intent, prefix + "-" + shop + "-" + intent),
    ),
  );
}
// The press changes the print identity but preserves the underlying order.
export const rehearsal = batch(["Plum", "Kiri"], 1, "gold");
export const tickets = {
  copy: rehearsal.map((t) => ({
    ...t,
    print: t.print.replace("gold", "indigo"),
  })),
  familiar: batch(["Plum", "Kiri"], 2, "indigo"),
  away: batch(["Ume", "Fuji"], 3, "indigo"),
};
export function environment(
  ticket,
  { blankSigns = false, reverse = false } = {},
) {
  const panel = shops[ticket.shop];
  if (!panel || !intents.includes(ticket.intent))
    throw Error("Unknown counter or request");
  let reserved = 0,
    lookups = 0;
  const controls = intents.map((i) => ({
    symbol: panel[i],
    label: blankSigns ? "" : intentText[i],
  }));
  if (reverse) controls.reverse();
  return {
    observe: () => ({
      shop: ticket.shop,
      order: ticket.order,
      request: ticket.intent,
      controls: controls.map((c) => ({ ...c })),
    }),
    act(symbol) {
      if (symbol === panel.find) lookups++;
      else if (symbol === panel.reserve) reserved++;
      else if (symbol !== null) throw Error("This shop has no such seal");
    },
    ledger: () => ({ lookups, reserved }),
  };
}
export function completed(intent, ledger) {
  return intent === "find"
    ? ledger.lookups === 1 && ledger.reserved === 0
    : intent === "reserve" && ledger.lookups === 0 && ledger.reserved === 1;
}
export function demonstrate(ticket) {
  const env = environment(ticket),
    symbol = shops[ticket.shop][ticket.intent];
  env.act(symbol);
  return { ...ticket, symbol, ledger: env.ledger() };
}
export function fit(demos) {
  const orders = new Map(),
    local = new Map();
  for (const d of demos) {
    orders.set(d.order, d.symbol);
    local.set(d.shop + "/" + d.intent, d.symbol);
  }
  return {
    order: (obs) => orders.get(obs.order) ?? null,
    shop: (obs) => local.get(obs.shop + "/" + obs.request) ?? null,
    labels: (obs) =>
      obs.controls.find((c) => c.label === intentText[obs.request])?.symbol ??
      null,
  };
}
export function classify(ticket, demos = rehearsal) {
  if (demos.some((t) => t.order === ticket.order)) return "copy";
  return demos.some((t) => t.shop === ticket.shop) ? "familiar" : "away";
}
export function race(rows, options = {}, training = rehearsal) {
  const agents = fit(training.map(demonstrate));
  const tally = { order: 0, shop: 0, labels: 0 };
  const heats = rows.map((t) => {
    const runners = {};
    for (const name of Object.keys(agents)) {
      const env = environment(t, options),
        view = env.observe(),
        symbol = agents[name](view);
      env.act(symbol);
      const ledger = env.ledger(),
        pass = completed(t.intent, ledger);
      if (pass) tally[name]++;
      runners[name] = { symbol, ledger, pass };
    }
    return { ticket: { ...t }, runners };
  });
  return { total: rows.length, tally, heats };
}
export const bundles = [
  { id: "copy-pl", shift: "copy", shop: "Plum" },
  { id: "new-pl", shift: "familiar", shop: "Plum" },
  { id: "new-um", shift: "away", shop: "Ume" },
  { id: "copy-ki", shift: "copy", shop: "Kiri" },
  { id: "new-ki", shift: "familiar", shop: "Kiri" },
  { id: "new-fu", shift: "away", shop: "Fuji" },
];
export function audit(ids, goal) {
  if (!["familiar", "away"].includes(goal))
    throw Error("Unknown festival contract");
  const groups = bundles.filter((b) => ids.includes(b.id));
  const rows = groups.flatMap((b) =>
    tickets[b.shift].filter((t) => t.shop === b.shop),
  );
  const counts = { copy: 0, familiar: 0, away: 0 };
  for (const t of rows) counts[classify(t)]++;
  const nShops = new Set(rows.map((t) => t.shop)).size;
  return {
    rows,
    counts,
    nShops,
    pass: rows.length === 4 && nShops === 2 && counts[goal] === 4,
  };
}
// Each scheme uses four equal folds and fits the same clerks again in each fold.
export function crossValidate(by) {
  if (!["print", "order", "shop"].includes(by))
    throw Error("Choose a split unit");
  const stock = [];
  Object.keys(shops).forEach((shop, site) => {
    for (const day of [0, 1])
      for (const [goal, intent] of intents.entries())
        for (const ink of [0, 1]) {
          const t = issue(
            shop,
            day + 4,
            intent,
            [site, day, goal, ink].join("-"),
          );
          const fold =
            by === "shop"
              ? site
              : by === "order"
                ? (site + day) % 4
                : (site + day + goal + ink) % 4;
          stock.push({ t, fold });
        }
  });
  const totals = { order: 0, shop: 0, labels: 0 },
    folds = [];
  for (let f = 0; f < 4; f++) {
    const train = stock.filter((r) => r.fold !== f).map((r) => r.t);
    const exam = stock.filter((r) => r.fold === f).map((r) => r.t);
    const { tally } = race(exam, {}, train);
    const repeated = exam.filter((t) => classify(t, train) === "copy").length;
    const knownShop = exam.filter((t) =>
      train.some((d) => d.shop === t.shop),
    ).length;
    for (const id of Object.keys(totals)) totals[id] += tally[id];
    folds.push({
      train: train.length,
      exam: exam.length,
      example: exam[0].order,
      prints: exam.map((t) => t.print),
      repeated,
      knownShop,
      tally,
    });
  }
  return { totals, folds };
}
export function report() {
  return Object.fromEntries(
    Object.entries(tickets).map(([shift, rows]) => [shift, race(rows).tally]),
  );
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  if (import.meta.url === pathToFileURL(process.argv[1]).href)
    console.log(
      JSON.stringify(
        process.argv.includes("--folds")
          ? Object.fromEntries(
              ["print", "order", "shop"].map((k) => [k, crossValidate(k)]),
            )
          : report(),
        null,
        2,
      ),
    );
}
