const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'https://michi-koko-ai.github.io/miko-learning-town/';
(async()=>{
 const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const ctx=await browser.newContext({reducedMotion:'reduce'});const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL('index.html#play/q01',base).href);
  await p.locator('dialog town-flow [data-step="1"]').click();assert.match(await p.locator('dialog .flow-detail').textContent(),/19:00/);
  await p.goto(new URL('harbor.html#sail/three-piers',base).href);await p.locator('[data-mode="swarm"]').click();
  for(const [i,id] of ['north','east','west'].entries()){await p.locator('[data-desk="'+i+'"]').click();await p.locator('[data-job="'+id+'"]').click();}
  await p.locator('#launch').click();await p.locator('.outcome.win').waitFor();assert.match(await p.locator('#run-cost').textContent(),/6 ticks · 14 shells/);
  await p.goto(new URL('harbor.html#benches/0',base).href);await p.locator('#bench-detail h2').waitFor();assert.match(await p.locator('#bench-detail').textContent(),/AgentSession/);
  await p.locator('#compare-system').selectOption('3');assert.match(await p.locator('#compare-cards').textContent(),/OpenAI Codex/);
  await p.goto(new URL('field-note-03.html',base).href);await p.locator('town-flow [data-step="4"]').click();assert.match(await p.locator('.flow-detail').textContent(),/lead|three/i);
  assert.deepEqual(errors,[]);console.log('PASS',base,'original quest diagram, three-scout mission, Pi and Codex comparison, third letter and diagram.');
 } finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
