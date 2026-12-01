import fs from 'node:fs';
import assert from 'node:assert/strict';
import { run, configFor, receipt, assess, sealCards } from './tengu-market.mjs';
const file = process.argv[2];
if (file) {
  const saved = JSON.parse(fs.readFileSync(file));
  assert.equal(saved.lab, 'Tengu Ledger Dungeon');
  assert.ok(Array.isArray(saved.stamps) && saved.stamps.length <= 3);
  for (const [floor, stamp] of saved.stamps.entries()) {
    assert.equal(stamp.config.floor, floor);
    const actual = await run(stamp.config);
    const { seal, ...record } = stamp;
    assert.deepEqual(receipt(actual), record);
    assert.equal(seal, sealCards(actual).find((card) => card.correct).key);
    assert.ok(assess(actual).pass);
  }
  if (saved.last) {
    assert.deepEqual(receipt(await run(saved.last.config)), saved.last);
  }
  console.log('PASS replayed ' + saved.stamps.length + ' dungeon stamps and the saved expedition.');
} else {
  for (const route of ['sequence', 'batch', 'program']) {
    const r = await run(configFor(1, route));
    console.log(route, JSON.stringify(receipt(r)));
  }
}
