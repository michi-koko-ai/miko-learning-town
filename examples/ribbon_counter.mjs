// Node 22+, Pi agent-core and pi-ai 0.79.3, Codex CLI 0.160.0.
// npm install @earendil-works/pi-agent-core@0.79.3 @earendil-works/pi-ai@0.79.3
// Run: node ribbon_counter.mjs > ribbon-runs.json
// An optional first argument identifies an existing npm project containing the packages.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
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
  provider: "ribbon-local",
  baseUrl: "http://example.invalid",
  reasoning: false,
  input: ["text"],
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
  contextWindow: 8192,
  maxTokens: 128,
};
const note = "Order amended. Read the new slip before dispatch.";
const empty = { type: "object", properties: {}, required: [] };
const textOf = (m) =>
  typeof m.content === "string"
    ? m.content
    : m.content?.find((c) => c.type === "text")?.text;
async function night(layout, queue, gate, timing) {
  const events = [],
    ledger = [],
    decisions = [];
  let slip = { rev: 1, desk: "Willow" },
    queued = false,
    seq = 0,
    agent;
  const log = (kind, detail) => events.push({ kind, detail });
  function ring() {
    if (queued) return;
    queued = true;
    slip = { rev: 2, desk: "Maple" };
    agent[queue === "steer" ? "steer" : "followUp"]({
      role: "user",
      content: note,
      timestamp: 1,
    });
    log("queued", queue + " · register now Maple r2");
  }
  const observation = (data) => ({
    content: [{ type: "text", text: JSON.stringify(data) }],
    details: data,
  });
  const tools = [
    {
      name: "read_slip",
      label: "Read the slip",
      description: "Read the current ticket.",
      parameters: empty,
      async execute() {
        const taken = { ...slip };
        log("read", taken.desk + " r" + taken.rev);
        if (timing === "reading") ring();
        return observation(taken);
      },
    },
    {
      name: "dispatch",
      label: "Dispatch lunch",
      description: "Send one parcel to the ticket desk.",
      parameters: {
        type: "object",
        properties: { rev: { type: "integer" }, desk: { type: "string" } },
        required: ["rev", "desk"],
      },
      async execute(_, args) {
        if (
          gate === "checked" &&
          (args.rev !== slip.rev || args.desk !== slip.desk)
        ) {
          log("rejected", "Request r" + args.rev + " · register r" + slip.rev);
          return observation({ status: "stale" });
        }
        const row = {
          receipt: "R" + (ledger.length + 1),
          desk: args.desk,
          rev: args.rev,
        };
        ledger.push(row);
        log("receipt", row.receipt + " · " + row.desk + " r" + row.rev);
        if (timing === "dispatched") ring();
        return observation({ status: "sent", ...row });
      },
    },
  ];
  const call = (name, args = {}) => ({
    type: "toolCall",
    id: "call-" + ++seq,
    name,
    arguments: args,
  });
  function streamFn(_, context) {
    const msgs = context.messages;
    const results = msgs.filter((m) => m.role === "toolResult");
    const receipt = results
      .map((m) => JSON.parse(textOf(m)))
      .find((r) => r.status === "sent");
    const last = results.at(-1),
      lastResult = last ? JSON.parse(textOf(last)) : null;
    const noteAt = msgs.findLastIndex(
      (m) => m.role === "user" && textOf(m) === note,
    );
    const readAt = msgs.findLastIndex(
      (m) => m.role === "toolResult" && m.toolName === "read_slip",
    );
    let content;
    if (decisions.length > 9)
      throw Error("Teaching policy exceeded its turn budget.");
    if (receipt) {
      content = [
        {
          type: "text",
          text:
            noteAt >= 0
              ? "Inspect the existing receipt before any correction."
              : "Delivery recorded.",
        },
      ];
    } else if (!last) {
      content = [call("read_slip")];
      if (layout === "batch")
        content.push(call("dispatch", { desk: "Willow", rev: 1 }));
    } else if (noteAt > readAt || lastResult?.status === "stale")
      content = [call("read_slip")];
    else
      content = [
        call("dispatch", { desk: lastResult.desk, rev: lastResult.rev }),
      ];
    const proposal = content.map((c) => c.name ?? "reply").join(" + ");
    decisions.push({
      turn: decisions.length + 1,
      sawNote: noteAt >= 0,
      proposal,
    });
    log(
      "model",
      proposal + (noteAt >= 0 ? " · saw correction" : " · original request"),
    );
    const reason = content[0].type === "toolCall" ? "toolUse" : "stop";
    const msg = {
      role: "assistant",
      content,
      api: model.api,
      provider: model.provider,
      model: model.id,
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
    const stream = createAssistantMessageEventStream();
    stream.push({ type: "done", reason, message: msg });
    stream.end();
    return stream;
  }
  agent = new Agent({
    initialState: { model, systemPrompt: "Deliver one lunch.", tools },
    streamFn,
    toolExecution: "sequential",
  });
  agent.subscribe((e) => {
    if (
      e.type === "message_start" &&
      e.message.role === "user" &&
      textOf(e.message) === note
    )
      log("injected", "Correction entered the transcript.");
    if (e.type === "turn_end")
      log(
        "turn_end",
        "Closed a turn with " + e.toolResults.length + " tool result(s).",
      );
  });
  await agent.prompt("Deliver one lunch. Cached slip is Willow r1.");
  if (
    agent.state.errorMessage ||
    ledger.length !== 1 ||
    !events.some((e) => e.kind === "injected")
  )
    throw Error(
      "Missing successful native run: " +
        (agent.state.errorMessage ?? "incomplete receipt"),
    );
  return { layout, queue, gate, timing, events, decisions, ledger };
}
const runs = [];
for (const layout of ["split", "batch"])
  for (const queue of ["steer", "follow"])
    for (const gate of ["plain", "checked"])
      for (const timing of ["reading", "dispatched"])
        runs.push(await night(layout, queue, gate, timing));
const codex = execFileSync("codex", ["--version"], {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "ignore"],
}).trim();
if (codex !== "codex-cli 0.160.0")
  throw Error("Use Codex CLI 0.160.0 to reproduce the schema.");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ribbon-schema-"));
let contracts;
try {
  execFileSync("codex", ["app-server", "generate-json-schema", "--out", dir], {
    stdio: "ignore",
  });
  contracts = Object.fromEntries(
    ["Steer", "Interrupt"].map((name) => {
      const schema = JSON.parse(
        fs.readFileSync(
          path.join(dir, "v2", "Turn" + name + "Params.json"),
          "utf8",
        ),
      );
      return [
        "turn/" + name.toLowerCase(),
        { required: schema.required, fields: Object.keys(schema.properties) },
      ];
    }),
  );
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
process.stdout.write(
  JSON.stringify({ pi: version, codex, contracts, runs }, null, 2) + "\n",
);
