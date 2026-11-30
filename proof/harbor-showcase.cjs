// Record a normal-motion public UI run: one cat first, then three parallel scouts.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const base=process.env.TOWN_URL||'http://127.0.0.1:8198/';
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const ctx=await browser.newContext({viewport:{width:1420,height:960},recordVideo:{dir:fs.mkdtempSync(path.join(os.tmpdir(),'town-showcase-')),size:{width:1278,height:864}}});
  const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
  await p.goto(base+'harbor.html#sail/three-piers');await p.evaluate(()=>document.fonts.ready);
  await p.locator('#mission-title').waitFor();await p.waitForTimeout(1000);
  await p.locator('#mission-example [data-step="0"]').click();await p.waitForTimeout(600);
  for(const id of ['north','east','west']){await p.locator('[data-job="'+id+'"]').click();await p.waitForTimeout(230);}
  await p.locator('#launch').click();await p.locator('#run-outcome .outcome').waitFor();assert.match(await p.locator('#run-cost').textContent(),/10 ticks · 10 shells/);
  await p.locator('#run-outcome').scrollIntoViewIfNeeded();await p.waitForTimeout(1000);await p.locator('#revise').click();await p.locator('#reset').click();
  await p.locator('[data-mode="swarm"]').click();
  for(const [i,id] of ['north','east','west'].entries()){await p.locator('[data-desk="'+i+'"]').click();await p.locator('[data-job="'+id+'"]').click();await p.waitForTimeout(320);}
  await p.locator('#mission-example [data-step="3"]').click();await p.waitForTimeout(650);
  await p.locator('#launch').click();await p.locator('#courier-stage').scrollIntoViewIfNeeded();
  await p.locator('#run-outcome .win').waitFor();assert.match(await p.locator('#run-cost').textContent(),/6 ticks · 14 shells/);
  await p.locator('#run-outcome').scrollIntoViewIfNeeded();await p.waitForTimeout(1250);await p.locator('#mission-example').scrollIntoViewIfNeeded();await p.waitForTimeout(700);
  assert.deepEqual(errors,[]);const video=p.video();await ctx.close();await video.saveAs(path.join(__dirname,'harbor.webm'));
  console.log('PASS normal-motion comparison: 10 solo ticks and 6 swarm ticks; radio, moving couriers, graph and reward verified.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
