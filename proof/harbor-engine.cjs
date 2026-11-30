const assert=require('node:assert/strict');
const missions=require('../dist/harbor-missions');
const engine=require('../dist/harbor-engine');
const plans={
 bell:['read','file','announce'],satchel:['goal','tide','compress','route'],seal:['draft','preview','seal','send'],
 baton:['brief','transfer','lookup','close'],pi:['start','steer','result','pick','deliver'],
 claude:['repro','helper','edit','test','finish'],codex:['resume','follow','read','show'],
 receipt:['restore','key','reconcile','return'],
 'three-piers':{mode:'swarm',actors:[0,1,2]},bridge:{mode:'swarm',actors:[0,1,0,0]},
 'one-pier':{mode:'solo',actors:[0,0,0]},parade:{mode:'swarm',actors:[0,1,2,2],signed:true}
};
function dispatchPlan(m,mode,actors,signed=false){return {mode,entries:m.jobs.map((j,i)=>({id:j.id,actor:actors[i]})),signed};}
function check(){
 assert.equal(missions.length,12);
 assert.deepEqual([...new Set(missions.map(m=>m.rank))],['Beginner','Intermediate','Advanced','Expert']);
 for(const m of missions){
  let result;
  if(m.kind==='dispatch'){
   const plan=plans[m.id];result=engine.dispatch(m,dispatchPlan(m,plan.mode,plan.actors,plan.signed));
   assert.equal(engine.dispatch(m,{mode:'swarm',entries:[]}).ok,false);
  }else{
   assert.equal(engine.circuit(m,m.initial||[]).ok,false);
   result=engine.circuit(m,plans[m.id]);
  }
  assert.equal(result.ok,true,m.id+': '+result.message);
 }
 const piers=missions.find(m=>m.id==='three-piers'), solo=engine.dispatch(piers,dispatchPlan(piers,'solo',[0,0,0])),handoff=engine.dispatch(piers,dispatchPlan(piers,'handoff',[0,1,2])),swarm=engine.dispatch(piers,dispatchPlan(piers,'swarm',[0,1,2]));
 assert.deepEqual([solo.ticks,solo.spent,handoff.ticks,handoff.spent,swarm.ticks,swarm.spent],[10,10,12,12,6,14]);
 const parade=missions.at(-1);
 assert.equal(engine.dispatch(parade,dispatchPlan(parade,'swarm',[0,1,2,2],false)).ok,false);
 const bad=dispatchPlan(parade,'swarm',[0,1,2,2],true);bad.entries.reverse();
 assert.match(engine.dispatch(parade,bad).message,/prerequisites/);
 const duplicate=dispatchPlan(piers,'swarm',[0,1,2]);duplicate.entries[2]={...duplicate.entries[0]};
 assert.equal(engine.dispatch(piers,duplicate).ok,false);
 assert.equal(engine.circuit(missions[0],['guess','read','file','announce']).ok,false);
 console.log('PASS 12 contracts, two repair cases, scope, cost and dependency failures, solo/handoff/swarm metrics, evidence gate.');
}
if(require.main===module)check();
module.exports={plans,dispatchPlan};
