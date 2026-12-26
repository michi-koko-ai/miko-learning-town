const assert = require('node:assert/strict');
const {Window}=require('happy-dom');
const fs = require('node:fs');

const read=p=>fs.readFileSync(p,'utf8');
const {lamp,read:attend,softmax,cacheMiB,rotate,dot}=require('../src/attention/model.js');
const close=(a,b)=>assert(Math.abs(a-b)<1e-10);
for(const red of [false,true]){
  const {Q,K,V}=lamp(red);
  for(let i=0;i<Q.length;i++){
    const row=attend(Q[i],K,V,j=>j<=i);
    close(row.weights.reduce((a,b)=>a+b,0),1);
    assert(row.weights.slice(i+1).every(x=>x===0));
    assert.deepEqual(row.out,attend(Q[i],K.slice(0,i+1),V.slice(0,i+1)).out);
  }
  const z=attend(Q[3],K,V);
  close(z.out[+red],1/(1+3*Math.exp(-4/Math.SQRT2)));
  close(z.out[1-(+red)],0);
}
assert.deepEqual([8,2,1].map(h=>cacheMiB(8192,h)),[1024,256,128]);
close(dot(rotate([1,0],5),rotate([1,0],7)),Math.cos(2));
assert.deepEqual(softmax([1000,1000,-Infinity]),[.5,.5,0]);
function setup(html,portrait,storage,parent){
  const win=new Window({
    width:portrait?390:1400,height:portrait?844:900,url:'about:srcdoc',
    settings:{disableJavaScriptFileLoading:true,disableJavaScriptEvaluation:true,
      disableCSSFileLoading:true,disableComputedStyleRendering:true,disableIframePageLoading:true}
  });
  const {document,Event,location}=win;
  document.documentElement.innerHTML=html.replace(/<!doctype html>|<\/?html.*?>/gi,'');
  const q=s=>document.querySelector(s);
  const handlers={};
  if(parent)Object.defineProperty(win,'parent',{value:parent});
  if(storage)Object.defineProperty(win,'localStorage',{configurable:true,value:storage});
  const on=win.addEventListener.bind(win);
  win.addEventListener=(k,f,...args)=>{handlers[k]=f;on(k,f,...args)};
  const run=code=>win.eval(code);
  const batch=[];
  for(const el of document.querySelectorAll('script:not([type])')){
    const file=el.getAttribute('src')?.split('?')[0];
    if(file==='course-ticket.js')continue;
    if (file==='town-catalog.js')continue;
    batch.push(file==='islands.js'?read('dist/town-catalog.js')+'\n;'+read('dist/islands.js'):
      file?read('dist/'+file):el.textContent);
  }
  run(batch.join('\n;'));
  return {q,document,Event,location,handlers,run,win};
}
function test(offline,portrait){
  const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
  const page=setup(read(offline?'Miko-Islands.html':'dist/islands.html'),portrait,storage);
  const {q,location}=page;
  assert.equal(page.document.querySelectorAll('.port').length,6);

  const expected=portrait?'76%':'83%';
  assert(q('.port[data-open=serving]').getAttribute('style').includes('--x:'+expected));
  if(offline){
    q('.port[data-open=start]').click();
    q('a.depart').click();
    assert(q('iframe').srcdoc.includes('data-initial-quest="play/q01"'));
    q('[data-home]').click();
  }
  const isle=()=>q('.port[data-open=serving]').click();
  const home=()=>q('[data-home]').click();
  isle();
  assert.equal(location.hash,'#serving');
  assert.equal(q('a.lamp-entry').getAttribute('href'),'#play/attention.html');
  assert(q('[data-game="index.html#play/q21"]'));
  q('a.lamp-entry').click();
  const frame=q('iframe');
  assert(frame && !q('dialog'));
  const html=offline?frame.srcdoc:read('dist/'+frame.getAttribute('src'));
  if(offline){
    assert(!html.includes('assets/voyagers.webp'));
    assert(!html.includes('src="course-ticket.js"'));
    assert(html.includes('data:image/webp;base64,'));
  }
  const parent={MikoPassport:page.win.MikoPassport,postMessage:data=>page.handlers.message({data,source:frame.contentWindow})};
  const lesson=setup(html,portrait,storage,parent);
  const l=lesson.q;
  const pick=(k,n)=>l('[data-key="'+k+'"][data-val="'+n+'"]').click();
  const go=i=>{
    if(portrait){
      const select=l('#jump');
      Object.defineProperty(select,'value',{value:String(i),configurable:true});
      select.dispatchEvent(new lesson.Event('change',{bubbles:true}));
    }else l('#rail [data-step="'+i+'"]').click();
  };
  assert(l('#intro h1').textContent.includes('灯塔'));
  assert(l('#lab').textContent.includes('84.9%'));
  pick('red',1);assert(l('#lab').textContent.includes('红色'));pick('red',0);
  const answers=[1,0,1,2,0,1,2,0,1,2,0,1];
  const testState=()=>assert(!/undefined|NaN|Infinity/.test(l('#lab').textContent));
  for(let i=1;i<=12;i++){
    go(i);testState();
    assert(l('#lab svg, #lab table, #lab .flow, #lab .bar'));
    for(const b of lesson.document.querySelectorAll('#lab [data-key]')){
      pick(b.dataset.key,b.dataset.val);testState();
    }
    for(const el of lesson.document.querySelectorAll('#lab input')){
      for(const v of ['min','max']){
        el.value=el.getAttribute(v);el.dispatchEvent(new lesson.Event('input',{bubbles:true}));
        testState();assert(el.parentNode.textContent.includes(el.value));
      }
    }
    const correct=answers[i-1];
    l('[data-option="'+(correct?0:1)+'"]').click();assert(l('.wrong'));
    l('[data-option="'+correct+'"]').click();assert(l('.correct'));
  }
  go(13);
  pick('fix',1);pick('guard',2);pick('groups',2);
  assert(l('#progress').textContent.includes('12 / 13'));
  pick('groups',1);
  assert(l('#progress').textContent.includes('已获得'));
  assert(setup(html,portrait,storage,parent).q('#progress').textContent.includes('已获得'));
  l('#isle').click();
  assert.equal(location.hash,'#serving');assert(q('.lamp-entry').textContent.includes('已通关'));
  home();assert.equal(location.hash,'#map');assert(!q('iframe'));
  q('[data-open=search]').click();
  // Linkedom does not default select.value to the first option like browsers do.
  for (const el of page.document.querySelectorAll('article select')){
    if(el.value===undefined) Object.defineProperty(el,'value',{value:el.querySelector('option').getAttribute('value')});
  }
  q('article input').dispatchEvent(new page.Event('input',{bubbles:true}));
  assert.equal(page.document.querySelectorAll('#results a').length,387);
  for(const term of ['QKV','交叉注意力','RoPE','KV Cache','self attention']){
    const input=q('article input');input.value=term;
    input.dispatchEvent(new page.Event('input',{bubbles:true}));
    assert(q('#results [data-game="attention.html"]'),term);
  }
  q('#results [data-game="attention.html"]').click();
  assert(q('iframe'));home();
  assert.equal(location.hash,'#map');assert(!q('iframe'));
  lesson.win.close();page.win.close();
  console.log(offline?'Portable':'Hosted',portrait?'portrait':'landscape','OK');
}
for(const offline of [true,false])for(const portrait of [true,false])test(offline,portrait);
