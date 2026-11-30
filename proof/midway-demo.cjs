const {chromium}=require('playwright'),os=require('node:os'),path=require('node:path'),fs=require('node:fs');
(async()=>{const b=await chromium.launch();try{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'midway-film-'));
 const c=await b.newContext({viewport:{width:1230,height:940},recordVideo:{dir,size:{width:984,height:752}}});
 const p=await c.newPage();const base=process.env.TOWN_URL||'http://127.0.0.1:8205/';
 const pause=ms=>p.waitForTimeout(ms),button=(a,v='')=>p.locator('[data-action="'+a+'"][data-value="'+v+'"]').first();
 async function act(a,v){await button(a,v).click();await pause(440);}
 async function visit(k){await p.goto(new URL('midway.html#'+k,base).href);await pause(750);}
 await visit('midway');await p.locator('.pin-pond').click();await pause(800);await act('lens','meaning');await act('inspect','B');await act('keep');await act('submit');await pause(850);
 await visit('theater/3');await act('crank');await act('socket','key/K17');await act('crank');await pause(850);
 await visit('bells/3');await act('cut','40');await act('rehearse');await act('lock');await act('verdict','hold');await pause(850);
 await visit('rail/1');await act('board','0');await act('board','1');await act('whistle');await act('board','2');for(let i=0;i<3;i++)await act('whistle');await pause(750);await visit('midway');await c.close();console.log(await p.video().path());
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
