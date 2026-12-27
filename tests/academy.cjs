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
   assert.equal(l.history.length,3);assert(l.cases.length>=2);
   assert(l.flow.length>=4 && l.flow.length<=5);
   assert.equal(l.quiz.length,2);assert.equal(l.lab.choices.length,3);
   for(let j=0;j<3;j++){go('age',j);assert(q('.va-event').textContent.includes(l.history[j][1]));}
   for(const a of all('article a.va-source'))assert.match(a.href,/^https:\/\//);
   click('.va-end .va-primary');
   for(const [j,row] of l.flow.entries()){
     go('node',j);assert.equal(q('.va-readout code').textContent,row[2]);
   }
   if(id==='start'&&i===0)for(let j=0;j<5;j++){go('framework',j);assert(q('.va-miniflow').children.length>4);}
   assert(q('.msl-root'));
   for(const el of all('.va-simulator input[type=range]')){
     el.value=el.max;el.dispatchEvent(new win.Event('input',{bubbles:true}));
   }
   assert(!/undefined|NaN|Infinity/.test(q('.va-simulator').textContent));
   click('.va-end .va-primary');
   go('sort',1);assert(q('.va-hint').textContent.includes('线索'));
   for(const j of l.flow.keys())go('sort',j);
   assert(q('.va-hint').textContent.includes('✓'));
   click('.va-end .va-primary');
   for(const answer of [l.lab.answer,...l.quiz.map(x=>x[2])]){
     assert(Number.isInteger(answer)&&answer>=0&&answer<=2);
     go('choose',(answer+1)%3);assert(q('.va-wrong'));assert(!q('[data-va=proceed]'));
     go('choose',answer);assert(q('.va-good'));go('proceed');
   }
   if(i===5){
     assert(!q('.va-victory'));go('submit');assert(q('.va-eval p'));
     if(w===390)go('branch');
     const correct={
       start:[[0,1,'R38'],[0,1,'R39']],memory:[[75,1,50],[50,0,50]],tools:[[2,3,27],[2,4,36]],
       serving:[[60,30,60,150],[70,30,60,160]],eval:[[18,'B',1],[18,'C',1]],plan:[['BD',6,5,2],['BC',8,6,2]]
     }[id][+(w===390)];
     all('[data-entry]').forEach((el,j)=>el.value=String(correct[j]));
     go('submit');
   }
   assert(q('.va-victory'));assert.equal(all('.va-compact .va-done').length,i+1);
   assert.equal(q('[data-home]').getAttribute('href'),'islands.html');
   if(i<5)click('.va-victory .va-primary');
   count++;
 }
 assert(q('.va-victory').textContent.includes('全关通过'));
 click('.va-victory [href="#dock"]');
 assert.equal(all('.va-done').length,6);
 click('[data-open="log"]');assert(q('.va-log').textContent.includes('6/6'));
 click('.va-log');click('[data-open^="list-"]');
 assert(all('#results a').length>0);
 assert.equal(original.length,0);
 assert.deepEqual(errors,[]);
 win.close();
 console.log('PASS',id,w);
}
console.log(count,'level runs complete');
