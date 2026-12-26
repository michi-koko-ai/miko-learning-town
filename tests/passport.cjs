const { Window } = require('happy-dom');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = (name) => fs.readFileSync('dist/' + name, 'utf8');
const key = 'miko.learning-town.v1';
const old = JSON.stringify({done:['q01'], steps:{q02:1}});
function open(path, legacy, adapter) {
  const win = new Window({
    url: 'https://miko.test/' + path,
    settings: {disableJavaScriptFileLoading:true,disableJavaScriptEvaluation:true,
      disableCSSFileLoading:true,disableComputedStyleRendering:true,disableIframePageLoading:true}
  });
  const doc = win.document;
  doc.documentElement.innerHTML = read(path.split('#')[0]).replace(/<!doctype html>|<\/?html.*?>/gi, '');
  const original = win.localStorage;
  const session = win.sessionStorage;
  if (legacy) original.setItem(key, legacy);
  win.eval(read('passport.js'));
  const pass = win.MikoPassport;
  if (adapter) pass.connect(adapter.entries, adapter.write);
  const q = (s) => doc.querySelector(s);
  if (path.startsWith('islands')) win.eval(read('town-catalog.js')+'\n;'+read('islands.js'));
  else if (path.startsWith('index')) win.eval(read('learning-flow.js')+'\n;'+read('town.js'));
  else win.eval([...doc.querySelectorAll('script:not([src])')].map(el => el.textContent).join('\n;'));
  return {q, pass, original, session, win};
}
async function verify() {
  const guest = open('islands.html', old);
  assert.equal(guest.q('#welcome').textContent, '继续第 2 关');
  guest.q('#crew').click();
  assert(guest.q('iframe').src.endsWith('#play/q02'));
  guest.pass.data.setItem(key,'{}');
  guest.pass.session.setItem('miko-test','x');
  assert.equal(guest.original.getItem(key),old);
  assert.equal(guest.original.length,1);
  assert.equal(guest.session.length,0);
  assert.equal(guest.pass.status,'体验模式 · 未存档');
  guest.win.close();
  const fresh = open('attention.html');
  fresh.q('[data-step="2"]').click();
  assert.equal(fresh.q('#rail [aria-current=step]').dataset.step, '2');
  assert.equal(fresh.original.length, 0);
  fresh.win.close();
  const reopened = open('attention.html');
  assert.equal(reopened.q('#rail [aria-current=step]').dataset.step, '0');
  reopened.win.close();

  // The following is a test double, never a live service.
  const entries = {};
  let offline = false;
  const adapter = {entries,write: async (batch) => {
    await Promise.resolve();
    if (offline) throw Error('offline');
    Object.assign(entries, batch);
  }};
  const a = open('attention.html', null, adapter);
  a.q('[data-step="1"]').click();
  await Promise.resolve();
  a.q('[data-step="2"]').click();
  await a.pass.flush();
  assert.equal(a.pass.status, '已保存到云端');
  assert.equal(a.original.length, 0);
  a.win.close();
  const b = open('attention.html', null, adapter);
  assert.equal(b.q('#rail [aria-current=step]').dataset.step, '2');
  offline = true;
  b.q('[data-step="3"]').click();
  await b.pass.flush();
  assert.equal(b.pass.status,'未保存 · 点击重试');
  assert.equal(entries['miko.lamp.position.v1'], '2');
  assert.equal(b.original.length,0);
  offline = false;
  await b.pass.flush();
  assert.equal(entries['miko.lamp.position.v1'], '3');
  b.win.close();
  const quest = open('index.html#play/q02',null,adapter);
  await quest.pass.flush();
  quest.win.close();
  const map = open('islands.html',null,adapter);
  assert.equal(map.q('#welcome').textContent,'继续第 2 关');
  map.win.close();
  console.log('Guest reset, read-only legacy level 2, simulated save ordering and retry passed');
}
verify().catch(err => { console.error(err); process.exitCode=1; });
