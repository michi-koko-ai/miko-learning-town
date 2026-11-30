const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  for(const base of process.argv.slice(2)){
   const ctx=await browser.newContext({reducedMotion:'reduce'});
   const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
   const response=await p.goto(base+'#map');if(response)assert.ok(response.ok(),String(response.status()));
   await p.locator('#pins button').first().waitFor();
   assert.equal(await p.locator('#pins button').count(),6);
   await p.locator('#play-next').click();await p.locator('[data-option="1"]').click();
   assert.match(await p.locator('.board-post').textContent(),/17:00/);
   await p.locator('#next-round').click();await p.locator('#close-dialog').click();
   await p.goto(base+'#play/q20');await p.locator('[data-option]').nth(0).waitFor();
   const quest=require('../dist/quests.json').find(q=>q.id==='q20');
   await p.locator('[data-option="'+quest.rounds[0].correct+'"]').click();await p.locator('#next-round').click();
   await p.getByRole('button',{name:'Calculate a bounded exponential delay'}).waitFor();
   for(let i=0;i<4;i++)await p.locator('[data-piece="'+i+'"]').click();
   await p.locator('#check').click();await p.locator('#next-round').click();
   assert.deepEqual(errors,[]);console.log('PASS',base,'six landmarks, live ferry board, ordered retry timing, and no uncaught errors');
   await ctx.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
