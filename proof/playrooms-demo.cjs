const {chromium}=require('playwright'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch();const temp=fs.mkdtempSync(path.join(os.tmpdir(),'plaza-film-'));
 try{
 const ctx=await browser.newContext({viewport:{width:1260,height:940},recordVideo:{dir:temp,size:{width:1010,height:754}}});
 const p=await ctx.newPage(),base=process.env.TOWN_URL||'http://127.0.0.1:8199/';
 const wait=t=>p.waitForTimeout(t);
 const tap=async selector=>{await p.locator(selector).click();await wait(370);};
 const station=async id=>{await tap('[data-spot="'+id+'"]');await wait(870);};
 const act=async(name,value)=>tap('[data-act="'+name+'"]'+(value?'[data-value="'+value+'"]':''));
 await p.goto(base);await p.evaluate(()=>document.fonts.ready);await wait(1000);
 await p.locator('#scene').focus();await p.keyboard.down('a');await wait(520);await p.keyboard.up('a');await tap('#pat');
 await station('bakery');await station('ticket');await station('oven');await act('fill','Honey');await act('heat');await act('heat');await act('lift');await station('guest');await p.getByText('Golden croissant stamp!').waitFor();await wait(700);
 await act('next');await station('guestnote');await station('shelf');await act('pack','0');await act('pack','1');await station('serve');await p.getByText('Mint teacup stamp!').waitFor();await wait(700);
 await act('next');await station('west');await station('east');await act('auto');await p.getByText('Both receipts are in!',{exact:false}).first().waitFor();await station('desk');await p.getByText('Starlight envelope stamp!').waitFor();await tap('#home');await wait(1200);
 await ctx.close();fs.copyFileSync(await p.video().path(),path.join(temp,'playrooms.webm'));console.log(path.join(temp,'playrooms.webm'));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
