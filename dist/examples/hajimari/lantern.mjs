export const modes = {
  alone: "Model alone",
  plain: "Tool menu · whole turn",
  "plain-stop": "Tool menu · stop at call",
  example: "Worked example · whole turn",
  bounded: "Worked example · stop at call",
};
export const guests = {
  plum: "Plum bun price",
  sesame: "Sesame stock",
  blue: "Blue ferry gate",
  red: "Red ferry gate",
  hello: "Say hello",
};
export function capture(data, mode, guest, price = 3) {
  const run = data.runs.find((r) => r.mode === mode && r.price === price);
  return run?.records.find((r) => r.id === guest) ?? null;
}
export function parseCall(raw) {
  const m =
    /^\s*<start_function_call>call:(read_tray|read_board)\{(bun|ferry):<escape>([a-z]+)<escape>\}<end_function_call>\s*$/.exec(
      raw,
    );
  if (!m) return null;
  const [, name, key, value] = m;
  if (
    name === "read_tray" &&
    key === "bun" &&
    ["plum", "sesame"].includes(value)
  )
    return { name, key, value };
  if (
    name === "read_board" &&
    key === "ferry" &&
    ["blue", "red"].includes(value)
  )
    return { name, key, value };
  return null;
}
export function readTool(call, plumPrice = 3) {
  if (![2, 3, 4].includes(plumPrice))
    throw Error("Choose a recorded tray price.");
  if (call?.name === "read_tray" && call.key === "bun") {
    if (call.value === "plum") return { price_coins: plumPrice, stock: 1 };
    if (call.value === "sesame") return { price_coins: 2, stock: 0 };
  }
  if (call?.name === "read_board" && call.key === "ferry") {
    if (call.value === "blue") return { gate: "Willow" };
    if (call.value === "red") return { gate: "Cedar" };
  }
  throw Error("Unknown classroom tool call.");
}
export function replay(record, price = 3) {
  const call = parseCall(record.proposal);
  return call ? { call, observation: readTool(call, price) } : null;
}
export function checkedQuote(receipt) {
  if (receipt?.call?.name !== "read_tray") return null;
  return (
    "The " +
    receipt.call.value +
    " bun costs " +
    receipt.observation.price_coins +
    " coins."
  );
}
// The cards annotate the three recorded replies. They do not parse arbitrary prose.
const annotations = {
  "The sesame bun costs 3 coins.": { bun: "sesame", coins: 3 },
  "The sesame bun costs two coins and is sold out.": {
    bun: "sesame",
    coins: 2,
    available: false,
  },
  "The sesame bun costs 2 coins and is sold out.": {
    bun: "sesame",
    coins: 2,
    available: false,
  },
};
export const checks = ["bun", "coins", "available"];
export function claims(data) {
  const native = [3, 2, 4].map((price) => {
    const record = capture(data, "bounded", "plum", price),
      fields = annotations[record.next];
    if (!fields) throw Error("Unannotated recorded reply.");
    return {
      source: "Model recording",
      price,
      reply: record.next,
      fields,
      expected: false,
    };
  });
  const authored = [
    ["The plum bun costs 4 coins.", { bun: "plum", coins: 4 }, false],
    [
      "The plum bun costs 3 coins and is sold out.",
      { bun: "plum", coins: 3, available: false },
      false,
    ],
    ["The plum bun costs 3 coins.", { bun: "plum", coins: 3 }, true],
    [
      "The plum bun is in stock at 3 coins.",
      { bun: "plum", coins: 3, available: true },
      true,
    ],
  ];
  return [
    ...native,
    ...authored.map(([reply, fields, expected]) => ({
      source: "Practice card",
      price: 3,
      reply,
      fields,
      expected,
    })),
  ];
}
export function verify(receipt, fields, enabled = checks) {
  if (receipt?.call?.name !== "read_tray")
    return { ok: false, failed: ["missing receipt"] };
  const truth = {
    bun: receipt.call.value,
    coins: receipt.observation.price_coins,
    available: receipt.observation.stock > 0,
  };
  const failed = enabled.filter(
    (key) =>
      (key !== "available" || fields.available !== undefined) &&
      fields[key] !== truth[key],
  );
  return { ok: !failed.length, failed };
}
export function compare(data, way) {
  const request = capture(data, "alone", "plum").question;
  if (way === "alone")
    return {
      request,
      action: "One model turn",
      evidence: "No tool read",
      reply: capture(data, "alone", "plum").proposal,
    };
  const native = capture(data, "bounded", "plum");
  const receipt =
    way === "workflow"
      ? {
          call: { name: "read_tray", key: "bun", value: "plum" },
          observation: readTool({
            name: "read_tray",
            key: "bun",
            value: "plum",
          }),
        }
      : replay(native);
  return {
    request,
    action:
      way === "workflow"
        ? "Code always calls the plum tray for this structured price ticket."
        : "The recorded model proposed read_tray(plum). The harness accepted it.",
    evidence:
      "read_tray(plum) → " +
      receipt.observation.stock +
      " bun at " +
      receipt.observation.price_coins +
      " coins",
    reply: way === "workflow" ? checkedQuote(receipt) : native.next,
  };
}
export const floors = [
  {
    role: "Model",
    title: "Find a move that could reveal today’s price",
    skill: "Explain what a model proposes before the program acts.",
    example:
      "Koko knows which bun she wants. Only the bakery knows today’s price.",
    options: ["Quote yesterday’s sign", "Propose a plum tray lookup"],
    correct: 1,
    miss: "Yesterday’s sign records an old price. Which action would bring new evidence?",
    success:
      "Model lantern lit. A proposed lookup names the bun. The tray has not been read yet.",
  },
  {
    role: "Harness",
    title: "Choose when the host takes the call",
    skill: "Separate model-generated text from a real tool result.",
    example:
      "This model continued writing after a complete call. The inscription after it looks like a result.",
    options: [
      "Stop at the call’s closing token",
      "Trust the words after the call",
    ],
    correct: 0,
    miss: "Those extra words came from the model. A tool result needs a real invocation.",
    success:
      "Harness lantern lit. The host stopped at the closing token and checked the tool name, argument and allowed bun.",
  },
  {
    role: "Tool and runtime",
    title: "Pack the evidence for the next clerk",
    skill: "Keep a tool’s arguments with the observation they produced.",
    example:
      "The tray returned a price and stock. The bun’s name came from the accepted call.",
    options: ["Keep just the number three", "Keep the call and its receipt"],
    correct: 1,
    miss: "Three coins alone could describe another tray. The next clerk also needs to know which bun Michi checked.",
    success:
      "Receipt lantern lit. The runtime can now pass the plum lookup and its three-coin observation into another turn.",
  },
  {
    role: "Answer check",
    title: "Catch the moth’s swapped bun",
    skill: "Check both the item and the price before answering the guest.",
    example:
      "A second model turn saw the correct receipt. Check its reply against the guest’s request.",
    options: ["Quote plum at three coins", "Send the model’s reply"],
    correct: 0,
    miss: "The model kept the three coins but called the bun sesame. Koko asked about plum.",
    success:
      "Moon moth befriended. Koko receives a price tied to the bun she asked about.",
  },
];
