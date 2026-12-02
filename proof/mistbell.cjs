const {chromium}=require('playwright'), assert=require('node:assert/strict');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {execFileSync}=require('node:child_process'), model=require('../dist/examples/mistbell.js');
const base=process.env.TOWN_URL || 'http://127.0.0.1:8316/', capture=!process.argv.includes('--live');
const actions=['use','return','wrong-id','ask','ask-keeper','ring','handoff'];
for(const [floor,limit,expected,short] of [['wick',2,'16:40'],['echo',4,'18:20',false],['echo',4,'18:20',true],['cloud',3,'turn-limit'],['cloud',4,'read-limit']]){
  let s=model.start(floor,limit); const f=model.floors[floor];
  for(let i=0;!s.outcome;i++){
    assert.ok(i<10);
    const before=JSON.stringify(s), options=actions.map(a=>model.move(s,a));
    assert.equal(JSON.stringify(s),before);
    const fork=floor==='echo'&&i===0;
    assert.equal(options.filter(o=>o.ok).length,fork?2:1);
    for(const v of options.filter(o=>!o.ok))assert.equal(v.state,s);
    const prev=s;s=(fork&&short?options[actions.indexOf('ask-keeper')]:options.find(o=>o.ok)).state;
    if(prev.scene.kind==='call'&&s.scene.kind==='slip'){
      const request=model.envelope(prev,'openai').output[0], result=model.envelope(s,'openai');
      assert.equal(request.call_id,result.call_id);
      assert.equal(model.envelope(prev,'claude').content[0].id,model.envelope(s,'claude').content[0].tool_use_id);
    }
    assert.ok(s.reads<=f.reads&&s.turns<=limit);
  }
  assert.equal(s.outcome.time||s.outcome.reason,expected);
  if(floor==='echo')assert.equal(s.reads,short?1:2);
  assert.equal(s.events.filter(e=>e.actor==='Tool').length,s.reads);
  assert.equal(s.events.filter(e=>e.actor==='Model').length,s.turns);
  assert.ok(actions.every(a=>!model.move(s,a).ok));
}
console.log('PASS all reachable actions on five paths, two valid source routes, call IDs in two interfaces, both budgets and terminal evidence.');
(async()=>{
  const browser=await chromium.launch();
  try{
    for(const phone of [false,true]){
      const viewport=phone?{width:375,height:812}:{width:1120,height:820},dir=fs.mkdtempSync(path.join(os.tmpdir(),'mistbell-'));
      const film=capture&&!phone;
      const ctx=await browser.newContext({viewport,hasTouch:phone,isMobile:phone,reducedMotion:'reduce',...(film?{recordVideo:{dir,size:viewport}}:{})});
      const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(13000);
      p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url());});
      const go=u=>p.goto(new URL(u,base).href);
      const see=(css,t)=>p.locator(css).filter({hasText:t}).first().waitFor();
      const hit=async sel=>{const b=p.locator(sel).first();if(phone)await b.tap();else{await b.focus();await p.keyboard.press('Enter');}};
      const act=a=>hit('[data-mist="'+a+'"]'), next=()=>hit('#next-round');
      const take=async(label,selector)=>{
        if(!capture)return;await p.locator(selector).scrollIntoViewIfNeeded();
        await p.screenshot({path:path.join(__dirname,'mistbell-'+(phone?'phone-':'')+label+'.jpg'),quality:84});
        if(film)await p.waitForTimeout(1950);
      };
      const pause=()=>film?p.waitForTimeout(950):Promise.resolve();
      await go('walk.html#at/index.html%23play%2Fq04');
      await see('#door-name','A ladder out of the loop');await hit('#door-enter');await see('dialog .learn-goal','model response');
      await go('index.html?study=route-01&street=index.html%23play%2Fq04#play/q04');
      for(let i=0;i<4;i++)await hit('[data-piece="'+i+'"]');await hit('#check');await next();
      await hit('[data-option="0"]');await next();await see('#mistbell h4','Wick Landing');
      await take('tower','.mist-lookout');
      await act('ring');await see('.mist-feedback','Keep the bell quiet');
      await hit('#mistbell details summary');await see('#mistbell pre','tool_use');await act('openai');await see('#mistbell pre','function_call');
      await act('use');await see('#mistbell pre','function_call_output');await act('wrong-id');await see('.mist-feedback','different call');await pause();
      await p.reload();await see('.mist-slip','16:40');await see('.mist-count','Tool reads 1 / 1');
      await act('return');await act('ring');await see('#feedback','Wick charm');await next();
      await see('.mist-slip','17:00');await act('ring');await see('.mist-feedback','Keep the bell quiet');await act('ask');await act('use');await see('.mist-slip','yesterday');
      await act('return');await act('use');await see('.mist-slip','18:20');await act('return');await take('echo','.mist-pouch');await act('ring');
      await act('other-route');await act('ask-keeper');await act('use');await act('return');await act('ring');
      await see('.mist-count','Tool reads 1 / 2');await next();
      await see('.mist-slip','quill ran out');await act('use');await see('.mist-feedback','complete tool request');
      if(phone){await act('cap');await see('.mist-count','1 / 4');}
      const cloud=async(limit)=>{
        await act('ask');await act('use');await act('return');await act('use');await act('return');
        if(limit===4){
          await see('.mist-slip','requests the harbor board');await see('.mist-count','Tool reads 2 / 2');
          await act('use');await see('.mist-slip','last tool read');
        }else await see('.mist-slip','last model turn');
        await act('ring');await see('.mist-feedback','Keep the bell quiet');await act('handoff');
        await see('.mist-slip','Departure unknown');
        const pending=p.waitForEvent('download');await act('download');
        const d=await pending, dest=path.join(dir,'cloud-'+limit+'.json');await d.saveAs(dest);
        const trace=JSON.parse(fs.readFileSync(dest));assert.deepEqual(trace.receipts.map(r=>r.tool),['board','keeper']);
        assert.equal(trace.events.filter(e=>e.actor==='Model').length,limit);
        assert.equal(trace.outcome.reason,limit===4?'read-limit':'turn-limit');
      };
      const cap=phone?4:3;await cloud(cap);await take('handoff','.mist-slip');await act('alternate');await cloud(cap===3?4:3);
      assert.equal(await p.locator('#xp').textContent(),'40 XP');await next();
      const letter=await p.locator('a[href="field-note-122.html"]').getAttribute('href');
      await hit('#continue-study');await p.waitForURL(url=>url.pathname.endsWith('/harbor.html')&&url.hash==='#sail/bell');
      assert.equal(new URL(p.url()).searchParams.get('study'),'route-01');
      await p.locator('.learn-goal').waitFor();await go(letter);await see('h1','When the bell may ring');
      const prog=await p.locator('a[href="examples/mistbell.js"]').getAttribute('href');
      assert.match(await (await p.request.get(new URL(prog,base).href)).text(),/function nextTurn/);
      await go('index.html#play/q04');await see('.round-head','Move 1 of 5');assert.equal(await p.locator('#xp').textContent(),'40 XP');
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
      const video=p.video();await ctx.close();
      if(film)execFileSync('ffmpeg',['-loglevel','error','-y','-i',await video.path(),'-vf','setpts=1.5*PTS','-an','-c:v','libx264','-crf','25','-pix_fmt','yuv420p','-movflags','+faststart',path.join(__dirname,'mistbell.mp4')]);
      console.log('PASS '+viewport.width+'px · real town entry, all floors, wrong bell/envelope, both protocol views, restored open receipt, both cloud limits, exported traces, one reward and onward harbor lesson.');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
