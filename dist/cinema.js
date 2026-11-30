(() => {
  const E = CinemaEngine,
    clean = MikoFlow.clean,
    main = document.getElementById('cinema');
  const names = Object.keys(CinemaBook),
    next = { splice: 'rewind', rewind: 'twins' };
  const initial = {
    splice: () => ({
      stage: 0,
      leaf: '08',
      wound: ['08'],
      at: 0,
      entries: E.originals.map((x) => ({ ...x })),
      takes: {},
      won: false,
    }),
    rewind: () => ({
      tick: 0,
      job: 0,
      mode: '',
      live: E.checkpoint(0),
      clip: '',
      shots: [],
      won: false,
    }),
    twins: () => ({
      stage: 0,
      boundary: '',
      pair: [],
      events: [],
      resumed: false,
      retried: false,
      winner: '',
      won: false,
    }),
  };
  let room = '',
    s,
    reply = '',
    timer = null;
  function read(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem('miko-cinema-v1/' + key)) ?? fallback;
    } catch {
      return fallback;
    }
  }
  function save(key, v) {
    try {
      localStorage.setItem('miko-cinema-v1/' + key, JSON.stringify(v));
    } catch {}
  }
  const button = (op, v, label, attr = '') =>
    '<button type="button" data-op="' +
    op +
    '" data-v="' +
    clean(v) +
    '" ' +
    attr +
    '>' +
    clean(label) +
    '</button>';
  const press = (on) => 'aria-pressed="' + Boolean(on) + '"';
  const lever = (op, label) => button(op, '', label, 'class="lever"');
  function slate(cue, title, detail) {
    return (
      '<div class="slate"><small>' +
      clean(cue) +
      '</small><h2>' +
      clean(title) +
      '</h2><p>' +
      clean(detail) +
      '</p></div>'
    );
  }
  function ledgers(chat, file, effect) {
    return (
      '<dl class="three-ledgers">' +
      [
        ['Conversation', chat],
        ['Workspace', file],
        ['External receipts', effect],
      ]
        .map(([key, v]) => '<div><dt>' + key + '</dt><dd>' + clean(v) + '</dd></div>')
        .join('') +
      '</dl>'
    );
  }
  function home() {
    main.innerHTML =
      '<section class="cinema-hero"><div><span class="kicker">Michi &amp; Koko’s picture house</span><h1>Rewind Ribbon Cinema</h1><p>One film remembers the conversation. Another holds the files. The ticket printer keeps its own receipts. Pull the rewind lever and watch which ones move.</p><a class="bigbutton" href="#splice">Thread the first reel</a></div></section><nav class="showings" aria-label="Projection booths">' +
      names
        .map(
          (id, i) =>
            '<a href="#' +
            id +
            '"><span class="stub">' +
            ['Pi', 'Claude Code', 'Codex'][i] +
            '</span><small>' +
            CinemaBook[id].rank +
            '</small><h2>' +
            CinemaBook[id].name +
            '</h2><p>' +
            CinemaBook[id].topic +
            '</p>' +
            (read('badge/' + id, false) ? '<b>Première ticket earned ✓</b>' : '') +
            '</a>',
        )
        .join('') +
      '</nav>' +
      ticketDesk();
  }
  function book() {
    const b = CinemaBook[room];
    return (
      '<aside class="projection-book"><h2><span class="booth-cat"></span>Koko’s projection notes</h2>' +
      MikoFlow.html({
        example: b.example,
        stages: b.steps.map(([label, detail]) => ({ label, detail })),
      }) +
      '<details><summary>Where the game follows the harness</summary><p>The Pi booth models core parent-linked session entries. The Claude booth models a retained checkpoint with a tracked regular file. The Codex booth uses the pinned app-server turn boundary; its separate worktree runs start from one committed slate. All three operate on fictional local records in this browser.</p></details><details><summary>Read the implementation and docs</summary><ul>' +
      CinemaSources.map(
        ([label, url]) => '<li><a href="' + url + '">' + clean(label) + '</a></li>',
      ).join('') +
      '</ul></details></aside>'
    );
  }
  function seq(ids) {
    return ids.map((id) => '<span>' + clean(id) + '</span>').join('<i aria-hidden="true">›</i>');
  }
  function graph() {
    const positions = {
      '01': [50, 9],
      '02': [50, 28],
      '03': [23, 49],
      '04': [23, 69],
      '05': [23, 89],
      '06': [77, 49],
      '07': [77, 69],
      '08': [77, 89],
    };
    const active = new Set(
      s.stage === 0 ? s.wound : E.ancestry(s.entries, s.leaf).map((f) => f.id),
    );
    const lines = E.originals
      .filter((f) => f.parent)
      .map((f) => {
        const [x, y] = positions[f.id],
          [a, b] = positions[f.parent];
        return (
          '<line x1="' +
          a +
          '" y1="' +
          b +
          '" x2="' +
          x +
          '" y2="' +
          y +
          '" class="' +
          (active.has(f.id) && active.has(f.parent) ? 'lit' : '') +
          '"/>'
        );
      })
      .join('');
    const labels = [
      'Request',
      'Two palettes',
      'Blue moon',
      'Blue draft',
      'Silver stars',
      'Recap',
      'Coral sunrise',
      'Coral draft',
    ];
    return (
      '<div class="tree-plate" aria-label="Original eight frames and their parent connections"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      lines +
      '</svg>' +
      E.originals
        .map((f, i) => {
          const [x, y] = positions[f.id];
          const attr =
            'style="left:' +
            x +
            '%;top:' +
            y +
            '%" class="frame-node ' +
            (active.has(f.id) ? 'on' : '') +
            '" aria-label="Frame ' +
            f.id +
            ', ' +
            labels[i] +
            ', parent ' +
            (f.parent || 'root') +
            '"';
          return button('frame', f.id, f.id + ' · ' + labels[i], attr);
        })
        .join('') +
      '</div>'
    );
  }
  function logView() {
    return (
      '<details class="raw-log"><summary>Inspect the ' +
      s.entries.length +
      ' append-only entries</summary><ol>' +
      s.entries
        .map(
          (f) =>
            '<li><code>' +
            f.id +
            ' ← ' +
            (f.parent || 'root') +
            '</code> ' +
            clean(f.text) +
            (f.from ? ' · <code>fromId ' + f.from + '</code>' : '') +
            '</li>',
        )
        .join('') +
      '</ol></details>'
    );
  }
  function screen(path, at) {
    const f = path[at] || path[0],
      blue = ['03', '04', '05'].includes(f.id),
      teal = f.text.includes('teal');
    return (
      '<div class="film-screen ' +
      (teal ? 'teal' : blue ? 'blue' : f.id === '06' ? 'paper' : 'coral') +
      '"><span class="screen-frame">Frame ' +
      f.id +
      ' · ' +
      (f.kind === 'branch_summary' ? 'branch summary' : 'message') +
      '</span><p>' +
      clean(f.text) +
      '</p><i aria-hidden="true" class="screen-cat"></i></div>'
    );
  }
  function spliceBooth() {
    const path = E.ancestry(s.entries, s.leaf),
      at = Math.min(s.at, path.length - 1);
    let content = '';
    if (s.stage === 0) {
      const tail = s.entries.find((f) => f.id === s.wound.at(-1));
      content =
        slate(
          'Pi · winding bench',
          'Trace the coral cut to its root',
          'The reel is on frame 08. Tap its parent, then keep winding one parent at a time. Inspect the entry log when the recap gives you two different IDs.',
        ) +
        graph() +
        '<p class="transport">Wound from the leaf ' +
        seq(s.wound) +
        '</p><p class="clue">Frame ' +
        tail.id +
        ' · parent ' +
        (tail.parent || 'root') +
        (tail.from ? ' · fromId ' + tail.from : '') +
        '</p>' +
        lever('project', 'Project in reading order');
    } else if (s.stage === 1) {
      content =
        slate(
          'Pi · project the cut',
          'Catch the branch summary',
          'Step through the root-first strip or start the projector. Pin the single frame that carries information across the fork.',
        ) +
        screen(path, at) +
        '<div class="film-strip">' +
        path
          .map((f, i) =>
            button('seek', i, f.id, press(i === at) + ' aria-label="Project frame ' + f.id + '"'),
          )
          .join('') +
        '</div>' +
        button('roll', '', timer ? 'Pause projector' : 'Roll projector') +
        lever('pin', 'Pin this caption');
    } else if (s.stage === 2) {
      content =
        slate(
          'Pi · change the leaf',
          'Screen the original blue ending',
          'Select the leaf where the guest asked for silver stars. Compare the projected chat with the actual poster and the print receipt, then file the projection.',
        ) +
        graph() +
        '<div class="transport">Root-first cut ' +
        seq(path.map((f) => f.id)) +
        '</div>' +
        lever('file-blue', 'File this projection');
    } else {
      content =
        slate(
          'Pi · splice at frame 02',
          'Make two teal takes',
          'Each take starts from the blue ending and branches at 02. Append a teal request once with a recap and once with a bare splice. Compare the context that each take receives.',
        ) +
        '<div class="splice-tools">' +
        button('take', 'bare', 'Splice without recap') +
        button('take', 'summary', 'Splice with recap') +
        '</div><div class="take-list">' +
        ['bare', 'summary']
          .map(
            (k) =>
              '<div><b>' +
              { bare: 'Bare take', summary: 'Recap take' }[k] +
              '</b><p>' +
              (s.takes[k]
                ? E.ancestry(s.entries, s.takes[k])
                    .map((f) => f.id)
                    .join(' → ')
                : 'Waiting for film') +
              '</p></div>',
          )
          .join('') +
        '</div>' +
        lever('screen-both', 'Screen both takes');
    }
    return (
      content +
      ledgers(
        'Leaf ' + s.leaf + ' · ' + path.map((f) => f.id).join(' › '),
        'poster.md · coral draft',
        'print_job_17 · submitted',
      ) +
      logView()
    );
  }
  function award() {
    s.won = true;
    save('badge/' + room, true);
    const seal =
      room === 'splice'
        ? { path: [...s.wound].reverse() }
        : room === 'rewind'
          ? { line: s.clip }
          : {
              winner: s.winner,
              receipt: E.audit(stateOfStudio(), s.winner).receipt.id,
              overlap: E.audit(stateOfStudio(), s.winner).receipt.overlap,
            };
    save('honor/' + room, seal);
    reply = 'Première ticket earned. Your passport is updated.';
  }
  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
  }
  function spliceAction(op, v) {
    if (op === 'frame' && s.stage === 0) {
      const tail = s.entries.find((x) => x.id === s.wound.at(-1));
      if (v !== tail.parent) {
        reply =
          tail.from === v
            ? 'fromId names the branch described in the recap. Use the parent connection to wind this reel.'
            : 'Check the parent ID on the current frame.';
        return;
      }
      s.wound.push(v);
      return;
    }
    if (op === 'project') {
      if (s.wound.at(-1) !== '01') {
        reply = 'Keep winding until you reach the root.';
        return;
      }
      s.stage = 1;
      s.at = 0;
      reply = 'The projector reads the same five frames in root-first order.';
      return;
    }
    if (op === 'seek') {
      stop();
      s.at = Number(v);
      return;
    }
    if (op === 'roll') {
      if (timer) {
        stop();
        return;
      }
      const path = E.ancestry(s.entries, s.leaf);
      if (s.at === path.length - 1) s.at = 0;
      timer = setInterval(() => {
        if (s.at < path.length - 1) s.at++;
        if (s.at === path.length - 1) stop();
        persist();
        paint();
      }, 850);
      return;
    }
    if (op === 'pin') {
      stop();
      const f = E.ancestry(s.entries, s.leaf)[s.at];
      if (f.kind !== 'branch_summary') {
        reply = 'This frame is a raw message. Find the recap on the active path.';
        return;
      }
      s.stage = 2;
      reply = 'Pinned frame 06. The three blue messages still have their own entries.';
      return;
    }
    if (op === 'frame' && s.stage === 2) {
      s.leaf = v;
      return;
    }
    if (op === 'file-blue') {
      if (s.leaf !== '05') {
        reply = 'Find the leaf containing “Add silver stars”.';
        return;
      }
      s.stage = 3;
      reply = 'The blue chat is on screen. The workspace still contains the coral draft.';
      return;
    }
    if (op === 'take') {
      if (!s.takes[v]) s.takes[v] = E.splice(s.entries, '02', '05', v === 'summary');
      s.leaf = s.takes[v];
      reply =
        'Mounted ' +
        (v === 'summary' ? 'the recap' : 'the bare') +
        ' take. The original frames remain in the log.';
      return;
    }
    if (op === 'screen-both') {
      if (!s.takes.bare || !s.takes.summary) {
        reply = 'Splice both takes so you can compare their active frames.';
        return;
      }
      award();
    }
  }
  const jobs = [
    [
      'Recover the earlier conversation',
      'Keep the current poster, including the user’s cushion line. File a take showing the conversation at C0.',
    ],
    [
      'Restore the original poster',
      'Keep the full evening conversation. Return the tracked poster to its original text and inspect the shell-only count.',
    ],
    [
      'Shorten the evening conversation',
      'Keep the current artwork. Summarize the selected evening conversation so its outcome remains available in a shorter form.',
    ],
    [
      'Save the cushion line',
      'Return the conversation and tracked poster to C0, then restore just the user’s cushion line. Cut a clipping before the tracked-file snapshot replaces it.',
    ],
  ];
  function fileView() {
    const l = s.live;
    return (
      '<div class="file-pair"><section><b>poster.md</b><small>Tracked file</small>' +
      l.poster.map((line) => '<p>' + clean(line) + '</p>').join('') +
      '</section><section><b>ticket-count.txt</b><small>Shell-only file</small><p>' +
      clean(l.count ?? 'File absent') +
      '</p></section></div>' +
      ledgers(
        E.captions[l.chat],
        l.poster.length +
          ' poster line' +
          (l.poster.length === 1 ? '' : 's') +
          ' · count ' +
          (l.count ?? 'absent'),
        l.notice || 'No notice yet',
      )
    );
  }
  function rewindBooth() {
    if (s.tick < 5)
      return (
        slate(
          'Claude Code · first projection',
          'Crank through the evening edit',
          'Watch five events after checkpoint C0. Claude’s file tool, the shell, the user and the notice service each leave a different record.',
        ) +
        '<div class="film-strip event-strip">' +
        E.edits
          .map(
            ([kind], i) =>
              '<span class="' +
              (i < s.tick ? 'seen' : '') +
              '">' +
              (i + 1) +
              ' · ' +
              clean(kind) +
              '</span>',
          )
          .join('') +
        '</div>' +
        '<p class="clue">' +
        (s.tick
          ? clean(E.edits[s.tick - 1][1])
          : 'C0 · the opening poster is already a tracked file.') +
        '</p>' +
        lever('crank', 'Advance one event') +
        fileView()
      );
    const [title, story] = jobs[s.job];
    return (
      slate('Claude Code · restore take ' + (s.job + 1) + ' of 4', title, story) +
      '<div class="rewind-wheel" aria-label="Choose a restore mode">' +
      Object.entries(E.modes)
        .map(([k, label]) => button('restore', k, label, press(s.mode === k)))
        .join('') +
      '</div>' +
      (s.job === 3
        ? '<fieldset><legend>Clipping envelope</legend>' +
          button('clip', '', s.clip ? 'Cushion clipping saved ✓' : 'Save the cushion line') +
          button('patch', '', 'Reapply saved line') +
          '</fieldset>'
        : '') +
      fileView() +
      button('fresh', '', 'Reload the evening take') +
      lever('certify', 'File this take') +
      '<details><summary>Inspect checkpoint C0</summary><p>Conversation before the evening request. Tracked poster contains “Miko Matinee”. Shell-only file absent. No notice recorded then.</p></details>'
    );
  }
  function rewindAction(op, v) {
    if (op === 'crank') {
      s.tick++;
      s.live = E.checkpoint(s.tick);
      reply = E.edits[s.tick - 1][1];
      return;
    }
    if (op === 'fresh') {
      s.mode = '';
      s.live = E.checkpoint();
      s.clip = '';
      reply = 'Reloaded the original five-event classroom take.';
      return;
    }
    if (op === 'restore') {
      s.mode = v;
      s.live = E.restore(s.live, v);
      reply = 'Exposed ' + E.modes[v] + '. Inspect all three records.';
      return;
    }
    if (op === 'clip') {
      if (!s.live.poster.includes(E.cushions)) {
        reply =
          'The cushion line is absent. Reload the evening take to recover the source for your clipping.';
        return;
      }
      s.clip = E.cushions;
      reply = 'The envelope now holds the exact user-written line.';
      return;
    }
    if (op === 'patch') {
      if (!s.clip) {
        reply = 'The envelope is empty. Save the original line before restoring code.';
        return;
      }
      if (!s.live.poster.includes(s.clip)) s.live.poster.push(s.clip);
      reply = 'Applied the saved clipping once.';
      return;
    }
    if (op === 'certify') {
      const mode = ['chat', 'code', 'summary', 'both'][s.job],
        expected = E.restore(E.checkpoint(), mode);
      if (s.job === 3) expected.poster.push(E.cushions);
      if (
        s.mode !== mode ||
        JSON.stringify(s.live) !== JSON.stringify(expected) ||
        (s.job === 3 && !s.clip)
      ) {
        reply =
          'Compare the requested chat, tracked poster, shell-only count and notice. Reload the evening take if you need its original lines.';
        return;
      }
      s.shots.push({ mode, chat: s.live.chat, poster: [...s.live.poster], notice: s.live.notice });
      if (s.job === 3) {
        award();
        return;
      }
      s.job++;
      s.mode = '';
      s.clip = '';
      s.live = E.checkpoint();
      reply = 'Take filed. The next assignment starts at the same five-event ending.';
    }
  }
  function stateOfStudio() {
    return E.project(s.events);
  }
  function record(event) {
    const st = stateOfStudio(),
      answer = E.applyEvent(st, event);
    if (answer !== null && answer !== false) s.events.push(event);
    return answer;
  }
  const layoutPoster = (layout) => {
    const p = E.layouts[layout];
    return (
      '<div class="ticket-art ' +
      p.ink +
      '" aria-label="' +
      p.name +
      ' ticket layout"><div class="ticket-grid"><span style="grid-column:' +
      p.title[0] +
      ' / span ' +
      p.title[1] +
      '">Cat Town</span><b style="grid-column:' +
      p.time[0] +
      ' / span ' +
      p.time[1] +
      '">8 PM</b></div></div>'
    );
  };
  function threads(st) {
    return (
      '<div class="thread-board">' +
      Object.values(st.threads)
        .map(
          (t) =>
            '<article><b>' +
            clean(t.id) +
            (st.active === t.id ? ' · mounted' : '') +
            '</b><small>' +
            clean(t.dir) +
            '</small><p>' +
            t.turns.map((u) => clean(u.id) + (u.done ? '' : ' ⏳')).join(' › ') +
            '</p></article>',
        )
        .join('') +
      '</div>'
    );
  }
  function studioLedgers(st) {
    const t = st.threads[st.active];
    return (
      ledgers(
        t.id + ' · ' + t.turns.length + ' turns',
        t.dir + '/ticket · ' + st.files[t.dir],
        st.receipts.map((r) => r.id).join(', '),
      ) +
      '<details class="receipt-log"><summary>Project all thread and preview records</summary>' +
      threads(st) +
      '<ul>' +
      st.receipts
        .map(
          (r) =>
            '<li>' +
            r.id +
            ' · ' +
            r.key +
            ' · ' +
            r.layout +
            ' · ' +
            r.overlap +
            ' overlapping cells</li>',
        )
        .join('') +
      '</ul></details>'
    );
  }
  function twinsBooth() {
    const st = stateOfStudio();
    if (s.stage === 0)
      return (
        slate(
          'Codex · cutting room',
          'Fork through the opening turn',
          'Choose the last completed turn both cuts should retain. Keep only t1 in each new thread. The parent also holds a crowded draft and a running rehearsal.',
        ) +
        '<fieldset><legend>Inclusive fork boundary</legend>' +
        st.threads.P.turns
          .map((t) => button('boundary', t.id, t.id + ' · ' + t.text, press(s.boundary === t.id)))
          .join('') +
        '</fieldset>' +
        button('fork', '', 'Fork another cut') +
        button('reset-pair', '', 'Start a fresh pair') +
        threads(st) +
        lever('mount', 'Mount the two cuts') +
        studioLedgers(st)
      );
    const [a, b] = s.pair,
      ra = E.audit(st, a),
      rb = E.audit(st, b);
    if (s.stage <= 2) {
      const own = s.stage === 2;
      return (
        slate(
          'Codex · ' + (own ? 'isolated worktrees' : 'shared directory'),
          own ? 'Film independent takes' : 'Watch two cuts share a file',
          own
            ? 'Both new forks start at the committed opening slate in their own directories. Render each ticket. Compare the title and time cells before choosing the première.'
            : 'Render coral and then violet. Examine the actual file behind each transcript and its recorded preview. Try to release coral from this shared directory.',
        ) +
        '<div class="double-screen">' +
        [
          [a, ra, 'coral'],
          [b, rb, 'violet'],
        ]
          .map(
            ([id, audit, layout]) =>
              '<section><b>' +
              id +
              ' · ' +
              layout +
              '</b><small>' +
              clean(st.threads[id].dir) +
              '</small>' +
              layoutPoster(st.files[st.threads[id].dir]) +
              '<p>' +
              clean(
                audit.receipt
                  ? audit.receipt.id + ' · ' + audit.receipt.overlap + ' overlapping cells'
                  : 'No preview receipt',
              ) +
              '</p>' +
              button('render', id, 'Render ' + layout) +
              button('choose', id, 'Nominate this cut') +
              '</section>',
          )
          .join('') +
        '</div>' +
        (s.stage === 1 && s.collision ? lever('isolate', 'Fork again in two worktrees') : '') +
        studioLedgers(st)
      );
    }
    return (
      slate(
        'Codex · final screening',
        'Resume the winning cut',
        'Mount the passing thread again. Check its existing receipt, then retry the identical preview key. Send the shift to the projector once the receipt count holds steady.',
      ) +
      layoutPoster(st.files[st.threads[s.winner].dir]) +
      button('resume', s.winner, 'Resume ' + s.winner) +
      button('retry', s.winner, 'Retry the same preview key') +
      lever('release', 'Project the verified cut') +
      studioLedgers(st)
    );
  }
  function twinsAction(op, v) {
    const st = stateOfStudio();
    const [a, b] = s.pair;
    if (op === 'boundary') {
      s.boundary = v;
      return;
    }
    if (op === 'reset-pair') {
      s.pair = [];
      s.boundary = '';
      reply = 'The bench is empty. Earlier trial threads remain in the record.';
      return;
    }
    if (op === 'fork') {
      if (!s.boundary || s.pair.length === 2) {
        reply =
          'Choose a boundary and use the two available bench positions. Start a fresh pair to change cuts.';
        return;
      }
      const id = record({ op: 'fork', source: 'P', through: s.boundary, worktree: false });
      if (!id) {
        reply = 'This turn is still in progress. Choose a completed boundary.';
        return;
      }
      s.pair.push(id);
      reply = 'Mounted ' + id + '. The parent transcript and its file still exist.';
      return;
    }
    if (op === 'mount') {
      if (s.pair.length !== 2 || s.pair.some((id) => st.threads[id].turns.length !== 1)) {
        reply =
          'Both cuts need just the opening t1 turn. Start a fresh pair if a later completed turn was copied.';
        return;
      }
      s.stage = 1;
      return;
    }
    if (op === 'render') {
      if (v === b && !E.audit(st, a).receipt) {
        reply = 'Render the coral take first so you can observe what the later writer changes.';
        return;
      }
      const rec = record({ op: 'preview', id: v, layout: v === a ? 'coral' : 'violet' });
      reply = 'Preview ' + rec.id + ' records ' + rec.overlap + ' overlapping grid cells.';
      return;
    }
    if (op === 'choose') {
      if (!E.audit(st, a).receipt || !E.audit(st, b).receipt) {
        reply = 'Render both cuts before comparing the receipts to the files.';
        return;
      }
      if (s.stage === 1) {
        s.collision = true;
        reply =
          'Coral has a passing receipt, but both threads now read the violet file. Start isolated worktrees for a fresh comparison.';
        return;
      }
      if (!E.audit(st, v).ok) {
        reply =
          'The title overlaps the printed time. Nominate a file with a matching passing receipt.';
        return;
      }
      s.winner = v;
      s.stage = 3;
      return;
    }
    if (op === 'isolate') {
      s.pair = [0, 1].map(() => record({ op: 'fork', source: 'P', through: 't1', worktree: true }));
      s.stage = 2;
      reply =
        'Two fresh thread IDs and two independent directories. The external preview service still has its existing receipts.';
      return;
    }
    if (op === 'resume') {
      record({ op: 'resume', id: v });
      s.resumed = true;
      reply = 'Mounted the existing thread. No preview was issued.';
      return;
    }
    if (op === 'retry') {
      if (!s.resumed) {
        reply = 'First resume the existing passing thread.';
        return;
      }
      const receipt = record({ op: 'preview', id: v, layout: 'coral' });
      s.retried = true;
      reply = 'The previewer returned the existing ' + receipt.id + ' for the same key and input.';
      return;
    }
    if (op === 'release') {
      if (!s.resumed || !s.retried) {
        reply = 'Resume first and verify the same-key retry.';
        return;
      }
      award();
    }
  }
  function download() {
    const st = stateOfStudio();
    const reel = {
      format: 'miko-cinema-reel-v1',
      events: s.events,
      winner: s.winner,
      projection: st,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(reel, null, 2)], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'miko-cinema-reel.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    reply = 'Saved the event reel and its final projection.';
  }
  function ticketDesk() {
    if (!names.every((id) => read('honor/' + id, null))) return '';
    return (
      '<div class="souvenir">' +
      button('souvenir', '', 'Download your illustrated première ticket') +
      '<output aria-live="polite"></output></div>'
    );
  }
  function ending() {
    const detail = {
      splice:
        'You reconstructed the coral cut, located its recap, screened the blue leaf and compared two different teal branches.',
      rewind:
        'The opening poster and the cushion line survived. The separate count is still 24 and the external notice still has its original receipt.',
      twins:
        'Your passing layout and preview agree. Resuming the thread and retrying its preview kept the receipt ledger stable.',
    };
    const proof =
      room === 'splice'
        ? logView()
        : room === 'rewind'
          ? fileView()
          : studioLedgers(stateOfStudio()) + lever('export', 'Download event reel');
    return (
      slate('Première ticket earned', CinemaBook[room].name, detail[room]) +
      proof +
      '<div class="end-actions">' +
      button('replay', '', 'Replay booth') +
      '<a href="' +
      (next[room] ? '#' + next[room] : 'field-note-20.html') +
      '">' +
      (next[room] ? 'Visit ' + clean(CinemaBook[next[room]].name) : 'Read the field letter') +
      ' →</a></div>' +
      ticketDesk()
    );
  }
  function persist() {
    save('work/' + room, s);
  }
  function paint(focus) {
    const panel = document.getElementById('edit-bench');
    panel.innerHTML =
      (s.won
        ? ending()
        : room === 'splice'
          ? spliceBooth()
          : room === 'rewind'
            ? rewindBooth()
            : twinsBooth()) +
      '<p class="booth-note" role="status">' +
      clean(
        reply || (s.won ? 'The ticket is saved on this device.' : 'The projection bench is ready.'),
      ) +
      '</p>';
    if (focus) panel.querySelector(focus)?.focus({ preventScroll: true });
  }
  function start() {
    stop();
    room = location.hash.slice(1);
    reply = '';
    if (!names.includes(room)) {
      document.title = 'Rewind Ribbon Cinema · Miko Town';
      home();
      return;
    }
    s = read('work/' + room, initial[room]());
    const b = CinemaBook[room];
    document.title = b.name + ' · Miko Town';
    main.innerHTML =
      '<div class="heading"><div><span class="kicker">Rewind Ribbon Cinema · ' +
      b.rank +
      '</span><h1>' +
      b.name +
      '</h1><p>' +
      b.topic +
      '</p></div><a href="cinema.html">Lobby</a></div><div class="cinema-grid"><section id="edit-bench" aria-label="' +
      b.name +
      '"></section>' +
      book() +
      '</div>';
    paint();
    scrollTo(0, 0);
  }
  main.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-op]');
    if (!b) return;
    const { op, v } = b.dataset;
    if (op === 'souvenir') {
      const output = b.parentElement.querySelector('output');
      const stamps = Object.fromEntries(names.map((id) => [id, read('honor/' + id, null)]));
      try {
        await cinemaTicket(stamps);
        output.textContent = 'Saved a PNG with your three earned stamps.';
      } catch {
        output.textContent =
          'The image could not be prepared. Open the lobby and try the ticket again.';
      }
      return;
    }
    reply = '';
    if (op === 'replay') {
      stop();
      s = initial[room]();
    } else if (op === 'export') {
      download();
    } else if (room === 'splice') spliceAction(op, v);
    else if (room === 'rewind') rewindAction(op, v);
    else twinsAction(op, v);
    persist();
    paint('[data-op="' + op + '"][data-v="' + v + '"]');
  });
  window.addEventListener('hashchange', start);
  window.addEventListener('pagehide', stop);
  start();
})();
