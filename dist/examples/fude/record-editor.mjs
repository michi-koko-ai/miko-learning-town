import {
  agent,
  client,
  methods,
  PROTOCOL_VERSION,
} from "@agentclientprotocol/sdk";
import { mkdtemp, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

// The agent policy is scripted. The read callback, session and notifications use the SDK.
const folder = await mkdtemp(join(tmpdir(), "koko-fude-proof-"));
const file = join(folder, "parade.txt");
const archived = "Lantern parade meets at Willow Bridge",
  draft = "Lantern parade meets at Koi Pond",
  revised = "Lantern parade meets at Moon Garden";
await writeFile(file, archived);
async function caseRun({
  label,
  requested,
  advertise,
  save = false,
  editAfter = false,
}) {
  let visible = draft,
    cap,
    updates = [],
    observations = [];
  const wire = [];
  await writeFile(file, save ? draft : archived);
  const worker = agent({ name: "michi" }),
    editor = client({ name: "koko" });
  worker.onRequest(methods.agent.initialize, ({ params }) => {
    cap = params.clientCapabilities?.fs?.readTextFile === true;
    return {
      protocolVersion: PROTOCOL_VERSION,
      agentCapabilities: {},
      authMethods: [],
    };
  });
  worker.onRequest(methods.agent.session.new, () => ({
    sessionId: "parade-invitation",
  }));
  editor.onRequest(methods.client.fs.readTextFile, ({ params }) => {
    assert.equal(params.path, file);
    assert.equal(params.sessionId, "parade-invitation");
    assert.ok(cap);
    observations.push({ source: "editor", content: visible });
    return { content: visible };
  });
  editor.onNotification(methods.client.session.update, ({ params }) =>
    updates.push(params.update.content.text),
  );
  worker.onRequest(
    methods.agent.session.prompt,
    async ({ client: peer, params }) => {
      let output;
      const prompt = params.prompt[0];
      assert.equal(prompt.type, "text");
      assert.ok(
        ["Read the saved invitation.", "Read the draft invitation."].includes(
          prompt.text,
        ),
      );
      if (prompt.text === "Read the saved invitation.") {
        output = await readFile(file, "utf8");
        observations.push({ source: "disk", content: output });
      } else if (cap) {
        output = (
          await peer.request(methods.client.fs.readTextFile, {
            sessionId: params.sessionId,
            path: file,
          })
        ).content;
      } else output = "Please share the open draft.";
      await peer.notify(methods.client.session.update, {
        sessionId: params.sessionId,
        update: {
          sessionUpdate: "agent_message_chunk",
          content: { type: "text", text: output },
        },
      });
      return { stopReason: "end_turn" };
    },
  );
  // Tap the two message streams before the receiving endpoint handles each object.
  function channel(from) {
    return new TransformStream({
      transform(message, controller) {
        const view = structuredClone(message);
        if (view.method === "session/new") view.params.cwd = "/festival";
        if (view.method === "fs/read_text_file")
          view.params.path = "/festival/parade.txt";
        wire.push({ from, message: view });
        controller.enqueue(message);
      },
    });
  }
  const fromEditor = channel("editor");
  const fromAgent = channel("agent");
  const connection = worker.connect({
    readable: fromEditor.readable,
    writable: fromAgent.writable,
  });
  try {
    await editor.connectWith(
      { readable: fromAgent.readable, writable: fromEditor.writable },
      async (peer) => {
        await peer.request(methods.agent.initialize, {
          protocolVersion: PROTOCOL_VERSION,
          clientCapabilities: { fs: { readTextFile: advertise } },
        });
        const { sessionId } = await peer.request(methods.agent.session.new, {
          cwd: folder,
          mcpServers: [],
        });
        const ask = () =>
          peer.request(methods.agent.session.prompt, {
            sessionId,
            prompt: [
              { type: "text", text: "Read the " + requested + " invitation." },
            ],
          });
        await ask();
        if (editAfter) {
          visible = revised;
          await ask();
        }
      },
    );
  } finally {
    connection.close();
  }
  return { label, requested, advertise, observations, updates, wire };
}
const runs = [];
for (const [label, requested, advertise, save, editAfter] of [
  ["open draft", "draft", true, false, false],
  ["saved edition", "saved", true, false, false],
  ["no editor read", "draft", false, false, false],
  ["after saving", "saved", false, true, false],
  ["editor changed", "draft", true, false, true],
])
  runs.push(await caseRun({ label, requested, advertise, save, editAfter }));
assert.deepEqual(
  runs.map((r) => r.updates),
  [
    [draft],
    [archived],
    ["Please share the open draft."],
    [draft],
    [draft, revised],
  ],
);
assert.equal(runs[2].observations.length, 0);
console.log(JSON.stringify(runs, null, 2));
