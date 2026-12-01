const BentoRush = (() => {
  const K = typeof module === 'undefined' ? BentoKitchen : require('./bento-kitchen.js');
  const parses = (f) => typeof f === 'string' && /^s1-[012][01][012]$/.test(f);
  const menus = ['Hanami picnic', 'Lantern supper', 'Moon-viewing tea'];
  const toppings = ['Plum blossom', 'Sesame star', 'Yuzu moon'];
  const names = ['Salmon onigiri', 'Tamago roll', 'Ume musubi', 'Matcha mochi'];
  function initial(flag = 's1-000') {
    if (!parses(flag)) throw Error('Invalid kitchen design');
    const [menu, shift, ink] = flag.slice(3).split('').map(Number);
    const jobs = ['A1', 'B1', 'A2', 'B2'].map((id, i) => ({
      id,
      tenant: id[0],
      name: names[(i + menu) % 4],
      work: [3, 2, 1, 1][i],
      duration: [4, 3, 2, 2][i],
      input: [4, 3, 2, 2][i],
      output: [3, 2, 2, 1][i],
      actual: [2, 1, 1, 1][i],
      deadline: [15, 14, 14, 13][i] + shift,
      attempt: 0,
      state: 'ready',
    }));
    const g = {
      flag,
      menu,
      shift,
      ink,
      jobs,
      phase: 'compare',
      time: 0,
      policy: 'fifo',
      step: 0,
      tapes: {},
      selected: 0,
      hearts: 3,
      wards: [],
      won: false,
      lost: false,
      focus: null,
      queue: { A: ['A1', 'A2'], B: ['B1', 'B2'] },
      ring: ['A', 'B'],
      credit: { A: 0, B: 0 },
      visiting: null,
      tokens: [3, 8, 6],
      running: [],
      pending: [],
      retry: null,
      receipts: [],
      events: [],
      note: 'Pull the service lever once per ticket. Watch the finish times and train bells.',
    };
    return g;
  }
  const job = (g, id) => g.jobs.find((j) => j.id === id);
  function chooseHead(g) {
    g.focus = null;
    while (g.visiting || g.ring.length) {
      if (!g.visiting) {
        g.visiting = g.ring.shift();
        g.credit[g.visiting] += 2;
      }
      const v = g.visiting,
        head = g.queue[v][0];
      if (head && job(g, head).work <= g.credit[v]) {
        g.focus = head;
        return;
      }
      if (head) g.ring.push(v);
      else g.credit[v] = 0;
      g.visiting = null;
    }
  }
  function enqueue(g, id) {
    const j = job(g, id);
    j.state = 'ready';
    g.queue[j.tenant].push(id);
    if (g.visiting !== j.tenant && !g.ring.includes(j.tenant)) g.ring.push(j.tenant);
    if (!g.focus) chooseHead(g);
  }
  const list = (g) => K.schedule(K.lunch, g.policy).service;
  const gate = (g, j) =>
    K.gate({
      tokens: g.tokens,
      capacity: [3, 8, 6],
      refill: [1, 2, 1],
      last: g.time,
      now: g.time,
      running: g.running.length,
      slots: 2,
      price: [1, j.input, j.output],
    });
  function slip(g, msg) {
    g.hearts = Math.max(0, g.hearts - 1);
    g.note = msg + (g.hearts === 0 ? ' Sip Koko’s tea to try again.' : '');
  }
  function stepTime(g) {
    g.time++;
    g.tokens = g.tokens.map((v, i) => Math.min([3, 8, 6][i], v + [1, 2, 1][i]));
    const finished = g.running.filter((v) => v.end <= g.time);
    g.running = g.running.filter((v) => v.end > g.time);
    for (const a of finished) {
      const j = job(g, a.id),
        busy = j.id === (g.shift ? 'A1' : 'B1') && j.attempt === 1;
      j.state = 'receipt';
      g.pending.push({
        ...a,
        busy,
        actual: busy ? 0 : j.actual,
        refund: j.output - (busy ? 0 : j.actual),
      });
    }
    if (g.retry?.filed && g.retry.due <= g.time) {
      const r = g.retry;
      g.retry = null;
      job(g, r.id).latestRetry = r.latest;
      enqueue(g, r.id);
      g.events.push({ kind: 'retry ready', at: g.time, id: r.id });
    }
    g.note = g.pending.length
      ? 'A receipt is on the counter. Return its unused output beads.'
      : 'One kitchen tick elapsed.';
  }
  function apply(g, k) {
    if (typeof k !== 'string' || g.won || g.lost) return;
    if (!g.hearts) {
      if (k === 'tea') {
        g.hearts = 3;
        g.note = 'Koko pours barley tea. Your trays and receipts are still here.';
      }
      return;
    }
    if (g.phase === 'compare') {
      if (k === 'serve' && g.step < 6) {
        const r = list(g)[g.step++];
        g.note =
          r.id + ' finished at ' + r.end + ' and ' + (r.met ? 'caught' : 'missed') + ' the train.';
        if (g.step === 6) g.tapes[g.policy] = list(g);
        return;
      }
      if (k === 'switch' && g.policy === 'fifo' && g.step === 6) {
        g.policy = 'drr';
        g.step = 0;
        g.note = 'Same six arrivals. Each tenant receives two work coins per visit.';
        return;
      }
      if (k.startsWith('guest:') && g.tapes.drr) {
        if (k !== 'guest:A2') {
          slip(
            g,
            'Compare the two receipts for each guest. Find the one who used to catch the train.',
          );
          return;
        }
        g.wards.push('Train bell');
        g.phase = 'cook';
        chooseHead(g);
        g.note = 'The first shield fell. Turn the marked guest to the tongs, then lift the box.';
      }
      return;
    }
    if (/^align:[0-3]$/.test(k)) {
      g.selected = +k.slice(-1);
      return;
    }
    if (k === 'left' || k === 'right') {
      g.selected = (g.selected + (k === 'left' ? 3 : 1)) % 4;
      return;
    }
    if (g.pending.length) {
      const p = g.pending[0];
      if (!/^refund:[0-3]$/.test(k)) return;
      if (+k.slice(-1) !== p.refund) {
        slip(g, 'Unused output = reserved − measured. Request and input were already spent.');
        return;
      }
      const j = job(g, p.id);
      g.tokens[2] = Math.min(6, g.tokens[2] + p.refund);
      g.pending.shift();
      g.receipts.push({ ...p, settled: g.time, met: !p.busy && p.end <= j.deadline });
      if (p.busy) {
        j.state = 'waiting';
        g.retry = {
          id: j.id,
          receipt: p.attemptId,
          at: g.time,
          latest: g.time + 6,
          due: null,
          filed: false,
        };
        g.note = 'A temporary busy receipt. Read its delay before scheduling another attempt.';
      } else {
        j.state = 'served';
        g.note = j.name + ' delivered. ' + p.refund + ' unused output returned.';
      }
    } else if (g.retry && !g.retry.filed) {
      const r = g.retry;
      if (r.due === null && k.startsWith('delay:')) {
        const decision = K.retry({
          now: r.at,
          retryAfter: 2 + g.shift,
          backoff: 1,
          jitter: 1,
          remaining: 1,
          latestStart: r.latest,
        });
        if (k !== 'delay:' + (decision.at - r.at)) {
          slip(g, 'Take the greater of the two delays, then add the one-tick jitter card.');
          return;
        }
        r.due = decision.at;
        g.events.push({ kind: 'retry scheduled', id: r.id, receipt: r.receipt, at: r.due });
        g.note = 'Another copy of ' + r.receipt + ' slid under the door.';
      } else if (r.due !== null) {
        if (k === 'file') {
          r.filed = true;
          g.wards.push('Receipt seal');
          g.note = 'Duplicate filed. A single retry is waiting for tick ' + r.due + '.';
        }
        if (k === 'repeat')
          slip(g, 'This delivery carries the same attempt ID. It already has a retry.');
      }
    } else if (k === 'tick') {
      stepTime(g);
      const expired = g.jobs.find(
        (j) => j.state === 'ready' && j.latestRetry !== undefined && g.time > j.latestRetry,
      );
      if (expired) {
        g.lost = true;
        g.note =
          expired.id +
          ' missed its latest retry start at ' +
          expired.latestRetry +
          '. The chef issues a meal voucher. Rewind this shift to try the dispatch window again.';
      }
    } else if (k === 'lift') {
      const j = g.jobs[g.selected];
      if (j.id !== g.focus) {
        slip(
          g,
          'The work coins point to ' +
            (g.focus || 'no ready ticket') +
            '. Line the eligible tray up with the tongs.',
        );
        return;
      }
      const admission = gate(g, j);
      if (!admission.ok) {
        g.note =
          'Held by ' +
          admission.reasons.join(' + ') +
          '. All three balances are unchanged. Advance a kitchen tick.';
        g.events.push({ kind: 'held', id: j.id, at: g.time, reasons: admission.reasons });
        return;
      }
      j.state = 'cooking';
      j.attempt++;
      g.tokens = admission.after;
      g.running.push({
        id: j.id,
        attemptId: j.id + '-' + j.attempt,
        start: g.time,
        end: g.time + j.duration,
        reserved: j.output,
      });
      g.credit[j.tenant] -= j.work;
      g.queue[j.tenant].shift();
      g.events.push({ kind: 'lift', id: j.id, at: g.time });
      chooseHead(g);
      g.note = j.name + ' is under a heat lamp.';
    }
    if (g.jobs.every((j) => j.state === 'served')) {
      g.wards.push('Kitchen key');
      g.won = true;
      g.phase = 'reward';
      const met = g.receipts.filter((x) => !x.busy && x.met).length;
      g.note =
        'The chef bows. All four meals delivered. ' + met + ' guests caught their first train.';
    }
  }
  function replay(flag, commands) {
    if (
      !Array.isArray(commands) ||
      commands.length > 10000 ||
      commands.some((x) => typeof x !== 'string' || x.length > 30)
    )
      throw Error('Invalid kitchen replay');
    const g = initial(flag);
    for (const x of commands) apply(g, x);
    return g;
  }
  function receipt(g, commands) {
    return {
      version: 1,
      flag: g.flag,
      commands: [...commands],
      clock: g.time,
      menu: menus[g.menu],
      topping: toppings[g.ink],
      wards: [...g.wards],
      experiments: g.tapes,
      deliveries: g.receipts,
      retries: g.events.filter((e) => e.kind === 'retry scheduled'),
      won: g.won,
    };
  }
  return { initial, apply, replay, receipt, parses, menus, toppings, job, list, gate };
})();
if (typeof module !== 'undefined') module.exports = BentoRush;
