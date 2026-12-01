/* Five festival encounters. Each action changes a manifest, clock, balance or claim. */
const LanternLessons = (() => {
  const E = LanternEngine,
    f = E.fraction,
    rows = E.log(),
    six = rows.slice(0, 6),
    summary = E.evaluate(six);
  const btn = (a, label, v = '', kind = '') =>
    '<button type="button" data-a="' +
    a +
    '" data-v="' +
    v +
    '" class="' +
    kind +
    '">' +
    label +
    '</button>';
  const table = (heads, body) =>
    '<div class="tablewrap"><table><thead><tr>' +
    heads.map((x) => '<th scope="col">' + x + '</th>').join('') +
    '</tr></thead><tbody>' +
    body.map((r) => '<tr>' + r.map((x) => '<td>' + x + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>';
  const foe = {
    draw: ['🦋', 'Ticket Moth'],
    mail: ['👻', 'Echo Sprite'],
    weights: ['🔔', 'Bell Golem'],
    mirror: ['🎭', 'Mirror Spirit'],
    bridge: ['🌙', 'Moon Keeper'],
  };
  const targets = { draw: 2, mail: 2, weights: 3, mirror: 6, bridge: 3 };
  function encounter(id, cleared, hearts) {
    return (
      '<div class="dojo" aria-hidden="true"><span class="dojo-michi"></span><span class="sparks">✦</span><span class="dojo-foe">' +
      foe[id][0] +
      '</span></div><div class="encounter"><span class="foe">' +
      foe[id][0] +
      '</span><span><strong>' +
      foe[id][1] +
      '</strong><small>' +
      Array.from(
        { length: targets[id] },
        (_, i) => '<i aria-hidden="true" class="bead ' + (i < cleared ? 'lit' : '') + '"></i>',
      ).join('') +
      ' ' +
      cleared +
      ' / ' +
      targets[id] +
      ' seals lit · Michi ' +
      hearts +
      ' / 3 hearts</small></span></div>'
    );
  }
  function sample(s) {
    const round = s.cleared || 0,
      wheel = s.wheel ?? 15,
      draw = s.draw ?? 0;
    return E.dispatch({
      wheel,
      draw,
      context: round === 0 ? 'Fresh' : 'Archive',
      reward: Number(round === 0 ? draw < wheel : draw >= wheel),
    });
  }
  function draw(s) {
    const n = s.cleared || 0,
      w = s.wheel ?? 15,
      stage = s.phase || 0,
      r = sample(s),
      slip = (s.draw ?? 0) + 1;
    return (
      '<h2>Draw a tool ticket</h2><p>' +
      (n === 0 ? 'Today’s lantern weather' : 'An old parade record') +
      ' · ' +
      r.context +
      ' request. Each slip is equally likely. Set the number of Scout slips, then pull the drawer.</p><div class="actions">' +
      [5, 10, 15]
        .map((q) =>
          btn('wheel', q + ' Scout / ' + (20 - q) + ' Archive', q, q === w ? 'selected' : ''),
        )
        .join('') +
      '</div><div class="lantern-wheel">' +
      Array.from(
        { length: 20 },
        (_, i) =>
          '<span class="slip ' +
          (i >= w ? 'archive' : '') +
          ' ' +
          (stage && i + 1 === slip ? 'picked' : '') +
          '">' +
          (i + 1) +
          '</span>',
      ).join('') +
      '</div><p class="legend">Green slips open Scout. Peach slips open Archive.</p>' +
      (!stage
        ? btn('pull', 'Pull a slip', '', 'primary')
        : '<div class="machine">Slip ' +
          slip +
          ' · dispatched ' +
          E.acts[r.a] +
          ' · recorded probability ' +
          f(r.p) +
          ' · festival-v1</div>') +
      (stage === 1
        ? btn('run', 'Run ' + E.acts[r.a] + ' and open its receipt', '', 'primary')
        : stage === 2
          ? '<div class="socket-row">' +
            r.observed
              .map(
                (v, i) =>
                  '<div class="socket"><small>' +
                  E.acts[i] +
                  '</small><b>' +
                  (v === null ? '?' : v) +
                  '</b></div>',
              )
              .join('') +
            '</div><p>File the unopened tool’s reward.</p>' +
            btn('cover', 'Verified failure', 0) +
            ' ' +
            btn('cover', 'Unseen · cover its socket', 1)
          : '')
    );
  }
  function mail(s) {
    const round = s.cleared || 0,
      asOf = round ? 13 : 10,
      marks = s.marks || {};
    return (
      '<h2>Deliver the clock tags</h2><p>Freeze the ledger at tick <b>' +
      asOf +
      '</b>. Give each request the result available by that cutoff. The logger probabilities on the dispatch receipts stay fixed.</p>' +
      table(
        ['ID', 'Dispatch', 'Verifier mail'],
        E.mail.map((r) => [
          r.id,
          'Tick ' + r.at + ' · ' + E.acts[r.a] + ' · p ' + f(r.p),
          r.events.length ? 'Tick ' + r.events[0].at + ' · reward ' + r.events[0].r : 'No envelope',
        ]),
      ) +
      E.mail
        .map(
          (r) =>
            '<div class="socket-row"><strong>File ' +
            r.id +
            '</strong>' +
            ['1', '0', 'pending']
              .map((v) =>
                btn(
                  'mail',
                  v === 'pending' ? 'Pending' : v,
                  r.id + '-' + v,
                  marks[r.id] === v ? 'selected' : '',
                ),
              )
              .join('') +
            '</div>',
        )
        .join('') +
      btn('sort', 'Stamp this cutoff', '', 'primary')
    );
  }
  function tickets(list, selected = []) {
    return (
      '<div class="scroll-list">' +
      list
        .map(
          (r) =>
            '<button type="button" data-a="match" data-v="' +
            r.id +
            '" aria-pressed="' +
            selected.includes(r.id) +
            '" class="' +
            (selected.includes(r.id) ? 'selected' : '') +
            '"><small>#' +
            r.id +
            ' · ' +
            r.x +
            '</small><strong>' +
            E.acts[r.a] +
            '</strong><small>reward ' +
            r.r +
            ' · p ' +
            f(r.p) +
            '</small></button>',
        )
        .join('') +
      '</div>'
    );
  }
  function weights(s) {
    const phase = s.cleared || 0;
    if (phase === 0)
      return (
        '<h2>Light the matching tickets</h2><p>Target rule · Fresh → Scout, Archive → Archive. A matching failure still contributes weight. Tap the tickets whose logged action matches the target, then ring.</p>' +
        tickets(six, s.selected || []) +
        '<div class="actions">' +
        btn('weigh', 'Ring the match bell', '', 'primary') +
        '</div>'
      );
    const rare = phase === 2;
    return (
      '<h2>' +
      (rare ? 'Tune the rare-action bell' : 'Balance the two estimates') +
      '</h2>' +
      table(
        ['Row', 'Weight', 'Weighted reward'],
        summary.terms.map((t) => [t.id, f(t.w), f(t.ips)]),
      ) +
      (rare
        ? '<p>In another logger a matching action has probability 1/20. Give a verified success its ordinary IPS weight.</p>' +
          [1, 4, 20].map((v) => btn('rare', String(v), v)).join(' ')
        : '<p>The reward pan carries 4 units. Set both divisors before balancing.</p>' +
          ['ips', 'snips']
            .map(
              (k) =>
                '<div class="socket-row"><b>' +
                k.toUpperCase() +
                '</b>' +
                ['4', '6', '16/3']
                  .map((v) => btn('divisor', v, k + '-' + v, s[k] === v ? 'selected' : ''))
                  .join('') +
                '</div>',
            )
            .join('') +
          btn('balance', 'Balance both pans', '', 'primary'))
    );
  }
  function mirror(s) {
    const idx = s.cleared || 0,
      r = six[idx],
      t = summary.terms[idx];
    return (
      '<h2>Temper shield piece ' +
      (idx + 1) +
      '</h2><p>Ticket #' +
      r.id +
      ' · ' +
      r.x +
      ' · used ' +
      E.acts[r.a] +
      ' · target ' +
      E.acts[r.target] +
      '. The reward model was trained outside these six test tickets.</p>' +
      table(
        ['Target prediction', 'Logged prediction', 'Observed reward', 'Weight'],
        [[f(t.direct), f(r.qLogged), r.r, f(t.w)]],
      ) +
      '<div class="machine"><b>Direct prediction + correction</b><p>Choose the signed correction w × (reward − logged prediction).</p>' +
      ['0', '4/15', '8/15', '-4/5', '4/5'].map((v) => btn('forge', v, v)).join(' ') +
      '</div><div class="stamp-strip">' +
      summary.terms
        .slice(0, idx)
        .map((t) => '<span class="chip">' + f(t.dr) + '</span>')
        .join('') +
      '</div>'
    );
  }
  function bridge(s) {
    const n = s.cleared || 0;
    if (n === 0)
      return (
        '<h2>Find the unsupported door</h2><p>Target · Fresh → Scout, Archive → Archive, Sealed → Archive. Inspect the old logger’s action probabilities. Which guest type has a closed target door?</p>' +
        table(
          ['Context', 'P(Scout)', 'P(Archive)'],
          [rows[0], rows[3], rows[6]].map((r) => [r.x, ...r.mu.map(f)]),
        ) +
        '<div class="actions">' +
        E.groups.map((g) => btn('support', g, g)).join('') +
        '</div>'
      );
    if (n === 1)
      return (
        '<h2>Repair the report</h2><p>Choose what you can report using this log. The two Sealed tickets both ran Scout.</p><div class="actions">' +
        btn('scope', 'Publish a full original-policy estimate', 'invent') +
        btn('scope', 'Restrict the original target to six supported tickets', 'slice') +
        btn('scope', 'Change the target to Scout for Sealed tickets', 'alternate') +
        '</div>'
      );
    const alternate = s.scope === 'alternate',
      sample = alternate
        ? rows.map((r) =>
            r.x === 'Sealed' ? { ...r, target: 0, support: true, direct: 0.4, posted: 1 } : r,
          )
        : six,
      rate = s.lambda;
    const caption = alternate
      ? 'Eight rows · revised target uses Scout for Sealed'
      : 'Six rows · original target on Fresh and Archive';
    if (rate === undefined)
      return (
        '<h2>Price the promise</h2><p>' +
        caption +
        '. Choose the reward units you will spend per posted coin. Commit this rate before revealing outcomes.</p>' +
        ['0.1', '0.25'].map((v) => btn('rate', v + ' units per coin', v)).join(' ')
      );
    const r = E.evaluate(sample, +rate),
      opts = [r.ips, r.utility, r.ips + +rate * r.posted];
    return (
      '<h2>Redeem the bridge charm</h2><p>' +
      caption +
      '. Scout costs one coin and Archive costs three. Prices are fixed on the signboard.</p>' +
      table(
        ['IPS success', 'Mean posted cost', 'Locked rate'],
        [[f(r.ips), f(r.posted), f(+rate)]],
      ) +
      '<p>Choose the declared utility · success − rate × mean posted cost.</p>' +
      opts.map((v) => btn('utility', f(v), f(v))).join(' ')
    );
  }
  const views = { draw, mail, weights, mirror, bridge };
  function cohort(s) {
    const batch = s.batch,
      run = batch ? E.newCohort(batch.seed, batch.slots) : null;
    return (
      '<section class="machine"><h3>Open the sealed archive</h3><p>Run a fresh group of eight dated requests through two local tools. Scout reads today’s board. Archive looks up the requested day. Set Archive’s share of twenty slips before dispatch.</p><div class="actions">' +
      [0, 1, 5, 10]
        .map((n) => btn('share', n + ' / 20', n, (s.share ?? 5) === n ? 'selected' : ''))
        .join('') +
      '</div>' +
      btn('cohort', 'Dispatch eight new guests') +
      (run
        ? '<p>Seed ' +
          run.seed +
          ' · Archive share ' +
          run.archiveSlips +
          '/20 · ' +
          run.matches +
          ' observed target actions.</p>' +
          table(
            ['Day', 'Chosen tool', 'p', 'Result day', 'Verified'],
            run.log.map((r) => [r.id, E.acts[r.a], f(r.p), r.answer.day, r.r]),
          ) +
          '<p>' +
          (run.estimate.identified
            ? 'Ordinary IPS for always choosing Archive on this new group = ' +
              f(run.estimate.ips) +
              '. ' +
              (run.matches
                ? 'A tiny group may give a noisy estimate.'
                : 'The policy has support, but this draw contains zero matching actions. Its numerical estimate is uninformative.')
            : 'No Archive support. The target value is unidentified under this logger.') +
          '</p>'
        : '') +
      '</section>'
    );
  }
  function view(id, s) {
    const n = s.cleared || 0;
    return (
      encounter(id, n, s.hearts ?? 3) +
      (s.hearts === 0
        ? '<div class="gift">Koko caught Michi. Your lit seals are safe. ' +
          btn('snack', 'Eat a mooncake') +
          '</div>'
        : n >= targets[id]
          ? '<div class="gift"><strong>' +
            LanternBook[id].reward +
            ' earned</strong><p>' +
            {
              draw: 'Two guests, two chosen-tool receipts. Each unopened reward stayed unseen.',
              mail: 'At tick 10, two outcomes were pending. At tick 13, one had matured into a verified failure.',
              weights:
                'The supported slice gives IPS = 2/3, SNIPS = 3/4 and effective sample size = 4. A rare matching action can dominate a small log.',
              mirror:
                'Six pieces sum to 67/15. Their mean is 67/90, including the negative piece. This estimate is a teaching result on six tickets.',
              bridge: 'Your report carries its target, population and price convention.',
            }[id] +
            '</p>' +
            (id === 'draw' && s.receipts
              ? table(
                  ['Guest', 'Draw', 'Tool', 'p at dispatch', 'Reward'],
                  s.receipts.map((r) => [r.context, r.slip, r.action, f(r.p), r.reward]),
                )
              : '') +
            (id === 'bridge' ? cohort(s) : '') +
            btn('practice', 'Play this floor again') +
            '</div>'
          : views[id](s))
    );
  }
  function act(id, s, a, v) {
    const n = s.cleared || 0;
    function light(msg) {
      s.cleared = n + 1;
      return { msg, win: s.cleared === targets[id], ok: true };
    }
    const say = (msg, ok = false) => ({ msg, ok });
    if (a === 'practice') return { reset: true, msg: 'The spirit has set out a fresh puzzle.' };
    if (id === 'bridge' && n === targets[id] && a === 'share') {
      s.share = +v;
      return say('Archive share selected for the next group.', true);
    }
    if (id === 'bridge' && n === targets[id] && a === 'cohort') {
      s.batch = { seed: ((s.batch?.seed || 0) % 9999) + 1, slots: s.share ?? 5 };
      return say(
        'A new dated cohort ran. The original eight receipts stay in their original report.',
        true,
      );
    }
    if (n >= targets[id]) return say('This floor is clear.');
    if (id === 'draw') {
      if (a === 'wheel') {
        if (s.phase) return say('The drawn ticket keeps its action-time probabilities.');
        s.wheel = +v;
        return say('The twenty slips have been redistributed.', true);
      }
      if (a === 'pull') {
        const byte = new Uint8Array(1);
        do {
          crypto.getRandomValues(byte);
        } while (byte[0] >= 240);
        s.draw = byte[0] % 20;
        s.phase = 1;
        return say('Koko saved the logging probability before the outcome arrived.', true);
      }
      if (a === 'run') {
        s.phase = 2;
        const r = sample(s);
        const outcome =
          n === 0
            ? [
                'Scout read the dated weather board. Forecast verified.',
                'Archive returned yesterday’s forecast. Date check failed.',
              ]
            : [
                'Scout found the current parade board. The old entry was missing.',
                'Archive returned the dated parade record. Entry verified.',
              ];
        return say(outcome[r.a], true);
      }
      if (a === 'cover') {
        if (v !== '1') return say('The other tool never ran. The moth cannot verify a failure.');
        const r = sample(s);
        s.receipts = [
          ...(s.receipts || []),
          {
            context: r.context,
            action: E.acts[r.a],
            p: r.p,
            reward: r.observed[r.a],
            slip: s.draw + 1,
          },
        ];
        s.phase = 0;
        delete s.draw;
        delete s.wheel;
        return light('The unseen socket is sealed.');
      }
    }
    if (id === 'mail') {
      if (a === 'mail') {
        const [k, value] = v.split('-');
        s.marks = { ...s.marks, [k]: value };
        return say('Envelope ' + k + ' tagged ' + value + '.', true);
      }
      if (a === 'sort') {
        const cutoff = n ? 13 : 10,
          bad = E.mail.find((r) => s.marks?.[r.id] !== E.mailAt(r, cutoff));
        if (bad)
          return say(
            'Check ' +
              bad.id +
              ' against tick ' +
              cutoff +
              '. An envelope arriving later is still pending here.',
          );
        s.marks = {};
        return light('Clock ' + cutoff + ' reconciled.');
      }
    }
    if (id === 'weights') {
      if (a === 'match') {
        s.selected = s.selected || [];
        s.selected = s.selected.includes(+v)
          ? s.selected.filter((x) => x !== +v)
          : [...s.selected, +v];
        return say('Match marks updated.', true);
      }
      if (a === 'weigh') {
        if (six.some((r) => (s.selected || []).includes(r.id) !== (r.a === r.target)))
          return say('Compare tool identity with the target, including failures.');
        return light('Rows 1, 3, 4 and 6 match.');
      }
      if (a === 'divisor') {
        const [k, value] = v.split('-');
        s[k] = value;
        return say('Divisor fitted.', true);
      }
      if (a === 'balance') {
        if (s.ips !== '6' || s.snips !== '16/3')
          return say('IPS counts all six rows. SNIPS totals their importance weights.');
        return light('The two gauges read 2/3 and 3/4.');
      }
      if (a === 'rare') {
        if (v !== '20')
          return say(
            'A deterministic target puts probability 1 on its chosen action. Divide 1 by 1/20.',
          );
        return light(
          'A single rare match weighs twenty. The finite-sample estimate can fluctuate sharply.',
        );
      }
    }
    if (id === 'mirror' && a === 'forge') {
      const t = summary.terms[n];
      if (v !== f(t.correction))
        return say(
          t.w
            ? 'Keep the sign of reward minus the logged prediction, then multiply by ' +
                f(t.w) +
                '.'
            : 'A nonmatch has zero correction. Keep the direct prediction.',
        );
      return light('Piece ' + (n + 1) + ' = ' + f(t.direct) + ' + (' + v + ') = ' + f(t.dr) + '.');
    }
    if (id === 'bridge') {
      if (a === 'support')
        return v === 'Sealed'
          ? light('The target wants Archive where its logging probability was zero.')
          : say('This context has a positive probability for the target tool.');
      if (a === 'scope') {
        if (v === 'invent')
          return say(
            'A predicted reward cannot create an observed Archive visit behind that sealed door.',
          );
        s.scope = v;
        return light(
          v === 'slice'
            ? 'The claim now covers six supported tickets.'
            : 'The revised policy uses the observed tool in the sealed context.',
        );
      }
      if (a === 'rate') {
        s.lambda = v;
        return say('Rate committed before the reward ledger opened.', true);
      }
      if (a === 'utility') {
        const sub =
          s.scope === 'alternate'
            ? rows.map((r) =>
                r.x === 'Sealed' ? { ...r, target: 0, support: true, direct: 0.4, posted: 1 } : r,
              )
            : six;
        const u = E.evaluate(sub, +s.lambda).utility;
        return v === f(u)
          ? light('File the utility ' + f(u) + ' with its chosen policy and scope.')
          : say('Subtract the locked price of the mean posted cost from the IPS estimate.');
      }
    }
    return say('Choose a control on this floor.');
  }
  return { btn, table, view, act, targets };
})();
