// Classical bipolar associative memory. Signed integer weights store N * W.
export const recipes = [
  {
    id: "bridge",
    name: "Bridge",
    glaze: "plum",
    revision: 1,
    tiles: "0000111111110000",
  },
  {
    id: "river",
    name: "River",
    glaze: "yuzu",
    revision: 2,
    tiles: "0110011001100110",
  },
  {
    id: "rain",
    name: "Rain",
    glaze: "sesame",
    revision: 1,
    tiles: "1010010110100101",
  },
];
export const ribbon = "1100",
  splitRibbon = "1001";
export const indigo = (bit) => (bit === "1" ? 1 : -1);
export function weights(patterns) {
  if (
    !Array.isArray(patterns) ||
    !patterns.length ||
    patterns.length > 8 ||
    !patterns.every(
      (p) =>
        typeof p === "string" &&
        /^[01]{1,16}$/.test(p) &&
        p.length === patterns[0].length,
    )
  )
    throw Error("Use 1–8 binary patterns of the same width, up to 16 tiles.");
  return Array.from(patterns[0], (_, i) =>
    Array.from(patterns[0], (_, j) =>
      i === j
        ? 0
        : patterns.reduce((s, p) => s + indigo(p[i]) * indigo(p[j]), 0),
    ),
  );
}
function check(loom, cloth) {
  if (
    typeof cloth !== "string" ||
    !/^[01]+$/.test(cloth) ||
    cloth.length !== loom.length
  )
    throw Error("The cue must fit this loom.");
}
export function vote(loom, cloth, i) {
  check(loom, cloth);
  if (!Number.isInteger(i) || i < 0 || i >= cloth.length)
    throw Error("Choose a tile on the loom.");
  const total = loom[i].reduce((sum, w, j) => sum + w * indigo(cloth[j]), 0);
  return { total, next: total === 0 ? cloth[i] : total > 0 ? "1" : "0" };
}
export function energy(loom, cloth) {
  check(loom, cloth);
  const twice = Array.from(cloth).reduce(
    (sum, bit, i) => sum + indigo(bit) * vote(loom, cloth, i).total,
    0,
  );
  return -twice / (2 * loom.length);
}
export function stitch(loom, cloth, i) {
  return (
    cloth.substring(0, i) + vote(loom, cloth, i).next + cloth.substring(i + 1)
  );
}
export function parallelStep(loom, cloth) {
  return Array.from(cloth, (_, i) => vote(loom, cloth, i).next).join("");
}
export function flips(cloth, indices) {
  const bits = [...cloth];
  for (const i of indices) bits[i] = bits[i] === "1" ? "0" : "1";
  return bits.join("");
}
export function unstable(loom, cloth) {
  return Array.from(cloth, (_, i) => i).filter(
    (i) => vote(loom, cloth, i).next !== cloth[i],
  );
}
export function matches(patterns, cloth) {
  return patterns.flatMap((p, i) => (p === cloth ? [i] : []));
}
export function repair(patterns, cue, mode = "sequential") {
  return settle(weights(patterns), patterns, cue, mode);
}
function settle(loom, patterns, cue, mode) {
  check(loom, cue);
  if (!["sequential", "parallel"].includes(mode))
    throw Error("Use sequential or parallel updates.");
  let cloth = cue;
  const history = [cloth],
    seen = new Set(history);
  // A changed single stitch strictly lowers energy; concurrent updates can cycle.
  for (;;) {
    const moving = unstable(loom, cloth);
    if (!moving.length)
      return {
        status: "fixed",
        cloth,
        history,
        match: matches(patterns, cloth),
        energy: energy(loom, cloth),
      };
    cloth =
      mode === "parallel"
        ? parallelStep(loom, cloth)
        : stitch(loom, cloth, moving[0]);
    history.push(cloth);
    if (seen.has(cloth))
      return {
        status: "cycle",
        cloth,
        history,
        match: [],
        energy: energy(loom, cloth),
      };
    seen.add(cloth);
  }
}
export function audit(patterns, tears, mode = "sequential") {
  const loom = weights(patterns);
  if (![1, 2, 3].includes(tears) || tears > loom.length)
    throw Error("Choose one, two or three reversed tiles.");
  const totals = {
    cases: 0,
    recovered: 0,
    other: 0,
    unwritten: 0,
    cycle: 0,
    nearestCorrect: 0,
    nearestWrong: 0,
    nearestTie: 0,
  };
  function checkCue(cue, target) {
    const result = settle(loom, patterns, cue, mode);
    const bucket =
      result.status === "cycle"
        ? "cycle"
        : result.match.includes(target)
          ? "recovered"
          : result.match.length
            ? "other"
            : "unwritten";
    totals[bucket]++;
    totals.cases++;
    const distances = patterns.map((p) =>
      [...p].reduce((n, bit, i) => n + (bit !== cue[i]), 0),
    );
    const best = Math.min(...distances),
      ties = distances.filter((d) => d === best).length;
    totals[
      ties > 1
        ? "nearestTie"
        : distances[target] === best
          ? "nearestCorrect"
          : "nearestWrong"
    ]++;
  }
  function damage(cue, target, next, remaining) {
    if (!remaining) {
      checkCue(cue, target);
      return;
    }
    for (let i = next; i <= loom.length - remaining; i++)
      damage(flips(cue, [i]), target, i + 1, remaining - 1);
  }
  patterns.forEach((p, i) => damage(p, i, 0, tears));
  return totals;
}
export function replay(data) {
  if (
    data?.format !== "kogin-1" ||
    !["sequential", "parallel"].includes(data.mode)
  )
    throw Error("Expected a Kogin quilt record.");
  return repair(data.patterns, data.cue, data.mode);
}
export const majority = recipes[0].tiles
  .split("")
  .map((_, i) =>
    recipes.reduce((s, r) => s + indigo(r.tiles[i]), 0) > 0 ? "1" : "0",
  )
  .join("");
export const orders = [
  {
    id: "K17",
    cue: flips(recipes[0].tiles, [0, 15]),
    recipe: "bridge",
    glaze: "plum",
    revision: 1,
  },
  {
    id: "K21",
    cue: flips(majority, [0]),
    recipe: "rain",
    glaze: "sesame",
    revision: 1,
  },
  {
    id: "K31",
    cue: flips(recipes[1].tiles, [0, 15]),
    recipe: "river",
    glaze: "ginger",
    revision: 3,
  },
];
if (
  typeof process !== "undefined" &&
  process.versions?.node &&
  process.argv[1]
) {
  const fs = await import("node:fs"),
    { pathToFileURL } = await import("node:url");
  if (
    pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url
  ) {
    const [flag, file] = process.argv.slice(2);
    if (flag === "--replay" && file)
      console.log(
        JSON.stringify(
          replay(JSON.parse(fs.readFileSync(file, "utf8"))),
          null,
          2,
        ),
      );
    else if (flag === "--audit")
      console.log(
        JSON.stringify(
          audit(
            recipes.map((r) => r.tiles),
            Number(file || 2),
          ),
          null,
          2,
        ),
      );
    else if (!flag || flag === "--orders")
      for (const order of orders)
        console.log(
          order.id,
          JSON.stringify(
            repair(
              recipes.map((r) => r.tiles),
              order.cue,
            ),
          ),
        );
    else {
      console.error("Use --orders, --audit 1|2|3, or --replay FILE.");
      process.exitCode = 2;
    }
  }
}
