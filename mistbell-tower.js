window.MistbellTower = {
  mount(root, floor, grade) {
    const game=window.Mistbell, f=game.floors[floor], key='miko-mistbell-v1/'+floor;
    let s=game.start(floor), moves=[], api='claude', practice=false, lastMessage='';
    // Rebuild the run from accepted inputs rather than trusting a saved verdict.
    try {
      const saved=JSON.parse(localStorage.getItem(key));
      if (saved && Array.isArray(saved.moves) && saved.moves.length<=16) {
        let candidate=game.start(floor,saved.limit);
        for(const action of saved.moves){
          const r=game.move(candidate,action);if(!r.ok || r.state.outcome)throw Error('Invalid unfinished run');
          candidate=r.state;
        }
        s=candidate;moves=[...saved.moves];
      }
    } catch {}
    function save(){
      if(practice)return;
      try {
        if(s.outcome)localStorage.removeItem(key);
        else localStorage.setItem(key,JSON.stringify({limit:s.maxTurns,moves}));
      } catch {}
    }
    const el=(tag,text,cls)=>{
      const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;
    };
    const button=(label,id,run)=>{
      const b=el('button',label);b.type='button';b.dataset.mist=id;b.onclick=run;return b;
    };
    const picture=el('img');picture.src='assets/mistbell-tower.webp';picture.alt='Michi holds a ferry timetable while Koko reaches for the bell above a foggy harbor.';
    const lookout=el('div',undefined,'mist-lookout'), ward=el('span',undefined,'mist-ward');
    lookout.append(picture,ward);
    const heading=el('h4','Mistbell Tower · '+f.name);
    const ladder=el('ol',undefined,'mist-ladder');ladder.setAttribute('aria-label','Tower floors');
    for(const level of Object.values(game.floors)){
      const li=el('li',level.number+' · '+level.name);if(level.number===f.number)li.setAttribute('aria-current','step');ladder.append(li);
    }
    const stage=el('div',undefined,'mist-stage'), feedback=el('p',undefined,'mist-feedback');
    feedback.setAttribute('role','status');
    const records=el('details'), summary=el('summary','Inspect the run and provider fields');
    const tabs=el('div',undefined,'mist-bank'), code=el('pre'), history=el('ol',undefined,'mist-events');
    for(const [id,label] of [['claude','Claude Messages'],['openai','OpenAI Responses']])
      tabs.append(button(label,id,()=>{api=id;details();}));
    records.append(summary,el('p','Illustrative fields for this event. The town simulates both interfaces locally.'),tabs,code,history);
    root.append(lookout,heading,ladder,el('p',f.problem),stage,feedback,records);
    function details(){
      code.textContent=JSON.stringify(game.envelope(s,api),null,2);
      for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.mist===api));
      history.replaceChildren(...s.events.map(e=>el('li',e.actor+' · '+e.text)));
    }
    function play(action){
      const result=game.move(s,action);
      if(!result.ok){feedback.textContent=result.text;return;}
      s=result.state;moves.push(action);save();lastMessage=result.text;
      render();
      if(s.outcome && !practice){
        grade(true,f.charm+' earned. '+result.text);
      }else{
        stage.querySelector('[data-event-title]')?.focus({preventScroll:true});
      }
    }
    function download(){
      const blob=new Blob([JSON.stringify({version:1,floor,turnCap:s.maxTurns,readCap:f.reads,moves,events:s.events,receipts:s.receipts,outcome:s.outcome},null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob),link=el('a');link.href=url;link.download='mistbell-'+floor+'-receipt.json';
      link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    function render(){
      const t=s.scene, other=s.maxTurns===3?4:3, bank=el('div',undefined,'mist-bank');
      lookout.dataset.cleared=String(Boolean(s.outcome));
      lookout.style.setProperty('--mist',s.outcome?'0':s.receipts.length?'.17':'.34');
      ward.textContent=s.outcome?'✧ '+f.spirit+' gives you the '+f.charm:f.spirit+' guards floor '+f.number;
      const counters=el('p','Model turns '+s.turns+' / '+s.maxTurns+' · Tool reads '+s.reads+' / '+f.reads,'mist-count');
      const title=el('h5');title.tabIndex=-1;title.dataset.eventTitle='';
      const slip=el('div',undefined,'mist-slip');slip.append(title);
      const add=(label,id)=>bank.append(button(label,id,()=>play(id)));
      if(s.outcome){
        title.textContent='✦ '+f.charm+' earned';slip.append(el('p',s.events.at(-1).text));
        bank.append(button('Save the run receipt','download',download));
        if(floor==='echo')bank.append(button('Try another source route','other-route',()=>{
          const previousReads=s.reads;
          practice=true;s=game.start(floor);moves=[];lastMessage='Your last route used '+previousReads+' tool '+(previousReads===1?'read.':'reads.')+' Choose a source to compare.';
          render();stage.querySelector('[data-event-title]').focus({preventScroll:true});
        }));
        if(floor==='cloud')bank.append(button('Practice with '+other+' model turns','alternate',()=>{
          practice=true;s=game.start(floor,other);moves=[];lastMessage='Practice shift. Your earned charm is saved.';render();
          stage.querySelector('[data-event-title]').focus({preventScroll:true});
        }));
      }else{
        if(t.kind==='call'){
          title.textContent='Michi requests the '+game.tools[t.tool];slip.append(el('p','Call '+t.id+' asks for today’s Moon Pier timetable.'));
          add('Open the requested lookup','use');
        }else if(t.kind==='slip'){
          title.textContent='Koko holds a tool receipt';slip.append(el('p',game.describe(t.receipt)),el('p','Return address · '+t.request.id));
          add('Attach to '+t.request.id,'return');add('Attach to a spare envelope','wrong-id');
        }else if(t.kind==='text'){
          title.textContent='Michi’s response ended';slip.append(el('p','“Moon Pier leaves at '+t.time+'.”'));
          if(!game.verified(s)){
            add('Ask for the harbor board first','ask');
            add('Ask for the keeper log first','ask-keeper');
          }
        }else if(t.kind==='clipped'){
          title.textContent='The quill ran out of room';slip.append(el('p','The model stopped halfway through writing a lookup. There is no complete call to run.'));
          add('Run the unfinished lookup','use');add('Allow a longer reply and try again','ask');
          if(!moves.length && !practice)bank.append(button('Set turn cap to '+other,'cap',()=>{
            s=game.start(floor,other);save();lastMessage='Turn cap is now '+other+'. The read cap stays at two.';render();
            stage.querySelector('[data-event-title]').focus({preventScroll:true});
          }));
        }else{
          title.textContent=t.kind==='turn-limit'?'The runtime used its last model turn':'The harness used its last tool read';
          slip.append(el('p','Both timetable checks returned unavailable. Give the harbor desk the receipts and the open question.'));
        }
        add('Ring the verified-departure bell','ring');add('Hand off to the harbor desk','handoff');
      }
      const pouch=el('div',undefined,'mist-pouch');
      pouch.append(el('strong','Returned evidence'),el('span',s.receipts.length?s.receipts.map(game.describe).join(' • '):'No attached slips yet.'));
      const flow=el('ol',undefined,'mist-flow');flow.setAttribute('aria-label','Current step in the agent run');
      const phase=s.outcome||t.kind.endsWith('limit')?'Resolve':t.kind==='slip'?'Tool result':t.kind==='call'?'Harness check':'Model response';
      for(const label of ['Model response','Harness check','Tool result','Resolve']){
        const node=el('li',label);if(label===phase)node.setAttribute('aria-current','step');flow.append(node);
      }
      stage.replaceChildren(counters,flow,slip,pouch,bank);
      feedback.textContent=lastMessage;details();
    }
    render();
  }
};
