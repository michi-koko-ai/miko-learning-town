/* Four small offline simulations. The UI and the reproducible checks use the same rules. */
(() => {
  'use strict';
  const pond=[
    {query:'ribbon',tag:'outfit',need:['B'],capacity:1,records:[
      ['A','Yesterday · Fig','My ribbon is blue.','outfit'],['B','Today · Fig','I changed my sash to gold.','outfit'],['C','Today · Pip','My ribbon is pink.','outfit'],['D','Today · Koko','The ribbon stall opens at six.','shop']]},
    {query:'lullaby',tag:'tune',need:['A','C'],capacity:2,records:[
      ['A','Monday · Pip','I chose the lullaby tonight.','tune'],['B','Monday · copy','Copied Pip’s Monday lullaby slip.','tune'],['C','Thursday · Pip','I chose the sleepy tune again.','tune'],['D','Friday · Fig','I chose a march.','tune']]},
    {query:'key',tag:'storage',need:[],capacity:1,records:[
      ['A','Yesterday · Nori','My silver key is in the shed.','storage'],['B','Tonight · Pip','I put my silver key by the dock.','storage'],['C','Tonight · Nori','My spare scarf is in the barn.','storage'],['D','Tonight · Fig','The key shop is closed.','shop']]}
  ];
  const bells=[
    {dev:[[90,1],[70,1],[55,0],[30,1],[10,0]],audit:[[86,1],[74,1],[44,0],[31,1],[12,0]],minHits:3,maxFP:1},
    {dev:[[90,1],[85,1],[65,0],[50,1],[35,0],[15,0]],audit:[[94,1],[82,1],[70,0],[50,1],[20,0],[15,0]],minHits:2,maxFP:0},
    {dev:[[92,1],[72,1],[55,0],[45,1],[30,0],[10,0]],audit:[[94,1],[75,0],[50,1],[15,1],[30,0],[10,0]],minHits:3,maxFP:1}
  ];
  const trains=[
    {deadline:4,blocks:4,riders:[['Moss',0,4,1],['Pip',0,1,1],['Fern',0,2,1]]},
    {deadline:5,blocks:4,riders:[['Moss',0,5,1],['Pip',0,2,1],['Wren',2,2,1]],express:2,firstBy:3},
    {deadline:4,blocks:4,riders:[['Moss',0,3,3],['Pip',0,1,2],['Wren',0,1,1]]}
  ];
  function state(id,round){
    const basic={id,round,won:false,message:'',reaction:'idle'};
    if(id==='pond')return {...basic,lens:'word',seen:['word'],jar:[],inspected:[],selected:'',review:false};
    if(id==='theater')return {...basic,tower:'west',count:'text',plugs:['',''],key:'K18',ledger:[],trace:[],phase:'ready',duplicate:false};
    if(id==='bells')return {...basic,cut:60,rehearsed:false,locked:false};
    return {...basic,beat:0,active:[],remaining:trains[round].riders.map(r=>r[2]),first:[],history:[],ended:false};
  }
  function visible(s){const p=pond[s.round];return p.records.filter(r=>s.lens==='word'?r[2].toLowerCase().includes(p.query):r[3]===p.tag);}
  function grade(cases,cut){
    const g={tp:0,fp:0,fn:0,tn:0};
    cases.forEach(([score,truth])=>{const ring=score>=cut;g[truth?(ring?'tp':'fn'):(ring?'fp':'tn')]++;});return g;
  }
  const meets=(g,rule)=>g.tp>=rule.minHits&&g.fp<=rule.maxFP;
  const used=s=>s.active.reduce((n,i)=>n+trains[s.round].riders[i][3],0);
  function feedback(s,text){s.message=text;s.reaction='idle';}
  function win(s,text){s.won=true;s.message=text;s.reaction='wave';}
  function pondAction(s,action,value){
    const p=pond[s.round];
    if(action==='lens'&&['word','meaning'].includes(value)){s.lens=value;if(!s.seen.includes(value))s.seen.push(value);feedback(s,'The lantern reveals '+visible(s).length+' candidate memories. Tap a firefly to read its signed slip.');}
    if(action==='inspect'){
      const r=visible(s).find(r=>r[0]===value);if(!r)return;
      s.selected=value;if(!s.inspected.includes(value))s.inspected.push(value);
      feedback(s,r[1]+' · “'+r[2]+'”');
    }
    if(action==='keep'&&s.selected){
      if(s.jar.includes(s.selected))return feedback(s,'That slip is already in the jar.');
      if(s.jar.length>=p.capacity)return feedback(s,'Your jar is full. Tap a stored slip to release it.');
      s.jar.push(s.selected);feedback(s,'The jar keeps slip '+s.selected+' with its source and date.');
    }
    if(action==='drop'){s.jar=s.jar.filter(x=>x!==value);feedback(s,'Released slip '+value+'.');}
    if(action==='submit'){
      if(!s.jar.length&&p.need.length)return feedback(s,'The guest needs evidence. Inspect a firefly and keep its slip.');
      if(s.round===2&&(s.seen.length<2||s.inspected.length<3))return feedback(s,'Check both lenses and inspect at least three distinct slips before deciding whether the evidence is missing.');
      if(s.jar.length!==p.need.length||!p.need.every(x=>s.jar.includes(x)))return feedback(s,['Read the owner and date. Try the meaning lantern to find another word for ribbon.','The memory needs two distinct rehearsal dates from Pip. A copy of Monday is still Monday.','Check the person, object and date. Release any slip that fails one of these checks.'][s.round]);
      win(s,['Fig wears gold. Your answer points to today’s signed slip B.','Pip chose the lullaby on Monday and Thursday. Your reflection keeps sources A and C.','Location unknown. Ask Nori where the silver key is tonight. No unsupported location was written.'][s.round]);
    }
  }
  function theaterAction(s,action,value){
    if(action==='socket'){
      const [field,option]=value.split('/');const options={tower:['west','east'],count:['text','one','two'],key:['K17','K18']};
      if(options[field]?.includes(option))s[field]=option;
      if(field==='moon'||field==='sun'){if(['M7','S4'].includes(option))s.plugs[field==='moon'?0:1]=option;}
      feedback(s,'Socket connected. Pull the crank to test the wiring.');return;
    }
    if(action!=='crank')return;
    if(s.round===0){
      if(s.count==='text'){s.trace=['proposal','invalid type'];return feedback(s,'Validation stopped the call. The string “2” does not satisfy the integer socket. No bell rang.');}
      if(s.tower!=='east'||s.count!=='two'){s.trace=['proposal','valid type','order mismatch'];return feedback(s,'The shape is valid. The ticket still asks for East twice. The harness holds the call.');}
      s.trace=['proposal','validated','east × 2','receipt'];win(s,'Ding, ding! East rang twice. The harness recorded the tool result.');return;
    }
    if(s.round===1){
      if(s.plugs[0]!=='M7'||s.plugs[1]!=='S4'){s.trace=['2 reads','S4 arrived','M7 arrived','join blocked'];return feedback(s,'The join caught crossed or missing wires. Connect each output to its own call ID.');}
      s.trace=['2 reads','S4 arrived','M7 arrived','joined'];win(s,'Both puppets speak the correct readings. Completion order did not change their owners.');return;
    }
    if(s.phase==='ready'){s.ledger=['K17'];s.phase='retry';s.trace=['K17 printed','reply lost'];return feedback(s,'Ticket 1 printed, but the reply was lost. Choose a business key for the retry.');}
    if(s.duplicate)return feedback(s,'The second ticket already printed. Rewind the toy booth to try again.');
    if(!s.ledger.includes(s.key)){s.ledger.push(s.key);s.duplicate=true;s.trace.push('new sale K18');return feedback(s,'A fresh key printed ticket 2. Rewind this run and preserve the original sale key.');}
    s.trace.push('K17 replay','ticket 1');win(s,'Receipt recovered. One sale, one ticket, two attempts.');
  }
  function bellAction(s,action,value){
    const r=bells[s.round];
    if(action==='cut'&&!s.locked&&[20,40,60,80].includes(Number(value))){s.cut=Number(value);s.rehearsed=false;feedback(s,'Cutoff set to '+s.cut+'. Play the rehearsal reel to hear this version.');}
    if(action==='rehearse'&&!s.locked){s.rehearsed=true;feedback(s,'Rehearsal played. Read the hits, misses and false alarms before you lock the rule.');}
    if(action==='lock'&&!s.locked){
      if(!s.rehearsed||!meets(grade(r.dev,s.cut),r))return feedback(s,'The rehearsal must meet the posted gate. Adjust the cutoff and rehearse again.');
      s.locked=true;feedback(s,'Opening-night reel revealed. Keep the cutoff fixed and judge the measured result.');}
    if(action==='verdict'&&s.locked&&['open','hold'].includes(value)){
      const pass=meets(grade(r.audit,s.cut),r);
      if((value==='open')!==pass)return feedback(s,'Compare the measured opening-night hits and false alarms with both posted limits.');
      win(s,pass?'The sealed reel meets the gate. The bell is ready for this crowd.':'Hold this bell. The rehearsal passed, but the sealed reel missed the gate. Collect fresh cases for the next evaluation.');}
  }
  function railAction(s,action,value){
    const r=trains[s.round];if(s.ended)return;
    if(action==='board'){
      const i=Number(value),ticket=r.riders[i];if(!ticket||s.remaining[i]===0||s.active.includes(i))return;
      if(s.beat<ticket[1])return feedback(s,ticket[0]+' arrives at beat '+ticket[1]+'.');
      if(s.active.length===2)return feedback(s,'Both seats are taken. Blow a whistle to advance the train.');
      if(used(s)+ticket[3]>r.blocks)return feedback(s,'That reservation would exceed four cache blocks. Try a smaller rider or wait for a completion.');
      s.active.push(i);feedback(s,ticket[0]+' boarded. Each occupied seat emits one token on the next whistle.');}
    if(action==='whistle'){
      const passengers=s.active.slice();s.beat++;
      for(const i of passengers){s.first[i]??=s.beat;s.remaining[i]--;}
      s.history.push(passengers.map(i=>r.riders[i][0]).join(' + ')||'empty seats');
      s.active=s.active.filter(i=>s.remaining[i]>0);
      const done=s.remaining.every(n=>n===0),expressOK=r.express===undefined||s.first[r.express]<=r.firstBy;
      if(done&&expressOK)return win(s,'All requests arrived by whistle '+s.beat+'. Completed riders released their seats and cache.');
      if(s.beat>=r.deadline||done){s.ended=true;return feedback(s,'Closing whistle. '+(!expressOK?'The express missed its first-token deadline.':'Some requests still need tokens.')+' Rewind and try another seating order.');}
      feedback(s,'Whistle '+s.beat+' · '+s.history.at(-1)+'. Check for newly available seats and arrivals.');}
  }
  const actions={pond:pondAction,theater:theaterAction,bells:bellAction,rail:railAction};
  function act(s,action,value=''){if(!s.won)actions[s.id](s,action,value);return s;}
  const api={pond,bells,trains,state,act,visible,grade,meets,used};
  if(typeof module==='object'&&module.exports)module.exports=api;else window.MidwayEngine=api;
})();
