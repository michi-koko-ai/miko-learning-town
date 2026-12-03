// Run with Node 22+ and the directory containing the pinned node_modules.
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [installRoot, output] = process.argv.slice(2);
if (!installRoot || !output)
  throw new Error("Usage: node record-pi.mjs INSTALL_DIRECTORY OUTPUT.json");
async function installed(name) {
  const dir = path.resolve(
    installRoot,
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
const { Agent } = await installed("pi-agent-core");
await installed("pi-ai");
const guests = {
  K: { name: "Koko", shelf: "ribbon-17", mittens: "plum wool" },
  M: { name: "Michi", shelf: "ribbon-42", mittens: "sesame cotton" },
};
const schedules = ["KkMm", "KMkm", "KMmk", "MmKk", "MKkm", "MKmk"];
const instructions = "Help the guest find their mittens.";
const question = "Which mittens are mine?";
const cost = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

function send(reply, delta, finish) {
  const chunk = (d, why) => ({
    id: "chat-local",
    object: "chat.completion.chunk",
    created: 0,
    model: "offline-parlor",
    choices: [{ index: 0, delta: d, finish_reason: why }],
  });
  reply.writeHead(200, { "Content-Type": "text/event-stream" });
  for (const frame of [
    chunk({ role: "assistant", ...delta }, null),
    chunk({}, finish),
  ])
    reply.write("data: " + JSON.stringify(frame) + "\n\n");
  reply.end("data: [DONE]\n\n");
}

async function shift(schedule, binding) {
  const desks = {},
    events = [];
  let currentTag;
  const server = http.createServer(async (req, res) => {
    try {
      const key = req.url.split("/")[1];
      assert.ok(desks[key]);
      assert.equal(req.method, "POST");
      assert.ok(req.url.endsWith("/chat/completions"));
      const parts = [];
      for await (const part of req) parts.push(part);
      const body = JSON.parse(Buffer.concat(parts));
      const desk = desks[key];
      desk.requests.push(body);
      if (desk.requests.length === 1) {
        desk.release = () =>
          send(
            res,
            {
              tool_calls: [
                {
                  index: 0,
                  id: "drawer-call",
                  type: "function",
                  function: {
                    name: "read_drawer",
                    arguments: '{"compartment":"mittens"}',
                  },
                },
              ],
            },
            "tool_calls",
          );
        desk.arrived.resolve();
      } else {
        assert.equal(desk.requests.length, 2);
        const result = body.messages.find((m) => m.role === "tool").content;
        assert.equal(result, desk.read.value);
        send(res, { content: result }, "stop");
      }
    } catch (error) {
      res.writeHead(500);
      res.end(error.message);
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    for (const move of schedule) {
      const key = move.toUpperCase();
      const guest = guests[key];
      if (move === key) {
        currentTag = guest;
        const desk = (desks[key] = {
          arrived: Promise.withResolvers(),
          requests: [],
        });
        const tool = {
          name: "read_drawer",
          label: "Read a mitten drawer",
          description:
            "Read the requested compartment on the guest's assigned shelf.",
          parameters: {
            type: "object",
            properties: { compartment: { type: "string", enum: ["mittens"] } },
            required: ["compartment"],
            additionalProperties: false,
          },
          async execute(_id, args) {
            const tag = binding === "per-order" ? guest : currentTag;
            assert.equal(args.compartment, "mittens");
            desk.read = {
              guest: tag.name,
              shelf: tag.shelf,
              value: tag.mittens,
            };
            return {
              content: [{ type: "text", text: tag.mittens }],
              details: { shelf: tag.shelf, guest: tag.name },
            };
          },
        };
        const model = {
          id: "offline-parlor",
          name: "Mitten clerk",
          api: "openai-completions",
          provider: "offline",
          baseUrl:
            "http://127.0.0.1:" + server.address().port + "/" + key + "/v1",
          reasoning: false,
          input: ["text"],
          cost,
          contextWindow: 8192,
          maxTokens: 128,
        };
        desk.agent = new Agent({
          initialState: { model, tools: [tool], systemPrompt: instructions },
          getApiKey: async () => "offline-fixture",
        });
        desk.done = desk.agent.prompt(question);
        // A configuration or adapter failure should surface at the admission that failed.
        await Promise.race([
          desk.arrived.promise,
          desk.done.then(() => {
            if (!desk.release)
              throw Error(
                "No first request: " +
                  JSON.stringify(desk.agent.state.messages.at(-1)),
              );
          }),
        ]);
        events.push({
          move,
          guest: guest.name,
          kind: "admit",
          badge: guest.shelf,
        });
      } else {
        const desk = desks[key];
        desk.release();
        await desk.done;
        await desk.agent.waitForIdle();
        const result = desk.agent.state.messages.find(
          (m) => m.role === "toolResult",
        );
        assert.equal(result.details.shelf, desk.read.shelf);
        assert.equal(desk.requests.length, 2);
        assert.deepEqual(
          Object.keys(desk.requests[0].tools[0].function.parameters.properties),
          ["compartment"],
        );
        for (const body of desk.requests)
          assert.doesNotMatch(
            JSON.stringify(body),
            /ribbon-17|ribbon-42|Koko|Michi/,
          );
        const answer = desk.agent.state.messages.at(-1).content[0].text;
        assert.equal(answer, desk.read.value);
        events.push({
          move,
          kind: "serve",
          guest: guest.name,
          read: desk.read,
          eventResult: {
            toolCallId: result.toolCallId,
            content: result.content,
            details: result.details,
          },
          answer,
          correct: answer === guest.mittens,
        });
      }
    }
    assert.deepEqual(desks.K.requests[0], desks.M.requests[0]);
    return {
      schedule,
      binding,
      events,
      delivered: events.filter((e) => e.correct).length,
      wire: { K: desks.K.requests, M: desks.M.requests },
    };
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}
const shifts = [];
for (const schedule of schedules)
  for (const binding of ["desk-board", "per-order"]) {
    const recorded = await shift(schedule, binding);
    const expected =
      binding === "per-order" || ["KkMm", "MmKk"].includes(schedule) ? 2 : 1;
    assert.equal(recorded.delivered, expected);
    shifts.push(recorded);
  }
fs.writeFileSync(
  output,
  JSON.stringify(
    { pi_agent_core: "0.79.3", pi_ai: "0.79.3", guests, shifts },
    null,
    2,
  ) + "\n",
);
console.log(
  "Twelve scheduled shifts, 24 Pi agents, 48 provider request bodies. Bound tags delivered 12/12 pairs of mittens; shared board delivered 8/12.",
);
