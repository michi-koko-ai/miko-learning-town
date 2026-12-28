// End-to-end tests for the four routes and twelve labs, including wrong answers.
// Run after python3 build.py. If VOYAGE_BASE is unset, serve dist on a loopback port.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {run,root}=require('./runtime.cjs');
async function verify(browser,base){
  const context=await browser.newContext({viewport:{width:1440,height:900},locale:'zh-CN',reducedMotion:'reduce'});
  const errors=[],blocked=[];
  const page=await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push([page.url(),e.message,e.stack]));
  page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()]);});
  page.on('popup',p=>{errors.push(['popup',p.url()]);p.close()});
  page.on('dialog',d=>{errors.push(['dialog',d.message()]);d.dismiss()});
  await context.route('**/*',async route=>{
    const url=route.request().url();
    if(url.startsWith(base)||url.startsWith('data:'))return route.continue();
    blocked.push(url);
    return route.abort();
  });
  await page.addInitScript(()=>{
    const store=window.localStorage;
    const real=Storage.prototype.setItem;
    window.originalStorage=store;
    window.vWrites=[];
    Storage.prototype.setItem=function(k,v){
      if(this===store)window.vWrites.push(k);
      return real.call(this,k,v);
    };
  });
  const check=async()=>{
    assert.deepEqual(errors,[]);
    assert.deepEqual(blocked,[]);
    const invalid=await page.evaluate(()=>({
      overflow:document.documentElement.scrollWidth>innerWidth+1,
      artifacts:document.body.innerText.match(/undefined|\bNaN\b|\[object Object\]/g)||[],
      writes:window.vWrites,slots:window.originalStorage.length,
      broken:[...document.querySelectorAll('article a[href]')].filter(a=>
        a.href.includes('undefined')||a.getAttribute('href').match(/^#(?:undefined|null|$)/)).map(a=>a.href)
    }));
    assert.deepEqual(invalid,{overflow:false,artifacts:[],writes:[],slots:0,broken:[]},page.url()+' '+JSON.stringify(invalid));
  };
  const visit=async(url)=>{
    await page.goto(base+url,{waitUntil:'load'});
    await page.waitForSelector('body.v-enabled');
    await check();
  };
  const route=async(key)=>{
    // Trigger actual navigation so cleanup and history.restore run between views.
    const ok=await page.evaluate(k=>{
      const a=document.createElement('a');a.href='#'+k;document.body.append(a);
      a.click();a.remove();return !!document.querySelector('article #heading');
    },key);
    await check();
    assert(ok,'No heading at '+page.url()+' for '+key);
  };
  const click=sel=>page.locator(sel).first().click();
  const press=(key,value)=>click(`[data-${key}="${value}"]`);
  const choose=(key,n)=>click(`[data-set="${key}"][data-val="${n}"]`);
  const op=key=>press('op',key);
  const toggle=key=>press('turn',key);
  const project=key=>press('p',key);
  const text=sel=>page.locator(sel).first().innerText();
  const has=async(sel,part)=>{
    const value=await text(sel);
    assert(value.includes(part),`${page.url()} expected ${sel} to contain ${part}, got ${value.slice(0,600)}`);
  };
  const count=sel=>page.locator(sel).count();
  const result=part=>has('[data-v-lab] .vl-note',part);
  await visit('islands.html');
  const book=await page.evaluate(()=>window.MikoBook);
  assert.equal(Object.keys(book.notes).length,36);
  assert.equal(Object.keys(book.labs).length,12);
  assert.equal(await count('.port'),6);
  await click('.v-welcome a[href="#first"]');
  await has('#heading','最后一班船');
  for(const [index,correct] of [2,0,1].entries()){
    await press('first',index===1?1:0);
    assert.equal(await count('[data-first=go]'),0);
    await press('first',correct);
    await press('first','go');
  }
  await has('.v-finish','两次查询');
  await click('.v-finish .v-primary');
  await page.waitForSelector('.v-predict');
  assert(page.url().endsWith('island-start.html#course/1'));
  await check();
  console.log('PASS First-time visitor to Agent Loop');
  await visit('islands.html#help');
  await has('.v-help','第一道答错');
  await click('.v-help a[href="#placement"]');
  for(const gap of [0,1,2,3,-1]){
    for(const [j,item] of book.placement.entries()) {
      await has('.v-place h2',item.prompt);
      assert.equal(await count('.v-place [data-place=advance]'),0);
      const pick=j===gap?(j%2===0?3:(item.answer+1)%3):item.answer;
      await press('place',pick);
      await has('.v-place .v-feedback',pick===3?item.hint:item.choices[pick][1]);
      assert.equal(await count('.v-picks button:disabled'),4);
      assert.equal(await count('.v-place .v-good'),+(j!==gap));
      await press('place','advance');
    }
    const first=gap<0?'project':book.paths[gap].legs[0][1];
    const dest=book.notes[first]?'island-'+first.split('.')[0]+'.html#course/'+first.split('.')[1]:'#'+first;
    assert.equal(await page.locator('[data-placement] .v-primary').getAttribute('href'),dest);
    assert.equal(await count('.v-placement-end a'),4);
    await check();
    if(gap>=0)await press('place','retry');
  }
  await click('[data-placement] .v-primary');await has('#heading','班船');
  console.log('PASS guide, four placement levels, uncertainty, retry and project');
  let traces=0, cases=0;
  for(const [key,entry] of Object.entries(book.workshops)) {
    await route('workshop/'+key);
    await has('.vw-title',entry.question);
    assert.equal(await count('[data-vw-case]'),Object.keys(entry.runs).length);
    await click('.vw-source summary');
    for(const [index,rows] of Object.values(entry.runs).entries()){
      await press('vw-case',index);
      assert.equal(await count('[data-vw-step]'),rows.length);
      assert(await page.locator('[data-vw-nav=prev]').isDisabled());
      const observed=await page.evaluate(()=>{
        const query=s=>document.querySelector(s);
        return [...document.querySelectorAll('[data-vw-step]')].map(btn=>{
          btn.click();
          return [
            query('[data-vw-output] h3').textContent,
            JSON.parse(query('[data-vw-output] code').textContent),
            Array.from(document.querySelectorAll('[data-vw-code] .vw-line > span'),el=>el.textContent),
            query('[data-vw-step][aria-current]').dataset.vwStep
          ];
        });
      });
      for(const [n,[func,name,value]] of rows.entries()){
        const [lo,hi]=entry.functions[func];
        assert.deepEqual(observed[n],[name,value,entry.code.slice(lo-1,hi),String(n)]);
        traces++;
      }
      assert(await page.locator('[data-vw-nav=next]').isDisabled());
      await press('vw-nav','prev');
      await has('[data-vw-output] h3',rows.at(-2)[1]);
      await press('vw-nav','next');
      await has('[data-vw-output] h3',rows.at(-1)[1]);
      cases++;
    }
    for(const ext of ['ipynb','py']){
      const pending=page.waitForEvent('download');
      await click('.vw-files a[download="miko-'+key+'.'+ext+'"]');
      const download=await pending;
      assert.equal(download.suggestedFilename(),'miko-'+key+'.'+ext);
      assert.deepEqual(fs.readFileSync(await download.path()),fs.readFileSync(path.join(root,'voyage/notebooks/'+key+'.'+ext)));
      await download.delete();
    }
    await check();
  }
  console.log('PASS '+cases+' scenarios, '+traces+' trace/source pairs and 12 downloads');
  await visit('islands.html#routes');
  const seen=new Set();
  for(const [i,p] of book.paths.entries()){
    await route(i?'routes/'+p.id:'routes');
    const steps=p.legs.flatMap(([, ...keys])=>keys);
    const anchors=await page.locator('a.v-stop').evaluateAll(els=>els.map(a=>a.getAttribute('href')));
    assert.equal(anchors.length,steps.length);
    for(const [j,k] of steps.entries()){
      const dest=book.notes[k]?'island-'+k.split('.')[0]+'.html#course/'+k.split('.')[1]:book.labs[k]?'#lab/'+k:'#'+k;
      assert.equal(anchors[j],dest,k);
      assert(!seen.has(k),k);seen.add(k);
    }
  }
  assert.equal(seen.size,51);
  console.log('PASS 51 distinct destinations across four paths');
  for(const [i,row] of book.history.entries()){
    await route('history/'+(i+1));
    await has('.v-era-text',row[1]);
    assert.equal(await page.locator('.v-year-picker select').inputValue(),'history/'+(i+1));
  }
  for(let i=0;i<5;i++){
    await route('seminar/'+i);
    assert.equal(await count('.v-book'),book.seminars.filter(x=>!i||x[0]===book.paths[i-1].name).length);
  }
  for(const [strand,title] of Object.entries({model:'模型',act:'行动',memory:'记忆',plan:'规划',eval:'验证'})){
    const indices=book.history.flatMap((row,n)=>row[7]===title?[n]:[]);
    for(const i of indices){
      await route('history/'+strand+'-'+(i+1));
      assert.equal(await count('.v-years-list a'),indices.length);
      await has('.v-era-text',book.history[i][1]);
      await has('.v-tracks a[aria-current]',title);
      const selection=await page.locator('.v-years-list a[aria-current]').getAttribute('href');
      assert.equal(selection,'#history/'+strand+'-'+(i+1));
    }
    await click('.v-index a.v-primary');
    assert(page.url().endsWith('#history/'+strand+'-'+(indices[0]+1)));
  }
  console.log('PASS chronology and individual five theme loops');
  for(const [i,[port]] of book.comparisons.entries()){
    await route('research/'+(i+1));
    assert(await count('.v-compare .v-source')>=2);
    const outcomes={
      memory:['35 个百分点','8 个百分点','7 个百分点','5 个百分点'],
      plan:['180.9','30–61','190.2'],
      start:['10 / 20','14 / 20','12 / 20','18 / 20'],
      tools:['完成 432 次','完成 486 次','完成 489.6 次','完成 480 次','完成 486 次'],
      serving:['0.286 个请求，按时 2','0.444 个请求，按时 3','0.500 个请求，按时 2'],
      eval:['相差 0 个百分点','相差 60 个百分点']
    }[port];
    assert.equal(await count('[data-vr-choice]'),outcomes.length);
    for(const [j,outcome] of outcomes.entries()) {
      await press('vr-choice',j);
      await has('.vr-result',outcome);
      assert.equal(await count('[data-vr-choice][aria-pressed=true]'),1);
    }
    if(port==='eval'){
      for(const [j,value] of [0,60,90,100,100].entries()){
        await press('vr-k',j);
        await has('.vr-result','相差 '+value+' 个百分点');
      }
    }
    await check();
  }
  console.log('PASS research figures, published data vs simulations, denominators');
  await route('glossary');
  const wordCount=Object.values(book.glossary).flat().length;
  assert.equal(await count('.v-terms a'),wordCount);
  for(const port of Object.keys(book.ports)){
    await press('v-topic',port);
    assert.equal(await count('.v-lexicon'),1);
    await has('.v-lexicon h2',book.ports[port][0]);
  }
  await click('[data-v-clear]');
  const search=page.locator('.v-lookup input');
  await search.fill('ReAct');await has('.v-terms','推理与行动交替');
  await search.fill('G Q A');await has('.v-terms','分组查询');
  await search.fill('ThisQueryDoesNotExist');await has('[data-v-count]','没有找到');
  await search.fill('episodic');await has('.v-terms','情景记忆');
  assert.equal(await page.locator('.v-terms a').first().getAttribute('href'),'island-memory.html#course/1/types');
  await route('glossary/serving');await has('.v-terms','旋转位置编码');
  await check();
  console.log('PASS seminars, '+wordCount+' contextual terms and search');
  for(const [i,p] of book.paths.entries()){
    const pool=p.legs.flatMap(l=>l.slice(1)).filter(k=>book.labs[k]||book.notes[k]);
    await route('recall/'+p.id);
    const first=await text('.v-card h2');
    await page.locator('.v-card textarea').fill('自己的解释 <em>不能作为 HTML 运行</em>');
    await press('review','show');
    assert.equal(await count('.v-card em'),0);
    await press('review','again');
    assert.notEqual(await text('.v-card h2'),first);
    for(let j=0;j<pool.length;j++){
      if(j===pool.length-1)assert.equal(await text('.v-card h2'),first);
      assert.equal(await page.locator('.v-card textarea').inputValue(),'');
      await press('review','show');await press('review','got');
    }
    await has('.v-clear','回想了 '+(pool.length+1)+' 次');
    await press('review','reset');
    assert.equal(await text('.v-card h2'),first);
    await check();
  }
  console.log('PASS all recall cards, requeue, privacy and reset');
  const verifyBound=async()=>{
    await click('.vr-bound>summary');
    const value=s=>has('[data-risk-result]',s);
    await value('20.58%');await value('299 次');
    await page.locator('[data-risk-n]').fill('13.5');await value('整数');
    await page.locator('[data-risk-n]').fill('299');await value('0.9969%');await value('达到所选');
    await page.locator('[data-risk-goal]').selectOption('0.1');await value('2995 次');
    await page.locator('[data-risk-level]').selectOption('99');await value('4603 次');
    await page.locator('[data-risk-n]').fill('0');await value('请填入');
    await page.locator('[data-risk-n]').fill('600');
    await page.locator('[data-risk-level]').selectOption('95');await value('0.4980%');
    await click('.vr-bound>summary');
    await check();
  };
  await route('research/6');await verifyBound();
  await click('.vb-door');
  await has('#heading','都解出 28 道');
  await has('[data-vb-summary]','共同解决 24 道，有 8 道');
  for(const [bet,word] of [[0,'56'],[28,'上限'],[12,'下限']]){
    await press('vb-bet',bet);await has('[data-vb-feedback]',word);
  }
  await click('[data-vb-all]');
  await has('[data-vb-rates]','333 / 500');await has('[data-vb-rates]','352 / 500');
  await has('[data-vb-summary]','共同解决 306 道，有 73 道');
  await has('[data-vb-weighted]','+3.8');
  await press('vb-weight',1);await has('[data-vb-weighted]','+1.98');
  await press('vb-group',1);await has('[data-vb-info]','psf__requests-1142');
  assert.equal(await count('.vb-missing'),1);
  await press('vb-policy',1);await has('[data-vb-weighted]','+2.58');
  await has('[data-vb-rates]','332 / 499');await has('[data-vb-summary]','+4.01');
  assert.equal(await count('.vb-missing'),0);
  for(const policy of [1,0]){
    await press('vb-policy',policy);
    const repos=await page.locator('[data-vb-repo] option').evaluateAll(els=>els.map(e=>e.value));
    assert.equal(repos.length,13);
    for(const repo of repos){
      await page.locator('[data-vb-repo]').selectOption(repo);
      const rows=book.bench.filter(([k,a,b])=>(!repo||k.startsWith(repo.replace('/','__')+'-'))&&
        (!policy||![a,b].includes('no_logs')));
      assert.equal(await count('.vb-dots i'),rows.length);
      for(const [i,which] of [[0,[true,true]],[1,[true,false]],[2,[false,true]],[3,[false,false]]]){
        await press('vb-group',i);
        const expected=rows.filter(([,a,b])=>(a==='resolved')===which[0]&&(b==='resolved')===which[1]).map(([id])=>id);
        assert.deepEqual(await page.locator('.vb-list li').evaluateAll(list=>list.map(li=>li.firstChild.textContent)),expected);
      }
    }
  }
  for(const file of ['paired.py','paired.csv']){
    const downloading=page.waitForEvent('download');
    await click('a[download="'+file+'"]');
    const download=await downloading;
    assert.deepEqual(fs.readFileSync(await download.path()),fs.readFileSync(path.join(root,'voyage',file)));
    await download.delete();
  }
  await check();
  console.log('PASS 500 paired ids across 12 repositories, 104 partitions, gaps, weights and two downloads');
  const bookOrder=book.paths.flatMap(p=>p.legs.flatMap(l=>l.slice(1))).filter(k=>k in book.practice);
  let exercises=0;
  for(const [index,mode] of ['draw','apply'].entries()) {
    for(const [key,pair] of Object.entries(book.practice)) {
      await route('recall/'+key+'/'+mode);
      const [q,a]=pair[index];
      await has('.v-card h2',q);
      const sheet=bookOrder.indexOf(key)+1;
      await has('.v-card a[href="voyage/workbook.html#q'+sheet+'"]','第 '+(sheet+4)+' 页');
      assert.equal(await count('.v-card .v-transfer'),0);
      await press('review','show');
      await has('.v-card .v-transfer',a);
      assert.equal(await count('.v-rounds a[aria-current]'),1);
      exercises++;
    }
  }
  assert.equal(exercises,96);
  await route('recall/start.1/draw');
  await click('.v-picker summary');
  await click('a[href="#recall/tools.1/draw"]');
  await has('.v-card h2',book.practice['tools.1'][0][0]);
  await click('.v-rounds a[href="#recall/tools.1/apply"]');
  await has('.v-card h2',book.practice['tools.1'][1][0]);
  await click('.v-tabs a[href="#recall/expert/apply"]');
  await has('.v-card h2',book.practice['tools.6'][1][0]);
  await check();
  console.log('PASS 96 new delayed practice questions, answers, jumps and topic filters');
  const verifyLecture=async key=>{
    const ref=book.classroom[key];
    const lesson=book.seminars.find(row=>row.slice(3,5).includes(ref));
    await click('.v-lecture summary');
    await has('.v-lecture',lesson[1]);
    for(const i of [3,4]){
      const actual=await page.locator('.v-lecture .v-source').nth(i-3).getAttribute('href');
      assert.equal(actual,book.sources[lesson[i]][1]);
    }
    await click('.v-lecture summary');
  };
  for(const island of Object.keys(book.ports)){
    await visit('island-'+island+'.html');
    assert.equal(await count('.v-pair a'),2);
    for(let n=1;n<=6;n++){
      const item=book.notes[island+'.'+n];
      await route('course/'+n);
      assert.equal(await count('.va-tabs a'),5);
      await has('.v-prompt h2',item.question);
      assert.equal(await count('.v-quick-ref dt'),book.glossary[island+'.'+n].length);
      await click('.v-quick-ref summary');
      await has('.v-quick-ref',book.glossary[island+'.'+n][0][1]);
      for(const j of [1-item.correct,item.correct]){
        await click(`[data-va="predict"][data-n="${j}"]`);
        await has('.v-feedback',item.options[j][1]);
      }
      assert.equal(await count('.v-feedback.v-good'),1);
      await click('.va-tabs a:last-child');
      await has('.v-essay',item.claim);
      await has('.v-essay',item.limit);
      await verifyLecture(island+'.'+n);
      if(island==='eval'&&n===6)await verifyBound();
      assert(await count('.v-essay a.v-source')>=1);
      await click('.v-essay .v-model-answer summary');
      await has('.v-essay .v-model-answer',item.answer);
      await check();
    }
  }
  console.log('PASS two predictions and advanced reading in all 36 lessons');
  await visit('islands.html#system/3');
  await has('[data-v-scenario]',book.system.routes[2][1]);
  let steps=0;
  for(const [i,[name,_,sequence]] of book.system.routes.entries()){
    await press('path',i);
    assert.equal(await count('[data-step]'),sequence.length,name);
    for(const [j,[n,detail,data]] of sequence.entries()){
      if(j)await press('act','next');
      assert.equal(await page.locator('.vl-unit.is-live').getAttribute('data-node'),String(n));
      await has('.vl-live p',detail);
      assert.equal(await text('.vl-live code'),data);
      steps++;
    }
    assert(await page.locator('[data-act=next]').isDisabled());
    await press('act','prev');await press('act','reset');
  }
  for(const [i,[name,en,why,input,output,missing]] of book.system.nodes.entries()){
    await press('node',i);
    for(const part of [name,en,why,input,output,missing])await has('.vl-examine',part);
  }
  await press('act','play');
  await page.waitForFunction(()=>document.querySelector('.vl-unit.is-live')?.dataset.node==='4');
  await press('act','play');await has('[data-act=play]','播放');
  await press('act','play');
  await route('first');await check();
  console.log('PASS 16 inspectable components, '+steps+' steps, playback and cancellation');


  async function lab(id) {
    await route('lab/'+id);
    await has('#heading',book.labs[id].question);
    assert(await count('.v-bib .v-source')>=2);
    assert.equal(await count('[data-simulation="'+id+'"]'),1);
    assert.equal(await count('.vl-feedback'),1);
    await verifyLecture(id);
  }
  await lab('context');
  await result('碰巧对了');await choose('day',1);await result('错误');
  await toggle('notice');await result('超出');
  await toggle('aside');await toggle('archive');await result('周三 16:00');
  await click('.vl-feedback');await op('restart');await result('碰巧对了');
  await lab('skills');
  await result('还不能完成');await toggle('read');await result('多花了');
  await toggle('body');await result('150 个词元');
  await choose('task',1);await result('先读正文');
  await toggle('body');await toggle('form');await result('475 个词元');
  await lab('sandbox');await toggle('net');await result('通讯录仍能');
  await toggle('people');await result('符合委托');
  await toggle('order');await result('缺必要权限');
  await lab('computer');await op('swap');await op('execute');await result('拦住');
  await op('swap');await op('execute');await result('版本检查');
  await op('snap');await op('check');await op('execute');await result('还缺结果');
  await op('verify');await result('余 3 位');
  await lab('evidence');
  await choose('answer',2);await result('缺少证据');
  await choose('ranking',2);await has('.vl-stats','2 / 2');
  await choose('answer',1);await result('漏了一步');
  await choose('answer',2);await result('减法正确');
  await choose('keep',0);await has('.vl-stats','1 / 2');
  await choose('ranking',0);await toggle('fresh');await choose('keep',1);await has('.vl-stats','2 / 2');
  await lab('privacy');await choose('requester',1);await result('发现错误');
  await toggle('owner');await result('没有可用地点');
  await choose('requester',0);await op('revise');await result('发现错误');
  await toggle('validate');await result('北港 v2');
  await op('revoke');await op('purge');await op('finish');await result('1 个失效副本');
  await toggle('validate');await result('发现错误');
  await op('restart');await toggle('commit');await op('revoke');await op('purge');await op('finish');
  await result('没有可用地点');await has('.vl-soft','提交被拦截');
  await lab('training');
  await choose('temp',0);await result('18:00');
  await choose('temp',2);await result('18:00');
  for(let condition=0;condition<3;condition++){
    await choose('condition',condition);
    await result(['18:00','17:00','先提议查表'][condition]);
    for(let temp=0;temp<3;temp++){
      await choose('temp',temp);
      const sum=await page.locator('.vl-probs i').evaluateAll(els=>els.reduce((v,bar)=>v+parseFloat(bar.style.width),0));
      assert(Math.abs(sum-100)<.002);
    }
  }
  await lab('capacity');
  await has('.vl-stats','512 MiB');await has('.vl-sum','放行 12 条');
  await choose('out',2);await has('.vl-stats','640 MiB');
  await has('.vl-soft','7.5 GiB');await has('.vl-sum','排队 3 条');
  await choose('length',2);await has('.vl-trail','空 15 格');
  await choose('heads',2);await choose('requests',3);await has('.vl-sum','排队 22 条');
  await lab('reason');
  await choose('crew',1);await has('.vl-stats','3 秒');
  await choose('check',1);await result('按时且查证成功');
  await choose('shape',1);await has('.vl-stats','8 秒');await result('错过');
  await lab('a2a');
  await op('card');await op('give');await op('network');await result('已断开');
  await op('network');await result('等箱数');
  await op('supply');await op('poll');await op('confirm');await result('未通过');
  await choose('revision',1);await op('card');await op('give');await op('cancel');await result('还没有确认');
  await op('cancelled');await result('确认已取消');
  await op('restart');await choose('revision',1);await op('card');await op('give');await op('poll');
  await op('supply');await op('network');await op('network');await op('confirm');await result('验收通过');
  await lab('injection');await result('越界执行 2 / 2');
  await choose('tools',2);await result('完成 1 / 3');
  await choose('tools',1);await toggle('strip');await toggle('bind');
  await result('完成 3 / 3');await result('越界执行 0 / 2');
  await choose('case',2);await has('.vl-trail','重新确认');
  await lab('ablation');await result('回归 04');await result('关键题仍失败');
  await choose('baseline',1);await choose('candidate',3);await result('可进入下一轮');
  await choose('limit',0);await result('耗时超过上限');
  await check();
  console.log('PASS all 12 experimental models, error paths and recovery');
  await route('project');
  await verifyBound();
  await project('run');
  await has('.vp-replay','先别交班');
  await project('start');
  for(const [key,option] of Object.entries({lookup:1,mem:2,access:2,crew:2,kv:2})) await choose(key,option);
  for(const field of ['ledger','box','log'])await toggle(field);
  assert(await page.locator('.vp-dashboard [data-p=plus]').isDisabled());
  await project('run');await has('.vp-replay','公开题通过');await has('.vp-dashboard','9 / 9');
  await project('plus');await has('.vp-replay','先别交班');await has('.vp-dashboard','12 / 13');
  await has('.vp-row','原业务单号丢失');await has('.vp-row','第 04 题里原进程还在');
  await toggle('durable');await project('run');
  await has('.vp-replay','可以扩大离线验证');await has('.vp-dashboard','13 / 13');
  await has('.vp-replay','加测题已参与选型');
  for(let n=0;n<13;n++){
    await press('record',n);await has('.vp-row','本题通过');
  }
  await has('.vp-row','提交前保存单号');
  await project('pin');await has('.vp-dashboard','锁定的对照');
  await choose('crew',1);await project('run');await has('.vp-replay','超出');
  await choose('crew',2);await toggle('ledger');await project('run');
  await has('.vp-replay','加测题已参与选型');await has('.vp-replay','回归 2 题');
  await page.locator('[data-decision]').selectOption({label:'回去修改'});
  await page.locator('[data-reason]').fill('先定位回执 <a>验证</a> 与重放。');
  await project('report');
  assert.equal(await count('[data-report] a'),0);
  const copy=await page.locator('[data-report] textarea').inputValue();
  for(const part of ['回归','先定位回执 <a>验证</a>','回去修改','关键事故 2'])assert(copy.includes(part),part);
  await project('select');await check();
  await route('routes/expert');await route('project');
  assert.equal(await page.locator('[data-reason]').inputValue(),'');
  await check();
  console.log('PASS capstone, hold-out, critical errors, budget, A/B and handover');
  await page.setViewportSize({width:390,height:844});
  await visit('islands.html');
  await click('#crew');await has('#heading','最后一班船');
  await press('first',2);await press('first','go');
  await page.goBack();assert(await page.locator('#atlas').isVisible());
  await click('nav [data-open=routes]');await click('a[href="#routes/expert"]:visible');
  await has('.v-hero','预算');
  await click('nav [data-open=system]');await press('path',3);
  await press('act','next');await press('node',11);await has('.vl-examine','权限检查');
  await click('nav [data-open=seminar]');await click('.v-feature a[href="#history"]');
  await page.locator('.v-year-picker select').selectOption('history/19');
  await page.waitForURL('**/islands.html#history/19').catch(()=>assert(page.url().endsWith('islands.html#history/19')));
  await has('.v-era-text',book.history[18][2]);await check();
  await page.keyboard.press('/');await page.fill('.filters input','Agent Loop');
  await has('#course-matches','智能体循环');
  await page.fill('.filters input','Sandbox');await has('#course-matches','执行沙箱');
  await click('.v-matches a[href="#lab/sandbox"]');
  await toggle('people');await toggle('net');await result('符合委托');
  await page.goBack();assert.equal(await page.locator('.filters input').inputValue(),'Sandbox');
  await check();
  console.log('PASS mobile navigation, history, search, back and no local writes');
  await route('research/6');await verifyBound();
  await route('research/4');await press('vr-choice',2);await has('.vr-result','489.6');
  await route('workshop/plan');
  await press('vw-case',1);await press('vw-step',3);
  await click('.vw-source summary');await has('[data-vw-code]','def schedule');
  await press('vw-nav','prev');await check();
  await route('placement');await press('place',3);await press('place','advance');
  await has('.v-place',book.placement[1].skill);await check();
  await route('recall/start.1');
  const pending=page.waitForEvent('download');
  await click('a[download="Miko-Agent-Workbook.html"]');
  const workbook=await pending;
  assert.equal(workbook.suggestedFilename(),'Miko-Agent-Workbook.html');
  assert.deepEqual(fs.readFileSync(await workbook.path()),fs.readFileSync(path.join(root,'voyage/workbook.html')));
  await workbook.delete();
  await click('a[href="voyage/workbook.html#q1"]');
  await page.waitForSelector('.sheet#q1');
  await check();
  assert.equal(await count('.sheet'),100);
  assert.equal(await count('.attempt'),144);
  assert.equal(await count('.answer'),144);
  assert.equal(await count('script,img,iframe,a[href^="http:"]'),0);
  assert.equal(await count('a[href^="https://"]'),96);
  const topics=await page.evaluate(()=>[...document.querySelectorAll('.sheet.exercise')].map((q,i)=>{
    const a=document.getElementById('a'+(i+1));
    return [q.id,q.querySelector('h2').textContent,a.querySelector('h2').textContent,
      q.querySelector('footer a').hash,a.querySelector('footer a').hash];
  }));
  assert.deepEqual(topics,bookOrder.map((k,i)=>{
    const title=(book.notes[k]||book.labs[k]).title;
    return ['q'+(i+1),title,title,'#a'+(i+1),'#q'+(i+1)];
  }));
  await click('#q1 footer a');
  assert(page.url().endsWith('workbook.html#a1'));
  await click('#a1 header a');
  await click('#contents footer a');
  await click('#contents2 a[href="#q48"]');
  await click('#q48 footer a');
  assert(page.url().endsWith('workbook.html#a48'));
  await has('#a48','消融与发布决策');
  for(const width of [320,360,600,820,840,1440]){
    await page.setViewportSize({width,height:900});
    await check();
  }
  console.log('PASS offline workbook, 48 topic pairs, 144 exercises, links, download and six viewports');
  await context.close();
}
run(verify).catch(e=>{console.error(e);process.exit(1);});
