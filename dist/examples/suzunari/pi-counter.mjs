import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const root = process.argv[2] || ".";
async function load(name) {
  const dir = path.join(
    path.resolve(root),
    "node_modules",
    "@earendil-works",
    name,
  );
  const pkg = JSON.parse(
    fs.readFileSync(path.join(dir, "package.json"), "utf8"),
  );
  assert.equal(pkg.version, "0.79.3");
  return import(pathToFileURL(path.join(dir, pkg.main)));
}
const { Agent } = await load("pi-agent-core");
const { createAssistantMessageEventStream } = await load("pi-ai");
const cost = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
const model = {
  id: "bell-clerk",
  name: "Bell clerk",
  api: "openai-completions",
  provider: "offline",
  baseUrl: "http://example.invalid",
  reasoning: false,
  input: ["text"],
  cost,
  contextWindow: 8192,
  maxTokens: 128,
};
async function run(fault, budget, repair) {
  let turns = 0,
    executions = 0,
    final;
  const tool = {
    name: "readTray",
    label: "Read the plum tray",
    description: "Read the current plum stock.",
    parameters: {
      type: "object",
      properties: { bun: { type: "string", enum: ["plum"] } },
      required: ["bun"],
    },
    async execute() {
      executions++;
      if (fault === "offline" && executions === 1)
        throw Error("Reader offline. Retry the same read once.");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              stock: fault === "empty" ? 0 : 1,
              price: 2,
            }),
          },
        ],
        details: {},
      };
    },
  };
  const calls = [],
    invocationsAfter = [];
  function streamFn(_, ctx) {
    turns++;
    const last = ctx.messages.at(-1);
    if (last?.role === "toolResult") invocationsAfter.push(executions);
    let content, reason;
    if (
      last?.role !== "toolResult" ||
      (last.isError && calls.length < budget)
    ) {
      const first = calls.length === 0;
      const proposed = {
        type: "toolCall",
        id: "ticket" + turns,
        name: first
          ? fault === "unknown"
            ? "findTray"
            : "readTray"
          : repair.name,
        arguments: {
          bun: first ? (fault === "argument" ? "plums" : "plum") : repair.bun,
        },
      };
      calls.push(proposed.name + "(" + proposed.arguments.bun + ")");
      content = [proposed];
      reason = "toolUse";
    } else {
      final = last.isError
        ? "unknown"
        : JSON.parse(last.content[0].text).stock === 0
          ? "sold out"
          : "one bun";
      content = [{ type: "text", text: final }];
      reason = "stop";
    }
    const message = {
      role: "assistant",
      api: model.api,
      provider: model.provider,
      model: model.id,
      content,
      stopReason: reason,
      timestamp: turns,
      usage: { ...cost, totalTokens: 0, cost: { ...cost, total: 0 } },
    };
    const s = createAssistantMessageEventStream();
    s.push({ type: "done", reason, message });
    s.end();
    return s;
  }
  const a = new Agent({
    initialState: {
      model,
      tools: [tool],
      systemPrompt: "Read today's plum tray.",
    },
    streamFn,
  });
  await a.prompt("Does the bakery have a plum bun?");
  await a.waitForIdle();
  const results = a.state.messages
    .filter((m) => m.role === "toolResult")
    .map((m) => ({ error: m.isError, text: m.content[0].text }));
  assert.equal(results.length, calls.length);
  assert.equal(invocationsAfter.length, calls.length);
  return {
    fault,
    budget,
    repair: repair.name + "(" + repair.bun + ")",
    turns,
    calls,
    executions,
    invocationsAfter,
    results,
    final,
  };
}
for (const f of ["normal", "unknown", "argument", "offline", "empty"]) {
  for (const budget of [1, 2]) {
    const names =
      budget === 2 && ["unknown", "argument", "offline"].includes(f)
        ? ["readTray", "findTray"]
        : ["readTray"];
    for (const name of names) {
      for (const bun of names.length === 2 ? ["plum", "plums"] : ["plum"]) {
        console.log(JSON.stringify(await run(f, budget, { name, bun })));
      }
    }
  }
}
