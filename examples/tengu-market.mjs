export const floors = [
  {
    name: 'The Tanuki’s Paper Drawers',
    monster: 'Paper Tanuki',
    design: 'fox',
    reward: 'Copper Drawer Key',
    goal: 'Find the fox fans in all four stalls with at most three clerk decisions. Keep the slips that support your count.',
  },
  {
    name: 'The Bridge of Ink Moths',
    monster: 'Ink Moth',
    design: 'fox',
    reward: 'Glass Ink Wing',
    goal: 'Bring the same evidence across a bridge that holds 1,000 bytes of model-visible tool or program results. Each stall needs its slips.',
  },
  {
    name: 'The Crow Tengu’s Audit',
    monster: 'Crow Tengu',
    design: 'cat',
    reward: 'Golden Tengu Fan',
    goal: 'Count cat fans on a new market night. The Moon ledger fails once. Recover all four stalls within six tool calls and 1,000 model-visible result bytes.',
  },
];
export const routes = {
  sequence: 'One at a time',
  batch: 'Parallel calls',
  program: 'Counting program',
};
export const halls = ['plum', 'willow', 'moon', 'shell'];
const size = (value) => new TextEncoder().encode(JSON.stringify(value)).length;
export function configFor(floor, route = 'sequence', evidence = 'slips', retry = 'none') {
  if (
    !Number.isInteger(floor) ||
    !floors[floor] ||
    !Object.hasOwn(routes, route) ||
    !['slips', 'total'].includes(evidence) ||
    !['none', 'all', 'missing'].includes(retry)
  )
    throw Error('Invalid expedition recipe.');
  return { floor, route, evidence, retry, design: floors[floor].design };
}
export function market(floor) {
  return Object.fromEntries(
    halls.map((stall, i) => [
      stall,
      Array.from({ length: 24 }, (_, j) => ({
        slip: stall + '-' + (j + 1),
        design: ['wave', 'fox', 'cat'][j % 3],
        count: floor === 2 ? (j * 2 + i + 1) % 7 : (j + i) % 5,
        drawer: 'shelf ' + ((j % 4) + 1),
        memo: 'Festival copy for ' + stall + ' stall.',
      })),
    ]),
  );
}
export function checkReport(floor, report) {
  const ledgers = market(floor),
    design = floors[floor].design;
  const expected = halls.map((stall) => {
    const slips = [],
      rows = ledgers[stall];
    let units = 0;
    for (const row of rows)
      if (row.design === design) {
        units += row.count;
        slips.push(row.slip);
      }
    return { stall, slips, units };
  });
  const total = expected.reduce((n, h) => n + h.units, 0);
  const proven = expected.filter((h) => {
    const r = report.halls?.find((row) => row.stall === h.stall);
    return (
      r?.units === h.units &&
      Array.isArray(r.slips) &&
      r.slips.length === h.slips.length &&
      h.slips.every((s) => r.slips.includes(s))
    );
  }).length;
  return {
    total,
    proven,
    complete: report.status === 'complete' && report.missing.length === 0,
    correct: report.total === total,
  };
}
export function assess(run) {
  const { floor } = run.config,
    audit = checkReport(floor, run.report);
  if (!audit.complete)
    return {
      pass: false,
      reason:
        'The receipt honestly reports a partial tally. Missing: ' +
        run.report.missing.join(', ') +
        '. The tengu needs all four ledgers.',
    };
  if (!audit.correct)
    return { pass: false, reason: 'The total disagrees with the festival ledger.' };
  if (audit.proven !== 4)
    return {
      pass: false,
      reason:
        'The total is right, but the keeper cannot audit it. Attach each stall’s matching slip IDs and subtotal.',
    };
  if (floor === 0 && run.config.route === 'program')
    return {
      pass: false,
      reason:
        'The program scroll unlocks on the ink bridge. Find a direct pattern that groups the four ledger reads.',
    };
  if (floor === 0 && run.turns > 3)
    return {
      pass: false,
      reason:
        'The count and all slips are right. The tanuki fell asleep waiting for ' +
        run.turns +
        ' decisions. Can the four ledger requests share a decision?',
    };
  if (floor >= 1 && run.visibleBytes > 1000)
    return {
      pass: false,
      reason:
        'The receipts are sound. The moth’s bridge holds 1,000 result bytes and this route sent ' +
        run.visibleBytes.toLocaleString('en-US') +
        '. Fold the ledgers before the clerk sees them.',
    };
  if (floor === 2 && run.calls > 6)
    return {
      pass: false,
      reason:
        'The answer is complete. You spent ' +
        run.calls +
        ' calls against a six-call budget. Which hall actually needed a second visit?',
    };
  return {
    pass: true,
    reason:
      floors[floor].monster +
      ' accepted the four stall receipts. You earned the ' +
      floors[floor].reward +
      '.',
  };
}

export async function run(config, onEvent = () => {}) {
  config = configFor(config.floor, config.route, config.evidence, config.retry);
  const browser = typeof window !== 'undefined';
  const WorkerClass = browser ? window.Worker : (await import('node:worker_threads')).Worker;
  const worker = new WorkerClass(
    new URL('./tengu-dispatch.mjs', import.meta.url),
    browser ? { type: 'module' } : { execArgv: [] },
  );
  const books = market(config.floor),
    counts = Object.fromEntries(halls.map((h) => [h, 0]));
  const trace = [],
    returnData = new Map(),
    timers = new Set();
  let turns = 0,
    visibleBytes = 0,
    toolBytes = 0,
    calls = 0,
    active = 0,
    peak = 0,
    closed = false;
  return new Promise((resolve, reject) => {
    function close() {
      closed = true;
      clearTimeout(deadline);
      for (const timer of timers) clearTimeout(timer);
      worker.terminate();
    }
    function fail(error) {
      if (!closed) {
        close();
        reject(error);
      }
    }
    function log(event) {
      trace.push(event);
      onEvent(event);
    }
    function message(event) {
      if (closed) return;
      try {
        if (event.type === 'call') {
          const { name, id, args } = event;
          if (!Number.isInteger(id) || returnData.has(id) || !['map', 'ledger'].includes(name))
            throw Error('Unknown tool request.');
          if (name === 'ledger' && !halls.includes(args.stall)) throw Error('Unknown stall.');
          calls++;
          active++;
          peak = Math.max(peak, active);
          const label = name === 'map' ? 'Stall map' : args.stall + ' ledger';
          log({ type: 'call', id, label });
          let result;
          if (name === 'map') result = { ok: true, value: [...halls] };
          else {
            counts[args.stall]++;
            result =
              config.floor === 2 && args.stall === 'moon' && counts.moon === 1
                ? { ok: false, error: 'Moon shelf is temporarily closed' }
                : { ok: true, value: books[args.stall] };
          }
          returnData.set(id, result);
          // Local service delays make the independent ledger replies arrive in a different order.
          const delay = name === 'map' ? 6 : [48, 34, 20, 8][halls.indexOf(args.stall)];
          const timer = setTimeout(() => {
            timers.delete(timer);
            if (closed) return;
            try {
              active--;
              const bytes = size(result);
              toolBytes += bytes;
              const to = config.route === 'program' ? 'program' : 'model';
              if (to === 'model') visibleBytes += bytes;
              log({ type: 'reply', id, label, to, ok: result.ok, bytes });
              worker.postMessage({ type: 'reply', id, result });
            } catch (error) {
              fail(error);
            }
          }, delay);
          timers.add(timer);
        } else if (event.type === 'turn') {
          turns++;
          log({ type: 'turn', label: event.label });
        } else if (event.type === 'program-output') {
          const bytes = size(event.value);
          visibleBytes += bytes;
          log({ type: 'fold', label: 'Folded program result', bytes, to: 'model' });
        } else if (event.type === 'done') {
          const run = {
            config,
            report: event.report,
            turns,
            calls,
            visibleBytes,
            toolBytes,
            peak,
            counts,
            trace,
            responses: Object.fromEntries(returnData),
          };
          close();
          resolve(run);
        } else if (event.type === 'failed') throw Error(event.message);
      } catch (error) {
        fail(error);
      }
    }
    const deadline = setTimeout(
      () => fail(Error('The expedition worker timed out. Try this floor again.')),
      15000,
    );
    if (browser) {
      worker.onmessage = (e) => message(e.data);
      worker.onerror = (e) => fail(Error(e.message || 'The expedition worker could not open.'));
    } else {
      worker.on('message', message);
      worker.on('error', fail);
      worker.on('exit', (code) => {
        if (!closed) fail(Error('Expedition worker exited ' + code));
      });
    }
    worker.postMessage({ type: 'run', config });
  });
}
// Return the actual messages offered by each keeper. Pair replies by call ID.
export function sealCards(result) {
  const { trace, config } = result;
  const mapCall = trace.find((e) => e.type === 'call' && e.label === 'Stall map');
  const reply = (id) => trace.find((e) => e.type === 'reply' && e.id === id);
  const plum = trace.find((e) => e.type === 'call' && e.label === 'plum ledger');
  const mapReply = reply(mapCall.id);
  let cards, answer;
  if (config.floor === 0) {
    cards = [mapCall, mapReply, reply(plum.id)];
    answer = mapReply;
  } else if (config.floor === 1) {
    const folded = trace.find((e) => e.type === 'fold');
    cards = [reply(plum.id), folded, mapReply];
    answer = folded;
  } else {
    const moons = trace.filter((e) => e.type === 'reply' && e.label === 'moon ledger');
    const recovered = moons.find((e) => e.ok);
    cards = [moons.find((e) => !e.ok), reply(plum.id), recovered];
    answer = recovered;
  }
  if (!answer || cards.some((e) => !e))
    throw Error('This expedition has no complete keeper challenge.');
  return cards.map((e) => ({
    key: e.type + '/' + (e.id ?? 'report'),
    event: e,
    correct: e === answer,
  }));
}

export function receipt(run) {
  const { config, report, turns, calls, visibleBytes, toolBytes, counts } = run;
  return { config, report, turns, calls, visibleBytes, toolBytes, counts };
}
