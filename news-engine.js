/* Classroom press. Everything it can print exists only in this browser or replay. */
const NewsEngine = (() => {
  const headlines = [
    'Moths light the orchard',
    'The midnight tram returns',
    'Pip wins the pond regatta',
    'Rainbows above the glassworks',
  ];
  const desks = ['Moon', 'Pond', 'Orchard'];
  const colors = ['mulberry', 'jade', 'indigo'];
  function copyTape(mode = 'whole') {
    const copies = mode === 'oversize' ? 8 : 2;
    const cards = [
      ['text', 'Tonight in '],
      ['text', 'Miko Town.'],
      ['open', 'tc_7'],
      ['delta', '{"page":"A",'],
      ['delta', '"copies":' + copies + '}'],
      mode === 'cut' ? ['cut', 'upstream closed'] : ['seal', 'end of call'],
    ];
    return cards.map(([kind, value]) => ({ kind, value }));
  }
  function copyState(tape) {
    const s = { text: '', call: null, buffer: '', status: 'waiting', args: null };
    for (const card of tape) {
      if (card.kind === 'text') s.text += card.value;
      if (card.kind === 'open') {
        s.call = card.value;
        s.status = 'open';
      }
      if (card.kind === 'delta' && s.status === 'open') s.buffer += card.value;
      if (card.kind === 'cut' && s.status === 'open') s.status = 'interrupted';
      if (card.kind === 'seal' && s.status === 'open') {
        try {
          const args = JSON.parse(s.buffer);
          if (
            args.page !== 'A' ||
            !Number.isInteger(args.copies) ||
            args.copies < 1 ||
            args.copies > 4
          )
            throw Error('press limit');
          s.args = args;
          s.status = 'ready for permission';
        } catch {
          s.status = 'invalid';
        }
      }
    }
    return s;
  }
  function tubes(slowPage = 'A') {
    const calls = ['A', 'B'].map((page, i) => ({
      id: 'tc_' + (7 + i),
      name: 'simulate_print',
      page,
      copies: 2 - i,
    }));
    const arrivals = calls
      .map((c) => ({
        callId: c.id,
        receipt: 'sheet_' + c.page,
        copies: c.copies,
        time: c.page === slowPage ? 90 : 55,
      }))
      .sort((a, b) => a.time - b.time);
    return { calls, arrivals };
  }
  function reassemble(calls, receivers) {
    return calls.map((c) => receivers.find((r) => r.callId === c.id) || null);
  }
  // A fixture with one running print, two input notes and later model passes.
  function editorPlan(blue, archive) {
    const notes = [
      { text: 'blue footer', queue: blue },
      { text: 'archive receipt', queue: archive },
    ];
    const rows = [
      { kind: 'model', body: 'Turn 1 asks for page A with a gold footer.' },
      { kind: 'tool', body: 'The press commits sheet_A in gold. Its tool result enters context.' },
    ];
    let footer = 'gold',
      filed = false;
    function inference(n, inbox) {
      const input = notes.filter((x) => x.queue === inbox).map((x) => x.text);
      if (input.includes('blue footer')) footer = 'blue';
      if (input.includes('archive receipt')) filed = true;
      rows.push({
        kind: 'model',
        body:
          'Turn ' +
          n +
          ' reads ' +
          (input.join(' + ') || 'the tool result') +
          '. The current draft is ' +
          footer +
          '.',
        footer,
        filed,
        input,
      });
    }
    inference(2, 'steering');
    if (notes.some((x) => x.queue === 'follow-up')) inference(3, 'follow-up');
    return {
      rows,
      correct: rows[2].footer === 'blue' && !rows[2].filed && rows[3]?.filed === true,
      original: 'gold',
    };
  }
  // Beat 1 grants permission, 2 starts, 3 spools, 4 commits and 5 settles.
  function press({ permission = 'allow', cancel = 0, copies = 2, page = 'A' } = {}) {
    if (
      !['allow', 'deny'].includes(permission) ||
      ![0, 3, 5].includes(cancel) ||
      !Number.isInteger(copies) ||
      copies < 1 ||
      copies > 4 ||
      !['A', 'B'].includes(page)
    )
      throw Error('Invalid press order');
    const events = [],
      ledger = [];
    const add = (beat, kind, data = {}) => events.push({ beat, kind, ...data });
    add(0, 'proposed', { id: 'tc_7', page, copies });
    add(1, permission === 'allow' ? 'allowed' : 'denied');
    if (permission === 'deny') {
      add(2, 'result', { callId: 'tc_7', error: 'permission denied' });
      add(3, 'terminal', { status: 'completed' });
      return { events, ledger };
    }
    add(2, 'started');
    add(3, 'spooling');
    if (cancel === 3) {
      add(3, 'cancel requested');
      add(4, 'abort observed');
      add(4, 'result', { callId: 'tc_7', error: 'aborted' });
      add(5, 'terminal', { status: 'interrupted' });
      return { events, ledger };
    }
    const receipt = { id: 'sheet_' + page, page, copies };
    ledger.push(receipt);
    add(4, 'commit', { receipt });
    add(4, 'result', { callId: 'tc_7', receipt: receipt.id });
    if (cancel === 5) add(5, 'cancel requested');
    add(5, 'terminal', { status: cancel ? 'interrupted' : 'completed' });
    return { events, ledger };
  }
  function lamps(events) {
    const s = { permission: 'pending', tool: 'waiting', turn: 'active', receipt: 'none' };
    for (const e of events) {
      if (e.kind === 'allowed' || e.kind === 'denied') s.permission = e.kind;
      if (e.kind === 'started') s.tool = 'running';
      if (e.kind === 'cancel requested') s.turn = 'cancel requested';
      if (e.kind === 'commit') {
        s.tool = 'completed';
        s.receipt = e.receipt.id;
      }
      if (e.kind === 'result' && e.error) s.tool = e.error === 'aborted' ? 'aborted' : 'declined';
      if (e.kind === 'terminal') s.turn = e.status;
    }
    return s;
  }
  const socketEvents = [
    { kind: 'turn/started', turn: 'turn_3' },
    { kind: 'item/started', item: 'item_8' },
    { kind: 'approval/request', id: 402, item: 'item_8' },
    { kind: 'approval/resolved', id: 402 },
    { kind: 'item/completed', item: 'item_8', text: 'Local print returned sheet_A.' },
    { kind: 'item/started', item: 'item_9' },
    { kind: 'text/delta', item: 'item_9', text: 'Two sheets' },
    { kind: 'text/delta', item: 'item_9', text: ' on the way' },
    { kind: 'item/completed', item: 'item_9', text: 'Two sheets printed at Moon Desk.' },
    { kind: 'turn/completed', turn: 'turn_3', status: 'interrupted' },
  ];
  function project(events) {
    const s = { turn: 'idle', pending: {}, items: {} };
    for (const e of events) {
      switch (e.kind) {
        case 'turn/started':
          s.turn = 'active';
          break;
        case 'item/started':
          s.items[e.item] = { status: 'open', text: '' };
          break;
        case 'approval/request':
          s.pending[e.id] = e.item;
          break;
        case 'approval/resolved':
          delete s.pending[e.id];
          break;
        case 'text/delta':
          if (s.items[e.item]?.status === 'open') s.items[e.item].text += e.text;
          break;
        case 'item/completed':
          s.items[e.item] = { status: 'complete', text: e.text };
          break;
        case 'turn/completed':
          s.turn = e.status;
          break;
      }
    }
    return s;
  }
  const defaultOrder = [0, 0, 0, 2, 0];
  function goodOrder(o) {
    return (
      Array.isArray(o) &&
      o.length === 5 &&
      o.every((n, i) => Number.isInteger(n) && n >= (i === 3 ? 1 : 0) && n <= [3, 2, 2, 4, 3][i])
    );
  }
  function ticket(o) {
    if (!goodOrder(o)) throw Error('Invalid edition');
    return 'n1-' + o.join('');
  }
  function readTicket(s) {
    if (!/^n1-\d{5}$/.test(s)) return null;
    const o = Array.from(s.slice(3), Number);
    return goodOrder(o) ? o : null;
  }
  // The second model pass sees only the tool result actually returned by the dispatcher.
  function nextModel(messages, order) {
    const observation = messages.find((m) => m.role === 'tool' && m.callId === 'tc_7');
    if (!observation)
      return {
        role: 'assistant',
        callId: 'tc_7',
        tool: 'simulate_print',
        args: { page: 'A', copies: order[3] },
      };
    return {
      role: 'assistant',
      text: observation.error
        ? 'The desk reports ' + observation.error + '. No edition is ready.'
        : 'Bundle ' +
          observation.copies +
          ' for ' +
          desks[order[1]] +
          ' Desk. Receipt ' +
          observation.receipt +
          '.',
    };
  }
  function edition(order) {
    if (!goodOrder(order)) throw Error('Invalid edition');
    const [title, desk, color, copies, outcome] = order;
    const messages = [
      {
        role: 'user',
        text:
          'Print ' +
          copies +
          ' copies of “' +
          headlines[title] +
          '” in ' +
          colors[color] +
          ' for ' +
          desks[desk] +
          ' Desk.',
      },
    ];
    const call = nextModel(messages, order);
    messages.push(call);
    const job = press({
      ...call.args,
      permission: outcome === 1 ? 'deny' : 'allow',
      cancel: [0, 0, 3, 5][outcome],
    });
    const event = job.events.find((e) => e.kind === 'result');
    messages.push(
      event.error
        ? { role: 'tool', callId: event.callId, error: event.error }
        : {
            role: 'tool',
            callId: event.callId,
            receipt: event.receipt,
            copies: job.ledger[0].copies,
          },
    );
    const state = lamps(job.events);
    if (state.turn === 'completed') messages.push(nextModel(messages, order));
    return {
      schema: 'miko-news-edition/v1',
      order: [...order],
      title: headlines[title],
      desk: desks[desk],
      ink: colors[color],
      messages,
      events: job.events,
      ledger: job.ledger,
      state,
    };
  }
  const windows = [27, 51, 75];
  function toss(order, spring) {
    if (!goodOrder(order) || !Number.isInteger(spring) || spring < 1 || spring > 9)
      throw Error('Invalid toss');
    const wind = (order[0] % 3) - 1,
      x = 11 + 8 * spring + 4 * wind,
      target = windows[order[1]];
    return { spring, wind, x, target, caught: Math.abs(x - target) <= 4 };
  }
  function bundle(order, springs = []) {
    const run = edition(order),
      throws = [];
    let delivered = 0;
    for (const spring of springs) {
      if (!run.ledger.length || delivered) throw Error('Delivery tray is closed');
      const attempt = toss(order, spring);
      throws.push(attempt);
      if (attempt.caught) delivered = run.ledger[0].copies;
    }
    return { run, throws, delivered };
  }
  return {
    headlines,
    desks,
    colors,
    copyTape,
    copyState,
    tubes,
    reassemble,
    editorPlan,
    press,
    lamps,
    socketEvents,
    project,
    defaultOrder,
    ticket,
    readTicket,
    edition,
    windows,
    toss,
    bundle,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = NewsEngine;
