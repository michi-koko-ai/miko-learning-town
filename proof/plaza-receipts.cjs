const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const {execFileSync} = require('node:child_process');
const base = process.env.TOWN_URL || 'http://127.0.0.1:8316/';
const capture = !process.argv.includes('--live');

(async () => {
  const browser = await chromium.launch();
  try {
    for (const phone of [false,true]) {
      const viewport = phone ? {width:375,height:812} : {width:1120,height:820};
      const dir = fs.mkdtempSync(path.join(os.tmpdir(),'miko-receipts-'));
      const film = capture && !phone;
      const ctx = await browser.newContext({viewport,reducedMotion:'reduce',hasTouch:phone,isMobile:phone,
        ...(film ? {recordVideo:{dir,size:viewport}} : {})});
      const p = await ctx.newPage(), errors = [];
      p.setDefaultTimeout(12000);
      p.on('pageerror', e => errors.push(e.message));
      p.on('response', r => {if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.status()+' '+r.url());});
      const hit = async s => {
        const b = p.locator(s).first();
        if (phone) await b.tap();
        else {await b.focus(); await p.keyboard.press('Enter');}
      };
      const spot = id => hit('[data-spot="'+id+'"]');
      const act = (id,val) => hit('[data-act="'+id+'"]'+(val===undefined?'':'[data-value="'+val+'"]'));
      const receipt = id => hit('[data-receipt="'+id+'"]');
      const visit = s => p.goto(new URL(s,base).href);
      const stored = room => p.evaluate(room => JSON.parse(localStorage.getItem('miko-plaza-receipt-v1/'+room)), room);
      const snapshot = async (label,selector) => {
        if (!capture) return;
        await p.locator(selector).first().scrollIntoViewIfNeeded();
        await p.screenshot({path:path.join(__dirname,'plaza-receipt-'+(phone?'phone-':'')+label+'.jpg'),quality:85});
        if (film) await p.waitForTimeout(2200);
      };
      const fillings = ['Honey','Berry','Plum'];
      const needs = [[0,1],[1,2],[0,2,3]];
      await visit('');
      await p.locator('#slip-ferry').waitFor();
      for (const [id,outcome] of [['blank','blank'],['signed','signed'],['ferry','ferry']]) {
        await p.locator('label[for=slip-'+id+']').click();
        for (const type of ['ferry','blank','signed'])
          assert.equal(await p.locator('#'+type+'-result').isVisible(),type===outcome);
        if (id==='signed') await snapshot('opening','.arrival-trace');
      }
      async function bake(filling) {
        await spot('oven'); await act('fill',filling); await act('heat'); await act('heat'); await act('lift'); await spot('guest');
      }
      for (const room of ['bakery','tea','post']) {
        const arrival = room === 'bakery' ? '?study=route-01&street=playhouse.html%23bakery' : '';
        await visit('playhouse.html'+arrival+'#'+room);
        await p.locator('.learn-goal').waitFor();
        assert.match(await p.locator('.lesson-purpose').innerText(),/Problem/);
        assert.equal(await p.locator('#receipt-desk').isVisible(),false);
        for (let shift=0;shift<(phone?1:3);shift++) {
          if (shift) await act('again');
          if (room === 'bakery') {
            if (!shift) {
              await snapshot('bakery','#scene');
              await spot('ticket');
              if (film) await p.waitForTimeout(1100);
              await bake('Plum');
              assert.match(await p.locator('#talk').innerText(),/returned/);
              if (film) await p.waitForTimeout(1400);
            } else await spot('ticket');
            await bake(fillings[shift]);
          } else if (room === 'tea') {
            await spot('guestnote'); await spot('shelf');
            if (!shift) {await act('pack',3); await act('pack',3);}
            for (const i of needs[shift]) await act('pack',i);
            await spot('serve');
          } else {
            if (shift===2) {await spot('east'); assert.match(await p.locator('#talk').innerText(),/no address/);}
            await spot('west');
            if (shift===2) {await act('beat'); await act('beat');}
            await spot('east');
            for (let i=0;i<[3,4,2][shift];i++) await act('beat');
            await spot('desk');
          }
          await p.locator('#receipt-sheet legend').first().waitFor();
          let record = await stored(room);
          assert.equal(record.shift,shift);
          assert.equal(record.events.at(-1).kind,'accepted');
          assert.equal(new Set(record.events.map(e=>e.step)).size,record.events.length);
          assert.ok(record.events.every((e,i,list)=>i===0 || e.step>list[i-1].step));
          assert.equal(await p.locator('.receipt-flow li').count(),3);
          if (room==='bakery' && !shift) assert.ok(record.events.some(e=>e.kind==='returned'));
          if (room==='post') assert.deepEqual(record.events.filter(e=>e.kind.startsWith('arrival-')).map(e=>e.kind).sort(),['arrival-0','arrival-1']);
          const wrong = {bakery:'ticket',tea:'request',post:'dispatch-1'}[room];
          const correct = {bakery:'accepted',tea:'pack-'+needs[shift].at(-1),post:'arrival-1'}[room];
          if (film && !shift) await p.waitForTimeout(1600);
          await receipt(wrong);
          assert.equal(await p.locator('.receipt-lab').isVisible(),false);
          await receipt(correct);
          assert.equal(await p.locator('.receipt-lab').isVisible(),true);
          const passes = room==='tea';
          await receipt((passes?'open':'accept')+'0');
          assert.match(await p.locator('[data-test="0"] output').innerText(),/Try again/);
          if (film && !shift) await p.waitForTimeout(1500);
          await receipt((passes?'accept':'open')+'0');
          await receipt((passes?'open':'accept')+'1');
          await p.locator('.receipt-badge').waitFor();
          if (film && !shift) await p.waitForTimeout(1800);
          const evidence = await stored(room);
          assert.deepEqual(evidence.solved,['clue','change0','change1']);
          assert.deepEqual(evidence.end,record.end);
          const counts = await p.evaluate(()=>JSON.parse(localStorage.getItem('miko-playhouse-v1')).counts);
          assert.equal(counts[room],shift+1);
          if (!shift) {
            await snapshot(room+'-case','.receipt-flow');
            if (room==='bakery') {
              const done = p.waitForEvent('download');
              await receipt('export'); const file=await done;
              const target=path.join(dir,file.suggestedFilename()); await file.saveAs(target);
              assert.deepEqual(JSON.parse(fs.readFileSync(target)),evidence);
              const next = await p.locator('#plaza-next-study').getAttribute('href');
              assert.equal(new URL(next,base).hash,'#play/q03');
              assert.equal(new URL(next,base).searchParams.get('street'),'index.html#play/q03');
            } else assert.equal(await p.locator('#plaza-next-study').count(),0);
          }
          assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        }
        if (room==='bakery') {
          await hit('#plaza-next-study');
          await p.locator('.learn-goal').waitFor();
          assert.equal(new URL(p.url()).hash,'#play/q03');
          await visit('playhouse.html#bakery');
        } else await p.reload();
        await hit('#receipt-desk > summary');
        await p.locator('.receipt-badge').waitFor();
      }
      assert.deepEqual(errors,[]);
      const video=p.video(); await ctx.close();
      if (film) execFileSync('ffmpeg',['-loglevel','error','-y','-i',await video.path(),'-an','-c:v','libx264','-crf','26','-pix_fmt','yuv420p','-movflags','+faststart',path.join(__dirname,'plaza-receipts.mp4')]);
      console.log('PASS '+viewport.width+'px · '+(phone?3:9)+' physical shifts, actual evidence, wrong clues and predictions, experiments, stamp counts, JSON export, keyboard/touch, saved reviews, bakery curriculum handoff and runtime errors checked.');
    }
    const ctx = await browser.newContext({reducedMotion:'reduce'}), p = await ctx.newPage();
    const url = new URL('playhouse.html#bakery',base).href;
    await p.goto(url);
    await p.evaluate(()=>{
      localStorage.setItem('miko-playhouse-v1',JSON.stringify({counts:{bakery:1},guide:'Koko',sound:false}));
      localStorage.setItem('miko-plaza-receipt-v1/bakery','{"version":1,"events":[]}');
    });
    await p.reload();
    assert.equal(await p.locator('#receipt-desk').isVisible(),false);
    await p.locator('[data-spot=ticket]').click();
    assert.match(await p.locator('#talk').innerText(),/berry/);
    await p.locator('[data-spot=oven]').click();
    for(let i=0;i<29;i++) await p.locator('[data-act=fill][data-value=Berry]').click();
    await p.locator('[data-act=heat]').click(); await p.locator('[data-act=heat]').click();
    await p.locator('[data-act=lift]').click(); await p.locator('[data-spot=guest]').click();
    const long=await p.evaluate(()=>JSON.parse(localStorage.getItem('miko-plaza-receipt-v1/bakery')));
    assert.ok(long.totalEvents>long.events.length && long.events[0].kind==='ticket');
    await p.locator('[data-receipt=accepted]').click();
    const stale = await ctx.newPage(); await stale.goto(url);
    await stale.locator('#receipt-desk > summary').click();
    await p.locator('[data-act=again]').click();
    await p.locator('[data-spot=ticket]').click(); await p.locator('[data-spot=oven]').click();
    await p.locator('[data-act=fill][data-value=Plum]').click();
    await p.locator('[data-act=heat]').click(); await p.locator('[data-act=heat]').click();
    await p.locator('[data-act=lift]').click(); await p.locator('[data-spot=guest]').click();
    await stale.locator('[data-receipt=open0]').click();
    const latest=await stale.evaluate(()=>JSON.parse(localStorage.getItem('miko-plaza-receipt-v1/bakery')));
    assert.equal(latest.shift,2); assert.notEqual(latest.id,long.id); assert.deepEqual(latest.solved,[]);
    assert.match(await stale.locator('#receipt-sheet .case-label').innerText(),/Nori/);
    await ctx.close();
    console.log('PASS old passport, damaged receipt, long shift witness retention and stale two-tab review protection.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
