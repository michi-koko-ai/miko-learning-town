// The same authored policy runs in a browser or Node worker. No model API is called.
export function fold(stalls, ledgers, design, evidence) {
  const missing = [],
    halls = [];
  let total = 0;
  for (const stall of stalls) {
    const reply = ledgers.get(stall);
    if (!reply.ok) {
      missing.push(stall);
      continue;
    }
    const matching = reply.value.filter((row) => row.design === design);
    const units = matching.reduce((n, row) => n + row.count, 0);
    total += units;
    if (evidence === 'slips') halls.push({ stall, units, slips: matching.map((row) => row.slip) });
  }
  return {
    status: missing.length ? 'partial' : 'complete',
    total,
    missing,
    ...(evidence === 'slips' ? { halls } : {}),
  };
}

export async function dispatch(config, read, turn, emit) {
  const { route, retry, evidence, design } = config;
  const program = route === 'program';
  turn(program ? 'Send one counting program' : 'Ask for the stall map');
  const map = await read('map', {});
  if (!map.ok) throw Error('The stall map did not open.');
  const stalls = map.value;
  const ledgers = new Map();
  async function fetchHall(stall) {
    const reply = await read('ledger', { stall });
    ledgers.set(stall, reply);
  }
  async function fetchGroup(group, isRetry) {
    if (route === 'sequence') {
      for (const stall of group) {
        turn((isRetry ? 'Retry ' : 'Read ') + stall);
        await fetchHall(stall);
      }
    } else {
      if (!program) turn(isRetry ? 'Request another batch' : 'Request all ledgers in one batch');
      await Promise.all(group.map(fetchHall));
    }
  }
  await fetchGroup(stalls, false);
  const missing = stalls.filter((stall) => !ledgers.get(stall).ok);
  if (missing.length && retry !== 'none') {
    await fetchGroup(retry === 'missing' ? missing : stalls, true);
  }
  const report = fold(stalls, ledgers, design, evidence);
  if (program) emit(report);
  turn('Give the keeper the final tally');
  return report;
}

async function serve(post, listen) {
  let nextId = 0;
  const pending = new Map();
  function read(name, args) {
    const id = ++nextId;
    return new Promise((resolve) => {
      pending.set(id, resolve);
      post({ type: 'call', id, name, args });
    });
  }
  listen(async (event) => {
    if (event.type === 'reply') {
      const deliver = pending.get(event.id);
      if (deliver) {
        pending.delete(event.id);
        deliver(event.result);
      }
      return;
    }
    if (event.type !== 'run') return;
    try {
      const report = await dispatch(
        event.config,
        read,
        (label) => post({ type: 'turn', label }),
        (value) => post({ type: 'program-output', value }),
      );
      post({ type: 'done', report });
    } catch (error) {
      post({ type: 'failed', message: error.message });
    }
  });
}
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  serve(
    (value) => globalThis.postMessage(value),
    (handler) => globalThis.addEventListener('message', (e) => handler(e.data)),
  );
} else if (typeof process !== 'undefined' && process.versions?.node) {
  const { parentPort } = await import('node:worker_threads');
  if (parentPort)
    serve(
      (value) => parentPort.postMessage(value),
      (handler) => parentPort.on('message', handler),
    );
}
