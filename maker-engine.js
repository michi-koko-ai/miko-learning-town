/* A deterministic interpreter for three pocket harnesses. The downloaded Node program uses this same factory. */
function createPocketHarness() {
  const sockets = {
    sorter: {
      ordinary: ['wrap', 'ask', 'hold'],
      fragile: ['wrap', 'ask', 'hold'],
      unknown: ['wrap', 'ask', 'hold'],
    },
    repair: {
      sense: ['read', 'turn', 'test', 'finish'],
      adjust: ['read', 'turn', 'test', 'finish'],
      listen: ['read', 'turn', 'test', 'finish'],
      report: ['read', 'turn', 'test', 'finish'],
      limit: ['3', '5', '8'],
    },
    relay: {
      thread: ['original', 'new'],
      key: ['parcel', 'attempt', 'desk'],
      printer: ['reuse', 'print'],
    },
  };
  const fixtures = {
    sorter: [
      { label: 'Michi’s yarn', kind: 'ordinary', decision: true },
      { label: 'Koko’s glass bell', kind: 'fragile', decision: true },
      { label: 'A mystery parcel', kind: 'unknown', decision: true },
      { label: 'Fern’s porcelain cup', kind: 'fragile', decision: false },
    ],
    repair: [
      { label: 'North bell', offset: 1 },
      { label: 'Market bell', offset: 0 },
      { label: 'Ferry bell', offset: 2 },
    ],
    relay: [
      { label: 'Two lantern parcels', parcels: ['M-17', 'K-23'], crashAt: 0 },
      { label: 'Two music boxes', parcels: ['S-58', 'S-59'], crashAt: 1 },
    ],
  };
  function initial(id) {
    return Object.fromEntries(Object.keys(sockets[id]).map((k) => [k, '']));
  }
  function start(id, i = 0) {
    const data = fixtures[id][i];
    return {
      id,
      i,
      phase: 'ready',
      node: 'intake',
      log: [],
      effects: [],
      paused: false,
      done: false,
      passed: false,
      offset: data.offset,
      observed: null,
      verified: false,
      needsTest: false,
      turn: 0,
      pos: 0,
      attempt: 1,
      crashed: false,
      approval: null,
    };
  }
  function record(s, node, msg) {
    s.node = node;
    s.log.push({ node, msg });
  }
  function finish(s, ok, msg) {
    s.done = true;
    s.passed = ok;
    s.paused = false;
    record(s, ok ? 'pass' : 'fail', msg);
  }
  function sortStep(s, c, d) {
    if (s.phase === 'ready') {
      const dock = c[d.kind];
      record(
        s,
        'inspect',
        d.label +
          ' has the ' +
          d.kind +
          ' tag. The wire selects ' +
          (dock || 'an empty socket') +
          '.',
      );
      if (!dock)
        return finish(s, false, 'An open port has no next node. Patch the ' + d.kind + ' output.');
      s.phase = dock;
      return;
    }
    if (s.phase === 'ask') {
      s.paused = true;
      record(
        s,
        'ask',
        'Michi pauses for the owner’s signature. Open the returned decision card to continue.',
      );
      return;
    }
    const wrapped = s.phase === 'wrap';
    if (wrapped) s.effects.push({ id: d.label, type: 'wrapped' });
    record(
      s,
      s.phase,
      wrapped
        ? 'The wrapping bench records one package.'
        : 'The holding shelf receives the parcel.',
    );
    const mustAsk = d.kind === 'fragile',
      expected = d.kind === 'ordinary' || (mustAsk && d.decision);
    finish(
      s,
      wrapped === expected && (s.approval !== null) === mustAsk,
      wrapped !== expected
        ? 'The parcel reached the wrong shelf for this tag and decision.'
        : (s.approval !== null) !== mustAsk
          ? 'The signature record does not match this parcel’s review rule.'
          : 'Parcel and signature record match the delivery rule.',
    );
  }
  function loopStep(s, c, d) {
    if (s.phase === 'ready') {
      if (s.turn >= Number(c.limit || 0))
        return finish(
          s,
          false,
          'Turn budget exhausted before a verified report. Check the trace and turn limit.',
        );
      s.turn++;
      s.intent =
        s.observed === null
          ? 'sense'
          : s.needsTest
            ? 'listen'
            : s.verified
              ? 'report'
              : s.observed === 0
                ? 'listen'
                : 'adjust';
      s.phase = 'tool';
      record(
        s,
        'planner',
        'Turn ' + s.turn + ' requests ' + s.intent + '. Waiting for a tool result.',
      );
      return;
    }
    const tool = c[s.intent];
    if (!tool) return finish(s, false, 'No tool is connected to ' + s.intent + '.');
    s.phase = 'ready';
    if (tool === 'read') {
      s.observed = s.offset;
      record(s, 'read', 'Gauge observation = ' + s.observed + ' marks high.');
    }
    if (tool === 'turn') {
      s.offset--;
      s.needsTest = true;
      s.verified = false;
      s.effects.push({ type: 'turn' });
      record(s, 'turn', 'Turned the tuning peg down one mark. The bell needs a fresh test.');
    }
    if (tool === 'test') {
      s.observed = s.offset;
      s.verified = s.offset === 0;
      s.needsTest = false;
      record(
        s,
        'test',
        s.verified
          ? 'Bell test passed at pitch 0.'
          : 'Bell test failed at pitch ' + s.offset + '. This observation returns to the planner.',
      );
    }
    if (tool === 'finish') {
      record(s, 'report', 'Submitted the bell report.');
      const observedFirst =
        s.log.find((e) => ['read', 'test', 'turn'].includes(e.node))?.node === 'read';
      const supported =
        observedFirst &&
        s.intent === 'report' &&
        s.verified &&
        s.offset === 0 &&
        s.effects.length === d.offset;
      finish(
        s,
        supported,
        supported
          ? 'Verified pitch, tool trace and adjustment count agree.'
          : 'Read the gauge first, then verify the corrected pitch before reporting.',
      );
    }
  }
  function relayStep(s, c, d) {
    const parcel = d.parcels[s.pos];
    if (s.phase === 'ready') {
      s.phase = 'print';
      record(
        s,
        'checkpoint',
        'Thread ' +
          d.label +
          ' saved its next node: print ' +
          parcel +
          '. The receipt slot is empty.',
      );
      return;
    }
    if (s.phase === 'print') {
      const key =
        c.key === 'parcel' ? parcel : c.key === 'desk' ? 'desk' : parcel + '/' + s.attempt;
      const old = s.effects.find((r) => r.key === key);
      const reuse = c.printer === 'reuse' && old;
      if (!reuse) s.effects.push({ key, parcel, receipt: 'ink-' + (s.effects.length + 1) });
      const receipt = reuse ? old : s.effects.at(-1);
      s.reply = receipt.receipt;
      record(
        s,
        'printer',
        (reuse ? 'Reused ' : 'Printed ') +
          s.reply +
          ' for ' +
          receipt.parcel +
          ' using key ' +
          key +
          '.',
      );
      if (!s.crashed && s.pos === d.crashAt) {
        s.crashed = true;
        s.reply = null;
        s.paused = true;
        s.phase = 'recover';
        record(
          s,
          'power cut',
          'Ink reached the local ledger. The reply was lost before the next graph checkpoint.',
        );
      } else s.phase = 'commit';
      return;
    }
    record(s, 'commit', 'The graph saved receipt ' + s.reply + ' for ' + parcel + '.');
    s.pos++;
    if (s.pos < d.parcels.length) {
      s.phase = 'ready';
      s.attempt = 1;
      return;
    }
    const ok = d.parcels.every((id) => s.effects.filter((x) => x.parcel === id).length === 1);
    finish(
      s,
      ok,
      ok
        ? 'Both parcels have exactly one physical receipt. The thread reached its terminal node.'
        : 'Inspect the ink ledger. Each parcel needs exactly one receipt of its own.',
    );
  }
  function step(s, c) {
    if (s.done || s.paused) return;
    const d = fixtures[s.id][s.i];
    if (
      s.id === 'relay' &&
      Object.keys(sockets.relay).some((k) => !sockets.relay[k].includes(c[k]))
    )
      return finish(s, false, 'Connect all three recovery controls before starting the relay.');
    if (s.id === 'sorter') sortStep(s, c, d);
    else if (s.id === 'repair') loopStep(s, c, d);
    else relayStep(s, c, d);
  }
  function resume(s, c) {
    if (!s.paused || s.done) return;
    s.paused = false;
    const d = fixtures[s.id][s.i];
    if (s.id === 'sorter') {
      s.approval = d.decision;
      s.phase = s.approval ? 'wrap' : 'hold';
      record(s, 'signature', 'Owner ' + (s.approval ? 'approved wrapping.' : 'declined wrapping.'));
      return;
    }
    if (c.thread !== 'original')
      return finish(s, false, 'New thread opened with no checkpoint for the interrupted parcel.');
    s.phase = 'print';
    s.attempt++;
    record(
      s,
      'restore',
      'Original thread restored its last checkpoint. The print node starts again.',
    );
  }
  function run(id, c, i) {
    const s = start(id, i);
    for (let n = 0; n < 60 && !s.done; n++)
      if (s.paused) resume(s, c);
      else step(s, c);
    if (!s.done) finish(s, false, 'Simulation step ceiling reached.');
    return s;
  }
  return { sockets, fixtures, initial, start, step, resume, run };
}
if (typeof module === 'object' && module.exports) module.exports = createPocketHarness;
