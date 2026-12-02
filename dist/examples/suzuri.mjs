// A browser-sized subset of Pi v3 session entries. All shop data is synthetic.
export const id = (mark) => mark.padStart(8, "0");
export const mark = (value) => value.replace(/^0+/, "") || "0";
export const labels = {
  a1: "Koko’s order",
  a2: "Michi’s plan",
  b1: "Plum request",
  b2: "Read plum file",
  b3: "Plum receipt",
  b4: "Plum verdict",
  c0: "Plum recap",
  c1: "Tea request",
  c2: "Read tea file",
  c3: "Tea receipt",
  c4: "Tea verdict",
  d1: "First compact",
  d2: "Bell request",
  d3: "Bell noted",
  d4: "Evening compact",
  e1: "Plum compact",
};
export const stampBook = {
  count: { text: "Pack three buns.", source: "a1" },
  wrap: { text: "Use cedar paper.", source: "a1" },
  tray: { text: "Use the blue tray.", source: "c1" },
  plum: { text: "The plum trial set well.", source: "c0" },
  lantern: { text: "Tie a red lantern.", source: null },
};
const clock = (n) => Date.UTC(2026, 0, 15, 18, 0, n);
const block = (text) => [{ type: "text", text }];
function row(type, tag, parent, n, data) {
  return {
    type,
    id: id(tag),
    parentId: parent ? id(parent) : null,
    timestamp: new Date(clock(n)).toISOString(),
    ...data,
  };
}
function message(tag, parent, n, role, value) {
  const base = {
    role,
    content: Array.isArray(value) ? value : block(value),
    timestamp: clock(n),
  };
  if (role === "assistant")
    Object.assign(base, {
      api: "openai-completions",
      provider: "miko-classroom",
      model: "recipe-fixture",
      usage: {
        input: 0,
        output: 0,
        cacheRead: 0,
        cacheWrite: 0,
        totalTokens: 0,
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
      },
      stopReason: typeof value === "string" ? "stop" : "toolUse",
    });
  return row("message", tag, parent, n, { message: base });
}
function readPair(tags, parent, n, revision, glaze) {
  const callId = "kitchen-" + tags[0];
  return [
    message(tags[0], parent, n, "assistant", [
      {
        type: "toolCall",
        id: callId,
        name: "read_recipe",
        arguments: { path: "recipe.txt" },
      },
    ]),
    row("message", tags[1], tags[0], n + 1, {
      message: {
        role: "toolResult",
        toolCallId: callId,
        toolName: "read_recipe",
        content: block("recipe.txt r" + revision + " · glaze=" + glaze),
        isError: false,
        timestamp: clock(n + 1),
      },
    }),
  ];
}
function compact(tag, parent, n, first, summary) {
  return row("compaction", tag, parent, n, {
    summary,
    firstKeptEntryId: id(first),
    tokensBefore: 0,
  });
}
export function archive() {
  return [
    message("a1", null, 1, "user", "Pack three moon buns in cedar paper."),
    message(
      "a2",
      "a1",
      2,
      "assistant",
      "I’ll check the recipe file for each glaze trial.",
    ),
    message("b1", "a2", 3, "user", "Try plum glaze."),
    ...readPair(["b2", "b3"], "b1", 4, 1, "plum"),
    message("b4", "b3", 6, "assistant", "The plum trial set well."),
    row("branch_summary", "c0", "a2", 7, {
      fromId: id("b4"),
      summary:
        "The plum trial set well. Its r1 receipt belongs to that earlier trial.",
    }),
    message("c1", "c0", 8, "user", "Try matcha glaze and use the blue tray."),
    ...readPair(["c2", "c3"], "c1", 9, 2, "matcha"),
    message("c4", "c3", 11, "assistant", "The matcha trial is ready."),
  ];
}
export function chain(entries, leaf) {
  if (leaf === null) return [];
  const byId = new Map(entries.map((e) => [e.id, e])),
    seen = new Set(),
    out = [];
  for (let key = leaf === undefined ? entries.at(-1)?.id : leaf; key;) {
    if (seen.has(key) || !byId.has(key))
      throw Error("The selected branch has a broken parent link.");
    seen.add(key);
    const record = byId.get(key);
    out.push(record);
    key = record.parentId;
  }
  return out.reverse();
}
export function project(entries, leaf) {
  const path = chain(entries, leaf);
  const ci = path.findLastIndex((e) => e.type === "compaction");
  const message = (e) =>
    e.type === "message" || (e.type === "branch_summary" && !!e.summary);
  if (ci < 0) return path.filter(message);
  const cp = path[ci],
    first = path.slice(0, ci).findIndex((e) => e.id === cp.firstKeptEntryId);
  return [
    cp,
    ...(first < 0 ? [] : path.slice(first, ci).filter(message)),
    ...path.slice(ci + 1).filter(message),
  ];
}
export function inkText(e) {
  if (e.type !== "message") return e.summary ?? "";
  const c = e.message.content;
  if (typeof c === "string") return c;
  return c
    .map((b) =>
      b.type === "toolCall"
        ? "call " + b.name + "(" + b.arguments.path + ")"
        : b.text || "",
    )
    .join(" ");
}
export function latestRead(records) {
  for (const e of [...records].reverse()) {
    if (
      e.message?.role !== "toolResult" ||
      e.message.toolName !== "read_recipe"
    )
      continue;
    const raw = /^recipe\.txt r(\d+) · glaze=(\w+)$/.exec(inkText(e));
    if (raw) return { revision: Number(raw[1]), glaze: raw[2], entry: e.id };
  }
  return null;
}
export const cuts = ["a1", "c0", "c1", "c2", "c3", "c4", "d1"];
export const ideal = { first: "c2", stamps: ["count", "wrap", "tray"] };
export function fold(first = "c2", stamps = []) {
  if (
    !cuts.includes(first) ||
    !Array.isArray(stamps) ||
    stamps.some((k) => !Object.hasOwn(stampBook, k))
  )
    throw TypeError("Unknown bookmark or stamp.");
  const chosen = [...new Set(stamps)],
    base = archive(),
    path = chain(base, id("c4")),
    cut =
      first === "d1" ? path.length : path.findIndex((x) => x.id === id(first));
  const before = new Set(path.slice(0, cut).map((e) => mark(e.id))),
    copied = chosen.every((k) => before.has(stampBook[k].source));
  const summary =
    chosen.map((k) => stampBook[k].text).join(" ") || "No case facts copied.";
  const cp = compact("d1", "c4", 12, first, summary),
    entries = [...base, cp],
    visible = project(entries, cp.id);
  const tail = visible.slice(1).map((e) => mark(e.id)),
    cost = chosen.length + tail.length;
  const facts = Object.fromEntries(
    ["count", "wrap", "tray"].map((k) => [
      k,
      chosen.includes(k) || tail.includes(stampBook[k].source),
    ]),
  );
  const paired = tail.includes("c2") && tail.includes("c3");
  return {
    entries,
    visible,
    tail,
    cost,
    copied,
    facts,
    paired,
    pass: cost <= 6 && copied && paired && Object.values(facts).every(Boolean),
  };
}
export function evening(first = ideal.first, stamps = ideal.stamps) {
  const f = fold(first, stamps);
  if (!f.pass) throw Error("The evening desk needs a checked fold.");
  return [
    ...f.entries,
    message("d2", "d1", 13, "user", "Tie one gold bell to this ticket."),
    message(
      "d3",
      "d2",
      14,
      "assistant",
      "I’ll keep the bell on the evening ticket.",
    ),
    compact(
      "d4",
      "d3",
      15,
      "c4",
      "Three moon buns, cedar paper and a blue tray. The earlier tea file read matcha at r2.",
    ),
    compact(
      "e1",
      "b4",
      16,
      "b2",
      "Plum trial. The original order asked for three moon buns in cedar paper.",
    ),
  ];
}
export function makeDesk(first = ideal.first, stamps = ideal.stamps) {
  return {
    entries: evening(first, stamps),
    leaf: id("d4"),
    file: { revision: 3, glaze: "yuzu" },
    receipts: [],
  };
}
function nextTag(entries) {
  return (0x1000 + entries.length).toString(16);
}
export function visit(s, leaf) {
  chain(s.entries, leaf);
  return { ...s, leaf };
}
export function guestNote(s, text) {
  if (typeof text !== "string" || !text.trim() || text.length > 160)
    throw TypeError("Write a note from 1 to 160 characters.");
  const tag = nextTag(s.entries),
    e = message(tag, mark(s.leaf), s.entries.length + 1, "user", text.trim());
  return { ...s, leaf: e.id, entries: [...s.entries, e] };
}
export function readFile(s) {
  const first = nextTag(s.entries),
    second = (parseInt(first, 16) + 1).toString(16);
  const pair = readPair(
    [first, second],
    mark(s.leaf),
    s.entries.length + 1,
    s.file.revision,
    s.file.glaze,
  );
  return { ...s, entries: [...s.entries, ...pair], leaf: pair[1].id };
}
export function changeJar(s) {
  const cycle = ["yuzu", "sesame", "plum", "matcha"];
  return {
    ...s,
    file: {
      revision: s.file.revision + 1,
      glaze: cycle[(cycle.indexOf(s.file.glaze) + 1) % cycle.length],
    },
  };
}
export function labelOrder(s) {
  const ctx = project(s.entries, s.leaf);
  if (!ctx.some((e) => e.id === id("d2")))
    return { ok: false, reason: "branch", state: s };
  const seen = latestRead(ctx);
  if (!seen) return { ok: false, reason: "missing", state: s };
  if (seen.revision !== s.file.revision || seen.glaze !== s.file.glaze)
    return { ok: false, reason: "stale", state: s };
  if (s.receipts.some((r) => r.ticket === "BELL-3"))
    return { ok: true, reason: "existing", state: s };
  return {
    ok: true,
    reason: "issued",
    state: {
      ...s,
      receipts: [
        ...s.receipts,
        {
          ticket: "BELL-3",
          revision: seen.revision,
          glaze: seen.glaze,
          buns: 3,
          wrap: "cedar",
          tray: "blue",
          bells: 1,
        },
      ],
    },
  };
}
// Export the raw parent path, including original entries hidden by compaction.
// A new reader opens on its last entry. The live shop and sibling paths stay outside this export.
export function jsonl(entries, leaf, cwd = ".") {
  const header = {
    type: "session",
    version: 3,
    id: "65e46a1d-10e8-414f-849b-4fbf01492004",
    timestamp: new Date(clock(0)).toISOString(),
    cwd,
  };
  return (
    [header, ...chain(entries, leaf)].map((e) => JSON.stringify(e)).join("\n") +
    "\n"
  );
}
export function parseTeachingFile(text) {
  if (typeof text !== "string" || text.length > 1000000)
    throw Error("Expected a small classroom JSONL file.");
  const [header, ...entries] = text
    .trim()
    .split(/\r?\n/)
    .map((line) => JSON.parse(line));
  if (header?.type !== "session" || header.version !== 3)
    throw Error("Expected a Pi v3 session header.");
  const seen = new Set();
  for (const e of entries) {
    if (
      !e ||
      typeof e.id !== "string" ||
      !e.id ||
      seen.has(e.id) ||
      (e.parentId !== null && !seen.has(e.parentId))
    )
      throw Error("Invalid classroom entry ancestry.");
    if (!["message", "branch_summary", "compaction"].includes(e.type))
      throw Error(
        "This reader supports the three entry types used in the loft.",
      );
    seen.add(e.id);
  }
  return { header, entries };
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url"),
    fs = await import("node:fs");
  if (
    fs.existsSync(process.argv[1]) &&
    pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url
  ) {
    const [mode = "--show", arg] = process.argv.slice(2);
    let entries = evening(),
      leaf = id("d4");
    if (mode === "--export") {
      process.stdout.write(jsonl(entries, leaf, process.cwd()));
    } else if (["--show", "--plum", "--inspect"].includes(mode)) {
      if (mode === "--plum") leaf = id("e1");
      if (mode === "--inspect") {
        entries = parseTeachingFile(fs.readFileSync(arg, "utf8")).entries;
        leaf = entries.at(-1)?.id ?? null;
      }
      console.log(
        JSON.stringify(
          {
            raw: chain(entries, leaf).map((e) => mark(e.id)),
            projected: project(entries, leaf).map((e) => ({
              id: mark(e.id),
              text: inkText(e),
            })),
          },
          null,
          2,
        ),
      );
    } else {
      console.error("Use --show, --plum, --export or --inspect FILE.");
      process.exitCode = 2;
    }
  }
}
