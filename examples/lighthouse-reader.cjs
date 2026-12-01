(function () {
  const E = require('../dist/lighthouse-engine'),
    fs = require('node:fs'),
    crypto = require('node:crypto');
  function cases(seed) {
    const items = [];
    for (let i = 0; i < 30; i++)
      for (const [condition, position] of [
        ['near start', 1],
        ['middle', 4],
        ['near end', 7],
        ['oracle', 4],
        ['closed book', 4],
      ]) {
        const v = E.voyage((seed + i * 1837) >>> 0, 9, position),
          deck =
            condition === 'oracle'
              ? v.deck.filter((s) => v.want.evidence.includes(s.id))
              : condition === 'closed book'
                ? []
                : v.deck;
        const id = crypto
          .createHash('sha256')
          .update('quay/1/' + seed + '/' + i + '/' + condition)
          .digest('hex')
          .slice(0, 16);
        items.push({
          id,
          condition,
          want: v.want,
          input: {
            id,
            question: 'Which current lens belongs to ' + v.subject + '?',
            subject: v.subject,
            slips: deck,
          },
        });
      }
    return items.sort((a, b) => a.id.localeCompare(b.id));
  }
  function grade(items, answers) {
    const byId = new Map(),
      known = new Set(items.map((c) => c.id));
    for (const a of answers) {
      if (!a || !known.has(a.id) || byId.has(a.id)) throw Error('Unknown or duplicate receipt ID');
      byId.set(a.id, a);
    }
    const totals = {};
    for (const c of items) {
      const t = (totals[c.condition] ||= {
        attempts: 0,
        missing: 0,
        invalid: 0,
        answer: 0,
        evidence: 0,
        joint: 0,
      });
      t.attempts++;
      const a = byId.get(c.id);
      if (!a) {
        t.missing++;
        continue;
      }
      if (
        ![a.answer, a.evidence].every(
          (v) => Array.isArray(v) && v.every((s) => typeof s === 'string'),
        )
      ) {
        t.invalid++;
        continue;
      }
      const g = E.score(c.want, a);
      for (const k of ['answer', 'evidence', 'joint']) t[k] += Number(g[k]);
    }
    return totals;
  }
  const lines = (file) =>
    fs
      .readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .filter(Boolean)
      .map((s) => JSON.parse(s));
  const emit = (rows) => {
    for (const r of rows) console.log(JSON.stringify(r));
  };
  function main(args) {
    const [cmd, ...rest] = args;
    if (cmd === 'baseline') {
      const mode = rest[1] || 'edges';
      if (!['edges', 'full'].includes(mode)) throw Error('Baseline reader must be edges or full');
      emit(
        lines(rest[0]).map((p) => {
          const r = E.readLens(p.slips, p.subject, mode);
          return { id: p.id, answer: r.answer, evidence: r.evidence };
        }),
      );
      return;
    }
    if (!['make', 'score'].includes(cmd))
      throw Error(
        'Usage: make [seed] | baseline prompts.jsonl [edges|full] | score answers.jsonl [seed]',
      );
    const seed = Number((cmd === 'make' ? rest[0] : rest[1]) ?? E.startingSeed);
    if (!Number.isSafeInteger(seed) || seed < 0 || seed > 4294967295)
      throw Error('Choose an unsigned 32-bit integer seed');
    const rows = cases(seed);
    if (cmd === 'make') emit(rows.map((r) => r.input));
    else console.log(JSON.stringify(grade(rows, lines(rest[0])), null, 2));
  }
  if (require.main === module) {
    try {
      main(process.argv.slice(2));
    } catch (err) {
      console.error(err.message);
      process.exitCode = 1;
    }
  }
  module.exports = { cases, grade };
})();
