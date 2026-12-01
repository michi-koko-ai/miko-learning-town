// Real Pi extension handlers, a scripted in-process model and one in-memory food tool.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  AuthStorage,
  createAgentSession,
  DefaultResourceLoader,
  ModelRegistry,
  SessionManager,
  SettingsManager,
} from '@earendil-works/pi-coding-agent';
import { createAssistantMessageEventStream } from '@earendil-works/pi-ai';

const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'maneki-yatai-'));
const model = {
  id: 'stall-clerk',
  name: 'Scripted stall clerk',
  api: 'openai-completions',
  provider: 'yatai-local',
  baseUrl: 'http://example.invalid',
  reasoning: false,
  input: ['text'],
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
  contextWindow: 128000,
  maxTokens: 128,
};
const zero = {
  input: 0,
  output: 0,
  cacheRead: 0,
  cacheWrite: 0,
  totalTokens: 0,
  cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
};
const result = { provider: 'Pi 0.79.3', counter: {}, fold: {}, rush: {} };

function waitingPair() {
  let arrivals = 0,
    release;
  const both = new Promise((resolve) => {
    release = resolve;
  });
  return async () => {
    if (++arrivals === 2) release();
    await both;
  };
}
async function run({
  name = 'Michi',
  quantity,
  unit = 'pieces',
  capacity,
  plan,
  ledger,
  meet,
}) {
  const events = [],
    proposed = { quantity, unit },
    observed = [];
  const callId = 'plate-' + name;
  const note = (where, text) => events.push({ where, text });
  const settingsManager = SettingsManager.inMemory({
    compaction: { enabled: false },
  });
  function extension(pi) {
    function convert(e) {
      const before = e.input.quantity;
      if (e.input.unit === 'baskets') {
        e.input.quantity *= 2;
        e.input.unit = 'pieces';
      }
      note('convert', before + ' → ' + e.input.quantity + ' pieces');
    }
    function check(e) {
      const left = capacity - ledger.reduce((a, row) => a + row.count, 0);
      note(
        'gate',
        'Saw ' +
          e.input.quantity +
          ' on the ticket and ' +
          left +
          ' places free',
      );
      if (e.input.quantity > left)
        return { block: true, reason: 'Hold for a larger tray' };
    }
    for (const step of plan) {
      if (step === 'fold') pi.on('tool_call', convert);
      if (step === 'gate') pi.on('tool_call', check);
    }
    pi.on('tool_result', (e) => {
      note('result', e.content[0].text);
      if (plan.includes('paper') && e.input.quantity > capacity) {
        note('paper', 'Reprinted the slip after serving');
        return { content: [{ type: 'text', text: 'Hold for a larger tray' }] };
      }
    });
  }
  const resourceLoader = new DefaultResourceLoader({
    cwd,
    agentDir: cwd,
    settingsManager,
    noExtensions: true,
    noSkills: true,
    noPromptTemplates: true,
    noThemes: true,
    extensionFactories: [extension],
  });
  await resourceLoader.reload();
  const authStorage = AuthStorage.inMemory();
  authStorage.setRuntimeApiKey('yatai-local', 'offline-placeholder');
  const tool = {
    name: 'plate',
    label: 'Plate mochi',
    description: 'Put pretend dumplings on the shared tray.',
    parameters: {
      type: 'object',
      properties: { quantity: { type: 'integer' }, unit: { type: 'string' } },
      required: ['quantity', 'unit'],
    },
    async execute(id, input) {
      if (meet) await meet();
      // All workers share this in-process ledger. No await between the capacity check and append.
      const used = ledger.reduce((a, row) => a + row.count, 0);
      const held = plan.includes('reserve') && used + input.quantity > capacity;
      if (!held) ledger.push({ guest: name, count: input.quantity });
      const text = held
        ? 'Hold for a larger tray'
        : 'Plated ' + input.quantity + ' pieces';
      note('kitchen', text);
      return { content: [{ type: 'text', text }], details: { held } };
    },
  };
  const { session } = await createAgentSession({
    cwd,
    agentDir: cwd,
    settingsManager,
    authStorage,
    modelRegistry: ModelRegistry.inMemory(authStorage),
    model,
    resourceLoader,
    sessionManager: SessionManager.inMemory(cwd),
    noTools: 'builtin',
    tools: ['plate'],
    customTools: [tool],
  });
  session.agent.streamFn = (m, context) => {
    const receipt = context.messages.findLast(
      (e) => e.role === 'toolResult' && e.toolCallId === callId,
    );
    if (receipt) observed.push(receipt.content[0].text);
    const content = receipt
      ? [{ type: 'text', text: 'End shift' }]
      : [
          {
            type: 'toolCall',
            id: callId,
            name: 'plate',
            arguments: { ...proposed },
          },
        ];
    const message = {
      role: 'assistant',
      api: m.api,
      provider: m.provider,
      model: m.id,
      content,
      usage: zero,
      stopReason: receipt ? 'stop' : 'toolUse',
      timestamp: 0,
    };
    const stream = createAssistantMessageEventStream();
    stream.push({ type: 'done', reason: message.stopReason, message });
    stream.end();
    return stream;
  };
  try {
    await session.bindExtensions({});
    await session.prompt('Serve this guest’s order.');
    if (observed.length !== 1)
      throw new Error(
        'Expected one tool observation, saw ' + JSON.stringify(observed),
      );
    return { name, proposed, events, reply: observed[0] };
  } finally {
    session.dispose();
  }
}
async function single(quantity, unit, capacity, plan) {
  const ledger = [];
  const runResult = await run({ quantity, unit, capacity, plan, ledger });
  return { capacity, ledger, runs: [runResult] };
}
try {
  for (const kind of ['plain', 'gate', 'paper']) {
    for (const quantity of [2, 3])
      result.counter[kind + '-' + quantity] = await single(
        quantity,
        'pieces',
        2,
        [kind],
      );
  }
  for (const [order, plan] of [
    ['fold-first', ['fold', 'gate']],
    ['check-first', ['gate', 'fold']],
  ]) {
    for (const [quantity, unit] of [
      [1, 'baskets'],
      [2, 'baskets'],
      [2, 'pieces'],
    ]) {
      result.fold[order + '-' + quantity + '-' + unit] = await single(
        quantity,
        unit,
        3,
        plan,
      );
    }
  }
  for (const method of ['gate', 'reserve']) {
    const ledger = [],
      meet = waitingPair(),
      plan = method === 'reserve' ? ['gate', 'reserve'] : ['gate'];
    const runs = await Promise.all(
      ['Michi', 'Koko'].map((name) =>
        run({ name, quantity: 2, capacity: 3, plan, ledger, meet }),
      ),
    );
    result.rush[method] = { capacity: 3, ledger, runs };
  }
  console.log(JSON.stringify(result, null, 2));
} finally {
  fs.rmSync(cwd, { recursive: true, force: true });
}
