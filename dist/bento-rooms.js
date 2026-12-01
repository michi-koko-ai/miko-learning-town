const BentoRooms = (() => {
  const K = BentoKitchen;
  const btn = (k, label, off = false) =>
    '<button type="button" data-act="' +
    k +
    '" ' +
    (off ? 'disabled' : '') +
    '>' +
    label +
    '</button>';
  const row = (...items) => '<div class="controls">' + items.join('') + '</div>';
  const plate = (name, v) =>
    '<div class="plate"><small>' + name + '</small><strong>' + v + '</strong></div>';
  const plates = (...items) => '<div class="plates">' + items.join('') + '</div>';
  const prices = { Miso: [1, 8, 2], Tea: [1, 2, 3], Note: [1, 2, 2] };
  const trace = K.schedule(K.lunch, 'drr').events;
  const visit = trace.filter((e) => ['carry', 'served', 'idle'].includes(e.kind));
  const railJobs = [
    { id: 'Picnic', tenant: 'A', arrival: 0, work: 6, deadline: 20 },
    { id: 'Tea', tenant: 'B', arrival: 0, work: 1, deadline: 3 },
  ];
  const scenarios = [
    { now: 100, latestStart: 160, retryAfter: 30, backoff: 10, jitter: 2, remaining: 2 },
    { now: 132, latestStart: 160, retryAfter: 20, backoff: 20, jitter: 4, remaining: 1 },
    { now: 156, latestStart: 160, retryAfter: 10, backoff: 10, jitter: 1, remaining: 2 },
  ];
  function tape(service) {
    return (
      '<div class="tape">' +
      service
        .map(
          (x) =>
            '<span class="' +
            (x.met ? 'on' : 'late') +
            '" style="flex-grow:' +
            x.work +
            '"><b>' +
            x.id +
            '</b> ' +
            x.start +
            '–' +
            x.end +
            ' ' +
            (x.met ? '✓' : '⌛') +
            '</span>',
        )
        .join('') +
      '</div>'
    );
  }
  function fresh() {
    return {
      step: 0,
      done: false,
      note: '',
      tokens: [3, 12, 6],
      time: 0,
      running: [],
      history: [],
      choice: 0,
      order: [],
      attempts: [],
      dial: 100,
      seen: [],
      receipts: [],
    };
  }
  const progress = (r, msg, done = false) => {
    r.step++;
    r.note = msg;
    r.done = done;
  };
  const reserve = (r, price, running, slots, cap = [3, 12, 6], refill = [0, 0, 0]) =>
    K.gate({
      tokens: r.tokens,
      capacity: cap,
      refill,
      last: r.time,
      now: r.time,
      running,
      slots,
      price,
    });
  function show(id, r) {
    if (id === 'gate')
      return (
        '<h2>Light the heat lamps</h2><p>' +
        [
          'Start both four-second picnic boxes at time 0.',
          'Start the other picnic box at time 0.',
          'Advance the station clock one second.',
          'Try to start a third box. Which resource holds it?',
          'Move the clock to 4 and serve the waiting guest.',
          'A second station has two free lamps and zero request beads. Try its gate.',
          'Both gates inspected.',
        ][Math.min(r.step, 6)] +
        '</p>' +
        plates(
          plate('Station time', r.time + ' s'),
          plate('Request beads', '🟠 ' + r.tokens[0] + ' / 3'),
          plate('Heat lamps', r.running.length + ' / 2 occupied'),
        ) +
        row(
          btn('dispatch', 'Lift a tray'),
          btn('time', 'Advance clock'),
          btn('slot', 'Mark lamp limit'),
          btn('request', 'Mark bead limit'),
        )
      );
    if (id === 'ledger')
      return (
        '<h2>Count the kitchen’s beads</h2><p>Reserve Miso, then Tea, and try Note. Settle Tea when its actual output arrives. Tap Note again to dispatch it.</p>' +
        plates(...['Request', 'Input', 'Output'].map((n, i) => plate(n, r.tokens[i] + ' beads'))) +
        row(
          ...Object.entries(prices).map(([k, p]) => btn(k, k + ' · ' + p.join(' / '))),
          btn('settle', 'Settle Tea · actual output 1'),
        ) +
        '<p class="minor">Receipts · ' +
        (r.receipts.join(' → ') || 'empty') +
        '</p>'
      );
    if (id === 'rail')
      return (
        '<h2>Switch the platform rail</h2><p>Both tickets are ready. Picnic needs 6 ticks and is due at 20. Tea needs 1 and is due at 3. Run both orders, then inspect a guest who arrives with a pan already occupied.</p>' +
        row(
          btn('flip', '⇄ Switch first ticket'),
          btn('cook', 'Run ' + (r.choice ? 'Tea → Picnic' : 'Picnic → Tea')),
        ) +
        r.history.map((x) => tape(x.service)).join('') +
        (r.history.length === 2
          ? '<p>Picnic has already started and will finish at 6. A one-tick guest arrives at 5 and must finish by 6. What can Michi promise?</p>' +
            row(btn('promise', 'Promise train 6'), btn('next', 'Offer train 7'))
          : '')
      );
    if (id === 'rounds') {
      const e = visit[Math.min(r.step, visit.length - 1)],
        served = visit.slice(0, r.step).filter((v) => v.kind === 'served'),
        last = served.at(-1);
      const pos = trace.indexOf(e);
      const prev = trace
        .slice(0, pos)
        .reverse()
        .find((v) => v.kind === 'visit');
      const ready = K.lunch.filter(
        (j) =>
          j.tenant === e.tenant &&
          j.arrival <= (last?.end || 0) &&
          !served.some((v) => v.id === j.id),
      );
      const spent = trace
        .slice(trace.lastIndexOf(prev) + 1, pos)
        .filter((v) => v.kind === 'served')
        .reduce((n, s) => n + s.work, 0);
      return (
        '<h2>Work the two-coin ladle</h2><p>Each visit adds two work coins. Serve the first ready tray while it fits, carry coins when it is too large, and empty the coin cup when the line drains.</p>' +
        plates(
          plate('Visiting tenant', e.tenant),
          plate('Coins in cup', (prev?.balance || 0) - spent),
          plate('Head tray', ready.length ? ready[0].id + ' · cost ' + ready[0].work : 'empty'),
        ) +
        row(
          btn('served', 'Serve head tray'),
          btn('carry', 'Carry coins forward'),
          btn('idle', 'Empty the cup'),
        ) +
        tape(served)
      );
    }
    const n = r.step < 2 ? 0 : r.step < 3 ? 1 : 2,
      c = scenarios[n];
    return (
      '<h2>Wind the tea clock</h2><p>' +
      (r.step === 1
        ? 'A second copy of tea-01’s failed receipt arrived. File it before winding the clock for another attempt.'
        : 'Choose a dispatch time in tenths of a second. Use the larger delay plus the printed jitter. Stop when the proposed start misses the deadline.') +
      '</p>' +
      plates(
        plate(
          'Failed receipt / now',
          (n === 0 ? 'tea-01' : n === 1 ? 'tea-02' : 'new guest') +
            ' · ' +
            (c.now / 10).toFixed(1) +
            ' s',
        ),
        plate('Server / local delay', c.retryAfter / 10 + ' / ' + c.backoff / 10 + ' s'),
        plate('Jitter / latest start', c.jitter / 10 + ' / ' + c.latestStart / 10 + ' s'),
        plate('Tea clock', (r.dial / 10).toFixed(1) + ' s'),
      ) +
      row(
        btn('sec', '+ 1 second'),
        btn('tenth', '+ 0.1 second'),
        btn('rewind', 'Rewind dial'),
        btn('book', 'Book the retry'),
        btn('file', 'File duplicate'),
        btn('stop', 'Close expired ticket'),
      )
    );
  }
  function act(id, r, k) {
    if (r.done) return;
    if (id === 'gate') {
      if (k === 'dispatch') {
        const result = reserve(r, [1, 0, 0], r.running.length, 2);
        if (!result.ok) {
          r.note = 'Held by ' + result.reasons.join(' + ') + '. No beads spent.';
          r.attempts.push(r.step);
          return;
        }
        if (![0, 1, 4].includes(r.step) || (r.step === 4 && r.time !== 4)) {
          r.note = 'Advance the station clock first.';
          return;
        }
        r.tokens = result.after;
        r.running.push(r.time + 4);
        if (r.step === 4) {
          r.tokens = [0, 12, 6];
          r.running = [];
          progress(r, 'The guest caught the train. Try the empty bucket at the second station.');
        } else progress(r, 'One bead reserved and one lamp occupied.');
      } else if (k === 'time' && [2, 4].includes(r.step)) {
        const to = r.step === 2 ? 1 : 4;
        r.tokens[0] = Math.min(3, r.tokens[0] + to - r.time);
        r.time = to;
        r.running = r.running.filter((t) => t > to);
        if (r.step === 2) progress(r, 'One bead returned. Test the third tray.');
        else r.note = 'Both lamps are free. Lift the waiting tray.';
      } else if (r.step === 3 && k === 'slot' && r.attempts.includes(3))
        progress(r, 'Two beads remain, but both lamps are busy.');
      else if (r.step === 5 && k === 'request' && r.attempts.includes(5))
        progress(r, 'A rate budget and an in-flight ceiling can bind independently.', true);
      else r.note = 'Try the waiting tray and inspect its actual admission receipt.';
    } else if (id === 'ledger') {
      if (k === 'settle' && r.step === 3) {
        r.tokens[2] += prices.Tea[2] - 1;
        r.receipts.push('Tea +2 output');
        progress(r, 'Two unused output beads returned.');
        return;
      }
      if (!Object.hasOwn(prices, k)) return;
      if (k !== ['Miso', 'Tea', 'Note', '', 'Note'][r.step]) {
        r.note = 'Follow the order on Koko’s rail.';
        return;
      }
      const out = reserve(r, prices[k], 0, 3);
      r.tokens = out.after;
      r.receipts.push(k + (out.ok ? ' admitted' : ' held · ' + out.reasons.join(', ')));
      progress(
        r,
        out.ok ? 'Reservation applied.' : 'Output is short by one. Settle Tea.',
        r.step === 4,
      );
    } else if (id === 'rail') {
      if (k === 'flip') {
        r.choice = 1 - r.choice;
        return;
      }
      if (k === 'cook') {
        if (r.order.includes(r.choice)) {
          r.note = 'Switch the first ticket to try the other service order.';
          return;
        }
        r.order.push(r.choice);
        r.history.push(K.schedule(r.choice ? [...railJobs].reverse() : railJobs, 'fifo'));
        r.note = 'Compare the guests’ finish ticks to their train times.';
      }
      if (r.history.length === 2 && k === 'next')
        progress(r, 'The fixed pan leaves at tick 6. The new guest finishes at 7.', true);
      if (k === 'promise') r.note = 'The pan is occupied until 6. Add the new guest’s own tick.';
    } else if (id === 'rounds') {
      const e = visit[r.step];
      if (k === e.kind)
        progress(
          r,
          e.kind === 'served'
            ? e.id + ' finished at ' + e.end + '.'
            : e.kind === 'carry'
              ? 'Saved ' + e.balance + ' coins.'
              : 'Empty line. Its next visit starts fresh.',
          r.step === visit.length - 1,
        );
      else
        r.note =
          'Read the head cost and the cup. A positive balance can carry only while work is queued.';
    } else {
      let c = scenarios[r.step < 2 ? 0 : r.step === 2 ? 1 : 2];
      if (k === 'sec' || k === 'tenth')
        r.dial = Math.min(c.latestStart + 20, r.dial + (k === 'sec' ? 10 : 1));
      if (k === 'rewind') r.dial = c.now;
      if (r.step === 1) {
        if (k === 'file') {
          progress(r, 'Duplicate filed. Now tea-02 arrived at 13.2.');
          r.dial = 132;
        } else if (k === 'book') r.note = 'tea-01 already scheduled one retry.';
        return;
      }
      const decision = K.retry(c);
      if (k === 'book') {
        if (decision.action === 'retry' && r.dial === decision.at) {
          r.seen.push(r.dial);
          progress(r, 'Booked at ' + (r.dial / 10).toFixed(1) + ' s.');
          if (r.step === 3) r.dial = 156;
        } else r.note = 'Read the larger delay, add jitter, and compare the result to 16.0.';
      }
      if (k === 'stop' && decision.action === 'stop')
        progress(r, '16.7 would miss the latest dispatch of 16.0.', true);
    }
  }
  return { fresh, show, act, btn, row, plates, plate, tape, visit };
})();
