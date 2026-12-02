import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const base = process.argv[2];
if (!base)
  throw new Error(
    "Pass the absolute directory of your pi-coding-agent 0.79.3 installation.",
  );
const root = (name) =>
  path.join(base, "node_modules", "@earendil-works", name, "dist");
for (const name of ["pi-agent-core", "pi-ai"])
  assert.equal(
    JSON.parse(
      fs.readFileSync(path.join(root(name), "..", "package.json"), "utf8"),
    ).version,
    "0.79.3",
  );
const { Agent } = await import(
  pathToFileURL(path.join(root("pi-agent-core"), "index.js"))
);
const { createAssistantMessageEventStream } = await import(
  pathToFileURL(path.join(root("pi-ai"), "index.js"))
);
const { convertResponsesMessages } = await import(
  pathToFileURL(
    path.join(root("pi-ai"), "providers/openai-responses-shared.js"),
  )
);
const { convertMessages } = await import(
  pathToFileURL(path.join(root("pi-ai"), "providers/google-shared.js"))
);
const { streamAnthropic } = await import(
  pathToFileURL(path.join(root("pi-ai"), "providers/anthropic.js"))
);
const configs = {
  openai: ["openai-responses", "gpt-5"],
  anthropic: ["anthropic-messages", "claude-sonnet-4-5"],
  google: ["google-generative-ai", "gemini-2.5-pro"],
};
async function project(m, ctx) {
  if (m.provider === "openai")
    return convertResponsesMessages(m, ctx, new Set(["openai"]));
  if (m.provider === "google") return convertMessages(m, ctx);
  let packet;
  const stream = streamAnthropic(m, ctx, {
    client: {},
    cacheRetention: "none",
    onPayload(p) {
      packet = p.messages;
      throw Error("Captured in memory");
    },
  });
  const end = await stream.result();
  if (!packet) throw Error(end.errorMessage ?? "Missing packet");
  return packet;
}
async function run(provider, wiring, flags) {
  const [api, id] = configs[provider],
    model = {
      api,
      id,
      provider,
      name: "Sensu adapter check",
      input: ["text"],
      maxTokens: 128,
      contextWindow: 8192,
      reasoning: false,
      cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    };
  const updates = [],
    ends = [],
    packets = [],
    tools = [
      {
        name: "read_gate",
        label: "Gate slip",
        description: "Check the gate on today's festival ticket",
        parameters: { type: "object", properties: {} },
        execute: async (_id, _args, _signal, update) => {
          update?.({
            content: [
              { type: "text", text: "Looking up ticket PREVIEW_UMBER" },
            ],
            details: { animation: "PAPER_SPIN" },
          });
          return {
            content: [
              {
                type: "text",
                text:
                  wiring === "content"
                    ? "Today's confirmed gate is GATE_PEAR."
                    : "Ticket checked.",
              },
            ],
            details: { ticket: "GATE_PEAR", stamp: "PAW_WISTERIA" },
            terminate: flags[0],
          };
        },
      },
      {
        name: "draw_fan",
        label: "Fan painter",
        description: "Paint the ticket fan",
        parameters: { type: "object", properties: {} },
        execute: async () => ({
          content: [{ type: "text", text: "Fan painted." }],
          details: { art: "SILVER_RIBBON" },
          terminate: flags[1],
        }),
      },
    ];
  // Only projected wire messages, not the raw rich Pi transcript, drive the scripted second decision.
  const agent = new Agent({
    initialState: { model, tools, systemPrompt: "Help one festival guest." },
    toolExecution: "sequential",
    streamFn: async (m, ctx) => {
      const wire = await project(m, ctx);
      packets.push(wire);
      assert(packets.length <= 2);
      const content =
        packets.length === 1
          ? tools.map((t, i) => ({
              type: "toolCall",
              id:
                provider === "openai" ? "call_" + i + "|fc_" + i : "call_" + i,
              name: t.name,
              arguments: {},
            }))
          : [
              {
                type: "text",
                text: JSON.stringify(wire).includes("GATE_PEAR")
                  ? "Collect at GATE_PEAR."
                  : "Please check the gate.",
              },
            ];
      const reason = packets.length === 1 ? "toolUse" : "stop";
      const msg = {
        role: "assistant",
        content,
        api,
        provider,
        model: id,
        usage: {
          input: 0,
          output: 0,
          cacheRead: 0,
          cacheWrite: 0,
          totalTokens: 0,
          cost: { ...m.cost, total: 0 },
        },
        stopReason: reason,
        timestamp: 0,
      };
      const stream = createAssistantMessageEventStream();
      stream.push({ type: "done", reason, message: msg });
      stream.end();
      return stream;
    },
  });
  agent.subscribe((e) => {
    if (e.type === "tool_execution_update") updates.push(e.partialResult);
    if (e.type === "tool_execution_end") ends.push(e.result);
  });
  await agent.prompt("Where can I collect my fan?");
  const rich = agent.state.messages.filter((m) => m.role === "toolResult"),
    asked = packets.length;
  assert.equal(rich.length, 2);
  assert.equal(ends.length, 2);
  assert.equal(updates.length, 1);
  assert.equal(rich[0].details.stamp, "PAW_WISTERIA");
  assert(!JSON.stringify(rich).includes("PREVIEW_UMBER"));
  assert.equal(asked, flags.every(Boolean) ? 1 : 2);
  const combined = JSON.stringify(packets);
  for (const marker of [
    "PAW_WISTERIA",
    "SILVER_RIBBON",
    "PAPER_SPIN",
    "PREVIEW_UMBER",
  ])
    assert(!combined.includes(marker));
  assert.equal(
    combined.includes("GATE_PEAR"),
    asked === 2 && wiring === "content",
  );
  return {
    provider,
    wiring,
    flags,
    asked,
    updates,
    ends,
    rich: rich.map(({ timestamp, ...x }) => x),
    packets,
    last: agent.state.messages.at(-1).role,
  };
}
const captures = [];
for (const provider of Object.keys(configs))
  for (const wiring of ["details", "content"])
    for (const a of [false, true])
      for (const b of [false, true])
        captures.push(await run(provider, wiring, [a, b]));
fs.writeFileSync(
  new URL("captures.json", import.meta.url),
  JSON.stringify(captures, null, 2),
);
console.log(
  "PASS 24 native Pi loops and real Google, Anthropic and OpenAI adapter projections, partial vs final results, renderer details and every pair of batch termination flags, no model requests.",
);
