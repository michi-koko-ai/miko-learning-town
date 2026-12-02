// Node 22+. Install @earendil-works/pi-agent-core@0.79.3 and @earendil-works/pi-ai@0.79.3 in a local project. Pass its directory as the first argument. All calls stay inside this process.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const manifestFor = (name) =>
  path.resolve(
    process.argv[2] || ".",
    "node_modules",
    "@earendil-works",
    name,
    "package.json",
  );
const version = JSON.parse(
  fs.readFileSync(manifestFor("pi-agent-core"), "utf8"),
).version;
if (version !== "0.79.3")
  throw Error("Use Pi agent-core 0.79.3 to reproduce these receipts.");
function entry(name) {
  const manifest = manifestFor(name);
  return pathToFileURL(
    path.resolve(
      path.dirname(manifest),
      JSON.parse(fs.readFileSync(manifest, "utf8")).main,
    ),
  );
}
const { Agent } = await import(entry("pi-agent-core"));
const { createAssistantMessageEventStream } = await import(entry("pi-ai"));
const model = {
  id: "paper-clerk",
  name: "Paper clerk",
  api: "openai-completions",
  provider: "print-house-local",
  baseUrl: "http://example.invalid",
  reasoning: false,
  input: ["text"],
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
  contextWindow: 8192,
  maxTokens: 128,
};

async function printCard(stopAt, preflight, receiptCheck) {
  const entered = Promise.withResolvers(),
    gate = Promise.withResolvers();
  const seal = [],
    events = [];
  let calls = 0;
  async function pause(point) {
    events.push(point);
    if (point === stopAt) {
      entered.resolve();
      await gate.promise;
    }
  }
  const tools = [
    {
      name: "press",
      label: "Print one greeting",
      description: "One local paper greeting on Koko's press.",
      parameters: {
        type: "object",
        properties: { order: { type: "string", enum: ["P17"] } },
        required: ["order"],
      },
      async execute(id, params, signal) {
        if (params.order !== "P17") throw Error("Unknown order");
        await pause("before-print");
        if (preflight) signal.throwIfAborted();
        seal.push("INK-" + params.order);
        await pause("after-print");
        if (receiptCheck) signal.throwIfAborted();
        return {
          content: [{ type: "text", text: "Printed INK-P17" }],
          details: { receipt: "INK-P17" },
        };
      },
    },
  ];
  function streamFn(_, context, options) {
    const first = ++calls === 1,
      content = first
        ? [
            {
              type: "toolCall",
              id: "call-1",
              name: "press",
              arguments: { order: "P17" },
            },
          ]
        : [{ type: "text", text: "Finish." }];
    const reason = first ? "toolUse" : "stop";
    const msg = {
      role: "assistant",
      api: model.api,
      provider: model.provider,
      model: model.id,
      content,
      usage: {
        input: 0,
        output: 0,
        cacheRead: 0,
        cacheWrite: 0,
        totalTokens: 0,
        cost: { ...model.cost, total: 0 },
      },
      stopReason: reason,
      timestamp: 0,
    };
    const s = createAssistantMessageEventStream();
    if (options?.signal?.aborted) {
      msg.stopReason = "aborted";
      msg.content = [];
      msg.errorMessage = "Stopped by the guest.";
      s.push({ type: "error", reason: "aborted", error: msg });
    } else s.push({ type: "done", reason, message: msg });
    s.end();
    return s;
  }
  const agent = new Agent({
    initialState: { model, systemPrompt: "Print one local greeting", tools },
    streamFn,
    toolExecution: "sequential",
  });
  agent.subscribe((e) => {
    if (e.type === "tool_execution_end")
      events.push(e.isError ? "tool error" : "tool success");
  });
  const run = agent.prompt("Print one greeting for Koko.");
  if (stopAt !== "none") {
    await entered.promise;
    events.push("request stop");
    agent.abort();
    gate.resolve();
  }
  await run;
  await agent.waitForIdle();
  return {
    stopAt,
    preflight,
    receiptCheck,
    printed: seal.length,
    receiptIds: seal,
    events,
    transcript: agent.state.messages.map(
      (m) => m.role + " " + (m.stopReason || m.isError || ""),
    ),
  };
}
for (const stopAt of ["none", "before-print", "after-print"])
  for (const preflight of [false, true])
    for (const receiptCheck of [false, true]) {
      const r = await printCard(stopAt, preflight, receiptCheck);
      if (r.printed !== Number(!(stopAt === "before-print" && preflight)))
        throw Error("Unexpected effect: " + JSON.stringify(r));
      console.log(JSON.stringify(r));
    }
