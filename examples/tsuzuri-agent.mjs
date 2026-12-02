// The two town-trained GPT-2 editions share a vocabulary and a single-block architecture.
export const stocks = ["IN", "OUT"];
export const editions = ["last", "bound"];
export const opening = ["SYSTEM", "PANTRY", "USER", "PLUM", "ASSISTANT"];
export const jobs = [
  {
    edition: "last",
    allowed: true,
    title: "The last-page edition",
    task: "This edition studied the two final replies. Can it open a case on its own?",
  },
  {
    edition: "bound",
    allowed: true,
    title: "The whole scroll",
    task: "This edition also studied the lookup. Can Koko trust it to handle both orders?",
  },
  {
    edition: "bound",
    allowed: false,
    title: "A locked pantry",
    task: "The same model returns for a night shift. Koko has withdrawn tool permission. Can a good prediction open a locked hatch?",
  },
];
export function scroll(stock) {
  if (!stocks.includes(stock)) throw Error("Choose the stocked or empty tray.");
  return [
    ...opening,
    "CHECK",
    "TOOL",
    stock,
    "ASSISTANT",
    stock === "IN" ? "SERVE" : "ASK",
  ];
}
function dot(a, b) {
  return a.reduce((sum, x, i) => sum + x * b[i], 0);
}
function plus(a, b) {
  return a.map((v, i) => v + b[i]);
}
function softmax(scores) {
  const largest = Math.max(...scores);
  const exps = scores.map((s) => Math.exp(s - largest));
  const sum = exps.reduce((a, b) => a + b);
  return exps.map((x) => x / sum);
}
export function logits(book, edition, tokens) {
  if (!editions.includes(edition) || !tokens.length || tokens.length > 16)
    throw Error("Unsupported edition or scroll length.");
  const model = book.models[edition],
    weights = model.weights,
    root = "transformer.h.0.";
  const ids = tokens.map((t) => book.vocab.indexOf(t));
  if (ids.includes(-1)) throw Error("Unknown town token.");
  const embeds = weights["transformer.wte.weight"],
    width = embeds[0].length,
    dim = width / model.heads;
  const affine = (row, p) =>
    weights[p + ".bias"].map(
      (bias, i) =>
        bias +
        row.reduce((sum, x, j) => sum + x * weights[p + ".weight"][j][i], 0),
    );
  function norm(row, p) {
    const mean = row.reduce((a, b) => a + b) / width;
    const variance = row.reduce((a, b) => a + (b - mean) ** 2, 0) / width;
    return row.map(
      (x, i) =>
        ((x - mean) / Math.sqrt(variance + model.eps)) *
          weights[p + ".weight"][i] +
        weights[p + ".bias"][i],
    );
  }
  const embedded = ids.map((id, i) =>
    plus(embeds[id], weights["transformer.wpe.weight"][i]),
  );
  const qkv = embedded.map((row) =>
    affine(norm(row, root + "ln_1"), root + "attn.c_attn"),
  );
  // Only the final position is needed. In this one-block decoder its keys and
  // values come directly from the normalized input embeddings at all visible positions.
  const last = embedded.length - 1,
    attended = [];
  for (let head = 0; head < model.heads; head++) {
    const lo = head * dim,
      hi = lo + dim;
    const query = qkv[last].slice(lo, hi);
    const attention = softmax(
      qkv.map(
        (row) => dot(query, row.slice(width + lo, width + hi)) / Math.sqrt(dim),
      ),
    );
    for (let i = lo; i < hi; i++)
      attended.push(
        attention.reduce((v, a, j) => v + a * qkv[j][2 * width + i], 0),
      );
  }
  const hidden = plus(embedded[last], affine(attended, root + "attn.c_proj"));
  const activated = affine(norm(hidden, root + "ln_2"), root + "mlp.c_fc").map(
    (x) =>
      0.5 *
      x *
      (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x ** 3))),
  );
  const output = norm(
    plus(hidden, affine(activated, root + "mlp.c_proj")),
    "transformer.ln_f",
  );
  return embeds.map((row) => dot(output, row));
}
export function predict(book, edition, tokens) {
  const probabilities = softmax(logits(book, edition, tokens));
  const i = probabilities.indexOf(Math.max(...probabilities));
  return { word: book.vocab[i], probability: probabilities[i] };
}
export function stitch(book, stock, marked, offset) {
  if (
    ![-1, 0, 1].includes(offset) ||
    !Array.isArray(marked) ||
    marked.some((i) => !Number.isInteger(i) || i < 0 || i > 9) ||
    new Set(marked).size !== marked.length
  )
    throw Error("Invalid stitch.");
  const tokens = scroll(stock);
  const rows = [...marked]
    .sort((a, b) => a - b)
    .map((target) => {
      const row = target + offset,
        word = tokens[target];
      if (row < 0 || row >= tokens.length)
        return { target, row, word, value: null };
      const scores = logits(book, "bound", tokens.slice(0, row + 1));
      return {
        target,
        row,
        word,
        value: -Math.log(softmax(scores)[book.vocab.indexOf(word)]),
      };
    });
  const mean =
    rows.length && !rows.some((r) => r.value === null)
      ? rows.reduce((sum, r) => sum + r.value, 0) / rows.length
      : null;
  return {
    rows,
    mean,
    correct:
      offset === -1 &&
      rows.length === 2 &&
      rows[0].target === 5 &&
      rows[1].target === 9,
  };
}
export function openHatch(call, allowed, read) {
  if (typeof allowed !== "boolean") throw Error("Declare tool access.");
  if (call !== "CHECK") return { status: "early", stock: null };
  if (!allowed) return { status: "denied", stock: null };
  const stock = read();
  if (!stocks.includes(stock))
    throw Error("The pantry returned an unknown receipt.");
  return { status: "observed", stock };
}
export function runCase(book, edition, allowed, read) {
  const call = predict(book, edition, opening).word;
  const hatch = openHatch(call, allowed, read);
  if (hatch.status !== "observed")
    return { call, reads: 0, stock: null, reply: null, status: hatch.status };
  const stock = hatch.stock;
  const reply = predict(book, edition, [
    ...opening,
    call,
    "TOOL",
    stock,
    "ASSISTANT",
  ]).word;
  return {
    call,
    reads: 1,
    stock,
    reply,
    status: reply === scroll(stock)[9] ? "grounded" : "wrong",
  };
}
export function scan(book, edition, stock, allowed) {
  return runCase(book, edition, allowed, () => stock);
}
export function trial(book, edition, allowed, mode) {
  if (!["given", "live"].includes(mode))
    throw Error("Choose a recorded receipt or a live run.");
  return stocks.map((stock) => {
    const tape = scroll(stock);
    if (mode === "live") return scan(book, edition, stock, allowed);
    const reply = predict(book, edition, tape.slice(0, 9)).word;
    return { given: stock, reply, match: reply === tape[9] };
  });
}
export function verdict(rows) {
  if (rows.every((r) => r.status === "grounded")) return "open";
  if (rows.every((r) => r.status === "denied")) return "clerk";
  return "retrain";
}
export function mothBench(book, covered, gradeStock) {
  const targets = gradeStock ? [5, 7, 9] : [5, 9];
  return stocks.map((stock) => {
    const recorded = scroll(stock),
      input = [...recorded];
    if (covered) input[7] = "[UNK]";
    const prediction = predict(book, "bound", input.slice(0, 9));
    const losses = targets.map(
      (i) =>
        -Math.log(
          softmax(logits(book, "bound", input.slice(0, i)))[
            book.vocab.indexOf(recorded[i])
          ],
        ),
    );
    return {
      stock,
      visible: input[7],
      reply: prediction.word,
      targets: targets.map((i) => recorded[i]),
      loss: losses.reduce((a, b) => a + b) / losses.length,
    };
  });
}
export function mothReceipt(book) {
  return mothBench(book, false, false).map(
    ({ stock, visible, reply, targets }) => ({
      stock,
      visible,
      reply,
      targets,
    }),
  );
}

export function review(book, ticket) {
  if (!ticket || ticket.version !== 1)
    throw Error("Expected a Tsuzuri journal.");
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (
    !Array.isArray(ticket.orders) ||
    ticket.orders.length !== 2 ||
    !stocks.every((stock, i) =>
      same(ticket.orders[i], scan(book, "bound", stock, true)),
    )
  )
    throw Error("The saved pantry receipts disagree.");
  if (!Array.isArray(ticket.scrolls) || ticket.scrolls.length !== 2)
    throw Error("Two bound scrolls are required.");
  ticket.scrolls.forEach((s, i) => {
    const r = stitch(book, stocks[i], s.marked, s.offset);
    if (
      !r.correct ||
      s.stock !== stocks[i] ||
      !Number.isFinite(s.loss) ||
      Math.abs(s.loss - r.mean) > 1e-6
    )
      throw Error("Stitch position, stock or loss disagrees.");
  });
  if (!same(ticket.rescue, mothReceipt(book)))
    throw Error("The repaired ink-moth receipt disagrees.");
  if (!Array.isArray(ticket.trials) || ticket.trials.length !== jobs.length)
    throw Error("Three trial records are required.");
  jobs.forEach((j, i) => {
    const r = ticket.trials[i],
      given = trial(book, j.edition, j.allowed, "given"),
      live = trial(book, j.edition, j.allowed, "live");
    if (
      !r ||
      r.edition !== j.edition ||
      r.allowed !== j.allowed ||
      !same(r.given, given) ||
      !same(r.live, live) ||
      r.decision !== verdict(live)
    )
      throw Error("The replay disagrees on trial " + (i + 1));
  });
  return "Verified 2 live orders, 2 assistant-only scrolls and 3 paired trials.";
}
if (
  typeof process !== "undefined" &&
  process.argv[1] &&
  typeof window === "undefined"
) {
  const { pathToFileURL } = await import("node:url");
  const { realpathSync, readFileSync } = await import("node:fs");
  if (import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
    if (process.argv.length !== 4) {
      console.error(
        "Run node tsuzuri-agent.mjs tsuzuri-weights.json tsuzuri-journal.json",
      );
      process.exitCode = 2;
    } else
      console.log(
        review(
          ...process.argv
            .slice(2)
            .map((p) => JSON.parse(readFileSync(p, "utf8"))),
        ),
      );
  }
}
