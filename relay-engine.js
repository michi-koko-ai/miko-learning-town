/* A bounded local reader. Model decisions are scripted; time is a classroom cost model. */
const OrchardRelay = (() => {
  const crews = ['workflow', 'solo', 'team'];
  function server(world, request) {
    const failure = (code, message) => ({
      jsonrpc: '2.0',
      id: request?.id ?? null,
      error: { code, message },
    });
    if (
      request?.jsonrpc !== '2.0' ||
      typeof request.id !== 'string' ||
      typeof request.method !== 'string'
    )
      return failure(-32600, 'Invalid request');
    if (request.method !== 'orchard.read') return failure(-32601, 'Method not found');
    if (typeof request.params?.at !== 'string') return failure(-32602, 'Expected a notice address');
    const at = request.params.at;
    if (!Object.hasOwn(world, at)) return failure(-32001, 'Notice missing');
    return { jsonrpc: '2.0', id: request.id, result: { at, ...world[at] } };
  }
  function begin(manifest, crew, width, id, slots = 4) {
    if (
      !crews.includes(crew) ||
      !Number.isInteger(width) ||
      width < 1 ||
      width > 8 ||
      !Number.isInteger(slots) ||
      slots < 1 ||
      slots > 32 ||
      !id ||
      !Array.isArray(manifest) ||
      !manifest.length ||
      manifest.length > 16
    )
      throw Error('Invalid relay setup.');
    if (
      !manifest.every((x) => typeof x.lane === 'string' && typeof x.start === 'string') ||
      new Set(manifest.map((x) => x.lane)).size !== manifest.length
    )
      throw Error('Each lane needs its own name and start address.');
    const owners =
      crew === 'team'
        ? ['Michi', 'Koko'].slice(0, manifest.length)
        : [crew === 'solo' ? 'Michi' : 'Clockwork'];
    const s = {
      id,
      crew,
      width,
      slots,
      phase: 'ready',
      lanes: manifest.map((x) => x.lane),
      queues: owners.map((owner) => ({ owner, jobs: [] })),
      ticks: 0,
      turns: 0,
      calls: 0,
      pending: [],
      mail: [],
      received: [],
      evidence: [],
      spans: [],
      log: [],
    };
    manifest.forEach((x, i) =>
      s.queues[i % owners.length].jobs.push({ lane: x.lane, at: x.start }),
    );
    if (crew === 'team') {
      s.spans.push({ owner: 'Lead', kind: 'dispatch', from: 0, to: 1 });
      s.turns++;
      s.ticks++;
    }
    return s;
  }
  function finishWave(s) {
    if (s.pending.length) return;
    if (s.queues.some((q) => q.jobs.length)) {
      s.phase = 'ready';
      return;
    }
    if (s.crew === 'team') {
      s.spans.push({ owner: 'Lead', kind: 'join', from: s.ticks, to: s.ticks + 1 });
      s.ticks++;
      s.turns++;
    }
    s.phase = 'done';
  }
  function issue(s, world) {
    if (s.phase !== 'ready') throw Error('This wave is waiting for its existing replies.');
    const start = s.ticks,
      decide = s.crew === 'workflow' ? 0 : 1;
    const add = [];
    for (const q of s.queues) {
      if (!q.jobs.length) continue;
      if (decide) {
        s.turns++;
        s.spans.push({ owner: q.owner, kind: 'choose', from: start, to: start + 1 });
      }
      for (const job of q.jobs.splice(0, s.width)) {
        const msg = {
          jsonrpc: '2.0',
          id: s.id + '/' + ++s.calls,
          method: 'orchard.read',
          params: { at: job.at },
        };
        s.pending.push({ ...job, owner: q.owner, request: msg });
        const packet = JSON.parse(JSON.stringify(msg));
        const toolStart = start + decide + 2 * Math.floor(add.length / s.slots);
        add.push(JSON.parse(JSON.stringify(server(world, packet))));
        s.spans.push({
          owner: q.owner,
          kind: job.at,
          from: toolStart,
          to: toolStart + 2,
        });
      }
    }
    s.ticks += decide + 2 * Math.ceil(add.length / s.slots);
    // Transit can reorder replies. A saved mailbox holds these already-executed reads.
    s.mail.push(...add.reverse());
    s.phase = 'mail';
  }
  function receive(s, reply) {
    if (reply?.jsonrpc !== '2.0' || typeof reply.id !== 'string') return 'invalid';
    if (s.received.includes(reply.id)) return 'duplicate';
    const i = s.pending.findIndex((p) => p.request.id === reply.id);
    if (i < 0) return 'unknown';
    const p = s.pending[i],
      r = reply.result;
    const hasNext = typeof r?.next === 'string',
      hasSeal = typeof r?.seal === 'string';
    if (
      reply.error
        ? r !== undefined ||
          typeof reply.error.code !== 'number' ||
          typeof reply.error.message !== 'string'
        : !r || r.at !== p.at || hasNext === hasSeal
    )
      return 'invalid';
    s.pending.splice(i, 1);
    s.mail = s.mail.filter((m) => m.id !== reply.id);
    s.received.push(reply.id);
    s.log.push({ owner: p.owner, lane: p.lane, request: p.request, reply });
    if (hasSeal) s.evidence.push({ lane: p.lane, at: p.at, seal: r.seal, id: reply.id });
    if (hasNext && s.crew !== 'workflow')
      s.queues.find((q) => q.owner === p.owner).jobs.push({ lane: p.lane, at: r.next });
    finishWave(s);
    return 'applied';
  }
  function step(s, world) {
    if (s.phase === 'ready') issue(s, world);
    else if (s.phase === 'mail') {
      if (receive(s, s.mail[0]) !== 'applied')
        throw Error('Saved mailbox cannot satisfy the pending request.');
    }
    return s;
  }
  function finish(s, world) {
    for (let n = 0; s.phase !== 'done' && n < 500; n++) step(s, world);
    if (s.phase !== 'done')
      throw Error('The route exceeded its bounded run. Check for an unending redirect.');
    return s;
  }
  function score(s, expected, contract) {
    const complete =
      s.evidence.length === expected.length &&
      expected.every((x) =>
        s.evidence.some((y) => x.lane === y.lane && x.at === y.at && x.seal === y.seal),
      );
    const meets = {
      evidence: complete,
      deadline: s.ticks <= contract.deadline,
      tools: s.calls <= contract.tools,
      turns: s.turns <= contract.turns,
    };
    return {
      pass: s.phase === 'done' && Object.values(meets).every(Boolean),
      meets,
      signs: s.evidence.length,
      ticks: s.ticks,
      calls: s.calls,
      turns: s.turns,
    };
  }
  function checkpoint(s) {
    return JSON.stringify({ version: 1, state: s });
  }
  function restore(raw, runId) {
    const { version, state: s } = JSON.parse(raw);
    if (
      version !== 1 ||
      s?.id !== runId ||
      !crews.includes(s.crew) ||
      !['ready', 'mail', 'done'].includes(s.phase) ||
      !Array.isArray(s.mail) ||
      !Array.isArray(s.pending) ||
      !Array.isArray(s.received) ||
      s.calls !== s.pending.length + s.received.length ||
      s.pending.length !== s.mail.length ||
      new Set([...s.received, ...s.pending.map((x) => x.request.id)]).size !== s.calls ||
      !s.pending.every((p) => s.mail.some((m) => m.id === p.request.id)) ||
      (s.phase === 'mail') !== Boolean(s.pending.length)
    )
      throw Error('This checkpoint does not belong to the active relay or is incomplete.');
    return s;
  }
  return { crews, server, begin, issue, receive, step, finish, score, checkpoint, restore };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = OrchardRelay;
