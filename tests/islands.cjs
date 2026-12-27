const { Window } = require('happy-dom');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const read = (file) => fs.readFileSync('dist/' + file, 'utf8');
function start(width, height, hash = '', storage = {}) {
  const port = /^#(start|memory|serving|plan|eval|tools)$/.exec(hash);
  const path = port ? 'island-' + port[1] + '.html' : 'islands.html';
  const win = new Window({
    width,
    height,
    url: 'https://miko.test/' + path + (port ? '' : hash),
    settings: {
      disableJavaScriptFileLoading: true,
      disableCSSFileLoading: true,
      disableJavaScriptEvaluation: true,
      disableComputedStyleRendering: true,
      disableIframePageLoading: true,
    },
  });
  const d = win.document;
  d.documentElement.innerHTML = read(path).replace(/<!doctype html>|<\/?html.*?>/gi, '');
  for (const [key, value] of Object.entries(storage)) win.localStorage.setItem(key, value);
  win.eval(read('passport.js'));
  win.eval(read('town-catalog.js') + '\n;' + read('islands.js'));
  return win;
}
for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  const win = start(width, height);
  let d = win.document;
  const q = (s) => d.querySelector(s),
    all = (s) => Array.from(d.querySelectorAll(s));
  assert.equal(q('dialog'), null);
  const home = () => {
    assert.equal(q('#home-label').textContent, '返回主海图');
    q('[data-home]').click();
    assert.equal(q('#atlas').hidden, false);
    assert.equal(q('#destination').hidden, true);
    assert.equal(q('iframe'), null);
    assert.equal(win.location.hash, '#map');
  };
  const go = (s) => {
    q(s).click();
    assert.ok(!q('#atlas') || q('#atlas').hidden, s);
    assert.equal(q('#destination').hidden, false, s);
    assert.equal(q('[data-home]').hidden, false);
  };
  assert.equal(all('.port').length, 6);
  assert.equal(all('.cross').length, 6);
  assert.equal(all('.lane').length, 6);
  const coast = q('.coast');
  assert.equal(coast.parentElement.getAttribute('href'), 'island-serving.html');
  assert.ok(coast.getAttribute('d').startsWith(width > height ? 'M655' : 'M505'));
  assert.equal(all('.lane-hit').length, 6);
  for (const [i, path] of all('.lane-hit').entries()) {
    assert.equal(path.getAttribute('d'), all('.lane')[i].getAttribute('d'));
    path.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true }));
    assert.equal(win.location.hash, '#cross-' + i);
    assert.equal(q('h1').textContent, all('.cross')[i].getAttribute('aria-label'));
    home();
  }
  const crosses = all('.cross').map((b) =>
    ['--x', '--y'].map((k) => parseFloat(b.style.getPropertyValue(k))),
  );
  assert.ok(crosses.flat().every((coord) => coord > 0 && coord < 100));
  assert.equal(q('.port').style.getPropertyValue('--x'), width > height ? '17%' : '23%');
  console.log(width, crosses);
  const links = new Set();
  for (const port of all('.port')) {
    assert.equal(port.tagName, 'A');
    assert.equal(port.getAttribute('href'), 'island-' + port.dataset.open + '.html');
    assert.equal(port.getAttribute('target'), null);
    const island = start(width, height, '#' + port.dataset.open);
    d = island.document;
    assert.equal(q('#atlas'), null);
    assert.equal(q('dialog'), null);
    assert.equal(q('[data-home]').getAttribute('href'), 'islands.html');
    assert.ok(q('#heading').textContent.includes(port.querySelector('strong').textContent));
    assert.equal(all('.answer').length, 2);
    for (const b of all('.answer')) b.click();
    assert.equal(all('.right').length, 1);
    const lead = q('a.depart').dataset.game;
    go('button[data-open^=list-]');
    let games = all('#results a').map((a) => a.dataset.game);
    assert.ok(games.includes(lead));
    for (const g of games) links.add(g);
    console.log(q('h1').textContent, games.length);
    assert.equal(island.location.hash, '#list-' + port.dataset.open);
    assert.equal(q('[data-home]').textContent,'返回主海图');
    island.close();
    d = win.document;
  }
  for (const cross of all('.cross')) {
    cross.click();
    const lead = q('a.depart').dataset.game;
    const common = all('article a.row').map((a) => a.dataset.game);
    assert.ok(common.includes(lead));
    assert.ok(q('h1').textContent === cross.getAttribute('aria-label'));
    home();
  }
  go('.ship');
  assert.equal(all('article .row').length, 6);
  home();
  go('[data-open=search]');
  const total = all('#results a').length;
  assert.equal(total, links.size);
  for (const a of all('#results a')) {
    assert.ok(links.has(a.dataset.game));
    assert.equal(a.hash, '#play/' + encodeURIComponent(a.dataset.game));
    const game = read(a.dataset.game.split('#')[0]);
    assert.ok(game.includes('course-ticket.js'));
  }
  q('input').value = 'KV cache';
  q('input').dispatchEvent(new win.Event('input', { bubbles: true }));
  assert.ok(all('#results a').length > 0 && all('#results a').length < total);
  home();
  win.localStorage.setItem('miko.learning-town.v1', JSON.stringify({ done: ['q01'] }));
  win.dispatchEvent(new win.Event('pageshow'));
  assert.ok(q('#score').textContent.startsWith('1/'));
  go('#stamps');
  assert.ok(q('article').textContent.includes('1 / ' + total));
  home();
  assert.equal(all('.port.earned').length, 0); // previous guest pages were closed
  go('[data-open=search]');
  go('a[data-game="index.html#play/q01"]');
  assert.equal(q('iframe').src, 'https://miko.test/index.html?atlas=1&v=5#play/q01');
  assert.equal(q('#home-label').textContent, '返回主海图');
  home();
  win.dispatchEvent(new win.Event('pageshow'));
  go('#crew');
  assert.equal(q('iframe').src,'https://miko.test/index.html?atlas=1&v=5#play/q01');
  home();
  win.close();
  console.log('All', total, 'unique quests accounted for');
}
for (const key of ['start', 'list-serving', 'cross-3', 'search', 'log']) {
  const w = start(390, 844, '#' + key);
  assert.equal(w.document.querySelector('#destination').hidden, false);
  w.close();
  const game = new Window({ url: 'https://miko.test/index.html?isle=' + key + '#play/q01' });
  game.document.body.innerHTML = '<header><nav></nav></header>';
  game.eval(read('course-ticket.js'));
  assert.equal(game.document.querySelector('nav a').href, 'https://miko.test/islands.html#map');
  game.close();
}
console.log('Return tickets OK');
if (fs.existsSync('Miko-Islands.html')) {
  const win = new Window({
    url: 'about:srcdoc',
    settings: {
      disableJavaScriptFileLoading: true,
      disableCSSFileLoading: true,
      disableJavaScriptEvaluation: true,
      disableComputedStyleRendering: true,
    },
  });
  const html = fs.readFileSync('Miko-Islands.html', 'utf8');
  assert.doesNotMatch(html, /<script[^>]+src=|<link rel="stylesheet"/);
  const d = win.document;
  d.documentElement.innerHTML = html.replace(/<!doctype html>|<\/?html.*?>/gi, '');
  win.eval(d.querySelector('script:not([type])').textContent);
  const q = (s) => d.querySelector(s);
  assert.ok(q('body').hasAttribute('data-preview'));
  assert.equal(q('#score').textContent, '0/ 6');
  q('#crew').click();
  q('.answer[data-answer="1"]').click();
  assert.equal(q('#score').textContent, '1/ 6');
  assert.equal(q('a.depart').getAttribute('href'), '#play/index.html%23play%2Fq01');
  assert.equal(q('dialog, [target="_blank"]'), null);
  q('#feedback .link').click();
  assert.equal(q('h1').textContent, '启航岛 ↔ 记忆岛');
  q('button[data-open="memory"].link').click();
  assert.equal(q('h1').textContent, '记忆岛');
  q('[data-home]').click();
  q('.port').click();
  q('a.depart').click();
  const frame = q('iframe');
  assert.ok(frame.srcdoc.includes('data-initial-quest="play/q01"'));
  assert.doesNotMatch(frame.srcdoc, /<dialog|showModal|target="_blank"/);
  const embedded = new Window({
    url: 'about:srcdoc',
    settings: {
      disableJavaScriptEvaluation: true,
      disableCSSFileLoading: true,
      disableComputedStyleRendering: true,
    },
  });
  embedded.document.documentElement.innerHTML = frame.srcdoc.replace(/<!doctype html>|<\/?html.*?>/gi, '');
  embedded.eval(embedded.document.querySelector('script:not([type])').textContent);
  assert.equal(embedded.document.querySelector('#game-dialog').hidden, false);
  assert.equal(embedded.document.querySelector('#dialog-title').textContent, 'The missing ferry bell');
  const core = JSON.parse(q('#core-quests').textContent);
  for (const id of [...JSON.parse(read('quests.json')).map((item) => item.id), 'festival']) {
    const lesson = new Window({
      url: 'about:srcdoc',
      settings: {
        disableJavaScriptEvaluation: true,
        disableCSSFileLoading: true,
        disableComputedStyleRendering: true,
        disableIframePageLoading: true,
      },
    });
    lesson.document.documentElement.innerHTML = core
      .replace('__INITIAL_QUEST__', 'play/' + id)
      .replace(/<!doctype html>|<\/?html.*?>/gi, '');
    lesson.eval(lesson.document.querySelector('script:not([type])').textContent);
    assert.equal(lesson.document.querySelector('#game-dialog').hidden, false);
    assert.ok(lesson.document.querySelector('#dialog-title').textContent);
    lesson.close();
  }
  console.log('All 25 bundled quests opened as pages');
  embedded.close();
  q('[data-home]').click();
  assert.equal(q('iframe'), null);
  q('.cross').click();
  q('a.depart').click();
  assert.equal(q('iframe').src, 'https://michi-koko-ai.github.io/miko-learning-town/azukari.html#hall');
  q('[data-home]').click();
  assert.ok(!q('#atlas').hidden);
  console.log('Standalone map, quiz, linked exercise and onward voyage OK');
  win.close();
}
// Complete an original three-round quest and read its actual passport from the map.
{
  const game = new Window({
    url: 'https://miko.test/index.html?isle=start#play/q01',
    settings: {
      disableJavaScriptFileLoading: true,
      disableCSSFileLoading: true,
      disableJavaScriptEvaluation: true,
      disableComputedStyleRendering: true,
    },
  });
  const d = game.document;
  d.documentElement.innerHTML = read('index.html').replace(/<!doctype html>|<\/?html.*?>/gi, '');
  for (const script of ['passport.js', 'learning-flow.js', 'town.js', 'course-ticket.js']) game.eval(read(script));
  const quest = JSON.parse(read('quests.json'))[0];
  for (const step of quest.rounds) {
    d.querySelector('[data-option="' + step.correct + '"]').click();
    d.querySelector('#next-round').click();
  }
  assert.equal(d.querySelector('dialog'), null);
  assert.equal(d.querySelector('#game-dialog').hidden, false);
  assert.equal(d.querySelector('#main').hidden, true);
  assert.equal(d.querySelector('#close-dialog').textContent, '← 返回主海图');
  const key = 'miko.learning-town.v1';
  const map = start(390, 844, '#start', { [key]: game.localStorage.getItem(key) });
  assert.equal(map.document.querySelector('#score').textContent, '1/ 387');
  assert.equal(map.document.querySelector('article progress').value, 1);
  console.log('Original ferry quest completed and credited on the map');
  game.close();
  map.close();
}
// Exercise the browser's history rather than a separate in-app back stack.
(async () => {
  const win = start(390, 844);
  const q = (s) => win.document.querySelector(s);
  const settle = () => new Promise((resolve) => setTimeout(resolve, 30));
  q('[data-open=search]').click();
  q('input').value = 'KV cache';
  q('input').dispatchEvent(new win.Event('input', { bubbles: true }));
  const title = q('#results a').dataset.game;
  q('#results a').click();
  assert.ok(q('#activity iframe'));
  win.history.back();
  await settle();
  assert.equal(win.location.hash, '#search');
  assert.equal(q('input').value, 'KV cache');
  assert.equal(q('#results a').dataset.game, title);
  win.history.forward();
  await settle();
  assert.ok(q('iframe'));
  q('[data-home]').click();
  assert.equal(q('#atlas').hidden, false);
  win.close();
  console.log('Back, forward, search preservation and map return OK');
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
