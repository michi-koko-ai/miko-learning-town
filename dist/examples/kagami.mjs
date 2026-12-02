// Local semantic parsing classroom. Rules predict sets of cat names on a roster.
export const cats = ["Aoi", "Mugi", "Rin"],
  question = "Who carried the most lanterns?";
const rows = (data) =>
  data.map(([cat, lanterns, bells]) => ({ cat, lanterns, bells }));
export const parade = rows([
  ["Aoi", 5, 6],
  ["Mugi", 2, 4],
  ["Rin", 4, 1],
]);
export const moon = rows([
  ["Rin", 8, 2],
  ["Mugi", 3, 2],
  ["Aoi", 3, 6],
]);
export const books = {
  meaning: "Read both words",
  column: "Swap the decoration words",
  direction: "Reverse most and fewest",
  both: "Swap decorations and reverse ranks",
  front: "Always pick the first float",
  back: "Always pick the last float",
  aoi: "Always say Aoi",
};
export const ids = Object.keys(books);
export function validRoster(world) {
  return (
    Array.isArray(world) &&
    world.length === 3 &&
    new Set(world.map((r) => r?.cat)).size === 3 &&
    world.every(
      (r) =>
        cats.includes(r?.cat) &&
        ["lanterns", "bells"].every(
          (c) => Number.isInteger(r[c]) && r[c] >= 0 && r[c] <= 12,
        ),
    )
  );
}
export function readQuestion(text) {
  if (typeof text !== "string")
    return { status: "ask", reason: "Ask for a rank and a decoration." };
  const clean = text
    .toLowerCase()
    .trim()
    .replace(/[?!.]+$/, "")
    .replace(/\s+/g, " ");
  const match =
    /^(?:(?:who|which (?:cat|float)) (?:carried|carries|has|brought) (?:the )?)?(most|fewest) (lanterns|bells)$/.exec(
      clean,
    );
  if (!match)
    return {
      status: "ask",
      reason:
        "I can read “most” or “fewest” with “lanterns” or “bells.” Ask the guest which comparison they mean.",
    };
  return { status: "parsed", rank: match[1], column: match[2] };
}
export function compile(book, q) {
  if (!ids.includes(book) || q?.status !== "parsed") return null;
  if (["front", "back", "aoi"].includes(book)) return { op: book };
  const flipCol = book === "column" || book === "both";
  const flipOp = book === "direction" || book === "both";
  return {
    op: (q.rank === "most") !== flipOp ? "max" : "min",
    column: flipCol ? (q.column === "bells" ? "lanterns" : "bells") : q.column,
  };
}
export function describe(form) {
  if (!form) return "Ask the guest";
  if (form.op === "front") return "FIRST(row)";
  if (form.op === "back") return "LAST(row)";
  if (form.op === "aoi") return "NAME(Aoi)";
  return (form.op === "max" ? "ARGMAX" : "ARGMIN") + "(" + form.column + ")";
}
const normalized = (names) => cats.filter((c) => names.includes(c));
export function execute(form, world) {
  if (!validRoster(world))
    throw RangeError(
      "Use three distinct floats and counts from zero to twelve.",
    );
  if (!form) throw TypeError("A parsed question is required.");
  if (["front", "back", "aoi"].includes(form.op)) {
    const winner =
      form.op === "aoi" ? "Aoi" : world[form.op === "front" ? 0 : 2].cat;
    return { names: [winner], values: [], extreme: null };
  }
  if (
    !["min", "max"].includes(form.op) ||
    !["lanterns", "bells"].includes(form.column)
  )
    throw TypeError("Unknown parade rule.");
  const values = world.map((r) => r[form.column]),
    extreme = (form.op === "max" ? Math.max : Math.min)(...values);
  return {
    names: normalized(
      world.filter((_, i) => values[i] === extreme).map((r) => r.cat),
    ),
    values,
    extreme,
  };
}
export function predict(book, world, text = question) {
  const q = readQuestion(text);
  return q.status === "ask" ? q : execute(compile(book, q), world);
}
export function same(a, b) {
  return (
    Array.isArray(a) &&
    Array.isArray(b) &&
    cats.every((c) => a.includes(c) === b.includes(c)) &&
    [...a, ...b].every((c) => cats.includes(c))
  );
}
export function compatible(notes, pool = ids) {
  return pool.filter((id) =>
    notes.every((n) => same(predict(id, n.world, n.text).names, n.names)),
  );
}
export const firstNote = { text: question, world: parade, names: ["Aoi"] };
export const mirrors = {
  trim: {
    name: "Trim parade",
    story: "Every float adds one lantern.",
    world: parade.map((r) => ({ ...r, lanterns: r.lanterns + 1 })),
  },
  turn: {
    name: "Corner turn",
    story: "Mugi moves to the front. All counts stay the same.",
    world: [parade[1], parade[0], parade[2]],
  },
  chime: {
    name: "Bell rehearsal",
    story: "Mugi carries the most bells. Aoi still leads the parade.",
    world: rows([
      ["Aoi", 5, 2],
      ["Mugi", 2, 7],
      ["Rin", 4, 1],
    ]),
  },
  cross: {
    name: "Bridge crossing",
    story: "Mugi leads with the most bells. Rin carries the most lanterns.",
    world: rows([
      ["Mugi", 2, 7],
      ["Rin", 8, 1],
      ["Aoi", 4, 3],
    ]),
  },
};
export function partition(pool, world, text = question) {
  const q = readQuestion(text);
  if (q.status !== "parsed") return { ...q, groups: [], bits: 0 };
  const grouped = new Map();
  for (const id of pool) {
    const names = predict(id, world, text).names,
      key = names.join("+");
    if (!grouped.has(key)) grouped.set(key, { names, books: [] });
    grouped.get(key).books.push(id);
  }
  const groups = [...grouped.values()];
  const bits = groups.reduce((sum, g) => {
    const p = g.books.length / pool.length;
    return sum - p * Math.log2(p);
  }, 0);
  return { status: "ok", groups, bits };
}
export function passLantern(world, from, to) {
  if (
    !validRoster(world) ||
    !cats.includes(from) ||
    !cats.includes(to) ||
    from === to
  )
    return { ok: false, world };
  const a = world.find((r) => r.cat === from),
    b = world.find((r) => r.cat === to);
  if (a.lanterns < 1 || b.lanterns >= 12) return { ok: false, world };
  return {
    ok: true,
    world: world.map((r) => ({
      ...r,
      lanterns: r.lanterns + (r.cat === to ? 1 : r.cat === from ? -1 : 0),
    })),
  };
}
export const masks = ["front", "column", "aoi", "meaning"];
export function boss(mask, attempts = []) {
  if (!masks.includes(mask)) throw TypeError("Unknown mask.");
  let pool = compatible([firstNote]),
    log = [];
  for (const key of attempts.slice(0, 2)) {
    if (!Object.hasOwn(mirrors, key) || log.some((x) => x.key === key))
      continue;
    const world = mirrors[key].world,
      { names } = predict(mask, world),
      split = partition(pool, world);
    pool = compatible([{ text: question, world, names }], pool);
    log.push({ key, names, bits: split.bits, left: [...pool] });
  }
  return { pool, log, tokens: 2 - log.length };
}
export function answer(notes, world, text) {
  const parsed = readQuestion(text);
  if (parsed.status !== "parsed") return parsed;
  const pool = compatible(notes);
  if (!pool.length) return { status: "conflict", books: [] };
  const { groups } = partition(pool, world, text);
  if (groups.length > 1) return { status: "uncertain", books: pool, groups };
  return {
    status: "answered",
    books: pool,
    names: groups[0].names,
    forms: pool.map((id) => describe(compile(id, parsed))),
  };
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url"),
    { existsSync, realpathSync } = await import("node:fs");
  if (
    existsSync(process.argv[1]) &&
    pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url
  ) {
    const args = process.argv.slice(2),
      world = passLantern(parade, "Aoi", "Mugi").world;
    const notes = [firstNote];
    if (!args.includes("--one-example"))
      notes.push({ text: question, world, names: ["Aoi", "Rin"] });
    const text = args.includes("--unclear")
      ? "Who has the most?"
      : "Which float carried the fewest bells?";
    console.log(
      JSON.stringify(
        {
          notes,
          survivors: compatible(notes),
          question: text,
          result: answer(notes, moon, text),
          mirror: boss("front", ["cross", "chime"]),
        },
        null,
        2,
      ),
    );
  }
}
