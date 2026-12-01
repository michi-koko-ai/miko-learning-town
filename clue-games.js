const ClueGames = (() => {
  const E = ClueEngine;
  const foes = {
    links: [
      'slime',
      'Twin-Bell Slime',
      'Bronze bell',
      'Bind each glowing name to the right entity.',
    ],
    moths: [
      'moth',
      'Lost Paper Moth',
      'Glow-dust vial',
      'Return the stranded glow before the moths scatter.',
    ],
    well: [
      'tanuki',
      'Scroll Tanuki',
      'Evidence ribbon',
      'Pin a sentence that actually supports your answer.',
    ],
    mend: [
      'kitsune',
      'Thread Kitsune',
      'Jade spindle',
      'Repair the false lookup thread without losing a source.',
    ],
    time: [
      'nekomata',
      'Clock Nekomata',
      'Twin-clock charm',
      'Set world time and knowledge time for each visitor.',
    ],
    chorus: [
      'dragon',
      'Chorus Dragon',
      'Golden atlas',
      'Unite the three archive choirs and name their recurring themes.',
    ],
  };
  const esc = (s) => MikoFlow.clean(s),
    pct = (n) => (n * 100).toFixed(1) + '%';
  const btn = (a, v, t, attrs = '') =>
    '<button type="button" data-a="' +
    a +
    '" data-v="' +
    esc(v) +
    '" ' +
    attrs +
    '>' +
    esc(t) +
    '</button>';
  const row = (...x) => '<div class="choices">' + x.join('') + '</div>';
  const chip = (a, v, t, on) => btn(a, v, t, 'aria-pressed="' + !!on + '"');
  const bars = (names, values) =>
    '<div class="dust-bars">' +
    names
      .map(
        (name, i) =>
          '<div><span>' +
          esc(name) +
          '</span><meter min="0" max="1" value="' +
          values[i] +
          '"></meter><b>' +
          pct(values[i]) +
          '</b></div>',
      )
      .join('') +
    '</div>';
  function init(id) {
    const fields = {
      links: { slots: [], pick: 0 },
      moths: { split: 0, returned: false, iterations: 0, settled: false, leak: false },
      well: { caseNum: 0, page: '', span: -1, answer: '' },
      mend: { edit: '', checked: false },
      time: { order: 0, world: 1, known: 1 },
      chorus: { phase: 0, opened: [], themes: [], local: '' },
    };
    return { hearts: 3, won: false, feedback: '', ...fields[id] };
  }
  const max = { links: 5, moths: 3, well: 2, mend: 3, time: 3, chorus: 5 };
  function progress(id, s) {
    if (s.won) return max[id];
    switch (id) {
      case 'links':
        return E.links.filter((m, i) => s.slots[i] === m.target).length;
      case 'moths':
        return Number(s.returned) + Number(s.settled);
      case 'well':
        return s.caseNum;
      case 'mend':
        return Number(!!s.edit) + Number(s.checked && E.mend(s.edit).checks.every(Boolean));
      case 'time':
        return s.order;
      case 'chorus':
        return s.phase + Math.min(3, s.opened.length);
    }
  }
  function view(id, s) {
    if (s.won) return '';
    if (!s.hearts)
      return (
        '<h3>Campfire rest</h3><p>Koko has warm tea. Restore your hearts and try this floor again.</p>' +
        row(btn('retry', '', 'Rest and retry'))
      );
    if (id === 'links') {
      const m = E.links[s.pick],
        result = E.bindings(s.slots);
      return (
        '<div class="folio"><small>' +
        esc(m.source) +
        ' · Highlighted phrase</small><h3>' +
        esc(m.text) +
        '</h3><p>“' +
        esc(m.context) +
        '”</p></div>' +
        row(...Object.entries(E.entityNames).map(([k, n]) => btn('thread', k, 'Thread to ' + n))) +
        '<h3>Bound index</h3><p class="readout">' +
        esc(
          Object.entries(result.index)
            .map(([k, ids]) => E.entityNames[k] + ' → ' + ids.join(', '))
            .join(' · ') || 'No folios threaded yet.',
        ) +
        '</p><p>Query seeds · ' +
        esc(result.query.map((k) => E.entityNames[k]).join(', ') || 'None yet') +
        '</p>'
      );
    }
    if (id === 'moths') {
      const opts = { dangling: s.leak ? 'drop' : 'return' },
        current = s.settled ? E.walk().p : s.iterations ? E.walk(opts, s.iterations).p : E.seed;
      return (
        '<div class="folio"><small>Stairwell glow</small><p>Koko starts with 48 grains and Poster with 16. At each step one quarter restarts. Poster has no outgoing thread.</p></div>' +
        bars(E.nodes, current) +
        '<p class="readout">Mass remaining · ' +
        pct(current.reduce((a, b) => a + b, 0)) +
        ' · ' +
        (s.settled ? 'settled' : s.iterations + ' steps') +
        '</p>' +
        (!s.returned
          ? '<p>Twelve follow-grains are stranded. Return them in the seed’s 3-to-1 ratio.</p>' +
            row(
              btn('leak', '', 'Try dropping the strays'),
              btn('split', '-3', 'Shift three to Poster'),
              '<b>' + s.split + ' Koko / ' + (12 - s.split) + ' Poster</b>',
              btn('split', '3', 'Shift three to Koko'),
              btn('catch', '', 'Cast return spell'),
            )
          : row(
              btn('tick', '', 'Ring one graph step'),
              btn('settle', '', 'Ring until settled'),
              ...(s.settled
                ? [btn('rank', 'B', 'Cast at Moon Bell'), btn('rank', 'S', 'Cast at Bell Station')]
                : []),
            )) +
        (s.settled ? '<p>Which location has more glow after convergence?</p>' : '')
      );
    }
    if (id === 'well') {
      const c = E.cases[s.caseNum ? 'notes' : 'key'],
        rank = E.ranked(E.walk({ v: c.v }).p),
        page = E.folios.find((f) => f.id === s.page);
      return (
        '<div class="folio"><small>Folio contract ' +
        (s.caseNum + 1) +
        ' / 2</small><h3>' +
        esc(c.question) +
        '</h3></div>' +
        row(
          ...rank.map((r) =>
            chip('page', r.id, 'Pull ' + r.id + ' · ' + r.score.toFixed(3), r.id === s.page),
          ),
        ) +
        (page
          ? '<p>Pin the words you want to cite.</p>' +
            row(...page.spans.map((line, i) => chip('span', i, line, s.span === i)))
          : '') +
        row(
          ...['Moon Bell', 'Bell Station'].map((a) => chip('answer', a, a, s.answer === a)),
          btn('cite', '', 'Cast evidence spell'),
        )
      );
    }
    if (id === 'mend') {
      const result = E.mend(s.edit);
      return (
        '<div class="folio"><small>Disputed thread · E-17</small><p>The linker read “Moon Bell” in P1 as Station. P2 independently records where Koko stored the winter notes.</p></div>' +
        row(
          ...[
            ['unlinkStation', 'Unpick Koko → Station'],
            ['unlinkBell', 'Unpick Koko → Moon Bell'],
            ['removePage', 'Remove winter folio P2'],
          ].map(([k, t]) => chip('edit', k, t, s.edit === k)),
        ) +
        '<table><caption>Spare loom · same seed and restart</caption><thead><tr><th>Folio</th><th>Before</th><th>Preview</th></tr></thead><tbody>' +
        result.before
          .map(
            (r) =>
              '<tr><td>' +
              r.id +
              '</td><td>' +
              r.score.toFixed(4) +
              '</td><td>' +
              (result.after.find((a) => a.id === r.id)?.score.toFixed(4) || 'Removed') +
              '</td></tr>',
          )
          .join('') +
        '</tbody></table>' +
        row(
          btn('audit', '', 'Run three checks', !s.edit ? 'disabled' : ''),
          btn('sign', '', 'Cast repair spell', !s.checked ? 'disabled' : ''),
        ) +
        (s.checked
          ? '<p class="readout">' +
            result.checks
              .map(
                (ok, i) =>
                  (ok ? '✓ ' : '× ') +
                  ['Disputed edge removed', 'Winter source retained', 'Key passage gains'][i],
              )
              .join(' · ') +
            '</p>'
          : '')
      );
    }
    if (id === 'time') {
      const task = E.orders[s.order],
        v = E.ledger(E.dates[s.world], E.dates[s.known]);
      const select = (k, label) =>
        '<label>' +
        label +
        '<select data-clock="' +
        k +
        '">' +
        E.dates
          .map(
            (d, i) =>
              '<option value="' +
              i +
              '" ' +
              (s[k] === i ? 'selected' : '') +
              '>' +
              d.slice(5) +
              '</option>',
          )
          .join('') +
        '</select></label>';
      return (
        '<div class="folio"><small>Visitor ' +
        (s.order + 1) +
        ' / 3</small><h3>' +
        esc(task.label) +
        '</h3></div><div class="clocks">' +
        select('world', 'World date') +
        select('known', 'Reports through') +
        '</div>' +
        '<div class="sources">' +
        v.rows
          .map(
            (e) =>
              '<p><b>' +
              e.id +
              ' · ' +
              e.place +
              '</b> · ' +
              e.valid.slice(5) +
              ' to ' +
              (e.until ? e.until.slice(5) + ' exclusive' : 'open') +
              '<br>' +
              esc(e.text) +
              '</p>',
          )
          .join('') +
        '</div>' +
        '<p class="readout">Clock answer · ' +
        esc(v.selected?.place || 'Unknown at this cutoff') +
        '</p>' +
        row(
          btn('timecite', 'E1', 'Stamp E1'),
          btn('timecite', 'E2', 'Stamp E2'),
          btn('timecite', 'none', 'Stamp unknown'),
        )
      );
    }
    if (id === 'chorus') {
      if (!s.phase)
        return (
          '<div class="folio"><small>Dragon’s first riddle</small><h3>Where was the moon key hidden on 12 May?</h3></div>' +
          row(
            chip('local', 'P1', 'Open local folio P1', s.local === 'P1'),
            chip('local', 'report', 'Read a community summary', s.local === 'report'),
          ) +
          (s.local
            ? '<p class="readout">' +
              esc(
                s.local === 'P1'
                  ? E.folios[0].spans.join(' ')
                  : 'The local report says keys often move around stations.',
              ) +
              '</p>'
            : '') +
          row(btn('localCast', '', 'Cast the source spell'))
        );
      const mapped = E.reduceReports(s.opened);
      return (
        '<div class="folio"><small>Dragon’s final riddle</small><h3>Which problems recur across at least two communities?</h3></div>' +
        row(...E.reports.map((r, i) => btn('map', i, r.id + (s.opened.includes(i) ? ' ✓' : '')))) +
        '<div class="sources">' +
        s.opened
          .map((i) => '<p><b>' + E.reports[i].id + '</b> · ' + esc(E.reports[i].detail) + '</p>')
          .join('') +
        '</div>' +
        (mapped.length
          ? '<p class="readout">' +
            mapped.map((p) => p.theme + ' · ' + p.origins.length + ' communities').join(' / ') +
            '</p>'
          : '') +
        row(
          ...['Rain damage', 'Name confusion', 'Late filing'].map((x) =>
            chip('theme', x, x, s.themes.includes(x)),
          ),
          btn('reduce', '', 'Cast chorus spell'),
        )
      );
    }
  }
  function play(id, s, a, v) {
    let hit = false,
      miss = false,
      note = '',
      won = false;
    if (a === 'retry') return { state: init(id), note: 'Three hearts restored.' };
    if (s.won || !s.hearts) return { state: s };
    if (id === 'links' && a === 'thread' && Object.hasOwn(E.entityNames, v)) {
      s.slots[s.pick] = v;
      const expected = E.links[s.pick];
      if (v === expected.target) {
        hit = true;
        note = 'Thread held. ' + expected.source + ' now reaches ' + E.entityNames[v] + '.';
        if (s.pick === 4) won = E.bindings(s.slots).complete;
        else s.pick++;
      } else {
        miss = true;
        note =
          'The thread reaches ' +
          E.entityNames[v] +
          '. Look again at “' +
          expected.context +
          '” and repair this binding.';
      }
    }
    if (id === 'moths') {
      if (a === 'leak' && !s.returned) {
        s.leak = true;
        s.iterations = 1;
        note = 'Only 52 of 64 grains remain. The missing 12 came from Poster.';
      }
      if (a === 'split' && !s.returned) s.split = Math.min(12, Math.max(0, s.split + Number(v)));
      if (a === 'catch' && !s.returned) {
        if (s.split === 9) {
          s.returned = true;
          s.leak = false;
          s.iterations = 1;
          hit = true;
          note = 'All 64 grains accounted for. The new counts are 21, 18, 18 and 7.';
        } else {
          miss = true;
          note = 'For every four stranded grains, three return to Koko and one to Poster.';
        }
      }
      if (a === 'tick' && s.returned && !s.settled) {
        s.iterations++;
        note = 'Each glow bar now includes a restart and a graph step.';
      }
      if (a === 'settle' && s.returned) {
        s.settled = true;
        hit = true;
        note =
          'The changes are now below the convergence threshold. Compare the two location bars.';
      }
      if (a === 'rank' && s.settled) {
        won = v === 'B';
        miss = !won;
        note = won
          ? 'Moon Bell leads Station. The Lost Paper Moth lands on your hand.'
          : 'Compare Moon Bell and Bell Station in the settled distribution.';
      }
    }
    if (id === 'well') {
      if (a === 'page') {
        s.page = v;
        s.span = -1;
      }
      if (a === 'span') s.span = Number(v);
      if (a === 'answer') s.answer = v;
      if (a === 'cite') {
        const q = E.claim(s.caseNum ? 'notes' : 'key', s.answer, s.page, s.span);
        if (q.pass) {
          hit = true;
          s.caseNum++;
          won = s.caseNum === 2;
          s.page = '';
          s.span = -1;
          s.answer = '';
          note = 'Source and answer agree. The rope brings up the stamped folio.';
        } else {
          miss = true;
          note = q.answer
            ? 'The location fits. Pin the clause that actually records the action.'
            : 'Check who did what and where in the original folio.';
        }
      }
    }
    if (id === 'mend') {
      if (a === 'edit') {
        s.edit = v;
        s.checked = false;
      }
      if (a === 'audit' && s.edit) {
        s.checked = true;
        note = 'The three checks have run on the spare loom.';
      }
      if (a === 'sign' && s.checked) {
        won = E.mend(s.edit).checks.every(Boolean);
        miss = !won;
        note = won
          ? 'Signed E-17. P1 gained relevance and the winter folio is still available.'
          : 'A check failed. Preview another change before signing.';
      }
    }
    if (id === 'time') {
      if (a === 'clock') {
        const [k, n] = v.split('/');
        if (['world', 'known'].includes(k) && E.dates[Number(n)]) s[k] = Number(n);
      }
      if (a === 'timecite') {
        const task = E.orders[s.order],
          sel = E.ledger(E.dates[s.world], E.dates[s.known]).selected;
        if (s.world === task.world && s.known === task.known && v === (sel?.id || 'none')) {
          hit = true;
          s.order++;
          won = s.order === 3;
          note = 'The visitor received ' + sel.place + ' with ' + sel.id + ' for those two dates.';
        } else {
          miss = true;
          note =
            'Match both dates on the visitor’s slip, then stamp the source visible within that interval.';
        }
      }
    }
    if (id === 'chorus') {
      if (a === 'local') s.local = v;
      if (a === 'localCast' && !s.phase) {
        if (s.local === 'P1') {
          s.phase = 1;
          hit = true;
          note = 'The dated folio answers the local riddle.';
        } else {
          miss = true;
          note =
            'A broad summary cannot identify the dated deposit. Open the original local folio.';
        }
      }
      if (a === 'map' && s.phase) {
        const i = Number(v);
        if (E.reports[i] && !s.opened.includes(i)) {
          s.opened.push(i);
          hit = true;
          note = E.reports[i].detail;
        }
      }
      if (a === 'theme' && s.phase)
        s.themes = s.themes.includes(v) ? s.themes.filter((x) => x !== v) : [...s.themes, v];
      if (a === 'reduce' && s.phase) {
        const expected = E.reduceReports([0, 1, 2])
          .filter((p) => p.origins.length >= 2)
          .map((p) => p.theme);
        won =
          s.opened.length === 3 &&
          s.themes.length === expected.length &&
          expected.every((t) => s.themes.includes(t));
        miss = !won;
        note = won
          ? 'The three reports resolve into two recurring themes. The dragon opens the golden atlas.'
          : 'Read all three balconies. Keep every theme with two distinct community sources.';
      }
    }
    if (miss) s.hearts = Math.max(0, s.hearts - 1);
    if (won) s.won = true;
    if (note) s.feedback = note;
    return { state: s, hit: hit || won, miss, note };
  }
  return { foes, max, init, progress, view, play, btn, row, esc };
})();
