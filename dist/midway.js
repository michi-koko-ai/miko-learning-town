(() => {
  'use strict';
  const {booths,sources}=MidwayBooks, E=MidwayEngine, names=Object.keys(booths), media=window.MidwayMedia;
  const root=document.getElementById('view'), audio=document.getElementById('audio');
  const store='miko-midway-1', sessions=new Map(), validKey=/^(pond|theater|bells|rail)\/[1-3]$/;
  let saved={};
  try{saved=JSON.parse(localStorage.getItem(store))||{};}catch{}
  const safeList=list=>new Set(Array.isArray(list)?list.filter(x=>typeof x==='string'&&validKey.test(x)):[]);
  const tickets=safeList(saved.tickets), exposed=safeList(saved.exposed);
  let sound=saved.sound===true, ctx, s=null, page='', filter='all';
  function persist(){try{localStorage.setItem(store,JSON.stringify({tickets:[...tickets],exposed:[...exposed],sound}));}catch{}}
  function chime(n=0){if(!sound)return;try{ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume().catch(()=>{});const gain=ctx.createGain(),o=ctx.createOscillator(),t=ctx.currentTime;gain.gain.setValueAtTime(.044,t);gain.gain.exponentialRampToValueAtTime(.001,t+.22);o.frequency.value=[392,494,587,784][n%4];o.connect(gain);gain.connect(ctx.destination);o.start(t);o.stop(t+.23);}catch{}}
  function soundLabel(){audio.textContent=sound?'Sound on':'Sound off';audio.setAttribute('aria-pressed',String(sound));}
  audio.onclick=()=>{sound=!sound;soundLabel();persist();chime();};soundLabel();
  const key=(id,i)=>id+'/'+(i+1), href=(id,i)=>'#'+key(id,i);
  const lesson=()=>booths[s.id].lessons[s.round], currentKey=()=>key(s.id,s.round);
  const order=[0,1,2].flatMap(i=>names.map(id=>key(id,i)));
  function nextTicket(){return order.find(k=>!tickets.has(k))||order[0];}
  const button=(action,value,label,active=false,style='')=>'<button class="opt '+style+(active?' on':'')+'" data-action="'+action+'" data-value="'+value+'"'+(active?' aria-pressed="true"':'')+'>'+label+'</button>';
  const link=(url,text)=>'<a href="'+url+'" target="_blank" rel="noopener">'+text+'</a>';
  function stamps(){return '<div class="stamps" aria-label="'+tickets.size+' of 12 tickets"><span>'+tickets.size+' / 12 tickets</span> '+order.map(k=>'<i aria-hidden="true" class="'+(tickets.has(k)?'on':'')+'">'+(tickets.has(k)?'★':'☆')+'</i>').join('')+'</div>';}
  function heading(title,sub,tag,back=false){return '<div class="heading"><div><div class="kicker">'+tag+'</div><h1>'+title+'</h1><p class="quiet">'+sub+'</p></div>'+(back?'<a class="head-link" href="#midway">‹ Midway</a>':'')+'</div>';}
  function home(){
    const next=nextTicket(),[id,round]=next.split('/'), start=booths[id].lessons[Number(round)-1];
    return heading('Moonlight Midway','Four little games about the systems behind AI agents. Pick a lantern to play.','Miko Learning Town')+
      '<div class="home-grid"><div class="hero" aria-label="Four illuminated booths along the moonlit promenade">'+names.map(id=>'<a class="pin pin-'+id+'" href="'+href(id,0)+'">'+booths[id].icon+' '+({pond:'Pond',theater:'Theater',bells:'Bells',rail:'Rail'}[id])+'</a>').join('')+'</div><aside class="ticket"><div class="mini">Your midway pass</div><h2>'+start.title+'</h2><p>'+start.goal+'</p><a class="bigbutton" href="#'+next+'">'+(tickets.size===12?'Revisit':'Play')+' '+booths[id].short+'</a><div class="stamp-counter">'+stamps()+'</div><p class="tail">New tickets last for this visit. You can visit the booths in any order.</p><a href="#shelf">Visit the reading tent</a><a href="#moonclock" class="garden-ticket"><span>◷</span><span><b>Moonclock Mail Train</b><small>Catch the wait that went missing</small></span></a><a href="dream.html" class="garden-ticket"><span>❧</span><span><b>Moonseed Conservatory</b><small>Six more memory experiments</small></span></a></aside></div><h2 class="section-title">Choose a booth</h2><div class="booths">'+names.map(id=>{const b=booths[id];return '<a class="booth-card" href="'+href(id,0)+'"><img alt="" src="assets/midway-'+id+'.webp"><div><span class="mini">'+b.topic+'</span><strong>'+b.short+'</strong><small>'+b.blurb+'</small></div></a>';}).join('')+'</div>';
  }
  function shelf(){
    const ids=filter==='all'?names:[filter];
    const refs=[...new Set(ids.flatMap(id=>booths[id].lessons.flatMap(l=>l.refs)))];
    const box=(title,tag,body,links)=>'<article class="reader"><div class="mini">'+tag+'</div><h2>'+title+'</h2><p>'+body+'</p>'+links+'</article>';
    const gardenLink=filter==='pond'||filter==='all'?'<p><a href="dream.html#ledger/1">Try private and shared memory at the Glasshouse Ledger</a></p>':'';
    return heading('The reading tent','Read the evidence, try an example, then take it back to the game.','Moonlight Midway',true)+gardenLink+'<div class="bar">'+['all',...names].map(id=>button('filter',id,id==='all'?'All booths':booths[id].short,id===filter)).join('')+'</div><section class="shelf"><h2>Watch and discuss</h2><div class="shelf-boxes">'+media.filter(m=>ids.includes(m.booth)).map(m=>box(m.title,m.medium,'<b>'+m.by+'</b><br>'+m.try+'<br><small>'+m.note+'</small>',link(m.url,'Open original')+link(m.companion,m.label)+'<a href="'+href(m.booth,m.booth==='bells'?2:1)+'">Play the booth</a>')).join('')+(filter==='rail'?'<p>Read the two original serving papers below and compare their roles in the railway.</p>':'')+'</div></section><section class="shelf"><h2>Papers, engineering blogs and docs</h2><div class="shelf-boxes">'+refs.map(ref=>{const [title,tag,url,body]=sources[ref];return box(title,tag,body,link(url,'Read source'));}).join('')+'</div></section>';
  }
  function prop(action,value,label,x,y,classes='',disabled=false){return '<button class="prop '+classes+'" data-action="'+action+'" data-value="'+value+'" style="left:'+x+'%;top:'+y+'%"'+(disabled?' disabled':'')+'>'+label+'</button>';}
  function scenery(){
    const b=booths[s.id], cat=b.guide.toLowerCase();
    let props='',machine='',carry='';
    if(s.id==='pond'){
      const xy=[[21,47],[47,39],[65,63],[83,45]];
      props=E.visible(s).map(r=>{const i=r[0].charCodeAt(0)-65;return prop('inspect',r[0],'✧ '+r[0],...xy[i],'firefly '+(s.jar.includes(r[0])?'caught':''));}).join('');
      machine=s.selected?button('keep','','Catch slip',false,'booth-action'):'';
      carry=(s.jar.length?'Jar · '+s.jar.join(' + '):'Empty jar')+' / '+E.pond[s.round].capacity;
    }else if(s.id==='theater'){
      const items=s.round===0?[['tower','Tower'],['count','Count']]:s.round===1?[['moon','Moon ID'],['sun','Sun ID']]:[['key','Sale key']];
      props=items.map(([v,label],i)=>prop('cycle',v,'⚙ '+label,items.length===1?50:32+36*i,53)).join('');
      machine=button('crank','','Pull crank',false,'booth-action');carry=s.round===2?'Printed tickets · '+s.ledger.length:'Puppet controls';
    }else if(s.id==='bells'){
      props=[20,40,60,80].map((v,i)=>prop('cut',String(v),'♫ '+v,17+i*22,48,s.cut===v?'on':'',s.locked)).join('');
      machine=!s.locked?button('rehearse','','Play rehearsal',false,'booth-action'):'';carry=s.locked?'Opening-night reel':'Cutoff · '+s.cut;
    }else{
      props=E.trains[s.round].riders.map(([name],i)=>s.remaining[i]&&!s.active.includes(i)?prop('board',i,'🎫 '+name,18+i*31,42):'').join('');
      props+=s.active.map((i,n)=>'<span class="track-token" style="left:'+(26+n*31)+'%">🚃 '+E.trains[s.round].riders[i][0]+'</span>').join('');
      machine=button('whistle','','Blow whistle',false,'booth-action');carry='Beat '+s.beat+' / '+E.trains[s.round].deadline;
    }
    const pondX=s.id==='pond'&&s.selected?{A:14,B:36,C:54,D:71}[s.selected]:8;
    return '<div class="stage stage-'+s.id+'"><span class="stageTag">'+b.icon+' '+b.short+'</span><span class="prop-note">'+carry+'</span>'+props+'<span aria-hidden="true" class="cat '+cat+(s.won?' waving':'')+'" style="left:'+pondX+'%"></span>'+(!s.won?machine:'')+'</div>';
  }
  function pondWork(){
    const p=E.pond[s.round],r=p.records.find(r=>r[0]===s.selected);
    return '<h2>Lantern net</h2><div class="row">'+button('lens','word','Word · '+p.query,s.lens==='word')+button('lens','meaning','Meaning · '+p.tag,s.lens==='meaning')+'</div><p>'+(r?'<b>Slip '+r[0]+'</b> · '+r[1]+' · '+r[2]:'Tap a glowing letter on the pond to inspect the memory. Change lenses to see another set.')+'</p><div class="row"><b>Evidence jar</b>'+s.jar.map(v=>button('drop',v,'Release '+v)).join('')+(s.jar.length?'':'<span>Empty</span>')+'</div>'+button('submit','',s.jar.length?'Present evidence':'Report missing evidence',false,'primary');
  }
  const socketOptions={tower:[['west','West'],['east','East']],count:[['text','“2” string'],['one','1 integer'],['two','2 integer']],moon:[['S4','S4'],['M7','M7']],sun:[['M7','M7'],['S4','S4']],key:[['K18','Fresh K18'],['K17','Original K17']]};
  const socketValue=f=>f==='moon'?s.plugs[0]:f==='sun'?s.plugs[1]:s[f];
  function socket(field,label){return '<div class="socket"><strong>'+label+'</strong><div class="options">'+socketOptions[field].map(([v,n])=>button('socket',field+'/'+v,n,socketValue(field)===v)).join('')+'</div></div>';}
  function theaterWork(){
    const boxes=[()=>socket('tower','Tower socket')+socket('count','Ring count socket'),()=>socket('moon','Moon output · tagged M7')+socket('sun','Sun output · tagged S4'),()=>s.phase==='retry'?socket('key','Business key on retry'):'<p>First call requests one ticket for sale K17. Pull the crank to send it to the printer.</p>'];
    const intro=['Guest ticket · ring the East bell twice.','Incoming slips · Sun S4 arrived first, then Moon M7.','The printer keeps a ledger across delivery attempts.'][s.round];
    return '<h2>Puppet wiring bench</h2><p>'+intro+'</p><div class="workshop">'+boxes[s.round]()+'</div><div class="trace row"><b>Trace</b> '+(s.trace.length?s.trace.map(t=>'<span>'+t+'</span>').join(' '):'Waiting for crank')+'</div>'+button('crank','','Test wiring',false,'primary');
  }
  function reel(cases){return '<div class="reel">'+cases.map(([score,needed],i)=>'<span class="case '+((score>=s.cut)===Boolean(needed)?'hit':'miss')+'">#'+(i+1)+' · '+score+' · '+(needed?'help':'routine')+' · '+(score>=s.cut?'rings':'quiet')+'</span>').join('')+'</div>';}
  function bellWork(){
    const r=E.bells[s.round], cases=s.locked?r.audit:r.dev,g=E.grade(cases,s.cut);
    return '<h2>'+(s.locked?'Opening-night reel':'Rehearsal reel')+'</h2><p><b>Gate</b> · At least '+r.minHits+' hits and at most '+r.maxFP+' false '+(r.maxFP===1?'alarm':'alarms')+'.</p>'+
    ((s.locked||s.rehearsed)?reel(cases)+'<div class="row"><b>Hits '+g.tp+'</b><span>Misses '+g.fn+'</span><span>False alarms '+g.fp+'</span></div><p>Precision · '+(g.tp+g.fp?g.tp+'/'+(g.tp+g.fp):'undefined, no rings')+'　Recall · '+g.tp+'/'+(g.tp+g.fn)+'</p>':'<p>Tap a numbered bell to set the minimum score that rings. Play the reel to compare the sounds with the labels.</p>')+
    (!s.locked?button('lock','','Lock cutoff & open reel',false,'primary'):'<div class="row">'+button('verdict','open','Open the show',false,'primary')+button('verdict','hold','Hold for review')+'</div>')+
    (s.practice?'<p class="tail">This reel has been opened before on this device. Its score is a practice result.</p>':'');
  }
  function railWork(){
    const r=E.trains[s.round];
    return '<h2>Conductor’s timetable</h2><p>Seats '+s.active.length+'/2 · Reserved cache '+E.used(s)+'/'+r.blocks+' blocks</p><div class="rows">'+r.riders.map(([name,arr,tokens,blocks],i)=>'<div class="rider"><b>'+name+'</b><span>'+s.remaining[i]+'/'+tokens+' tokens left</span><span>'+blocks+' block'+(blocks===1?'':'s')+' · arrives '+arr+'</span></div>').join('')+'</div><div class="trace row"><b>Whistles</b> '+(s.history.length?s.history.map((n,i)=>'<span>'+(i+1)+' · '+n+'</span>').join(' '):'No departures yet')+'</div><p class="tail">Each occupied seat produces one token per whistle. Time, seats and blocks are game units.</p>';
  }
  function note(){
    const b=booths[s.id],l=lesson(), m=media.find(m=>m.booth===s.id);
    return '<aside class="notebook"><span class="mini">'+b.topic+'</span><h2>'+l.title+'</h2><p class="goal">'+l.goal+'</p><div class="bar steps">'+b.lessons.map((q,i)=>'<a href="'+href(s.id,i)+'" '+(i===s.round?'aria-current="step"':'')+' title="'+q.title+'">'+(tickets.has(key(s.id,i))?'★ ':'')+'Act '+(i+1)+'</a>').join('')+'</div><details open><summary>Worked example &amp; flow</summary>'+MikoFlow.html(l.model)+'</details><ul class="rlist">'+l.refs.map(ref=>'<li>'+link(sources[ref][2],sources[ref][0])+'</li>').join('')+(m?'<li>'+link(m.url,m.medium+' · '+m.title)+'</li>':'')+'</ul><a class="small-link" href="#shelf/'+s.id+'">Explore these sources</a></aside>';
  }
  function playBody(){
    const b=booths[s.id], name=b.guide;
    const next=s.round<2?key(s.id,s.round+1):nextTicket();
    return scenery()+'<div class="talk"><span class="face" style="background-image:url(assets/'+name.toLowerCase()+'-idle.webp)" aria-hidden="true"></span><div><strong>'+name+'</strong><p role="status" id="message">'+(s.message||lesson().goal)+'</p></div></div><div class="work">'+(s.won?'<div class="ticket-won"><h2>★ Ticket earned</h2><p>'+lesson().title+' · '+tickets.size+' of 12 tickets</p><div class="row"><a class="bigbutton" href="#'+next+'">Play next act</a><a href="#midway">Midway map</a></div></div>':({pond:pondWork,theater:theaterWork,bells:bellWork,rail:railWork}[s.id]()))+'<div class="row">'+button('rewind','','Rewind this act')+'</div></div>';
  }
  let closePost;
  function load(){
    const [id,act]=location.hash.slice(1).split('/');
    if(id==='main' && root.childElementCount)return;
    closePost?.();
    closePost=undefined;
    s=null;page=id;filter='all';
    if(id==='moonclock'){
      document.title='The Moonclock Mail Train · Miko Town';
      root.innerHTML='<p role="status">Opening the mail platform…</p>';
      import('./moonclock.mjs').then(({openPost})=>{
        if(page!=='moonclock')return;
        closePost?.();
        closePost=openPost(root,chime);
      }).catch(()=>{
        if(page!=='moonclock')return;
        root.innerHTML='<p>The platform could not open. <button id="retry-post">Reopen the platform</button></p>';
        document.getElementById('retry-post').onclick=()=>location.reload();
      });
      window.scrollTo(0,0);
      return;
    }
    if(id==='shelf'){filter=names.includes(act)?act:'all';root.innerHTML=shelf();}
    else if(names.includes(id)){
      const index=/^[1-3]$/.test(act)?Number(act)-1:0,k=key(id,index);
      if(!sessions.has(k)){const fresh=E.state(id,index);fresh.practice=exposed.has(k);sessions.set(k,fresh);}
      s=sessions.get(k);
      root.innerHTML=heading(booths[id].title,booths[id].blurb,'Moonlight Midway · Act '+(index+1),true)+'<div class="game-grid"><section id="station" class="station" aria-label="Playable booth">'+playBody()+'</section>'+note()+'</div>';
    }else root.innerHTML=home();
    document.title=(s?booths[s.id].title:page==='shelf'?'Reading tent':'Moonlight Midway')+' · Miko Town';
    window.scrollTo(0,0);
  }
  root.addEventListener('click',e=>{
    const el=e.target.closest('button[data-action]');if(!el)return;
    let {action,value}=el.dataset;
    if(action==='filter'){if(value===filter)return;location.hash=value==='all'?'shelf':'shelf/'+value;return;}
    if(!s)return;
    if(action==='cycle'){
      const opts=socketOptions[value];const next=opts[(opts.findIndex(([v])=>v===socketValue(value))+1)%opts.length][0];
      action='socket';value=value+'/'+next;
    }
    if(action==='rewind'){
      const k=currentKey();s=E.state(s.id,s.round);s.practice=exposed.has(k);sessions.set(k,s);
    }else{
      const wasWon=s.won,wasLocked=s.locked;
      E.act(s,action,value);
      if(s.locked&&!wasLocked){exposed.add(currentKey());persist();}
      if(s.won&&!wasWon){tickets.add(currentKey());persist();chime(3);}
      else if(action==='rehearse'&&s.rehearsed){E.bells[s.round].dev.forEach(([score],i)=>{if(score>=s.cut)setTimeout(()=>chime(i),i*110);});}
      else chime(s.round);
    }
    const oldFocus=document.activeElement===el;
    document.getElementById('station').innerHTML=playBody();
    document.getElementById('announcement').textContent=s.message;
    if(s.won){const step=root.querySelector('.steps a[aria-current]');if(step&&!step.textContent.includes('★'))step.textContent='★ '+step.textContent;}
    if(oldFocus){const replacement=[...root.querySelectorAll('#station [data-action]')].find(b=>b.dataset.action===el.dataset.action&&b.dataset.value===el.dataset.value);
      (replacement||root.querySelector('#station .bigbutton')||root.querySelector('#station button'))?.focus({preventScroll:true});}
  });
  document.querySelector('.skip').onclick=e=>{e.preventDefault();document.getElementById('main').focus();};
  window.addEventListener('hashchange',load);load();
})();
