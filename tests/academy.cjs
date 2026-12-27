const fs=require('node:fs');
const assert=require('node:assert/strict');
const {Window}=require('happy-dom');
const read=f=>fs.readFileSync('dist/'+f,'utf8');
const book=['start','memory','tools','serving','eval','plan'];
const courses=book.filter(id=>fs.existsSync('dist/island-'+id+'.html'));
if(!process.env.PARTIAL)assert.equal(courses.length,6);
let count=0;
for(const id of courses)for(const w of [390,1440]){
 const win=new Window({width:w,height:w===390?844:900,url:'https://miko.test/island-'+id+'.html',
 settings:{disableJavaScriptFileLoading:true,disableJavaScriptEvaluation:true,disableCSSFileLoading:true,
 disableComputedStyleRendering:true,disableIframePageLoading:true}});
 const original=win.localStorage,d=win.document;
 const q=x=>d.querySelector(x),all=x=>[...d.querySelectorAll(x)];
 d.documentElement.innerHTML=read('island-'+id+'.html').replace(/<!doctype html>|<\/?html.*?>/gi,'');
 const data=JSON.parse(q('#course-data').textContent);
 assert.deepEqual(data,JSON.parse(fs.readFileSync('src/courses/'+id+'.json','utf8')));
 assert.equal(data.levels.length,6);
 const errors=[];
 win.addEventListener('error',e=>errors.push(e.error?.stack||e.message));
 const scripts=all('script[src]').map(el=>read(el.getAttribute('src').split('?')[0]));
 win.eval(scripts.join('\n;\n'));
 function click(x){
   const el=q(x);assert(el,id+' '+x+' at '+win.location.href);
   el.click();
   if(errors.length)throw Error(String(errors[0]));
 }
 const go=(action,n)=>click('[data-va="'+action+'"]'+(n===undefined?'':'[data-n="'+n+'"]'));
 assert.equal(all('.va-route').length,6);assert.equal(q('dialog'),null);
 click('.va-primary');
 for(const [i,l] of data.levels.entries()){
   assert.equal(q('#heading').textContent,l.zh,id+':'+i);
   {
     assert.equal(all('.va-net button').length,6);
     for(let j=0;j<6;j++){
       go('part',j);assert(q('.va-sketch .va-event p').textContent);
       assert.equal(q('.va-net [aria-pressed=true]').dataset.n,String(j));
     }
   }
   for(const [r,[,steps]] of l.tech.runs.entries()){
     go('route',r);
     for(const [at,[node,,trace]] of steps.entries()){
       if(at)go('next');
       assert.equal(q('.tx-info code').textContent,trace);
       assert.equal(q('.va-net [aria-pressed=true]').dataset.n,String(node));
     }
     go('previous');go('seek',0);
     go('detail');assert(q('.tx-info dt'));go('resume');
   }
   if(id==='memory'&&i===0){
     const ml=(key,k=0)=>click('[data-ml="'+key+'"][data-k="'+k+'"]');
     const jump=name=>click('[href="#course/1/'+name+'"]');
     jump('memory');ml('mode',2);assert(q('.ml-intro').textContent.includes('正确沿用'));
     jump('architecture');assert.equal(all('.ml-node').length,16);
     for(let n=0;n<16;n++){ml('component',n);assert(q('.ml-inspect').textContent.includes('少了它'))}
     for(let j=0;j<5;j++){ml('route',j);const steps=all('.ml-ticks button').length;
       for(let k=0;k<steps;k++){ml('seek',k);assert(q('.ml-current'))}
     }
     jump('types');ml('kind',5);ml('axis',2);assert(q('.ml-matrix').textContent.includes('再次可见'));
     jump('retrieve');ml('guard',0);assert(q('.ml-table + .ml-note').textContent.includes('用错例外'));
     ml('guard',1);ml('day',0);ml('known',0);assert(q('.ml-table + .ml-note').textContent.includes('当时'));
     jump('dream');ml('gap',1);ml('phase',5);ml('merge',2);assert(q('.ml-note.good'));
     jump('evolve');ml('policy',2);ml('test');ml('adopt');assert(q('.ml-live').textContent.includes('按条件'));
     ml('rollback');jump('research');ml('study',2);ml('trial',2);assert(q('.ml-bar').textContent.includes('0.481'));
     jump('challenge');for(const correct of [1,0,2,1,2,0]){ml('answer',correct);ml('advance')}
     assert(q('.ml-win'));jump('types');jump('records');go('knowledge',1);go('layer',4);
     assert(q('.tx-stack button[aria-pressed=true]').textContent.includes('下次召回'));
     jump('dream');jump('wiki');go('route',1);go('next');go('system',2);
     assert(q('.tx-choice').textContent.includes('Nightly Dreaming'));
     click('.va-tabs a');
   }
   assert.equal(l.history.length,3);assert(l.cases.length>=2);
   assert(l.flow.length>=4 && l.flow.length<=5);
   assert.equal(l.quiz.length,2);assert.equal(l.lab.choices.length,3);
   for(let j=0;j<3;j++){go('age',j);assert(q('.va-years + .va-event').textContent.includes(l.history[j][1]));}
   for(const a of all('article a.va-source'))assert.match(a.href,/^https:\/\//);
   click('.va-end .va-primary');
   for(const [j,row] of l.flow.entries()){
     go('node',j);assert.equal(q('.va-readout code').textContent,row[2]);
   }
   if(id==='start'&&i===0)for(let j=0;j<5;j++){go('framework',j);assert(q('.va-miniflow').children.length>4);}
   assert(q('.msl-root'));
   const sim=q('.msl-root');
   click('.va-controls button:last-child');
   assert.equal(q('.va-readout code').textContent,l.flow[0][2]);
   click('.va-controls button:last-child');
   assert.equal(q('.va-readout code').textContent,l.flow[1][2]);
   assert.equal(q('.msl-root'),sim);
   if(id==='tools'&&i===5){
     const choose=(key,n)=>click('[data-msl-key="'+key+'"][data-msl-option="'+n+'"]');
     choose('expired',1);choose('lost',1);click('[data-msl-do="reuse"]');
     choose('expired',0);choose('lost',0);click('[data-msl-do="reuse"]');
     const ledger=q('.msl-board').textContent;
     assert.equal(ledger.match(/T43/g).length,2);
     assert(ledger.includes('36 贝壳'));
     click('[data-msl-do="reset"]');
   }
   for(const el of all('.va-simulator input[type=range]')){
     el.value=el.max;el.dispatchEvent(new win.Event('input',{bubbles:true}));
   }
   assert(!/undefined|NaN|Infinity/.test(q('.va-simulator').textContent));
   click('.va-end .va-primary');
   const [dest,number,question,title]=l.bridge;
   assert(book.includes(dest)&&dest!==id);
   const other=JSON.parse(fs.readFileSync('src/courses/'+dest+'.json'));
   assert.equal(other.levels[number-1].zh,title);
   assert(q('.va-bridge').textContent.includes(question));
   assert.equal(q('.va-bridge').getAttribute('href'),'island-'+dest+'.html#course/'+number);
   const [task,program,choices,right,why]=l.snippet;
   assert(task&&why&&choices.length===3);
   assert.equal(program.split('___').length,2);
   go('snippet',(right+1)%3);assert(!q('.va-code-note .va-good'));
   go('snippet',right);assert(q('.va-code-note .va-good'));
   assert.equal(q('.va-code pre').textContent,program.replace('___',choices[right]));
   go('sort',1);assert(q('.va-hint').textContent.includes('线索'));
   for(const j of l.flow.keys())go('sort',j);
   assert(q('.va-hint').textContent.includes('✓'));
   click('.va-end .va-primary');
   for(const answer of [l.lab.answer,...l.quiz.map(x=>x[2])]){
     assert(Number.isInteger(answer)&&answer>=0&&answer<=2);
     const positions=()=>all('.va-answers button').map(btn=>+btn.dataset.n);
     const order=positions();
     assert.deepEqual([...order].sort(),[0,1,2]);
     go('choose',(answer+1)%3);
     assert.deepEqual(positions(),order);assert(q('.va-wrong'));assert(!q('[data-va=proceed]'));
     go('choose',answer);assert(q('.va-good'));go('proceed');
   }
   if(i===5){
     assert(!q('.va-victory'));go('submit');assert(q('.va-eval p'));
     if(w===390){
       q('[data-entry]').value='33';go('branch');
       assert(q('[data-va="branch"]').textContent.includes('确认'));
       assert.equal(q('[data-entry]').value,'33');go('branch');
       assert.equal(q('[data-entry]').value,'');
     }
     const correct={
       start:[[0,1,'R38'],[0,1,'R39']],memory:[[75,1,50],[50,0,50]],tools:[[2,3,27],[2,4,36]],
       serving:[[60,30,60,150],[70,30,60,160]],eval:[[18,'B',1],[18,'C',1]],plan:[['BD',6,5,2],['BC',8,6,2]]
     }[id][+(w===390)];
     all('[data-entry]').forEach((el,j)=>el.value=String(correct[j]));
     go('submit');
   }
   assert(q('.va-victory'));
   assert(q('#score').textContent.startsWith((i+1)+'/ 6'));
   assert.equal(all('.va-compact .va-done').length,i+1);
   assert.equal(q('[data-home]').getAttribute('href'),'islands.html');
   if(i<5)click('.va-victory .va-primary');
   count++;
 }
 assert(q('.va-victory').textContent.includes('全关通过'));
 click('.va-victory [href="#dock"]');
 assert.equal(all('.va-done').length,6);
 click('button[data-answer="0"]');
 assert(q('#feedback').textContent.length>0);
 click('[data-open="routes"]');
 assert.equal(all('.lesson-directory a').length,36);
 click('[data-open="search"]');
 q('input').value='Agent Loop';
 q('input').dispatchEvent(new win.Event('input',{bubbles:true}));
 assert(q('#course-matches a').textContent.includes('智能体循环'));
 click('[data-open="log"]');assert(q('.va-log').textContent.includes('6/6'));
 click('.va-log');click('[data-open^="list-"]');
 assert(all('#results a').length>0);
 assert.equal(original.length,0);
 assert.deepEqual(errors,[]);
 win.close();
 console.log('PASS',id,w);
}
console.log(count,'level runs complete');
