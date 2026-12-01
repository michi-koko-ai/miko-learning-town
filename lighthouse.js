(function () {
  'use strict';
  const E = LighthouseEngine,
    C = MikoFlow.clean,
    root = document.querySelector('#light'),
    ids = Object.keys(LighthouseBook),
    names = ['Mail run', 'Fog machine', 'Ferry knots', 'Bottle room'],
    cache = new Map(),
    work = new Map();
  let id = '',
    s = null,
    notice = '';
  const path = (k, t) => 'miko-light-v1/' + t + '/' + k;
  function read(k, t) {
    try {
      return JSON.parse(localStorage.getItem(path(k, t)));
    } catch {
      return null;
    }
  }
  function write(k, t, val) {
    try {
      localStorage.setItem(path(k, t), JSON.stringify(val));
    } catch {}
  }
  function initial(k) {
    const basic = {
      cursor: 0,
      seed: E.startingSeed,
      phase: 'sail',
      picks: [],
      answers: [],
      seen: [],
      runs: [],
    };
    if (k === 'beam') return { ...basic, pin: '', answer: '', position: 4 };
    if (k === 'fog') return { ...basic, phase: 'weather', length: 5, hard: 0, reader: 'quick' };
    if (k === 'relay') return { ...basic, task: 0, receipts: [] };
    return { ...basic, phase: 'raw', bottled: [], audit: [] };
  }
  const toggle = (xs, v) => (xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v]);
  function save() {
    work.set(id, s);
    write(id, 'work', s);
  }
  function stamp() {
    s.done = true;
    write(id, 'stamp', true);
  }
  const b = (op, v, label, on, cls = '') =>
    `<button type="button" data-op="${op}" data-v="${C(v)}" class="${cls}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${C(label)}</button>`;
  const prime = (op, label) => b(op, '', label, undefined, 'brass'),
    row = (...items) => '<div class="rope-row">' + items.join('') + '</div>';
  const door = (k, label, cl = '') =>
    `<a class="${cl}" href="${location.search}#${k}">${label}</a>`;
  const call = (title, words) =>
    `<div class="telegram"><h2>${C(title)}</h2><p>${C(words)}</p></div>`;
  function shelf() {
    return `<details class="charts-shelf"><summary>Research charts and keeper’s shelf</summary><ul>${LighthouseSources.map(([n, u]) => `<li><a href="${u}">${C(n)}</a></li>`).join('')}</ul></details>`;
  }
  function home() {
    const next = ids.find((k) => !read(k, 'stamp')) || 'beam';
    root.innerHTML = `<section class="harbor-postcard"><img src="assets/long-scroll-lighthouse.webp" alt="Michi unwinds a sea chart beside Koko’s brass lantern in a lighthouse overlooking the bay."><div class="port-sign"><small>Michi &amp; Koko’s ferry service</small><h1>Long Scroll <br>Lighthouse</h1><p>One ferry, nine scroll buoys, and a lamp assignment buried in the middle of the log.</p>${door(next, 'Launch the mailboat →', 'brass')}</div></section><nav class="berth-doors">${ids.map((k, i) => door(k, `<span class="ticket-mark" aria-hidden="true">${['⚓', '≋', '⌁', '✧'][i]}</span><span><small>${LighthouseBook[k].rank}</small><strong>${LighthouseBook[k].name}</strong><em>${LighthouseBook[k].topic}</em></span>`, 'berth-door')).join('')}</nav>${shelf()}`;
  }
  const textSlip = (c) => `${c.id} · ${c.subject} · ${c.field} → ${c.value} · ${c.when}`;
  const fleet = (c) => {
    const key = JSON.stringify(c);
    if (!cache.has(key)) cache.set(key, E.fleet(c));
    return cache.get(key);
  };
  function relayWorld() {
    return E.relay(s.charter?.active ? s.charter.seed : s.seed);
  }
  function shipSheet() {
    if (id === 'beam') return E.voyage(s.seed, 9, s.phase === 'sail' ? 4 : s.position).deck;
    if (id === 'relay') return relayWorld().deck;
    if (id === 'bottle') return E.relay(s.seed).deck;
    return [];
  }
  function cabin() {
    const card = shipSheet()[s.cursor];
    return `<div class="pilots"><span><b>Buoy ${s.cursor + 1}</b> · ${C(card.id)}</span>${b('left', '', '‹ Previous buoy')}${b('right', '', 'Next buoy ›')}${prime('open', 'Open scroll')}</div><div class="opened-slip" aria-live="polite">${s.open === card.id ? `<small>Signed log entry</small><strong>${C(card.subject)} · ${C(card.field)} → ${C(card.value)}</strong><span>${C(card.when)} assignment · stamp ${C(card.id)}</span>` : 'The scroll is rolled up. Sail to a buoy and open its log entry.'}</div>`;
  }
  function receiptList(runs) {
    return `<div class="trial-board"><div class="trial-head"><span>Passage</span><span>Answer</span><span>Citation</span><span>Both</span></div>${runs
      .map(({ name, c }) => {
        const f = fleet(c);
        return `<div><strong>${C(name)}</strong><span>${f.answer}/${f.total}</span><span>${f.evidence}/${f.total}</span><span>${f.joint}/${f.total}</span></div>`;
      })
      .join('')}</div>`;
  }
  function beam() {
    const v = E.voyage(s.seed, 9, 4);
    if (s.phase === 'sail')
      return (
        call(
          'Deliver the lens named in the log.',
          `Find the current lens for ${v.subject}. Open scrolls until you find the signed order, clip its stamp, and signal the color to Michi.`,
        ) +
        cabin() +
        row(
          prime('pin', 'Clip this stamp'),
          `<span class="clip-line">Clipped · ${C(s.pin || 'none')}</span>`,
        ) +
        row(
          ...E.colors.map((c) => b('color', c, c, s.answer === c)),
          prime('deliver', 'Light the lens'),
        )
      );
    const next = ['Near start', 'Middle', 'Near end'],
      pos = [1, 4, 7],
      title =
        s.phase === 'control'
          ? 'Sail the two control crossings.'
          : 'Move the same slip through the log.';
    return (
      call(
        title,
        s.phase === 'control'
          ? 'Run the oracle with only the signed order, then send the same reader with a closed book. Count all 30 voyages in each column.'
          : 'Choose a berth for the signed slip, then send 30 paired voyages. The edge reader opens buoys 1, 2, 8 and 9. The rest of each voyage stays fixed.',
      ) +
      (s.phase === 'sweep'
        ? row(
            ...pos.map((n, i) => b('move', n, next[i] + ' · ' + (n + 1), s.position === n)),
            prime('sweep', 'Send the ferry fleet'),
          )
        : row(
            b('control', 'oracle', 'Give the signed slip only'),
            b('control', 'closed', 'Close the book'),
          )) +
      receiptList(s.runs) +
      (s.latest
        ? `<details class="manifest"><summary>Inspect a ferry receipt</summary>${receipt(fleet(s.latest).rows[0])}</details>`
        : '')
    );
  }
  function receipt(r) {
    return `<p>${C(r.question)}</p><p>Read stamps · ${C(r.thinking.visible.join(', ') || 'none')}. Delivered ${C(r.thinking.answer.join(', ') || 'abstain')} · cited ${C(r.thinking.evidence.join(', ') || 'none')}.</p><p>Verified order · ${C(r.expected.answer.join(', '))} from ${C(r.expected.evidence.join(', '))}.</p>`;
  }
  function addRun(name, c) {
    s.runs = s.runs.filter((r) => r.name !== name);
    s.runs.push({ name, c });
    s.latest = c;
  }
  function beamAction(op, val) {
    if (s.phase === 'sail') {
      if (op === 'pin') {
        if (!s.open) {
          notice = 'Open this scroll before clipping its stamp.';
          return;
        }
        s.pin = s.open;
      }
      if (op === 'color') s.answer = val;
      if (op === 'deliver') {
        const v = E.voyage(s.seed, 9, 4),
          g = E.score(v.want, { answer: [s.answer], evidence: [s.pin] });
        if (!g.joint) {
          notice = g.answer
            ? 'The color matches. Check the signed record for this route.'
            : 'Check the current lens entry and clip the corresponding stamp.';
          return;
        }
        s.phase = 'sweep';
        s.open = null;
        notice = 'The ferry made port. Now test where the reader loses the same slip.';
      }
      return;
    }
    if (op === 'move') {
      s.position = Number(val);
      s.cursor = s.position;
    }
    if (op === 'sweep' && s.phase === 'sweep') {
      addRun('Buoy ' + (s.position + 1), { position: s.position });
      notice = 'Fleet returned. Compare the counts and inspect one receipt.';
      if (s.runs.length === 3) s.phase = 'control';
    }
    if (op === 'control' && s.phase === 'control') {
      addRun(
        val === 'oracle' ? 'Oracle' : 'Closed book',
        val === 'oracle'
          ? { position: 4, reader: 'edges', oracle: true }
          : { position: 4, reader: 'closed' },
      );
      if (s.runs.length === 5) {
        stamp();
        notice = 'All five crossings are recorded, including every abstention.';
      }
    }
  }
  function historic() {
    const d = E.chart;
    return `<figure class="paper-chart"><figcaption><b>RULER v3 · Mistral-v0.2 (7B)</b><span>Mean accuracy over 13 tasks · Hsieh et al., Table 3 (2024)</span></figcaption><svg viewBox="0 0 490 131" role="img" aria-label="Mean task accuracy at 4K, 8K, 16K, 32K, 64K and 128K tokens: 93.6, 91.2, 87.2, 75.4, 49.0 and 13.8 percent"><path d="M35 16V102H455" stroke="#b5c7ba" fill="none"/><path d="M35 ${103 - 0.85 * d.threshold}H455" stroke="#a45f4e" stroke-dasharray="4 4"/><polyline fill="none" stroke="#3c7b83" stroke-width="2.6" points="${d.scores.map((n, i) => 40 + 79 * i + ',' + (103 - n * 0.85)).join(' ')}"/>${d.scores.map((n, i) => `<circle cx="${40 + i * 79}" cy="${103 - n * 0.85}" r="3.5" fill="#225f62"/><text x="${40 + i * 79}" y="${95 - n * 0.85}">${n}%</text><text x="${40 + i * 79}" y="120">${d.lengths[i]}K</text>`).join('')}</svg><small>Target context length (tokens) · dashed line at 85.6% · <a href="https://arxiv.org/html/2404.06654#S4.T3">Table 3</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small></figure>`;
  }
  function fog() {
    if (s.phase === 'history')
      return (
        call(
          'Set the historical marker.',
          'The authors used 85.6% as their reference threshold. Which is the longest tested length where this published mean still reaches it?',
        ) +
        historic() +
        row(...E.chart.lengths.map((k) => b('chart', k, k + 'K tokens')))
      );
    const d = E.voyage(s.seed, s.length, Math.floor(s.length / 2), s.hard),
      weather = s.phase === 'weather';
    return (
      call(
        weather ? 'Unroll the fog bank.' : 'Wind the decoy reel.',
        weather
          ? 'Keep the decoy dial at zero and use the six-slip quick reader. Launch a fleet at each of the three lengths. The current lens stays in the middle.'
          : 'Hold length at nine slips. Launch a clear baseline, then substitute two former assignments. Send the quick reader and the date-checking reader through the same fog.',
      ) +
      `<div class="fog-panel"><fieldset><legend>Scroll length</legend>${[5, 9, 17].map((n) => b('length', n, n + ' slips', s.length === n)).join('')}</fieldset><fieldset><legend>Former assignments</legend>${[0, 2, 4].map((n) => b('hard', n, String(n), s.hard === n)).join('')}</fieldset><fieldset><legend>Six-slip reader</legend>${b('reader', 'quick', 'Quick', s.reader === 'quick')}${b('reader', 'dated', 'Date-checking', s.reader === 'dated')}</fieldset></div><div class="scroll-track" aria-label="Diagram of the log, with the first six slips in the reading window">${d.deck.map((r, i) => `<span class="${i < 6 ? 'within' : ''} ${i === d.position ? 'gold' : ''}" title="${C(textSlip(r))}">${i + 1}</span>`).join('')}</div><p class="legend-strip">Teal · six-slip beam &nbsp; ◆ · current order at ${d.position + 1} of ${s.length} &nbsp; · ${s.length * 5} record fields.</p>` +
      prime('launch', 'Launch this fleet') +
      receiptList(s.runs) +
      (s.latest
        ? `<details class="manifest" open><summary>First crossing under the last settings</summary>${receipt(fleet(s.latest).rows[0])}</details>`
        : '')
    );
  }
  function fogAction(op, val) {
    if (op === 'chart') {
      if (Number(val) !== 16) {
        notice = 'Read the reported accuracy at 16K and 32K against the dashed threshold.';
        return;
      }
      stamp();
      notice = 'The published 16K marker is tied to this model, task mix and threshold.';
      return;
    }
    if (op === 'length' || op === 'hard') s[op] = Number(val);
    if (op === 'reader') s.reader = val;
    if (op !== 'launch') return;
    if (s.phase === 'weather' && (s.hard !== 0 || s.reader !== 'quick')) {
      notice = 'For the length sweep, freeze the quick reader and zero former assignments.';
      return;
    }
    if (
      s.phase === 'decoys' &&
      (s.length !== 9 || ![0, 2].includes(s.hard) || (s.hard === 0 && s.reader !== 'quick'))
    ) {
      notice =
        'Use nine slips. Start clear with the quick reader or use two former assignments with either reader.';
      return;
    }
    const config = { length: s.length, hard: s.hard, reader: s.reader };
    addRun(
      s.phase === 'weather' ? 'Length · ' + s.length : 'Decoys ' + s.hard + ' · ' + s.reader,
      config,
    );
    const r = fleet(config);
    notice = `Fleet returned with ${r.joint} grounded deliveries out of ${r.total}.`;
    if (s.phase === 'weather' && s.runs.length === 3) {
      s.phase = 'decoys';
      s.length = 9;
      s.hard = 0;
      s.reader = 'quick';
      notice += ' Now repeat the nine-slip baseline for the decoy experiment.';
    }
    if (s.phase === 'decoys' && s.runs.length === 6) {
      s.phase = 'history';
      notice += ' Compare these local receipts with a published measurement.';
    }
  }
  const tasks = ['locker', 'flags', 'lamp'];
  function taskPrompt(task, subject) {
    return {
      locker: 'Which locker belongs to ' + subject + '?',
      flags: 'Which two flags fly at ' + subject + '?',
      lamp: 'Which lamp does ' + subject + ' open through its locker and key?',
    }[task];
  }
  function directory(world) {
    const ch = s.charter;
    if (!ch?.active) return '';
    const opened = world.deck.find((c) => c.id === s.open),
      next = opened?.field === 'locker' ? 'key' : opened?.field === 'key' ? 'lamp' : null;
    return (
      '<section class="charter-desk"><h3>Extra mail charter ' +
      s.charterCount +
      '</h3><p>Scan the harbor yourself or ring the directory for matching buoy numbers. Each lookup and each opened scroll costs one bell.</p>' +
      row(
        b('index', 'dock', 'Find locker slips for ' + world.subject),
        next ? b('index', 'next', 'Find ' + next + ' slips for ' + opened.value) : '',
      ) +
      (ch.matches
        ? '<div class="rope-row"><b>Directory · ' +
          C(ch.subject) +
          '</b>' +
          ch.matches.map((i) => b('goto', i, 'Sail to ' + (i + 1))).join('') +
          '</div>'
        : '') +
      '<small>' +
      ch.lookups +
      ' index calls · ' +
      ch.opens +
      ' scroll reads</small> ' +
      b('return', '', 'Return to port') +
      '</section>'
    );
  }
  function startCharter() {
    s.charterCount = (s.charterCount || 0) + 1;
    s.charter = {
      active: true,
      seed: (s.seed + 59 * s.charterCount) >>> 0,
      lookups: 0,
      opens: 0,
      matches: null,
    };
    s.cursor = 0;
    s.task = 2;
    s.picks = [];
    s.answers = [];
    s.seen = [];
    s.open = null;
    notice = 'A new dock, key and lamp assignment are ready.';
  }
  function relayView() {
    const r = relayWorld(),
      task = tasks[s.task],
      field = task === 'flags' ? 'flag' : task,
      options = [...new Set(r.deck.filter((c) => c.field === field).map((c) => c.value))].sort();
    return (
      call(
        taskPrompt(task, r.subject),
        'Sail to each buoy you need. Open its scroll and tie the stamp to your line. Signal the value or full set of values supported by the current entries.',
      ) +
      directory(r) +
      cabin() +
      row(prime('tie', 'Tie or untie this stamp'), b('unlace', '', 'Untie all stamps')) +
      `<div class="knot-line"><strong>Evidence line</strong>${s.picks.length ? s.picks.map((v, i) => `<span>${i + 1} · ${C(v)}</span>`).join('') : '<em>No knots yet</em>'}</div>` +
      row(
        ...options.map((c) => b('value', c, c, s.answers.includes(c))),
        prime('send', 'Deliver this signal'),
      )
    );
  }
  function relayAction(op, val) {
    const r = relayWorld(),
      task = tasks[s.task];
    if (op === 'return' && s.charter?.active) {
      s.charter.active = false;
      notice = 'Returned to the lighthouse.';
      return;
    }
    if (op === 'index' && s.charter?.active) {
      const opened = r.deck.find((c) => c.id === s.open),
        field = val === 'dock' ? 'locker' : { locker: 'key', key: 'lamp' }[opened?.field];
      if (!field) return;
      const subject = val === 'dock' ? r.subject : opened.value;
      s.charter.lookups++;
      s.charter.matches = r.deck.flatMap((c, i) =>
        c.subject === subject && c.field === field ? [i] : [],
      );
      s.charter.subject = subject;
      notice = 'The directory returns buoy numbers. Open a scroll to verify its date and value.';
      return;
    }
    if (op === 'goto' && s.charter?.matches?.includes(Number(val))) {
      s.cursor = Number(val);
      s.open = null;
      return;
    }
    if (op === 'tie') {
      if (!s.open) {
        notice = 'Open the scroll at this buoy first.';
        return;
      }
      s.picks = toggle(s.picks, s.open);
    }
    if (op === 'unlace') s.picks = [];
    if (op === 'value') s.answers = toggle(s.answers, val);
    if (op === 'send') {
      const got = { answer: [...s.answers], evidence: [...s.picks] },
        g = E.score(r.goals[task], got);
      if (!s.charter?.active) s.receipts.push({ task, got, grade: g });
      if (!g.joint) {
        notice = `Value set ${g.answer ? 'matches' : 'needs work'} · evidence set ${g.evidence ? 'matches' : 'needs work'}. Open the current slips and try again.`;
        return;
      }
      if (s.charter?.active) {
        s.charter.active = false;
        s.lastFare = {
          route: r.subject,
          lamp: got.answer[0],
          looks: s.charter.lookups,
          reads: s.charter.opens,
        };
        notice = 'Charter delivered. A fresh voyage is waiting at the quay.';
        return;
      }
      if (s.task === 2) {
        stamp();
        notice = 'All three questions used exactly the same nine slips.';
      } else {
        s.task++;
        s.picks = [];
        s.answers = [];
        s.open = null;
        notice = 'Signal received. The harbor log stays fixed for the next question.';
      }
    }
  }
  function auditPanel(r) {
    return `<div class="bottle-result"><b>${C(r.policy)} · ${r.depth}-hop reader</b><span>Necessary edges retained · ${r.retained.length}/3</span><span>Crossed ${r.got.evidence.length} edge(s) · answer ${C(r.got.answer[0] || 'abstain')}</span><strong>${C(r.cause)}</strong><details><summary>Open the exact answer-turn context</summary><ul>${r.visible.map((c) => `<li>${C(textSlip(c))}</li>`).join('')}</ul></details></div>`;
  }
  function bottle() {
    const r = E.relay(s.seed);
    const captions = {
      raw: [
        'Test the raw ship log.',
        'Send the three-hop reader across the full ledger. Keep its route fixed for the next crossing.',
      ],
      labels: [
        'Try the label summary.',
        'The label keeper copies every entry except locker-to-key assignments. Seal that policy, then inspect exactly which slips the reader receives.',
      ],
      repair: [
        'Pack a three-slip rescue bottle.',
        `Find the current dock → locker → key → lamp chain for ${r.subject}. Sail, open a scroll and tuck its stamp into the bottle. Only three slips fit.`,
      ],
      short: [
        'Turn down the reader.',
        'The same rescue bottle goes back out. Give the reader only one hop and inspect the surviving evidence.',
      ],
      diagnose: [
        'Find the two breaks.',
        'Choose the run that lost an edge during compaction, then choose the run whose reader stopped with all three edges present.',
      ],
    };
    let h = call(...captions[s.phase]);
    if (s.phase === 'repair')
      h +=
        cabin() +
        row(prime('tuck', 'Tuck or remove this slip'), b('empty', '', 'Empty the bottle')) +
        `<div class="knot-line bottle-line"><b>Bottle · ${s.bottled.length}/3</b>${s.bottled.map((v) => `<span>${C(v)}</span>`).join('')}</div>`;
    if (s.phase !== 'diagnose')
      h += prime(
        'cross',
        {
          raw: 'Read the raw log',
          labels: 'Read the label summary',
          repair: 'Launch the rescue bottle',
          short: 'Send the one-hop reader',
        }[s.phase],
      );
    else
      h += row(
        ...(s.diagnosis ? ['raw', 'bottle-3', 'bottle-1'] : ['raw', 'labels', 'bottle-3']).map(
          (v) =>
            b(
              'cause',
              v,
              {
                raw: 'Raw log',
                labels: 'Label summary',
                'bottle-3': 'Bottle · 3 hops',
                'bottle-1': 'Bottle · 1 hop',
              }[v],
            ),
        ),
      );
    return h + s.audit.map(auditPanel).join('');
  }
  function bottleAction(op, val) {
    if (op === 'tuck') {
      if (!s.open) {
        notice = 'Open a buoy scroll before putting it in the bottle.';
        return;
      }
      if (s.bottled.length >= 3 && !s.bottled.includes(s.open)) {
        notice = 'Three scrolls fill the bottle. Remove one or empty it first.';
        return;
      }
      s.bottled = toggle(s.bottled, s.open);
    }
    if (op === 'empty') s.bottled = [];
    if (op === 'cause') {
      if ((!s.diagnosis && val !== 'labels') || (s.diagnosis && val !== 'bottle-1')) {
        notice = 'Compare retained edges with crossed edges in the receipts.';
        return;
      }
      if (!s.diagnosis) {
        s.diagnosis = true;
        notice = 'The label summary lost an edge. Now choose the reader that stopped early.';
      } else {
        stamp();
        notice = 'Manifest ready. Both misses have a different recorded cause.';
      }
      return;
    }
    if (op !== 'cross') return;
    const [policy, depth, next] = {
      raw: ['raw', 3, 'labels'],
      labels: ['labels', 3, 'repair'],
      repair: ['bottle', 3, 'short'],
      short: ['bottle', 1, 'diagnose'],
    }[s.phase];
    const trip = E.signal(s.seed, policy, depth, s.bottled);
    if (s.phase === 'repair' && !trip.grade.joint) {
      s.repairMisses = [...(s.repairMisses || []), trip];
      notice = `This bottle preserved ${trip.retained.length}/3 required edges. Check the current routes and open the scroll that bridges the gap.`;
      return;
    }
    s.audit.push(trip);
    s.phase = next;
    notice = 'Crossing logged. The receipt lists every slip available to the answerer.';
  }
  function ledger() {
    return {
      format: 'miko-lighthouse/1',
      reader: 'deterministic local readers',
      unit: 'five record fields per slip',
      experiments: s.audit,
      subject: E.relay(s.seed).subject,
      seed: s.seed,
      raw: E.relay(s.seed).deck,
      repairTrials: s.repairMisses || [],
      positionFleets: (read('beam', 'work')?.runs || []).map((v) => ({
        name: v.name,
        ...fleet(v.c),
      })),
      fogFleets: (read('fog', 'work')?.runs || []).map((v) => ({ name: v.name, ...fleet(v.c) })),
    };
  }
  const resultText = {
    beam: 'The edge reader found the moved slip near each end and missed it in the middle. The oracle and closed-book controls show how this local reader behaves with all and none of the needed evidence.',
    fog: 'The quick reader exhausted its six-slip window on the long log and followed a former assignment in the decoy fog. The date-checking reader recovered the current record in the fixed nine-slip log.',
    relay:
      'One lookup, two flags and three linked edges all came from the same ledger. Each delivery matched both its answer and its supporting stamps.',
    bottle:
      'The label summary lost the bridge from locker to key. The one-hop reader received all three edges and still stopped early. Open either receipt to inspect the evidence.',
  };
  function done() {
    const next = ids[ids.indexOf(id) + 1];
    return `<section class="port-stamp"><span aria-hidden="true">⚓</span><small>Keeper’s stamp earned</small><h2>${C(LighthouseBook[id].name)}</h2><p>${resultText[id]}</p>${s.runs.length ? receiptList(s.runs) : ''}${id === 'fog' ? historic() : ''}${id === 'bottle' ? prime('download', 'Download voyage manifest') + s.audit.map(auditPanel).join('') : ''}${id === 'relay' ? (s.lastFare ? '<p class="fare">' + C(s.lastFare.route) + ' received ' + C(s.lastFare.lamp) + ' · ' + s.lastFare.looks + ' directory call(s) + ' + s.lastFare.reads + ' scroll read(s) = ' + (s.lastFare.looks + s.lastFare.reads) + ' bells.</p>' : '') + prime('charter', 'Take a fresh mail charter') : ''}${next ? door(next, 'Sail to ' + C(LighthouseBook[next].name) + ' →', 'brass') : ''}${b('again', '', 'Sail this room again')}</section>`;
  }
  function draw() {
    const stage = root.querySelector('.stage-work');
    stage.innerHTML =
      s.done && !s.charter?.active ? done() : { beam, relay: relayView, fog, bottle }[id]();
    root.querySelector('#quay-status').textContent = notice;
    const boat = root.querySelector('lighthouse-harbor');
    if (boat) {
      const deck = shipSheet(),
        marked =
          id === 'beam' && s.phase === 'sweep'
            ? [s.position]
            : deck.flatMap((c, i) => (s.seen.includes(c.id) ? [i] : []));
      boat.setState(s.cursor, marked);
    }
  }
  function page() {
    const z = LighthouseBook[id];
    root.innerHTML = `<div class="quay-heading"><small>Long Scroll Lighthouse · ${z.rank}</small><h1>${C(z.name)}</h1></div><nav class="quay-tabs" aria-label="Lighthouse rooms">${ids.map((k, i) => door(k, names[i], k === id ? 'on' : '')).join('')}</nav><div class="quay-layout"><section class="helm">${id === 'fog' ? '' : '<lighthouse-harbor></lighthouse-harbor>'}<div class="stage-work"></div><p id="quay-status" role="status"></p></section><aside class="navigation-book"><h2>Navigator’s log</h2>${MikoFlow.html({ example: z.example, stages: z.steps.map(([label, detail]) => ({ label, detail })) })}<p>${{ beam: 'The ferry uses a visible four-slip edge rule. Its position pattern is calculated from each voyage. Liu and colleagues measured real models on separate tasks.', fog: 'Our fog controls five fields per slip. The historical paper chart uses model tokens and its own 13 tasks. The two scales measure different experiments.', relay: 'Answers and evidence are scored as sets. A lamp delivery needs all three current source stamps even when a guess gets the color right.', bottle: 'A harness decides what survives compaction and what enters the next model call. Inspect the saved input before diagnosing a reader failure.' }[id]}</p><a href="field-note-25.html">Read the lighthouse letter ↗</a></aside></div>${shelf()}`;
    draw();
  }
  function sail(to) {
    const deck = shipSheet();
    if (!deck.length || (s.done && !s.charter?.active)) return;
    s.cursor = Math.max(0, Math.min(deck.length - 1, to));
    s.open = null;
    notice = 'Moored at buoy ' + (s.cursor + 1) + '.';
    save();
    draw();
  }
  root.addEventListener('sail', (e) => {
    if (id && s) sail(e.detail);
  });
  root.addEventListener('keydown', (e) => {
    if (
      e.target.closest('.berth-buttons') &&
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
    ) {
      e.preventDefault();
      const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key];
      sail(s.cursor + delta);
      root.querySelector('[data-berth="' + s.cursor + '"]')?.focus({ preventScroll: true });
    }
  });
  root.addEventListener('click', (e) => {
    const but = e.target.closest('button[data-op]');
    if (!but || !id) return;
    const op = but.dataset.op,
      val = but.dataset.v;
    if (op === 'download') {
      const u = URL.createObjectURL(
          new Blob([JSON.stringify(ledger(), null, 2)], { type: 'application/json' }),
        ),
        a = document.createElement('a');
      a.download = 'miko-lighthouse-manifest.json';
      a.href = u;
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
      return;
    }
    if (op === 'left' || op === 'right') {
      sail(s.cursor + (op === 'left' ? -1 : 1));
      root.querySelector('[data-op="' + op + '"]')?.focus({ preventScroll: true });
      return;
    }
    if (op === 'charter' && id === 'relay' && s.done) startCharter();
    else if (op === 'again') {
      const prev = s.seed;
      s = initial(id);
      s.seed = prev + 103;
      notice = 'Fresh voyage ready. The saved course stamp stays in your passport.';
    } else if (op === 'open') {
      const card = shipSheet()[s.cursor];
      s.open = card.id;
      if (s.charter?.active) s.charter.opens++;
      if (!s.seen.includes(card.id)) s.seen.push(card.id);
      notice = 'Unrolled the signed slip at buoy ' + (s.cursor + 1) + '.';
    } else if (!s.done || s.charter?.active)
      ({ beam: beamAction, fog: fogAction, relay: relayAction, bottle: bottleAction })[id](op, val);
    save();
    const y = scrollY;
    draw();
    const focus = [...root.querySelectorAll('.stage-work button')].find(
      (n) => n.dataset.op === op && n.dataset.v === val,
    );
    (focus || root.querySelector('.stage-work button,.stage-work a'))?.focus({
      preventScroll: true,
    });
    scrollTo(0, y);
  });
  function route() {
    id = location.hash.slice(1);
    notice = '';
    if (ids.includes(id)) {
      s = work.get(id) || read(id, 'work') || initial(id);
      page();
    } else {
      id = '';
      home();
    }
    scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();
})();
