// Offline reference for the three Pi adapter examples used at Tegami Lantern Post.
import { readFileSync, realpathSync } from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";
import { desk, chunks, callStamp, reasonItem, inspect } from "./tegami.mjs";
const entry = process.env.PI_AI_ENTRY
  ? pathToFileURL(realpathSync(process.env.PI_AI_ENTRY)).href
  : import.meta.resolve("@earendil-works/pi-ai");
const root = new URL("./", entry);
const version = JSON.parse(
  readFileSync(new URL("../package.json", root), "utf8"),
).version;
if (version !== "0.79.3")
  throw Error(
    "This lesson uses @earendil-works/pi-ai 0.79.3; found " + version,
  );
const { convertMessages, retainThoughtSignature } = await import(
  new URL("providers/google-shared.js", root)
);
const { convertResponsesMessages } = await import(
  new URL("providers/openai-responses-shared.js", root)
);
const { streamAnthropic } = await import(
  new URL("providers/anthropic.js", root)
);
const models = {
  openai: { provider: "openai", api: "openai-responses", id: "gpt-5" },
  anthropic: {
    provider: "anthropic",
    api: "anthropic-messages",
    id: "claude-sonnet-4-5",
  },
  google: {
    provider: "google",
    api: "google-generative-ai",
    id: "gemini-2.5-pro",
  },
};
export async function reference(run) {
  const { calls, replies, question } = desk(run);
  const model = { ...models[run.provider], input: ["text"], maxTokens: 512 };
  const combined = (c) =>
    run.provider === "openai" ? c.id + "|" + c.item : c.id;
  let seal;
  for (const chunk of chunks(run))
    seal = retainThoughtSignature(seal, chunk.seal);
  const content = calls.map((c) => ({
    type: "toolCall",
    id: combined(c),
    name: c.name,
    arguments: { slip: c.slip },
    ...(run.provider === "google" ? { thoughtSignature: callStamp } : {}),
  }));
  if (run.provider === "google")
    content.unshift({
      type: "text",
      text: chunks(run)
        .map((f) => f.piece)
        .join(""),
      ...(seal ? { textSignature: seal } : {}),
    });
  if (run.provider === "openai")
    content.unshift({
      type: "thinking",
      thinking: "",
      thinkingSignature: JSON.stringify(reasonItem),
    });
  const context = {
    messages: [
      { role: "user", content: question, timestamp: 0 },
      {
        role: "assistant",
        model: model.id,
        api: model.api,
        provider: model.provider,
        content,
        stopReason: "toolUse",
        timestamp: 1,
      },
      ...replies.map((r, i) => ({
        role: "toolResult",
        toolCallId: combined(calls.find((c) => c.id === r.id)),
        toolName: "check_locker",
        content: [{ type: "text", text: r.text }],
        isError: r.error,
        timestamp: 2 + i,
      })),
    ],
  };
  if (run.provider === "google") return convertMessages(model, context);
  if (run.provider === "openai")
    return convertResponsesMessages(model, context, new Set(["openai"]));
  // Pi builds the real Anthropic Messages payload before onPayload runs.
  // The injected client has no transport. Stop as soon as the outgoing array is captured.
  let captured;
  const stream = streamAnthropic(model, context, {
    client: {},
    cacheRetention: "none",
    onPayload(params) {
      captured = params.messages;
      throw new Error("Classroom capture finished");
    },
  });
  const end = await stream.result();
  if (!captured)
    throw Error(end.errorMessage || "Pi did not build a Messages payload.");
  return captured;
}
if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === realpathSync(process.argv[1])
) {
  if (!process.argv[2]) throw Error("Run node tegami-pi.mjs tegami-mail.json");
  const record = JSON.parse(readFileSync(process.argv[2], "utf8"));
  if (record.format !== "tegami-1")
    throw Error("Choose a Tegami mail receipt.");
  const packet = await reference(record.run);
  console.log(
    JSON.stringify(
      {
        version,
        packet,
        review: inspect(record.run, record.packet, record.bindings),
      },
      null,
      2,
    ),
  );
}
