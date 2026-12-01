/* The shrine is a real in-memory SQLite database, accessed only by this page. */
function openShrineStore(sqlite3) {
  const db = new sqlite3.oo1.DB(':memory:', 'c');
  const run = (sql, bind = []) => db.exec({ sql, bind });
  const rows = (sql, bind = []) =>
    db.exec({ sql, bind, rowMode: 'object', returnValue: 'resultRows' });
  const value = (sql, bind) => db.selectValue(sql, bind);
  function rebuild(guest) {
    run('DELETE FROM ingredients WHERE guest=?', [guest]);
    run(
      'INSERT INTO ingredients SELECT guest,id,revision FROM facts WHERE guest=? AND body IS NOT NULL',
      [guest],
    );
    const text = rows('SELECT body FROM facts WHERE guest=? AND body IS NOT NULL ORDER BY id', [
      guest,
    ])
      .map((r) => r.body)
      .join(' ');
    run('INSERT OR REPLACE INTO summaries VALUES(?,?,0)', [guest, text]);
  }
  function plant() {
    db.exec(`CREATE TABLE facts(id TEXT PRIMARY KEY,guest TEXT,revision INTEGER,body TEXT);
      CREATE VIRTUAL TABLE petals USING fts5(id UNINDEXED,guest UNINDEXED,revision UNINDEXED,body);
      CREATE TABLE summaries(guest TEXT PRIMARY KEY,body TEXT,dirty INTEGER);
      CREATE TABLE ingredients(guest TEXT,fact TEXT,revision INTEGER,PRIMARY KEY(guest,fact));
      CREATE TABLE jobs(id INTEGER PRIMARY KEY,fact TEXT,guest TEXT,revision INTEGER,body TEXT);`);
    db.transaction(() => {
      for (const fact of [
        ['K-1', 'Koko', 1, 'Nickname: Bean.'],
        ['K-2', 'Koko', 1, 'Favorite tea: plum.'],
        ['F-1', 'Fig', 1, 'Her rabbit is named Bean.'],
      ]) {
        run('INSERT INTO facts VALUES(?,?,?,?)', fact);
        run('INSERT INTO petals VALUES(?,?,?,?)', fact);
      }
      rebuild('Koko');
      rebuild('Fig');
      db.exec(
        "INSERT INTO jobs(fact,guest,revision,body) SELECT id,guest,revision,body FROM facts WHERE id='K-1'",
      );
    });
  }
  function retire(guest, id) {
    return db.transaction(() => {
      const hit = rows('SELECT revision,body FROM facts WHERE guest=? AND id=?', [guest, id])[0];
      if (!hit) return null;
      if (hit.body === null) return hit.revision;
      run('UPDATE facts SET body=NULL,revision=revision+1 WHERE guest=? AND id=?', [guest, id]);
      run(
        'UPDATE summaries SET dirty=1 WHERE guest IN (SELECT guest FROM ingredients WHERE fact=?)',
        [id],
      );
      return hit.revision + 1;
    });
  }
  function search(guest, term, guarded) {
    if (!term.trim()) return [];
    const expression = '"' + term.trim().replaceAll('"', '""') + '"';
    const sql = guarded
      ? 'SELECT f.body FROM petals JOIN facts f ON f.id=petals.id AND f.guest=petals.guest WHERE petals MATCH ? AND f.guest=? AND f.body IS NOT NULL AND f.revision=petals.revision ORDER BY f.id'
      : 'SELECT body FROM petals WHERE petals MATCH ? AND guest=? ORDER BY id';
    return rows(sql, [expression, guest]).map((r) => r.body);
  }
  function summary(guest) {
    return value('SELECT body FROM summaries WHERE guest=? AND dirty=0', [guest]) ?? null;
  }
  function worker() {
    return db.transaction(() => {
      const job = rows('SELECT * FROM jobs WHERE id=1')[0];
      if (!job) return 'no pending job';
      const args = [job.fact, job.guest, job.revision];
      const live = value(
        'SELECT 1 FROM facts WHERE id=? AND guest=? AND revision=? AND body IS NOT NULL',
        args,
      );
      if (live) {
        run('DELETE FROM petals WHERE id=? AND guest=?', args.slice(0, 2));
        run('INSERT INTO petals VALUES(?,?,?,?)', [...args, job.body]);
      }
      run('DELETE FROM jobs WHERE id=1');
      return live ? 'indexed' : 'discarded stale revision';
    });
  }
  function sweep(guest) {
    return db.transaction(() => {
      run(
        'DELETE FROM petals WHERE guest=? AND NOT EXISTS (SELECT 1 FROM facts f WHERE f.id=petals.id AND f.guest=petals.guest AND f.revision=petals.revision AND f.body IS NOT NULL)',
        [guest],
      );
      const n = db.changes();
      rebuild(guest);
      return n;
    });
  }
  function snapshot() {
    return {
      facts: rows('SELECT * FROM facts ORDER BY id'),
      petals: rows('SELECT id,guest,revision,body FROM petals ORDER BY id'),
      summaries: rows('SELECT * FROM summaries ORDER BY guest'),
      ingredients: rows('SELECT * FROM ingredients ORDER BY guest,fact'),
      jobs: rows('SELECT * FROM jobs ORDER BY id'),
    };
  }
  function preview() {
    // A savepoint lets the learner try a deliberately unchecked writer and roll the experiment back.
    if (!value('SELECT count(*) FROM jobs')) return null;
    db.exec('SAVEPOINT preview');
    try {
      db.exec(
        'DELETE FROM petals WHERE id=(SELECT fact FROM jobs WHERE id=1) AND guest=(SELECT guest FROM jobs WHERE id=1)',
      );
      db.exec('INSERT INTO petals SELECT fact,guest,revision,body FROM jobs WHERE id=1');
      return { index: search('Koko', 'Bean', false), app: search('Koko', 'Bean', true) };
    } finally {
      db.exec('ROLLBACK TO preview; RELEASE preview');
    }
  }
  plant();
  return { retire, search, summary, worker, sweep, snapshot, preview, close: () => db.close() };
}
