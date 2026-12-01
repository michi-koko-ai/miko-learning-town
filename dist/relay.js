(() => {
  const E = OrchardRelay,
    B = RelayBook,
    $ = (id) => document.getElementById(id);
  const key = 'miko-orchard-relay-v1/',
    label = { workflow: 'Clockwork workflow', solo: 'Michi alone', team: 'Michi and Koko' };
  const explain = {
    workflow: 'A fixed route reads all posted gates in batches. It never follows a redirect.',
    solo: 'Michi reads a batch, looks at each reply and chooses which notices to read next.',
    team: 'A lead assigns different groves to two scouts. Each scout can batch reads and follow redirects. The lead joins their evidence.',
  };
  const esc = (v) =>
    String(v)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const points = [
    [21, 38],
    [73, 31],
    [33, 70],
    [77, 70],
  ];
  let saved = {},
    persist = true;
  try {
    saved = JSON.parse(localStorage.getItem(key + 'notebook')) || {};
  } catch {}
  let i = Number.isInteger(saved.i) && B.contracts[saved.i] ? saved.i : 0;
  let crew = E.crews.includes(saved.crew) ? saved.crew : 'workflow';
  let pins = saved.pins && typeof saved.pins === 'object' ? saved.pins : {},
    boss = null;
  const races = {};
  const runId = (n, c) => 'harvest-' + (n + 1) + '-' + c;
  for (let n = 0; n < B.contracts.length; n++)
    for (const c of E.crews) {
      const id = runId(n, c),
        raw = saved.races?.[id];
      if (raw)
        try {
          races[id] = E.restore(raw, id);
        } catch {}
    }
  if (saved.boss?.state)
    try {
      boss = { ...saved.boss, state: E.restore(saved.boss.state, 'tanuki') };
    } catch {}
  function save() {
    try {
      localStorage.setItem(
        key + 'notebook',
        JSON.stringify({
          i,
          crew,
          pins,
          races: Object.fromEntries(Object.entries(races).map(([id, s]) => [id, E.checkpoint(s)])),
          boss: boss ? { ...boss, state: E.checkpoint(boss.state) } : null,
        }),
      );
      if (boss?.stage === 'won') localStorage.setItem(key + 'stamp/race', 'true');
    } catch {
      if (persist) {
        persist = false;
        $('download-note').textContent =
          'Device storage is unavailable. Save the comparison to keep a copy.';
      }
    }
  }
  const contract = () => B.contracts[i],
    map = () => B.maps[contract().map];
  function run(c = crew) {
    const id = runId(i, c);
    return (races[id] ??= E.begin(map().manifest, c, contract().width, id, contract().slots));
  }
  function score(c) {
    const s = run(c);
    return s.phase === 'done' ? E.score(s, map().expected, contract()) : null;
  }
  function timeRibbon(s) {
    if (!s.spans.length) return '<p>Start a batch to see its first time span.</p>';
    const groups = new Map();
    for (const span of s.spans) {
      const k = span.owner;
      const list = groups.get(k) || [];
      const last = list.at(-1);
      if (last?.from === span.from && last?.to === span.to) last.names.push(span.kind);
      else list.push({ from: span.from, to: span.to, names: [span.kind] });
      groups.set(k, list);
    }
    return (
      Array.from(
        groups,
        ([owner, spans]) =>
          '<div class="ribbon"><small>' +
          esc(owner) +
          '</small><div class="track">' +
          spans
            .map((x) => {
              const turn = ['choose', 'join', 'dispatch'].includes(x.names[0]);
              const title =
                owner +
                ' · ticks ' +
                x.from +
                '–' +
                x.to +
                ' · ' +
                (turn ? 'model action · ' : 'read · ') +
                x.names.join(', ');
              return (
                '<button type="button" class="span ' +
                (turn ? 'model' : '') +
                '" style="left:' +
                (100 * x.from) / s.ticks +
                '%;width:' +
                (100 * (x.to - x.from)) / s.ticks +
                '%" title="' +
                esc(title) +
                '" aria-label="' +
                esc(title) +
                '"></button>'
              );
            })
            .join('') +
          '</div></div>',
      ).join('') +
      '<p class="tick-key">0–' +
      s.ticks +
      ' simulated ticks · apricot = model turn · green = read batch. Select a bar to inspect its work.</p><p id="span-note" role="status"></p>'
    );
  }
  $('timeline').addEventListener('click', (e) => {
    const bar = e.target.closest('button.span');
    if (bar) $('span-note').textContent = bar.getAttribute('aria-label');
  });
  function paint() {
    const c = contract(),
      m = map(),
      s = run();
    $('job').value = String(i);
    $('crew').value = crew;
    $('guest').textContent = c.guest;
    $('limits').textContent =
      'Per worker · ' +
      c.width +
      ' reads per batch. Shared bridge · ' +
      c.slots +
      ' simultaneous reads. Contract · ' +
      c.deadline +
      ' ticks, ' +
      c.tools +
      ' reads, ' +
      c.turns +
      ' model turns.';
    $('description').textContent = explain[crew];
    $('step').disabled = s.phase === 'done';
    $('finish').disabled = s.phase === 'done';
    $('step').textContent =
      s.phase === 'ready'
        ? 'Send the next batch'
        : s.phase === 'mail'
          ? 'File the next reply'
          : 'Run complete';
    $('move').textContent =
      s.phase === 'ready'
        ? 'Next move · read the available signs.'
        : s.phase === 'mail'
          ? 'Next move · match the courier’s reply to a basket. You can also file it automatically.'
          : 'The crew has returned. Count its source-backed seals below.';
    const reply = s.mail[0];
    $('mail').innerHTML = reply
      ? '<b>Courier packet</b> <code>' +
        esc(reply.id) +
        '</code> · ' +
        esc(reply.result?.at ?? 'missing') +
        ' → ' +
        esc(reply.result?.next ?? reply.result?.seal ?? 'error')
      : '';
    $('pending').innerHTML =
      s.pending
        .map(
          (p) =>
            '<li>' +
            esc(p.request.id) +
            ' · ' +
            esc(p.owner) +
            ' · ' +
            esc(p.lane) +
            ' basket</li>',
        )
        .join('') || '<li>No open requests.</li>';
    $('baskets').innerHTML = m.manifest
      .map((lane, j) => {
        const [x, y] = points[j];
        const earned = s.evidence.some((t) => t.lane === lane.lane);
        return (
          '<button data-lane="' +
          esc(lane.lane) +
          '" style="left:' +
          x +
          '%;top:' +
          y +
          '%">' +
          (earned ? '✦ ' : '') +
          esc(lane.lane) +
          ' basket</button>'
        );
      })
      .join('');
    for (const [el, owner] of [
      ['michi', 'Michi'],
      ['koko', 'Koko'],
    ]) {
      const cat = $(el);
      cat.hidden = owner === 'Koko' && crew !== 'team';
      const parcel =
        s.pending.find((p) => p.owner === (crew === 'workflow' ? 'Clockwork' : owner)) ||
        s.log.findLast((x) => x.owner === (crew === 'workflow' ? 'Clockwork' : owner));
      const at = m.manifest.findIndex((x) => x.lane === parcel?.lane);
      const xy = at < 0 ? [el === 'michi' ? 39 : 57, 84] : points[at];
      cat.style.left = xy[0] + '%';
      cat.style.top = xy[1] + 10 + '%';
    }
    $('timeline').innerHTML = timeRibbon(s);
    $('messages').innerHTML =
      s.log
        .map(
          (x) =>
            '<li><b>' +
            esc(x.owner) +
            ' · ' +
            esc(x.lane) +
            '</b><div class="packet"><code>' +
            esc(JSON.stringify(x.request)) +
            '</code><br><code>' +
            esc(JSON.stringify(x.reply)) +
            '</code></div></li>',
        )
        .join('') || '<li>File a reply to see both wire messages.</li>';
    $('scores').innerHTML = E.crews
      .map((k) => {
        const r = score(k);
        return (
          '<tr><th scope="row">' +
          esc(label[k]) +
          '</th>' +
          (r
            ? '<td>' +
              r.signs +
              '/' +
              m.expected.length +
              '</td><td>' +
              r.calls +
              '</td><td>' +
              r.turns +
              '</td><td>' +
              r.ticks +
              '</td><td>' +
              (r.pass
                ? 'Yes'
                : Object.entries(r.meets)
                    .filter(([, v]) => !v)
                    .map(([n]) => n)
                    .join(', ')) +
              '</td>'
            : '<td colspan="5">Awaiting completed run</td>') +
          '</tr>'
        );
      })
      .join('');
    $('pins').innerHTML = B.contracts
      .map(
        (v, n) =>
          '<span class="pin ' +
          (pins[n] ? 'earned' : '') +
          '">' +
          (pins[n] ? '✦ ' : '○ ') +
          esc(v.name) +
          '</span>',
      )
      .join('');
    showBoss();
  }
  function advance(auto) {
    const s = run();
    if (s.phase === 'done') return;
    const waiting = s.mail[0];
    const recipient = s.pending.find((x) => x.request.id === waiting?.id);
    E.step(s, map().world);
    $('hint').textContent = recipient
      ? 'Filed ' + recipient.request.id + ' in the ' + recipient.lane + ' basket.'
      : auto
        ? 'Batch dispatched.'
        : '';
    save();
    paint();
  }
  $('job').replaceChildren(...B.contracts.map((c, n) => new Option(c.name, n)));
  $('job').onchange = () => {
    i = Number($('job').value);
    $('defend').reset();
    $('verdict').textContent = pins[i] ? 'This recommendation is pinned.' : '';
    $('hint').textContent = '';
    save();
    paint();
  };
  $('crew').onchange = () => {
    crew = $('crew').value;
    $('hint').textContent = '';
    save();
    paint();
  };
  $('step').onclick = () => advance(true);
  $('baskets').onclick = (e) => {
    const lane = e.target.closest('[data-lane]')?.dataset.lane;
    if (!lane) return;
    const s = run(),
      first = s.mail[0],
      p = s.pending.find((x) => x.request.id === first?.id);
    if (!p) {
      $('hint').textContent = 'Send a batch before sorting its replies.';
      return;
    }
    if (p.lane !== lane) {
      $('hint').textContent =
        'That basket belongs to another lane. Inspect the pending IDs and match ' + first.id + '.';
      return;
    }
    advance(false);
  };
  $('finish').onclick = () => {
    E.finish(run(), map().world);
    $('hint').textContent = 'The full request log is ready.';
    save();
    paint();
  };
  $('race-all').onclick = () => {
    for (const k of E.crews) E.finish(run(k), map().world);
    $('hint').textContent = 'All crews returned from the same trail.';
    save();
    paint();
  };
  $('defend').onsubmit = (e) => {
    e.preventDefault();
    const form = new FormData(e.target),
      choice = form.get('pick'),
      scores = E.crews.map(score);
    if (scores.some((x) => !x)) {
      $('verdict').textContent = 'Complete all three runs so the crew comparison has evidence.';
      return;
    }
    const winner = E.crews[scores.findIndex((r) => r.pass)] || 'none';
    if (choice !== winner) {
      $('verdict').textContent =
        'Check the seals and limits, then choose the qualifying design with the fewest agents.';
      return;
    }
    const r =
      choice === 'none'
        ? scores.filter((x) => x.meets.evidence).sort((a, b) => a.ticks - b.ticks)[0]
        : score(choice);
    if (Number(form.get('ticks')) !== r.ticks || form.get('reason') !== contract().reason) {
      $('verdict').textContent =
        'Read the elapsed ticks for your crew and identify which property of this contract made it fit.';
      return;
    }
    pins[i] = { crew: choice, ticks: r.ticks, reason: form.get('reason') };
    $('verdict').textContent =
      choice === 'none'
        ? 'Pinned · decline the deadline. The fastest complete return takes ' + r.ticks + ' ticks.'
        : 'Pinned · ' + label[choice] + ' returned ' + r.signs + ' seals in ' + r.ticks + ' ticks.';
    save();
    paint();
  };
  function showBoss() {
    const ready = B.contracts.every((_, n) => pins[n]);
    const el = $('challenge');
    if (!ready) {
      el.innerHTML =
        '<p>Pin one evidenced recommendation for each of the five contracts to call the tanuki courier.</p>';
      return;
    }
    if (!boss) {
      el.innerHTML =
        '<img class="tanuki" src="assets/foe-tanuki.webp" alt="A mischievous tanuki courier"><p>The tanuki mixes four receipts, repeats an old one and wakes a second worker. Deliver each receipt once using its request ID.</p><button data-boss="start">Ring the courier bell</button>';
      return;
    }
    const s = boss.state;
    if (boss.stage === 'won') {
      el.innerHTML =
        '<p class="ticket"><b>✦ Harvest Captain’s Bell earned</b><br>Four source-backed seals, ' +
        s.calls +
        ' actual reads and ' +
        s.ticks +
        ' simulated ticks. The new worker finished the saved batch.</p>';
      return;
    }
    if (boss.stage === 'sleep') {
      el.innerHTML =
        '<p>The first reply was filed. The worker has gone to sleep with ' +
        s.pending.length +
        ' unanswered requests. Its checkpoint includes the pending IDs and local mailbox.</p><button data-boss="wake">Restore the checkpoint</button>';
      return;
    }
    const msg = boss.stage === 'echo' ? boss.echo : s.mail[0];
    el.innerHTML =
      '<p class="ticket">Incoming reply <code>' +
      esc(msg.id) +
      '</code> from ' +
      esc(msg.result.at) +
      '</p><p>Still pending · ' +
      s.pending.map((x) => esc(x.request.id) + ' (' + esc(x.lane) + ')').join(', ') +
      '</p><div class="buttons">' +
      B.maps.groves.manifest
        .map(
          (x) =>
            '<button data-boss="lane" data-name="' +
            esc(x.lane) +
            '">' +
            esc(x.lane) +
            ' basket</button>',
        )
        .join('') +
      '<button data-boss="duplicate">Return duplicate mail</button></div>';
  }
  $('challenge').onclick = (e) => {
    const b = e.target.closest('[data-boss]');
    if (!b) return;
    const a = b.dataset.boss;
    if (a === 'start') {
      const s = E.begin(B.maps.groves.manifest, 'team', 2, 'tanuki');
      E.issue(s, B.maps.groves.world);
      boss = { state: s, stage: 'first', echo: null };
    } else if (a === 'wake') {
      boss.state = E.restore(E.checkpoint(boss.state), 'tanuki');
      boss.stage = 'echo';
    } else if (a === 'duplicate') {
      if (boss.stage !== 'echo') {
        $('challenge-note').textContent =
          'This reply still matches an open request. Find its lane.';
        return;
      }
      if (E.receive(boss.state, boss.echo) !== 'duplicate')
        throw Error('The repeated envelope was unexpected.');
      boss.stage = 'next';
      $('challenge-note').textContent =
        'The old reply was already filed. Three original requests are still open.';
    } else if (a === 'lane') {
      const s = boss.state,
        msg = boss.stage === 'echo' ? boss.echo : s.mail[0],
        p = s.pending.find((x) => x.request.id === msg.id);
      if (!p || p.lane !== b.dataset.name) {
        $('challenge-note').textContent = p
          ? 'Match the incoming ID to the lane listed beside that open request.'
          : 'That ID has already been filed. Check whether it is still pending.';
        return;
      }
      E.receive(s, msg);
      if (boss.stage === 'first') {
        boss.echo = msg;
        boss.stage = 'sleep';
        $('challenge-note').textContent = 'The first receipt and its ID were saved.';
      } else {
        E.finish(s, B.maps.groves.world);
        boss.stage = 'won';
        $('challenge-note').textContent =
          'The restored worker used the stored replies. Its read count matches the uninterrupted team.';
      }
    }
    save();
    showBoss();
  };
  function download(name, data, type) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }
  $('report').onclick = () => {
    download(
      'orchard-comparison.json',
      JSON.stringify(
        {
          contract: contract(),
          recommendation: pins[i] ?? null,
          runs: E.crews.map((k) => ({ state: run(k), score: score(k) })),
          recovery: boss,
        },
        null,
        2,
      ),
      'application/json',
    );
  };
  $('helper').onclick = async () => {
    try {
      const r = await fetch('relay-engine.js');
      if (!r.ok) throw Error('HTTP ' + r.status);
      download(
        'orchard-relay.cjs',
        (await r.text()) +
          '\nconst fieldbook=' +
          JSON.stringify(B) +
          ';\n(' +
          runLocal.toString() +
          ')(OrchardRelay,fieldbook);',
        'text/javascript',
      );
      $('download-note').textContent =
        'Saved the complete reader and all five contracts. Use --help for step-by-step recovery.';
    } catch (e) {
      $('download-note').textContent = 'Could not save the reader. ' + e.message;
    }
  };
  function runLocal(engine, book) {
    const fs = require('node:fs'),
      args = process.argv.slice(2);
    if (args.includes('--help')) {
      console.log(
        'node orchard-relay.cjs [--case 1..5 --crew workflow|solo|team --checkpoint run.json --step]',
      );
      return;
    }
    if (!args.length) {
      for (const c of book.contracts) {
        const m = book.maps[c.map];
        for (const k of engine.crews) {
          const s = engine.begin(m.manifest, k, c.width, 'local', c.slots);
          engine.finish(s, m.world);
          console.log(c.name, k, JSON.stringify(engine.score(s, m.expected, c)));
        }
      }
      return;
    }
    const option = (k, f) => {
      const idx = args.indexOf(k);
      if (idx < 0) return f;
      if (!args[idx + 1] || args[idx + 1].startsWith('--'))
        throw Error('Supply a value after ' + k);
      return args[idx + 1];
    };
    const n = Number(option('--case', '1')) - 1,
      c = book.contracts[n],
      crew = option('--crew', 'solo'),
      file = option('--checkpoint', null);
    if (!c || !engine.crews.includes(crew) || (!file && args.includes('--step')))
      throw Error('Choose a valid case and crew and a checkpoint path for single steps.');
    const m = book.maps[c.map],
      id = 'local-' + n + '-' + crew,
      s =
        file && fs.existsSync(file)
          ? engine.restore(fs.readFileSync(file, 'utf8'), id)
          : engine.begin(m.manifest, crew, c.width, id, c.slots);
    if (args.includes('--step')) engine.step(s, m.world);
    else engine.finish(s, m.world);
    if (file) {
      const temp = file + '.' + process.pid + '.tmp';
      fs.writeFileSync(temp, engine.checkpoint(s));
      fs.renameSync(temp, file);
    }
    console.log(
      JSON.stringify(
        {
          phase: s.phase,
          reads: s.calls,
          evidence: s.evidence,
          mail: s.mail,
          score: s.phase === 'done' ? engine.score(s, m.expected, c) : null,
        },
        null,
        2,
      ),
    );
  }
  const diagram = document.createElement('town-flow');
  diagram.dataset.model = encodeURIComponent(JSON.stringify(B.flow));
  $('flow').append(diagram);
  paint();
})();
