window.DreamBook=(()=>{
  const sources={
    sleep:['Sleep-time Compute','Research paper','https://arxiv.org/abs/2504.13171'],
    letta:['Sleep-time Compute','Letta engineering','https://www.letta.com/blog/sleep-time-compute/'],
    talk:['Sleep-Time Compute with Letta','Latent Space · author discussion','https://www.youtube.com/watch?v=1UTo511O3-U'],
    meko:['Meko and reviewed shared memory','Yugabyte engineering','https://www.yugabyte.com/blog/meko-agent-memory-with-built-in-discernment/'],
    demo:['Agent Memory Is Solved. Agent Learning Isn’t','AI Engineer · shared-memory demo at 13:15','https://www.youtube.com/watch?v=9_oy4owGtPI&t=795s'],
    components:['The components of agent memory','Anthropic engineering','https://www.anthropic.com/research/components-of-agent-memory'],
    pi:['Compaction reference','Pi implementation docs','https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/compaction.md'],
    cookbook:['Building reliable agents with memory and compaction','OpenAI Cookbook','https://developers.openai.com/cookbook/examples/agents_sdk/building_reliable_agents_memory_compaction'],
    memgpt:['MemGPT','Research paper','https://arxiv.org/abs/2310.08560']
  };
  const make=(name,goal,example,nodes)=>({name,goal,model:{example,stages:nodes.map(([label,detail])=>({label,detail}))}});
  const rooms={
    loom:{name:'Moonseed Loom',icon:'☾',by:'Michi',topic:'Sleep-time compute',sources:['sleep','letta','talk'],lessons:[
      make('Before the bell','Weave a useful seed count before Koko asks. Deliver a verified count in one morning beat.','Michi counts the West trays at night. Koko’s morning ticket asks for that same bed. If its revision still matches, serving the woven answer takes one morning beat.',[['Anticipate','The forecast points to the West bed. The two trays read 2 and 1.'],['Prepare at night','Spend two game beats weaving West revision 4 into a total of 3.'],['Use at dawn','The source still reads revision 4. Deliver 3 with that revision. Background work shifts latency and still counts toward total work.']]),
      make('Rain on the glass','Prepare the West estimate, then survive a changed source without delivering yesterday’s result.','Rain changes the West tray count from 2 + 1 to 2 + 3. The cached total belongs to revision 4. Refresh from revision 5 before delivering 5.',[['Weave old state','Prepare the total while the source is at revision 4.'],['Detect an update','At dawn, the revision changes to 5. A cache entry can exist and already be stale.'],['Refresh and cite','Reading the current trays costs three morning beats. Deliver the refreshed count and include the source revision.']])
    ]},
    ledger:{name:'Glasshouse Ledger',icon:'❧',by:'Koko',topic:'Memory provenance and sharing',sources:['meko','components','demo'],lessons:[
      make('Two desks, one hinge','Give the repair crew one verified wet-hinge observation. Check what Koko can retrieve.','Michi’s private notes contain a hinge test, a hunch, and a lunch plan. Koko can retrieve the dated test once Michi promotes it with a source and crew scope.',[['Private desk','Persistence lets Michi resume. It gives Koko no automatic access to Michi’s notebook.'],['Inspect provenance','Test H7 records the East hinge sticking after rain. Keep its source when promoting it.'],['Read as Koko','Koko’s repair-crew role can retrieve the approved record without seeing Michi’s unrelated notes.']]),
      make('A repair changes the fact','Update the crew’s old hinge note after repair. Keep its history and let Koko retrieve the current result.','Crew record H7 says the wet hinge sticks. A later signed test H9 says it now swings freely. Publish H9 with an explicit link back to H7.',[['Check the old entry','H7 remains evidence about the earlier test. It is currently the crew’s active record.'],['Link the update','The new H9 test uses the same hinge and wet condition after oiling. Reference the superseded H7.'],['Retrieve current','The crew reads H9 as current. H7 remains in its history for audit.']])
    ]},
    suitcase:{name:'Dawn Suitcase',icon:'✉',by:'Michi',topic:'Compaction and resumption',sources:['pi','cookbook','memgpt'],lessons:[
      make('The ferry handoff','Compact a long shift into a two-slot summary and a retained recent event. Resume and finish the pending check.','Prepare the ferry for Gate E. Keep the goal and evidence reference T7. The recent tail already says “Ticket printed, inspection pending”. The fresh worker can read T7 and inspect the gate.',[['Select a summary','Keep the goal and a stable source pointer. Decorations and duplicate tail events use scarce slots.'],['Cross the boundary','The new shift sees only the selected summary and the recent tail. Earlier chat text is outside its working context.'],['Look up and act','Use T7 to retrieve the actual check and finish the open inspection.']]),
      make('Which pier changed?','Carry a fresh source pointer and a delivery constraint across the boundary. Resume with the corrected pier.','A handoff mentions old map P2 and current notice P8. The retained tail says “route pending”. Carry P8 and the cart’s quiet-hour constraint, then retrieve P8 to route the cart.',[['Discard stale pointers','P2 is superseded. P8 is the signed revision available in durable storage.'],['Preserve the constraint','Quiet cart only changes the action. The recent tail already states that routing is pending.'],['Recover the fact','P8 names Reed Pier. A runner that kept the reference can ground its route in the notice.']])
    ]}
  };
  return {rooms,sources};
})();
