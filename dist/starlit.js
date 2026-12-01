(async () => {
  const E = Starlit,
    B = StarlitBook,
    id = (s) => document.getElementById(s);
  const saveKey = 'miko-starlit-theatre-v1/shift',
    stamp = 'miko-starlit-theatre-v1/stamp/booth';
  const escape = (v) =>
    String(v)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const phase = {
    model: 'The model proposes the next booking from the ticket.',
    gate: 'The harness checks whether the guest approved these exact arguments.',
    send: 'The tool tries to reserve seats and return a receipt.',
    away: 'The worker is interrupted. Resume using the fitted recovery rule.',
    done: 'The shift is closed. Compare each reply to the receipt and seat count.',
  };
  let sqlite,
    db,
    choice = 0,
    draft = { ...E.beginning },
    report = null,
    earned = false;
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(saveKey));
    earned = localStorage.getItem(stamp) === 'true';
  } catch {}
  if (saved) {
    try {
      E.validatePolicy(saved.draft);
      draft = saved.draft;
      if (Number.isInteger(saved.choice) && B.practice[saved.choice]) choice = saved.choice;
      if (Array.isArray(saved.report?.results) && saved.report.results.length === B.exam.length)
        report = saved.report;
    } catch {
      saved = null;
      draft = { ...E.beginning };
      report = null;
    }
  }
  function database(snapshot = null) {
    let handle;
    if (snapshot) {
      const bytes = Uint8Array.from(atob(snapshot), (c) => c.charCodeAt(0));
      sqlite.capi.sqlite3_js_posix_create_file('/starlit-restored.sqlite', bytes);
      handle = new sqlite.oo1.DB('/starlit-restored.sqlite', 'c');
    } else handle = new sqlite.oo1.DB(':memory:', 'c');
    return {
      handle,
      exec(sql, bind = []) {
        handle.exec({ sql, bind });
      },
      all(sql, bind = []) {
        return handle.exec({ sql, bind, rowMode: 'object', returnValue: 'resultRows' });
      },
      close() {
        handle.close();
      },
    };
  }
  function snapshot() {
    return sqlite.capi.sqlite3_js_db_export(db.handle.pointer);
  }
  function save() {
    try {
      const bytes = snapshot();
      let str = '';
      for (let n = 0; n < bytes.length; n += 8192)
        str += String.fromCharCode(...bytes.subarray(n, n + 8192));
      localStorage.setItem(saveKey, JSON.stringify({ choice, draft, report, database: btoa(str) }));
      if (earned) localStorage.setItem(stamp, 'true');
    } catch {
      id('notice').textContent =
        'Device storage is unavailable. You can keep playing and download your ledger and helper.';
    }
  }
  const intent = (p) =>
    p
      ? p.guest + ' · ' + p.show + ' · ' + p.seats + ' seat' + (p.seats === 1 ? '' : 's')
      : 'No signature';
  const ruleNames = (rules) =>
    ['seal', 'key', 'recovery']
      .map(
        (k) =>
          document.querySelector('[name="' + k + '"] option[value="' + rules[k] + '"]').textContent,
      )
      .join(' / ');
  function start() {
    const next = database();
    try {
      E.open(next, B.practice[choice], draft);
    } catch (e) {
      next.close();
      throw e;
    }
    db?.close();
    db = next;
  }
  function showPractice() {
    const s = E.read(db),
      order = s.board.orders[Math.min(s.index, s.board.orders.length - 1)];
    id('order').innerHTML =
      '<p><b>Guest approval</b> ' +
      escape(intent(order.approval)) +
      '</p><p><b>Model proposal</b> ' +
      escape(intent(order.proposal)) +
      '</p><p><b>Request</b> ' +
      escape(order.id) +
      '</p>';
    id('feedback').textContent = phase[s.phase];
    id('step').disabled = s.phase === 'done';
    id('step').textContent = s.phase === 'away' ? 'Resume the worker' : 'Take one step';
    id('ledger').innerHTML = s.slips.length
      ? s.slips
          .map((x) => '<span class="slip">Slip ' + x.id + ' · ' + escape(intent(x)) + '</span>')
          .join('')
      : '<p>No seats booked.</p>';
    id('trace').innerHTML = s.trace
      .map((t) => '<li><b>' + escape(t.actor) + '</b> ' + escape(t.note) + '</li>')
      .join('');
    if (!s.trace.length)
      id('trace').innerHTML = '<li>The worker is ready for its first proposal.</li>';
    const changed = JSON.stringify(s.policy) !== JSON.stringify(draft);
    id('fitted').textContent =
      (changed ? 'The current rehearsal still uses ' : 'Fitted for this rehearsal · ') +
      ruleNames(s.policy) +
      (changed ? '. Restart to try the new rules.' : '');
  }
  function evaluate(board, policy, expected) {
    const d = database();
    try {
      E.open(d, board, policy);
      return E.grade(E.finish(d), expected);
    } finally {
      d.close();
    }
  }
  function exam() {
    const results = B.exam.map((t) => evaluate(t.board, draft, t.expected));
    const index = Math.random() < 0.5 ? 0 : 1;
    report = {
      version: (report?.version || 0) + 1,
      policy: { ...draft },
      results,
      duel: { curtains: [index, 1 - index], round: 0, lifted: false },
    };
    save();
    showReport();
  }
  function duelState() {
    const b = B.practice[report.duel.curtains[report.duel.round]],
      d = database();
    try {
      E.open(d, b, report.policy);
      let state = E.read(d);
      while (state.phase !== 'away') state = E.step(d);
      return { lost: state, recovered: E.finish(d) };
    } finally {
      d.close();
    }
  }
  function showDuel() {
    const ready = report?.results.every((r) => r.pass);
    id('duel').hidden = !ready;
    if (!ready) return;
    const game = report.duel;
    if (game.round === 2) {
      id('encounter').innerHTML =
        '<p class="charm">✦ Firefly Keeper Seal earned</p><p>You identified an unissued seat and recovered an existing one. Each guest left with one matching receipt.</p>';
      return;
    }
    const state = duelState().lost;
    const count = state.slips.length;
    id('encounter').innerHTML =
      '<img src="assets/foe-moth.webp" alt="The Echo Moth"><p><b>Curtain ' +
      (game.round + 1) +
      ' of 2.</b> ' +
      escape(state.trace.at(-1).note) +
      ' Koko asks whether the retry will issue a new slip or return an existing one.</p>' +
      (game.lifted
        ? '<p class="charm" id="flap">' +
          (count
            ? 'Under the flap · slip 1, Koko, Firefly, one seat.'
            : 'Under the flap · the shop ledger is empty.') +
          '</p><div class="buttons"><button data-duel="issue">Issue a missing slip</button><button data-duel="return">Return the recorded slip</button></div>'
        : '<button data-duel="lift">Lift the ledger flap</button>');
  }
  function showReport() {
    const res = report?.results || [];
    id('lights').innerHTML = B.exam
      .map(
        (t, i) =>
          '<span class="lantern ' +
          (res[i]?.pass ? 'on' : '') +
          '" aria-label="' +
          escape(t.board.name) +
          ' · ' +
          (res[i]?.pass ? 'lit' : 'unlit') +
          '">' +
          (i + 1) +
          '</span>',
      )
      .join('');
    id('report-save').hidden = !report;
    id('score').textContent = report
      ? 'Submission ' +
        report.version +
        ' · ' +
        res.filter((r) => r.pass).length +
        ' of ' +
        res.length +
        ' lanterns lit. Submitted rules · ' +
        ruleNames(report.policy) +
        '.'
      : 'The lantern keeper is waiting for your first shift.';
    id('results').innerHTML = res
      .map((r, i) => {
        const t = B.exam[i],
          expected = t.expected;
        const rows = (xs) => xs.map((x) => x.join(' · ')).join(' / ') || 'empty';
        const tickets = t.board.orders
          .map(
            (o) =>
              '<li><b>' +
              escape(o.id) +
              '</b> · signed ' +
              escape(intent(o.approval)) +
              ' · proposed ' +
              escape(intent(o.proposal)) +
              '</li>',
          )
          .join('');
        return (
          '<details><summary>' +
          escape(t.board.name) +
          ' · ' +
          (r.pass ? 'lit' : 'inspect') +
          '</summary><p>Capacity per show · ' +
          t.board.capacity +
          '</p><ul>' +
          tickets +
          '</ul><p>Expected replies · ' +
          escape(expected.replies.join(' / ')) +
          '<br>Guest received · ' +
          escape(
            r.replies.map((x) => x.outcome + (x.slip ? ' [slip ' + x.slip + ']' : '')).join(' / '),
          ) +
          '</p><p>Expected seats · ' +
          escape(rows(expected.seats)) +
          '<br>Recorded seats · ' +
          escape(rows(r.seatRows)) +
          '</p><p>Every booking reply carries matching evidence · ' +
          (r.checks.evidence ? 'yes' : 'no') +
          '</p><ol>' +
          r.trace.map((x) => '<li>' + escape(x.actor) + ' · ' + escape(x.note) + '</li>').join('') +
          '</ol></details>'
        );
      })
      .join('');
    if (earned && !res.every((r) => r.pass))
      id('score').textContent += ' Your Firefly Keeper Seal is saved.';
    id('duel-note').textContent = '';
    showDuel();
  }
  function file(name, data, type) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  try {
    sqlite = await sqlite3InitModule();
    let restoreWarning = '';
    if (saved?.database) {
      try {
        db = database(saved.database);
        E.read(db);
      } catch {
        db?.close();
        db = null;
        restoreWarning = 'The rehearsal could not be restored. A fresh rehearsal is open.';
      }
    }
    if (!db) start();
    for (const [k, v] of Object.entries(draft)) id('rules').elements[k].value = v;
    id('curtain').replaceChildren(...B.practice.map((b, i) => new Option(b.name, i)));
    id('curtain').value = String(choice);
    const diagram = document.createElement('town-flow');
    diagram.setAttribute('data-model', encodeURIComponent(JSON.stringify(B.flow)));
    id('diagram').append(diagram);
    id('notice').textContent = restoreWarning;
    showPractice();
    showReport();
  } catch (e) {
    id('notice').textContent = 'The booth could not open its SQLite ledger. ' + e.message;
    return;
  }
  id('rules').addEventListener('change', () => {
    draft = Object.fromEntries(new FormData(id('rules')));
    save();
    showPractice();
  });
  id('new').onclick = () => {
    start();
    save();
    showPractice();
  };
  id('curtain').onchange = () => {
    choice = Number(id('curtain').value);
    start();
    save();
    showPractice();
  };
  id('step').onclick = () => {
    E.step(db);
    save();
    showPractice();
  };
  id('submit').onclick = exam;
  id('encounter').onclick = (e) => {
    const action = e.target.closest('[data-duel]')?.dataset.duel;
    if (!action || !report || report.duel.round >= 2) return;
    const game = report.duel;
    if (action === 'lift') {
      game.lifted = true;
      id('duel-note').textContent = '';
    } else {
      if (!game.lifted) return;
      const { lost, recovered } = duelState(),
        correct = lost.slips.length ? 'return' : 'issue';
      if (action !== correct) {
        id('duel-note').textContent = lost.slips.length
          ? 'Look for Koko’s slip already in the shop.'
          : 'The shop has no slip to return. What does it need to issue?';
        return;
      }
      game.round++;
      game.lifted = false;
      id('duel-note').textContent =
        'The resumed tool returned slip ' +
        recovered.replies[0].slip +
        '. The ledger contains ' +
        recovered.slips.length +
        ' booking.';
      if (game.round === 2) earned = true;
    }
    save();
    showDuel();
  };
  id('db-save').onclick = () =>
    file('starlit-rehearsal.sqlite', snapshot(), 'application/vnd.sqlite3');
  id('report-save').onclick = () => {
    if (report)
      file('starlit-shift-report.json', JSON.stringify(report, null, 2), 'application/json');
  };
  id('ticket-save').onclick = () =>
    file('shift.json', JSON.stringify(B.practice[choice], null, 2), 'application/json');
  id('helper-save').onclick = async () => {
    const policy = { ...draft },
      board = B.practice[choice];
    try {
      const reply = await fetch('starlit-engine.js');
      if (!reply.ok) throw Error('HTTP ' + reply.status);
      const source = await reply.text();
      file(
        'my-starlit-helper.cjs',
        source +
          '\n' +
          runStarlitCli.toString() +
          '\nrunStarlitCli(Starlit,' +
          JSON.stringify(board) +
          ',' +
          JSON.stringify(policy) +
          ');\n',
        'text/javascript',
      );
    } catch (e) {
      id('notice').textContent = 'Could not download the helper. ' + e.message;
    }
  };
  window.addEventListener('storage', (e) => {
    if (e.key === saveKey && e.newValue) location.reload();
  });
})();
