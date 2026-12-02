(() => {
  'use strict';
  const {rooms, order} = window.Playhouse;
  const $ = id => document.getElementById(id);
  const scene = $('scene'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'miko-playhouse-v1';
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)) || {}; } catch { saved = {}; }
  const counts = Object.fromEntries(order.map(id => [id, Math.max(0, Math.min(9999, parseInt(saved.counts?.[id],10) || 0))]));
  let guide = saved.guide === 'Koko' ? 'Koko' : 'Michi', sound = saved.sound === true;
  function save() { try { localStorage.setItem(storageKey,JSON.stringify({counts,guide,sound})); } catch {} }
  const other = () => guide === 'Michi' ? 'Koko' : 'Michi';
  const homeSpots = order.map((id,i) => [id,rooms[id].icon,rooms[id].title,['Bakery','Tea room','Star Post'][i],[26,50,86][i],65]);
  const clamp = (value,low,high) => Math.min(high,Math.max(low,value));
  function sprite(id,x,y) { return {el:$(id),art:$(id).firstElementChild,x,y,face:1,moving:false,pose:'',petAt:-10000}; }
  const lead = sprite('lead',51,83), buddy = sprite('buddy',61,79);
  buddy.el.classList.add('buddy');
  let room = '', spots = homeSpots, session = null, pending = null, last = 0, auto = null, context = null;
  const keys = new Set();
  const sessions = {};
  function playTone(pitch=440) {
    if (!sound) return;
    try {
      context ||= new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') context.resume().catch(()=>{});
      const oscillator=context.createOscillator(), gain=context.createGain(), start=context.currentTime;
      oscillator.type='sine'; oscillator.frequency.setValueAtTime(pitch,start);
      gain.gain.setValueAtTime(.055,start); gain.gain.exponentialRampToValueAtTime(.001,start+.16);
      oscillator.connect(gain);gain.connect(context.destination);oscillator.start(start);oscillator.stop(start+.17);
    } catch {}
  }
  function effects(mark,x=lead.x,y=lead.y-12) {
    const node=document.createElement('span');node.className='particle';node.textContent=mark;
    node.style.left=x+'%';node.style.top=y+'%';$('effects').append(node);setTimeout(()=>node.remove(),1100);
  }
  function say(message,name=other()) {
    $('speaker').textContent=name;$('talk').textContent=message;
    $('portrait').style.backgroundImage='url(assets/'+name.toLowerCase()+'-idle.webp)';
  }
  function newSession(id) {
    return {index:counts[id]%rooms[id].rounds.length,station:'',observed:false,bun:'',baked:'',heat:0,packed:[],clock:0,
      routes:[null,null],won:false,started:false,tip:rooms[id].hint,log:PlazaReceipts.newLog()};
  }
  function activeRound() {return rooms[room].rounds[session.index];}
  function toneWin(){playTone(659);setTimeout(()=>playTone(880),100);}
  function stopClock(){if(auto!==null)clearInterval(auto);auto=null;}
  function win(message) {
    if(session.won)return;
    session.won=true;session.tip=message;
    PlazaReceipts.complete(room, session, message);
    counts[room]=Math.min(9999,counts[room]+1);save();stopClock();toneWin();
    lead.petAt=buddy.petAt=performance.now();effects('✦');effects('♡',buddy.x,buddy.y-12);
    say(message);renderNotes();renderBench();$('receipt-desk').querySelector('summary').focus();
  }
  function announce(message,kind='station'){
    PlazaReceipts.record(session.log,kind,message);
    session.tip=message;say(message);renderBench();updateTrail();
  }
  function newRound(retry=false) {
    const index=session.index; stopClock();sessions[room]=newSession(room);session=sessions[room];
    if(retry)session.index=index;
    say(session.tip);renderNotes();renderBench();PlazaReceipts.show(room);
  }
  function clockSound(){ $('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',sound); }
  $('sound').onclick=()=>{sound=!sound;clockSound();save();playTone(540);};
  function showRoom() {
    const hash=location.hash.slice(1);
    const id=order.includes(hash)?hash:'';
    stopClock();keys.clear();room=id;pending=null;
    session=id ? (sessions[id] ||= newSession(id)) : null;
    const data=rooms[id];
    $('backdrop').src='assets/playhouse-'+(id||'street')+'.webp';
    $('backdrop').alt=id?data.title+' interior with three interactive stations.':'A croissant bakery, a teapot cottage and a star post office surround the cobbled plaza.';
    $('title').textContent=data?.title||'Pawprint Plaza';document.title=$('title').textContent+' · Miko Learning Town';
    $('subtitle').textContent=data?.subtitle||'Pick a door and play an AI agent adventure with Michi and Koko.';
    $('where').textContent=data?.level||'Town square';$('time').innerHTML=id==='post'?'☾ Moonrise':'<span aria-hidden="true">☀</span> Daytime';
    $('home').hidden=!id;$('book-title').textContent=data?'Field notebook':'Town passport';
    $('use').textContent=id?'Use station':'Use nearest door';
    scene.setAttribute('aria-label',(data?.title||'Pawprint Plaza')+'. Use arrow keys or WASD to walk. Enter interacts with the nearest station. You can also tap a sign.');
    spots=data?.spots||homeSpots;renderSpots();
    lead.x=id?48:51;lead.y=id?85:83;buddy.x=lead.x+12;buddy.y=lead.y-4;
    lead.face=1;buddy.face=-1;
    say(session?.tip||'I can smell the berry buns! Shall we ring the bakery bell?');
    renderNotes();renderBench();PlazaReceipts.show(room);
    if(id)scene.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function go(id){if(room===id)return; location.hash=id||'plaza';}
  function renderSpots() {
    $('stations').innerHTML=spots.map((s,i)=>'<button class="spot '+(room?rooms[room].color:rooms[order[i]].color)+'" data-spot="'+s[0]+'" style="left:'+s[4]+'%;top:'+s[5]+'%"><span class="sigil" aria-hidden="true">'+s[1]+'</span><span class="full">'+s[2]+'</span><span class="short">'+s[3]+'</span></button>').join('');
  }
  function goToSpot(id) {
    const spot=spots.find(s=>s[0]===id);if(!spot)return;
    pending={x:spot[4],y:clamp(spot[5]+18,69,94),action:id};
    if(reduced.matches){lead.x=pending.x;lead.y=pending.y;arrive();}
  }
  function arrive(){
    const action=pending?.action;pending=null;
    if(action){if(room)stationAction(action);else go(action);}
  }
  function useNearest() {
    let winner=spots[0],score=Infinity;
    for(const s of spots){const distance=Math.hypot(s[4]-lead.x,(s[5]+18-lead.y)*.68);if(distance<score){score=distance;winner=s;}}
    goToSpot(winner[0]);
  }
  scene.addEventListener('click',e=>{
    if(e.detail===0&&!e.target.closest('[data-spot]'))return;
    const spot=e.target.closest('[data-spot]');
    if(spot){goToSpot(spot.dataset.spot);return;}
    const rect=scene.getBoundingClientRect();
    pending={x:clamp((e.clientX-rect.left)/rect.width*100,6,94),y:clamp((e.clientY-rect.top)/rect.height*100,62,95)};
    if(reduced.matches){lead.x=pending.x;lead.y=pending.y;arrive();}scene.focus({preventScroll:true});
  });
  const directions={arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1]};
  document.addEventListener('keydown',e=>{
    const target=e.target; if(target!==scene && target!==document.body)return;
    const key=e.key.toLowerCase();
    if(directions[key]){e.preventDefault();keys.add(key);pending=null;}
    else if(key==='enter'||key===' '){e.preventDefault();if(!e.repeat)useNearest();}
  });
  document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
  document.querySelector('.skip').onclick=e=>{e.preventDefault();scene.focus();};
  $('use').onclick=useNearest;$('home').onclick=()=>go('');
  $('pat').onclick=()=>{lead.petAt=performance.now();effects('♡');playTone(620);say(guide==='Michi'?'Mrrp! Michi leans into your hand and flicks her fluffy tail.':'Koko gives your hand a tiny head bump. Prrrr.',guide);};
  function moveTo(cat,x,y,pace,dt){
    const dx=x-cat.x,dy=y-cat.y,len=Math.hypot(dx,dy*.68);
    if(len<.35){cat.moving=false;return true;}
    const fraction=Math.min(1,pace*dt/len);cat.x+=dx*fraction;cat.y+=dy*fraction;
    if(Math.abs(dx)>.4)cat.face=dx<0?-1:1;cat.moving=true;return fraction===1;
  }
  function drawCat(cat,name,t) {
    const happy=t-cat.petAt<700;
    const state=happy?'wave':cat.moving?'walk':'idle';
    const key=name+'-'+state;
    if(cat.pose!==key){
      cat.art.style.backgroundImage='url(assets/'+name.toLowerCase()+'-'+state+'.webp)';
      cat.art.style.backgroundSize=state==='idle'?'400% 100%':state==='walk'?'300% 200%':'300% 100%';cat.pose=key;
    }
    let frame=0;
    if(!reduced.matches)frame=happy?Math.floor((t-cat.petAt)/240)%3:cat.moving?Math.floor(t/125)%3:Math.floor(t/550)%4;
    cat.art.style.backgroundPosition=(frame*(state==='idle'?100/3:50))+'% 0%';
    cat.art.style.transform='scaleX('+cat.face+')';
    cat.el.style.left=cat.x+'%';cat.el.style.top=cat.y+'%';cat.el.style.zIndex=cat.y<buddy.y && cat===lead?'2':cat===buddy&&cat.y<lead.y?'1':'2';
  }
  function tick(t) {
    const dt=Math.min((t-last)/1000,.045);last=t;lead.moving=false;
    if(keys.size){
      let dx=0,dy=0;for(const k of keys){dx+=directions[k][0];dy+=directions[k][1];}
      if(dx||dy){const l=Math.hypot(dx,dy);moveTo(lead,clamp(lead.x+dx/l*3,6,94),clamp(lead.y+dy/l*4,62,95),37,dt);}
    }else if(pending && moveTo(lead,pending.x,pending.y,53,dt)){arrive();}
    const bx=clamp(lead.x-lead.face*13,7,93),by=clamp(lead.y-2,60,92);
    if(Math.hypot(buddy.x-bx,buddy.y-by)>2){moveTo(buddy,bx,by,39,dt);}else{buddy.moving=false;}
    drawCat(lead,guide,t);drawCat(buddy,other(),t);requestAnimationFrame(tick);
  }
  function stationAction(id) {
    if(session.won){say('Your stamp is in the passport! Pick another shift below, or visit the plaza.');return;}
    session.station=id;playTone(350);
    $('stations').querySelectorAll('[data-spot]').forEach(b=>b.toggleAttribute('data-selected',b.dataset.spot===id));
    if(room==='bakery'){
      if(id==='ticket'){session.observed=true;announce(activeRound().guest+' rang in a fresh order for one '+activeRound().bun.toLowerCase()+' bun. The current ticket is clipped to your apron.','ticket');}
      if(id==='oven')announce(session.baked?'Your baked bun is ready. Carry it to the serving counter.':'Pick a filling at the workbench. Turn the oven twice for a golden crust.');
      if(id==='guest'){
        const r=activeRound();
        if(!session.baked){announce('The serving tray is empty. Bake a bun at the oven first.');}
        else if(!session.observed){announce('There is no current ticket to match this bun to. Ring the ticket bell.');}
        else if(session.baked!==r.bun){session.baked='';session.bun='';session.heat=0;announce(r.guest+' returned that bun. The ticket asks for '+r.bun.toLowerCase()+'. Try a fresh batch.','returned');}
        else win(r.guest+' takes the golden '+r.bun.toLowerCase()+' bun and signs the ticket. One observed order, one confirmed delivery!');
      }
    } else if(room==='tea'){
      if(id==='guestnote'){session.observed=true;announce(activeRound().guest+' asks, “'+activeRound().ask+'”','request');}
      if(id==='shelf')announce('Tap a leaf card to put it on the tray. Tap it again to take it off. Leave one space for the answer.');
      if(id==='serve')serveTea();
    } else {
      if(id==='desk'){stampPost();}
      else dispatch(id==='west'?0:1);
    }
  }
  function bakeAction(action,value) {
    if(action==='fill'){session.bun=value;session.heat=0;session.baked='';announce(value+' dough is in the oven. Give it two beats of heat.');}
    if(action==='heat'&&session.bun&&!session.baked){session.heat=Math.min(3,session.heat+1);playTone(315+session.heat*65);announce(['','Still pale. One more beat.','Golden! Lift your bun now.','The crust is scorched. Pick a filling to start a fresh batch.'][session.heat]);}
    if(action==='lift'&&session.bun&&!session.baked){if(session.heat===2){session.baked=session.bun;effects('🥐');announce('A golden '+session.bun.toLowerCase()+' bun! Walk to Serve guest with your tray.','baked');}else announce(session.heat<2?'The center is still doughy. The oven needs two beats.':'This one is scorched. Mix another bun.','failed-lift');}
  }
  function packedSize(){return session.packed.reduce((n,i)=>n+activeRound().cards[i][1],0);}
  function packCard(i) {
    const r=activeRound();
    if(session.packed.includes(i)){session.packed=session.packed.filter(x=>x!==i);announce('Returned '+r.cards[i][0]+' to the shelf.');}
    else if(packedSize()+r.cards[i][1]>r.capacity)announce('The tray is full. Return a leaf card to the shelf and try again.');
    else {session.packed.push(i);effects('🍃');announce('Packed '+r.cards[i][0]+'. '+(r.capacity-packedSize())+' spaces remain.','pack-'+i);}
  }
  function serveTea() {
    const r=activeRound();
    if(!session.observed){announce('Read the guest’s note before brewing an answer.');return;}
    if(packedSize()>=r.capacity){announce('Every space is full. Remove a leaf card so the cat can write a reply.');return;}
    const missing=r.need.find(i=>!session.packed.includes(i));
    if(missing!==undefined){announce('The tray is missing evidence: '+r.cards[missing][0]+'. Check the leaf shelf.');return;}
    win(r.guest+' receives the tea and an answer. “'+r.answer+'”');
  }
  function dispatch(i) {
    const r=activeRound(),route=['Moon','Sun'][i];
    if(session.routes[i]!==null){announce(route+' mail already has a worker. Check the route board for its receipt.');return;}
    if(i===1&&r.dependent&&session.routes[0]!==0){announce('The Sun envelope has no address yet. Bring back the Moon receipt to reveal it.');return;}
    session.routes[i]=r.times[i];session.started=true;effects('✉');announce(route+' mail dispatched at beat '+session.clock+'. '+r.times[i]+' beats to return.','dispatch-'+i);
  }
  function beat() {
    if(room!=='post'||session.won||session.clock>=activeRound().deadline){stopClock();return;}
    session.clock++;session.routes=session.routes.map((n,i)=>{
      if(n===1)PlazaReceipts.record(session.log,'arrival-'+i,['Moon','Sun'][i]+' worker returned a receipt at beat '+session.clock+'.');
      return n===null?null:Math.max(0,n-1);
    });playTone(390);
    const deadline=session.clock>=activeRound().deadline;
    if(deadline||session.routes.every(n=>n===0))stopClock();
    announce(session.routes.every(n=>n===0)?'Both receipts are in! Bring them to the stamp desk.':deadline?'The closing bell rang. Check the desk, then retry this shift.':'Beat '+session.clock+'. Check the routes for incoming mail.');
  }
  function stampPost() {
    if(session.routes.every(n=>n===0)){win('Both workers returned a distinct receipt by beat '+session.clock+'. The desk stamps one complete batch!');return;}
    if(session.clock>=activeRound().deadline){announce('The bell rang before both receipts arrived. Retry the shift to test another dispatch order.');return;}
    announce('The desk needs two receipts. Dispatch each available route and advance the clock.');
  }
  function button(action,label,more=''){return '<button data-act="'+action+'" '+more+'>'+label+'</button>';}
  function guideButtons(){
    return '<div class="cat-toggle">'+['Michi','Koko'].map(n=>button('guide',n==='Michi'?'Michi · calico':'Koko · tabby','data-value="'+n+'" aria-pressed="'+(n===guide)+'"')).join('')+'</div>';
  }
  function progressStep() {
    if(session.won)return 3;
    if(room==='bakery')return session.baked?2:session.observed?1:0;
    if(room==='tea')return session.packed.length?2:session.observed?1:0;
    return session.routes.every(n=>n===0)?2:session.started?1:0;
  }
  function updateTrail(){
    if(!room)return; const step=progressStep();
    $('trail').innerHTML=rooms[room].stages.map((s,i)=>(i?' <span aria-hidden="true">→</span> ':'')+'<b class="'+(step===3||i===step?'on':'')+'">'+s+'</b>').join('');
  }
  function shiftModel(){
    const base=rooms[room].model, r=activeRound();
    if(!session.index)return base;
    if(room==='bakery')return {...base,example:r.guest+' rings the bell for a '+r.bun.toLowerCase()+' bun. Read the ticket, bake that filling until golden, then collect '+r.guest+'’s receipt.'};
    if(room==='tea')return {
      example:r.guest+' asks “'+r.ask+'” The evidence takes '+(r.capacity-1)+' of '+r.capacity+' game spaces. The reply uses the last space.',
      stages:[{label:'Guest constraints',detail:r.cards[r.need[0]][0]+(r.need.length===3?' and '+r.cards[r.need[1]][0]:'')+' belongs on the tray.'},
        {label:'Current evidence',detail:r.cards[r.need.at(-1)][0]+' supplies evidence for this guest.'},
        {label:'Answer in one',detail:r.answer}]
    };
    if(r.dependent)return {example:'The Moon worker carries the Sun address home at beat two. Dispatching the Sun worker then brings the second receipt home at beat four.',stages:[
      {label:'Send Moon mail',detail:'Launch Moon at beat zero. Its delivery takes two beats.'},
      {label:'Read the address',detail:'At beat two the Moon receipt reveals where the Sun envelope must go.'},
      {label:'Send Sun mail',detail:'With a valid address, Sun can run from beat two to beat four.'},
      {label:'Stamp both',detail:'The desk uses both receipts. This task has a dependency, so sending both at beat zero cannot succeed.'}]};
    return {example:'Moon needs four beats and Sun needs three. Dispatch both at beat zero, hold the Sun receipt at beat three, and stamp the batch at beat four.',parallel:[1,2],stages:[
      base.stages[0],{label:'Moon · 4 beats',detail:'The longer postal route determines the earliest complete batch.'},
      {label:'Sun · 3 beats',detail:'Sun returns one beat before Moon. Keep its receipt until the join.'},base.stages[3]]};
  }
  function renderNotes(){
    if(!room) {
      const roomButtons=order.map(id=>{const r=rooms[id];return '<button class="door-card '+r.color+'" data-door="'+id+'"><span class="stamp" aria-hidden="true">'+r.icon+'</span><span><strong>'+r.title+'</strong><small>'+r.topic+'</small></span><span class="chev" aria-hidden="true">›</span></button>';}).join('');
      const obtained=order.filter(id=>counts[id]).length;
      $('notes').innerHTML='<a class="midway-gate" href="midway.html"><img src="assets/midway-night.webp" alt=""><span><small>Night market · 12 acts</small><strong>Moonlight Midway</strong><span>Catch a memory or run the moon train.</span></span></a><div class="pad"><div class="section-label">Visit a playroom</div><div class="rooms">'+roomButtons+'</div></div><div class="pad"><h3>Souvenir stamps</h3><p>Finish a shift to stamp your passport.</p><div class="seal-row">'+order.map(id=>'<span class="seal '+(counts[id]?'got':'')+'" title="'+rooms[id].stamp+(counts[id]?' · collected':' · empty')+'" aria-label="'+rooms[id].stamp+(counts[id]?' collected':' uncollected')+'">'+rooms[id].icon+'</span>').join('')+'<b>'+obtained+' / 3 collected</b></div></div><div class="pad"><div class="section-label">Who leads?</div>'+guideButtons()+'</div>';
    } else {
      const r=rooms[room];
      $('notes').innerHTML='<div class="pad"><span class="room-tag">'+r.icon+' '+r.level+'</span><h3>'+r.topic+'</h3><div class="flowline" id="trail" aria-label="Current learning step"></div></div><details class="learn" open><summary>See the example &amp; flow</summary>'+MikoFlow.html(shiftModel())+'<a target="_blank" rel="noopener" href="'+r.source[1]+'">'+r.source[0]+'</a></details><div class="pad"><div class="section-label">Continue the journey</div><a class="room-link" href="'+r.link+'">'+r.next+'</a>'+(room==='tea'?'<a class="room-link" href="stacks.html">Visit the Hidden Stacks</a>':room==='post'?'<a class="room-link" href="orchard.html">Walk to Swarm Orchard</a>':room==='bakery'?'<a class="room-link" href="oven.html">Try the Speculation Oven</a><a class="room-link" href="cafe.html">Visit Mochi Cache Café</a>':'')+'</div><div class="pad"><div class="section-label">Who leads?</div>'+guideButtons()+'</div>';
      updateTrail();
    }
  }
  function bakeryBench(){
    let tools='';
    if(session.station==='oven'){
      const fillings=['Honey','Berry','Plum'].map((v,i)=>button('fill',['🍯','🍓','🟣'][i]+' '+v,'class="choice" data-value="'+v+'" aria-pressed="'+(session.bun===v)+'"')).join('');
      const heat=['Cold','Pale','Golden','Scorched'][session.heat];
      tools='<div class="worktop">'+fillings+'</div>';
      if(session.bun&&!session.baked)tools+='<div class="meter-oven" aria-hidden="true">'+Array.from({length:4},(_,i)=>'<span class="'+(i<=session.heat?(session.heat===3?'burn':'hot'):'')+'"></span>').join('')+'</div><div class="worktop"><b>Oven · '+heat+'</b>'+button('heat','Turn hourglass')+button('lift','Lift tray','class="strong"')+'</div>';
    }
    return '<h3>Baker’s workbench</h3><div class="worktop"><span class="in-hand">'+(session.observed?'📜 Ticket · '+activeRound().bun:'📜 Ticket · unread')+'</span><span class="in-hand">'+(session.baked?'🥐 '+session.baked+' bun':'🧺 Empty basket')+'</span></div>'+tools;
  }
  function teaBench(){
    const r=activeRound();
    return '<h3>Tea tray · '+packedSize()+' / '+r.capacity+' spaces</h3><div class="slots" aria-label="'+packedSize()+' of '+r.capacity+' spaces used">'+Array.from({length:r.capacity},(_,i)=>'<i class="pip '+(i<packedSize()?'filled':'')+'"></i>').join('')+'</div>'+
      (session.observed?'<p><b>'+r.guest+'’s note</b> · '+r.ask+'</p>':'<p>Read the guest note to find the question.</p>')+
      (session.station==='shelf'?'<div class="mini-shelf">'+r.cards.map(([name,cost],i)=>button('pack',name+'<small>'+cost+(cost===1?' space':' spaces')+'</small>','class="token '+(session.packed.includes(i)?'packed':'')+'" data-value="'+i+'" aria-pressed="'+session.packed.includes(i)+'"')).join('')+'</div>':
      '<p class="note-mini">'+(session.packed.length?'On the tray · '+session.packed.map(i=>r.cards[i][0]).join(' / '):'Visit the leaf shelf to pack cards.')+'</p>');
  }
  function postBench(){
    const r=activeRound();
    const tracks=session.routes.map((remaining,i)=>{
      const progress=remaining===null?0:(r.times[i]-remaining)/r.times[i]*100;
      const status=remaining===null?'Idle':remaining===0?'Receipt':remaining+' left';
      return '<div class="track"><b>'+['☾ Moon','☀ Sun'][i]+'</b><span class="rail" style="--progress:'+progress+'%"></span><span>'+status+'</span></div>';
    }).join('');
    const disabled=session.clock>=r.deadline?'disabled':'';
    return '<div class="crew-title"><h3>'+r.title+'</h3><b>Beat '+session.clock+' / '+r.deadline+'</b></div><p class="note-mini">'+(r.dependent?'Sun mail needs the address on the Moon receipt.':'The Moon and Sun addresses are both ready.')+' Moon · '+r.times[0]+' beats. Sun · '+r.times[1]+' beats.</p>'+tracks+'<div class="clockwork">'+button('beat','Next beat','class="strong" '+disabled)+button('auto',auto===null?'Run clock':'Pause clock',disabled)+button('retry','Retry shift')+'</div>';
  }
  function updateProps() {
    const carried=$('carrying'), crew=$('mail-crew');
    let item='';
    if(room==='bakery'&&!session.won)item=session.baked?'🥐':session.station==='oven'&&session.bun?['🥣','🥣','🥐','💨'][session.heat]:session.observed?'📜':'';
    if(room==='tea'&&!session.won&&session.packed.length)item='🍵 '+packedSize();
    carried.textContent=item;carried.hidden=!item;
    if(room!=='post'){crew.replaceChildren();return;}
    const r=activeRound();
    if(!crew.childElementCount){
      for(const [name,glyph] of [['michi','☾'],['koko','☀']]){
        const courier=document.createElement('div');courier.className='mail-runner';courier.innerHTML='<i></i><span>'+glyph+'</span>';
        courier.firstElementChild.style.backgroundImage='url(assets/'+name+'-walk.webp)';crew.append(courier);
      }
    }
    session.routes.forEach((remaining,i)=>{
      const courier=crew.children[i];courier.hidden=remaining===null;
      if(remaining===null)return;
      const progress=1-remaining/r.times[i];
      const x=[19,81][i]+(49-[19,81][i])*progress;
      courier.style.left=(x+(remaining===0?(i?3:-3):0))+'%';
      courier.style.top=(60+17*progress)+'%';
      courier.firstElementChild.style.transform='scaleX('+(i?-1:1)+')';
      courier.lastElementChild.textContent=remaining===0?'✓':i?'☀':'☾';
    });
  }
  function renderBench(){
    updateProps();
    if(!room){$('bench').innerHTML='';return;}
    const r=rooms[room];
    if(session.won){
      const next=order[(order.indexOf(room)+1)%order.length];
      $('bench').innerHTML='<div class="bench won"><h3><span class="reward-icon">'+r.icon+'</span>'+r.stamp+' stamp!</h3><p>'+counts[room]+' '+(counts[room]===1?'shift':'shifts')+' completed here.</p><div class="worktop">'+button('again','Play next shift')+button('next','Visit '+rooms[next].title)+'</div></div>';
      const stop=window.SchoolBrief?.courseStep('playhouse.html#'+room);
      if(stop){
        const link=document.createElement('a');link.className='receipt-course';link.id='plaza-next-study';
        link.href=stop.href;link.textContent=stop.label;$('bench').querySelector('.worktop').prepend(link);
      }
      return;
    }
    const focused=document.activeElement?.closest('#bench [data-act]');
    const oldKey=focused&&[focused.dataset.act,focused.dataset.value];
    $('bench').innerHTML='<div class="bench">'+(room==='bakery'?bakeryBench():room==='tea'?teaBench():postBench())+'</div>';
    if(oldKey){
      const match=[...$('bench').querySelectorAll('button')].find(b=>b.dataset.act===oldKey[0]&&b.dataset.value===oldKey[1]&&!b.disabled);
      match?.focus({preventScroll:true});
    }
  }
  document.addEventListener('click',e=>{
    const door=e.target.closest('[data-door]');
    if(door){goToSpot(door.dataset.door);return;}
    const b=e.target.closest('[data-act]');if(!b)return;
    const action=b.dataset.act,value=b.dataset.value;
    if(action==='guide'){
      guide=value;save();say('My turn to lead! Tap a sign or a patch of floor and follow me.',guide);
      document.querySelectorAll('[data-act=guide]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.value===guide));
      lead.petAt=performance.now();return;
    }
    if(!room)return;
    if(action==='again'){newRound();return;}
    if(action==='next'){go(order[(order.indexOf(room)+1)%order.length]);return;}
    if(session.won)return;
    if(room==='bakery'&&session.station==='oven')bakeAction(action,value);
    if(room==='tea'&&action==='pack'&&session.station==='shelf')packCard(Number(value));
    if(room==='post'){
      if(action==='beat')beat();
      if(action==='retry')newRound(true);
      if(action==='auto'){if(auto===null)auto=setInterval(beat,850);else stopClock();renderBench();}
    }
  });
  for(let i=0;i<7;i++){
    const sparkle=document.createElement('i');sparkle.className='petal';sparkle.style.cssText='left:'+(7+i*13)+'%;top:'+(i%3*18+2)+'%;animation-delay:-'+i*1.2+'s';$('weather').append(sparkle);
  }
  $('home').addEventListener('click',()=>requestAnimationFrame(()=>scene.focus({preventScroll:true})));
  window.addEventListener('hashchange',showRoom);clockSound();showRoom();requestAnimationFrame(tick);
})();
