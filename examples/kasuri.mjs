// Linear classroom layer, explicit dense matrix routines and an integer-page serving exercise.
export const base = Object.freeze([
  Object.freeze([1, 1, 0]),
  Object.freeze([0, 0, 1]),
]);
export const training = [
  { x: [1, 0, 0], y: [1, 0] },
  { x: [0, 1, 0], y: [0, 1] },
];
export const freshTicket = { x: [1, 2, 0], y: [1, 2] };
export const init = () => ({ a: [0, 0.5, 0], b: [0, 0] });
export const dot = (row, x) => row.reduce((v, w, i) => v + w * x[i], 0);
export const project = (w, x) => w.map((row) => dot(row, x));
export const outer = (b, a) => b.map((dye) => a.map((thread) => dye * thread));
export const plus = (u, v) => u.map((row, i) => row.map((w, j) => w + v[i][j]));
export function serve(adapter, x, gain = 1) {
  const channel = dot(adapter.a, x);
  return project(base, x).map((w, i) => w + gain * adapter.b[i] * channel);
}
export const merge = (adapter, gain = 1) =>
  plus(
    base,
    outer(
      adapter.b.map((b) => gain * b),
      adapter.a,
    ),
  );
export const choose = (scores) => (scores[0] >= scores[1] ? "reply" : "lookup");
export function gradients(adapter) {
  const da = [0, 0, 0],
    db = [0, 0];
  let loss = 0;
  for (const { x, y } of training) {
    const z = dot(adapter.a, x),
      error = serve(adapter, x).map((n, i) => n - y[i]);
    loss += dot(error, error) / (2 * training.length);
    const dz = dot(error, adapter.b);
    da.forEach((_, i) => (da[i] += (dz * x[i]) / training.length));
    db.forEach((_, i) => (db[i] += (error[i] * z) / training.length));
  }
  return { da, db, loss };
}
export function train(stepCount, adapter = init()) {
  if (!Number.isInteger(stepCount) || stepCount < 0 || stepCount > 200)
    throw RangeError("Choose 0 to 200 training passes");
  for (let step = 0; step < stepCount; step++) {
    const { da, db } = gradients(adapter);
    adapter = {
      a: adapter.a.map((w, i) => w - 0.2 * da[i]),
      b: adapter.b.map((w, i) => w - 0.2 * db[i]),
    };
  }
  return adapter;
}
export function weave(shuttles) {
  return shuttles.reduce(
    (cloth, { a, b }) => plus(cloth, outer(b, a)),
    [
      [0, 0],
      [0, 0],
    ],
  );
}
// Multiplying the two sums creates cross terms as well as the two intended updates.
export function tiedFactors([one, two]) {
  return outer(
    one.b.map((v, i) => v + two.b[i]),
    one.a.map((v, i) => v + two.a[i]),
  );
}
export const target = [
  [1, 0],
  [0, 1],
];
export const patternMatches = (cloth) =>
  cloth.every((row, i) => row.every((v, j) => v === target[i][j]));
export const determinant = ([[a, b], [c, d]]) => a * d - b * c;
export const params = (outputs, inputs, rank) => ({
  base: outputs * inputs,
  adapter: rank * (inputs + outputs),
});

export const days = {
  market: "Ferry keeper · west pier",
  festival: "Koko’s aunt · tea stall",
};
export function register(ticket, day) {
  if (ticket !== "K17" || !Object.hasOwn(days, day))
    throw Error("The harness accepts Koko’s K17 register ticket.");
  return days[day];
}
export const capacity = 6;
export const adapterPages = { bakery: 2, ferry: 3 };
export const orders = {
  bun: { label: "Bun notice", shop: "bakery", kv: 2 },
  plum: { label: "Plum notice", shop: "bakery", kv: 1 },
  sail: { label: "Sailing notice", shop: "ferry", kv: 2 },
};
export const emptyRack = () => ({
  loaded: [],
  active: [],
  done: [],
  loads: 0,
  peak: 0,
});
export const usedPages = (s) =>
  s.loaded.reduce((p, k) => p + adapterPages[k], 0) +
  s.active.reduce((p, id) => p + orders[id].kv, 0);
// Both counters have a known notice. The ferry's local policy calls for a live check even on a supplied timetable.
export function shopScores(shop, bakeryAdapter) {
  if (shop === "bakery") return serve(bakeryAdapter ?? train(80), [1, 0, 0]);
  if (shop !== "ferry") throw Error("Unknown shop");
  const ferryDelta = plus(
    outer([-1, 1], [1, 1, 0]),
    outer([0.5, 0], [0, 0, 1]),
  );
  return project(plus(base, ferryDelta), [1, 0, 0]);
}
export function move(s, command) {
  const [verb, id] = command.split("/");
  if (verb === "admit" && Object.hasOwn(orders, id)) {
    if (s.active.includes(id) || s.done.includes(id))
      throw Error("That ticket already entered the loom.");
    const { shop, kv } = orders[id],
      warm = s.loaded.includes(shop),
      need = (warm ? 0 : adapterPages[shop]) + kv;
    if (usedPages(s) + need > capacity)
      throw Error(
        "The rack needs " +
          need +
          " free pages and has " +
          (capacity - usedPages(s)) +
          ". Finish a live ticket or lift an idle adapter.",
      );
    const active = [...s.active, id];
    return {
      ...s,
      active,
      loaded: warm ? s.loaded : [...s.loaded, shop],
      loads: s.loads + (warm ? 0 : 1),
      peak: Math.max(s.peak, active.length),
    };
  }
  if (verb === "finish" && s.active.includes(id)) {
    return {
      ...s,
      active: s.active.filter((t) => t !== id),
      done: [...s.done, id],
    };
  }
  if (verb === "lift" && s.loaded.includes(id)) {
    if (s.active.some((t) => orders[t].shop === id))
      throw Error(
        "A live ticket still uses that adapter. Keep it pinned until that ticket finishes.",
      );
    return { ...s, loaded: s.loaded.filter((t) => t !== id) };
  }
  throw Error("Choose an available ticket or a resident adapter.");
}
export function legal(s) {
  const moves = [
    ...Object.keys(orders).map((k) => "admit/" + k),
    ...s.active.map((k) => "finish/" + k),
    ...s.loaded.map((k) => "lift/" + k),
  ];
  return moves.filter((cmd) => {
    try {
      move(s, cmd);
      return true;
    } catch {
      return false;
    }
  });
}
export function solveRack() {
  const outcomes = new Map();
  let schedules = 0;
  function visit(s, path) {
    if (s.done.length === Object.keys(orders).length) {
      schedules++;
      const key = s.loads + "/" + s.peak;
      if (!outcomes.has(key)) outcomes.set(key, path);
      return;
    }
    for (const cmd of legal(s)) visit(move(s, cmd), [...path, cmd]);
  }
  visit(emptyRack(), []);
  return { schedules, examples: Object.fromEntries(outcomes) };
}

if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { realpath } = await import("node:fs/promises");
  const { pathToFileURL } = await import("node:url");
  const path = await realpath(process.argv[1]).catch(() => null);
  if (path && pathToFileURL(path).href === import.meta.url) {
    const adapter = train(80),
      x = freshTicket.x;
    console.log(
      JSON.stringify(
        {
          baseScores: project(base, x),
          trainedScores: serve(adapter, x),
          mergedScores: project(plus(base, outer(adapter.b, adapter.a)), x),
          loss: gradients(adapter).loss,
          parameters: params(4096, 4096, 8),
          rack: solveRack(),
        },
        null,
        2,
      ),
    );
  }
}
