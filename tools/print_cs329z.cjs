// Eight-page take-home edition of the in-site discussion.
// Run after build.py. Chromium's normal print of WebP would embed raw pixels.
// Encoding the same images as JPEG keeps the PDF small and text selectable.
const assert = require('node:assert/strict');
const {run,root} = require('../tests/runtime.cjs');
const path = require('node:path');
assert(!process.env.VOYAGE_BASE, 'Print from local assets only');

const lesson = process.argv[2] || '01';
assert(/^\d\d$/.test(lesson), 'Use a two-digit lecture number');
run(async (browser, base) => {
  const page = await browser.newPage({viewport:{width:1280,height:720},locale:'zh-CN'});
  await page.emulateMedia({media:'print'});
  await page.goto(base + `cs329z/${lesson}-talk.html`);
  await page.evaluate(async () => {
    const url = document.querySelector('.qr title').textContent;
    for (const a of document.querySelectorAll('a[href]')) {
      a.href = new URL(a.getAttribute('href'), url).href;
    }
    const jpeg = async img => {
      await img.decode();
      const buffer = document.createElement('canvas');
      buffer.width = img.naturalWidth;
      buffer.height = img.naturalHeight;
      buffer.getContext('2d').drawImage(img,0,0);
      return buffer.toDataURL('image/jpeg',.86);
    };
    for (const img of document.images) {
      img.src = await jpeg(img);
      await img.decode();
    }
    const cats = new Image();
    cats.src = 'cats.webp';
    const encoded = await jpeg(cats);
    for (const element of document.querySelectorAll('.cat')) {
      element.style.backgroundImage = 'url(' + encoded + ')';
    }
    cats.src = encoded;
    await cats.decode();
    await document.fonts.ready;
  });
  assert.equal(await page.locator('.answer:visible').count(), 5);
  assert.equal(await page.locator('.scene:visible').count(), 8);
  const heights = await page.locator('.scene').evaluateAll(scenes => scenes.map(s => s.scrollHeight));
  assert(heights.every(h => h === 720), 'Review slide heights ' + JSON.stringify(heights));
  const pdf = await page.pdf({path:path.join(root,`cs329z/${lesson}-talk.pdf`),
    preferCSSPageSize:true, printBackground:true, tagged:true, outline:true});
  assert(!pdf.includes(Buffer.from('127.0.0.1:')), 'Local URL in PDF');
  console.log('Rendered', heights.length, 'pages,', pdf.length, 'bytes');
}).catch(error => {console.error(error); process.exitCode = 1;});
