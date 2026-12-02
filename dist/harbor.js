'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const data = JSON.parse($('#harbor-data').textContent);
  const missions=window.HarborMissions, engine=window.HarborEngine, flow=window.MikoFlow;
  const esc=flow.clean, cats=['Koko','Michi','Tama'], ranks=['Beginner','Intermediate','Advanced','Expert'];
  const storageKey='miko.harbor.passport.v1';
  let passport={stamps:[],drafts:{},history:{},last:'bell'}, available=true;
  try {
    const prior=JSON.parse(localStorage.getItem(storageKey)||'null');
    if(prior && typeof prior==='object') {
      passport.stamps=Array.isArray(prior.stamps)?[...new Set(prior.stamps.filter(id=>missions.some(m=>m.id===id)))]:[];
      for(const field of ['drafts','history'])if(prior[field]&&typeof prior[field]==='object')passport[field]=prior[field];
      if(missions.some(m=>m.id===prior.last))passport.last=prior.last;
    }
  }catch{available=false;}
  let lastHash=null;
  let current=missions[0], draft, desk=0, run=null, cursor=0, timer=null, benchIndex=0, activeTab='play', displayedPrior=null, replaceIndex=null, pickingReplacement=false;
  function persist(){
    try{localStorage.setItem(storageKey,JSON.stringify(passport));}catch{available=false;}
    if(!available)$('#save-state').textContent='Passport lasts for this session';
  }
  function stopTimer(){clearTimeout(timer);timer=null;}
  const starting=m=>m.kind==='dispatch'?{mode:'solo',entries:[],signed:false}:{actions:[...(m.initial||[])]};
  function sources(list){return list.map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.title)+' ↗</a>').join('');}
  function missionNav(){
    $('#stamp-count').textContent=passport.stamps.length+' / '+missions.length;
    $('#mission-picker').innerHTML=ranks.map(rank=>'<optgroup label="'+rank+'">'+missions.filter(m=>m.rank===rank).map(m=>'<option value="'+m.id+'">'+(passport.stamps.includes(m.id)?'✓ ':'')+esc(m.title)+'</option>').join('')+'</optgroup>').join('');
    $('#mission-picker').value=current.id;
    $('#mission-list').innerHTML=ranks.map(rank=>'<h3 class="rank-label">'+rank+'</h3>'+missions.filter(m=>m.rank===rank).map(m=>'<button class="mission-link" data-mission="'+m.id+'" aria-current="'+(m===current)+'"><span class="stamp">'+(passport.stamps.includes(m.id)?'✦':'◇')+'</span>'+esc(m.title)+'</button>').join('')).join('');
  }
  function saveDraft(){passport.drafts[current.id]=draft;persist();}
  function loadMission(id){
    current=missions.find(m=>m.id===id)||missions[0];passport.last=current.id;stopTimer();run=null;desk=0;replaceIndex=null;pickingReplacement=false;
    const saved=passport.drafts[current.id];
    draft=starting(current);
    if(current.kind==='dispatch' && Array.isArray(saved?.entries)){
      draft.mode=['solo','handoff','swarm'].includes(saved.mode)?saved.mode:'solo';draft.signed=saved.signed===true;
      draft.entries=saved.entries.filter(e=>current.jobs.some(j=>j.id===e?.id)&&Number.isInteger(e.actor)&&e.actor>=0&&e.actor<=2);
    }else if(current.kind!=='dispatch'&&Array.isArray(saved?.actions))draft.actions=saved.actions.filter(id=>current.tools.some(t=>t.id===id)).slice(0,12);
    persist();missionNav();
    $('#mission-rank').textContent=current.rank+' · '+current.topic;$('#mission-title').textContent=current.title;$('#brief').textContent=current.brief;
    $('#contract-text').textContent=current.contract;$('#lesson').textContent=current.lesson;
    const benches={bell:0,satchel:0,seal:2,baton:4,'three-piers':4,pi:0,claude:1,codex:3,bridge:6,receipt:7,'one-pier':4,parade:8};
    $('#mission-sources').innerHTML='<a href="#benches/'+benches[current.id]+'">Visit the related harness workbench</a>'+sources(current.sources)+(current.kind==='dispatch'?'<a href="field-note-03.html">Build this swarm in Python</a>':'');
    $('#mission-example').innerHTML=flow.html(data.examples[current.id]);$('#example-panel').open=true;
    renderKit();radioIdle();
  }
  function radioIdle(){stopTimer();run=null;window.harborDock?.idle();$('#run-cost').textContent='Standing by';$('#radio').innerHTML='<p class="radio-idle">Launch a route to hear the cats report back. Every line comes from the choices on your board.</p>';$('#run-outcome').replaceChildren();}
  function renderKit(){
    const m=current, dispatch=m.kind==='dispatch';
    let board=dispatch?dispatchKit():circuitKit();
    $('#workbench').innerHTML='<div class="bench-inside"><div class="work-title"><h3>'+(dispatch?'Crew dispatch':m.kind==='repair'?'Repair the route':'Build a route')+'</h3><span>'+m.budget+' shells'+(dispatch?' · '+m.deadline+' ticks':'')+'</span></div>'+board+
    '<div class="tools-footer"><button class="primary" id="launch">▶ Launch route</button><button class="secondary" id="undo">Undo last</button><button class="secondary" id="reset">Reset board</button><button class="back-board" id="see-example">Example &amp; flow</button></div><details class="harbor-hint"><summary>Michi’s hint</summary><p>'+esc(m.guide)+'</p></details></div>';
    $('#see-example').onclick=()=>{$('#example-panel').open=true;$('#example-panel summary').focus();$('#example-panel').scrollIntoView({block:'center'});};
    $('#back-to-board').onclick=()=>{$('#launch').focus();$('#workbench').scrollIntoView({block:'center'});};
    $('#launch').onclick=launch;$('#undo').onclick=()=>{(dispatch?draft.entries:draft.actions).pop();changed();};
    $('#reset').onclick=()=>{draft=starting(current);desk=0;replaceIndex=null;pickingReplacement=false;changed();};
    if($('#replace-step'))$('#replace-step').onclick=()=>{pickingReplacement=!pickingReplacement;replaceIndex=null;renderKit();};
    if(dispatch){
      all('[data-mode]').forEach(b=>b.onclick=()=>{draft.mode=b.dataset.mode;if(draft.mode==='solo')desk=0;changed();});
      all('[data-desk]').forEach(b=>b.onclick=()=>{desk=Number(b.dataset.desk);renderKit();});
      all('[data-job]').forEach(b=>b.onclick=()=>{draft.entries.push({id:b.dataset.job,actor:desk});changed();});
      if($('#signed'))$('#signed').onchange=e=>{draft.signed=e.target.checked;saveDraft();radioIdle();};
    }else{
      all('[data-tool]').forEach(b=>b.onclick=()=>{if(replaceIndex!==null){draft.actions[replaceIndex]=b.dataset.tool;replaceIndex=null;pickingReplacement=false;changed();}
        else if(draft.actions.length<12){draft.actions.push(b.dataset.tool);changed();}});
    }
    all('[data-remove]').forEach(b=>b.onclick=()=>{
      const index=Number(b.dataset.remove);
      if(!dispatch && pickingReplacement){replaceIndex=index;renderKit();return;}
      (dispatch?draft.entries:draft.actions).splice(index,1);changed();
    });
  }
  function changed(){saveDraft();renderKit();radioIdle();}
  function commandStrip(entries){
    return '<div class="program">'+(entries.length?entries.map((label,i)=>'<button data-remove="'+i+'" title="Remove this step" aria-label="Remove '+esc(label)+'"><span class="slot-number">'+(i+1)+'</span>'+esc(label)+' ×</button>').join(''):'<span class="empty">The route is empty. Pick a tool or a job above.</span>')+'</div>';
  }
  function circuitKit(){
    const m=current;
    return '<p class="helper">'+(m.kind==='repair'?'The route below contains a broken step. Run it to see the fault. Remove a step or rebuild the route.':'Tap tools to build the route in order. Tap a step on your route to remove it.')+'</p><div class="kit">'+m.tools.map(t=>'<button data-tool="'+t.id+'" title="'+esc(t.help)+'">'+esc(t.label)+' <small>◈ '+t.cost+'</small></button>').join('')+'</div><span class="label-lite">Your tool sequence</span>'+commandStrip(draft.actions.map(id=>m.tools.find(t=>t.id===id).label))+
      (m.kind==='repair'?'<button class="secondary repair-toggle" id="replace-step" aria-pressed="'+pickingReplacement+'">'+(pickingReplacement?'Cancel replacement':'Replace one step')+'</button>':'')+
      (pickingReplacement?'<p class="helper" role="status">'+(replaceIndex===null?'Select the broken step on your route.':'Choose its replacement from the tool kit.')+'</p>':'');
  }
  const modes={solo:['Solo','Koko runs jobs in order. No dispatch fee.'],handoff:['Handoff','One cat owns the case at a time. Changing desks costs one tick and one shell.'],swarm:['Swarm','Each desk works in parallel when dependencies permit. Launch and join each take one tick. Pay one shell per active desk plus one for the join.']};
  function dispatchKit(){
    const m=current, used=new Set(draft.entries.map(e=>e.id)), chosen=draft.mode==='solo'?0:desk;
    let html='<p class="helper">Choose an approach, select a desk, then tap a job to assign it. Issue prerequisites before their dependents.</p><div class="mode-switch">'+Object.entries(modes).map(([k,v])=>'<button data-mode="'+k+'" aria-pressed="'+(k===draft.mode)+'">'+v[0]+'</button>').join('')+'</div><p class="helper">'+modes[draft.mode][1]+'</p><div class="desks">';
    cats.forEach((cat,i)=>{const on=chosen===i, count=draft.entries.filter(e=>(draft.mode==='solo'?0:e.actor)===i).length;html+='<div class="desk '+(on?'active':'')+'"><div class="desk-head"><b>'+cat+'</b><small>'+count+' jobs</small></div><button data-desk="'+i+'" aria-pressed="'+on+'" '+(draft.mode==='solo'&&i?'disabled':'')+'>'+(on?'Selected':'Use desk')+'</button></div>';});
    html+='</div><span class="label-lite">Assign to '+cats[chosen]+'</span><div class="kit">'+m.jobs.map(j=>'<button data-job="'+j.id+'" '+(used.has(j.id)?'disabled':'')+' title="'+esc(j.needs.length?'Needs '+j.needs.join(', '):'Independent job')+'">'+esc(j.label)+' <small>'+j.duration+' ticks</small></button>').join('')+'</div><span class="label-lite">Dispatch order</span>'+commandStrip(draft.entries.map(e=>cats[draft.mode==='solo'?0:e.actor]+' · '+m.jobs.find(j=>j.id===e.id).label));
    if(m.evidence)html+='<label class="receipt-check"><input id="signed" type="checkbox" '+(draft.signed?'checked':'')+'> Return signed source slips with the bulletin</label>';
    return html;
  }
  function launch(){
    stopTimer();run=current.kind==='dispatch'?engine.dispatch(current,draft):engine.circuit(current,draft.actions);cursor=0;
    displayedPrior=Array.isArray(passport.history[current.id])?passport.history[current.id].at(-1):null;
    const outcome={mode:current.kind==='dispatch'?draft.mode:'Route',ticks:run.ticks,spent:run.spent,ok:run.ok};
    passport.history[current.id]=[...(Array.isArray(passport.history[current.id])?passport.history[current.id]:[]),outcome].slice(-4);
    if(run.ok&&!passport.stamps.includes(current.id))passport.stamps.push(current.id);
    persist();missionNav();showRadio();
    $('#run-window').scrollIntoView({block:'nearest',behavior:'instant'});
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){cursor=run.events.length;showRadio();}
    else autoplay();
  }
  function autoplay(){if(!run||cursor>=run.events.length)return;timer=setTimeout(()=>{cursor++;showRadio();autoplay();},420);}
  function timeline(){
    if(current.kind!=='dispatch'||!run.events.length)return '';
    const ends=run.events.filter(e=>e.phase==='end'),starts=run.events.filter(e=>e.phase==='start');
    const boundary=(run.events[cursor-1]?.tick??0),period=Math.max(1,...ends.map(e=>e.tick));
    const cells=[];
    for(let t=0;t<period;t++){
      const cellsAt=cats.map((_,actor)=>starts.some(s=>s.actor===actor&&s.tick<=t&&s.tick+current.jobs.find(j=>j.label===s.label).duration>t));
      cells.push('<span class="track-col" title="Tick '+t+'">'+cellsAt.map(on=>'<span class="'+(on&&t<=boundary?'on':'')+'"></span>').join('')+'</span>');
    }
    return '<div class="chart-row" role="img" aria-label="Worker activity chart by tick. The event log below includes exact times.">'+cells.join('')+'</div><div class="radio-chips">'+cats.map((c,i)=>'<span><i class="dock-marker m'+i+'"></i>'+c+'</span>').join('')+'</div>';
  }
  function stageForEvent(event){
    if(event.blocked)return null;
    const mappings={
      bell:{read:1,file:2,announce:3},satchel:{goal:0,tide:1,compress:2,route:3},
      seal:{draft:0,preview:1,seal:2,send:3},baton:{brief:1,transfer:2,lookup:3,close:3},
      pi:{start:0,steer:1,result:2,pick:3,deliver:3},claude:{repro:0,helper:1,inspect:1,edit:2,test:3,finish:3},
      codex:{resume:1,follow:1,read:2,show:3},receipt:{restore:0,key:1,reconcile:2,return:3}
    };
    if(current.kind!=='dispatch'){
      const step=current.tools.find(t=>t.label===event.label);
      return step?mappings[current.id]?.[step.id]??null:null;
    }
    if(event.label==='Dispatch envelopes')return 0;
    if(event.label==='Join reports')return data.examples[current.id].stages.length-1;
    const job=current.jobs.find(j=>j.label===event.label);
    const stageJobs={'three-piers':{north:1,east:2,west:3},bridge:{planks:1,rope:2,inspect:3,light:4},'one-pier':{lookup:0,translate:1,check:2},parade:{tide:1,times:2,verify:3,publish:4}};
    return job?stageJobs[current.id]?.[job.id]??null:null;
  }
  function showRadio(){
    const finished=cursor>=run.events.length;
    const seen=run.events.slice(0,cursor),last=seen.at(-1);
    const count=current.kind==='dispatch'&&draft.mode!=='solo'?3:1;
    const progress=cats.map((_,i)=>{
      const total=run.events.filter(e=>e.actor===i).length;
      return total?seen.filter(e=>e.actor===i).length/total:0;
    });
    window.harborDock?.set(progress,last?.actor??0,count,last?.blocked===true,finished&&run.ok);
    const example=$('#mission-example town-flow');
    if(last && example){const stage=stageForEvent(last);if(stage!==null)example.select(stage);}
    $('#run-cost').textContent=finished?run.ticks+' ticks · '+run.spent+' shells':cursor+' / '+run.events.length+' events';
    const lines=run.events.slice(0,cursor).map(e=>'<div class="radio-line '+(e.blocked?'blocked':'')+'"><time>T '+e.tick+'</time><div><strong>'+esc(cats[e.actor]+' · '+e.label)+'</strong><p>'+esc(e.note)+'</p></div></div>').join('');
    $('#radio').innerHTML=timeline()+(lines||'<p class="radio-idle">'+(finished?'No legal moves were dispatched.':'The cats are setting off…')+'</p>')+(finished?'':'<div class="radio-controls"><button id="step-radio">Next event</button><button id="skip-radio">Show full trace</button></div>');
    if(!finished){$('#run-outcome').replaceChildren();$('#step-radio').onclick=()=>{stopTimer();cursor++;showRadio();};$('#skip-radio').onclick=()=>{stopTimer();cursor=run.events.length;showRadio();};return;}
    const next=missions[missions.indexOf(current)+1];
    const comparison=displayedPrior?'<p class="previous">Previous '+esc(displayedPrior.mode)+' run · '+displayedPrior.ticks+' ticks · '+displayedPrior.spent+' shells · '+(displayedPrior.ok?'passed':'missed')+'</p>':'';
    $('#run-outcome').innerHTML='<div class="outcome '+(run.ok?'win':'')+'"><h4>'+(run.ok?'✦ '+esc(current.badge)+' stamp':'The cats found a snag')+'</h4><p>'+esc(run.message)+'</p>'+comparison+'<div class="review-actions"><button class="secondary" id="revise">Edit this route</button>'+(run.ok&&next?'<button class="primary" data-mission="'+next.id+'">Next mission</button>':'')+'</div></div>';
    const study=run.ok && window.SchoolBrief?.courseStep?.('harbor.html#sail/'+current.id);
    if(study){
      const actions=$('#run-outcome .review-actions'),link=document.createElement('a');
      link.id='harbor-next-study';link.className='primary';link.href=study.href;link.textContent=study.label;
      actions.querySelector('[data-mission]')?.remove();actions.prepend(link);
    }
    $('#revise').onclick=()=>{$('#workbench').scrollIntoView({block:'center'});$('#launch').focus({preventScroll:true});};
  }
  function referenceFlow(entry){
    const stages=entry.flow.map((label,i)=>({label,detail:entry.flowDetails?.[i]||entry.steps?.[i]||('Follow “'+label+'” in the worked example above.')}));
    return flow.html({example:entry.example,stages,parallel:entry.parallel,returnTo:entry.returnTo});
  }
  function renderBench(){
    const profiles=data.handbook.profiles,p=profiles[benchIndex];
    $('#bench-tabs').innerHTML=profiles.map((v,i)=>'<button data-bench="'+i+'" aria-pressed="'+(i===benchIndex)+'">'+esc(v.name)+'</button>').join('');
    $('#bench-detail').innerHTML='<article class="bench-panel"><div class="eyebrow">Real-world approach</div><h2>'+esc(p.name)+'</h2><p>'+esc(p.subtitle)+'</p>'+referenceFlow(p)+'<section><h3>How a request moves</h3><ol>'+p.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></section>'+[['Build it',p.build],['Try it',p.use],['Trade-off',p.tradeoff]].map(([k,v])=>'<section><h3>'+k+'</h3><p>'+esc(v)+'</p></section>').join('')+'<div class="sources">'+sources(p.sources)+'</div></article>';
    const selector=$('#compare-system');
    const previous=selector.value;
    selector.innerHTML=profiles.map((profile,i)=>i===benchIndex?'':'<option value="'+i+'">'+esc(profile.name)+'</option>').join('');
    if(previous!==''&&Number(previous)!==benchIndex)selector.value=previous;
    function compare(){
      $('#compare-cards').innerHTML=[p,profiles[Number(selector.value)]].map(profile=>{
        const info=data.comparisons[profile.name];
        const example={example:'Which gate opens today? Both files mention a gate, but only the dated East Gate notice is current.',stages:[{label:'Give fixture',detail:'Michi supplies only the two toy notices and the gate question.'},{label:'Inspect evidence',detail:info.fixture},{label:'Control the run',detail:info.control},{label:'Check East Gate',detail:'The response must name East Gate and cite the dated notice.'}]};
        return '<article><h4>'+esc(profile.name)+'</h4><p>'+esc(info.fixture)+'</p><p>'+esc(info.control)+'</p><details><summary>Trace this example</summary>'+flow.html(example)+'</details><div class="sources"><a href="#sail/'+info.mission+'">Play this pattern</a>'+sources(profile.sources.slice(0,1))+'</div></article>';
      }).join('');
    }
    selector.onchange=compare;compare();
    all('[data-bench]').forEach(b=>b.onclick=()=>{location.hash='benches/'+b.dataset.bench;});
  }
  function renderResearch(){
    const term=$('#research-search').value.toLowerCase().trim();
    const match=v=>JSON.stringify(v).toLowerCase().includes(term);
    const papers=data.handbook.papers.filter(match).map(p=>'<details class="research-item"><summary>'+esc(p.title)+'</summary><span class="tiny">'+esc(p.kind)+'</span><p>'+esc(p.claim)+'</p>'+referenceFlow(p)+'<p><strong>In the source.</strong> '+esc(p.experiment)+'</p><div class="sources">'+sources([{title:'Read the original',url:p.url}])+'</div></details>');
    const terms=data.handbook.glossary.filter(match).map(g=>'<details class="research-item"><summary>'+esc(g.term)+'</summary><p>'+esc(g.definition)+'</p>'+referenceFlow(g)+'<div class="sources">'+sources(g.sources)+'</div></details>');
    $('#research-cards').innerHTML=[...papers,...terms].join('')||'<p>No entries match that search.</p>';
  }
  function navigate(){
    stopTimer();const [page,id]=location.hash.slice(1).split('/');
    activeTab=page==='benches'?'benches':page==='research'?'research':'play';
    $('#play-view').hidden=activeTab!=='play';$('#bench-view').hidden=activeTab!=='benches';$('#research-view').hidden=activeTab!=='research';
    for(const name of ['play','benches','research']){const el=$('#nav-'+name);if(name===activeTab)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');}
    if(activeTab==='play')loadMission(id||passport.last);
    if(activeTab==='benches'){const n=Number(id||0);benchIndex=Number.isInteger(n)&&n>=0&&n<data.handbook.profiles.length?n:0;renderBench();}
    if(activeTab==='research')renderResearch();
    if(lastHash!==null && lastHash!==location.hash){
      if(activeTab==='play')$('#mission').scrollIntoView({block:'start'});
      else if(page==='research'||!id)window.scrollTo(0,0);
    }
    lastHash=location.hash;
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-mission]');if(b)location.hash='sail/'+b.dataset.mission;});
  $('#mission-picker').onchange=e=>location.hash='sail/'+e.target.value;
  $('#research-search').oninput=renderResearch;
  missionNav();navigate();window.addEventListener('hashchange',navigate);
})();
