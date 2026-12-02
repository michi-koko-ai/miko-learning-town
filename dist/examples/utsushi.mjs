// Utsushi Print Shop. Run a downloaded trip with Node 22 or newer.
export const target = { train: "Lantern Local", service: "Saturday dusk" };
export const parts = ["board", "press", "window"];
export const plateTypes = ["map", "copy", "unknown"];
export const orders = [
  {
    title: "The station map",
    notes: [
      "Michi used a map to reach the tracks. She saw the train at West herself.",
      "Suzu used that same map for directions. She also watched the train stop at West.",
    ],
    plates: ["map", "map"],
  },
  {
    title: "The second byline",
    notes: [
      "Michi used the station map, then watched the train stop at West.",
      "Suzu stayed inside. She copied Michi’s platform claim onto her own slip.",
    ],
    plates: ["map", "copy"],
  },
  {
    title: "Sumi’s endless edition",
    notes: [
      "Michi’s editor credited Suzu’s slip for the platform.",
      "Suzu’s editor credited Michi’s slip for the platform. Neither record names someone who saw the train.",
    ],
    plates: ["copy", "copy"],
  },
  {
    title: "A smudged signature",
    notes: [
      "Michi’s slip says West. Its account of how she knows is unreadable.",
      "Suzu used a map to get to the tracks and saw the train at West herself.",
    ],
    plates: ["unknown", "map"],
  },
];
export function stack(extra = 0) {
  if (!Number.isInteger(extra) || extra < 0 || extra > 6)
    throw Error("Choose zero to six extra impressions.");
  const cards = [
    {
      id: "window",
      title: "Michi’s window slip",
      platform: "East",
      kind: "seen",
      by: "Michi",
    },
    {
      id: "press",
      title: "Press edition",
      platform: "East",
      kind: "copy",
      from: "window",
    },
    {
      id: "board",
      title: "Noticeboard edition",
      platform: "East",
      kind: "copy",
      from: "press",
    },
  ];
  for (let i = 1; i <= extra; i++)
    cards.push({
      id: "print" + i,
      title: "Extra impression " + i,
      platform: "East",
      kind: "copy",
      from: "press",
    });
  return cards;
}
export const dissent = {
  id: "suzu",
  title: "Suzu’s trackside slip",
  platform: "West",
  kind: "seen",
  by: "Suzu",
};
export function plateGraph(plates) {
  if (plates.length !== 2 || plates.some((x) => !plateTypes.includes(x)))
    throw Error("Choose a method for both plates.");
  return [
    ...plates.map((type, i) => ({
      id: i ? "suzu" : "michi",
      title: i ? "Suzu’s slip" : "Michi’s slip",
      platform: "West",
      ...(type === "map"
        ? { kind: "seen", by: i ? "Suzu" : "Michi", consulted: "map" }
        : type === "copy"
          ? { kind: "copy", from: i ? "michi" : "suzu" }
          : { kind: "unknown" }),
    })),
    {
      id: "poster",
      title: "Festival board",
      platform: "West",
      kind: "copy",
      from: "michi",
    },
    { id: "map", title: "Street map", kind: "directions" },
  ];
}
// A receipt follows derivations of the specific platform claim. A shared map of streets
// is evidence about directions, so the lookup does not follow a consulted-map link.
export function trace(cards, start) {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const path = [];
  const visited = new Set();
  let id = start;
  const platform = byId.get(start)?.platform;
  while (!visited.has(id)) {
    const card = byId.get(id);
    if (!card) return { path, reason: "missing" };
    visited.add(id);
    path.push(id);
    if (!platform || platform !== card.platform)
      return { path, reason: "different claim" };
    if (card.kind === "seen" && card.by)
      return { path, witness: card.by, platform, root: id };
    if (card.kind !== "copy" || !card.from) return { path, reason: "unknown" };
    id = card.from;
  }
  return { path: [...path, id], reason: "cycle" };
}
export function inspect(cards, ids) {
  const routes = ids.map((id) => trace(cards, id));
  const observations = new Map();
  for (const r of routes)
    if (r.witness)
      observations.set(JSON.stringify([r.witness, r.platform]), {
        witness: r.witness,
        platform: r.platform,
      });
  const witnesses = [...observations.values()];
  return {
    routes,
    witnesses,
    unresolved: routes.filter((r) => r.reason).length,
    conflict: new Set(witnesses.map((o) => o.platform)).size > 1,
  };
}
export function pressReport(plates) {
  const cards = plateGraph(plates);
  const result = inspect(cards, ["michi", "suzu", "poster"]);
  return {
    plates: [...plates],
    witnesses: result.witnesses.map((w) => w.witness),
    routes: result.routes,
  };
}
export function completedOrder(index, plates, prediction) {
  const order = orders[index];
  return (
    !!order &&
    order.plates.every((x, i) => plates[i] === x) &&
    prediction === pressReport(plates).witnesses.length
  );
}
export const issuerKey = {
  key_ops: ["verify"],
  ext: true,
  kty: "EC",
  x: "MbpWwjF8nudhdfZK7bnH4zgB9Phy4BLDkAT9ats0PFQ",
  y: "VDyTMnWLV26ZWyqkSPnuOEMiUErfxiAK2OPWvWC_GuA",
  crv: "P-256",
};
export const dispatches = [
  {
    id: "plum",
    data: { train: "Plum Express", service: "Saturday dusk", platform: "East" },
    seal: "CV4kvlhL16JkkTHu6BHw/nkkAsBYCQamoGUl1JeMQseUKabYz0/NSsbu1luqqec2JU9YMffZEVKjRMMCUAXHqQ==",
  },
  {
    id: "noon",
    data: {
      train: "Lantern Local",
      service: "Saturday noon",
      platform: "East",
    },
    seal: "Jv92eYhyzaCDPNFeSO6EqAiKvEikNWZLfCpDzlpWy5eO011Ah3xCpfjZx6ngr8SPjIQ432cwv0HBXTW3CJQ0Tg==",
  },
  {
    id: "blot",
    data: {
      train: "Lantern Local",
      service: "Saturday dusk",
      platform: "East",
    },
    seal: "Sw0fZ+Jfkz1UoZzsNW2dFouZcyqqt1PDZbb4d3l9tD6UidtXNc9ROb06g9dZ9Gu4Ivgx55ntxfAVCs37IM9btA==",
  },
  {
    id: "dusk",
    data: {
      train: "Lantern Local",
      service: "Saturday dusk",
      platform: "West",
    },
    seal: "Sw0fZ+Jfkz1UoZzsNW2dFouZcyqqt1PDZbb4d3l9tD6UidtXNc9ROb06g9dZ9Gu4Ivgx55ntxfAVCs37IM9btA==",
  },
];
const alg = { name: "ECDSA", namedCurve: "P-256" };
export async function checkDispatch(sheet, goal = target) {
  if (!sheet || !sheet.data || typeof sheet.seal !== "string")
    return { ok: false, reason: "missing" };
  const { train, service, platform } = sheet.data;
  const bytes = new TextEncoder().encode(
    JSON.stringify([train, service, platform]),
  );
  const key = await crypto.subtle.importKey("jwk", issuerKey, alg, false, [
    "verify",
  ]);
  let valid = false;
  try {
    valid = await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      Uint8Array.from(atob(sheet.seal), (s) => s.charCodeAt(0)),
      bytes,
    );
  } catch {}
  if (!valid) return { ok: false, reason: "seal" };
  if (train !== goal.train) return { ok: false, reason: "train" };
  if (service !== goal.service) return { ok: false, reason: "service" };
  return { ok: true, platform, train, service };
}
export const readings = [
  {
    id: "announcement",
    publisher: "Anthropic",
    title: "Public X announcement",
    href: "https://x.com/AnthropicAI/status/1933630785879507286",
    excerpt:
      "Anthropic announces parallel agents for Claude’s research and links its engineering article.",
    supports: ["parallel"],
  },
  {
    id: "article",
    publisher: "Anthropic",
    title: "Engineering account",
    href: "https://www.anthropic.com/research/multi-agent-research-system",
    excerpt:
      "The team describes a lead agent with parallel workers. After research, a CitationAgent locates supporting passages.",
    supports: ["parallel", "citations"],
  },
];
export const clippingClaims = [
  {
    id: "parallel",
    title: "Anthropic built its research feature with parallel agents.",
  },
  {
    id: "citations",
    title:
      "After research, a separate agent locates the source passages for citations.",
  },
];
export function checkClipping(i, ids, teams) {
  const claim = clippingClaims[i];
  if (!claim || !Array.isArray(ids)) return false;
  const supporting = readings.filter((d) => d.supports.includes(claim.id));
  return (
    ids.length === supporting.length &&
    supporting.every((d) => ids.includes(d.id)) &&
    new Set(supporting.map((d) => d.publisher)).size === teams
  );
}

export async function replay(ticket) {
  if (!ticket || ticket.version !== 1 || !Number.isInteger(ticket.impressions))
    throw Error("Expected a print-shop ticket.");
  const sheets = stack(ticket.impressions);
  const first = inspect(
    sheets,
    sheets.map((s) => s.id),
  );
  const original = trace(sheets, "board");
  if (
    JSON.stringify(ticket.walk) !== JSON.stringify(original.path) ||
    ticket.root !== original.root ||
    ticket.headcount !== first.witnesses.length
  )
    throw Error("First-floor witness receipt disagrees.");
  const evidence = inspect([...sheets, dissent], ticket.pins || []);
  if (
    !evidence.conflict ||
    ticket.pins.length !== 2 ||
    ticket.pins.some((id) => !["window", "suzu"].includes(id))
  )
    throw Error("Two conflicting firsthand slips are required.");
  const result = await checkDispatch(ticket.dispatch);
  if (!result.ok || ticket.answer !== result.platform)
    throw Error(
      "The filed answer does not match a verified dispatch for this service.",
    );
  if (!Array.isArray(ticket.orders) || ticket.orders.length !== orders.length)
    throw Error("The four print orders are missing.");
  ticket.orders.forEach((o, i) => {
    if (
      !completedOrder(i, o.plates, o.prediction) ||
      JSON.stringify(o.receipt) !== JSON.stringify(pressReport(o.plates))
    )
      throw Error("Replayed evidence disagrees on print order " + (i + 1));
  });
  if (
    ticket.clippings !== undefined &&
    (!Array.isArray(ticket.clippings) ||
      ticket.clippings.length > clippingClaims.length ||
      ticket.clippings.some(
        (r, i) =>
          !r ||
          r.claim !== clippingClaims[i].id ||
          !checkClipping(i, r.ids, r.teams),
      ))
  )
    throw Error("The source clippings do not support the filed claim.");
  return {
    platform: result.platform,
    impressions: sheets.length,
    originals: 1,
    orders: ticket.orders.length,
  };
}
if (
  typeof process !== "undefined" &&
  process.argv[1] &&
  typeof window === "undefined"
) {
  const { pathToFileURL } = await import("node:url");
  const { realpathSync } = await import("node:fs");
  if (import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
    const { readFile } = await import("node:fs/promises");
    if (!process.argv[2]) {
      console.error("Run node utsushi.mjs your-print-ticket.json");
      process.exitCode = 2;
    } else {
      const result = await replay(
        JSON.parse(await readFile(process.argv[2], "utf8")),
      );
      console.log(
        "Verified " +
          result.impressions +
          " notices, one original on floor one, platform " +
          result.platform +
          " and " +
          result.orders +
          " press orders.",
      );
    }
  }
}
