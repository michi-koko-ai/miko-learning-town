const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const missions=require('../dist/harbor-missions'),{plans}=require('./harbor-engine.cjs');
const base=process.env.TOWN_URL||'http://127.0.0.1:8198/';
const notes=[];const pass=x=>{notes.push('PASS '+x);console.log(notes.at(-1));};
(async()=>{
 const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
 const ctx=await browser.newContext({viewport:{width:1360,height:920},reducedMotion:'reduce'});
 const page=await ctx.newPage();page.setDefaultTimeout(8000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'#map');await page.locator('.harbor-gate').click();await page.getByRole('heading',{name:'Harbor Dispatch',exact:true}).waitFor();await page.evaluate(()=>document.fonts.ready);await page.locator('#mission-title').waitFor();
 assert.equal(await page.locator('#mission-list .mission-link').count(),12);await page.screenshot({path:path.join(__dirname,'harbor.png')});
 await page.locator('[data-tool="announce"]').click();await page.locator('#launch').click();assert.match(await page.locator('#run-outcome').textContent(),/filed observation/);
 await page.locator('#undo').click();await page.locator('[data-tool="read"]').click();await page.reload();assert.match(await page.locator('.program').textContent(),/Read harbor board/);
 await page.locator('#mission-example [data-step="1"]').focus();await page.keyboard.press('Enter');assert.match(await page.locator('#mission-example .flow-detail').textContent(),/two plum buns/);
 await page.locator('#reset').click();pass('Map entrance, saved draft, recoverable failed move, keyboard-selectable worked diagram.');
 for(const m of missions){
  await page.goto(base+'harbor.html#sail/'+m.id);
  await page.getByRole('heading',{name:m.title,exact:true}).waitFor();
  const p=plans[m.id];const model=page.locator('#mission-example town-flow');assert.ok(await model.locator('[data-step]').count()>=3);
  if(m.kind==='dispatch'){
   if(m.id==='three-piers'){
    for(const job of m.jobs)await page.locator('[data-job="'+job.id+'"]').click();
    await page.locator('#launch').click();assert.match(await page.locator('#run-outcome').textContent(),/10 ticks and 10 shells/);
    await page.locator('#reset').click();await page.locator('[data-mode="handoff"]').click();
    for(const [i,j] of m.jobs.entries()){await page.locator('[data-desk="'+i+'"]').click();await page.locator('[data-job="'+j.id+'"]').click();}
    await page.locator('#launch').click();assert.match(await page.locator('#run-outcome').textContent(),/12 ticks and 12 shells/);await page.locator('#reset').click();
   }
   await page.locator('[data-mode="'+p.mode+'"]').click();
   for(const [i,j] of m.jobs.entries()){
    if(p.mode!=='solo')await page.locator('[data-desk="'+p.actors[i]+'"]').click();
    await page.locator('[data-job="'+j.id+'"]').click();
   }
   if(m.evidence){await page.locator('#launch').click();assert.match(await page.locator('#run-outcome').textContent(),/without signed/);await page.locator('#signed').check();}
  }else if(m.kind==='repair'){
   await page.locator('#launch').click();assert.ok(await page.locator('.radio-line.blocked').count());
   const ix=m.id==='codex'?0:1;await page.locator('#replace-step').click();await page.locator('[data-remove="'+ix+'"]').click();await page.locator('[data-tool="'+p[ix]+'"]').click();
  }else{
   for(const id of p)await page.locator('[data-tool="'+id+'"]').click();
  }
  await page.locator('#launch').click();await page.locator('#run-outcome .win').waitFor();
  if(m.id==='three-piers'){
   assert.match(await page.locator('#run-cost').textContent(),/6 ticks · 14 shells/);await page.locator('#mission-example').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(__dirname,'swarm-flow.png')});
  }
 }
 await page.reload();assert.equal(await page.locator('#stamp-count').textContent(),'12 / 12');pass('All twelve missions, both repair replacements, trace feedback and receipts pass. Replays persist twelve unique stamps.');
 await page.locator('#nav-benches').click();const profiles=page.locator('#bench-tabs button');await profiles.first().waitFor();assert.ok(await profiles.count()>=9);
 for(let i=0;i<await profiles.count();i++){const name=await profiles.nth(i).textContent();await profiles.nth(i).click();await page.locator('#bench-detail').getByRole('heading',{name,exact:true}).waitFor();assert.ok(await page.locator('#bench-detail .sources a').count()>0);assert.ok(await page.locator('#bench-detail town-flow [data-step]').count()>=3);}
 await page.locator('#compare-system').selectOption('0');assert.match(await page.locator('#compare-cards').textContent(),/Pi/);
 await page.locator('#compare-cards details').first().locator('summary').click();await page.locator('#compare-cards details[open] town-flow svg').waitFor();
 await page.locator('#nav-research').click();await page.locator('#research-search').fill('agent-computer interface');await page.locator('#research-cards details').first().locator('summary').click();assert.ok(await page.locator('#research-cards details[open] town-flow').count()>0);
 await page.getByRole('link',{name:'Read the swarm field note'}).click();await page.getByRole('heading',{name:'Three cats, three piers'}).waitFor();assert.ok(await page.locator('town-flow [data-step]').count()>=3);
 pass('All nine real-system workbenches link sources and render diagrams; research search and third field note work.');
 await ctx.close();
 const phone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const mob=await phone.newPage();mob.on('pageerror',e=>errors.push(e.message));await mob.goto(base+'harbor.html#sail/three-piers');await mob.locator('#mission-example town-flow svg').waitFor();
 await mob.locator('#mission-example [data-step="3"]').tap();assert.match(await mob.locator('#mission-example .flow-detail').textContent(),/west/i);
 assert.ok(await mob.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await mob.locator('#mission-example').scrollIntoViewIfNeeded();await mob.screenshot({path:path.join(__dirname,'harbor-mobile.png')});
 await mob.goto(base+'#play/q14');await mob.locator('dialog town-flow svg').waitFor();assert.match(await mob.locator('dialog town-flow').textContent(),/Step 1/);
 await mob.goto(base+'#guide');await mob.locator('#guide-search').fill('A model too large');await mob.locator('#guide-results details').first().locator('summary').click();await mob.locator('#guide-results details[open] town-flow svg').waitFor();
 await phone.close();assert.deepEqual(errors,[]);pass('Mobile diagrams support tapping branches without horizontal overflow; original quest and elective examples are visible; no uncaught errors.');
 fs.writeFileSync(path.join(__dirname,'harbor-verification.txt'),notes.join('\n')+'\n');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
