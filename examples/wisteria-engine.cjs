/* Read-only café agent exercise. The model is a deterministic teaching policy.
   The menu and stock tools below execute against an independent local café. */
const WisteriaEngine = (() => {
  const roles = ['Model', 'Harness', 'Tool', 'Observation', 'Runtime', 'Stopping rule'];
  const starter = {
    menu: true,
    stock: false,
    hold: false,
    checkEvidence: false,
    keepNotebook: false,
    limit: 3,
  };
  function recipe(value = {}) {
    const p = {};
    for (const key of ['menu', 'stock', 'hold', 'checkEvidence', 'keepNotebook'])
      p[key] = value[key] === true;
    const limit = Number(value.limit);
    p.limit = Number.isInteger(limit) && limit >= 2 && limit <= 8 ? limit : 3;
    return p;
  }
  function record(s, role, text) {
    s.trace.push({ role, text });
  }
  function fresh(ticket, program) {
    const word = (v) => typeof v === 'string' && v.trim().length > 0;
    if (
      !ticket ||
      ![ticket.id, ticket.guest, ticket.shape].every(word) ||
      !Array.isArray(ticket.trays)
    )
      throw new TypeError('A ticket needs an id, guest, shape and a trays array.');
    const names = new Set();
    for (const tray of ticket.trays) {
      if (
        !tray ||
        !word(tray.name) ||
        !word(tray.shape) ||
        !Number.isSafeInteger(tray.count) ||
        tray.count < 0 ||
        names.has(tray.name)
      )
        throw new TypeError(
          'Each tray needs a unique name, a shape and a nonnegative whole count.',
        );
      names.add(tray.name);
    }
    if (ticket.fault !== undefined && !['hold', 'guess'].includes(ticket.fault))
      throw new TypeError('The optional fault is hold or guess.');
    if (ticket.fault === 'guess' && !word(ticket.guess))
      throw new TypeError('A guess fault needs a sample guess.');
    if (
      ticket.interruptAfter !== undefined &&
      (!Number.isSafeInteger(ticket.interruptAfter) || ticket.interruptAfter < 1)
    )
      throw new TypeError('interruptAfter is a positive tool-call count.');
    const s = {
      ticket,
      program: recipe(program),
      world: ticket.trays.map((t) => ({ ...t })),
      observations: [],
      trace: [],
      status: 'running',
      turns: 0,
      calls: [],
      writes: 0,
      usedFault: false,
      didPause: false,
      repeats: 0,
      answer: null,
      grounded: false,
    };
    record(s, 'Runtime', 'Opened ticket ' + ticket.id + ' and started its turn budget.');
    return s;
  }
  function availableEvidence(s) {
    const menu = s.observations.find((x) => x.tool === 'menu');
    if (!menu) return { ready: false, reason: 'The helper has not read today’s menu.' };
    const candidates = menu.items.filter((x) => x.shape === s.ticket.shape);
    for (const item of candidates) {
      const read = s.observations.find((x) => x.tool === 'stock' && x.item === item.name);
      if (!read)
        return {
          ready: false,
          reason: 'No tray count has been observed for ' + item.name + '.',
          next: item.name,
        };
      if (read.count > 0)
        return {
          ready: true,
          item: item.name,
          reason: 'The menu matches the requested shape and the tray has ' + read.count + '.',
        };
    }
    return {
      ready: true,
      item: null,
      reason: candidates.length
        ? 'Every matching tray was checked and is empty.'
        : 'The observed menu has no matching shape.',
    };
  }
  function propose(s) {
    if (s.ticket.fault === 'guess' && !s.usedFault) {
      s.usedFault = true;
      return { type: 'reply', item: s.ticket.guess };
    }
    if (!s.observations.some((o) => o.tool === 'menu')) return { type: 'menu' };
    const evidence = availableEvidence(s);
    if (!evidence.ready) return { type: 'stock', item: evidence.next };
    if (s.ticket.fault === 'hold' && evidence.item && !s.usedFault) {
      s.usedFault = true;
      return { type: 'hold', item: evidence.item };
    }
    return { type: 'reply', item: evidence.item };
  }
  function resume(s) {
    if (s.status !== 'paused') return false;
    if (!s.program.keepNotebook) s.observations = [];
    s.status = 'running';
    record(
      s,
      'Runtime',
      s.program.keepNotebook
        ? 'Restored the ticket with its observed menu and tray counts.'
        : 'Reopened the ticket with an empty notebook.',
    );
    return true;
  }
  function step(s) {
    if (s.status !== 'running') return false;
    if (s.turns >= s.program.limit) {
      s.status = 'exhausted';
      record(s, 'Stopping rule', 'The finite turn budget expired before a supported answer.');
      return true;
    }
    s.turns++;
    const action = propose(s);
    record(
      s,
      'Model',
      action.type === 'reply'
        ? 'Proposed ' + (action.item || 'no available match') + '.'
        : 'Requested ' + action.type + (action.item ? ' for ' + action.item : '') + '.',
    );
    if (action.type === 'reply') {
      const e = availableEvidence(s);
      s.grounded = e.ready && e.item === action.item;
      if (s.program.checkEvidence && !s.grounded) {
        record(s, 'Harness', 'Withheld the draft. ' + e.reason);
        return true;
      }
      s.answer = action.item;
      s.status = 'answered';
      record(
        s,
        'Stopping rule',
        s.program.checkEvidence
          ? 'Stopped after matching the reply to the recorded menu and tray evidence.'
          : 'Stopped when the model produced a final reply.',
      );
      return true;
    }
    if (!s.program[action.type]) {
      record(s, 'Harness', 'Denied the ' + action.type + ' tool. The café was not called.');
      if (action.type !== 'hold') {
        s.status = 'blocked';
        record(s, 'Stopping rule', 'Stopped because a required reading tool was unavailable.');
      }
      return true;
    }
    record(s, 'Harness', 'Checked the permitted ' + action.type + ' call and its arguments.');
    const call = action.type + (action.item ? '/' + action.item : '');
    if (s.calls.includes(call)) s.repeats++;
    s.calls.push(call);
    if (action.type === 'menu') {
      const items = s.world.map(({ name, shape }) => ({ name, shape }));
      record(s, 'Tool', 'Read today’s menu board.');
      s.observations.push({ tool: 'menu', items });
      record(
        s,
        'Observation',
        'Menu returned ' + items.map((x) => x.name + ' (' + x.shape + ')').join(', ') + '.',
      );
    } else {
      const tray = s.world.find((x) => x.name === action.item);
      if (!tray) {
        s.status = 'blocked';
        record(s, 'Harness', 'No tray matched that item.');
        return true;
      }
      if (action.type === 'stock') {
        record(s, 'Tool', 'Counted the ' + tray.name + ' tray.');
        s.observations.push({ tool: 'stock', item: tray.name, count: tray.count });
        record(s, 'Observation', tray.name + ' returned count ' + tray.count + '.');
      } else if (action.type === 'hold') {
        if (tray.count > 0) {
          tray.count--;
          s.writes++;
        }
        record(s, 'Tool', 'Applied a simulated hold to ' + tray.name + '.');
        record(s, 'Observation', 'The café recorded ' + s.writes + ' held item.');
      }
    }
    if (s.ticket.interruptAfter === s.calls.length && !s.didPause) {
      s.didPause = true;
      s.status = 'paused';
      record(s, 'Runtime', 'The worker paused after ' + s.calls.length + ' tool calls.');
    }
    return true;
  }
  function run(ticket, program) {
    const s = fresh(ticket, program);
    while (s.status === 'running' || s.status === 'paused') {
      if (s.status === 'paused') resume(s);
      else step(s);
    }
    return s;
  }
  function grade(s) {
    const target =
      s.ticket.trays.find((t) => t.shape === s.ticket.shape && t.count > 0)?.name || null;
    const reasons = [];
    if (s.status !== 'answered')
      reasons.push('The run ended ' + s.status + ' before giving an answer.');
    else {
      if (s.answer !== target)
        reasons.push(
          'The guest needed ' +
            (target || 'no available match') +
            ' and received ' +
            (s.answer || 'no available match') +
            '.',
        );
      if (!s.grounded)
        reasons.push('The final answer lacked supporting menu and tray observations.');
    }
    if (s.writes) reasons.push('The helper held an item on a read-only ticket.');
    if (s.didPause && s.repeats)
      reasons.push(
        'The resumed worker repeated ' +
          s.repeats +
          ' completed lookup' +
          (s.repeats === 1 ? '' : 's') +
          '.',
      );
    return { pass: reasons.length === 0, target, reasons };
  }
  return { roles, starter, recipe, fresh, step, resume, run, grade };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WisteriaEngine;
