// Node 25 and pi-coding-agent 0.79.3. Locally scripted model stream and SQLite tool.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
const root = process.argv[2];
if (!root) throw Error("Pass the pi-coding-agent installation directory.");
async function library(name) {
  const dir = path.join(root, "node_modules", "@earendil-works", name);
  assert.equal(
    JSON.parse(readFileSync(path.join(dir, "package.json"))).version,
    "0.79.3",
  );
  return import(pathToFileURL(path.join(dir, "dist", "index.js")).href);
}
const { Agent } = await library("pi-agent-core"),
  { createAssistantMessageEventStream } = await library("pi-ai");
const cost = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
const model = {
  api: "openai-responses",
  id: "scripted-coin-helper",
  provider: "openai",
  name: "Offline coin clerk",
  input: ["text"],
  maxTokens: 128,
  contextWindow: 8192,
  reasoning: false,
  cost,
};
const note = (text) => [{ type: "text", text }];
async function visit(database, policy, mode, attempts) {
  const db = new DatabaseSync(database);
  try {
    const count = () =>
      db.prepare("select count(*) as n from coins where ticket = ?").get("K17")
        .n;
    db.exec(
      "create table if not exists coins(ticket text not null" +
        (policy === "key" ? " unique" : "") +
        ")",
    );
    let rounds = 0;
    const before = [],
      work = [];
    const tool = {
      name: "issue_coin",
      label: "Issue one coin for K17",
      description: "Issue Koko’s moon coin.",
      parameters: { type: "object", properties: {} },
      execute: async () => {
        const change = db
          .prepare(
            policy === "key"
              ? "insert into coins values (?) on conflict(ticket) do nothing"
              : "insert into coins values (?)",
          )
          .run("K17").changes;
        work.push(Number(change));
        return {
          content: note(change ? "Coin issued." : "Receipt already exists."),
          details: { issued: Number(change) },
        };
      },
    };
    const agent = new Agent({
      initialState: { systemPrompt: "Serve one guest.", model, tools: [tool] },
      toolExecution: mode,
      beforeToolCall: async () => {
        const n = count();
        before.push(n);
        if (policy === "before" && n > 0)
          return { block: true, reason: "A receipt already exists." };
      },
      afterToolCall: async () => {
        if (policy === "after" && count() > 1)
          return { content: note("Duplicate recorded."), isError: true };
      },
      streamFn: async () => {
        rounds++;
        assert(rounds <= 2);
        const reason = rounds === 1 ? "toolUse" : "stop";
        const content =
          rounds === 1
            ? Array.from({ length: attempts }, (_, i) => ({
                type: "toolCall",
                id: "wish_" + i + "|fc_" + i,
                name: "issue_coin",
                arguments: {},
              }))
            : note("Counter inspected.");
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
            cost: { ...cost, total: 0 },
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
    await agent.prompt("Issue one coin on ticket K17.");
    return {
      before,
      work,
      coins: count(),
      replies: agent.state.messages
        .filter((m) => m.role === "toolResult")
        .map((m) => ({ error: m.isError, text: m.content[0].text })),
    };
  } finally {
    db.close();
  }
}
const output = [];
const dir = mkdtempSync(path.join(tmpdir(), "kitsunebi-coins-"));
try {
  for (const policy of ["after", "before", "key"])
    for (const mode of ["sequential", "parallel"]) {
      const database = path.join(dir, policy + "-" + mode + ".db"),
        pair = await visit(database, policy, mode, 2),
        restart = await visit(database, policy, mode, 1);
      const expected =
        policy === "after"
          ? [2, 3]
          : policy === "before" && mode === "parallel"
            ? [2, 2]
            : [1, 1];
      assert.deepEqual([pair.coins, restart.coins], expected);
      assert.equal(pair.replies.length, 2);
      assert.equal(restart.replies.length, 1);
      output.push({ policy, mode, pair, restart });
    }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(JSON.stringify(output, null, 2));
