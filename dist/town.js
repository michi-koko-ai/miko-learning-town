'use strict';
(() => {
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const shortNames=['School','Workshop','Library','Orchard','Observatory','Cloud Works'];
const data = JSON.parse($('#learning-data').textContent);
const exampleFor = key => window.MikoFlow.html(data.examples?.[key]);
const inQuestExample = key => '<details class="example-fold" open><summary>Worked example &amp; visual flow</summary>'+exampleFor(key)+'<button class="example-back">Back to the move</button></details>';
document.addEventListener('click',event=>{
 if(event.target.closest('.example-jump')){
   const panel=document.querySelector('#game-dialog .example-fold');if(panel){panel.open=true;panel.querySelector('summary').focus();panel.scrollIntoView({block:'nearest'});}
 }
 if(event.target.closest('.example-back')){const target=document.querySelector('#game-dialog .option:not(:disabled),#game-dialog .tile:not(:disabled),#game-dialog #dial,#game-dialog #fresh,#game-dialog #next-round');target?.focus();}
});
const districts = [
 {name:'Pawprint School',level:'Beginner',topic:'Agent foundations',x:27,y:41,buildingY:30,icon:'flag',color:'#ffcf84'},
 {name:'Tool Workshop',level:'Beginner',topic:'Tool use & permissions',x:23,y:74,buildingY:61,icon:'wrench',color:'#f4a779'},
 {name:'Memory Library',level:'Intermediate',topic:'Retrieval & context',x:53,y:30,buildingY:19,icon:'book',color:'#8bccff'},
 {name:'Orchard Station',level:'Intermediate',topic:'Planning & orchestration',x:52,y:75,buildingY:63,icon:'leaf',color:'#9bdba4'},
 {name:'Lantern Observatory',level:'Advanced',topic:'Evaluation & reliability',x:78,y:41,buildingY:28,icon:'star',color:'#d6b5fa'},
 {name:'Cloud Works',level:'Expert',topic:'Inference & scaling',x:78,y:75,buildingY:62,icon:'gear',color:'#94dce5'}
];
const festival={id:'festival',title:'The Lantern Festival',district:5,concept:'Expert capstone',story:'The town is serving stale timetables, one booking has two seats, and eight passengers arrive every tick. Tune the three systems before the lanterns light.',takeaway:'Filter evidence before ranking, deduplicate at the ticket office, and budget for the time it takes a new engine to start.',source:{title:'Google SRE on service objectives',url:'https://sre.google/workbook/implementing-slos/'}};
const quests=[...data.quests,festival];
const findQuest = id => quests.find(q=>q.id===id);
const pixels={
 map:['11001100','10110111','10101001','10101001','10101001','11101101','00110011'],
 scroll:['01111110','11000011','01011010','01000010','01011010','01000010','11111110','01111100'],
 book:['11100111','10011001','10111011','10011001','10111011','10011001','11100111'],
 star:['0001000','0001000','1111111','0111110','0011100','0110110','0100010'],
 flag:['1100000','1111110','1111111','1111110','1100000','1100000','1100000','1111000'],
 compass:['00111100','01000010','10001101','10011001','10110001','10100001','01000010','00111100'],
 sun:['1001001','0101010','0011100','1111111','0011100','0101010','1001001'],
 pin:['0011100','0111110','1100011','1100011','0111110','0011100','0001000'],
 crystal:['001100','011110','111111','111111','011110','001100'],
 play:['110000','111000','111100','111110','111100','111000','110000'],
 spark:['0001000','0001000','0011100','1111111','0011100','0001000','0001000'],
 wrench:['0001101','0001101','0001111','0001100','0011000','0110000','1100000'],
 leaf:['0000111','0011111','0111101','1111011','1110110','1101100','1000000'],
 gear:['0010100','0111110','1110111','1100011','1110111','0111110','0010100'],
 sound:['00010010','00110001','11110101','11110101','11110101','00110001','00010010'],
 mute:['00010000','00110000','11110101','11110010','11110101','00110000','00010000'],
 check:['0000001','0000011','1000110','1101100','0111000','0010000']
};
const colors={star:'#ffd16b',crystal:'#a7e8d6',spark:'#c2a7ff',sun:'#ffd16b',flag:'#f9c26a',leaf:'#9bdba4'};
function icon(name,color){
 const rows=pixels[name]||pixels.spark;
 const path=rows.map((row,y)=>[...row].map((c,x)=>c==='1'?'M'+x+' '+y+'h1v1h-1z':'').join('')).join('');
 return '<svg aria-hidden="true" focusable="false" viewBox="0 0 '+Math.max(...rows.map(r=>r.length))+' '+rows.length+'"><path fill="'+(color||colors[name]||'currentColor')+'" d="'+path+'"/></svg>';
}
const glyph=(name,color)=>'<i aria-hidden="true">'+icon(name,color)+'</i>';
$$('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon);el.setAttribute('aria-hidden','true');});
const key='miko.learning-town.v1';
let storage=true;
let saved={done:[],steps:{},sound:false};
try{
 const raw=JSON.parse(localStorage.getItem(key)||'null');
 if(raw && typeof raw==='object'){
  saved.done=Array.isArray(raw.done)?[...new Set(raw.done.filter(id=>findQuest(id)))]:[];
  saved.steps={};
  for(const [id,n] of Object.entries(raw.steps||{})){const q=findQuest(id);if(q?.rounds&&Number.isInteger(n)&&n>0&&n<q.rounds.length)saved.steps[id]=n;}
  saved.sound=raw.sound===true;
 }
}catch{storage=false;}
function save(){try{localStorage.setItem(key,JSON.stringify(saved));}catch{storage=false;}if(!storage)$('#save-note').textContent='Progress lasts for this session';}
if(!storage)$('#save-note').textContent='Progress lasts for this session';
let audio;
function chime(high=false){
 if(!saved.sound)return;
 try{
  audio ||= new (window.AudioContext||window.webkitAudioContext)(); audio.resume().catch(()=>{});
  const now=audio.currentTime;
  (high?[523,659,784]:[523]).forEach((freq,index)=>{
   const oscillator=audio.createOscillator(),volume=audio.createGain(),start=now+index*.085;
   oscillator.type='triangle';oscillator.frequency.value=freq;volume.gain.setValueAtTime(.0001,start);
   volume.gain.exponentialRampToValueAtTime(.045,start+.012);volume.gain.exponentialRampToValueAtTime(.0001,start+.15);
   oscillator.connect(volume);volume.connect(audio.destination);oscillator.start(start);oscillator.stop(start+.16);
  });
 }catch{/* The game also works silently. */}
}
function soundButton(){const b=$('#sound');b.innerHTML=glyph(saved.sound?'sound':'mute');b.setAttribute('aria-pressed',String(saved.sound));b.setAttribute('aria-label',saved.sound?'Turn sound off':'Turn sound on');}
$('#sound').onclick=()=>{saved.sound=!saved.sound;save();soundButton();chime();};soundButton();
const done=id=>saved.done.includes(id);
const xp=()=>saved.done.reduce((total,id)=>total+(id==='festival'?100:40),0);
const getNext=()=>quests.find(q=>!done(q.id))||festival;
const byDistrict=i=>data.quests.filter(q=>q.district===i);
const art=(d,scale=380)=>'background-image:url(assets/town.webp);background-size:'+scale+'% auto;background-position:'+((d.x*scale/100-50)/(scale/100-1))+'% '+d.buildingY+'%';
let tab='map', active=null, selection=[], solved=false, currentRound=0, selectedDistrict=0, zoom=1, focusedMap=false;
const questPage=$('#game-dialog');
function showQuestPage(visible){
 questPage.hidden=!visible;
 $('#main').hidden=visible;
 document.body.classList.toggle('on-quest',visible);
}
function returnToChart(){
 if(window.parent!==window && (document.body.dataset.initialQuest || new URLSearchParams(location.search).has('atlas'))){
   window.parent.postMessage('miko:return-to-chart','*');
 }else location.href='islands.html#map';
}
const levels=['Beginner','Intermediate','Advanced','Expert'];
function updateHud(){
 const num=saved.done.length,points=xp(),level=1+Math.floor(points/120),next=getNext(),d=districts[next.district];
 $('#xp').textContent=points+' XP';$('#rank').innerHTML='<strong>Lv. '+level+'</strong> '+(num===25?'Town scholar':num>=16?'Town ranger':num>=8?'Trail guide':num?'Explorer':'New explorer');
 $('#progress-count').textContent=num+' / 25';$('#progress-bar').style.width=num*4+'%';
 const stamps=districts.filter((_,i)=>byDistrict(i).every(q=>done(q.id))).length;
 $('#journey-note').textContent=stamps+' of 6 district stamps earned';
 $('#up-label').textContent=num===25?'Festival replay':'Up next · '+d.level;
 $('#up-title').textContent=next.title;$('#up-desc').textContent=next.id==='q01'?'Two timetables disagree. Help Koko find the last ferry.':next.concept+' at '+d.name+'.';
 $('#up-meta').innerHTML='<span>'+glyph('pin')+d.name+'</span><span>'+glyph('star')+(next.id==='festival'?'100':'40')+' XP</span>';
 $('#play-next span').textContent=num===25?'Replay festival':saved.steps[next.id]?'Continue quest':'Start quest';
 $('#play-next').onclick=()=>goPlay(next.id);
 $('#district-cards').innerHTML=districts.map((d,i)=>'<button class="district" data-district="'+i+'"><div class="district-art" style="'+art(d)+'"></div><div class="district-copy"><span class="tiny" style="color:'+d.color+'">'+d.level+'</span><strong>'+d.name+'</strong><span class="small">'+byDistrict(i).filter(q=>done(q.id)).length+' / 4 quests</span></div></button>').join('');
 $('#pins').innerHTML=districts.map((d,i)=>'<button class="pin '+(i===next.district?'current':'')+'" data-district="'+i+'" style="left:'+d.x+'%;top:'+d.y+'%" aria-label="Visit '+d.name+'">'+glyph(d.icon,'#695347')+'<span class="full-pin">'+d.name+'</span><span class="short-pin">'+shortNames[i]+'</span></button>').join('');
}
function questLink(q){
 const status=done(q.id)?'✓ Complete':saved.steps[q.id]?'Continue':'Play';
 return '<button class="quest-link" data-quest="'+q.id+'"><span><strong>'+escape(q.title)+'</strong><small>'+escape(q.concept)+'</small></span><span class="state '+(done(q.id)?'done':'')+'">'+status+'</span></button>';
}
function journal(){
 const l=$('#level-filter').value,s=$('#status-filter').value;
 const allowed=q=>(l==='All levels'||districts[q.district].level===l)&&(s==='All quests'||(s==='Completed')===done(q.id));
 let html=districts.map((d,i)=>{const items=byDistrict(i).filter(allowed);return items.length?'<section class="journal-section"><span class="tiny" style="color:'+d.color+'">'+d.level+'</span><h2>'+d.name+'</h2>'+items.map(questLink).join('')+'</section>':'';}).join('');
 if(allowed(festival))html+='<section class="journal-section"><span class="tiny">Expert · Festival square</span><h2>Capstone</h2>'+questLink(festival)+'</section>';
 $('#journal').innerHTML=html||'<p class="journal-section">No quests match these filters yet.</p>';
}
$('#level-filter').onchange=journal;$('#status-filter').onchange=journal;
function fieldGuide(){
 const term=$('#guide-search').value.toLowerCase().trim();
 const sourceLink=([title,url])=>'<a class="source" href="'+escape(url)+'" rel="noopener">'+escape(title)+' ↗</a>';
 const books=data.readings.filter(r=>[r.title,r.category,r.body,...r.sources.flat()].join(' ').toLowerCase().includes(term))
 .map(r=>'<details class="reading"><summary>'+escape(r.title)+'</summary><span class="tiny">'+escape(r.category)+'</span><p>'+escape(r.body)+'</p>'+exampleFor(data.quests.find(q=>q.title===r.title)?.id||r.title)+r.sources.map(s=>'<div>'+sourceLink(s)+'</div>').join('')+'</details>');
 const links=data.sources.filter(([title,url])=>(title+' '+url).toLowerCase().includes(term));
 if(links.length)books.push('<details class="reading"><summary>Research shelf · '+new Set(links.map(s=>s[1])).size+' sources</summary><ul>'+[...new Map(links.map(s=>[s[1],s])).values()].map(s=>'<li>'+sourceLink(s)+'</li>').join('')+'</ul></details>');
 $('#guide-results').innerHTML=books.join('')||'<p class="reading">No matching concepts. Try agent, context, or GPU.</p>';
}
$('#guide-search').oninput=fieldGuide;
function renderQuestPage(kind,html){
 $('#dialog-kind').textContent=kind;$('#dialog-body').innerHTML='<div class="dialog-inner">'+html+'</div>';
 showQuestPage(true);
 window.scrollTo(0,0);
 const heading=$('#dialog-title');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
}
function openDistrict(i){
 const d=districts[i];selectedDistrict=i;active=null;window.townTravel?.(d.x/100,d.y/100);
 const items=byDistrict(i);
 renderQuestPage(d.level+' · District', '<div class="banner" style="'+art(d,270)+'"></div><div class="tiny" style="color:'+d.color+'">'+d.topic+'</div><h2 id="dialog-title">'+d.name+'</h2><p class="dialog-story">Choose a quest. Earn the district stamp by completing all four.</p>'+items.map(questLink).join('')+(i===5?questLink(festival):''));
}
function goPlay(id){if(document.body.dataset.initialQuest){startQuest(id);return;}if(location.hash==='#play/'+id)startQuest(id);else location.hash='play/'+id;}
function goDistrict(i){if(location.hash==='#district/'+i)openDistrict(i);else location.hash='district/'+i;}
$('#close-dialog').onclick=returnToChart;
document.addEventListener('click',e=>{const district=e.target.closest('[data-district]'),q=e.target.closest('[data-quest]');if(district)goDistrict(Number(district.dataset.district));if(q)goPlay(q.dataset.quest);});
function zoomMap(){
 const plane=$('#plane');plane.style.transformOrigin=focusedMap?districts[selectedDistrict].x+'% '+districts[selectedDistrict].y+'%':'50% 50%';
 plane.style.transform='scale('+zoom+')';$('#zoom-value').textContent=zoom+'×';$('#zoom-out').disabled=zoom<=1;$('#zoom-in').disabled=zoom>=1.5;
}
$('#zoom-in').onclick=()=>{zoom=Math.min(1.5,zoom+.25);zoomMap();};$('#zoom-out').onclick=()=>{zoom=Math.max(1,zoom-.25);zoomMap();};$('#zoom-reset').onclick=()=>{zoom=1;focusedMap=false;zoomMap();};
$('#pins').addEventListener('focusin',e=>{const b=e.target.closest('button');if(b){selectedDistrict=Number(b.dataset.district);focusedMap=true;zoomMap();}});
$('#map-window').onkeydown=e=>{
 if(!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Enter'].includes(e.key))return;
 if(e.key==='Enter'){if(e.target.tagName!=='BUTTON'){e.preventDefault();goDistrict(selectedDistrict);}return;}
 e.preventDefault();const d=districts[selectedDistrict],horizontal=['ArrowRight','ArrowLeft'].includes(e.key),sign=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;
 const candidates=districts.map((item,i)=>{const dx=horizontal?item.x-d.x:item.y-d.y,dy=horizontal?item.y-d.y:item.x-d.x;return {i,dist:dx*sign+Math.abs(dy)*2,forward:dx*sign};}).filter(v=>v.forward>2).sort((a,b)=>a.dist-b.dist);
 if(candidates.length)selectedDistrict=candidates[0].i;
 $('#pins [data-district="'+selectedDistrict+'"]').focus();const dest=districts[selectedDistrict];window.townTravel?.(dest.x/100,dest.y/100);
};
function startQuest(id){
 active=findQuest(id);if(!active)return;
 try{localStorage.setItem('miko.islands.resume.v1','index.html#play/'+id);}catch{}
 currentRound=done(id)?0:(saved.steps[id]||0);selection=[];solved=false;
 const d=districts[active.district];window.townTravel?.(d.x/100,d.y/100);
 if(id==='festival')renderFestival();else renderRound();
}
function shuffleIndices(n,seed){
 const items=Array.from({length:n},(_,i)=>i);
 for(let i=n-1;i>0;i--){seed=(seed*1664525+1013904223)>>>0;const j=seed%(i+1);[items[i],items[j]]=[items[j],items[i]];}
 if(n>1&&items.every((v,i)=>v===i))items.push(items.shift());return items;
}
function ferryBoard(move){
 const observed=move>0;
 return '<div class="ferry-board '+(observed?'observed':'')+'"><div class="board-post"><span class="tiny">'+(observed?'Harbor board · live':'Undated postcard')+'</span><strong>'+(observed?'17:00':'18:00')+'</strong><small>'+(observed?'Bell Pier · outbound · today':'Bell Pier · date unknown')+'</small></div><div class="harbor-bell" aria-hidden="true">'+glyph('flag')+'<span>Bell Pier</span></div></div>';
}
function renderRound(){
 const q=active,r=q.rounds[currentRound],count=q.rounds.length;
 selection=[];solved=false;
 const dots=Array.from({length:count},(_,i)=>'<b class="'+(i<currentRound?'past':i===currentRound?'filled':'')+'"></b>').join('');
 let controls='';
 if(r.kind==='choice'){
  controls='<div class="answer-grid">'+r.options.map((o,i)=>'<button class="option" data-option="'+i+'"><span class="key">'+String.fromCharCode(65+i)+'</span>'+escape(o.label)+'</button>').join('')+'</div>';
 }else if(r.kind==='order'||r.kind==='pack'){
  const order=r.kind==='order';
  const pieces=order?r.pieces:r.cards.map(c=>c.label);
  const indices=order?shuffleIndices(pieces.length,Number(q.id.slice(1))*91+currentRound):pieces.map((_,i)=>i);
  controls='<p class="hint">'+(order?'Tap the pieces in order. Tap a selected piece to remove it.':'Pack the cards that meet the goal. Tap again to remove a card.')+'</p><div id="selection" class="ordered" aria-live="polite"></div><div class="tile-wrap">'+indices.map(i=>'<button class="tile" data-piece="'+i+'" aria-pressed="false">'+escape(pieces[i])+(order?'':' · '+r.cards[i].cost+' '+escape(r.unit))+'</button>').join('')+'</div><div class="dialog-actions"><button class="secondary" id="check">Check '+(order?'route':'pack')+'</button><button class="secondary" id="clear">Clear</button></div>';
 }else if(r.kind==='dial'){
  controls='<label class="dial"><input id="dial" type="range" aria-label="Choose '+escape(r.unit)+'" min="'+r.min+'" max="'+r.max+'" value="'+r.min+'"><output id="dial-value"></output></label><div class="dialog-actions"><button class="secondary" id="check">Test setting</button></div>';
 }else if(r.kind==='satchel'){
  controls='<section class="furoshiki" id="bento-counter" aria-label="Furoshiki Bento Counter"></section>';
 }else if(r.kind==='mistbell'){
  controls='<section id="mistbell" class="mist-tower" aria-label="Mistbell Tower"></section>';
 }
 renderQuestPage(districts[q.district].name+' · '+districts[q.district].level,'<div class="tiny">'+escape(q.concept)+'</div><h2 id="dialog-title">'+escape(q.title)+'</h2>'+ (q.id==='q01'?ferryBoard(currentRound):'')+'<div class="cat-speech"><b>Quest briefing</b> · '+escape(q.story)+'</div><div class="round-head"><small>Move '+(currentRound+1)+' of '+count+'</small><button class="example-jump">Example &amp; flow</button><span class="round-dots">'+dots+'</span></div><h3 class="round-prompt">'+escape(r.prompt)+'</h3>'+controls+'<div id="feedback" aria-live="polite"></div><div id="advance"></div>'+inQuestExample(q.id));
 if(r.kind==='satchel')window.FuroshikiCounter.mount($('#bento-counter'),r.order,grade);
 if(r.kind==='mistbell')window.MistbellTower.mount($('#mistbell'),r.floor,grade);
 if(r.kind==='choice')$$('[data-option]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.option);grade(i===r.correct,r.options[i].feedback);});
 if(r.kind==='order'||r.kind==='pack'){
  const order=r.kind==='order';
  const update=()=>{
   const amount=selection.reduce((v,i)=>v+(order?0:r.cards[i].cost),0);
   $('#selection').textContent=order?(selection.length?selection.map(i=>r.pieces[i]).join(' › '):'Your route is empty'):(amount+' / '+r.capacity+' '+r.unit+' packed');
   $$('[data-piece]').forEach(b=>b.setAttribute('aria-pressed',String(selection.includes(Number(b.dataset.piece)))));
  };
  $$('[data-piece]').forEach(b=>b.onclick=()=>{if(solved)return;const i=Number(b.dataset.piece);selection=selection.includes(i)?selection.filter(x=>x!==i):[...selection,i];update();});
  $('#clear').onclick=()=>{selection=[];update();};update();
  $('#check').onclick=()=>{
   const correct=order?selection.length===r.pieces.length&&selection.every((v,i)=>v===i):selection.length===r.target.length&&r.target.every(v=>selection.includes(v))&&selection.reduce((sum,i)=>sum+r.cards[i].cost,0)<=r.capacity;
   grade(correct,correct?r.feedback:r.hint);
  };
 }
 if(r.kind==='dial'){
  const update=()=>$('#dial-value').textContent=$('#dial').value+' '+r.unit;
  $('#dial').oninput=update;update();$('#check').onclick=()=>{const ok=Number($('#dial').value)===r.correct;grade(ok,ok?r.feedback:r.hint);};
 }
}
function grade(ok,message){
 if(solved)return;$('#feedback').className='feedback'+(ok?' ok':'');$('#feedback').textContent=(ok?'✓ ':'Try again · ')+message;
 if(!ok)return;solved=true;chime();
 if(active.id==='q01'&&currentRound===0){const board=$('.ferry-board');if(board)board.outerHTML=ferryBoard(1);}
 $$('#dialog-body .option,#dialog-body .tile,#check,#clear,#dial').forEach(b=>b.disabled=true);
 const last=currentRound===active.rounds.length-1;
 if(!done(active.id)){
  if(last)credit(active.id);else{saved.steps[active.id]=currentRound+1;save();}
 }
 $('#advance').innerHTML='<div class="dialog-actions"><button class="primary" id="next-round">'+(last?'Collect reward':'Next move')+'</button></div>';
 $('#next-round').onclick=()=>{if(last)finish();else{currentRound++;renderRound();}};
 $('#next-round').focus({preventScroll:true});
}
function credit(id){if(!done(id))saved.done.push(id);delete saved.steps[id];save();updateHud();journal();}
function finish(){
 const q=active,stamp=byDistrict(q.district).every(item=>done(item.id)),next=getNext();
 renderQuestPage('Quest complete','<div class="finish"><div class="reward-icon">'+glyph('star')+'</div><div class="tiny">'+(q.id==='festival'?'Festival badge · 100 XP':'Quest badge · 40 XP')+'</div><h2 id="dialog-title">'+escape(q.title)+'</h2><p>'+escape(q.takeaway)+'</p>'+(stamp?'<p class="hint">District stamp earned · '+districts[q.district].name+'</p>':'')+'<a class="source" href="'+escape(q.source.url)+'" rel="noopener">'+escape(q.source.title)+' ↗</a><div class="dialog-actions">'+(saved.done.length<25?'<button class="primary" data-quest="'+next.id+'">Play next quest</button>':'')+'<button class="secondary" id="return-map">Return to map</button></div></div>');
 if(q.id==='q02'){
  const practice=document.createElement('a');
  practice.className='source';practice.id='ramune-practice';
  practice.href='ramune.html?study=route-01&street=ramune.html%23sign#sign';
  practice.textContent='Wire a branching workflow and teach Koko at the soda counter →';
  $('.finish .dialog-actions').before(practice);
 }
 if(q.id==='q05'){
  const link=document.createElement('a');
  const target=new URL('nafuda.html#booth',document.baseURI);
  const entry=new URLSearchParams(location.search);
  if(entry.get('study')==='route-02')target.searchParams.set('study','route-02');
  for(const key of ['course','tram','commission'])if(entry.get(key))target.searchParams.set(key,entry.get(key));
  if(entry.has('street'))target.searchParams.set('street','nafuda.html#booth');
  link.href=target.href;link.id='nafuda-practice';link.className='source';
  link.textContent='Try it at Nafuda Pier Studio · Build a lookup for two matching docks →';
  $('.finish .dialog-actions').before(link);
 }
 const onward=window.SchoolBrief?.courseStep?.('index.html#play/'+q.id);
 if(q.id==='q03'||q.id==='q04'){
  const letter=document.createElement('a');letter.className='source';
  letter.href=q.id==='q03'?'field-note-121.html':'field-note-122.html';
  letter.textContent=q.id==='q03'?'Koko’s field letter · The menu inside the cloth':'Koko’s field letter · When the bell may ring';
  $('.finish .dialog-actions').before(letter);
 }
 if(onward){
  const link=document.createElement('a'), existing=$('.finish [data-quest]');
  link.id='continue-study';link.className='primary';link.href=onward.href;link.textContent=onward.label;
  if(existing)existing.replaceWith(link);else $('#return-map').before(link);
 }
 const linked=['bell','seal','satchel','three-piers','receipt','parade'][q.district];
 const harborLink=document.createElement('a');harborLink.href='harbor.html#sail/'+linked;
 harborLink.className='source';harborLink.textContent='Play a related harness mission in Lantern Harbor';
 $('.finish').appendChild(harborLink);
 $('#return-map').onclick=returnToChart;chime(true);
}
function route(){
 const [page,id]=(location.hash.slice(1)||document.body.dataset.initialQuest||'').split('/');
 if(page==='play'&&findQuest(id)){startQuest(id);return;}
 if(page==='district'&&id!==undefined&&/^[0-5]$/.test(id)){openDistrict(Number(id));return;}
 active=null;showQuestPage(false);tab=['map','quests','guide'].includes(page)?page:'map';
 ['map','quests','guide'].forEach(t=>{$('#'+t+'-view').hidden=t!==tab;const link=$('[data-nav="'+t+'"]');if(t===tab)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
 journal();if(tab==='guide')fieldGuide();window.scrollTo(0,0);
}
function renderFestival(){
 renderQuestPage('Festival square · Expert','<div class="tiny">Live systems simulation</div><h2 id="dialog-title">The Lantern Festival</h2><p class="dialog-story">'+festival.story+'</p><div class="cat-speech"><b>Michi</b> · We need 19 of 20 correct itineraries, zero new duplicate seats, and at most two waiting after four ticks.</div><div class="sim"><label>Timetable retrieval<select id="fresh"><option value="0">Rank all notices by similarity</option><option value="1">Filter by pier and effective date, then rank</option></select></label><label>Lost booking acknowledgement<select id="receipt"><option value="0">Retry with a fresh reservation ID</option><option value="1">Retry with the same ID and office deduplication</option></select></label><label>Engine room<select id="engines"><option value="0">Keep two ready engines</option><option value="1">Order a third now · ready at tick 3</option><option value="2">Order a third at tick 2 · ready at tick 4</option></select></label></div><p class="hint">Each engine serves three passengers per tick. Eight arrive each tick. The line starts empty.</p><button class="primary" id="run-festival">Run four ticks</button><div id="sim-result" aria-live="polite"></div>'+inQuestExample('festival'));
 let simulationWon=false;
 $('#run-festival').onclick=()=>{
  const fresh=Number($('#fresh').value),receipt=Number($('#receipt').value),engines=Number($('#engines').value);
  const ready=engines===1?3:engines===2?4:Infinity;let waiting=0;const history=[];
  for(let t=1;t<=4;t++){waiting=Math.max(0,waiting+8-3*(2+Number(t>=ready)));history.push(waiting);}
  const pass=fresh===1&&receipt===1&&waiting<=2;
  $('#sim-result').innerHTML='<div class="sim-readout"><span class="stat">'+(fresh?19:16)+'/20 correct</span><span class="stat">'+(receipt?0:1)+' new duplicates</span><span class="stat">'+waiting+' waiting</span></div><p class="hint">Queue by tick · '+history.join(' › ')+'</p><p class="feedback '+(pass?'ok':'')+'">'+(pass?'All three gates passed. One case still cites the right timetable and names the wrong pier.':!fresh?'Yesterday’s notice still ranks first for some journeys. Inspect the retrieval filter.':!receipt?'A lost reply created a second seat. Inspect the office’s deduplication policy.':'The engine arrived too late to drain the queue. Check when it becomes ready.')+'</p>'+(pass?'<div class="dialog-actions"><button class="primary" id="inspect-case">Inspect the remaining case</button></div>':'');
  const sim=document.createElement('div');sim.className='queue-stage';sim.innerHTML='<b>Four-tick replay</b>';$('#sim-result').prepend(sim);window.festivalReplay?.(sim,history,ready);
  if(pass){simulationWon=true;$('#inspect-case').onclick=()=>{if(simulationWon)festivalDebrief();};}
 };
}
function festivalDebrief(){
 renderQuestPage('Festival square · Final diagnosis','<div class="tiny">Trace review</div><h2 id="dialog-title">One passenger, wrong pier</h2><p class="cat-speech"><b>Koko</b> · The trace shows the correct timetable passage reached the model. The announcement sends the passenger to a different pier.</p><h3 class="round-prompt">Which step should we investigate?</h3><div class="answer-grid"><button class="option" data-final="0">Double the number of GPU engines</button><button class="option" data-final="1">Inspect answer grounding and add this case to the evals</button><button class="option" data-final="2">Retry the existing booking with a new ID</button></div><div id="final-feedback" aria-live="polite"></div>');
 $$('[data-final]').forEach(b=>b.onclick=()=>{if(b.dataset.final==='1'){credit('festival');finish();}else{$('#final-feedback').className='feedback';$('#final-feedback').textContent='The supporting passage already arrived. Follow the trace from that passage to the generated pier name.';}});
}
updateHud();zoomMap();journal();fieldGuide();route();window.addEventListener('hashchange',route);
})();
