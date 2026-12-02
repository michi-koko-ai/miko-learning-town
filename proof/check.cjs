// Run against a local server using the public UI. Install Playwright or set NODE_PATH.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const data = require('../dist/quests.json');
const url = process.env.TOWN_URL || 'http://127.0.0.1:8197/';
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'town-recording-'));
const screenshot = (page, name) => page.screenshot({path:path.join(__dirname,name+'.png')});
const report=[];
function pass(note){report.push('PASS '+note);console.log(report.at(-1));}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try {
  const context=await browser.newContext({viewport:{width:1440,height:980},deviceScaleFactor:1,recordVideo:{dir:temporary,size:{width:1176,height:800}}});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000);
  await page.goto(url+'#map');await page.evaluate(()=>document.fonts.ready);await page.locator('#pins button').first().waitFor();
  await page.waitForFunction(()=>[...document.images].every(img=>img.complete&&img.naturalWidth>0));
  assert.equal(await page.locator('#pins button').count(),6);
  assert.equal(await page.locator('#map-window').getAttribute('data-renderer'),'three');
  assert.equal(await page.locator('#district-cards button').count(),6);
  await screenshot(page,'town-map');pass('Six illustrated districts rendered in Three.js with map and button navigation.');
  await page.getByRole('button',{name:'Zoom in',exact:true}).click();assert.equal(await page.locator('#zoom-value').textContent(),'1.25×');
  await page.getByRole('button',{name:'Reset zoom'}).click();await page.locator('#map-window').focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
  await page.locator('dialog[open] .quest-link').first().waitFor();await page.keyboard.press('Escape');await page.locator('dialog').waitFor({state:'hidden'});
  const map=await page.locator('#map-window').boundingBox();await page.mouse.click(map.x+map.width*.27,map.y+map.height*.29);
  await page.getByRole('heading',{name:'Pawprint School',exact:true}).waitFor();pass('Zoom, keyboard navigation, and 3D building hit testing work.');
  await page.locator('dialog [data-quest="q01"]').click();await page.locator('[data-option="0"]').click();
  assert.match(await page.locator('#feedback').textContent(),/17:30/);await screenshot(page,'ferry-quest');
  await page.locator('[data-option="1"]').click();await page.locator('#next-round').waitFor();await page.reload();
  assert.match(await page.locator('.round-head').textContent(),/Move 2 of 3/);
  await page.locator('[data-option="2"]').click();await page.locator('#next-round').click();
  await page.locator('[data-option="0"]').click();await page.locator('#next-round').click();await page.locator('#return-map').click();
  assert.equal(await page.locator('#xp').textContent(),'40 XP');pass('Wrong answer explains its consequence; mid-quest reload resumes the next move and credits 40 XP.');
  await page.locator('[data-nav="guide"]').click();await page.locator('#guide-search').fill('tensor');await page.locator('#guide-results summary').first().click();assert.match(await page.locator('#guide-results').textContent(),/tensor/i);
  await page.getByRole('link',{name:/Read the letter/}).click();await page.getByRole('heading',{name:'The bell that needed evidence'}).waitFor();
  await page.getByRole('link',{name:'Read the next letter'}).click();await page.getByRole('heading',{name:'One seat, two tickets'}).waitFor();
  await page.getByRole('link',{name:/Play The stamp/}).click();await page.getByRole('heading',{name:'The stamp that came back twice'}).waitFor();pass('Searchable reference shelf and both field notes open; the story-to-quest deep link works.');
  await page.goto(url+'#play/festival');await page.locator('#run-festival').click();assert.match(await page.locator('#sim-result').textContent(),/8 waiting/);
  await page.locator('#fresh').selectOption('1');await page.locator('#receipt').selectOption('1');await page.locator('#engines').selectOption('2');await page.locator('#run-festival').click();assert.match(await page.locator('#sim-result').textContent(),/5 waiting/);
  await page.locator('#engines').selectOption('1');await page.locator('#run-festival').click();await page.waitForFunction(()=>document.querySelector('.queue-stage')?.dataset.tick==='4');
  assert.match(await page.locator('#sim-result').textContent(),/2 › 4 › 3 › 2/);await screenshot(page,'festival');
  await page.locator('#inspect-case').click();await page.locator('[data-final="0"]').click();await page.locator('[data-final="1"]').click();await page.locator('#return-map').click();
  assert.equal(await page.locator('#xp').textContent(),'140 XP');pass('Festival simulation reproduces three capacity policies; 3D replay, failed diagnosis, and expert badge verified.');
  assert.deepEqual(errors,[]);const video=page.video();await context.close();await video.saveAs(path.join(__dirname,'demo.webm'));
  const full=await browser.newContext({viewport:{width:1140,height:820},reducedMotion:'reduce'});const run=await full.newPage();run.on('pageerror',e=>errors.push(e.message));
  await run.goto(url+'#map');
  for(const quest of data){
   await run.goto(url+'#play/'+quest.id);
   for(const round of quest.rounds){
    if(round.kind==='mistbell'){
     const route={wick:['use','return','ring'],echo:['ask','use','return','use','return','ring'],cloud:['ask','use','return','use','return','handoff']};
     for(const control of route[round.floor])await run.locator('[data-mist="'+control+'"]').click();
    }
    if(round.kind==='satchel'){
     const [slip,answer]={today:['tue','Corn'],yesterday:['mon','Plum'],missing:['mon','ask']}[round.order];
     for(const control of [slip,'send',answer])await run.locator('[data-satchel="'+control+'"]').click();
    }
    if(round.kind==='choice')await run.locator('[data-option="'+round.correct+'"]').click();
    if(round.kind==='order'||round.kind==='pack'){
     const wanted=round.kind==='order'?round.pieces.map((_,i)=>i):round.target;
     await run.locator('#check').click();assert.match(await run.locator('#feedback').textContent(),/Try again/);
     for(const index of wanted)await run.locator('[data-piece="'+index+'"]').click();
     await run.locator('#check').click();
    }
    if(round.kind==='dial'){
     // Use the native HTML range keyboard interface, including end-points.
     const dial=run.locator('#dial');await dial.focus();await dial.press('Home');
     if(round.correct-round.min>round.max-round.correct){await dial.press('End');for(let i=round.max;i>round.correct;i--)await dial.press('ArrowLeft');}
     else for(let i=round.min;i<round.correct;i++)await dial.press('ArrowRight');
     await run.locator('#check').click();
    }
    await run.locator('#next-round').click();
   }
   await run.locator('#return-map').click();
  }
  assert.equal(await run.locator('#xp').textContent(),'960 XP');assert.match(await run.locator('#journey-note').textContent(),/6 of 6/);
  await run.goto(url+'#play/q01');for(const round of data[0].rounds){await run.locator('[data-option="'+round.correct+'"]').click();await run.locator('#next-round').click();}await run.locator('#return-map').click();
  assert.equal(await run.locator('#xp').textContent(),'960 XP');await run.goto(url+'#quests');await run.locator('#status-filter').selectOption('Unfinished');assert.equal(await run.locator('#journal .quest-link').count(),1);
  await run.locator('#level-filter').selectOption('Beginner');assert.equal(await run.locator('#journal .quest-link').count(),0);
  await run.goto(url+'#play/festival');await run.locator('#fresh').selectOption('1');await run.locator('#receipt').selectOption('1');await run.locator('#engines').selectOption('1');await run.locator('#run-festival').click();await run.locator('#inspect-case').click();await run.locator('[data-final="1"]').click();await run.locator('#return-map').click();await run.reload();
  assert.equal(await run.locator('#progress-count').textContent(),'25 / 25');assert.equal(await run.locator('#xp').textContent(),'1060 XP');pass('All 58 lesson rounds are completable through UI controls; 25/25, six stamps and 1,060 XP persist. Replays award no duplicate XP.');
  await full.close();
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await mobile.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type.includes('webgl'))return null;return original.call(this,type,...args);};});
  const phone=await mobile.newPage();await phone.goto(url+'#map');await phone.evaluate(()=>document.fonts.ready);await phone.locator('.pin').first().waitFor();
  assert.equal(await phone.locator('#map-window').getAttribute('data-renderer'),'illustrated');
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await screenshot(phone,'mobile');
  await phone.locator('#pins [data-district="0"]').tap();await phone.locator('dialog [data-quest="q01"]').tap();await phone.locator('[data-option="1"]').tap();await phone.locator('#next-round').tap();await phone.locator('#close-dialog').tap();
  await mobile.close();pass('390px touch layout and illustrated fallback support map, district, and quest interactions without WebGL.');
  assert.deepEqual(errors,[]);pass('No uncaught browser errors during the playthroughs.');
 } finally {await browser.close();}
 fs.writeFileSync(path.join(__dirname,'verification.txt'),report.join('\n')+'\n');
})().catch(error=>{console.error(error);process.exitCode=1;});
