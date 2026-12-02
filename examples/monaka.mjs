// A resettable pastry tool. The player sees the receipt for the current guest.
export const actions = ["shell", "fill", "press"];
export const names = {
  shell: "Lay a shell",
  fill: "Add bean paste",
  press: "Press the lid",
};
export const states = [
  "Empty tray",
  "Open shell",
  "Filled shell",
  "Finished wafer",
];
export const kitchen = {
  rows: [
    [1, 0, 0],
    [1, 2, 0],
    [1, 2, 3],
    [1, 3, 3],
  ],
  ready: [false, false, false, true],
};
export const guestSeeds = { koko: ["shell", "fill"], michi: ["shell"] };
export const scratch = {
  rows: [
    [1, 0, 0],
    [1, 2, 3],
    [1, 0, 3],
    [1, 3, 3],
  ],
  ready: [false, false, false, true],
};
export const copy = (value) => JSON.parse(JSON.stringify(value));
export function validChart(chart) {
  return (
    !!chart &&
    Array.isArray(chart.rows) &&
    chart.rows.length === 4 &&
    chart.rows.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 3 &&
        row.every((s) => Number.isInteger(s) && s >= 0 && s < 4),
    ) &&
    Array.isArray(chart.ready) &&
    chart.ready.length === 4 &&
    chart.ready.every((v) => typeof v === "boolean")
  );
}
export function validWord(word, limit = Infinity) {
  return (
    Array.isArray(word) &&
    word.length <= limit &&
    word.every((s) => actions.includes(s))
  );
}
function move(chart, state, action) {
  const index = actions.indexOf(action);
  if (index < 0) throw Error("Unknown kitchen tool");
  return chart.rows[state][index];
}
export function walk(chart, word, start = 0) {
  return word.reduce((state, action) => move(chart, state, action), start);
}
export function accepted(chart, word) {
  return chart.ready[walk(chart, word)];
}
export function receipt(word) {
  return accepted(kitchen, word) ? "Ready" : "Waiting";
}
export function compare(chart) {
  if (!validChart(chart)) throw Error("Invalid recipe diagram");
  return compareReachable(chart);
}
function compareReachable(chart) {
  const queue = [{ left: 0, right: 0, word: [] }],
    seen = new Set(["0/0"]);
  for (const { left, right, word } of queue) {
    if (kitchen.ready[left] !== chart.ready[right])
      return { equal: false, word, visited: seen.size };
    for (const action of actions) {
      const l = move(kitchen, left, action),
        r = move(chart, right, action),
        key = l + "/" + r;
      if (!seen.has(key)) {
        seen.add(key);
        queue.push({ left: l, right: r, word: [...word, action] });
      }
    }
  }
  return { equal: true, word: null, visited: seen.size };
}
// L* learns from reset-and-test receipts and a teacher that checks whole diagrams.
export function learnRecipe() {
  const prefixes = [[]],
    suffixes = [[]],
    cache = new Map(),
    events = [];
  function ask(word) {
    const key = word.join("/");
    if (!cache.has(key)) {
      const ready = accepted(kitchen, word);
      cache.set(key, ready);
      events.push({ kind: "query", word: [...word], ready });
    }
    return cache.get(key);
  }
  function row(prefix) {
    return suffixes.map((tail) => Number(ask([...prefix, ...tail]))).join("");
  }
  for (;;) {
    const representatives = new Map();
    for (const prefix of prefixes) {
      const signature = row(prefix);
      if (!representatives.has(signature))
        representatives.set(signature, prefix);
    }
    const extensions = prefixes.flatMap((prefix) =>
      actions.map((action) => [...prefix, action]),
    );
    const missing = extensions.find(
      (prefix) => !representatives.has(row(prefix)),
    );
    if (missing) {
      prefixes.push(missing);
      continue;
    }
    let contrast;
    outer: for (const first of prefixes)
      for (const second of prefixes) {
        if (row(first) !== row(second)) continue;
        for (const action of actions)
          for (const tail of suffixes) {
            const candidate = [action, ...tail];
            if (
              ask([...first, ...candidate]) !== ask([...second, ...candidate])
            ) {
              contrast = candidate;
              break outer;
            }
          }
      }
    if (contrast) {
      suffixes.push(contrast);
      continue;
    }
    const entries = [...representatives.values()],
      ids = new Map(entries.map((p, i) => [row(p), i]));
    const hypothesis = {
      rows: entries.map((prefix) =>
        actions.map((a) => ids.get(row([...prefix, a]))),
      ),
      ready: entries.map(ask),
    };
    const test = compareReachable(hypothesis);
    events.push({
      kind: "hypothesis",
      size: entries.length,
      witness: test.word,
      visited: test.visited,
    });
    if (test.equal) {
      // Name the four learned rows by the worked recipe, independent of their discovery order.
      const idsByStep = [0, 1, 2, 3].map((n) =>
        walk(hypothesis, actions.slice(0, n)),
      );
      const chart = {
        rows: idsByStep.map((id) =>
          hypothesis.rows[id].map((to) => idsByStep.indexOf(to)),
        ),
        ready: idsByStep.map((id) => hypothesis.ready[id]),
      };
      return { chart, events, suffixes, queries: cache.size };
    }
    for (let i = 1; i <= test.word.length; i++) {
      const prefix = test.word.slice(0, i);
      if (!prefixes.some((p) => p.join("/") === prefix.join("/")))
        prefixes.push(prefix);
    }
  }
}
export function shortest(chart, start) {
  const queue = [{ state: start, word: [] }],
    seen = new Set([start]);
  for (const { state, word } of queue) {
    if (chart.ready[state]) return word;
    for (const action of actions) {
      const next = move(chart, state, action);
      if (!seen.has(next)) {
        seen.add(next);
        queue.push({ state: next, word: [...word, action] });
      }
    }
  }
  return null;
}
export function planShift(chart, word, budget, recall) {
  if (
    !validChart(chart) ||
    !validWord(word, 18) ||
    ![1, 2, 3].includes(budget) ||
    typeof recall !== "boolean"
  )
    throw Error("Invalid shift");
  const initial = walk(chart, recall ? word : []),
    plan = accepted(kitchen, word) ? [] : shortest(chart, initial),
    log = [],
    journal = [...word];
  for (const action of (plan ?? []).slice(0, budget)) {
    journal.push(action);
    const lamp = receipt(journal);
    log.push({ action, lamp });
    if (lamp === "Ready") break;
  }
  return { initial, plan, log, served: accepted(kitchen, journal) };
}
export function report(chart, word, budget, recall) {
  const histories = [[]];
  for (const prefix of histories)
    if (prefix.length < 4)
      for (const a of actions) histories.push([...prefix, a]);
  const panel = [false, true].map((useJournal) => {
    let served = 0,
      calls = 0;
    for (const prefix of histories) {
      const run = planShift(chart, prefix, budget, useJournal);
      served += Number(run.served);
      calls += run.log.length;
    }
    return { recall: useJournal, served, calls, total: histories.length };
  });
  return {
    version: 1,
    chart: copy(chart),
    history: [...word],
    budget,
    recall,
    run: planShift(chart, word, budget, recall),
    panel,
  };
}
export function probe(word) {
  return [[], ["shell"]].map((prefix) => ({
    prefix,
    ready: accepted(kitchen, [...prefix, ...word]),
  }));
}
export function validSeal(floor, seal) {
  if (!seal) return false;
  if (floor === 0)
    return (
      seal.action === "press" &&
      seal.evidence === "receipt" &&
      accepted(kitchen, [...guestSeeds.koko, seal.action])
    );
  if (floor === 1)
    return (
      validWord(seal.word, 2) &&
      seal.word.length > 0 &&
      probe(seal.word)[0].ready !== probe(seal.word)[1].ready
    );
  if (
    floor !== 2 ||
    !validChart(seal.before) ||
    !validChart(seal.after) ||
    !validWord(seal.witness, 16)
  )
    return false;
  const initial = compare(seal.before);
  return (
    !initial.equal &&
    initial.word.join("/") === seal.witness.join("/") &&
    compare(seal.after).equal
  );
}
export function seals(saved) {
  const result = [];
  if (Array.isArray(saved))
    for (const seal of saved.slice(0, 3)) {
      if (!validSeal(result.length, seal)) break;
      result.push(seal);
    }
  return result;
}
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const { pathToFileURL } = await import("node:url");
  if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { readFile } = await import("node:fs/promises"),
      { isDeepStrictEqual } = await import("node:util");
    const saved = JSON.parse(await readFile(process.argv[2], "utf8"));
    if (
      !isDeepStrictEqual(
        saved,
        report(saved.chart, saved.history, saved.budget, saved.recall),
      )
    )
      throw Error("Changed wafer shift");
    console.log(
      "Verified 121 guest histories under each policy and",
      saved.run.log.length,
      "tools for this guest.",
    );
  }
}
