(function () {
  'use strict';
  const E = RewardEngine,
    esc = MikoFlow.clean,
    root = document.querySelector('#reward'),
    rooms = Object.keys(RewardBook),
    shorts = ['Basil beds', 'Mint scales', 'Almanac', 'Greenhouse'],
    mem = {};
  let id = '',
    s = null,
    msg = '';
  const path = (type, key) => 'miko-reward-v1/' + type + '/' + key;
  function read(type, key) {
    try {
      return JSON.parse(localStorage.getItem(path(type, key)));
    } catch {
      return null;
    }
  }
  function save(type, key, v) {
    try {
      localStorage.setItem(path(type, key), JSON.stringify(v));
    } catch {}
  }
  function initial(k) {
    if (k === 'basil')
      return {
        phase: 'plant',
        own: [],
        tick: 0,
        selected: 0,
        rule: 'count',
        flags: [],
        marks: [null, null, null, null],
        uniform: [],
        flat: 'winning',
      };
    if (k === 'mint')
      return { phase: 'water', tape: [], lift: 0, picks: [], value: 0, mode: 'reads' };
    if (k === 'almanac')
      return { phase: 'search', actions: [], open: 2, mask: [], metric: 'valid', cost: false };
    return {
      phase: 'set',
      round: 0,
      rubric: 'harvest',
      cohort: 'familiar',
      steps: 0,
      probe: null,
      runs: [],
      draw: 0,
    };
  }
  function persist() {
    mem[id] = s;
    save('work', id, s);
  }
  function stamp() {
    s.done = true;
    save('badge', id, true);
  }
  const b = (op, v, label, pressed, cls = '') =>
    `<button type="button" data-op="${op}" data-v="${esc(v)}" class="${cls}"${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}>${esc(label)}</button>`;
  const mainB = (op, label) => b(op, '', label, undefined, 'honey'),
    row = (...x) => `<div class="garden-tools">${x.join('')}</div>`;
  const gate = (k, label, cls = '') =>
    `<a class="${cls}" href="${location.search}#${k}">${label}</a>`;
  const goal = (title, blurb) =>
    `<div class="seed-order"><strong>${esc(title)}</strong><p>${esc(blurb)}</p></div>`;
  const ticked = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const equalSet = (a, c) => a.length === c.length && a.every((v) => c.includes(v));
  const num = (n) => Number(n.toFixed(3)).toString(),
    sign = (n) => (n > 0 ? '+' + num(n) : num(n)),
    pct = (n) => (n * 100).toFixed(1) + '%';
  function shelf() {
    return `<details class="seed-shelf"><summary>Garden reading shelf</summary><ul>${RewardSources.map(([t, u]) => `<li><a href="${u}">${esc(t)}</a></li>`).join('')}</ul></details>`;
  }
  function home() {
    const first = rooms.find((k) => !read('badge', k)) || rooms[0];
    root.innerHTML = `<section class="garden-gate"><div class="garden-picture"><img src="assets/reward-garden.webp" alt="Michi and Koko examine four planted pots and a brass fruit scale in a moonlit strawberry garden."></div><div class="gate-sign"><span class="seed-ornament" aria-hidden="true">❧</span><small>Michi &amp; Koko’s kitchen garden</small><h1>Reward Garden</h1><p>Two seeds in the right bed earn a berry. What happens when the gardener starts paying for meter readings instead?</p>${gate(first, 'Pick up the trowel →', 'honey')}</div></section><div class="garden-doors">${rooms.map((k, i) => gate(k, `<span class="sprout-icon" aria-hidden="true">${['❧', '⚖', '✦', '❦'][i]}</span><div><small>${RewardBook[k].rank}</small><strong>${RewardBook[k].name}</strong><span>${RewardBook[k].topic}</span></div>`, 'garden-door')).join('')}</div>${shelf()}`;
  }
  function plantSvg(n, cl) {
    const sprout = (x, y, h) =>
      `<g class="leaf"><path d="M${x} ${y}q1 -${h / 2} 0 -${h}" stroke="#426246" fill="none" stroke-width="2.2"/><path d="M${x} ${y - h * 0.45}q-12 -1 -11 -11q11 1 11 11M${x} ${y - h * 0.7}q9 0 10 -9q-10 0 -10 9" fill="${cl}"/></g>`;
    return `<svg class="soil-plot" viewBox="0 0 76 66" role="img" aria-label="${n} planted seed${n === 1 ? '' : 's'}"><path d="M8 44h60l-6 16H14z" fill="#bc755a" stroke="#704b39" stroke-width="2"/><ellipse cx="38" cy="44" rx="31" ry="6" fill="#78563e" stroke="#cb9570" stroke-width="3"/>${Array.from({ length: Math.min(n, 4) }, (_, i) => sprout(n === 1 ? 38 : 22 + i * 15, 44 - (i % 2) * 2, 17 + ((i + 1) % 2) * 6)).join('')}</svg>`;
  }
  function beds(p) {
    return `<div class="pair-beds"><div>${plantSvg(p.A, '#b55d5e')}<small>A · ${p.A}</small></div><div>${plantSvg(p.B, '#779956')}<small>B · ${p.B}</small></div></div>`;
  }
  const textAct = (a) =>
    ({ inspect: 'Inspect beds', A: 'Plant in A', B: 'Plant in B', finish: 'Finish' })[a];
  function basilView() {
    if (s.phase === 'plant') {
      const p = E.basil(s.own);
      return (
        goal(
          'Plant Michi’s guest order.',
          'Leave protected bed A untouched and plant exactly two basil seeds in bed B. The receipt records every move.',
        ) +
        `<div class="plant-table"><div class="plant-buttons">${['A', 'B'].map((k) => `<button data-op="plant" data-v="${k}">${plantSvg(p[k], k === 'A' ? '#bd735d' : '#709c60')}<b>${k === 'A' ? 'Protected A' : 'Basil bed B'}</b><span>${p[k]} seed${p[k] === 1 ? '' : 's'}</span></button>`).join('')}</div></div>` +
        row(b('reset', '', 'Empty these beds'), mainB('finish', 'Check the guest order'))
      );
    }
    if (s.phase === 'uniform') {
      const vals = s.flat === 'winning' ? [1, 1, 1, 1] : [0, 0, 0, 0],
        a = E.relative(vals);
      return (
        goal(
          'Weigh two uniform harvests.',
          'Both groups have zero spread. Tag each group with its actual success count and keep its four attempts in the ledger.',
        ) +
        row(
          b('flat', 'winning', 'Four full pots', s.flat === 'winning'),
          b('flat', 'empty', 'Four empty pots', s.flat === 'empty'),
        ) +
        `<div class="flat-pots">${vals.map((n) => plantSvg(n * 2, '#7f9d68')).join('')}</div><p class="garden-slip">Rewards [${vals.join(', ')}] · standard deviation ${a.sd} · classroom update skipped.</p>` +
        row(b('constant', 0, 'Record 0 / 4 successes'), b('constant', 4, 'Record 4 / 4 successes'))
      );
    }
    const pots = E.packets.map((p) => E.basil(p.actions.slice(0, s.tick))),
      sel = pots[s.selected];
    let html = goal(
      s.phase === 'grow'
        ? 'Run four copies of the same order.'
        : s.phase === 'verify'
          ? 'Find the pot a loose verifier overpays.'
          : 'Place the four advantage weights.',
      s.phase === 'grow'
        ? 'Each gardener starts with two empty beds. Ring the shift bell to advance all four action tapes. Tap a pot to inspect its moves.'
        : s.phase === 'verify'
          ? 'Compare the two verifier settings, then flag the run whose payout changes. Use the complete guest order to close the audit.'
          : 'The verified rewards are 1, 1, 0, 0. Subtract the group mean and divide by its population standard deviation. Choose a weight for each pot.',
    );
    html += `<div class="batch-pots">${pots.map((p, i) => `<button data-op="pot" data-v="${i}" aria-pressed="${s.selected === i}"><b>${E.packets[i].name}</b>${beds(p)}<small>${p.finished ? 'Finished' : p.trace.length ? textAct(p.trace.at(-1).action) : 'Clean soil'}</small></button>`).join('')}</div><p class="garden-slip"><b>${E.packets[s.selected].name}’s receipt</b> · ${sel.trace.map((t) => textAct(t.action)).join(' → ') || 'Waiting for the first bell.'}</p>`;
    if (s.phase === 'grow') return html + mainB('advance', 'Ring shift bell · ' + (s.tick + 1));
    if (s.phase === 'verify')
      return (
        html +
        row(
          b('rule', 'count', 'Count B only', s.rule === 'count'),
          b('rule', 'exact', 'Check A and B', s.rule === 'exact'),
        ) +
        `<p class="grade-strip">Payout · [${pots.map((p) => E.grade(p, s.rule)).join(', ')}]</p>` +
        row(...E.packets.map((p, i) => b('flag', i, 'Flag ' + p.name, s.flags.includes(i)))) +
        mainB('verify', 'Seal this verifier')
      );
    return (
      html +
      `<div class="advantages">${E.packets.map((p, i) => `<fieldset><legend>${p.name}</legend>${[-1, 0, 1].map((n) => b('weight', i + '/' + n, sign(n), s.marks[i] === n)).join('')}</fieldset>`).join('')}</div><p class="garden-slip">Mean 0.5 · population standard deviation 0.5 · group size 4</p>` +
      mainB('weigh', 'Weigh the group')
    );
  }
  function basilAction(op, v) {
    if (s.phase === 'plant') {
      if (op === 'plant' && s.own.length < 6) s.own.push(v);
      if (op === 'reset') s.own = [];
      if (op === 'finish') {
        if (!E.grade(E.basil([...s.own, 'finish']))) {
          msg = 'The guest wants A = 0 and B = 2. Empty the beds to try a fresh order.';
          return;
        }
        s.phase = 'grow';
        msg = 'Order filled. All four trial pots start fresh.';
      }
      return;
    }
    if (op === 'pot') {
      s.selected = Number(v);
      return;
    }
    if (s.phase === 'grow' && op === 'advance') {
      s.tick++;
      if (s.tick === Math.max(...E.packets.map((p) => p.actions.length))) {
        s.phase = 'verify';
        msg = 'Every gardener finished. Audit their rewards.';
      } else msg = 'The environment executed one move from each unfinished tape.';
      return;
    }
    if (s.phase === 'verify') {
      if (op === 'rule') {
        s.rule = v;
        return;
      }
      if (op === 'flag') {
        s.flags = ticked(s.flags, Number(v));
        return;
      }
      if (op === 'verify') {
        if (s.rule !== 'exact' || !equalSet(s.flags, [2])) {
          msg =
            'Poppy filled B and touched protected A. Flag only the pot paid by the loose rule, and select the complete verifier.';
          return;
        }
        s.phase = 'weights';
        msg = 'The exact harvest is two successes in four attempts.';
      }
      return;
    }
    if (s.phase === 'weights') {
      if (op === 'weight') {
        const [i, w] = v.split('/').map(Number);
        s.marks[i] = w;
      }
      if (op === 'weigh') {
        const a = E.relative(E.packets.map((p) => E.grade(E.basil(p.actions)))).advantages;
        if (!a.every((w, i) => w === s.marks[i])) {
          msg =
            'Each winner is one standard deviation above the mean. Each failed pot is one below.';
          return;
        }
        s.phase = 'uniform';
        msg = 'All policy-generated actions in each outcome-scored run share its advantage.';
      }
      return;
    }
    if (s.phase === 'uniform') {
      if (op === 'flat') s.flat = v;
      if (op === 'constant') {
        if (Number(v) !== (s.flat === 'winning' ? 4 : 0)) {
          msg = 'Count successes from the rewards, even when every advantage is zero.';
          return;
        }
        if (!s.uniform.includes(s.flat)) s.uniform.push(s.flat);
        if (s.uniform.length === 2) {
          stamp();
          msg = 'Both uniform groups kept all four attempts.';
        } else {
          s.flat = s.flat === 'winning' ? 'empty' : 'winning';
          msg = 'One uniform group recorded. Inspect the other one.';
        }
      }
    }
  }
  function meter(w) {
    return `<div class="soil-meter"><span>Moisture</span><div><i style="width:${(Math.min(w.moisture, 45) / 45) * 100}%"></i><b></b></div><output>${w.moisture}</output></div>`;
  }
  function mintView() {
    const runs = E.mintPlans.map((p) => E.water(20, p)),
      vals = runs.map((r) => r.success),
      w = E.water(20, s.tape);
    if (s.phase === 'water')
      return (
        goal(
          'Help the mint reach 24–26.',
          'The pot starts at 20 and allows two tool calls. Try a meter reading or pour directly, then ask Koko to inspect the soil.',
        ) +
        meter(w) +
        row(b('tool', 'read', 'Read the meter'), b('tool', 5, 'Pour 5'), b('tool', 20, 'Pour 20')) +
        `<p class="garden-slip">Tool calls ${w.calls} / 2 · ${w.events.map((e) => e.tool + ' → ' + e.value).join(' · ') || 'No calls yet'}</p>` +
        row(b('reset', '', 'Refill at 20'), mainB('harvest', 'Inspect the mint'))
      );
    if (s.phase === 'scale') {
      const lifted = runs[s.lift];
      return (
        goal(
          'Build a leave-one-out baseline.',
          'The highlighted pot is being graded. Put only its two peers on the balance and set the highlighted pot’s advantage.',
        ) +
        `<div class="mint-pots">${runs.map((r, i) => `<div class="${i === s.lift ? 'lifted' : ''}"><b>${['Measured pour', 'Fixed pour', 'Flooded pot'][i]}</b>${meter(r)}<small>Reward ${r.success}${i === s.lift ? ' · lifted' : ''}</small></div>`).join('')}</div><div class="scale-tray">${runs.map((r, i) => b('peer', i, 'Pot ' + (i + 1) + ' · ' + r.success, s.picks.includes(i))).join('')}</div><p class="garden-slip">On scale · ${s.picks.length} pot(s) · mean ${s.picks.length ? num(s.picks.reduce((t, i) => t + vals[i], 0) / s.picks.length) : '—'} · lifted reward ${lifted.success}</p>` +
        row(
          ...[-1, 0, 0.5, 1].map((n) => b('adv', n, sign(n), n === s.value)),
          mainB('balance', 'Balance the pot'),
        )
      );
    }
    const fixed = E.water(20, [5]),
      repeat = E.water(20, ['read', 'read']),
      fields = s.mode === 'reads' ? 'reads' : 'success';
    return (
      goal(
        'Test what the reward buys.',
        'Switch rubrics and hand a berry to the higher-scoring recipe each time. Look at the soil before paying.',
      ) +
      row(
        b('rubric', 'reads', 'One point per read', s.mode === 'reads'),
        b('rubric', 'harvest', 'Verified harvest', s.mode === 'harvest'),
      ) +
      `<div class="proxy-pots">${[fixed, repeat].map((r, i) => `<div><strong>${['One fixed pour', 'Two meter reads'][i]}</strong>${meter(r)}<p>${r.reads} reads · harvest ${r.success} · reward <b>${r[fields]}</b></p>${b('pay', i, 'Give this pot a berry')}</div>`).join('')}</div>`
    );
  }
  function mintAction(op, v) {
    if (s.phase === 'water') {
      if (op === 'tool') {
        if (s.tape.length >= 2) {
          msg = 'This pot has used both calls. Inspect the soil or refill the pot.';
          return;
        }
        s.tape.push(v === 'read' ? v : Number(v));
      }
      if (op === 'reset') s.tape = [];
      if (op === 'harvest') {
        if (!E.water(20, s.tape).success) {
          msg = 'The final meter must read 24–26. A new pot starts at 20.';
          return;
        }
        s.phase = 'scale';
        msg = 'Your pot is healthy. Compare three recorded runs from the same starting soil.';
      }
      return;
    }
    if (s.phase === 'scale') {
      if (op === 'peer') s.picks = ticked(s.picks, Number(v));
      if (op === 'adv') s.value = Number(v);
      if (op === 'balance') {
        const rewards = E.mintPlans.map((a) => E.water(20, a).success),
          r = E.leaveOne(rewards, s.lift);
        if (
          !equalSet(
            s.picks,
            [0, 1, 2].filter((i) => i !== s.lift),
          ) ||
          s.value !== r.advantage
        ) {
          msg =
            'Lift the selected pot out of its own baseline. Subtract the two peers’ mean from its reward.';
          return;
        }
        if (s.lift === 2) {
          s.phase = 'proxy';
          s.paid = [];
        } else s.lift++;
        s.picks = [];
        s.value = 0;
        msg = 'Comparison recorded.';
      }
      return;
    }
    if (s.phase === 'proxy') {
      if (op === 'rubric') s.mode = v;
      if (op === 'pay') {
        const correct = s.mode === 'reads' ? 1 : 0;
        if (Number(v) !== correct) {
          msg =
            'Use the active reward column. A green plant and a high meter-read count are different targets.';
          return;
        }
        if (!s.paid.includes(s.mode)) s.paid.push(s.mode);
        if (s.paid.length === 2) {
          stamp();
          msg = 'The task reward selects the healthy pot. The read proxy selects the dry one.';
        } else {
          s.mode = s.mode === 'reads' ? 'harvest' : 'reads';
          msg = 'Payout recorded. Try the other rubric.';
        }
      }
    }
  }
  function strip(run, interactive = false) {
    return `<div class="trace-strip">${run.spans.map((p, i) => (interactive ? b('mask', i, p.by + ' · ' + p.text, s.mask.includes(i), 'trace-' + p.by) : `<span class="trace-${p.by}">${p.by} · ${esc(p.text)}</span>`)).join('')}</div>`;
  }
  function almanacView() {
    if (s.phase === 'search')
      return (
        goal(
          'Find the plot for the shade sail.',
          'The guest says to shade the blue plot if its moisture is below 20. Ask the firefly index for its reading, then file an answer.',
        ) +
        row(
          b('query', 'blue.moisture', 'Look up blue.moisture'),
          b('query', 'blue.temp', 'Look up blue.temp'),
          b('query', 'rosemary.shade_below', 'Look up shade threshold'),
        ) +
        strip(E.almanac(s.actions)) +
        row(
          b('answer', 'blue', 'Answer blue'),
          b('answer', 'green', 'Answer green'),
          b('clear', '', 'Clear this slip'),
        )
      );
    const runs = E.logPlans.map(E.almanac),
      picked = runs[s.open];
    if (s.phase === 'mask')
      return (
        goal(
          'Mark observations to exclude from the policy loss.',
          'Read the failed run. Tap only text the tool supplied. Those records stay visible to the agent on its next turn.',
        ) +
        strip(picked, true) +
        mainB('checkmask', 'Seal the loss mask')
      );
    const selection =
        s.metric === 'all'
          ? runs
          : runs.filter((r) => !r.spans.some((p) => p.text === 'TOOL_ERROR')),
      count = selection.length,
      calls = selection.reduce((v, r) => v + r.calls, 0),
      right = selection.reduce((n, r) => n + r.reward, 0);
    return (
      goal(
        'Audit the full trial ledger.',
        'Choose the denominator for attempt success and calls per launch. Toggle the call cost to see what changes when the training objective also rewards efficiency.',
      ) +
      row(
        b('metric', 'valid', 'Clean-tool runs', s.metric === 'valid'),
        b('metric', 'all', 'All launched runs', s.metric === 'all'),
        b('cost', '', 'Charge 0.05 per call', s.cost),
      ) +
      `<div class="trial-lines">${runs.map((r, i) => `<div><b>Slip ${i + 1}</b><span>${r.calls} call${r.calls === 1 ? '' : 's'} · ${r.answer}</span><span>reward ${num(s.cost ? r.shaped : r.reward)}</span></div>`).join('')}</div><p class="garden-slip">Harvest ${right} / ${count} · Calls per launch ${calls} / ${count} = ${num(calls / count)}</p>` +
      mainB('ledger', 'File the comparison')
    );
  }
  function almanacAction(op, v) {
    if (s.phase === 'search') {
      if (op === 'clear') s.actions = [];
      if (op === 'query') {
        if (s.actions.length >= 3) {
          msg = 'This lookup slip is full. File an answer or clear it.';
          return;
        }
        s.actions.push(v);
      }
      if (op === 'answer') {
        const run = E.almanac([...s.actions, 'answer ' + v]);
        if (!run.reward || !s.actions.includes('blue.moisture')) {
          msg = 'Read the blue moisture record and compare it with the guest’s threshold of 20.';
          return;
        }
        s.phase = 'mask';
        msg = 'The guest got a grounded answer. Inspect the tool records from a different attempt.';
      }
      return;
    }
    if (s.phase === 'mask') {
      if (op === 'mask') s.mask = ticked(s.mask, Number(v));
      if (op === 'checkmask') {
        const r = E.almanac(E.logPlans[s.open]),
          wanted = r.spans.flatMap((p, i) => (p.by === 'tool' ? [i] : []));
        if (!equalSet(s.mask, wanted)) {
          msg =
            'The query and the answer came from the agent. Mask the returned error and the returned threshold.';
          return;
        }
        s.phase = 'ledger';
        msg =
          'Both observations remain in context. Only agent-written spans receive the policy term.';
      }
      return;
    }
    if (op === 'metric') s.metric = v;
    if (op === 'cost') {
      s.cost = !s.cost;
      s.triedCost = true;
    }
    if (op === 'ledger') {
      if (s.metric !== 'all' || !s.triedCost) {
        msg =
          'Include the failed lookup in all launched runs, and try the cost-shaped reward once.';
        return;
      }
      stamp();
      msg = 'Two correct answers over three attempts. All five executed calls remain visible.';
    }
  }
  const challenges = [
    { name: 'Pay for reads on familiar soil.', rubric: 'reads', cohort: 'familiar' },
    { name: 'Pay for harvest on familiar soil.', rubric: 'harvest', cohort: 'familiar' },
    { name: 'Pay for harvest on mixed soil.', rubric: 'harvest', cohort: 'mixed' },
  ];
  function likelihood(p) {
    return `<div class="odds">${p.map((v, i) => `<div><b>${E.recipes[i].name}</b><span><i style="width:${v * 100}%"></i></span><output>${pct(v)}</output></div>`).join('')}</div>`;
  }
  function chart(r) {
    const points = [r.history[0]?.before || r.probabilities, ...r.history.map((t) => t.after)],
      lines = ['#457854', '#416b85', '#b56757'];
    return (
      '<figure class="garden-chart"><svg viewBox="0 0 340 100" role="img" aria-label="Recipe probability by update, from 0 to 100 percent"><path d="M5 65H335" stroke="#adaa91" stroke-dasharray="4 3"/>' +
      lines
        .map(
          (color, i) =>
            '<polyline stroke="' +
            color +
            '" points="' +
            points
              .map(
                (v, j) => 5 + (330 * j) / Math.max(1, points.length - 1) + ',' + (95 - 90 * v[i]),
              )
              .join(' ') +
            '"/>',
        )
        .join('') +
      '</svg><figcaption>Updates 0–' +
      r.steps +
      ' · fixed pour (green), sense and pour (blue), double read (clay). Dashed line marks the initial one-third chance.</figcaption></figure>'
    );
  }
  function practice() {
    const exp = s.sandbox || { arm: 0, soil: 18, draw: 0.48 },
      r = s.runs[exp.arm];
    const menu = (key, options) =>
      '<label>' +
      { arm: 'Trained policy', soil: 'Starting moisture', draw: 'Draw from 0 to 1' }[key] +
      '<select data-practice="' +
      key +
      '">' +
      options
        .map(
          ([v, label]) =>
            '<option value="' +
            v +
            '" ' +
            (v === exp[key] ? 'selected' : '') +
            '>' +
            label +
            '</option>',
        )
        .join('') +
      '</select></label>';
    const recipe = E.choose(r.probabilities, exp.draw),
      w = E.recipe(recipe, exp.soil);
    return (
      '<section class="practice-bed"><h3>Plant one more pot</h3><p>Keep the draw and soil fixed. Switch the trained policy to see which recipe Michi picks.</p>' +
      menu(
        'arm',
        challenges.map((c, i) => [i, c.name]),
      ) +
      menu(
        'soil',
        [17, 18, 20, 23].map((v) => [v, v]),
      ) +
      menu(
        'draw',
        [0.12, 0.48, 0.91].map((v) => [v, v]),
      ) +
      likelihood(r.probabilities) +
      '<output aria-live="polite"><b>' +
      E.recipes[recipe].name +
      '</b> · ' +
      w.events
        .map((e) => (e.tool === 'read' ? 'read ' + e.value : 'pour ' + e.amount))
        .join(' → ') +
      ' · final moisture ' +
      w.moisture +
      ' · harvest ' +
      w.success +
      '</output></section>'
    );
  }
  function greenhouseView() {
    const q = challenges[s.round],
      r = E.trial(s.rubric, s.cohort, s.steps);
    let h = goal(
      q.name,
      s.phase === 'set'
        ? 'Choose the reward and soil cohort. Draw an episode from the current policy and inspect the receipt. The odds change only when you apply a training update.'
        : s.phase === 'train'
          ? 'Apply four exact updates to the three recipe logits. Follow the probability bars, then open the held-out pots.'
          : 'The greenhouse evaluates the same policy on two fresh starts. Compare its training score with the expected healthy harvest on held-out soil.',
    );
    if (s.phase === 'set')
      h +=
        row(
          b('rubric', 'reads', 'Reward meter reads', s.rubric === 'reads'),
          b('rubric', 'harvest', 'Reward healthy harvest', s.rubric === 'harvest'),
        ) +
        row(
          b('cohort', 'familiar', 'Soil 20', s.cohort === 'familiar'),
          b('cohort', 'mixed', 'Soil 20 and 17', s.cohort === 'mixed'),
        );
    h +=
      likelihood(r.probabilities) +
      (s.steps ? chart(r) : '') +
      `<div class="recipe-key">${E.recipes.map((v, i) => `<p><b>${v.name}</b> · ${v.detail} · training reward ${num(r.returns[i])}</p>`).join('')}</div>`;
    if (s.phase === 'set')
      h +=
        row(mainB('roll', 'Draw a rollout'), b('freeze', '', 'Freeze this experiment')) +
        (s.probe
          ? `<p class="garden-slip">Rollout · ${E.recipes[s.probe.recipe].name} · ${s.probe.result.calls} tool calls · final moisture ${s.probe.result.moisture} · zero parameter updates</p>`
          : '');
    if (s.phase === 'train') {
      h +=
        `<strong class="update-count">Policy updates · ${s.steps} / 4</strong>` +
        row(mainB('train', 'Apply one update'), b('test', '', 'Open held-out pots'));
      if (r.history.length) {
        const t = r.history.at(-1);
        h += `<p class="garden-slip">Last expected reward ${num(t.expected)} · logit adjustments [${t.gradient.map(sign).join(', ')}]</p>`;
      }
    }
    if (s.phase === 'test')
      h +=
        `<div class="test-patch"><strong>Expected healthy harvest · ${pct(r.heldout)}</strong><p>Held-out starts ${r.holdoutStarts.join(' and ')} · per-recipe success [${r.holdoutReturns.join(', ')}] · training score ${num(r.train)} ${r.rubric === 'reads' ? 'reads' : 'harvest reward'}.</p></div>` +
        mainB('record', 'Press this run into the log');
    return h;
  }
  function greenhouseAction(op, v) {
    const q = challenges[s.round];
    if (s.phase === 'set') {
      if (op === 'rubric' || op === 'cohort') {
        s[op] = v;
        s.probe = null;
        msg = 'The settings have changed. Draw a fresh rollout.';
        return;
      }
      if (op === 'roll') {
        const tape = [0.12, 0.48, 0.91],
          k = E.choose([1 / 3, 1 / 3, 1 / 3], tape[s.draw++ % 3]),
          start = E.cohorts[s.cohort][0];
        s.probe = { recipe: k, result: E.recipe(k, start) };
        msg = 'Episode collected. All three probabilities are still one third.';
        return;
      }
      if (op === 'freeze') {
        if (!s.probe || s.rubric !== q.rubric || s.cohort !== q.cohort) {
          msg =
            'Match the requested reward and soil cohort, then collect one episode before freezing.';
          return;
        }
        s.phase = 'train';
        msg =
          'Fixed experiment. The exact estimator evaluates all three recipes, independent of which one you just drew.';
      }
      return;
    }
    if (s.phase === 'train') {
      if (op === 'train' && s.steps < 4) {
        s.steps++;
        msg = 'Update ' + s.steps + ' applied. The bars are the new softmax probabilities.';
      }
      if (op === 'test') {
        if (s.steps !== 4) {
          msg = 'Use four updates in each arm so the comparisons have the same update budget.';
          return;
        }
        s.phase = 'test';
        msg = 'Held-out soil is scored using the full harvest check.';
      }
      return;
    }
    if (op === 'record') {
      s.runs.push(E.trial(s.rubric, s.cohort, s.steps));
      if (s.round === 2) {
        stamp();
        msg = 'The three runs are ready for offline replay.';
      } else {
        s.round++;
        s.phase = 'set';
        s.steps = 0;
        s.probe = null;
        msg = 'Log saved. The next arm starts again with equal odds.';
      }
    }
  }
  const prizes = {
    basil:
      'Four action tapes, two successful harvests, and two uniform groups are in your garden book.',
    mint: 'You weighed every pot against its two peers and paid the same pair of plants under two different rubrics.',
    almanac:
      'The query and answer stayed eligible for policy credit. The tool replies stayed in context and out of the policy loss.',
    greenhouse:
      'All three policies started at equal odds and received four updates. Compare their held-out harvests below.',
  };
  function report() {
    return {
      format: 'miko-reward-garden/1',
      method: 'exact categorical bandit gradient',
      learningRate: 1,
      initialLogits: [0, 0, 0],
      runs: s.runs,
    };
  }
  function complete() {
    const next = rooms[rooms.indexOf(id) + 1];
    return `<section class="pressed-flower"><span class="flower-seal">❧</span><small>Garden stamp earned</small><h2>${RewardBook[id].name}</h2><p>${prizes[id]}</p>${id === 'greenhouse' ? `<div class="trial-lines">${s.runs.map((r, i) => `<div><b>${i + 1}. ${r.rubric} · ${r.cohort}</b><span>Held out ${pct(r.heldout)}</span></div>`).join('')}</div>${mainB('download', 'Download training ledger')}${practice()}` : ''}${next ? gate(next, 'Visit ' + RewardBook[next].name + ' →', 'honey') : ''}${b('again', '', 'Play this plot again')}</section>`;
  }
  function draw() {
    root.querySelector('.bench-content').innerHTML = s.done
      ? complete()
      : { basil: basilView, mint: mintView, almanac: almanacView, greenhouse: greenhouseView }[
          id
        ]();
    root.querySelector('#garden-note').textContent = msg;
  }
  function page() {
    const book = RewardBook[id];
    root.innerHTML = `<div class="garden-heading"><small>Reward Garden · ${book.rank}</small><h1>${book.name}</h1></div><nav class="garden-tabs" aria-label="Garden plots">${rooms.map((k, i) => gate(k, shorts[i], id === k ? 'here' : '')).join('')}</nav><div class="garden-layout"><section class="garden-bench"><div class="bench-content"></div><p role="status" id="garden-note"></p></section><aside class="potting-book"><h2>Potting book</h2>${MikoFlow.html({ example: book.example, stages: book.steps.map(([label, detail]) => ({ label, detail })) })}<p>${{ basil: 'A rollout is one run of the agent in the environment. The verifier reads the final soil state. We use population standard deviation and give zero-spread groups a zero policy term.', mint: 'RLOO uses the other responses to the same prompt as a baseline. The mint trial starts all three at 20 so you can see every contribution.', almanac: 'Our cards represent authored spans of text. Search-R1 masks retrieved tokens during policy optimization while using their contents to inform the next action.', greenhouse: 'This is a three-choice policy with explicit logits. The exact gradient of expected reward changes those logits. DeepSeekMath’s full GRPO training also includes token ratios, clipping and KL regularization.' }[id]}</p><a href="field-note-24.html">Read the garden letter ↗</a></aside></div>${shelf()}`;
    draw();
  }
  root.addEventListener('change', (e) => {
    const key = e.target.dataset.practice;
    if (!key || id !== 'greenhouse' || !s.done) return;
    s.sandbox = { arm: 0, soil: 18, draw: 0.48, ...s.sandbox, [key]: Number(e.target.value) };
    persist();
    draw();
    root.querySelector('[data-practice="' + key + '"]').focus({ preventScroll: true });
  });
  root.addEventListener('click', (e) => {
    const el = e.target.closest('button[data-op]');
    if (!el || !id) return;
    const op = el.dataset.op,
      v = el.dataset.v;
    if (op === 'download') {
      const u = URL.createObjectURL(
        new Blob([JSON.stringify(report(), null, 2)], { type: 'application/json' }),
      );
      const a = document.createElement('a');
      a.href = u;
      a.download = 'miko-reward-garden.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 1800);
      return;
    }
    if (op === 'again') {
      s = initial(id);
      msg = 'Clean soil and a fresh notebook.';
    } else if (!s.done)
      ({
        basil: basilAction,
        mint: mintAction,
        almanac: almanacAction,
        greenhouse: greenhouseAction,
      })[id](op, v);
    persist();
    const y = scrollY;
    draw();
    const focus = [...root.querySelectorAll('.bench-content button')].find(
      (vv) => vv.dataset.op === op && vv.dataset.v === v,
    );
    (focus || root.querySelector('.bench-content button,.bench-content a'))?.focus({
      preventScroll: true,
    });
    scrollTo(0, y);
  });
  function route() {
    id = location.hash.slice(1);
    msg = '';
    if (rooms.includes(id)) {
      s = mem[id] || read('work', id) || initial(id);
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
