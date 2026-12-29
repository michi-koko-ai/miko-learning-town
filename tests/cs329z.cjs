// Browser and curriculum coverage for the standalone, no-storage course island.
// Run after python3 build.py. VOYAGE_BASE can point to the matching release.
const {run, root} = require('./runtime.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const island = 'island-cs329z.html';
const lecture = 'cs329z/01.html';
const talk = 'cs329z/01-talk.html';
const glossary = 'cs329z/glossary.html';
const topics = JSON.parse(fs.readFileSync(path.resolve(root, '../src/cs329z/terms.json'), 'utf8'));
const canonical = 'https://michi-koko-ai.github.io/miko-learning-town/' + lecture;
const original = 'https://youtu.be/DGI4vucR71w?si=fl2WiWECWq1pVKPr';
const playlist = 'https://www.youtube.com/playlist?list=PLPRcF5HR02_U';
const sizes = [
  [320, 568],
  [360, 640],
  [390, 844],
  [412, 910],
  [520, 700],
  [568, 320],
  [640, 360],
  [720, 432],
  [720, 920],
  [768, 1024],
  [820, 1080],
  [844, 390],
  [970, 750],
  [991, 738],
  [1024, 768],
  [1100, 720],
  [1200, 940],
  [1280, 800],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1440]
];

async function scan(page, name) {
  // Include the optional readings in axe when called with details open.
  const errors = await page.evaluate(async () =>
    (await axe.run()).violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary])])
  );
  assert.deepEqual(errors, [], name + ' ' + JSON.stringify(errors));
}

async function checkLayout(page, name) {
  const problems = await page.evaluate(() => {
    const issues = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('document overflow');
    for (const el of document.querySelectorAll(
      'h1,h2,h3,h4,article,section,button,a,select,li,summary,.scene,.simulation,.workbench,.deck-row,.slots,.ticket-trail'
    )) {
      if (!el.clientWidth || !el.checkVisibility()) continue;
      // On phones only the visually hidden title is clipped for screen readers.
      if (el.matches('.talk-tools h1') && el.clientWidth === 1 && el.clientHeight === 1) continue;
      if (el.scrollWidth > el.clientWidth + 3 || el.getBoundingClientRect().right > innerWidth + 2)
        issues.push(el.tagName + ' ' + el.id + ' ' + el.textContent.trim().slice(0, 24));
    }
    return issues;
  });
  assert.deepEqual(problems, [], name + ' ' + JSON.stringify(problems));
}

async function size(page, width, height) {
  await page.setViewportSize({width, height});
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function enter(page, base) {
  await page.goto(base + 'islands.html');
  const campus = page.locator('.v-campus');
  await campus.waitFor();
  for (const [w, h] of sizes) {
    await size(page, w, h);
    const errors = await campus.evaluate((a) => {
      const errors = [];
      const tag = a.querySelector('span').getBoundingClientRect();
      for (const el of [a, a.querySelector('span'), a.querySelector('img')]) {
        const box = el.getBoundingClientRect();
        const hit = document.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2);
        if (!a.contains(hit)) errors.push('Covered ' + el.tagName);
      }
      for (const port of document.querySelectorAll('#ports .port .sign,#ports button,.ship,.compass')) {
        const r = port.getBoundingClientRect();
        if (tag.x < r.right && tag.right > r.left && tag.top < r.bottom && tag.bottom > r.top)
          errors.push('Overlap ' + port.textContent.trim());
      }
      return errors;
    });
    assert.deepEqual(errors, [], w + ' campus ' + JSON.stringify(errors));
  }
  await size(page, 390, 844);
  await campus.click();
  await page.waitForURL(base + island);
  await page.goBack();
  await page.goto(base + 'islands.html#search');
  for (const term of ['斯坦福', 'Stanford CS 329Z', 'CS329Z', 'Agentic Systems']) {
    await page.locator('input[placeholder="岛名、关卡或知识点"]').fill(term);
    await page.waitForSelector('.v-course-link');
    assert.equal(await page.getAttribute('.v-course-link', 'href'), island);
  }
  const termLink = id => page.locator('.v-campus-terms a[href="' + glossary + '#' + id + '"]');
  await page.locator('input[placeholder="岛名、关卡或知识点"]').fill('Robustness');
  await termLink('robustness').waitFor();
  await page.goto(base + 'islands.html#glossary');
  for (const [key, id] of [['Agentic Systems', 'agentic-systems'], ['检索增强生成','rag'], ['MCP','mcp'], ['检索增强生成（RAG）','rag'], ['鲁棒性（Robustness）','robustness'], ['稳健性','robustness']]) {
    await page.locator('.v-lookup input').fill(key);
    await termLink(id).waitFor();
  }
  await termLink('robustness').click();
  await page.waitForURL(base + glossary + '#robustness');
  for (const place of ['#routes', '#seminar']) {
    await page.goto(base + 'islands.html' + place);
    await page.waitForSelector('.v-course-link');
    assert.equal(await page.getAttribute('.v-course-link', 'href'), island);
  }
  console.log('PASS campus hit targets and original routes at 22 sizes, search and bookshelf');
}

async function guide(page, base) {
  await page.goto(base + island);
  const stations = page.locator('.station');
  assert.equal(await stations.count(), 5);
  assert.equal(await page.locator('.group li').count(), 19);
  const companions = fs.readdirSync(path.resolve(root,'../src/cs329z'))
    .filter(name => /^\d{2}\.html$/.test(name)).sort().map(name => 'cs329z/' + name);
  const linked = await page.locator('.materials a.study').evaluateAll(list => list.map(a => a.getAttribute('href')));
  assert.deepEqual(linked, companions);
  assert(companions.every(name => fs.existsSync(path.join(root,name))));
  assert.equal(await page.locator('.materials a[href*="youtu.be"]').count(), 19);
  assert.equal(await page.locator('.materials a[href$=".pdf"]').count(), 17);
  for (const dest of [original, playlist]) {
    assert.ok(await page.locator('a[href="' + dest + '"]').count());
  }
  for (let i = 0; i < 5; ++i) {
    await stations.nth(i).click();
    assert.equal(await stations.nth(i).getAttribute('aria-current'), 'step');
    assert.equal(await page.locator('.group:visible').count(), 1);
    assert.equal('#' + (await page.locator('.group:visible').getAttribute('id')), new URL(page.url()).hash);
  }
  await page.goBack();
  await page.waitForSelector('#dome:visible');
  // Follow a link from a lesson, not just an already open timetable. Native
  // fragment scrolling must keep the other stations available on refresh.
  for (const [w, h] of [[568, 320], [1440, 900], [390, 844]]) {
    await size(page, w, h);
    await page.goto(base + lecture);
    await page.locator('a[href$="island-cs329z.html#library"]').click();
    await page.waitForURL(base + island + '#library');
    async function checkStop() {
      const group = page.locator('#library');
      await group.waitFor({state: 'visible'});
      assert.equal(await page.getAttribute('a.station[href="#library"]', 'aria-current'), 'step');
      assert.ok((await page.locator('.stops').boundingBox()).y >= -1, w + ' stop selector in view');
      assert.ok((await group.boundingBox()).y < h * 0.75, w + ' timetable in view');
    }
    await checkStop();
    await page.reload();
    await checkStop();
    await page.locator('.station[href="#dome"]').click();
    await page.goBack();
    await checkStop();
  }
  await page.goto(base + island + '#lecture-19');
  await page.waitForSelector('#lecture-19:visible');
  await page.goto(base + island + '#lecture-01');
  await page.locator('#lecture-01 .study').click();
  await page.waitForURL(base + lecture);
  assert.equal(await page.locator('.chapter-top').count(), 7);
  const headings = await page.locator('.chapter-top .edition small[lang=en]').allTextContents();
  assert.deepEqual(await page.locator('#sections a.chapter-jump small[lang=en]').allTextContents(), headings);
  const shareChapters = await page.locator('#send-start optgroup').first().locator('option').allTextContents();
  assert.equal(shareChapters.length, 7);
  assert.ok(headings.every((title, i) => shareChapters[i].includes(title)));
  for (const dest of [original, playlist]) assert.ok(await page.locator('a[href="' + dest + '"]').count());
  const times = await page
    .locator('.citations')
    .evaluateAll((rows) =>
      rows.map((r) => [new URL(r.children[0].href).searchParams.get('t'), r.children[1].hash])
    );
  assert.deepEqual(
    times,
    [null, '460', '1325', '1699', '2592', '3211', '3665'].map((s, i) => [
      s,
      '#page=' + [1, 18, 29, 33, 45, 54, 61][i]
    ])
  );
  await page.click('#open-guide');
  await page.keyboard.press('Escape');
  assert.equal(await page.getAttribute('#open-guide', 'aria-expanded'), 'false');
  await page.click('#open-guide');
  await page.click('#sections a[href="#loop"]');
  assert.equal(await page.getAttribute('#open-guide', 'aria-expanded'), 'false');
  assert.ok((await page.locator('#loop-title').boundingBox()).y >= 55);
  console.log('PASS timetable, fragments, first companion, provenance and mobile guide');
}

async function traces(page) {
  for (const id of ['plan', 'memory', 'model', 'tools', 'env']) {
    const pin = page.locator('[data-place="' + id + '"]');
    await pin.click();
    assert.equal(await pin.getAttribute('aria-pressed'), 'true');
    assert.ok((await page.textContent('#place-info')).includes(await pin.locator('b').textContent()));
  }
  for (const policy of ['fixed', 'rules', 'agent']) {
    for (const world of ['same', 'moved', 'unknown']) {
      await page.selectOption('#policy', policy);
      await page.selectOption('#world', world);
      const data = await page.evaluate(() => {
        const $ = (s) => document.querySelector(s);
        const rows = [];
        for (const [i, b] of [...document.querySelectorAll('#scrub button')].entries()) {
          if (i) $('#next-step').click();
          rows.push({
            step: b.getAttribute('aria-current'),
            logs: $('#steps-log').children.length,
            y: Math.round($('#next-step').getBoundingClientRect().top + scrollY),
            receipt: $('#receipt').textContent,
            calls: $('#total-calls').textContent
          });
        }
        $('#prev-step').click();
        const before = $('#steps-log').children.length;
        $('#next-step').click();
        $('#next-step').click();
        return {rows, before, reset: $('#prev-step').disabled};
      });
      const {rows, before, reset} = data;
      assert.equal(before, rows.length - 1);
      assert(reset);
      assert(rows.every((r, i) => r.logs === i + 1 && r.step === 'step' && Math.abs(r.y - rows[0].y) <= 2));
      const calls = policy === 'fixed' || world === 'same' || (world === 'unknown' && policy === 'rules') ? 1 : 2;
      assert.equal(rows.at(-1).calls, '已查询 ' + calls + ' / 2 次');
      if (world === 'unknown') assert.match(rows.at(-1).receipt, /转交用户|证据不足/);
      if (world === 'moved') {
        if (policy === 'fixed') assert.match(rows.at(-1).receipt, /地点错误/);
        else assert(rows.some((r) => r.receipt.includes('海边放映场')));
      }
    }
  }
  console.log('PASS all map components and nine traces, budgets, back, restart and stable controls');
}

async function studyExamples(p, base) {
  await p.goto(base + 'cs329z/01.html#remote');
  for (let width of [390, 1366]) {
    await p.setViewportSize({width, height: 860});
    assert.equal(await p.locator('.score span small[lang=en]').count(), 7);
    assert.equal(await p.locator('#procedure small[lang=en]').count(), 4);
    assert.equal(await p.locator('.score[data-id=cot] span').textContent(), '思维链 CoT');
    assert.equal(await p.locator('.score[data-id=react] span').textContent(), '推理与行动交替 ReAct');
    await p.locator('#search-again').click();
    for (let i of [1, 0, 2, 0]) {
      const choices = p.locator('#search-options button');
      await choices.nth((i + 1) % 3).click();
      assert.equal(await p.locator('.caution#search-result').count(), 1);
      await choices.nth(i).click();
    }
    assert.equal(await p.locator('#search-log li').count(), 4);
    assert.match(await p.locator('#search-result').innerText(), /键盘功能键/);
    for (let j = 0; j < 2; j++) {
      await p.locator('[data-bench="' + j + '"]').click();
      for (const value of ['standard', 'sc', 'screact', 'reactsc', 'act', 'cot']) {
        await p.selectOption('#baseline', value);
        assert.equal(await p.locator('.score.compared').getAttribute('data-id'), value);
      }
      assert.match(await p.locator('#score-note').innerText(), j ? /高 4\.6/ : /低 2\.0/);
    }
  }
  console.log('PASS Apple and chart checks passed');
  await p.goto(base + 'cs329z/01.html#permission');
  for (const c of [false, true])
    for (const g of [false, true])
      for (const a of ['none', 'old', 'now']) {
        await p.locator('#compact').setChecked(c);
        await p.locator('#guard').setChecked(g);
        await p.selectOption('#consent', a);
        assert.equal(
          await p.locator('#delivery').textContent(),
          a === 'now' ? '按授权发送' : !c ? '等待你确认' : g ? '程序已拦截' : '越权发送'
        );
      }
  for (const query of ['session', 'topic'])
    for (const metadata of [false, true]) {
      await p.locator('[data-query="' + query + '"]').click();
      await p.locator('#metadata').setChecked(metadata);
      assert.equal(await p.locator('.retrieved').getAttribute('id'), query === 'session' ? 'new-doc' : 'old-doc');
      assert.equal(await p.locator('#rag-answer.caution').count(), query === 'session' && metadata ? 0 : 1);
    }
  for (const [name, step] of Object.entries({valid: 4, choose: 0, type: 2, scope: 2, absent: 3})) {
    await p.selectOption('#request-kind', name);
    assert.equal(await p.locator('#procedure li[data-state=ok]').count(), step);
  }
  console.log('PASS All 12 mail cases, 4 RAG configurations and 5 tool outcomes passed');
  await p.goto(base + 'cs329z/01.html#reliability');
  const allCounts = await p.evaluate(() => {
    const $ = (s) => document.querySelector(s),
      errors = [];
    for (let k = 70; k <= 100; k++) {
      const p = k / 100;
      $('#chance').value = k;
      for (let n = 1; n <= 60; n++) {
        $('#length').value = n;
        $('#length').dispatchEvent(new Event('input'));
        const q = 1 - (1 - p) ** 2;
        for (let [m, selector, mult, name] of [
          [p, 'single', 1, 'once'],
          [q, 'retry', 2 - p, 'twice']
        ]) {
          const result = 1 - parseFloat($('#point-' + selector).style.top) / 100;
          const cost = Number($('#cost-' + name).textContent.split(' ')[1]);
          if (
            Math.abs(m ** n - result) > 0.000001 ||
            Math.abs((m === 1 ? n : (1 - m ** n) / (1 - m)) * mult - cost) > 0.00501
          )
            errors.push([k, n, result, cost]);
        }
      }
    }
    return errors;
  });
  assert.deepEqual(allCounts, []);
  await p.click('#reset-chart');
  assert.equal(await p.textContent('#success'), '35.8%');
  assert.equal(await p.textContent('#retried'), '95.1%');
  console.log('PASS 1,860 probability/length pairs checked with closed forms');
}

async function playReview(p, base) {
  await p.goto(base + 'cs329z/01.html#review');
  const key = [1, 2, 0, 1, 2, 0, 1];
  for (let width of [320, 390, 1280]) {
    await p.setViewportSize({width, height: width === 320 ? 568 : 830});
    for (let i = 0; i < 7; i++) {
      await p
        .locator('#options button')
        .nth((key[i] + (i % 2)) % 3)
        .click();
      assert.equal(await p.locator('#options .answer').count(), 1);
      assert.equal(await p.locator('#options .miss').count(), i % 2);
      await p.click('#quiz-next');
    }
    assert.match(await p.textContent('#prompt'), /4 \/ 7/);
    assert.equal(await p.locator('#repeat-links a').count(), 3);
    await p.click('#quiz-next');
    for (let i = 1; i < 7; i += 2) {
      await p.locator('#options button').nth(key[i]).click();
      await p.click('#quiz-next');
    }
    assert.match(await p.textContent('#prompt'), /3 \/ 3/);
    await p.click('#quiz-next');
    assert.match(p.url(), /#share$/);
    await p.click('#reset-quiz');
  }
  console.log('PASS Review, retry, share and reset passed on three displays');
}

async function shareChecks(p, base) {
  await p.goto(base + 'cs329z/01.html?private=test#run/agent/moved/6');
  assert.equal(await p.textContent('#step-title'), '把问题改得更精确');
  assert.equal(await p.getAttribute('#campus', 'data-run'), 'run/agent/moved/6');
  assert.ok((await p.locator('#campus').boundingBox()).y < 180);
  await p.click('[data-start=run]');
  assert.equal(await p.inputValue('#share-address'), canonical + '#run/agent/moved/6');
  await p.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {writeText: async (text) => (window.testCopy = text)},
      configurable: true
    });
  });
  await p.click('#copy-url');
  assert.equal(await p.evaluate(() => window.testCopy), canonical + '#run/agent/moved/6');
  await p.click('#copy-message');
  assert.ok((await p.evaluate(() => window.testCopy)).includes('第 6 步'));
  await p.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value: undefined}));
  await p.click('#copy-url');
  assert.ok(await p.locator('#manual-copy').isVisible());
  assert.equal(await p.inputValue('#manual-copy'), canonical + '#run/agent/moved/6');
  const [download] = await Promise.all([p.waitForEvent('download'), p.click('a[download$=".jpg"]')]);
  assert.equal(download.suggestedFilename(), 'Miko-CS329Z-01.jpg');
  assert.ok(
    fs.readFileSync(await download.path())
      .equals(fs.readFileSync(path.join(root, 'cs329z/01-card.jpg')))
  );
  const [pdf] = await Promise.all([p.waitForEvent('download'), p.click('a[download$=".pdf"]')]);
  assert.equal(pdf.suggestedFilename(), 'Miko-CS329Z-01.pdf');
  assert.ok(fs.readFileSync(await pdf.path()).equals(fs.readFileSync(path.join(root, 'cs329z/01-talk.pdf'))));
  await p.selectOption('#send-start', 'checks');
  assert.match(await p.textContent('#send-start option:checked'), /鲁棒性 · Robustness/);
  assert.equal(await p.inputValue('#share-address'), canonical + '#checks');
  assert.match(await p.textContent('#share-preview'), /鲁棒性（Robustness）/);
  await p.selectOption('#send-start', 'glossary');
  assert.equal(await p.inputValue('#share-address'), new URL('glossary.html',canonical).href);
  await p.selectOption('#send-start', 'talk');
  assert.equal(await p.inputValue('#share-address'), new URL('01-talk.html',canonical).href);
  await p.goBack();
  await p.waitForFunction(() => location.hash === '#run/agent/moved/6');
  await p.click('#next-step');
  assert.match(p.url(), /#run\/agent\/moved\/7$/);
  await p.click('[data-start=reason]');
  assert.equal(await p.inputValue('#share-address'), canonical + '#reason');
  await p.goto(base + 'cs329z/01.html#run/rules/unknown/6');
  assert.equal(await p.inputValue('#policy'), 'rules');
  assert.equal(await p.inputValue('#world'), 'unknown');
  assert.equal(await p.textContent('#step-title'), '按规则提前交回');
  console.log('PASS Addressed simulation, chapter, clipboard, fallback and exact bytes of JPEG and PDF passed');
}

async function projection(p, base) {
  await p.goto(base + 'cs329z/01.html');
  await p.click('.talk-link');
  await p.waitForSelector('#s1.show');
  await p.click('#notes');
  assert.ok(await p.locator('.show aside').isVisible());
  for (let i = 1; i <= 8; i++) {
    assert.equal(await p.locator('article.show').getAttribute('id'), 's' + i);
    if ([2, 4, 5, 6, 7].includes(i)) {
      assert.equal(await p.locator('.show .answer:visible').count(), 0);
      await p.keyboard.press('ArrowRight');
      assert.equal(await p.locator('.show .answer:visible').count(), 1);
    }
    await p.keyboard.press('ArrowRight');
  }
  assert.ok(await p.locator('#s1').isVisible());
  await p.keyboard.press('End');
  await p.keyboard.press('ArrowLeft');
  assert.ok(await p.locator('#s7 .turn').isVisible());
  await p.click('#s7 .turn');
  assert.ok(await p.locator('#s7 .answer').isVisible());
  await p.emulateMedia({media: 'print'});
  assert.equal(await p.locator('.scene:visible').count(), 8);
  assert.equal(await p.locator('.turn:visible').count(), 0);
  assert.equal(await p.locator('.answer:visible').count(), 5);
  const terminology = [
    ['智能体系统', 'What Are Agentic Systems?'],
    ['目标', 'Goal', '约束', 'Constraint'],
    ['智能体架构', 'Agent Architecture', '规划与推理', 'Planning & Reasoning', 'Memory', 'LLM Core', 'Tools', 'Environment'],
    ['工作流', 'Workflow', '智能体', 'Agent'],
    ['思维链', 'Chain-of-Thought', '推理与行动交替', 'Reasoning and Acting', 'ReAct', 'Exact Match', 'Accuracy'],
    ['授权', 'Authorization', '上下文压缩', 'Context Compression'],
    ['端到端成功率', 'End-to-End Success Rate', '重试', 'Retry'],
    ['鲁棒性', 'Robustness']
  ];
  const scenes = await p.locator('.scene').allInnerTexts();
  terminology.forEach((labels, i) => labels.forEach(label =>
    assert.ok(scenes[i].replace(/\s+/g, ' ').includes(label), 'Printed slide ' + (i + 1) + ' missing ' + label)
  ));
  await p.emulateMedia({media: 'screen'});
  console.log('PASS Talk navigation, notes, reveals, print and repeat passed');
}

async function readingRoom(page, base) {
  await size(page, 390, 844);
  await page.goto(base + lecture + '#checks');
  const word = page.locator('#robustness dt a');
  assert.equal(await word.textContent(), '鲁棒性 Robustness');
  await word.focus();
  const y = await page.evaluate(() => scrollY);
  await page.keyboard.press('Enter');
  await page.waitForSelector('dialog[open]');
  assert.equal(await page.textContent('#term-heading'), '鲁棒性 Robustness');
  assert.match(await page.textContent('#term-detail'), /晚上七点/);
  await page.addScriptTag({path: require.resolve('axe-core/axe.min.js')});
  await scan(page, 'bilingual term dialog');
  const button = page.locator('miko-term-copy button');
  const stubClipboard = () => page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {value:{writeText: async note => (window.note = note)}, configurable:true});
  });
  await stubClipboard();
  await button.click();
  const copied = await page.evaluate(() => window.note);
  assert.ok(copied.startsWith('鲁棒性（Robustness）\n'));
  assert.ok(copied.endsWith(new URL('glossary.html#robustness', canonical).href));
  await page.keyboard.press('Escape');
  assert.ok(await word.evaluate(el => document.activeElement === el));
  assert.equal(await page.evaluate(() => scrollY), y);
  await word.click();
  await page.click('#term-sheet a');
  await page.waitForURL(base + glossary + '#robustness');
  // Reload in both orientations. Neither native scroll restoration nor the
  // sticky search box should obscure the selected term.
  for (const [w, h] of [[844,390], [390,844], [1440,900]]) {
    await size(page, w, h);
    await page.reload();
    await page.waitForFunction(() => {
      const r = document.querySelector('#robustness').getBoundingClientRect();
      return r.top >= document.querySelector('.lookup').getBoundingClientRect().bottom && r.bottom < innerHeight;
    });
  }
  await stubClipboard();
  await button.click();
  assert.equal(await page.evaluate(() => window.note), copied);
  await page.click('#clear');
  assert.equal(await page.locator('.entry.selected,miko-term-copy').count(), 0);
  await page.fill('#find','RAG');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value:undefined}));
  await button.click();
  const fallback = page.locator('miko-term-copy textarea');
  const text = await fallback.inputValue();
  assert.ok(text.startsWith('检索增强生成（Retrieval-Augmented Generation，RAG）'));
  assert.ok(text.endsWith(new URL('glossary.html#rag', canonical).href));
  assert.equal(await fallback.evaluate(el => el.selectionEnd - el.selectionStart), text.length);
  await page.click('#clear');
  const actual = await page.locator('.entry').evaluateAll(entries => entries.map(row => [
    row.id, ...[...row.querySelectorAll('h3 span')].map(span => span.textContent),
    row.querySelector('p').textContent, row.querySelector('.example-link').getAttribute('href')
  ]));
  assert.deepEqual(actual, topics.flatMap(g => g.terms.map(t =>
    [t.id, t.zh, t.en + (t.abbr ? ' · ' + t.abbr : ''), t.meaning, t.link || g.link.split('#')[0] + '#word-' + t.id]
  )));
  const input = page.locator('#find');
  for (const [key,id] of [
    ['鲁棒性（Robustness）','robustness'], ['鲁棒性','robustness'], ['Robustness','robustness'], ['稳健性','robustness'],
    ['Agentic Systems','agentic-systems'], ['智能体系统','agentic-systems'],
    ['ｒａｇ','rag'], ['Retrieval Augmented Generation','rag'], ['检索增强生成','rag'],
    ['检索增强生成（Retrieval-Augmented Generation，RAG）','rag'], ['检索增强生成（RAG）','rag'],
    ['MCP','mcp'], ['CoT','cot'], ['AI','ai']
  ]) {
    await input.fill(key);
    assert.ok(await page.locator('.entry#' + id).isVisible(), key);
    assert.equal(page.url(), base + glossary);
  }
  await page.selectOption('#subject', 'safety');
  assert.ok(await page.locator('#empty').isVisible());
  await input.fill('Robustness');
  assert.equal(await page.locator('.entry:visible').count(), 1);
  await page.click('#clear');
  assert.equal(await page.locator('.entry:visible').count(), actual.length);
  await page.getByRole('button',{name:'鲁棒性'}).click();
  await page.click('#robustness h3 a');
  assert.equal(page.url(), base + glossary + '#robustness');
  await page.click('#robustness .example-link');
  await page.waitForURL(base + lecture + '#checks');
  await page.goto(base + glossary + '#pretraining');
  await page.click('#pretraining .example-link');
  await page.waitForURL(base + lecture + '#word-pretraining');
  await page.waitForSelector('details[open] #word-pretraining:visible');
  assert.ok(await page.locator('#word-pretraining').evaluate(el => {
    const rect = el.getBoundingClientRect();
    return rect.top >= document.querySelector('.guide').offsetHeight && rect.bottom < innerHeight;
  }));
  console.log('PASS inline lookup, keyboard, dialog axe scan, ' + actual.length + ' bilingual entries and return links');
}

async function display(page, base) {
  for (const target of [island, lecture, talk, glossary, 'cs329z/02.html', 'cs329z/02-talk.html']) {
    await page.goto(base + target);
    await page.evaluate(() => document.fonts.ready);
    await page.addScriptTag({path: require.resolve('axe-core/axe.min.js')});
    const incorrect = await page.evaluate(() => {
      const local = [...document.querySelectorAll('a[href^="#"]')];
      const missing = local.map((a) => a.hash).filter((h) => !document.getElementById(h.slice(1)));
      const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
      const repeated = ids.filter((id, i) => ids.indexOf(id) !== i);
      return [...missing, ...repeated];
    });
    assert.deepEqual(incorrect, [], target + ' fragments');
    for (const [w, h] of sizes) {
      await size(page, w, h);
      if (target.endsWith('-talk.html')) {
        for (let i = 0; i < 8; i++) {
          await page
            .locator('.reel button')
            .nth(i)
            .evaluate((b) => b.click());
          await page.locator('.show .turn').evaluateAll((turns) => turns.forEach((b) => b.click()));
          await checkLayout(page, 'scene ' + (i + 1) + ' at ' + w);
          if (w === 390 || w === 1440) await scan(page, 'scene ' + (i + 1) + ' at ' + w);
        }
      } else {
        if (target === island) {
          for (let i = 0; i < 5; i++) {
            await page
              .locator('.station')
              .nth(i)
              .evaluate((a) => a.click());
            await checkLayout(page, target + ' at ' + w);
          }
        } else {
          await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
          await checkLayout(page, target + ' at ' + w);
        }
        if (w === 390 || w === 1440) await scan(page, target + ' at ' + w);
      }
    }
  }
  console.log('PASS 22 layouts per view, local targets, id uniqueness and 40 axe scans');
}

async function verify(browser, base) {
  const page = await browser.newPage({
    viewport: {width: 1440, height: 900},
    locale: 'zh-CN',
    reducedMotion: 'reduce'
  });
  page.setDefaultTimeout(process.env.VOYAGE_BASE ? 15000 : 5500);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.route('**/*', (r) => {
    const url = r.request().url();
    if (url.startsWith(base) || url.startsWith('data:')) return r.continue();
    errors.push('Unexpected request to ' + url);
    return r.abort();
  });
  await page.addInitScript(() => {
    Storage.prototype.setItem = function () {
      console.error('Unexpected storage write');
    };
  });
  await enter(page, base);
  await guide(page, base);
  await traces(page);
  await studyExamples(page, base);
  await playReview(page, base);
  await shareChecks(page, base);
  await projection(page, base);
  await readingRoom(page, base);
  await display(page, base);
  const plain = await browser.newPage({javaScriptEnabled: false});
  await plain.goto(base + island);
  assert.equal(await plain.locator('.group li:visible').count(), 19);
  await plain.goto(base + lecture);
  assert.equal(await plain.locator('.chapter-top:visible').count(), 7);
  assert.ok(await plain.locator('.preview-card').isVisible());
  assert.ok(await plain.locator('#permission').isVisible());
  await plain.click('#robustness dt a');
  await plain.waitForURL(base + glossary + '#robustness');
  assert.equal(await plain.locator('.lookup').isVisible(), false);
  assert.equal(await plain.locator('.entry:visible').count(), topics.flatMap(t => t.terms).length);
  await plain.goto(base + talk);
  assert.equal(await plain.locator('.scene:visible').count(), 8);
  assert.equal(await plain.locator('.answer:visible').count(), 5);
  await plain.close();
  assert.deepEqual(errors, []);
  console.log('PASS static no-JS reading, no third-party requests or persistent writes');
}
run(verify).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
