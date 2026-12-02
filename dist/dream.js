(()=>{
  'use strict';
  const {rooms,sources}=DreamBook,E=DreamEngine,root=document.getElementById('garden'),prefix='miko-conservatory-1/';
  const keys=Object.keys(rooms).flatMap(id=>[id+'/1',id+'/2']),memory=new Map();
  const clean=MikoFlow.clean;
  function read(k){try{const v=localStorage.getItem(prefix+k);if(v!==null)return JSON.parse(v);}catch{}return memory.get(k);}
  function save(k,v){memory.set(k,v);try{localStorage.setItem(prefix+k,JSON.stringify(v));}catch{}}
  let key='',s,events,muted=read('sound')!==true,audio;
  const complete=k=>read('done/'+k)===true, count=()=>keys.filter(complete).length;
  const suggested=()=>keys.find(k=>!complete(k))||keys[0];
  const sceneButton=(act,val,label,x,y)=>'<button class="prop" data-act="'+act+'" data-val="'+val+'" style="left:'+x+'%;top:'+y+'%">'+label+'</button>';
  const btn=(act,val,label,css='',extra='')=>'<button class="'+css+'" data-act="'+act+'" data-val="'+val+'" '+extra+'>'+label+'</button>';
  const r=()=>rooms[s.room],l=()=>r().lessons[s.act];
  function noteTone(){if(muted)return;try{audio??=new AudioContext();audio.resume().catch(()=>{});const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.value=s?.won?740:530;g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.16);}catch{}}
  const sound=document.getElementById('audio');function label(){sound.textContent=muted?'Sound off':'Sound on';sound.setAttribute('aria-pressed',String(!muted));}
  sound.onclick=()=>{muted=!muted;save('sound',!muted);label();noteTone();};label();
  function home(){
    return '<div class="garden-home"><section class="dream-map"><div><span class="mini">Michi &amp; Koko’s memory garden</span><h1>Moonseed Conservatory</h1><p>Weave at night, share a signed observation, and unpack a fresh agent session at dawn.</p><a class="bigbutton" href="#'+suggested()+'">'+(count()?'Continue the journey':'Start the night shift')+'</a></div><span class="cat"></span><span class="cat koko"></span></section><div class="notice"><h2 class="section-title">Three rooms, six experiments</h2><b>'+count()+' / 6 moonseeds</b></div><div class="houses">'+Object.entries(rooms).map(([id,room])=>'<article class="house"><img src="assets/dream-'+id+'.webp" alt=""><div><span class="mini">'+room.topic+'</span><h3>'+room.name+'</h3>'+room.lessons.map((ls,i)=>'<a href="#'+id+'/'+(i+1)+'">'+(complete(id+'/'+(i+1))?'★ ':'')+ls.name+'</a>').join('')+'</div></article>').join('')+'</div></div>';
  }
  function scene(){
    let props='',tag='';
    if(s.room==='loom'){
      if(s.phase==='start'){props=sceneButton('weave','West','☾ Weave West',29,51)+sceneButton('weave','East','☾ Weave East',70,51);tag='Night beats · '+s.night+'/2';}
      else{props=sceneButton('cached','','☾ West spool',28,47)+sceneButton('fresh','','☀ Live trays',73,47);tag='Dawn · West revision '+(s.act?5:4);}
    }else if(s.room==='ledger'){
      props=sceneButton('read','michi','Michi’s desk',24,54)+sceneButton('read','koko','Koko’s desk',78,54);tag=s.reader==='koko'?'Crew view':'Private desk';
    }else{
      props=s.phase==='start'?sceneButton('compact','','Close suitcase',55,56):sceneButton('lookup','','Open archive',68,53);tag=s.phase==='start'?'Packing · '+s.packed.length+'/2':'Fresh worker';
    }
    const left=s.room==='ledger'?(s.reader==='koko'?66:12):s.room==='suitcase'&&s.phase==='resume'?58:11;
    return '<div class="stage stage-'+s.room+(s.phase==='day'?' daylight':'')+'"><span class="stageTag">'+r().icon+' '+r().name+'</span><span class="prop-note">'+tag+'</span>'+(!s.won?props:'')+'<span class="cat standing '+(s.room==='ledger'&&s.reader==='koko'?'koko ':'')+(s.won?'waving':'')+'" style="left:'+left+'%"></span></div>';
  }
  function loomWork(){
    if(s.phase==='start')return '<h2>Night loom</h2><p>Forecast · Koko will ask about the West bed. Weaving one bed takes both night beats.</p><div class="readout">West r4 · trays 2 + 1　|　East r4 · trays 4 + 2</div><div class="row">'+['West','East'].map(b=>btn('weave',b,'Weave '+b,s.prepared[b]?'primary':'')).join('')+btn('dawn','','Open the dawn curtains','primary')+'</div>';
    const spool=s.prepared.West;
    return '<h2>Morning delivery</h2><p>Today’s West source · '+(s.act?'r5 · trays 2 + 3':'r4 · trays 2 + 1')+'. Koko wants the current total.</p><div class="readout">Prepared West spool · '+(spool?spool.value+' seeds, r'+spool.revision:'empty')+'<br>Selected answer · '+(s.answer?s.answer.value+' seeds, r'+s.answer.revision:'none')+'</div><div class="row">'+(s.phase==='compare'?'':btn('cached','','Use spool · 1 beat')+btn('fresh','','Count live · 3 beats')+btn('deliver','','Deliver count','primary'))+'</div><small>Spent '+s.night+' night beats and '+s.morning+' morning beats. The tab charges a path when you deliver.</small>';
  }
  function ledgerWork(){
    const chosen=E.notes[s.act].find(n=>n[0]===s.selected),crew=s.reader==='koko';
    const ledger=s.published?(s.act?'Current H9 · wet retest passed. History H7 · wet test stuck.':'Current H7 · East hinge stuck when wet.'):(s.act?'Current H7 · Earlier wet test stuck.':'No promoted crew records.');
    if(crew)return '<h2>Koko’s crew lookup</h2><div class="ledger-history">'+ledger+'</div>'+btn('read','michi','Return to Michi’s private desk');
    return '<h2>Michi’s private desk</h2><p>Repair-crew scope is authorized for a signed wet-hinge finding.</p><div class="chips">'+E.notes[s.act].map(([id,ref,body])=>btn('select',id,ref+' · '+body,'paperchip '+(s.selected===id?'on':''))).join('')+'</div><div class="readout">'+(chosen?'Draft · '+chosen[1]+' '+chosen[2]:'Choose a note to review.')+'</div><div class="row">'+btn('cite','',s.source?'✓ Source attached':'Stamp source',s.source?'primary':'')+(s.act?btn('supersede','',s.supersede?'✓ Supersedes H7':'Link previous H7',s.supersede?'primary':''):'')+'</div><div class="row"><b>Audience</b>'+['private','crew','town'].map(v=>btn('scope',v,v,s.scope===v?'primary':'')).join('')+'</div><div class="row">'+btn('publish','','Promote reviewed copy','primary')+btn('read','koko','Check Koko’s view')+'</div><div class="ledger-history">'+ledger+'</div>';
  }
  function suitcaseWork(){
    const p=E.packs[s.act],cards=new Map(p.cards);
    if(s.phase==='start')return '<h2>Pack a two-slot summary</h2><p>Drag a slip into the case, or tap it to pack. The recent tail travels separately.</p><div class="chips">'+p.cards.map(([id,label])=>btn('pack',id,label,'paperchip '+(s.packed.includes(id)?'on':''),'draggable="true" aria-pressed="'+s.packed.includes(id)+'"')).join('')+'</div><div class="droptray" id="tray">🧳 '+(s.packed.map(v=>cards.get(v)).join(' · ')||'Drop slips here')+'　'+s.packed.length+'/2</div><p>Retained tail · '+p.tail+'</p>'+btn('compact','','Close case & resume','primary');
    return '<h2>Fresh shift context</h2><div class="readout"><b>Summary</b> · '+(s.summary.map(v=>cards.get(v)).join(' · ')||'empty')+'<br><b>Recent tail</b> · '+p.tail+'</div>'+btn('lookup','','Read referenced archive')+(s.looked?'<p>'+p.record+'</p>':'')+'<div class="chips">'+p.choices.map(([v,label])=>btn('finish',v,label)).join('')+'</div>';
  }
  function reward(){
    const onward=window.SchoolBrief?.courseStep('dream.html#'+key);
    const href=onward?.href||'#'+(keys[keys.indexOf(key)+1]||'conservatory');
    const drawer=s.room==='ledger'?'<button type="button" data-dew-open>Play the Dew Lantern game</button>':'';
    return '<h2>✧ Moonseed earned</h2><p>'+l().name+' · '+count()+' / 6 collected</p><div class="row">'+drawer+
      '<a class="bigbutton" '+(onward?'id="dream-next-study" ':'')+'href="'+clean(href)+'">'+clean(onward?.label||'Continue the journey')+'</a></div>';
  }
  function work(){
    return scene()+'<div class="talk"><span class="face" style="background-image:url(assets/'+r().by.toLowerCase()+'-idle.webp)"></span><div><strong>'+r().by+'</strong><p id="message">'+clean(s.msg||l().goal)+'</p></div></div><div class="work">'+(s.won?reward():({loom:loomWork,ledger:ledgerWork,suitcase:suitcaseWork}[s.room]()))+'<div class="row">'+btn('rewind','','Rewind experiment')+'</div></div>';
  }
  function roomView(){
    return '<div class="heading"><div><div class="kicker">Moonseed Conservatory · Experiment '+(s.act+1)+'</div><h1>'+r().name+'</h1><p>'+l().goal+'</p></div><a class="head-link" href="#conservatory">‹ Garden</a></div>'+(s.room==='ledger'?'<dew-lanterns core-done="'+complete('ledger/1')+'" round="'+(s.act?'dawn':'dusk')+'"></dew-lanterns>':'')+'<div class="game-grid"><section id="station" class="station">'+work()+'</section><aside class="notebook"><span class="mini">'+r().topic+'</span><h2>'+l().name+'</h2><div class="bar steps">'+r().lessons.map((ls,i)=>'<a href="#'+s.room+'/'+(i+1)+'" '+(i===s.act?'aria-current="step"':'')+'>'+ls.name+'</a>').join('')+'</div><details open><summary>Worked example &amp; flow</summary>'+MikoFlow.html(l().model)+'</details><ul class="rlist">'+r().sources.map(ref=>{const [title,by,url]=sources[ref];return '<li><a target="_blank" rel="noopener" href="'+url+'">'+title+'</a><br><small>'+by+'</small></li>';}).join('')+'</ul>'+(s.room==='loom'?'<small>The talk link is an author discussion verified from its publisher description. The paper and Letta article support the mechanism. Game beats are illustrative.</small>':'')+'</aside></div><nav class="garden-rooms" aria-label="Conservatory rooms">'+Object.entries(rooms).map(([id,rm])=>'<a '+(id===s.room?'aria-current="page"':'')+' href="#'+id+'/1">'+rm.icon+' '+rm.name+'</a>').join('')+'</nav>';
  }
  function load(){
    key=location.hash.slice(1);if(!keys.includes(key)){s=null;root.innerHTML=home();document.title='Moonseed Conservatory · Miko Town';}
    else{const [id,n]=key.split('/');events=read('events/'+key);if(!Array.isArray(events))events=[];
      s=E.restore(id,Number(n)-1,events);root.innerHTML=roomView();document.title=l().name+' · Miko Town';}
    window.scrollTo(0,0);
  }
  function apply(action,value,focus){
    if(!s)return;
    if(action==='rewind'){events=[];s=E.fresh(s.room,s.act);}
    else{
      if(s.won)return;
      E.act(s,action,value);events.push([action,value]);if(s.won)save('done/'+key,true);
    }
    save('events/'+key,events);noteTone();document.getElementById('station').innerHTML=work();
    const drawer=root.querySelector('dew-lanterns');
    if(drawer && s.won && key==='ledger/1')drawer.setAttribute('core-done','true');
    document.getElementById('news').textContent=s.msg;
    if(focus){const same=[...root.querySelectorAll('#station [data-act]')].find(b=>b.dataset.act===action&&b.dataset.val===value);
      (same||root.querySelector('#station .bigbutton')||root.querySelector('#station button'))?.focus({preventScroll:true});}
  }
  root.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)apply(b.dataset.act,b.dataset.val,document.activeElement===b);});
  root.addEventListener('click',e=>{
    if(e.target.closest('[data-dew-open]'))root.querySelector('dew-lanterns')?.openDrawer?.();
  });
  root.addEventListener('dragstart',e=>{const b=e.target.closest('[draggable=true]');if(b){e.dataTransfer.setData('text/plain',b.dataset.val);e.dataTransfer.effectAllowed='copy';}});
  root.addEventListener('dragover',e=>{const tray=e.target.closest('#tray');if(tray){e.preventDefault();tray.classList.add('over');}});
  root.addEventListener('dragleave',e=>e.target.closest('#tray')?.classList.remove('over'));
  root.addEventListener('drop',e=>{const tray=e.target.closest('#tray');if(!tray)return;e.preventDefault();tray.classList.remove('over');const id=e.dataTransfer.getData('text/plain');if(s?.room==='suitcase' && E.packs[s.act].cards.some(([v])=>v===id) && !s.packed.includes(id))apply('pack',id,false);});
  document.querySelector('.skip').onclick=e=>{e.preventDefault();root.focus();};
  window.addEventListener('hashchange',load);load();
})();
