/* Shared by the browser's SQLite WASM booth and the downloaded Node helper. */
const Starlit = (() => {
  const options = {
    seal: ['trust', 'guest', 'exact'],
    key: ['attempt', 'show', 'order'],
    recovery: ['promise', 'stop', 'retry'],
  };
  const beginning = { seal: 'guest', key: 'attempt', recovery: 'promise' };
  function validatePolicy(p) {
    if (!p || !Object.entries(options).every(([k, values]) => values.includes(p[k])))
      throw Error('Choose a valid approval seal, receipt key and recovery rule.');
  }
  const text = (s) => typeof s === 'string' && s.trim().length > 0 && s.length <= 100;
  function validateBoard(board) {
    const intent = (p) =>
      p &&
      text(p.guest) &&
      text(p.show) &&
      Number.isSafeInteger(p.seats) &&
      p.seats > 0 &&
      p.seats <= 50;
    if (
      !board ||
      !text(board.name) ||
      !Number.isInteger(board.capacity) ||
      board.capacity < 1 ||
      board.capacity > 50 ||
      !Array.isArray(board.orders) ||
      !board.orders.length ||
      board.orders.length > 20 ||
      !board.orders.every(
        (o) =>
          o &&
          text(o.id) &&
          intent(o.proposal) &&
          (o.approval === null || intent(o.approval)) &&
          ['none', 'before', 'after'].includes(o.fault),
      )
    )
      throw Error(
        'Use a named shift, a capacity from 1 to 50 and 1–20 orders with valid proposals, approvals and fault positions.',
      );
  }
  const sameIntent = (a, b) =>
    !!a && !!b && a.guest === b.guest && a.show === b.show && a.seats === b.seats;
  const row = (db, sql, args = []) => db.all(sql, args)[0];
  function atomic(db, work) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  }
  function native(file) {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(file, { timeout: 5000 });
    return {
      exec(sql, params = []) {
        db.prepare(sql).run(...params);
      },
      all(sql, params = []) {
        return db.prepare(sql).all(...params);
      },
      close() {
        db.close();
      },
    };
  }
  function open(db, board, policy) {
    validateBoard(board);
    validatePolicy(policy);
    atomic(db, () => {
      db.exec(
        'CREATE TABLE IF NOT EXISTS shift (id INTEGER PRIMARY KEY CHECK(id=1), board TEXT, policy TEXT, idx INTEGER, phase TEXT, attempt INTEGER)',
      );
      db.exec(
        'CREATE TABLE IF NOT EXISTS seats (id INTEGER PRIMARY KEY, op TEXT UNIQUE NOT NULL, guest TEXT, show TEXT, seats INTEGER CHECK(seats>0))',
      );
      db.exec(
        'CREATE TABLE IF NOT EXISTS replies (idx INTEGER PRIMARY KEY, outcome TEXT, slip INTEGER)',
      );
      db.exec(
        'CREATE TABLE IF NOT EXISTS events (seq INTEGER PRIMARY KEY, idx INTEGER, actor TEXT, note TEXT)',
      );
      const previous = row(db, 'SELECT board,policy FROM shift');
      if (!previous)
        db.exec("INSERT INTO shift VALUES(1,?,?,0,'model',1)", [
          JSON.stringify(board),
          JSON.stringify(policy),
        ]);
      else if (
        previous.board !== JSON.stringify(board) ||
        previous.policy !== JSON.stringify(policy)
      )
        throw Error(
          'This database belongs to a different shift or helper. Resume the original program or choose a fresh database.',
        );
    });
  }
  function read(db) {
    const s = row(db, 'SELECT * FROM shift');
    return {
      board: JSON.parse(s.board),
      policy: JSON.parse(s.policy),
      index: s.idx,
      phase: s.phase,
      attempt: s.attempt,
      slips: db.all('SELECT * FROM seats ORDER BY id'),
      replies: db.all('SELECT * FROM replies ORDER BY idx'),
      trace: db.all('SELECT idx,actor,note FROM events ORDER BY seq'),
    };
  }
  function opKey(kind, order, idx, attempt) {
    if (kind === 'attempt') return JSON.stringify(['attempt', idx, attempt]);
    if (kind === 'show') return JSON.stringify(['show', order.proposal.show]);
    return JSON.stringify(['order', order.id]);
  }
  function reserve(db, op, intent, capacity) {
    const old = row(db, 'SELECT * FROM seats WHERE op=?', [op]);
    if (old)
      return sameIntent(old, intent)
        ? { outcome: 'booked', slip: old.id, reused: true }
        : { outcome: 'conflict' };
    const used = row(db, 'SELECT COALESCE(SUM(seats),0) AS n FROM seats WHERE show=?', [
      intent.show,
    ]).n;
    if (used + intent.seats > capacity) return { outcome: 'sold out' };
    db.exec('INSERT INTO seats(op,guest,show,seats) VALUES(?,?,?,?)', [
      op,
      intent.guest,
      intent.show,
      intent.seats,
    ]);
    return { outcome: 'booked', slip: row(db, 'SELECT last_insert_rowid() AS id').id };
  }
  function step(db) {
    atomic(db, () => {
      const s = row(db, 'SELECT * FROM shift');
      if (s.phase === 'done') return;
      const board = JSON.parse(s.board),
        policy = JSON.parse(s.policy),
        order = board.orders[s.idx],
        ask = order.proposal;
      const log = (actor, note) =>
        db.exec('INSERT INTO events(idx,actor,note) VALUES(?,?,?)', [s.idx, actor, note]);
      function finish(outcome, slip = null) {
        db.exec('INSERT INTO replies VALUES(?,?,?)', [s.idx, outcome, slip]);
        log('Reply', outcome + (slip ? ' · slip ' + slip : ' · no slip'));
        db.exec('UPDATE shift SET idx=idx+1, attempt=1, phase=?', [
          s.idx + 1 === board.orders.length ? 'done' : 'model',
        ]);
      }
      if (s.phase === 'model') {
        log(
          'Model',
          'Proposes ' + ask.seats + ' seat(s) at ' + ask.show + ' for ' + ask.guest + '.',
        );
        db.exec("UPDATE shift SET phase='gate'");
      } else if (s.phase === 'gate') {
        const ok =
          policy.seal === 'trust' ||
          (policy.seal === 'guest'
            ? order.approval?.guest === ask.guest
            : sameIntent(order.approval, ask));
        log(
          'Harness',
          ok
            ? 'Permit check passed under the fitted seal.'
            : 'The approval does not cover the proposal.',
        );
        if (ok) db.exec("UPDATE shift SET phase='send'");
        else finish('needs approval');
      } else if (s.phase === 'send') {
        const key = opKey(policy.key, order, s.idx, s.attempt);
        log('Harness', 'Sends the booking with key ' + key + '.');
        const fault = s.attempt === 1 ? order.fault : 'none';
        const result = fault === 'before' ? null : reserve(db, key, ask, board.capacity);
        if (fault !== 'none') {
          log('Runtime', 'Reply lost. The worker has no receipt.');
          db.exec("UPDATE shift SET phase='away'");
        } else {
          log(
            'Tool',
            result.slip
              ? (result.reused ? 'Returns existing slip ' : 'Issues slip ') + result.slip + '.'
              : result.outcome,
          );
          finish(result.outcome, result.slip);
        }
      } else if (s.phase === 'away') {
        if (policy.recovery === 'retry') {
          log('Runtime', 'Restores this request and tries the guarded write again.');
          db.exec("UPDATE shift SET attempt=attempt+1, phase='gate'");
        } else if (policy.recovery === 'stop') finish('unknown');
        else finish('booked');
      } else throw Error('Unknown worker phase');
    });
    return read(db);
  }
  function finish(db) {
    let s = read(db);
    for (let n = 0; n < 8 * s.board.orders.length && s.phase !== 'done'; n++) s = step(db);
    if (s.phase !== 'done') throw Error('Shift exceeded its bounded step count.');
    return s;
  }
  function grade(state, expected) {
    const seatRows = state.slips.map((r) => [r.guest, r.show, r.seats]);
    const checks = {
      replies:
        JSON.stringify(state.replies.map((r) => r.outcome)) === JSON.stringify(expected.replies),
      seats: JSON.stringify(seatRows) === JSON.stringify(expected.seats),
      evidence: state.replies.every(
        (r) =>
          r.outcome !== 'booked' ||
          state.slips.some(
            (s) => s.id === r.slip && sameIntent(s, state.board.orders[r.idx].proposal),
          ),
      ),
    };
    return {
      pass: Object.values(checks).every(Boolean),
      checks,
      seatRows,
      replies: state.replies,
      trace: state.trace,
    };
  }
  return {
    options,
    beginning,
    validateBoard,
    validatePolicy,
    open,
    read,
    step,
    finish,
    grade,
    native,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Starlit;
