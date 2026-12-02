/* A deterministic ferry harness. Run the examples with node mistbell.js. */
(function () {
  'use strict';
  const floors = {
    wick: {number:1, name:'Wick Landing', spirit:'Dewdrop', charm:'Wick charm', reads:1, turns:2,
      problem:'A passenger wants today’s Moon Pier departure. A model has requested the harbor board.'},
    echo: {number:2, name:'Echo Stair', spirit:'Echo Puff', charm:'Echo charm', reads:2, turns:4,
      problem:'A confident echo repeats 17:00 from yesterday’s postcard. Find evidence for today before ringing.'},
    cloud: {number:3, name:'Cloud Belfry', spirit:'Cloud Mochi', charm:'Mistbell charm', reads:2, turns:3,
      problem:'The model’s tool request cuts off. Recover the request, investigate the fog and leave an honest handoff.'}
  };
  const tools = {board:'harbor board', keeper:'keeper log'};
  function start(floor, maxTurns = floors[floor]?.turns) {
    if (!Object.hasOwn(floors,floor) || !(maxTurns === floors[floor].turns || (floor==='cloud' && maxTurns===4)))
      throw new Error('Unknown tower run');
    const state={floor,maxTurns,turns:0,reads:0,receipts:[],events:[],scene:null,outcome:null};
    return nextTurn(state);
  }
  function event(state, actor, text, data={}) {
    state.events.push({step:state.events.length+1,actor,text,...data});
  }
  function verified(s) {
    return s.receipts.find(r=>r.day==='today' && r.pier==='Moon Pier' && r.time);
  }
  function nextTurn(s, preferredTool) {
    if (s.turns>=s.maxTurns) {
      s.scene={kind:'turn-limit'};
      event(s,'Runtime','Turn cap reached. The latest receipt is saved.');return s;
    }
    s.turns++;
    const good=verified(s);
    if (good || (s.floor==='echo' && s.turns===1)) {
      s.scene={kind:'text',time:good?.time || '17:00'};
      event(s,'Model','“Moon Pier leaves at '+s.scene.time+'.” The response ended.',{kind:'text',turn:s.turns});
    } else if (s.floor==='cloud' && s.turns===1) {
      s.scene={kind:'clipped'};
      event(s,'Model','The output ended inside an unfinished request.',{kind:'clipped',turn:s.turns});
    } else {
      const tool=preferredTool || (s.reads===1?'keeper':'board'), id='call-'+s.turns;
      s.scene={kind:'call',id,tool};
      event(s,'Model','Requests the '+tools[tool]+' ('+id+').',{kind:'call',turn:s.turns,tool,id});
    }
    return s;
  }
  function lookup(floor,tool,id) {
    const row={id,tool,pier:'Moon Pier',day:'today',time:null};
    if (floor==='wick') row.time='16:40';
    if (floor==='echo' && tool==='board') {row.day='yesterday';row.time='17:00';}
    if (floor==='echo' && tool==='keeper') row.time='18:20';
    return row;
  }
  function describe(r) {
    return tools[r.tool]+' · '+r.pier+' · '+r.day+' · '+(r.time || 'unavailable');
  }
  function move(previous, action) {
    const s={...previous, events:[...previous.events], receipts:[...previous.receipts]};
    const t=s.scene, f=floors[s.floor];
    const reject=text=>({state:previous,ok:false,text});
    if (s.outcome) return reject('This run already has a passenger receipt.');
    switch (action) {
      case 'use':
        if (t.kind!=='call') return reject('A lookup needs a complete tool request with a name and arguments.');
        if (s.reads>=f.reads) {
          s.scene={kind:'read-limit'}; event(s,'Harness','Read cap reached. The proposed lookup was held before execution.');break;
        }
        s.reads++;
        s.scene={kind:'slip',request:t,receipt:lookup(s.floor,t.tool,t.id)};
        event(s,'Tool',describe(s.scene.receipt),{kind:'result',id:t.id});break;
      case 'return':
        if (t.kind!=='slip') return reject('First use the requested lookup to get a slip.');
        s.receipts.push(t.receipt);
        event(s,'Harness','Attached the result to '+t.request.id+'.',{kind:'attached',id:t.request.id});
        nextTurn(s);break;
      case 'wrong-id':
        return reject('That envelope belongs to a different call. Koko needs the ID printed on this slip.');
      case 'ask':
        if (t.kind==='clipped') {event(s,'Harness','Requested a fresh complete proposal with room for the output.');nextTurn(s);break;}
        if (t.kind==='text' && !verified(s)) {event(s,'Harness','Requested a lookup for today’s Moon Pier departure.');nextTurn(s);break;}
        return reject('Check the current envelope. A fresh proposal is useful for a clipped request or an unsupported answer.');
      case 'ask-keeper':
        if(s.floor!=='echo' || t.kind!=='text' || verified(s))return reject('The direct keeper route starts at the unsupported echo.');
        event(s,'Harness','Asked Michi to check the keeper log first.');nextTurn(s,'keeper');break;
      case 'ring': {
        const proof=verified(s);
        if (t.kind!=='text' || !proof || t.time!==proof.time)
          return reject('Keep the bell quiet. Closing this job needs a final answer that matches a returned Moon Pier slip for today.');
        s.outcome={status:'verified',time:proof.time,source:proof.tool,id:proof.id};
        event(s,'Passenger','Verified departure '+proof.time+' from the '+tools[proof.tool]+'.');break;
      }
      case 'handoff':
        if (!['turn-limit','read-limit'].includes(t.kind)) return reject('This floor still has a permitted way to make progress. Check the response and the remaining budgets.');
        s.outcome={status:'unverified',reason:t.kind,checked:s.receipts.map(r=>r.tool)};
        event(s,'Passenger','Departure unknown. The harbor desk receives the two unavailable lookups and the reason the run stopped.');break;
      default: return reject('Unknown tower action.');
    }
    return {state:s,ok:true,text:s.events.at(-1).text};
  }
  function envelope(s, api) {
    const t=s.scene, claude=api==='claude';
    if (t.kind==='call') {
      const args={pier:'Moon Pier',day:'today'};
      return claude?{stop_reason:'tool_use',content:[{type:'tool_use',id:t.id,name:t.tool,input:args}]}:
        {output:[{type:'function_call',call_id:t.id,name:t.tool,arguments:JSON.stringify(args)}]};
    }
    if (t.kind==='slip') {
      const output=describe(t.receipt);
      return claude?{role:'user',content:[{type:'tool_result',tool_use_id:t.request.id,content:output}]}:
        {type:'function_call_output',call_id:t.request.id,output};
    }
    if (t.kind==='clipped') return claude?{stop_reason:'max_tokens'}:{status:'incomplete',incomplete_details:{reason:'max_output_tokens'}};
    if (t.kind==='text') {
      const text='Moon Pier leaves at '+t.time+'.';
      return claude?{stop_reason:'end_turn',content:[{type:'text',text}]}:
        {status:'completed',output:[{type:'message',role:'assistant',content:[{type:'output_text',text}]}]};
    }
    return {town_runtime:t.kind,turns:s.turns,tool_reads:s.reads};
  }
  const api={floors,tools,start,move,envelope,describe,verified};
  if(typeof window!=='undefined')window.Mistbell=api;
  if(typeof module!=='undefined'&&module.exports){
    module.exports=api;
    if(require.main===module){
      for(const [floor,limit,moves] of [
        ['wick',2,['use','return','ring']],
        ['echo',4,['ask','use','return','use','return','ring']],
        ['echo',4,['ask-keeper','use','return','ring']],
        ['cloud',3,['ask','use','return','use','return','handoff']],
        ['cloud',4,['ask','use','return','use','return','use','handoff']]
      ]){
        let s=start(floor,limit);for(const a of moves)s=move(s,a).state;
        console.log(floors[floor].name,limit,JSON.stringify(s.outcome));
      }
    }
  }
})();
