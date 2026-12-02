// Run with Node 25 and pi-coding-agent 0.79.3. The workshop scripts every model response locally.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
const pkg = process.argv[2];
if (!pkg) throw Error("Pass the installed pi-coding-agent package directory.");
async function library(name) {
  const dir = path.join(pkg, "node_modules", "@earendil-works", name);
  assert.equal(
    JSON.parse(readFileSync(path.join(dir, "package.json"))).version,
    "0.79.3",
  );
  return import(pathToFileURL(path.join(dir, "dist", "index.js")).href);
}
const { Agent } = await library("pi-agent-core"),
  { createAssistantMessageEventStream } = await library("pi-ai");
const cost = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
  model = {
    id: "sugar-clerk",
    name: "Local sugar clerk",
    api: "openai-responses",
    provider: "openai",
    input: ["text"],
    maxTokens: 128,
    contextWindow: 4096,
    reasoning: false,
    cost,
  };
async function customer(name, callTool) {
  let n = 0;
  const tool = {
    name: "claim_candy",
    label: "Claim the last sugar cat",
    description: "Try to take one candy from the shared tray.",
    parameters: { type: "object", properties: {} },
    execute: async () => ({
      content: [{ type: "text", text: await callTool(name) }],
      details: { guest: name },
    }),
  };
  const agent = new Agent({
    initialState: {
      model,
      tools: [tool],
      systemPrompt: "Use the candy tool once.",
    },
    streamFn: async () => {
      n++;
      assert(n <= 2);
      const reason = n === 1 ? "toolUse" : "stop",
        content =
          n === 1
            ? [
                {
                  type: "toolCall",
                  name: "claim_candy",
                  arguments: {},
                  id: name + "_claim|fc_1",
                },
              ]
            : [{ type: "text", text: "Receipt recorded." }];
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
  await agent.prompt("May I have a sugar cat?");
  return agent.state.messages.find((m) => m.role === "toolResult").content[0]
    .text;
}
async function show(policy, overlap, filename) {
  const base = new DatabaseSync(filename);
  base.exec(
    "create table tray(n integer not null); insert into tray values(1); create table bags(guest text primary key)",
  );
  const guests = ["Michi", "Koko"];
  let tick = 0,
    at = 0,
    unblock;
  const gate = new Promise((r) => (unblock = r)),
    ops = [];
  async function claim(guest) {
    const conn = new DatabaseSync(filename);
    try {
      const op = {
        id: guest,
        client: guests.indexOf(guest),
        kind: "claim",
        call: ++tick,
      };
      ops.push(op);
      const initial = conn.prepare("select n from tray").get().n;
      if (overlap) {
        if (++at === 2) unblock();
        await gate;
      }
      let won;
      if (policy === "split") {
        won = initial > 0;
        if (won) conn.prepare("update tray set n=?").run(initial - 1);
      } else
        won =
          conn.prepare("update tray set n=n-1 where n>0").run().changes === 1;
      if (won) conn.prepare("insert into bags values(?)").run(guest);
      op.out = won ? "bag" : "empty";
      op.end = ++tick;
      return op.out;
    } finally {
      conn.close();
    }
  }
  try {
    const replies = overlap
      ? await Promise.all(guests.map((name) => customer(name, claim)))
      : [await customer("Michi", claim), await customer("Koko", claim)];
    const call = ++tick,
      stock = base.prepare("select n from tray").get().n;
    ops.push({
      id: "Clerk",
      client: 2,
      kind: "read",
      call,
      out: String(stock),
      end: ++tick,
    });
    const bags = base
      .prepare("select guest from bags order by guest")
      .all()
      .map((x) => x.guest);
    assert.equal(bags.length, policy === "split" && overlap ? 2 : 1);
    assert.equal(stock, 0);
    assert.deepEqual(
      replies,
      guests.map((g) => ops.find((op) => op.id === g).out),
    );
    return {
      id: policy + "-" + (overlap ? "overlap" : "serial"),
      label:
        (policy === "split" ? "Separate read and write" : "Guarded update") +
        (overlap ? " · overlapping cats" : " · one cat at a time"),
      start: 1,
      expected: bags.length === 1,
      ops,
      bags,
    };
  } finally {
    base.close();
  }
}
const dir = mkdtempSync(path.join(tmpdir(), "katanuki-"));
try {
  const rows = [];
  for (const p of ["split", "guarded"])
    for (const o of [false, true])
      rows.push(await show(p, o, path.join(dir, p + "-" + o + ".db")));
  console.log(JSON.stringify(rows, null, 2));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
