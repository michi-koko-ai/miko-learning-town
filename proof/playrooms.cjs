/* End-to-end verification through the same floor, station and workbench controls players use. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs');
const base=process.env.TOWN_URL||'http://127.0.0.1:8199/';
const live=process.argv.includes('--live'), log=[], errors=[];
function pass(message){log.push('PASS '+message);console.log(log.at(-1));}
async function checkText(p,id,text){await p.locator(id).filter({hasText:text}).first().waitFor();}
const sound=(p)=>p.locator('#sound');
const act=(p,name,value)=>p.locator('[data-act="'+name+'"]'+(value===undefined?'':'[data-value="'+value+'"]'));
async function spot(p,id){await p.locator('[data-spot="'+id+'"]').click();}
async function screen(p,name){if(!live){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:path.join(__dirname,name+'.png'), fullPage:name==='teacup-library'});}}
function monitor(p){p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(new URL(r.url()).origin===new URL(base).origin&&r.status()>=400)errors.push(r.status()+' '+r.url());});}
(async()=>{
 const browser=await chromium.launch();
 try {
 const ctx=await browser.newContext({viewport:{width:1360,height:915},reducedMotion:'reduce'});
 const p=await ctx.newPage();monitor(p);p.setDefaultTimeout(7000);
 await p.goto(base);await checkText(p,'h1','Pawprint Plaza');await p.evaluate(()=>document.fonts.ready);await p.locator('#backdrop').evaluate(i=>i.decode());
 await p.waitForFunction(()=>document.getElementById('lead').style.left.length>0);await screen(p,'plaza');
 const x=await p.locator('#lead').evaluate(e=>parseFloat(e.style.left));await p.locator('#scene').focus();await p.keyboard.down('ArrowLeft');await p.waitForFunction(start=>parseFloat(document.querySelector('#lead').style.left)<start-1,x,{polling:35,timeout:3500});await p.keyboard.up('ArrowLeft');
 assert.ok(await p.locator('#lead').evaluate((e,x)=>parseFloat(e.style.left)<x-1,x));
 await act(p,'guide','Koko').click();await p.locator('#pat').click();await checkText(p,'#talk','head bump');await sound(p).click();assert.equal(await sound(p).getAttribute('aria-pressed'),'true');
 await p.reload();assert.equal(await act(p,'guide','Koko').getAttribute('aria-pressed'),'true');assert.equal(await sound(p).getAttribute('aria-pressed'),'true');
 await p.locator('[data-door="bakery"]').click();await checkText(p,'h1','Bell Bakery');await spot(p,'guest');await checkText(p,'#talk','empty');
 await spot(p,'ticket');await checkText(p,'#talk','Honey'.toLowerCase());await spot(p,'oven');
 async function mix(bun){await act(p,'fill',bun).click();await act(p,'heat').click();await act(p,'heat').click();await act(p,'lift').click();}
 await act(p,'fill','Berry').click();await act(p,'lift').click();await checkText(p,'#talk','doughy');
 await mix('Berry');await spot(p,'guest');await checkText(p,'#talk','returned');
 await spot(p,'oven');await act(p,'fill','Honey').click();await act(p,'heat').click();await act(p,'heat').click();await act(p,'heat').click();await checkText(p,'#talk','scorched');
 await mix('Honey');await p.locator('#home').click();await checkText(p,'h1','Pawprint Plaza');await spot(p,'bakery');await checkText(p,'#bench','Honey bun');await spot(p,'guest');await checkText(p,'#bench','Golden croissant stamp');
 for(const bun of ['Berry','Plum']){await act(p,'again').click();await spot(p,'ticket');await spot(p,'oven');await mix(bun);await spot(p,'guest');await checkText(p,'#bench','Golden croissant stamp');}
 pass('Plaza movement, cat swap, pet, saved sound, three bakery orders, a failed bake, wrong delivery and a resumed basket.');
 await act(p,'next').click();await checkText(p,'h1','Teacup Library');await spot(p,'serve');await checkText(p,'#talk','Read the guest');
 for(const [i,needed] of [[0,[0,1]],[1,[1,2]],[2,[0,2,3]]]){
   if(i)await act(p,'again').click();
   await spot(p,'guestnote');await spot(p,'shelf');
   if(!i){await act(p,'pack',0).click();await spot(p,'serve');await checkText(p,'#talk','missing evidence');await spot(p,'shelf');await act(p,'pack',0).click();}
   for(const n of needed)await act(p,'pack',n).click();
   if(!i){await act(p,'pack',3).click();await act(p,'pack',2).click();await checkText(p,'#talk','tray is full');await spot(p,'serve');await checkText(p,'#talk','Every space');await spot(p,'shelf');await act(p,'pack',3).click();await screen(p,'teacup-library');}
   await spot(p,'serve');await checkText(p,'#bench','Mint teacup stamp');
 }
 pass('Three tea requests, missing evidence, over-budget packing, full output window, card removal and grounded tea service.');
 await act(p,'next').click();await checkText(p,'h1','Star Post');await p.locator('town-flow [data-step="2"]').focus();await p.keyboard.press('Enter');await checkText(p,'.flow-detail','Sun worker');
 await spot(p,'west');await spot(p,'west');await checkText(p,'#talk','already has');await act(p,'beat').click();await act(p,'beat').click();await act(p,'beat').click();await spot(p,'desk');await checkText(p,'#talk','Retry');
 await act(p,'retry').click();await spot(p,'west');await spot(p,'east');await act(p,'auto').click();await checkText(p,'#bench','Beat 1');await act(p,'auto').click();
 await act(p,'beat').click();await act(p,'beat').click();await spot(p,'desk');await checkText(p,'#bench','Starlight envelope');
 await act(p,'again').click();await spot(p,'east');await spot(p,'west');for(let i=0;i<4;i++)await act(p,'beat').click();await spot(p,'desk');await checkText(p,'#bench','Starlight envelope');
 await act(p,'again').click();await checkText(p,'town-flow','Sun address home at beat two');await spot(p,'east');await checkText(p,'#talk','no address');await spot(p,'west');await act(p,'beat').click();await act(p,'beat').click();await spot(p,'east');await act(p,'beat').click();await act(p,'beat').click();await spot(p,'desk');await checkText(p,'#bench','Starlight envelope');
 await p.reload();await p.locator('#home').click();await checkText(p,'#notes','3 / 3 collected');
 pass('Three postal schedules, duplicate dispatch, missed deadline, retry, manual and automatic clock, address dependency, joined receipts, persistent unique stamps.');
 await p.getByRole('link',{name:'Quest log',exact:true}).click();await checkText(p,'h1','Quest Log');
 await p.goto(new URL('field-note-04.html',base).href);await checkText(p,'h1','smallest tea tray');await p.locator('town-flow [data-step="2"]').click();await checkText(p,'.flow-detail','one space left');
 await ctx.close();
 const phone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',deviceScaleFactor:1});const mobile=await phone.newPage();monitor(mobile);await mobile.goto(base);
 await checkText(mobile,'h1','Pawprint Plaza');await mobile.locator('#backdrop').evaluate(i=>i.decode());await screen(mobile,'plaza-mobile');
 await mobile.locator('[data-spot="tea"]').tap();await checkText(mobile,'h1','Teacup Library');await mobile.locator('[data-spot="guestnote"]').tap();await mobile.locator('[data-spot="shelf"]').tap();await act(mobile,'pack',0).tap();await act(mobile,'pack',1).tap();await mobile.locator('[data-spot="serve"]').tap();await checkText(mobile,'#bench','Mint teacup stamp');
 assert.ok(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await phone.close();
 pass('Phone touchscreen completes a tea shift, all controls fit, fourth illustrated letter and curriculum navigation work.');
 assert.deepEqual(errors,[]);pass('No uncaught browser errors or failed same-origin asset requests.');
 if(!live)fs.writeFileSync(path.join(__dirname,'playrooms-verification.txt'),log.join('\n')+'\n');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
