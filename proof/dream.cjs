const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const base=process.env.TOWN_URL||'http://127.0.0.1:8205/',live=process.argv.includes('--live'),film=process.argv.includes('--film');
(async()=>{const b=await chromium.launch();try{
 const fileOpts=film?{recordVideo:{dir:fs.mkdtempSync(path.join(os.tmpdir(),'dream-film-')),size:{width:990,height:746}}}:{};
 const ctx=await b.newContext({viewport:{width:1320,height:945},reducedMotion:film?'no-preference':'reduce',...fileOpts});const p=await ctx.newPage(),errors=[],log=[];
 const pass=t=>{console.log('PASS '+t);log.push('PASS '+t);};
 function watch(page){page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url());});}watch(p);
 p.setDefaultTimeout(7500);
 const visit=k=>p.goto(new URL('dream.html#'+k,base).href),has=(sel,t)=>p.locator(sel).filter({hasText:t}).first().waitFor();
 async function act(a,v=''){await p.locator('[data-act="'+a+'"][data-val="'+v+'"]').first().click();if(film)await p.waitForTimeout(280);}
 const said=t=>has('#message',t),win=()=>has('.work h2','Moonseed earned');
 async function snap(n){if(live||film)return;await p.evaluate(()=>{window.scrollTo(0,0);return document.fonts.ready;});await p.screenshot({path:path.join(__dirname,n+'.png')});}
 await p.goto(new URL('midway.html',base).href);await p.locator('.garden-ticket').click();await has('h1','Moonseed Conservatory');await snap('dream-garden');
 await p.getByRole('link',{name:'Start the night shift'}).click();await act('weave','East');await act('dawn');await act('cached');await said('no prepared West');await act('fresh');await act('deliver');await said('correct');
 await act('rewind');await act('weave','West');await act('dawn');await act('cached');await act('deliver');await win();await said('morning 1 = 3');
 await visit('loom/2');await act('weave','West');await act('dawn');await act('cached');await act('deliver');await said('Revision mismatch');await p.reload();await said('Revision mismatch');await act('fresh');await act('deliver');await win();await said('revision 5');pass('Two night-compute experiments, irrelevant prep, fresh reuse, stale rejection, measured work and mid-run reload.');
 await visit('ledger/1');await act('read','koko');await said('no wet-hinge');assert.equal(await p.locator('[data-act=select]').count(),0);await act('read','michi');await act('select','hunch');await act('publish');await said('signed wet-condition');await act('select','test');await act('publish');await said('source ID');await act('cite');await act('scope','town');await act('publish');await said('Narrow');await act('scope','crew');await act('publish');await act('read','koko');await win();
 await visit('ledger/2');await act('read','koko');await said('still returns H7');await act('read','michi');await act('select','test');await act('cite');await act('scope','crew');await act('publish');await said('Link the new test');await act('supersede');await act('publish');await snap('dream-ledger');await act('read','koko');await win();await said('H7 remains linked');pass('Private/crew separation, evidence stamp, scope rejection, explicit supersession and current-record lookup.');
 await visit('suitcase/1');await act('pack','noise');await act('compact');await act('lookup');await said('no current source');await act('rewind');
 await p.locator('[data-act=pack][data-val=goal]').dragTo(p.locator('#tray'));await has('#tray','Prepare Gate E');await act('pack','ptr');await act('compact');assert.equal(await p.locator('[data-act=pack]').count(),0);
 await p.reload();await has('.work','Fresh shift context');await act('finish','inspect');await said('Retrieve');await act('lookup');await act('finish','print');await said('conflicts');await act('finish','inspect');await win();
 await visit('suitcase/2');await act('pack','ptr');await act('compact');await act('lookup');await act('finish','reed');await said('lost the guest');await act('rewind');await act('pack','ptr');await act('pack','goal');await act('compact');await act('lookup');await act('finish','old');await said('conflicts');await act('finish','reed');await win();
 pass('Drag and tap packing, retained tail, missing pointer, missed constraint, durable lookup and safe resumption after reload.');
 await visit('conservatory');await has('.notice','6 / 6');await p.reload();await has('.notice','6 / 6');await visit('loom/2');await p.locator('town-flow [data-step="1"]').focus();await p.keyboard.press('Enter');await has('.flow-detail','revision changes');
 await p.goto(new URL('field-note-06.html',base).href);await p.locator('town-flow [data-step="2"]').click();await has('.flow-detail','five');
 const phone=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});const mob=await phone.newPage();watch(mob);await mob.goto(new URL('dream.html#suitcase/1',base).href);
 const tap=(a,v='')=>mob.locator('[data-act="'+a+'"][data-val="'+v+'"]').first().tap();await tap('pack','goal');await tap('pack','ptr');await tap('compact');await tap('lookup');
 if(!live&&!film){await mob.evaluate(()=>window.scrollTo(0,0));await mob.screenshot({path:path.join(__dirname,'dream-mobile.png')});}
 await tap('finish','inspect');await mob.locator('.work h2').filter({hasText:'Moonseed earned'}).waitFor();assert.ok(await mob.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await phone.close();
 assert.deepEqual(errors,[]);pass('Six unique saved moonseeds, sixth illustrated field letter, keyboard diagram and mobile touchscreen completion without page errors.');
 if(!live&&!film)fs.writeFileSync(path.join(__dirname,'dream-verification.txt'),log.join('\n')+'\n');
 await ctx.close();if(film)console.log('FILM '+await p.video().path());
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
