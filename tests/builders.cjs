// Lecture 02 interactions and numerical checks. Shared layout/axe scans live in cs329z.cjs.
const {run, root} = require('./runtime.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const lesson = 'cs329z/02.html';
const original = 'https://youtu.be/Vr1NzH8bT44';
const canonical = 'https://michi-koko-ai.github.io/miko-learning-town/' + lesson;
const questions = require('../src/cs329z/02-questions.json');
const readings = require('../src/cs329z/02-readings.json');
const phone = {width:390, height:844};
const desktop = {width:1280, height:900};

async function enter(p, base) {
  await p.goto(base + 'islands.html#search');
  for (const query of ['CS329Z 第二讲','LLMs for Builders','Prefill','Speculative Decoding']) {
    await p.locator('input[placeholder="岛名、关卡或知识点"]').fill(query);
    await p.locator('a.v-course-link[href="' + lesson + '"]').waitFor();
  }
  await p.goto(base + 'island-cs329z.html');
  assert.equal(await p.getAttribute('#welcome .primary','href'),lesson);
  assert.equal(await p.getAttribute('#lecture-02 .study','href'),lesson);
  assert.equal(await p.getAttribute('#lecture-02 .materials a:nth-child(2)','href'),original);
  await p.locator('#lecture-02 .study').click();
  await p.waitForURL(base + lesson);
  await p.waitForSelector('body.ready');
  const times = [0,965,1717,2165,3162,3457,3902,4217];
  const pages = [1,24,61,92,119,136,149,160];
  assert.deepEqual(await p.locator('.citations').evaluateAll(nodes=>nodes.map(n=>n.children[0].href)),
    times.map(t=>original+(t?'?t='+t:'')));
  assert.deepEqual(await p.locator('.citations').evaluateAll(nodes=>nodes.map(n=>n.children[1].href)),
    pages.map(n=>'https://web.stanford.edu/class/cs329z/slides/lecture02.pdf#page='+n));
  for (const group of readings) {
    const found = await p.locator('#' + group.id + ' li').evaluateAll(items => items.map(el => [
      Number(el.querySelector('.page-mark').hash?.split('=')[1] || 0),
      el.querySelector(':scope > div > a').textContent,el.querySelector(':scope > div > a').getAttribute('href'),el.querySelector('p').textContent
    ]));
    assert.deepEqual(found,group.items);
  }
  assert.deepEqual(await p.locator('.ticket-next').evaluateAll(a=>a.map(x=>x.hash)),['#inference','#draft','#context','#review']);
  await p.click('#open-guide');
  await p.click('#sections a[href="#attention"]');
  assert.equal(await p.getAttribute('#open-guide','aria-expanded'),'false');
  await p.click('#word-position');
  assert.match(await p.textContent('#term-heading'),/位置.*Position/);
  await p.keyboard.press('Escape');
  await p.locator('#term-sheet').waitFor({state:'hidden'});
  console.log('PASS second lecture search, mobile entry, eight video and slide ranges, reading shelves and terms');
}

async function experiments(p) {
  // Cross-check the SVG, table and combined output against an independent two-channel calculation.
  const report=await p.evaluate(() => {
    const $=q=>document.querySelector(q);
    const count=q=>document.querySelectorAll(q).length;
    const text=q=>$(q).textContent;
    const choose=(key,value)=>$('button[data-'+key+'="'+value+'"]').click();
    const input=(id,v)=>{
      $('#'+id).value=v;
      $('#'+id).dispatchEvent(new Event('input',{bubbles:true}));
    };
    function expect(condition,why){if(!condition) throw new Error(why);}
    choose('vocab','small');
    expect(count('#paper-cuts span')===6,'cut');
    choose('vocab','large');
    expect(count('#paper-cuts span')===5,'join');
    expect(text('#sampled').includes('在钟楼见'),'pin 68');
    input('heat',.5);
    expect(text('#sampled').includes('在海边见'),'cold');
    choose('clue','old');
    input('method','greedy');
    expect($('#pin').disabled && text('#sampled').includes('在钟楼见'),'old ticket');
    choose('clue','fresh');
    input('heat',2);
    input('method','k');
    expect(text('#sampled').includes('2 个候选'),'k');
    input('method','p');
    expect(text('#sampled').includes('3 个候选'),'p');
    let states=0;
    for(const swapped of [false,true]) {
      if(swapped) $('#swap').click();
      for(const position of [true,false]) {
        if ($('#seats').checked!==position) $('#seats').click();
        for(const blue of [true,false]) {
          if (text('[data-at="3"] b').includes('蓝')!==blue) $('#repaint').click();
          for(let n=1;n<=5;n++) {
            choose('at',n);
            expect(count('.word-row .veiled')===5-n,'mask');
            const expected=[];
            for(const [channel,keys] of [['a',[position?5:2,0,0,0,2]],['b',[0,0,4,0,0]]]) {
              input('inspect-head',channel);
              const weights=keys.map((k,j)=>j<n?Math.exp(k/Math.SQRT2):0);
              const z=weights.reduce((a,b)=>a+b);
              const digits=weights.map(w=>(100*w/z).toFixed(1)+'%');
              const data=[...document.querySelectorAll('#q-math tr')].map(el=>el.children[3].textContent);
              expect(count('#'+channel+'-lines path')===n,'arcs');
              expect(data.join()===digits.join(),'fractions: '+data.join()+' vs '+digits.join());
              const v=channel==='a'?(weights[0]-weights[4])*(swapped?-1:1):weights[2]*(blue?1:-1);
              expected.push(v/z);
            }
            expect(text('#joined')==='[ '+expected.map(v=>v.toFixed(2)).join(', ')+' ]','heads: '+text('#joined'));
            states++;
          }
        }
      }
    }
    input('shift',5);
    input('apart',3);
    expect(text('#difference').includes('90°'),'RoPE');
    for(let n=4;n<=32;n++){
      input('size',n);
      expect(text('#pair-count')===n*(n+1)/2+' 对' && count('#pairs rect')===n*n,'pairs');
      expect(count('#state rect')===n+9,'fixed size state');
    }
    for(const [id,first,last] of [['gpt','96.6%','81.2%'],['llama','95.5%','77.0%'],['qwen','96.9%','53.7%']]) {
      choose('model',id);
      expect(text('.column:first-child b')===first && text('.column:last-child b')===last,'RULER '+id);
    }
    for(const num of [1,124,5000,9900]) {
      input('prob',num);
      expect(text('#loss-out')===(-Math.log(num/10000)).toFixed(3),'loss '+num);
    }
    $('#require-hold').click();
    expect(count('#graded b.low')===2,'verifier');
    return states;
  });
  assert.equal(report,40);
  console.log('PASS token cuts, sampling, 40 attention states, clock, 29 sequence lengths, RULER, loss and verifier');
}

async function writing(p) {
  for(let i=1;i<=4;i++) {
    await p.click('#step-next');
    const n=3+i;
    assert.equal(await p.textContent('#with-total'), n+' 格');
    assert.equal(await p.textContent('#without-total'), (4*i+i*(i-1)/2)+' 格');
    assert.equal(await p.locator('#machine .new-cell').count(),i===1?4:1);
    assert.equal(await p.locator('#machine .emitted b').textContent(),['海边','放映场','见','。'][i-1]);
    assert.equal(await p.locator('#key-row span:not(.empty-cell)').count(),n);
    await p.click('#kv');
    assert.equal(await p.locator('#machine .new-cell').count(),n);
    assert.equal(await p.locator('#value-row .empty-cell').count(),8);
    await p.click('#kv');
  }
  await p.click('#step-prev');
  assert.equal(await p.textContent('#without-total'),'15 格');
  await p.click('#step-first');
  assert.equal(await p.textContent('#without-total'),'0 格');
  await p.evaluate(()=>{
    for(const [id,x] of [['cache-size',32768],['first-ms',450],['each-ms',30]]) {
      const el=document.getElementById(id);
      el.value=x;
      el.dispatchEvent(new Event('input'));
    }
  });
  assert.match(await p.textContent('#cache-bytes'),/4,096 MiB/);
  assert.match(await p.textContent('#whole-time'),/540 毫秒/);
  for(const [key,n] of [['early',1],['late',3],['match',4]]) {
    await p.click('[data-draft="'+key+'"]');
    assert.equal(await p.isVisible('#cost-model'),false);
    await p.click('#verify');
    assert.equal(await p.locator('#accepted span:not(.empty-cell)').count(),n);
    assert.equal(await p.textContent('#normal-time'),(n*12)+' ms');
    assert.equal(await p.textContent('#draft-time'),'21 ms');
    assert.equal(await p.textContent('#accepted .emitted'),['七点','','海边','放映场'][n-1]);
    assert.equal((await p.textContent('#draft-saved')).includes('多花'),n===1);
    await p.click('#cover');
  }
  const combos=await p.evaluate(()=>{
    const q=document.getElementById('draft-lot'),t=document.getElementById('target-lot');
    let good=0;
    for(let i=0;i<=10;i++) for(let j=0;j<=10;j++) {
      q.value=i;
      t.value=j;
      t.dispatchEvent(new Event('input'));
      const cells=s=>document.querySelectorAll(s).length;
      if(cells('#draft-tickets .bay')===i && cells('#true-tickets .bay')===j &&
        cells('#trade span:not(:empty)')===Math.abs(i-j) && !/NaN|Infinity/.test(document.getElementById('rebalance').textContent)) good++;
    }
    return good;
  });
  assert.equal(combos,121);
  for(const [key,value] of [['greedy','7.00'],['human','5.73'],['xsum','7.52']]) {
    await p.click('[data-study="'+key+'"]');
    assert.equal(await p.textContent('#trial-ms'),value+' ms');
  }
  await p.click('[data-judge=check]');
  assert.equal(await p.textContent('#vote .picked'),'海边放映场');
  console.log('PASS four prefill/decode steps with and without KV, latency, three speculative drafts, 121 probability pairs and paper data');
}

async function handoff(p) {
  const classes=()=>p.locator('#gates li').evaluateAll(nodes=>nodes.map(n=>n.className));
  assert.deepEqual(await classes(),['pass','block','skipped']);
  await p.selectOption('#place',{label:'老地方'});
  assert.match(await p.textContent('#gates'),/写入前拦住/);
  await p.click('#strict');
  assert.match(await p.textContent('#gates'),/读回后拒绝/);
  await p.selectOption('#place',{label:'海边放映场'});
  await p.selectOption('#intent','send');
  assert.deepEqual(await classes(),['pass','pass','block']);
  await p.selectOption('#intent','draft');
  assert.deepEqual(await classes(),['pass','pass','pass']);
  const sets=await p.evaluate(()=>{
    const buttons=Array.from(document.querySelectorAll('[data-slip]'));
    const answer=[];
    for(let i=0;i<64;i++){
      if (i.toString(2).split('1').length!==4)continue;
      document.getElementById('clear-pack').click();
      buttons.forEach((b,k)=>{ if((1<<k)&i)b.click(); });
      document.getElementById('handoff').click();
      if(document.getElementById('pass-note').textContent.includes('已核对当天场次'))
        answer.push(buttons.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.slip));
    }
    return answer;
  });
  assert.deepEqual(sets,[['who','seat','rule']]);
  await p.click('[data-slip=who]');
  assert.match(await p.textContent('#pass-note'),/已经有三张/);
  for(const n of [0,2,4]){
    await p.click('[data-insert="'+n+'"]');
    assert.equal(await p.locator('#after .cached').count(),n);
  }
  console.log('PASS field validation, evidence, permissions, all 20 three-note combinations and prefix changes');
}

async function review(p) {
  assert.equal(questions.length,10);
  for(const subset of [questions,[questions[2],questions[8]]]) {
    for(const [i,q] of subset.entries()){
      assert.equal(await p.textContent('#prompt'),q.prompt);
      const correct=q.choices.findIndex(c=>c[2]);
      assert.equal(q.choices.filter(c=>c[2]).length,1);
      const choice=(subset===questions && [2,8].includes(i))?(correct+1)%3:correct;
      await p.locator('#options button').nth(choice).click();
      assert((await p.textContent('#verdict')).includes(q.choices[choice][1]));
      assert.equal(await p.getAttribute('#revisit','href'),'#'+q.target);
      assert.equal(await p.locator('#'+q.target).count(),1);
      await p.click('#quiz-next');
    }
    if (subset===questions) {
      assert.match(await p.textContent('#prompt'),/8 \/ 10/);
      assert.equal(await p.locator('#repeat-links a').count(),2);
      await p.click('#quiz-next');
    }
  }
  assert.match(await p.textContent('#prompt'),/2 \/ 2/);
  await p.click('#reset-quiz');
  assert.equal(await p.textContent('#prompt'),questions[0].prompt);
  console.log('PASS ten scenarios and a second round containing only the two missed questions');
}

async function sharing(p,base) {
  const state='#lens/3/reverse/red/off/b';
  await p.goto(base+lesson+'?private=abc'+state);
  await p.waitForSelector('figure[data-eye="b"]');
  assert.equal(await p.textContent('[data-at="1"] b'),'Koko');
  assert.equal(await p.textContent('[data-at="3"] b'),'红票');
  assert.equal(await p.isChecked('#seats'),false);
  assert.equal(await p.locator('#a-lines').isVisible(),false);
  await p.click('[data-start=run]');
  assert.equal(await p.inputValue('#share-address'),canonical+state);
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('Unavailable'))}}));
  await p.click('#copy-message');
  await p.waitForSelector('#manual-copy');
  assert((await p.inputValue('#manual-copy')).endsWith(canonical+state));
  assert(!(await p.inputValue('#manual-copy')).includes('private'));
  await p.click('#repaint');
  assert.equal(await p.inputValue('#share-address'),canonical+state.replace('red','blue'));
  const errors=await p.locator('#send-start').evaluate((select)=>{
    const defects=[];
    for(const o of select.options) {
      select.value=o.value;
      select.dispatchEvent(new Event('change'));
      const url=new URL(document.getElementById('share-address').value);
      if(url.search || url.hash&&!url.hash.startsWith('#lens/')&&!document.getElementById(url.hash.slice(1))) defects.push(url.href);
      if(!document.getElementById('share-preview').textContent.trim()||
        document.getElementById('share-preview').textContent.includes('一张旧请柬，两处放映厅')) defects.push(o.value);
    }
    return defects;
  });
  assert.deepEqual(errors,[]);
  await p.goto(base+lesson+'#training-books');
  await p.waitForSelector('#training-books[open]');
  await p.goto(base+lesson+'#ticket-draw');
  await p.waitForSelector('#ticket-draw[open]');
  await p.goto(base+lesson+'#word-rope');
  await p.waitForSelector('details[open] #word-rope');
  assert.deepEqual(await p.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  console.log('PASS stateful lens link, privacy, copy fallback and deep links to folded content');
}

async function screen(p,base) {
  await p.goto(base+'cs329z/02-talk.html');
  assert.equal(await p.textContent('.qr title'),canonical);
  await p.click('#notes');
  assert(await p.isVisible('article.show aside'));
  await p.click('#notes');
  for(let i=1;i<=8;i++) {
    assert.equal(await p.getAttribute('article.show','id'),'s'+i);
    const pause=[2,3,5,6,7].includes(i);
    assert.equal(await p.isVisible('article.show .turn'),pause);
    if (pause) {
      await p.keyboard.press('ArrowRight');
      assert(await p.isVisible('article.show .answer'));
    }
    await p.keyboard.press('ArrowRight');
  }
  assert.equal(await p.getAttribute('article.show','id'),'s1');
  await p.emulateMedia({media:'print'});
  assert.equal(await p.locator('.answer:visible').count(),5);
  assert.equal(await p.locator('.scene:visible').count(),8);
  for(const file of ['02-talk.pdf','02-card.jpg']) {
    const result=await p.request.get(base+'cs329z/'+file);
    assert(result.ok(),file);
    assert((await result.body()).equals(fs.readFileSync(path.join(root,'cs329z',file))),file);
  }
  console.log('PASS eight scenes, five pauses, notes, keyboard, print and exact PDF and postcard bytes');
}

run(async(browser,base)=>{
  const p=await browser.newPage({locale:'zh-CN',viewport:phone,reducedMotion:'reduce'});
  p.setDefaultTimeout(process.env.VOYAGE_BASE ? 25000:10000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400) errors.push(r.url()+' '+r.status());});
  p.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('data:'))errors.push(r.url());});
  await enter(p,base);
  await experiments(p);
  await writing(p);
  await handoff(p);
  await review(p);
  await p.setViewportSize(desktop);
  await sharing(p,base);
  await screen(p,base);
  const plain=await browser.newPage({javaScriptEnabled:false,viewport:phone});
  await plain.goto(base+lesson);
  assert.equal(await plain.locator('.chapter-top:visible').count(),8);
  assert.equal(await plain.locator('.workbench button:visible').count(),0);
  assert.equal(await plain.locator('.books li').count(),readings.flatMap(g=>g.items).length);
  assert(await plain.isVisible('#prefill noscript p'));
  assert.deepEqual(errors,[]);
  console.log('PASS static second lecture and local-only loading');
}).catch(error=>{console.error(error);process.exitCode=1});
