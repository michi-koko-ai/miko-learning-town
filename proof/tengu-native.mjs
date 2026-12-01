import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { run, configFor, receipt, assess, sealCards } from '../examples/tengu-market.mjs';
const root = new URL('../', import.meta.url),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tengu-oracle-'));
const notebook = { lab: 'Tengu Ledger Dungeon', stamps: [], last: null };
const python = new URL('examples/check-tengu.py', root).pathname,
  file = path.join(tmp, 'notebook.json');
let count = 0;
for (const floor of [0, 1, 2])
  for (const route of ['sequence', 'batch', 'program'])
    for (const evidence of ['slips', 'total'])
      for (const retry of ['none', 'all', 'missing']) {
        const r = await run(configFor(floor, route, evidence, retry));
        const retries = floor !== 2 || retry === 'none' ? 0 : retry === 'all' ? 4 : 1;
        const incomplete = floor === 2 && retry === 'none';
        assert.equal(r.calls, 5 + retries);
        assert.equal(
          r.turns,
          route === 'sequence' ? 6 + retries : route === 'batch' ? 3 + Number(retries > 0) : 2,
        );
        assert.equal(r.report.total, floor === 2 ? (incomplete ? 75 : 96) : 66);
        assert.equal(r.peak, route === 'sequence' ? 1 : 4);
        assert.equal(r.counts.moon, 1 + Number(retries > 0));
        const replies = r.trace.filter((e) => e.type === 'reply'),
          calls = r.trace.filter((e) => e.type === 'call');
        assert.equal(calls.length, replies.length);
        assert.equal(new Set(calls.map((e) => e.id)).size, calls.length);
        for (const call of calls)
          assert.equal(replies.find((e) => e.id === call.id).label, call.label);
        assert.equal(
          r.toolBytes,
          Object.values(r.responses).reduce(
            (n, value) => n + Buffer.byteLength(JSON.stringify(value)),
            0,
          ),
        );
        assert.equal(
          r.visibleBytes,
          route === 'program' ? Buffer.byteLength(JSON.stringify(r.report)) : r.toolBytes,
        );
        assert.equal(
          assess(r).pass,
          evidence === 'slips' &&
            (floor === 0
              ? route === 'batch'
              : route === 'program' && (floor === 1 || retry === 'missing')),
        );
        notebook.last = receipt(r);
        fs.writeFileSync(file, JSON.stringify(notebook));
        execFileSync('python3', [python, file]);
        if (
          evidence === 'slips' &&
          ((floor === 0 && route === 'batch' && retry === 'none') ||
            (floor === 1 && route === 'program' && retry === 'none') ||
            (floor === 2 && route === 'program' && retry === 'missing'))
        )
          notebook.stamps.push({ ...receipt(r), seal: sealCards(r).find((c) => c.correct).key });
        count++;
      }
assert.equal(count, 54);
assert.equal(notebook.stamps.length, 3);
fs.writeFileSync(file, JSON.stringify(notebook));
execFileSync(process.execPath, [new URL('examples/play-tengu.mjs', root).pathname, file]);
execFileSync('python3', [python, file]);
notebook.stamps[1].report.halls[0].slips[0] = 'other-guest';
fs.writeFileSync(file, JSON.stringify(notebook));
assert.throws(() => execFileSync('python3', [python, file], { stdio: 'pipe' }));
assert.throws(() =>
  execFileSync(process.execPath, [new URL('examples/play-tengu.mjs', root).pathname, file], {
    stdio: 'pipe',
  }),
);
console.log(
  'PASS 54 worker expeditions. Independent SQLite ledger verified every reported subtotal, missing hall and returned slip. Checked tool-call pairing, boundaries, decision counts, result bytes and concurrency. Both offline checkers rejected a changed slip.',
);
