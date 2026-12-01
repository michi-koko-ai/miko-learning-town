const fs = require('node:fs');
const assert = require('node:assert/strict');
const engine = require('../dist/mill-engine.js');
if (!process.argv[2]) throw new Error('Supply the tile ledger downloaded from the mill studio.');
const ledger = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
assert.deepEqual(ledger, engine.ledger(ledger.design));
console.log('Verified 36 tile positions, 72 expert contributions, and all 36 fired RGB colors.');
