// Responsive layout checks and automated accessibility tests for key journeys.
// Run after build.py. No fixtures or network resources outside the local site.
const {run}=require('./runtime.cjs');
const assert=require('node:assert/strict');
const sizes='320x568 360x740 390x844 412x910 520x700 640x360 720x432 720x920 768x1024 820x1080 844x390 970x750 1024x768 1100x720 1200x940 1280x800 1366x768 1440x900 1920x1080 2560x1440'
  .split(' ').map(key=>key.split('x').map(Number));
const pages=['islands.html','#first','#help','#placement','#routes','#routes/expert','#system/3',
  '#history/19','#history/memory-4','#seminar','#research/1','#research/4','#research/5','#research/6','#benchmark','#benchmark/all',
  '#recall/zero/draw','#recall/expert/apply','#glossary','#workshop/plan','#workshop/eval','#project',
  ...'context skills sandbox computer evidence privacy training capacity reason a2a injection ablation'.split(' ').map(k=>'#lab/'+k),
  '#search','island-start.html','island-start.html#course/1','island-start.html#course/1/insight',
  'island-eval.html#course/6/insight','island-memory.html#course/1/architecture','island-memory.html#course/1/dream',
  'island-serving.html#course/4'];
function checkView() {
  const find=s=>document.querySelector(s);
  const all=s=>[...document.querySelectorAll(s)];
  const visible=e=>e&&e.checkVisibility()&&e.clientWidth>0;
  const problems=new Set();
  const info=e=>e.tagName+' '+e.className.toString().slice(0,42)+' '+e.textContent.trim().slice(0,18);
  const bounds=(el,hit)=>{
    if(!visible(el))return;
    const box=el.getBoundingClientRect();
    if(box.left< -1||box.right>innerWidth+1)problems.add('Offscreen '+info(el));
    // Island targets, architecture arrow tips and the night loop's arrows extend
    // outside the buttons. Check actual text boxes there, not generated ::before.
    if(el.matches('a.port,button.vl-unit,.ml-nchain button')){
      for(const label of el.querySelectorAll('span,b,small,strong')){
        if(label.childElementCount||!visible(label)||label.getAttribute('aria-hidden')==='true')continue;
        if(label.scrollWidth>label.clientWidth+3)problems.add('Label overflow '+info(label));
      }
    } else if(el.scrollWidth>el.clientWidth+3&&el.matches('a,button,h1,article')){
      problems.add('Text overflow '+info(el)+' ('+el.scrollWidth+' vs '+el.clientWidth+')');
    }
    if(hit&&box.top>0&&box.bottom<innerHeight){
      const target=document.elementFromPoint((box.left+box.right)/2,(box.top+box.bottom)/2);
      if(!target||!el.contains(target))problems.add('Not clickable '+info(el));
    }
  };
  if(document.documentElement.scrollWidth>innerWidth+1)problems.add('Document overflow');
  const [logo,nav,utility]=['.brand','header nav','header .utilities'].map(s=>find(s).getBoundingClientRect());
  if(nav.y<logo.bottom&&nav.bottom>logo.top){
    if(logo.right>nav.left+1)problems.add('Logo / nav overlap');
    if(nav.right>utility.left+1)problems.add('Nav / utility overlap');
  }
  if(logo.right>utility.left+1)problems.add('Logo / utility overlap');
  for(const el of all('header a,header button,#ports a,#ports button,#crew,.ship,.compass,.v-welcome a,.v-campus'))bounds(el,true);
  for(const el of all('article,article button,article a,article h1,article h2,article table,.vl-tabwrap'))bounds(el,false);
  return [...problems];
}
async function verify(browser,base){
  const page=await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN',reducedMotion:'reduce'});
  const issues=[],runtime=[];
  page.on('pageerror',e=>runtime.push(e.message));
  page.on('response',r=>{if(r.status()>=400)runtime.push(r.url()+' '+r.status());});
  await page.route('**/*',async r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const cases=process.argv.length>2?process.argv.slice(2):pages;
  let layouts=0,scans=0;
  for(const slug of cases){
    const anchor=slug==='#benchmark/all'?'#benchmark':slug;
    await page.goto(base+(anchor.startsWith('#')?'islands.html':'')+anchor);
    await page.waitForSelector('body.v-enabled');
    await page.evaluate(()=>document.fonts.ready);
    if(slug==='#benchmark/all'){
      await page.locator('[data-vb-all]').click();
      await page.locator('[data-vb-group="0"]').click();
      await page.locator('.vb-audit details').evaluate(e=>e.open=true);
    }
    if(slug==='#research/6'||slug==='island-eval.html#course/6/insight'){
      await page.locator('.vr-bound').evaluate(e=>e.open=true);
    }
    if(slug.startsWith('#workshop/'))await page.locator('.vw-source').evaluate(e=>e.open=true);
    await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      await page.evaluate(async()=>{await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);});
      const problems=await page.evaluate(checkView);
      layouts++;
      if(width===1440||width===390){
        const a11y=await page.evaluate(async()=>{
          const result=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},resultTypes:['violations']});
          return result.violations.map(v=>v.id+' '+v.nodes.slice(0,3).map(n=>n.target.join(' ')+' '+n.failureSummary.slice(0,230)).join(', '));
        });
        scans++;
        problems.push(...a11y);
      }
      if(problems.length){
        issues.push([slug,width,height,problems]);
        console.error(slug,width,height,JSON.stringify(problems));
      }
    }
    console.log(slug,'done',layouts,'layouts',scans,'axe scans');
  }
  assert.deepEqual(runtime,[]);
  assert.equal(issues.length,0,'Review the layout and axe findings above');
  console.log('PASS '+layouts+' layouts / '+scans+' axe scans at mobile and desktop widths');
  await page.close();
}
run(verify).catch(e=>{console.error(e);process.exit(1);});
