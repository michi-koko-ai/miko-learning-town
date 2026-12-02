/* Play every Midway act, including mistakes, via public controls. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const base=process.env.TOWN_URL||'http://127.0.0.1:8205/';
const live=process.argv.includes('--live'), messages=[];
function pass(s){console.log('PASS '+s);messages.push('PASS '+s);}
(async()=>{
 const b=await chromium.launch();
 try{
 const c=await b.newContext({viewport:{width:1340,height:940},reducedMotion:'reduce'}),p=await c.newPage();
 const errors=[];function monitor(page){page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url());});}monitor(p);p.setDefaultTimeout(7500);
 const url=hash=>new URL('midway.html'+hash,base).href;
 const briefs=require('../src/school/briefs.json');
 const at=async(id,n)=>{
   const hash='#'+id+'/'+n, lesson=briefs['midway.html'+hash];
   await p.goto(url(hash));
   await has('.learn-goal strong',lesson.goal);
   for(const field of ['problem','mechanism','transfer'])await has('.lesson-purpose',lesson[field]);
 };
 const has=async(sel,text)=>p.locator(sel).filter({hasText:text}).first().waitFor();
 const act=(a,v='')=>p.locator('[data-action="'+a+'"][data-value="'+v+'"]').first().click();
 const said=t=>has('#message',t),won=()=>has('.ticket-won','Ticket earned');
 const snap=async name=>{if(live)return;await p.evaluate(()=>{window.scrollTo(0,0);return document.fonts.ready;});await p.screenshot({path:path.join(__dirname,name+'.png')});};
 await p.goto(new URL('walk.html#at/midway.html%23pond%2F1',base).href);
 await p.locator('#door-enter').click();await p.locator('.head-link[href="#midway"]').click();await has('h1','Moonlight Midway');await snap('midway');
 assert.equal(await p.locator('.booth-card').count(),4);
 await p.locator('.pin-pond').click();await act('inspect','A');await act('keep');await act('submit');await said('owner and date');await act('drop','A');await act('lens','meaning');await act('inspect','B');await act('keep');await act('submit');await won();
 await at('pond',2);await act('inspect','A');await act('keep');await act('lens','meaning');await act('inspect','C');await act('keep');await act('submit');await won();
 await at('pond',3);await act('submit');await said('both lenses');await act('inspect','A');await act('inspect','B');await act('lens','meaning');await act('inspect','C');await act('submit');await won();
 pass('Memory retrieval, superseded fact, two independent episodes and justified abstention.');
 await at('theater',1);await act('crank');await said('string');await act('socket','count/two');await act('crank');await said('shape is valid');await act('cycle','tower');await act('crank');await won();
 await at('theater',2);await act('socket','moon/S4');await act('socket','sun/M7');await act('crank');await said('crossed');await act('socket','moon/M7');await act('socket','sun/S4');await act('crank');await won();
 await at('theater',3);await act('crank');await act('crank');await said('ticket 2');await act('rewind');await act('crank');await act('socket','key/K17');await act('crank');await won();
 pass('Tool schema, guest-intent checks, out-of-order matching, duplicate side effect and receipt recovery.');
 for(const [n,cut,verdict] of [[1,'20','open'],[2,'80','open'],[3,'40','hold']]){
   await at('bells',n);await act('lock');await said('must meet');await act('cut',cut);await act('rehearse');await act('lock');await has('.work','Opening-night reel');
   assert.ok(await p.locator('[data-action="cut"][data-value="60"]').isDisabled());await has('.prop-note','Opening-night reel');await act('verdict',verdict==='open'?'hold':'open');await said('both posted limits');
   if(n===3){await snap('midway-bells');}
   await act('verdict',verdict);await won();await act('rewind');await has('.work','practice result');
 }
 pass('Three evaluator gates, frozen thresholds, measured false alarms or misses, hold/release decisions and exposed-reel markers.');
 const beats=async n=>{for(let i=0;i<n;i++)await act('whistle');};
 await at('rail',1);await beats(4);await said('Closing whistle');await act('rewind');await act('board','0');await act('board','1');await beats(1);await act('board','2');await beats(3);await won();
 await at('rail',2);await act('board','2');await said('arrives at beat 2');await act('board','0');await act('board','1');await beats(2);await act('board','2');await beats(3);await won();
 await at('rail',3);await act('board','1');await act('board','0');await said('exceed four');await act('board','2');await beats(1);await act('board','0');await beats(3);await won();
 pass('Continuous admission, first-token deadline, block limit, failed schedule, successful rewind and all three timetables.');
 await p.goto(url(''));await has('.stamps','12 / 12');await p.reload();await has('.stamps','12 / 12');
 await at('pond',1);await p.locator('town-flow [data-step="1"]').focus();await p.keyboard.press('Enter');await has('.flow-detail','earlier color');
 await p.locator('a[href="#shelf/pond"]').click();await has('.shelf','wet hinge');await p.locator('[data-action="filter"][data-value="bells"]').click();await has('.shelf','OLMES');
 await p.goto(new URL('field-note-05.html',base).href);await p.locator('town-flow [data-step="2"]').click();await has('.flow-detail','wears gold');
 pass('Twelve unique persistent tickets, keyboard-operable diagrams, linked X and YouTube readings and the fifth field note.');
 const phone=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}),m=await phone.newPage();monitor(m);await m.goto(url('#theater/2'));
 const mt=(a,v='')=>m.locator('[data-action="'+a+'"][data-value="'+v+'"]').first().tap();
 await mt('socket','moon/M7');await mt('socket','sun/S4');await mt('crank');await m.locator('.ticket-won').waitFor();assert.ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await m.goto(url('#pond/1'));await mt('lens','meaning');await mt('inspect','B');await mt('keep');if(!live){await m.evaluate(()=>window.scrollTo(0,0));await m.screenshot({path:path.join(__dirname,'midway-mobile.png')});}await mt('submit');await m.locator('.ticket-won').waitFor();
 assert.deepEqual(errors,[]);pass('Two touch-screen playthroughs, mobile layout and zero page errors or failed same-origin requests.');
 if(!live)fs.writeFileSync(path.join(__dirname,'midway-verification.txt'),messages.join('\n')+'\n');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
