const VectorRooms = (() => {
  const V = VectorSearch,
    q = [0, 0],
    all = V.exact(q, V.points),
    ids = Object.keys(V.points),
    scores = { C: 98, N: 85, A: 51 };
  const btn = (k, text, off = false) =>
    '<button type="button" data-act="' +
    k +
    '" ' +
    (off ? 'disabled' : '') +
    '>' +
    text +
    '</button>';
  const row = (...buttons) => '<div class="actions">' + buttons.join('') + '</div>';
  function ribbon(items) {
    return (
      '<div class="ribbon">' +
      (items.length
        ? items.map((s) => '<b>' + s + '</b>').join('<span aria-hidden="true">→</span>')
        : '<i>Empty tray</i>') +
      '</div>'
    );
  }
  const cards = (pairs) =>
    '<div class="readouts">' +
    pairs
      .map(([n, t]) => '<div><small>' + n + '</small><strong>' + t + '</strong></div>')
      .join('') +
    '</div>';
  function fresh() {
    return {
      step: 0,
      seen: [],
      thread: [],
      opened: [],
      exp: [],
      picked: [],
      given: [],
      stamps: [],
      note: '',
      done: false,
    };
  }
  const finish = (r, note) => {
    r.done = true;
    r.note = note;
  };
  const pinboard = (r) =>
    '<div class="ruler" aria-label="Coordinate garden showing squared L2 distances"><span class="yaxis">y ↑</span><span class="xaxis">x →</span><span class="query" title="Query at (0,0)">☾ q</span>' +
    ids
      .map((k) => {
        const [x, y] = V.points[k],
          seen = r.seen.includes(k);
        return (
          '<button data-act="measure:' +
          k +
          '" style="left:' +
          (15 + x * 0.182) +
          '%;bottom:' +
          (14 + y * 0.235) +
          '%" title="Measure ' +
          k +
          '">' +
          k +
          (seen ? ' · ' + V.distance(V.d2(q, V.points[k])) : ' ✧') +
          '</button>'
        );
      })
      .join('') +
    '</div>';
  const trace = (r) => V.layer(q, r.step === 0 ? 1 : 3);
  function show(id, r) {
    if (id === 'metric') {
      if (r.step === 0)
        return (
          '<h2>Measure the fireflies</h2><p>Tap each light to measure squared distance from the moon. Thread their IDs from nearest to farthest.</p>' +
          pinboard(r) +
          ribbon(r.thread) +
          row(
            ...ids.map((k) =>
              btn('thread:' + k, 'Thread ' + k, !r.seen.includes(k) || r.thread.includes(k)),
            ),
            btn('undo', 'Lift last bead'),
            btn('seal', 'Seal distance ribbon'),
          )
        );
      const metric = r.step === 1 ? 'dot' : 'cosine',
        x = V.similarity([1, 0], [3, 4], metric),
        y = V.similarity([1, 0], [0.8, 0], metric);
      return (
        '<h2>Turn the metric lens</h2><p>Same two vectors, query (1,0). Choose the higher similarity for the active lens.</p>' +
        cards([
          ['Active lens', metric],
          ['X · (3,4)', x],
          ['Y · (0.8,0)', y],
        ]) +
        row(btn('win:X', 'Hang X'), btn('win:Y', 'Hang Y'))
      );
    }
    if (id === 'cells') {
      const run = V.ivf(Math.min(2, r.step + 1));
      return (
        '<h2>Lift the paper screens</h2><p>Query −0.10. The left centroid is −1 and the right is +1. Lift screens in centroid order, then carry the nearest visible record to Koko.</p>' +
        cards([
          ['Probe lanterns', r.opened.length + ' / ' + run.lists.length],
          [
            'Left · centroid d² = 0.81',
            r.opened.includes('L') ? 'P · −0.80 · d² 0.49' : 'screen closed',
          ],
          [
            'Right · centroid d² = 1.21',
            r.opened.includes('R') ? 'X · +0.01 · d² 0.0121' : 'screen closed',
          ],
        ]) +
        row(btn('open:L', 'Lift left screen'), btn('open:R', 'Lift right screen')) +
        row(btn('deliver:P', 'Carry P'), btn('deliver:X', 'Carry X')) +
        ribbon(r.stamps)
      );
    }
    if (id === 'bridge') {
      const t = trace(r),
        v = t.steps[r.exp.length - 1],
        open = v ? v.frontier : ['E'];
      return (
        '<h2>Follow the search lantern</h2><p>Expand the nearest queued node. Bowl width ' +
        (r.step === 0 ? 1 : 3) +
        '. The hand-linked base layer starts at E.</p>' +
        cards([
          ['Navigation links', 'C—A—E—B—N'],
          ['Frontier · nearest first', open.join(' · ') || 'empty'],
          ['Retained best', (v ? v.best : ['E']).join(' · ')],
        ]) +
        ribbon(r.exp) +
        row(
          ...ids.map((k) => btn('expand:' + k, k + ' · ' + V.distance(V.d2(q, V.points[k])))),
          btn('close', 'Seal this bowl'),
        )
      );
    }
    if (id === 'tray') {
      const candidates = V.layer(q, r.step === 0 ? 1 : 3).candidates;
      return (
        '<h2>Fill the candidate tea tray</h2><p>Turn over each admitted card to score it. Lift the highest-scoring admitted card, then stamp the two recall results against target N.</p>' +
        cards([
          ['IDs admitted', candidates.join(', ')],
          ['Geometric target', 'N'],
          ['Cards turned', r.picked.join(', ') || 'none'],
        ]) +
        row(
          ...['N', 'C', 'A'].map((k) =>
            btn('peek:' + k, r.picked.includes(k) ? k + ' · ' + scores[k] : 'Turn ' + k),
          ),
        ) +
        row(...['N', 'C', 'A'].map((k) => btn('rank:' + k, 'Lift ' + k))) +
        ribbon(r.given) +
        (r.given.length
          ? row(...['0/0', '1/0', '1/1'].map((v) => btn('recall:' + v, 'Candidate / final · ' + v)))
          : '')
      );
    }
    const labels = [
      'Global top-one',
      'Global top-two',
      'Red-only exact scan',
      'Index m17@7 → canonical m17@8',
      'Index m17@7 → canonical tombstone',
    ];
    return (
      '<h2>Work the revision lantern</h2><p>' +
      [
        'Pull the global top-one card, then slide the red lens over it.',
        'Overfetch the first two global cards, then filter red.',
        'Turn the red lens before the scan. Choose the exact nearest eligible ID.',
        'The stored card says tea closes at five. Inspect the canonical row and resolve it.',
        'The same old result arrived after deletion. Inspect the new canonical receipt.',
      ][Math.min(r.step, 4)] +
      '</p>' +
      cards([
        ['Lens', labels[Math.min(r.step, 4)]],
        ['Receipt', r.opened.join(' · ') || 'shutter closed'],
      ]) +
      row(btn('inspect', r.step < 3 ? 'Open search shutter' : 'Ring the revision bell')) +
      (r.step < 3
        ? row(
            btn('keep:empty', 'Carry an empty tray'),
            btn('keep:C', 'Carry red C'),
            btn('keep:N', 'Carry blue N'),
          )
        : row(
            btn('keep:old', 'Read the index text'),
            btn('keep:fresh', 'Fetch current revision'),
            btn('keep:drop', 'Suppress the record'),
          )) +
      ribbon(r.stamps)
    );
  }
  function act(id, r, k) {
    if (r.done || typeof k !== 'string') return;
    const [action, v] = k.split(':');
    if (id === 'metric') {
      if (r.step === 0) {
        if (action === 'measure' && ids.includes(v)) {
          if (!r.seen.includes(v)) r.seen.push(v);
          const [x, y] = V.points[v].map((n) => n / 100);
          r.note =
            v +
            ' = (' +
            x +
            ', ' +
            y +
            '). d² = ' +
            x +
            '² + ' +
            y +
            '² = ' +
            V.distance(V.d2(q, V.points[v])) +
            '.';
        }
        if (action === 'thread' && r.seen.includes(v) && !r.thread.includes(v)) r.thread.push(v);
        if (k === 'undo') r.thread.pop();
        if (k === 'seal') {
          if (r.thread.join() === all.join()) {
            r.step++;
            r.note = 'N is closest. Koko swaps the ruler for a similarity lens.';
          } else
            r.note =
              'Measure all five. Sort by the squared-distance number. Lift the last bead to revise.';
        }
      } else if (action === 'win') {
        const expected = r.step === 1 ? 'X' : 'Y';
        if (v !== expected) {
          r.note = 'Read the two similarity scores. Choose the larger one.';
          return;
        }
        r.step++;
        if (r.step === 3) finish(r, 'The metric lens reversed the ranking.');
        else r.note = 'Now normalize both vectors and use cosine similarity.';
      }
    } else if (id === 'cells') {
      const run = V.ivf(r.step + 1);
      if (action === 'open') {
        if (v !== run.lists[r.opened.length]) {
          r.note = 'Check the remaining probe budget and the centroid order.';
          return;
        }
        r.opened.push(v);
        r.note = 'The record behind this screen is now eligible.';
      }
      if (action === 'deliver') {
        if (r.opened.length !== run.lists.length || v !== run.candidates[0]) {
          r.note = 'Spend this run’s probe budget and compare only the visible records.';
          return;
        }
        r.stamps.push(r.step + 1 + ' probe' + (r.step ? 's' : '') + ' → ' + v);
        r.opened = [];
        r.step++;
        if (r.step === 2) finish(r, 'The nearest item lived in the farther centroid’s list.');
        else r.note = 'Rewind. Koko lights a second probe lantern.';
      }
    } else if (id === 'bridge') {
      const t = trace(r);
      if (action === 'expand') {
        if (v !== t.expanded[r.exp.length]) {
          r.note =
            'Read the nearest item in the frontier. An unvisited node across a dropped bridge cannot be expanded.';
          return;
        }
        r.exp.push(v);
        const event = t.steps[r.exp.length - 1];
        r.note =
          'Opened ' +
          v +
          '. Admitted ' +
          (event.admitted.join(', ') || 'none') +
          '; passed over ' +
          (event.skipped.join(', ') || 'none') +
          '.';
      }
      if (k === 'close') {
        if (r.exp.length !== t.expanded.length) {
          r.note = 'There are still reachable candidates in the frontier.';
          return;
        }
        r.step++;
        r.exp = [];
        if (r.step === 2) finish(r, 'E, A, C, B, N. Retaining the farther bridge recovered N.');
        else r.note = 'The narrow search returned C. Try width three on exactly the same links.';
      }
    } else if (id === 'tray') {
      const cs = V.layer(q, r.step === 0 ? 1 : 3).candidates,
        ranked = V.rerank(cs, scores);
      if (action === 'peek') {
        if (!cs.includes(v)) {
          r.note = v + ' never reached the reranker.';
          return;
        }
        if (!r.picked.includes(v)) r.picked.push(v);
      }
      if (action === 'rank') {
        if (r.picked.length !== cs.length || v !== ranked[0]) {
          r.note = 'Score every admitted card. Lift the one with the largest score.';
          return;
        }
        r.given = [v];
        r.note = 'Compare admitting N with returning N at final rank one.';
      }
      if (action === 'recall' && r.given.length) {
        const audit = V.recall(cs, ['N']) + '/' + V.recall(r.given, ['N']);
        if (v !== audit) {
          r.note = 'Score coverage of N at each stage separately.';
          return;
        }
        r.step++;
        r.picked = [];
        r.given = [];
        if (r.step === 2) finish(r, 'The wide search admitted N, but the tea scorer chose C.');
        else r.note = 'The narrow run scored 0/0. Now inspect the wide tray.';
      }
    } else {
      const red = all.filter((p) => V.colors[p] === 'red'),
        canonical = {
          m17: {
            revision: 8,
            tenant: 'Willow',
            model: 'fern',
            text: 'Tea closes at six.',
            deleted: r.step === 4,
          },
        },
        hit = { id: 'm17', revision: 7, tenant: 'Willow', model: 'fern' };
      if (k === 'inspect') {
        r.opened =
          r.step === 0
            ? all.slice(0, 1).map((k) => k + ' ' + V.colors[k])
            : r.step === 1
              ? all.slice(0, 2).map((k) => k + ' ' + V.colors[k])
              : r.step === 2
                ? red
                : [V.fetchMemory(hit, canonical, 'Willow').state];
        r.note =
          r.step === 3
            ? 'Revision 7 is stale. A same-tenant recent-write record carries revision 8.'
            : r.step === 4
              ? 'The object store reports a tombstone.'
              : 'The receipt is ready.';
      }
      if (action === 'keep') {
        if (!r.opened.length || v !== ['empty', 'C', 'C', 'fresh', 'drop'][r.step]) {
          r.note = 'Inspect the receipt. Apply the active filter and canonical revision.';
          return;
        }
        r.stamps.push(
          r.step === 3 ? V.fetchMemory({ ...hit, revision: 8 }, canonical, 'Willow').text : v,
        );
        r.step++;
        r.opened = [];
        r.note = 'The next lantern is ready.';
        if (r.step === 5)
          finish(r, 'The updated answer uses revision 8. The deleted memory supplies no text.');
      }
    }
  }
  return { fresh, show, act, btn, row, cards, ribbon };
})();
