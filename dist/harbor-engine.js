/* The simulation is deterministic. Each trace entry is a visible state transition. */
(function(root) {
  function circuit(mission, plan) {
    const facts = new Set(), events = [];
    let spent = 0;
    const result = (ok, message) => ({ok, message, spent, ticks:events.length, events, facts:[...facts]});
    for (const id of plan) {
      const action = mission.tools.find(t => t.id === id);
      if (!action) return result(false, 'One tool is missing from the town kit.');
      if (spent + action.cost > mission.budget) {
        events.push({tick:events.length+1, actor:0, label:'Purse empty', note:'The next tool costs more than the remaining shells.', blocked:true});
        return result(false,'The run reached its shell budget. Remove a detour and try again.');
      }
      spent += action.cost;
      const missing = action.needs.some(f => !facts.has(f));
      events.push({tick:events.length+1, actor:0, label:action.label,
        note:missing?action.failure:action.result, blocked:missing});
      if(missing)return result(false,action.failure);
      action.gives.forEach(f=>facts.add(f));
      if(facts.has(mission.goal)) return result(true,'Contract fulfilled. The harness stopped on its verified goal.');
    }
    return result(false,plan.length?'The program ended before its goal. Read the last observation and add the next action.':'Put at least one tool on the route, then launch the cats.');
  }
  function dispatch(mission, plan) {
    const events = [], finish = new Map(), jobs=new Map(mission.jobs.map(j=>[j.id,j]));
    const entries=plan.entries || [], mode=plan.mode || 'solo';
    const lanes=[0,0,0], assigned=new Set();
    let serialTime=0, spent=0, previous=0, switches=0;
    const workers=new Set(entries.map(e=>e.actor));
    const result=(ok,message,ticks)=>({ok,message,ticks,spent,events:events.slice().sort((a,b)=>a.tick-b.tick),facts:[...finish.keys()]});
    for (const entry of entries) assigned.add(entry.id);
    if(entries.length!==mission.jobs.length || assigned.size!==entries.length || entries.some(e=>!jobs.has(e.id))){
      return result(false,'Assign every job exactly once before setting sail.',0);
    }
    const issued = new Set();
    for (const entry of entries) {
      const job=jobs.get(entry.id), missing=job.needs.find(id=>!issued.has(id));
      if (missing) {
        events.push({tick:0,actor:0,label:'Dependency missing',note:job.label+' needs “'+jobs.get(missing).label+'” earlier in the dispatch list.',blocked:true});
        return result(false,'Issue prerequisites before their dependent job. Independent jobs may appear in either order.',0);
      }
      issued.add(job.id);
    }
    if(mode==='swarm'){
      spent=workers.size+1;
      events.push({tick:0,actor:0,label:'Dispatch envelopes',note:'Michi opens one scoped envelope per active desk. The lead reserves a shell for the join.'});
      lanes.fill(1);
    }
    for(const entry of entries){
      const j=jobs.get(entry.id),actor=mode==='solo'?0:entry.actor;
      if(!Number.isInteger(actor)||actor<0||actor>2)return result(false,'Choose a town desk for each job.',0);
      if(mode==='handoff' && actor!==previous){serialTime++;spent++;switches++;
        events.push({tick:serialTime,actor,label:'Pass captain’s bell',note:'Ownership and the case file move together. Only the new owner proceeds.'});}
      if(mode==='handoff')previous=actor;
      const ready=Math.max(0,...j.needs.map(id=>finish.get(id)));
      const start=Math.max(ready,mode==='swarm'?lanes[actor]:serialTime),end=start+j.duration;
      events.push({tick:start,actor,label:j.label,note:'Desk '+(actor+1)+' starts '+j.label.toLowerCase()+'; its slip is due at tick '+end+'.',phase:'start'});
      events.push({tick:end,actor,label:'Slip returned',note:j.label+' returns evidence '+j.id.toUpperCase()+'.',phase:'end'});
      finish.set(entry.id,end);lanes[actor]=end;if(mode!=='swarm')serialTime=end;
      spent+=j.duration;
    }
    let ticks=Math.max(...finish.values());
    if(mode==='swarm'){ticks++;events.push({tick:ticks,actor:0,label:'Join reports',note:'Michi assembles the workers’ evidence and owns the final bulletin.'});}
    if(mode==='handoff' && !switches)events.push({tick:ticks,actor:0,label:'Single owner',note:'No desk change occurred, so this run used no handoff.'});
    if(mission.evidence && !plan.signed)return result(false,'The bulletin arrived without signed source slips. The outcome grader cannot verify its claims.',ticks);
    if(ticks>mission.deadline||spent>mission.budget)return result(false,'Delivery took '+ticks+' ticks and '+spent+' shells. Reassign independent jobs or reduce handoff overhead to meet the contract.',ticks);
    return result(true,'The dispatch returned every required slip within the time and shell budgets.',ticks);
  }
  const engine={circuit,dispatch};
  if(typeof module!=='undefined'&&module.exports)module.exports=engine;else root.HarborEngine=engine;
})(typeof window==='undefined'?globalThis:window);
