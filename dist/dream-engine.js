/* Rebuild a room by replaying user actions. No stored HTML, arbitrary commands or model calls. */
(()=>{
  const rooms=['loom','ledger','suitcase'];
  const packs=[
    {cards:[['goal','Prepare Gate E for the ferry'],['ptr','Inspection ticket T7'],['tail','Ticket just printed'],['noise','Michi liked the bun']],tail:'Ticket printed. Gate inspection pending.',ref:'T7',record:'T7 · Inspect the East gate latch before opening.',finish:'inspect',choices:[['print','Print a second ticket'],['inspect','Inspect East latch'],['open','Open without inspection']]},
    {cards:[['old','Old pier map P2'],['ptr','Signed current notice P8'],['goal','Quiet cart only'],['noise','Box ribbon is violet']],tail:'The pier route is still pending.',ref:'P8',record:'P8 · Reed Pier now receives quiet carts. P2 is superseded.',finish:'reed',choices:[['loud','Ring the parade bell'],['reed','Quiet cart to Reed'],['old','Cart to old Ash Pier']]}
  ];
  const notes=[
    [['test','H7','Wet East hinge stuck during the signed test.'],['hunch','H3','Michi guesses the gate might be crooked.'],['lunch','L2','Michi packed a private lunch note.']],
    [['old','H7','Earlier wet test. The hinge stuck.'],['test','H9','After oiling, the signed wet test passed.'],['dry','H8','The dry garden gate squeaks.']]
  ];
  function fresh(room,act){return {room,act,phase:'start',won:false,msg:'',prepared:{},night:0,morning:0,answer:null,selected:'',source:false,scope:'private',supersede:false,published:false,reader:'michi',packed:[],summary:[],looked:false};}
  function say(s,message){s.msg=message;}
  function win(s,message){s.won=true;s.msg=message;}
  function loom(s,a,v){
    if(a==='weave'&&s.phase==='start'&&['West','East'].includes(v)){
      if(s.prepared[v])return say(s,'That spool is already woven.');
      if(s.night>=2)return say(s,'Both night beats have been spent. Open the curtains to reveal the ticket.');
      s.night+=2;s.prepared[v]={value:v==='West'?3:6,revision:4};return say(s,v+' revision 4 was woven for two night beats.');}
    if(a==='dawn'&&s.phase==='start'){s.phase='day';return say(s,'Koko asks for the West total. '+(s.act?'Rain revised the West source to revision 5.':'The West source is still at revision 4.'));}
    if(s.phase!=='day')return;
    if(a==='cached'){
      const value=s.prepared.West;if(!value)return say(s,'There is no prepared West spool. Count the current trays or rewind the night.');
      s.answer={...value,method:'spool'};return say(s,'Selected the woven total '+value.value+', revision '+value.revision+'. Check it against today’s source.');}
    if(a==='fresh'){s.answer={value:s.act?5:3,revision:s.act?5:4,method:'read'};return say(s,'Selected a live count from both West trays. This delivery path costs three morning beats.');}
    if(a==='deliver'){
      if(!s.answer)return say(s,'Select a prepared spool or count the current West trays first.');
      s.morning+=s.answer.method==='spool'?1:3;
      if(s.answer.revision!==(s.act?5:4))return say(s,'Revision mismatch. The delivery was rejected. Count today’s West trays and try again.');
      if(!s.prepared.West || (!s.act&&s.morning!==1)){s.phase='compare';return say(s,'The current total is correct. This experiment also asks for a prepared West spool'+(s.act?'.':' and a one-beat morning. Rewind and compare the two paths.'));}
      win(s,'Koko receives '+s.answer.value+' seeds from revision '+s.answer.revision+'. Night '+s.night+' + morning '+s.morning+' = '+(s.night+s.morning)+' game beats.');}
  }
  function ledger(s,a,v){
    const entry=notes[s.act].find(n=>n[0]===v);
    if(a==='select'&&entry){s.selected=v;s.source=false;s.reader='michi';return say(s,'Opened '+entry[1]+'. '+entry[2]);}
    if(a==='cite'){if(!s.selected)return say(s,'Choose a dated note before stamping.');s.source=!s.source;return say(s,s.source?'Attached the original note ID as provenance.':'Removed the provenance stamp.');}
    if(a==='scope'&&['private','crew','town'].includes(v)){s.scope=v;return say(s,'Draft audience changed to '+v+'.');}
    if(a==='supersede'&&s.act){s.supersede=!s.supersede;return say(s,s.supersede?'The draft links back to H7.':'Removed the update link.');}
    if(a==='publish'){
      if(s.selected!=='test')return say(s,'The crew needs the signed wet-condition test. Keep hunches, other gates and private details on Michi’s desk.');
      if(!s.source)return say(s,'Attach the test’s source ID so the crew can inspect its provenance.');
      if(s.scope!=='crew')return say(s,s.scope==='private'?'Private scope keeps this on Michi’s desk.':'The review authorizes the repair crew. Narrow the audience before promotion.');
      if(s.act&&!s.supersede)return say(s,'Link the new test to the old H7 entry so lookup can resolve which note is current.');
      s.published=true;return say(s,'Reviewed crew copy published. Switch to Koko’s desk to test retrieval.');}
    if(a==='read'&&['michi','koko'].includes(v)){s.reader=v;
      if(v==='michi')return say(s,'Michi’s private notes are visible at this desk.');
      if(!s.published)return say(s,s.act?'Koko’s crew lookup still returns H7, the old wet test.':'Koko finds no wet-hinge record in the crew notebook.');
      win(s,s.act?'Koko retrieves H9: the wet hinge swings freely. H7 remains linked as the previous test.':'Koko retrieves H7 and its signed wet test. The lunch note remains on Michi’s private desk.');}
  }
  function suitcase(s,a,v){
    const p=packs[s.act];
    if(a==='pack'&&s.phase==='start'&&p.cards.some(c=>c[0]===v)){
      if(s.packed.includes(v))s.packed=s.packed.filter(id=>id!==v);
      else if(s.packed.length<2)s.packed.push(v);
      else return say(s,'Both slots are full. Tap a packed piece to remove it.');
      return say(s,'Suitcase holds '+s.packed.length+' of two summary pieces.');}
    if(a==='compact'&&s.phase==='start'){
      s.summary=s.packed.slice();s.packed=[];s.phase='resume';return say(s,'New shift. The fresh worker receives the summary and recent tail. Inspect the durable source if its pointer survived.');}
    if(s.phase!=='resume')return;
    if(a==='lookup'){if(!s.summary.includes('ptr'))return say(s,'The new context has no current source pointer. Rewind and preserve the reference.');
      s.looked=true;return say(s,p.record);}
    if(a==='finish'&&p.choices.some(c=>c[0]===v)){
      if(!s.summary.includes('goal'))return say(s,'The handoff lost the guest’s goal or constraint. Rewind with that summary piece.');
      if(!s.looked)return say(s,'Retrieve the current source before acting on the handoff.');
      if(v!==p.finish)return say(s,'That move conflicts with the retrieved source or the retained tail. The request remains open.');
      win(s,'Fresh worker completed the task from its summary, recent tail and source '+p.ref+'.');}
  }
  const dispatch={loom,ledger,suitcase};
  function act(s,a,v=''){if(!s.won&&typeof a==='string'&&typeof v==='string'){dispatch[s.room](s,a,v);}return s;}
  function restore(room,n,events){const s=fresh(room,n);if(Array.isArray(events))for(const event of events){if(Array.isArray(event)&&event.length===2)act(s,event[0],event[1]);}return s;}
  const api={rooms,packs,notes,fresh,act,restore};
  if(typeof module==='object'&&module.exports)module.exports=api;else window.DreamEngine=api;
})();
