const {chromium} = require('playwright');
const assert = require('node:assert/strict'), fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {execFileSync}=require('node:child_process');
const rules=require('../dist/examples/furoshiki.js');
const base=process.env.TOWN_URL || 'http://127.0.0.1:8316/';
const capture=!process.argv.includes('--live');
const cases=[
  ['today',['repack','repack','served','too-full']],
  ['yesterday',['repack','served','repack','too-full']],
  ['missing',['ask-cook','ask-cook','ask-cook','too-full']]
];
for(const [name,expected] of cases) {
  const order=rules.orders[name];
  for(const [i,ids] of [[],['mon'],['tue'],['mon','tue']].entries()){
    const {used,packet}=rules.wrap(order,ids);
    assert.equal(used,[18,26,26,34][i]);
    if (!packet) {assert.equal(expected[i],'too-full');continue;}
    assert.deepEqual(packet.slips.map(s=>s.id),ids);
    const answer=rules.read(packet).answer;
    assert.equal(rules.judge(order,packet,answer).tag,expected[i]);
    for(const guess of ['Corn','Plum','ask'].filter(v=>v!==answer)) assert.equal(rules.judge(order,packet,guess).tag,'unsupported');
  }
}
assert.equal(rules.wrap(rules.orders.today,['mon','mon']).used,26);
assert.throws(()=>rules.wrap(rules.orders.today,['nonexistent']));
assert.equal(rules.judge(rules.orders.today,rules.wrap(rules.orders.yesterday,['mon']).packet,'Plum').tag,'wrong-order');
console.log('PASS all twelve packs, correct and unsupported replies, equal-size swaps and overflows in the downloadable reader.');
(async()=>{
  const browser=await chromium.launch();
  try {
    for(const phone of [false,true]){
      const viewport=phone?{width:375,height:812}:{width:1120,height:820};
      const film=capture&&!phone, dir=fs.mkdtempSync(path.join(os.tmpdir(),'furoshiki-'));
      const ctx=await browser.newContext({viewport,reducedMotion:'reduce',hasTouch:phone,isMobile:phone,...(film?{recordVideo:{dir,size:viewport}}:{})});
      const p=await ctx.newPage(), errors=[];
      p.setDefaultTimeout(13000);
      p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url());});
      const visit=url=>p.goto(new URL(url,base).href);
      const see=(css,txt)=>p.locator(css).filter({hasText:txt}).first().waitFor();
      const hit=async css=>{
        const b=p.locator(css).first();
        if(phone)await b.tap();else{await b.focus();await p.keyboard.press('Enter');}
      };
      const b=id=>hit('[data-satchel="'+id+'"]');
      const move=()=>hit('#next-round');
      const shot=async (id,where)=>{
        if (!capture)return;
        await p.locator(where).scrollIntoViewIfNeeded();
        await p.screenshot({path:path.join(__dirname,'furoshiki-'+(phone?'phone-':'')+id+'.jpg'),quality:83});
        if(film)await p.waitForTimeout(2100);
      };
      const hold=()=>film?p.waitForTimeout(1200):Promise.resolve();
      await visit('walk.html#at/index.html%23play%2Fq03');
      await see('#door-name','A pocketful of tokens');await hit('#door-enter');
      await see('#dialog-title','A pocketful of tokens');await see('dialog .learn-goal','model input');
      await visit('index.html?study=route-01&street=index.html%23play%2Fq03#play/q03');
      for(const i of [0,1,2])await hit('[data-piece="'+i+'"]');await hit('#check');await move();
      const dial=p.locator('#dial');await dial.focus();await p.keyboard.press('Home');
      for(let i=0;i<14;i++)await p.keyboard.press('ArrowRight');
      await hit('#check');await move();
      await see('.bento-window','Suzu');await shot('stall','.bento-window');
      await b('mon');await b('tue');await see('.bento-meter','34 / 28');await b('send');
      await see('.bento-note','knot won’t close');assert.equal(await p.locator('.bento-packet').count(),0);await hold();
      await b('tue');await b('send');await see('.bento-packet','Monday menu · Plum');assert.doesNotMatch(await p.locator('.bento-packet').innerText(),/Corn/);
      await b('Corn');await see('.bento-note','guess');await b('ask');await see('.bento-note','honest');await shot('repack','.bento-note');
      assert.equal(await p.locator('#next-round').count(),0);
      await b('repack');await b('mon');await b('tue');await b('send');await b('Corn');await see('#feedback','stamps');await hold();
      await p.reload();await see('.bento-window','Fig');
      await b('tue');await b('send');await b('Corn');await see('.bento-note','guess');
      await b('repack');await b('tue');await b('mon');await b('send');await b('Plum');await see('#feedback','Monday');await move();
      await see('.bento-window','Nori');await b('mon');await b('send');await b('Plum');await see('.bento-note','no menu for Wednesday');
      await b('ask');await see('#feedback','Neither shelf slip');await shot('missing','#feedback');await move();
      await see('#continue-study','A ladder out of the loop');
      assert.equal(await p.locator('#xp').textContent(),'40 XP');
      const letter=await p.locator('a[href="field-note-121.html"]').getAttribute('href');
      await hit('#continue-study');await see('#dialog-title','A ladder out of the loop');
      assert.equal(new URL(p.url()).searchParams.get('street'),'index.html#play/q04');
      await visit(letter);await see('h1','The menu inside the cloth');
      const model=await p.locator('a[href="examples/furoshiki.js"]').getAttribute('href');
      assert.match(await (await p.request.get(new URL(model,base).href)).text(),/function read\(packet\)/);
      await visit('index.html?study=route-01&street=index.html%23play%2Fq03#play/q03');
      await see('.round-head','Move 1 of 5');
      assert.equal(await p.locator('#xp').textContent(),'40 XP');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      assert.deepEqual(errors,[]);
      const video=p.video();await ctx.close();
      if(film)execFileSync('ffmpeg',['-loglevel','error','-y','-i',await video.path(),'-vf','setpts=1.4*PTS','-an','-c:v','libx264','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart',path.join(__dirname,'furoshiki.mp4')]);
      console.log('PASS '+viewport.width+'px · town door, five real moves, overflow, unsupported lucky guess, honest reader/repack, earlier date, absent date, reload, stamp, next lesson and field letter.');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
