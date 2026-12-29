// Render the editable print master with local fonts. No network is needed.
const {run} = require('../tests/runtime.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const asset = name => path.join(root, 'dist/cs329z', name);
const input = name => path.join(root, 'src/cs329z', name);
assert(!process.env.VOYAGE_BASE, 'Render only from local assets');
run(async (browser, base) => {
  const size = {width:1080, height:1440};
  const page = await browser.newPage({viewport:size, locale:'zh-CN'});
  const card = fs.readFileSync(input('card-01.html'), 'utf8').replaceAll('../../dist/cs329z/', '');
  await page.route('**/card-01.html', r => r.fulfill({contentType:'text/html', body:card}));
  await page.route('**/qr-01.svg', r => r.fulfill({path:input('qr-01.svg')}));
  await page.goto(base + 'cs329z/card-01.html');
  const status = await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(img => img.decode()));
    const rect = s => document.querySelector(s).getBoundingClientRect();
    return {
      brush:document.fonts.check('88px "Miko brush"', '智能体系统'),
      width:document.documentElement.scrollWidth, height:document.documentElement.scrollHeight,
      gap:rect('.last').top - rect('.ribbon').bottom,
      title:rect('h1').height, question:rect('.question').height
    };
  });
  assert(status.brush && status.width === size.width && status.height === size.height &&
    status.gap >= 14 && status.title <= 110 && status.question <= 63,
    'Check the brush and Chinese fonts, then review the card layout ' + JSON.stringify(status));
  await page.screenshot({path:asset('01-card.jpg'), type:'jpeg', quality:96});
  console.log('Rendered 1080 × 1440 card with', Math.round(status.gap), 'px before the QR strip');
}).catch(error => {console.error(error); process.exitCode = 1;});
