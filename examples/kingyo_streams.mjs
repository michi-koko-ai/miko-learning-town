// The pavilion imports these same native Web Streams experiments.
// Download this file and run: node kingyo_streams.mjs  (Node 22 or newer).
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const lunchbox = [
  ["step", "Ticket opened"],
  ["step", "Register read"],
  ["step", "Keeper found"],
  ["step", "Tag checked"],
  ["step", "Box returned"],
  ["receipt", "Receipt R7"],
];
const storm = [
  ["status", "10%"],
  ["text", "B"],
  ["status", "25%"],
  ["status", "50%"],
  ["status", "75%"],
  ["text", "O"],
  ["text", "X"],
  ["receipt", "Receipt R7"],
];
export const policies = ["burst", "pull", "spill", "snapshots", "latest"];

// The pond is a ReadableStream. The bank is a separate application queue.
// All status events in this example describe the same tool run and progress field.
export async function openPond(policy) {
  if (!policies.includes(policy)) throw new RangeError("Unknown inlet policy");
  const hot = !["burst", "pull"].includes(policy);
  const cards = (hot ? storm : lunchbox).map(([kind, label], i) => ({
    id: i + 1,
    kind,
    label,
  }));
  const admitted = [],
    bank = [],
    delivered = [],
    removed = [];
  let made = 0,
    controller,
    sourceClosed = false,
    peakBank = 0,
    peakPond = 0,
    reads = 0;
  function enqueue(card) {
    controller.enqueue(card);
    admitted.push(card);
    peakPond = Math.max(peakPond, 2 - controller.desiredSize);
  }
  function closeWhenReady() {
    if (!sourceClosed && made === cards.length && bank.length === 0) {
      sourceClosed = true;
      controller.close();
    }
  }
  function park(card) {
    const previous = bank.at(-1);
    if (policy === "latest") removed.push(...bank.splice(0));
    if (
      policy === "snapshots" &&
      card.kind === "status" &&
      previous?.kind === "status"
    )
      removed.push(bank.pop());
    bank.push(card);
    peakBank = Math.max(peakBank, bank.length);
  }
  const stream = new ReadableStream(
    {
      start(c) {
        controller = c;
        if (policy === "pull") return;
        for (const card of cards) {
          made++;
          if (
            policy === "burst" ||
            (controller.desiredSize > 0 && !bank.length)
          )
            enqueue(card);
          else park(card);
        }
        closeWhenReady();
      },
      pull() {
        if (policy === "pull" && made < cards.length) enqueue(cards[made++]);
        else if (bank.length) enqueue(bank.shift());
        closeWhenReady();
      },
    },
    new CountQueuingStrategy({ highWaterMark: 2 }),
  );
  const reader = stream.getReader();
  let finished = false;
  await settle();
  const initialRoom = controller.desiredSize;
  function snapshot() {
    return {
      policy,
      made,
      sourceTotal: cards.length,
      room: controller.desiredSize,
      initialRoom,
      pond: admitted.slice(reads),
      bank: [...bank],
      delivered: [...delivered],
      removed: [...removed],
      peakPond,
      peakBank,
      finished,
      word: delivered
        .filter((e) => e.kind === "text")
        .map((e) => e.label)
        .join(""),
      receipt: delivered.find((e) => e.kind === "receipt")?.label ?? null,
    };
  }
  async function scoop(id) {
    if (finished || admitted[reads]?.id !== id) return false;
    const item = await reader.read();
    if (item.done || item.value.id !== id)
      throw Error("Native stream order disagrees with the pond");
    reads++;
    delivered.push(item.value);
    await settle();
    if (sourceClosed && reads === admitted.length) {
      const end = await reader.read();
      if (!end.done) throw Error("Expected the closing stream signal");
      finished = true;
      reader.releaseLock();
    }
    return true;
  }
  return { snapshot, scoop };
}
export function measurePacket(length) {
  if (!Number.isInteger(length) || length < 1 || length > 16)
    throw new RangeError("Choose 1–16 bytes");
  function room(strategy) {
    let measured;
    new ReadableStream(
      {
        start(c) {
          c.enqueue(new Uint8Array(length));
          measured = c.desiredSize;
          c.close();
        },
      },
      strategy,
    );
    return measured;
  }
  return {
    length,
    count: room(new CountQueuingStrategy({ highWaterMark: 4 })),
    bytes: room(new ByteLengthQueuingStrategy({ highWaterMark: 4 })),
  };
}
export async function openWriter(limit) {
  if (![1, 2].includes(limit))
    throw new RangeError("Choose one or two write credits");
  let acknowledge,
    begun,
    ready = false,
    complete = false;
  const receiving = new Promise((resolve) => (begun = resolve));
  const writer = new WritableStream(
    {
      write() {
        begun();
        return new Promise((resolve) => (acknowledge = resolve));
      },
    },
    new CountQueuingStrategy({ highWaterMark: limit }),
  ).getWriter();
  const write = writer.write("Receipt R7").then(() => {
    complete = true;
  });
  const credit = writer.ready.then(() => {
    ready = true;
  });
  await receiving;
  await settle();
  let finalState;
  const snapshot = () =>
    finalState ?? { limit, room: writer.desiredSize, ready, complete };
  let stamped;
  function stamp() {
    if (!stamped)
      stamped = (async () => {
        acknowledge();
        await Promise.all([write, credit]);
        finalState = snapshot();
        await writer.close();
        writer.releaseLock();
        return finalState;
      })();
    return stamped;
  }
  return { snapshot, stamp };
}
export async function runLab() {
  const rows = [];
  for (const policy of policies) {
    const p = await openPond(policy);
    const start = p.snapshot();
    while (!p.snapshot().finished) await p.scoop(p.snapshot().pond[0].id);
    const end = p.snapshot();
    rows.push({
      policy,
      initialRoom: start.initialRoom,
      peakPond: end.peakPond,
      peakBank: end.peakBank,
      delivered: end.delivered.map((e) => e.id),
      word: end.word,
      receipt: end.receipt,
    });
  }
  const gates = [];
  for (const limit of [1, 2]) {
    const gate = await openWriter(limit);
    gates.push({ before: gate.snapshot(), after: await gate.stamp() });
  }
  return { rows, packets: [measurePacket(3), measurePacket(5)], gates };
}
if (typeof process !== "undefined" && process.argv?.[1]) {
  const { pathToFileURL } = await import("node:url");
  const { existsSync, realpathSync } = await import("node:fs");
  if (
    existsSync(process.argv[1]) &&
    import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href
  )
    console.log(JSON.stringify(await runLab(), null, 2));
}
