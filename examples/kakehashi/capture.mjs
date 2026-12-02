// Inspect genuine Pi request builders. All input below is an authored game fixture.
import assert from "node:assert/strict";
import { writeFileSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const resolver = createRequire(import.meta.url);
const entry = process.env.PI_AI_ENTRY
  ? pathToFileURL(process.env.PI_AI_ENTRY)
  : pathToFileURL(resolver.resolve("@earendil-works/pi-ai"));
let fetches = 0;
globalThis.fetch = async () => {
  fetches++;
  throw Error("The offline fixture attempted transport.");
};
const { getModel } = await import(entry.href);
const { streamAnthropic } = await import(
  new URL("providers/anthropic.js", entry).href
);
const { streamOpenAIResponses } = await import(
  new URL("providers/openai-responses.js", entry).href
);
const piVersion = JSON.parse(
  readFileSync(new URL("../package.json", entry)),
).version;
const openai = getModel("openai", "gpt-5-mini");
const anthropic = getModel("anthropic", "claude-sonnet-4-5");
assert(
  openai && anthropic,
  "The pinned model registry must contain both fixture models.",
);
const local = (model) => ({ ...model, baseUrl: "http://127.0.0.1:9" });
const usage = {
  input: 0,
  output: 0,
  cacheRead: 0,
  cacheWrite: 0,
  totalTokens: 0,
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
};
const moment = Date.UTC(2026, 5, 8, 8);
const text = (value) => ({ type: "text", text: value });
const user = (value) => ({ role: "user", content: value, timestamp: moment });
const call = (id, name, args) => ({
  type: "toolCall",
  id,
  name,
  arguments: args,
});
const assistant = (blocks, stopReason = "toolUse") => ({
  role: "assistant",
  content: blocks,
  api: openai.api,
  provider: openai.provider,
  model: openai.id,
  usage,
  stopReason,
  timestamp: moment,
});
const result = (id, name, content) => ({
  role: "toolResult",
  toolCallId: id,
  toolName: name,
  content,
  isError: false,
  timestamp: moment,
});
const plum = "call_plum|fc_plum",
  crane = "call_crane|fc_crane",
  issue = "call_issue|fc_issue";
const fixturePixel = readFileSync(new URL("paw.png", import.meta.url)).toString(
  "base64",
);
const tools = [
  {
    name: "read_gate",
    description: "Read a named ferry ticket.",
    parameters: {
      type: "object",
      properties: { guest: { type: "string" } },
      required: ["guest"],
    },
  },
  {
    name: "issue_pass",
    description: "Issue one ferry pass for this order.",
    parameters: {
      type: "object",
      properties: { order: { type: "string" } },
      required: ["order"],
    },
  },
  {
    name: "read_stamp",
    description: "Open the stamp picture.",
    parameters: { type: "object", properties: {}, required: [] },
  },
];
const jobs = {
  paired: [
    user("Which gate belongs to Koko and which to Hana?"),
    assistant([
      call(plum, "read_gate", { guest: "Koko" }),
      call(crane, "read_gate", { guest: "Hana" }),
    ]),
    result(crane, "read_gate", [text("Gate 2")]),
    result(plum, "read_gate", [text("Gate 4")]),
  ],
  missing: [
    user("Issue Koko a pass for order P17."),
    assistant([call(issue, "issue_pass", { order: "P17" })]),
    user("The desk changed. Continue this order."),
  ],
  picture: [
    user("Check whether the ferry pass has a paw stamp."),
    assistant([call(plum, "read_stamp", {})]),
    result(plum, "read_stamp", [
      { type: "image", mimeType: "image/png", data: fixturePixel },
    ]),
  ],
  aborted: [
    user("Find Koko’s gate."),
    assistant([call(plum, "read_gate", { guest: "Koko" })], "aborted"),
    user("Resume the ticket search."),
  ],
};
async function build(model, fn, messages) {
  let wire;
  const reply = await fn(
    local(model),
    { messages: structuredClone(messages), tools },
    {
      apiKey: "local-demo",
      cacheRetention: "none",
      maxTokens: 32,
      onPayload: (body) => {
        wire = structuredClone(body);
        throw new Error("Captured before transport.");
      },
    },
  ).result();
  assert(
    wire,
    "Pi failed before constructing the payload: " + reply.errorMessage,
  );
  assert.equal(reply.stopReason, "error");
  return wire;
}
function digest(target, body) {
  const calls = [],
    results = [];
  if (target === "responses") {
    for (const item of body.input) {
      if (item.type === "function_call")
        calls.push({
          id: item.call_id,
          name: item.name,
          args: JSON.parse(item.arguments),
        });
      if (item.type === "function_call_output")
        results.push({
          id: item.call_id,
          blocks:
            typeof item.output === "string"
              ? [text(item.output)]
              : item.output.map((b) =>
                  b.type === "input_image" ? { type: "image" } : text(b.text),
                ),
        });
    }
  } else {
    for (const message of body.messages)
      for (const block of Array.isArray(message.content)
        ? message.content
        : []) {
        if (block.type === "tool_use")
          calls.push({ id: block.id, name: block.name, args: block.input });
        if (block.type === "tool_result")
          results.push({
            id: block.tool_use_id,
            blocks:
              typeof block.content === "string"
                ? [text(block.content)]
                : block.content.map((b) =>
                    b.type === "image" ? { type: "image" } : text(b.text),
                  ),
            error: Boolean(block.is_error),
          });
      }
  }
  const wire =
    target === "responses"
      ? body.input
          .filter((x) =>
            ["function_call", "function_call_output"].includes(x.type),
          )
          .map((x) =>
            x.type === "function_call"
              ? {
                  type: x.type,
                  call_id: x.call_id,
                  name: x.name,
                  arguments: x.arguments,
                }
              : {
                  type: x.type,
                  call_id: x.call_id,
                  output:
                    typeof x.output === "string"
                      ? x.output
                      : x.output.map((b) => b.type),
                },
          )
      : body.messages.flatMap((m) =>
          Array.isArray(m.content)
            ? m.content
                .filter((b) => ["tool_use", "tool_result"].includes(b.type))
                .map((b) =>
                  b.type === "tool_use"
                    ? {
                        role: m.role,
                        type: b.type,
                        id: b.id,
                        name: b.name,
                        input: b.input,
                      }
                    : {
                        role: m.role,
                        type: b.type,
                        tool_use_id: b.tool_use_id,
                        is_error: Boolean(b.is_error),
                        content:
                          typeof b.content === "string"
                            ? b.content
                            : b.content.map((x) =>
                                x.type === "text" ? x.text : x.type,
                              ),
                      },
                )
            : [],
        );
  return { calls, results, wire };
}
const runs = {};
for (const [name, messages] of Object.entries(jobs)) {
  runs[name] = {};
  for (const [target, model, fn] of [
    ["responses", openai, streamOpenAIResponses],
    ["messages", anthropic, streamAnthropic],
  ]) {
    const payload = await build(model, fn, messages);
    const view = digest(target, payload);
    runs[name][target] = view;
    for (const r of view.results) assert(view.calls.some((c) => c.id === r.id));
    if (name === "paired") {
      assert.deepEqual(
        view.calls.map((c) => c.args.guest),
        ["Koko", "Hana"],
      );
      assert.equal(
        view.results.find((r) => r.id === view.calls[0].id).blocks[0].text,
        "Gate 4",
      );
      assert.equal(
        view.results.find((r) => r.id === view.calls[1].id).blocks[0].text,
        "Gate 2",
      );
    }
    if (name === "missing")
      assert(
        view.results[0].blocks.some((b) =>
          b.text.includes("No result provided"),
        ),
      );
    if (name === "aborted") assert.equal(view.calls.length, 0);
    if (name === "picture")
      assert(view.results[0].blocks.some((b) => b.type === "image"));
  }
}
const textOnly = {
  ...anthropic,
  id: "town-text-only-fixture",
  input: ["text"],
};
runs.picture.textOnly = digest(
  "messages",
  await build(textOnly, streamAnthropic, jobs.picture),
);
assert(runs.picture.textOnly.results[0].blocks.every((b) => b.type === "text"));
assert(
  runs.picture.textOnly.results[0].blocks.some((b) =>
    b.text.includes("model does not support images"),
  ),
);
assert.equal(fetches, 0);
writeFileSync(
  process.argv[2] || new URL("capture.json", import.meta.url),
  JSON.stringify(
    {
      version: piVersion,
      models: [openai.id, anthropic.id],
      sourceIds: { plum, crane, issue },
      runs,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  "PASS nine Pi payload captures, two native adapters, reversed receipts, missing receipt, aborted turn and a simulated text-only receiver. Zero transport calls.",
);
