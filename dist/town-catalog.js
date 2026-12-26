/* Room rules are deterministic so a curious player can repeat an experiment. */
window.Playhouse = (() => {
  const rooms = {
    bakery: {
      title: 'Bell Bakery', icon: '🥐', color: 'coral', level: 'Beginner',
      topic: 'The agent loop', subtitle: 'Ring the ticket bell, bake a bun, and get it to the right guest.',
      stamp: 'Golden croissant', guide: 'Koko', link: 'index.html#play/q01', next: 'Play the ferry observation quest',
      hint: 'Yesterday’s card says plum. Let’s ring the little ticket bell for today’s order!',
      doors: [[24,59],[50,59],[85,59]],
      spots: [['ticket','🔔','Ticket bell','Bell',17,58],['oven','♨','Brick oven','Oven',49,51],['guest','🛎','Serve guest','Serve',82,60]],
      stages: ['Observe','Bake','Verify'],
      rounds: [{guest:'Pippa',bun:'Honey',icon:'🍯'},{guest:'Fig',bun:'Berry',icon:'🍓'},{guest:'Nori',bun:'Plum',icon:'🟣'}],
      model: {example:'Pippa ordered honey today. Michi rings the bell, reads “Honey”, bakes a honey bun and waits for Pippa to accept it.', stages:[
        {label:'Read ticket',detail:'A tool call returns today’s ticket. Yesterday’s chalkboard is stale.'},
        {label:'Choose & bake',detail:'The cat uses the observed filling to choose a recipe and checks the oven color.'},
        {label:'Guest receipt',detail:'Only a matching bun and a guest receipt close the order. A rejected delivery sends the baker back to the ticket.'}],returnTo:0},
      source:['ReAct · Yao and colleagues','https://arxiv.org/abs/2210.03629']
    },
    tea: {
      title: 'Teacup Library', icon: '🍵', color: 'green', level: 'Intermediate',
      topic: 'Context and token budgets', subtitle: 'Pack a tiny tea tray with just enough evidence to answer a guest.',
      stamp: 'Mint teacup',guide:'Michi',link:'index.html#play/q03',next:'Play the context-packing quest',
      hint:'Our guest has a question. Read their little note before picking leaves from the shelf.',
      spots:[['guestnote','📜','Guest note','Note',18,56],['shelf','🍃','Leaf shelf','Shelf',50,51],['serve','🍵','Tea table','Serve',82,60]],
      stages:['Read request','Pack evidence','Leave space'],
      rounds:[
        {guest:'Pip',ask:'Which tea is caffeine-free, and what does today’s menu say?',cards:[['Pip’s question',1],['Current menu · mint is caffeine-free',2],['Old menu · oolong',2],['Teapot poem',1]],need:[0,1],capacity:4,answer:'Mint is caffeine-free, according to today’s menu.'},
        {guest:'Fern',ask:'Which tea can I buy for two shells today?',cards:[['Tea reviews',2],['Fern’s two-shell limit',1],['Today’s prices · rose costs 2',2],['Old prices · rose costs 4',2]],need:[1,2],capacity:4,answer:'Rose tea costs two shells on today’s price list.'},
        {guest:'Taro',ask:'Which tea meets my mint allergy AND my three-shell limit?',cards:[['Allergy · avoid mint',1],['Old tasting notes',2],['Budget · 3 shells',1],['Menu · mint-free barley 3, mint 2',2]],need:[0,2,3],capacity:5,answer:'The current menu lists barley at three shells and it contains no mint.'}
      ],
      model:{example:'Pip asks for a caffeine-free tea. In this four-space game window, the request takes one space, today’s menu takes two, and the reply needs one.',stages:[
        {label:'Keep the request',detail:'Pip’s question tells the agent which evidence matters.'},
        {label:'Add current menu',detail:'Today’s menu identifies mint as caffeine-free. An older menu could lead to the wrong answer.'},
        {label:'Reserve reply',detail:'One of four game spaces stays free for the answer. In an API the actual input and output limits depend on the model.'}]},
      source:['Anthropic · Effective context engineering','https://www.anthropic.com/research/effective-context-engineering-for-ai-agents']
    },
    post: {
      title:'Star Post',icon:'💌',color:'violet',level:'Advanced to expert',
      topic:'Agent crews and dependencies',subtitle:'Dispatch the cats, watch their routes, and stamp one verified delivery.',
      stamp:'Starlight envelope',guide:'Koko',link:'harbor.html#sail/three-piers',next:'Run the three-pier swarm',
      hint:'Two letters, two chutes, one closing bell. Dispatch the routes, then move the clock.',
      spots:[['west','☾','Moon chute','Moon',18,53],['desk','★','Stamp desk','Desk',49,62],['east','☀','Sun chute','Sun',82,53]],
      stages:['Dispatch','Scout routes','Join receipts'],
      rounds:[
        {title:'Twin deliveries',times:[3,2],deadline:3,dependent:false},
        {title:'Long moon route',times:[4,3],deadline:4,dependent:false},
        {title:'The address is missing',times:[2,2],deadline:4,dependent:true}
      ],
      model:{example:'Moon mail takes three beats. Sun mail takes two. Sending both at beat zero brings both receipts home by beat three. Sending them one after another takes five beats.',parallel:[1,2],stages:[
        {label:'Assign routes',detail:'The coordinator gives each worker a route, a return address and a receipt to bring back.'},
        {label:'Moon · 3 beats',detail:'The Moon worker travels independently in this example.'},
        {label:'Sun · 2 beats',detail:'The Sun worker returns first. Its receipt waits at the desk.'},
        {label:'Join receipts',detail:'The desk waits for both distinct receipts and stamps the batch once. A route that uses another worker’s address must wait for it.'}]},
      source:['Anthropic · How we built our multi-agent research system','https://www.anthropic.com/research/multi-agent-research-system']
    }
  };
  return {rooms,order:['bakery','tea','post']};
})();

;
/* Costs and deadlines are deliberately small game units. All tools manipulate town fixtures. */
(function(root) {
  const cite = (title, url) => ({ title, url });
  const references = {
    react: cite('ReAct · Yao et al.', 'https://arxiv.org/abs/2210.03629'),
    patterns: cite('Building effective agents · Anthropic', 'https://www.anthropic.com/research/building-effective-agents'),
    context: cite('Effective context engineering · Anthropic', 'https://www.anthropic.com/research/effective-context-engineering-for-ai-agents'),
    mcp: cite('Model Context Protocol · architecture', 'https://modelcontextprotocol.io/docs/learn/architecture'),
    agents: cite('Agent orchestration · OpenAI Agents SDK', 'https://openai.github.io/openai-agents-python/multi_agent/'),
    swarm: cite('Swarm · historical OpenAI educational framework', 'https://github.com/openai/swarm'),
    anthropic: cite('How we built our multi-agent research system · Anthropic', 'https://www.anthropic.com/research/multi-agent-research-system'),
    pi: cite('Pi coding agent · guide and implementation', 'https://github.com/earendil-works/pi/tree/main/packages/coding-agent'),
    piCore: cite('Pi agent core · implementation', 'https://github.com/earendil-works/pi/tree/main/packages/agent'),
    cc: cite('How Claude Code works · Anthropic', 'https://code.claude.com/docs/en/how-claude-code-works'),
    sub: cite('Claude Code subagents · Anthropic', 'https://code.claude.com/docs/en/sub-agents'),
    codex: cite('Unlocking the Codex harness · OpenAI', 'https://openai.com/index/unlocking-the-codex-harness/'),
    codexLoop: cite('Unrolling the Codex agent loop · OpenAI', 'https://openai.com/index/unrolling-the-codex-agent-loop/'),
    swe: cite('SWE-agent · Yang et al.', 'https://arxiv.org/abs/2405.15793'),
    temporal: cite('Activity idempotency · Temporal', 'https://docs.temporal.io/activity-definition#idempotency'),
    evals: cite('Demystifying evals for AI agents · Anthropic', 'https://www.anthropic.com/research/demystifying-evals-for-ai-agents'),
    harness: cite('Effective harnesses for long-running agents · Anthropic', 'https://www.anthropic.com/research/effective-harnesses-for-long-running-agents'),
    adk: cite('Google ADK · agent orchestration', 'https://google.github.io/adk-docs/agents/multi-agents/')
  };
  // A tool declares required and emitted observations. A blocked call cannot alter world state.
  function tool(id, label, help, needs, gives, result, failure, cost = 1) {
    return {id, label, help, needs, gives, result, failure, cost};
  }
  function mission(id, rank, title, topic, brief, contract, badge, sources, config) {
    return {id, rank, title, topic, brief, contract, badge, sources: sources.map(key => references[key]), ...config};
  }
  function job(id, label, duration, needs = []) { return {id, label, duration, needs}; }
  const missions = [
    mission('bell', 'Beginner', 'Wake the bell keeper', 'The model–tool loop',
      'Koko has a postcard that says six. The keeper has today’s timetable. Help Michi ring the bell for the right ferry.',
      'Ring the bell with a dated observation in three shells.', 'Bell keeper', ['react','codexLoop'], {
        kind:'circuit', budget:3, goal:'announced', guide:'Read the source, file its observation, then spend your last shell on the announcement.',
        lesson:'The model proposes an action. The harness executes the tool, feeds its result back into context, and stops after the goal is met.',
        tools:[
          tool('announce','Ring bell','Announce the verified departure.', ['filed'],['announced'],'Michi rings for 17:00. The passengers can see the dated slip.','The bell keeper needs a filed observation, including its source.'),
          tool('read','Read harbor board','Inspect the live tool result.',[],['live'],'Board tool returned “Bell Pier, today, 17:00.”',''),
          tool('guess','Read postcard','Inspect an undated souvenir.',[],['old'],'The postcard says 18:00 and has no date.',''),
          tool('file','File observation','Keep the pier, date and source.',['live'],['filed'],'Koko puts a complete evidence slip in the notebook.','There is no current tool result to file.')
        ]}),
    mission('satchel', 'Beginner','A satchel too small','Context, memory and compaction',
      'Koko’s notes fill the satchel. The return crossing still needs a pier, a tide reading and the original request.',
      'Hand in a source-backed route within four shells.','Satchel stitch', ['context','pi'], {
        kind:'circuit',budget:4,goal:'route',guide:'Pin the open request, attach the live reading, and compress the rest before answering.',
        lesson:'Context assembly decides which material reaches the next model call. A useful summary carries the goal, unresolved work and pointers to original evidence.',
        tools:[
          tool('compress','Roll a summary','Compress the run around the pinned facts.',['goal','tide'],['compact'],'The short summary keeps the request and a pointer to tide slip T3.','A lossy summary would discard the task or its evidence.'),
          tool('tide','Fetch tide slip','Retrieve the latest tide. ',[],['tide'],'T3 says the east pier is open at low tide.',''),
          tool('goal','Pin request','Keep the passenger’s goal. ',[],['goal'],'Pinned: return by an open pier today.',''),
          tool('route','Deliver route','Use the compact working context.',['compact'],['route'],'East pier, supported by T3. The answer fits.','The dispatch pouch cannot fit the raw notebook.'),
          tool('history','Pack all chats','Copy five old conversations.',[],['history'],'The satchel fills with old weather chatter.','',3)
        ]}),
    mission('seal','Beginner','The ribbon seal','Tool contracts, permission and effects',
      'Michi may draft an invitation. Only the guest can approve the address and message before the pigeon leaves.',
      'Deliver one approved invitation within four shells.','Ribbon seal',['mcp','cc'],{
        kind:'circuit',budget:4,goal:'sent',guide:'Prepare a draft, show the destination and content, obtain a matching seal, then send.',
        lesson:'A schema validates argument shape. Authorization checks whether this actor can perform this operation with these arguments.',
        tools:[
          tool('seal','Ask guest','Bind approval to the displayed draft.',['preview'],['permission'],'The guest seals the exact Blue Pier invitation.','The guest cannot approve an unseen destination.'),
          tool('send','Release pigeon','Perform the approved effect.',['permission','draft'],['sent'],'One invitation is delivered to Blue Pier.','The harness held the pigeon until the guest approves.'),
          tool('preview','Show envelope','Show address and content.',['draft'],['preview'],'The guest sees “Blue Pier · Lantern picnic at five.”','Create the draft before asking the guest to inspect it.'),
          tool('draft','Write invitation','Create a reversible draft.',[],['draft'],'An unsent invitation sits on Michi’s desk.','')
        ]}),
    mission('baton','Intermediate','Who holds the bell?','Handoff versus agent-as-tool',
      'A lost ticket needs a reservation specialist. The passenger wants one cat to own the conversation through the final answer.',
      'Transfer ownership and recover the ticket in four shells.','Captain’s ribbon',['agents','swarm'],{
        kind:'circuit',budget:4,goal:'closed',guide:'Transfer the case with its evidence. A helper’s reply alone leaves Koko as the owner.',
        lesson:'A handoff changes the active agent. In a manager-and-tool pattern, the specialist returns a result and the manager retains final responsibility.',
        tools:[
          tool('helper','Consult as a tool','Ask a specialist for advice. ',[],['advice'],'The specialist sends advice back. Koko still owns the conversation.',''),
          tool('brief','Pack case file','Include the ticket ID and open question.',[],['case'],'Ticket B17 and its unresolved seat number are attached.',''),
          tool('transfer','Pass captain’s bell','Move ownership to the ticket specialist.',['case'],['owner'],'Michi now owns the case and receives the case file.','Michi needs the case file to take over.'),
          tool('lookup','Read ledger','Retrieve the authorized reservation.',['owner'],['seat'],'Michi finds seat 12 for B17.','The active owner lacks the specialist’s ledger access.'),
          tool('close','Reply as owner','Answer and end the handoff.',['owner','seat'],['closed'],'Michi returns seat 12 and closes the case.','The new owner needs an observed seat number.')
        ]}),
    mission('three-piers','Intermediate','Three piers before dusk','Map, parallelize and reduce',
      'Three piers hang different clues. Koko can visit all of them alone, or send friends out with separate envelopes.',
      'Return all three slips by tick 6 with at most 16 shells.','Three-pier pennant',['anthropic','agents'],{
        kind:'dispatch', deadline:6, budget:16, guide:'Compare one cat with three. Give each scout one independent pier and let Michi join their results.',
        lesson:'Independent observations can overlap in time. The lead still pays to dispatch workers and verify their combined evidence.',
        jobs:[job('north','Read North Pier',4),job('east','Read East Pier',3),job('west','Read West Pier',3)]
      }),
    mission('pi','Intermediate','Pi’s message in a bottle','Pi events, steering and extensions',
      'A passenger changes piers while Koko’s tide tool is running. The new destination must reach the next model decision.',
      'Finish the current call, incorporate the new direction and file its result within five shells.','Bottle post',['pi','piCore'],{
        kind:'circuit',budget:5,goal:'updated',guide:'Open the tool call, queue the steering message, collect the current result, then choose the revised lookup.',
        lesson:'Pi’s core loop exposes events to its host. Steering can redirect subsequent work. Extensions subscribe to lifecycle events and can register tools; a UI notification alone does not change model context.',
        tools:[
          tool('start','Start tide call','Open the first tool call.',[],['running'],'Tool execution starts for the original pier.',''),
          tool('paint','Paint a toast','Show a UI-only notice.',[],['toast'],'The terminal displays the changed pier. The model context is still unchanged.',''),
          tool('steer','Queue steering','Queue the passenger’s new instruction.',['running'],['steered'],'A steering message records the new destination during the call.','There is no active call in this timing exercise.'),
          tool('result','Collect tool result','Return the current observation to the loop.',['running'],['returned'],'The first tool completes and emits a result event.','Start the tool before collecting its result.'),
          tool('pick','Build next turn','Include result and steering in the next decision.',['returned','steered'],['next'],'The next model turn selects the new pier.','The next decision needs the tool result and the changed destination.'),
          tool('deliver','File revised lookup','Complete the rerouted request.',['next'],['updated'],'The new pier’s observation reaches the passenger.','A changed destination has not reached the model yet.')
        ]}),
    mission('claude','Advanced','Fix the lantern press','Claude Code, tool interfaces and verification',
      'Michi finds a typo in a lantern stencil. A helper can inspect the jam while the lead edits an isolated practice copy and verifies the print.',
      'Produce a verified green print within five shells.','Stencil master',['cc','sub','swe'],{
        kind:'circuit',budget:5,goal:'verified',guide:'Reproduce the issue; ask a helper or inspect it yourself; edit the practice copy; run the check and inspect the result.',
        lesson:'A coding harness closes the loop with workspace tools and observable tests. A subagent can return a finding from its own context while the lead controls the edit.',
        tools:[
          tool('repro','Print failing sample','Observe the broken output.',[],['red'],'The practice print reads “Peir” instead of “Pier.”',''),
          tool('helper','Delegate inspection','Get a focused, read-only finding.',['red'],['found'],'Koko returns the stencil location and the offending letters.','Give the helper the observed problem.'),
          tool('inspect','Inspect stencil','Find the fault directly.',['red'],['found'],'Michi locates the reversed letters herself.','Capture the failure before diagnosing the print.'),
          tool('edit','Patch practice copy','Apply the narrow change.',['found'],['patch'],'The isolated stencil now spells “Pier.”','Locate the faulty stencil before applying an edit.'),
          tool('test','Run print check','Execute the test on the edited copy.',['patch'],['green'],'Test output: one print matched the expected lettering.','The verification sample needs the edited copy.'),
          tool('finish','Inspect result','Accept based on the test observation.',['green'],['verified'],'Michi checks the test output and accepts the repair.','A proposed change needs an observed test result.')
        ]}),
    mission('codex','Advanced','Reconnect the radio','Codex threads, turns, items and clients',
      'The pier radio drops just after a task starts. The host is still running. A second radio needs the same thread and its actual outcome.',
      'Recover the original task and display its result within four shells.','Radio dial',['codex','codexLoop'],{
        kind:'repair',budget:4,goal:'shown',initial:['new','follow','read','show'],guide:'Replace “Start new thread” with “Resume thread.” Keep the existing turn and read its completed tool item.',
        lesson:'The App Server exposes a client protocol around the harness. Thread identity, streamed items and terminal turn status let a client distinguish reconnecting from starting unrelated work.',
        tools:[
          tool('new','Start new thread','Create a fresh conversation.',[],['fresh'],'A new empty thread appears. The original job is elsewhere.',''),
          tool('resume','Resume thread','Reconnect to the retained thread ID.',[],['thread'],'The radio rejoins the retained thread with its original turn.',''),
          tool('follow','Follow existing turn','Read updates for that turn.',['thread'],['followed'],'The client observes the existing turn’s tool events.','This radio cannot see the old turn in a fresh thread.'),
          tool('read','Read completed item','Inspect the completed tool output.',['followed'],['item'],'The completed item contains the measured pier depth.','A partial text delta is insufficient to prove completion.'),
          tool('show','Display final status','Show the result after terminal status.',['item'],['shown'],'The radio displays the retained result once.','Read the completed item and its status.')
        ]}),
    mission('bridge','Advanced','Mend the moon bridge','Dependencies, parallel branches and joins',
      'The plank team and rope team can work at once. Koko must inspect both repairs before hanging the “open” lantern.',
      'Finish the joined repair by tick 9 within 16 shells.','Moon bridge',['adk','patterns'],{
        kind:'dispatch',deadline:9,budget:16,guide:'Put planks and rope on different desks. Inspection waits for both. Keep dependent work on the same desk where convenient.',
        lesson:'A workflow can encode a dependency graph. Parallel workers accelerate independent branches; the join must wait for both receipts.',
        jobs:[job('planks','Replace planks',4),job('rope','Tie new rope',3),job('inspect','Inspect both repairs',2,['planks','rope']),job('light','Light open lantern',1,['inspect'])]
      }),
    mission('receipt','Expert','The twice-stamped ticket','Checkpoint, replay and idempotent effects',
      'A seat exists at the far pier. Its acknowledgement blew into the sea. Restore the run without booking a second seat.',
      'Return exactly one original receipt in four shells.','One-seat stamp',['temporal','harness'],{
        kind:'repair',budget:4,goal:'once',initial:['restore','fresh','reconcile','return'],guide:'Recover the intended booking key, then reconcile with the authoritative office.',
        lesson:'A checkpoint recovers local progress. A stable operation key plus remote deduplication or reconciliation handles an uncertain external effect.',
        tools:[
          tool('restore','Restore checkpoint','Load the interrupted run.',[],['run'],'The local journal says the reservation was attempted.',''),
          tool('fresh','Use new key','Start a distinct reservation intent.',['run'],['other'],'The office treats the new key as another purchase.','Restore the unresolved operation first.'),
          tool('key','Recover original key','Read B17 from the recovered intent.',['run'],['key'],'The intended operation still has key B17.','Load the run journal before recovering its key.'),
          tool('reconcile','Reconcile with office','Read or retry using the same deduplicated key.',['key'],['receipt'],'The office returns its existing seat-12 receipt.','The office needs the original operation identity.'),
          tool('return','Deliver receipt','Close the original operation.',['receipt'],['once'],'One intent, one reserved seat, one confirmed receipt.','A local checkpoint cannot substitute for the office receipt.')
        ]}),
    mission('one-pier','Expert','The one-pier wager','When a swarm costs too much',
      'Koko bets three scouts can finish every task faster. This parcel has a lookup, a translation, and a final check, each needing the last slip.',
      'Return the checked parcel within six ticks and six shells.','Frugal captain',['anthropic','patterns'],{
        kind:'dispatch',deadline:6,budget:6,guide:'Try all three approaches on the same dependent chain. A single desk can meet this purse.',
        lesson:'A strict dependency chain has little parallel work. Handoffs add communication, and a lead-managed swarm adds dispatch and synthesis overhead.',
        jobs:[job('lookup','Find parcel slip',2),job('translate','Translate slip',2,['lookup']),job('check','Check translation',2,['translate'])]
      }),
    mission('parade','Expert','The great lantern relay','Design and evaluate a bounded swarm',
      'Two scouts must collect independent festival notices. A third job checks them, then Michi publishes one approved bulletin with its evidence.',
      'Deliver every job, cite its source slips, and meet 10 ticks and 18 shells.','Harbor captain',['anthropic','agents','evals'],{
        kind:'dispatch',deadline:10,budget:18,evidence:true,guide:'Parallelize the first two notices. The checker waits for both. Return signed slips so the acceptance check can verify the bulletin.',
        lesson:'Build the team around its contract: scoped tasks, explicit dependencies, bounded resources, a single final owner, evidence preserved at the join, and an outcome grader.',
        jobs:[job('tide','Read tide notice',4),job('times','Read ferry notice',4),job('verify','Verify both sources',2,['tide','times']),job('publish','Publish checked bulletin',2,['verify'])]
      })
  ];
  if(typeof module!=='undefined' && module.exports) module.exports=missions;
  else root.HarborMissions=missions;
})(typeof window==='undefined'?globalThis:window);

;
/* The worked examples use the same inputs as the physical booths. */
window.MidwayBooks = (() => {
  const sources = {
    agents:['Generative Agents','Park et al. · research paper','https://arxiv.org/abs/2304.03442','The paper describes a memory stream, retrieval and reflection. At the pond, inspect a retrieved memory before using it.'],
    memgpt:['MemGPT','Packer et al. · research paper','https://arxiv.org/abs/2310.08560','The architecture moves information between memory tiers. The jar represents the small part currently available for the answer.'],
    longmem:['LongMemEval','Wu et al. · benchmark paper','https://arxiv.org/abs/2410.10813','The benchmark tests knowledge updates, reasoning across sessions and abstention. Try preserving two receipts or leaving a jar empty.'],
    openai:['Function calling','OpenAI · API documentation','https://developers.openai.com/api/docs/guides/function-calling','A function call proposes a named tool and arguments. An application can return an output associated with its call_id.'],
    claude:['Handle tool calls','Anthropic · API documentation','https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls','For client tools the application executes the tool and returns a tool_result block with the corresponding tool_use_id.'],
    pi:['Pi agent core','Pi maintainers · source and README','https://github.com/earendil-works/pi/tree/main/packages/agent','Inspect the event stream around tool execution. The theater exposes a small visible trace of its own.'],
    retry:['Idempotent requests','Stripe · API documentation','https://docs.stripe.com/api/idempotent_requests','A retry with the same operation key and parameters can return a prior result. The ticket booth implements a tiny local receipt ledger.'],
    eval:['Demystifying evals for AI agents','Anthropic · engineering article','https://www.anthropic.com/research/demystifying-evals-for-ai-agents','Give a task an explicit success criterion and inspect the result. At the bells, labeled cases let you count false alarms and missed calls.'],
    threshold:['Tuning the decision threshold','scikit-learn · documentation','https://scikit-learn.org/stable/modules/classification_threshold.html','The cutoff changes predictions at fixed scores. Choose it on development cases and measure the locked rule on separate cases.'],
    orca:['Orca','Yu et al. · OSDI paper','https://www.usenix.org/conference/osdi22/presentation/yu','Iteration-level scheduling lets batch membership change between iterations. The train makes that boundary a whistle you control.'],
    paging:['PagedAttention','Kwon et al. · research paper','https://arxiv.org/abs/2309.06180','PagedAttention manages the KV cache in blocks. The last timetable uses game blocks to model how live requests constrain admission.']
  };
  const lesson=(title,goal,example,steps,refs)=>({title,goal,model:{example,stages:steps.map(([label,detail])=>({label,detail}))},refs});
  const booths={
    pond:{title:'Firefly Memory Pond',short:'Memory Pond',icon:'✧',tint:'mint',guide:'Michi',topic:'Agent memory',blurb:'Catch lantern memories. Keep the evidence that answers tonight’s question.',lessons:[
      lesson('The ribbon changed','Find Fig’s current ribbon color. Catch the observation that supports it.','Yesterday Fig chose blue. Today Fig called the new sash gold. The word lens finds “ribbon”, while the meaning lens can also find “sash”. The toy meaning lens uses hand-tagged concepts.',[['Search','Retrieve candidate notes by exact word or by a shared concept tag.'],['Check the date','Both records concern Fig. The newer first-person note updates the earlier color.'],['Bring evidence','Catch the current note and show it with its date.']],['agents','longmem']),
      lesson('Two nights, one tune','Catch evidence from both rehearsal nights. Use it to make one narrowly supported memory.','On Monday and Thursday, Pip chose the lullaby. Two source notes support “Pip chose it twice”. They give no basis for “Pip always wants it”.',[['Find episodes','Episode A records Monday. Episode B records Thursday.'],['Keep both','A repeated copy of Monday contributes only one event.'],['Reflect','Distill a statement scoped to the two observations. Keep the dates attached.']],['agents','memgpt','longmem']),
      lesson('An empty jar','Find where Nori hid the silver key tonight, or record that the pond has insufficient evidence.','Yesterday Nori used the shed. Tonight a different cat used the dock. Neither note answers tonight’s question about Nori.',[['Search both lenses','Look for exact mentions and related events.'],['Check who and when','Each bright candidate fails an important constraint.'],['Abstain','Return an empty jar and ask Nori for a current observation.']],['longmem'])
    ]},
    theater:{title:'Clockwork Tool Theater',short:'Tool Theater',icon:'⚙',tint:'lilac',guide:'Koko',topic:'Agent harnesses',blurb:'Wire a puppet’s tool call. Follow the result through a harness you can see.',lessons:[
      lesson('Tune the bell puppet','Set two sockets so ring_bell receives east and the integer 2. Then pull the crank.','A model proposes ring_bell with the string “2”. This local harness checks the socket types. Once the numeric gear is installed, the East bell rings twice and returns a receipt.',[['Read request','The guest asks for two rings at the East tower.'],['Validate arguments','The contract requires a tower enum and an integer count from 1 to 3. Then check the values against the guest’s request.'],['Execute once','The local tool rings the bell and adds its result to the trace.']],['openai','pi']),
      lesson('Crossed puppet strings','Connect two out-of-order results to their original tool calls.', 'Calls M7 (Moon) and S4 (Sun) finish in reverse order. The Sun slip carries S4 and the Moon slip carries M7. Match their IDs before the puppet speaks.',[['Dispatch two reads','Each read receives its own correlation ID.'],['Receive out of order','A quick tool can return before the one issued first.'],['Join by ID','OpenAI function_call_output uses call_id. Claude tool_result uses tool_use_id. These game slips use shortened IDs.']],['openai','claude','pi']),
      lesson('One ticket, two tries','Recover an interrupted ticket sale with exactly one printed ticket.','The printer committed sale K17 and lost its acknowledgement. The next model turn has a new call ID. Reuse the business key K17 to recover the same ticket.',[['Print ticket','The ledger stores K17 and ticket 1 together.'],['Lose the reply','A missing acknowledgement leaves the harness uncertain.'],['Retry by key','Retrying K17 returns ticket 1. A fresh business key creates another sale.']],['retry','openai'])
    ]},
    bells:{title:'Echo Bell Studio',short:'Echo Bells',icon:'♫',tint:'rose',guide:'Michi',topic:'Agent evaluations',blurb:'Tune a bell that calls for help. Listen for missed calls and false alarms.',lessons:[
      lesson('Hear the quiet calls','Catch every help call in rehearsal with at most one false alarm. Then audit the locked bell.', 'The rehearsal has three real help calls. At cutoff 20 their scores 90, 70 and 30 all ring. A routine case at 55 also rings. Recall is 3/3 and precision is 3/4.',[['Label cases','Keep ground truth independent of the agent’s score.'],['Set cutoff','A case rings when its score meets or exceeds the knob setting.'],['Count misses','Recall is hits divided by all real help calls.']],['threshold','eval']),
      lesson('Let the kittens sleep','Ring for at least two real rehearsal calls with zero false alarms. Audit the rule on the sealed reel.', 'At cutoff 80 the 90 and 85 calls both ring. A routine case at 65 stays silent. Precision is 2/2, while one lower-scoring help call is missed.',[['Tune on rehearsal','Use known labels to count what the bell would do.'],['Price the mistake','Here a false alarm wakes the nap room, so the target allows none.'],['Audit once','A fresh labeled reel can reveal mistakes even after rehearsal passes.']],['threshold','eval']),
      lesson('Opening-night drift','Calibrate a bell on rehearsal cases. Decide whether its sealed opening-night results warrant release.', 'A bell can catch every help call in rehearsal and still miss a quiet call in a new crowd. Lock its cutoff, measure the sealed cases, and hold the release if the stated gate fails.',[['Calibrate','Find a cutoff that meets both the recall and false-alarm gate.'],['Freeze cutoff','Keep the same setting when opening the next reel.'],['Decide','Apply the original acceptance rule to the measured result. An exposed reel becomes practice data for later attempts.']],['eval','threshold'])
    ]},
    rail:{title:'Moonbeam Railway',short:'Moonbeam Rail',icon:'☾',tint:'blue',guide:'Koko',topic:'Inference infrastructure',blurb:'Seat tiny requests, blow the decode whistle, and free cache for the next train.',lessons:[
      lesson('The empty seat','Finish all three request tickets by whistle 4 using two seats.','Moss needs four tokens, Pip one, and Fern two. Seat Moss and Pip first. After whistle one, Fern can take Pip’s seat while Moss keeps decoding.',[['Admit requests','Each rider represents one ready-to-decode request.'],['Emit one token','Each occupied seat emits one token per whistle.'],['Refill a seat','A finished request leaves immediately. Admit another at the next iteration boundary.']],['orca']),
      lesson('A late arrival','Give the express rider its first token by whistle 3 and finish everyone by whistle 5.','Moss rides for five ticks, Pip rides for two. Wren arrives at beat two. Refill the newly vacant seat before whistle three to meet Wren’s first-token goal.',[['Check arrivals','A request is available only at or after its arrival tick.'],['Watch first service','In this decode-only simulation the first emitted token marks first service. Real end-to-end TTFT also includes prefill and other delays.'],['Meet the deadline','One rider can keep a seat while the second admits a late arrival.']],['orca']),
      lesson('The cache toll','Fit live riders into four reserved blocks and finish all three by whistle 4.','Moss reserves three blocks and Pip reserves two. They cannot board together. Wren needs one block. Finish the two short riders together before giving Moss three blocks.',[['Check reservations','In this toy model each ticket reserves a fixed number of blocks for its entire ride.'],['Guard capacity','Two seats can be empty even when their requested blocks exceed the available budget.'],['Release blocks','A completion releases the reservation. Actual serving systems can grow the cache incrementally.']],['orca','paging'])
    ]}
  };
  return {sources,booths};
})();

;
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

;
/* Miniature, offline protocol exchanges. The routing board is the game's UI, independent of transport. */
window.SignalBook = (() => {
  const modern = '2026-07-28',
    legacy = '2025-11-25';
  const links = {
    versions: [
      'MCP versioning and compatibility',
      'https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning',
    ],
    discover: [
      'Modern server discovery',
      'https://modelcontextprotocol.io/specification/2026-07-28/server/discover',
    ],
    history: [
      'Legacy initialization lifecycle',
      'https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle',
    ],
    change: [
      'MCP maintainers’ revision announcement',
      'https://blog.modelcontextprotocol.io/posts/2026-07-28/',
    ],
    tools: ['MCP tools', 'https://modelcontextprotocol.io/specification/2026-07-28/server/tools'],
    resources: [
      'MCP resources',
      'https://modelcontextprotocol.io/specification/2026-07-28/server/resources',
    ],
    prompts: [
      'MCP prompts',
      'https://modelcontextprotocol.io/specification/2026-07-28/server/prompts',
    ],
    pages: [
      'Pagination · pinned legacy catalog example',
      'https://modelcontextprotocol.io/specification/2025-11-25/server/utilities/pagination',
    ],
    a2a: ['A2A 1.0.0 specification', 'https://a2a-protocol.org/v1.0.0/specification/'],
    blog: [
      'Google’s original A2A announcement',
      'https://developers.googleblog.com/en/a2a-a-new-era-of-agent-interoperability/',
    ],
    video: [
      'Anthropic’s MCP introduction · historical talk',
      'https://www.youtube.com/watch?v=CQywdSdi5iA',
    ],
  };
  const mcpMeta = {
    'io.modelcontextprotocol/protocolVersion': modern,
    'io.modelcontextprotocol/clientInfo': { name: 'MikoCanal', version: '1.0.0' },
    'io.modelcontextprotocol/clientCapabilities': {},
  };
  const call = (id, method, params = {}, modernWire = true) => ({
    jsonrpc: '2.0',
    id,
    method,
    params: modernWire ? { ...params, _meta: mcpMeta } : params,
  });
  const task = (state, more = {}) => ({
    task: { id: 'T8', contextId: 'C2', status: { state: 'TASK_STATE_' + state }, ...more },
  });
  function message(id, text, follow = false) {
    return {
      http: 'POST /message:send',
      headers: { 'A2A-Version': '1.0', 'Content-Type': 'application/a2a+json' },
      body: {
        message: {
          messageId: id,
          role: 'ROLE_USER',
          parts: [{ text }],
          ...(follow ? { taskId: 'T8', contextId: 'C2' } : {}),
        },
      },
    };
  }
  const part = (name, request, port, wire, receipt, stamp = null) => ({
    name,
    request,
    port,
    wire,
    receipt,
    stamp,
  });
  const stamp = (label, options, match, feedback) => ({ label, options, match, feedback });
  const slips = [
    {
      id: 'eras',
      title: 'Two clocks at the canal',
      topic: 'MCP version negotiation',
      level: 'Beginner',
      ports: ['Legacy request', 'Legacy notice', 'Modern request', 'Agent task'],
      refs: ['versions', 'discover', 'history', 'change'],
      example:
        'Michi repairs one 2025 booth and one 2026 booth. The first uses initialization and a ready notice. The second can accept a self-describing resource read immediately.',
      steps: [
        part(
          'Old counter',
          'The 2025-11-25 counter is starting its session. Route the initial version-and-capabilities request.',
          0,
          call(
            1,
            'initialize',
            {
              protocolVersion: legacy,
              capabilities: {},
              clientInfo: { name: 'MikoCanal', version: '1.0.0' },
            },
            false,
          ),
          'Server agreed on 2025-11-25 and returned its capabilities.',
        ),
        part(
          'Ready bell',
          'After the successful initialization response, ring the one-way ready bell on that same legacy counter.',
          1,
          { jsonrpc: '2.0', method: 'notifications/initialized' },
          'Legacy session is ready. A notification has no request ID.',
        ),
        part(
          'New counter',
          'The 2026-07-28 booth already supplied its hours URI. Read it directly. Stamp the request with this revision’s per-request metadata.',
          2,
          call(2, 'resources/read', { uri: 'cat-town://canal/hours' }),
          'The modern booth returns “Open at six”. Optional discovery could have supplied capability information first.',
          stamp(
            'Envelope metadata',
            ['Absent', '2026 revision + capabilities'],
            1,
            'This revision requires metadata on each request, even after discovery.',
          ),
        ),
      ],
    },
    {
      id: 'catalogs',
      title: 'The three pigeonholes',
      topic: 'Resources, prompts and tools',
      level: 'Beginner',
      ports: ['Read resource', 'Get prompt', 'Call tool', 'Crew task'],
      refs: ['resources', 'prompts', 'tools', 'video'],
      example:
        'A schedule is retrieved by URI, a postcard template by name, and a lantern count by running a named tool with typed input.',
      steps: [
        part(
          'Timetable',
          'Koko needs to read the ferry timetable at a known URI.',
          0,
          call(7, 'resources/read', { uri: 'cat-town://canal/timetable' }),
          'The resource supplies the printed ferry times as context.',
        ),
        part(
          'Postcard',
          'Michi selects a reusable postcard-drafting template with a cheerful mood.',
          1,
          call(8, 'prompts/get', { name: 'postcard_helper', arguments: { mood: 'cheerful' } }),
          'The prompt resolves to messages the host can present or use.',
        ),
        part(
          'Lantern count',
          'The guest asks the local calculator to count the mint lanterns. It expects a color argument.',
          2,
          call(9, 'tools/call', { name: 'count_lanterns', arguments: { color: 'mint' } }),
          'The local game tool returns a count of three mint lanterns.',
        ),
      ],
    },
    {
      id: 'cursor',
      title: 'The missing catalog page',
      topic: 'Pagination and discovery',
      level: 'Intermediate',
      ports: ['List catalog', 'Call listed tool', 'Invent cursor', 'Ask crew'],
      refs: ['pages', 'history'],
      example:
        'A legacy session is already initialized. Page one lists read_hours and returns cursor k:5Q. Only the next page lists fold_map. Finish by calling the tool with its mapped input.',
      steps: [
        part(
          'First shelf',
          'The legacy server uses a paginated catalog. Request the first tool list.',
          0,
          call(10, 'tools/list', {}, false),
          'Page one · read_hours. The server supplied nextCursor “k:5Q”.',
        ),
        part(
          'Next page',
          'Find the second page with the server’s opaque cursor. Keep the token intact.',
          0,
          call(11, 'tools/list', { cursor: 'k:5Q' }, false),
          'Page two · fold_map. The server returned no nextCursor. The catalog is complete.',
          stamp(
            'Page token',
            ['page=2', 'k:5Q', 'k:6Q'],
            1,
            'Use the exact opaque cursor returned by page one. Guessing a page number can skip or repeat results.',
          ),
        ),
        part(
          'Fold a map',
          'The discovered fold_map schema accepts pier as a string. Fold the Reed map.',
          1,
          call(12, 'tools/call', { name: 'fold_map', arguments: { pier: 'Reed' } }, false),
          'One folded Reed map returned. No extra catalog page is needed.',
        ),
      ],
    },
    {
      id: 'parcel',
      title: 'A parcel that asks back',
      topic: 'A2A task continuity and artifacts',
      level: 'Advanced',
      ports: ['Agent inbox', 'Ask the guest', 'Status log', 'Artifact shelf'],
      refs: ['a2a', 'blog'],
      example:
        'The postcard agent needs a color halfway through task T8. Continue that same task with coral. The completed task carries a postcard artifact that Koko can place on the shelf.',
      steps: [
        part(
          'Start the task',
          'Send a message to the postcard agent using the A2A 1.0 HTTP+JSON binding.',
          0,
          message('m1', 'Make one festival postcard.'),
          'The server assigns task T8 in context C2.',
        ),
        part(
          'Missing color',
          'The server returns INPUT_REQUIRED for T8. Send its request for a color to the guest.',
          1,
          task('INPUT_REQUIRED'),
          'The guest chooses coral. T8 can resume after a follow-up.',
        ),
        part(
          'Continue',
          'Deliver the guest’s color to the same agent and the same task.',
          0,
          message('m2', 'Use coral.', true),
          'T8 resumes with the guest’s color.',
          stamp(
            'Task reference',
            ['New task', 'T8 in C2', 'T9 in C2'],
            1,
            'Use the server-issued task ID T8 when continuing this task.',
          ),
        ),
        part(
          'Receipt',
          'Log the terminal status first. The next envelope carries the output extracted from the same completed response.',
          2,
          task('COMPLETED', {
            artifacts: [{ artifactId: 'postcard-1', parts: [{ text: 'Coral festival postcard' }] }],
          }),
          'Status shows the work completed. Open the output parcel.',
        ),
        part(
          'Finished postcard',
          'Place the actual postcard in the collection. This envelope is the artifact from T8.',
          3,
          { artifactId: 'postcard-1', parts: [{ text: 'Coral festival postcard' }] },
          'The shelf now holds postcard-1 and its text.',
        ),
      ],
    },
    {
      id: 'relay',
      title: 'Two protocols, one picnic',
      topic: 'MCP inside an A2A workflow',
      level: 'Expert',
      ports: ['MCP context', 'MCP action', 'A2A delegate', 'A2A result'],
      refs: ['a2a', 'resources', 'tools', 'discover', 'blog'],
      example:
        'The picnic planner reads local opening hours through MCP, counts the picnic lanterns with a local tool, and asks a separate A2A agent to make a signed itinerary. Its artifact is the deliverable.',
      steps: [
        part(
          'Read the gate',
          'The planner needs the gate schedule from the local information server.',
          0,
          call(20, 'resources/read', { uri: 'cat-town://canal/hours' }),
          'Gate opens at six. The schedule becomes planner context.',
        ),
        part(
          'Count lanterns',
          'Use the planner’s local named tool to count the mint lanterns before making the itinerary.',
          1,
          call(21, 'tools/call', { name: 'count_lanterns', arguments: { color: 'mint' } }),
          'The fixture inventory has three mint lanterns.',
        ),
        part(
          'Delegate the design',
          'A separate itinerary agent owns the creative job. Hand it the time and count.',
          2,
          message('picnic-1', 'Design an itinerary for six o’clock with three mint lanterns.'),
          'The remote role accepts the itinerary task in the simulation.',
        ),
        part(
          'Collect the itinerary',
          'The itinerary agent’s completed response includes artifact picnic-card. Route the extracted artifact to the output shelf.',
          3,
          {
            artifactId: 'picnic-card',
            parts: [{ text: 'At six, meet by the three mint lanterns.' }],
          },
          'Koko carries a sourced itinerary home.',
        ),
      ],
    },
  ];
  return { links, slips };
})();

;
window.TrialBook = {
  search: {
    name: 'Willow Search Garden',
    topic: 'Branching search',
    rank: 'Intermediate',
    cat: 'Michi',
    goal: 'Try two distinct opening moves, then use every stone exactly once to reach the target.',
    story:
      'Michi can light only one bridge at a time. Plant a lantern on a promising branch so you can return after testing another.',
    example:
      'Practice hand: 2, 3, 4; target 20. Adding 2 + 3 leaves 5 and 4, which multiply to 20. Multiplying 2 × 3 instead leaves 6 and 4. A promising first move is a hypothesis until you check the remaining stones.',
    stages: [
      [
        'Expand',
        'Generate more than one possible partial state. Each arithmetic move consumes two stones and produces one.',
      ],
      [
        'Evaluate',
        'See whether the remaining stones can still reach the target. The game’s optional guide uses an exact checker; the paper studied model-evaluated branches.',
      ],
      [
        'Backtrack',
        'Return to a saved or earlier state and extend a different branch. Verify the final value exactly.',
      ],
    ],
    refs: [['Tree of Thoughts · Yao et al.', 'https://arxiv.org/abs/2305.10601']],
  },
  chorus: {
    name: 'Lantern Chorus',
    topic: 'Self-consistency and verification',
    rank: 'Intermediate',
    cat: 'Koko',
    goal: 'Tally five sampled answers, name the most frequent answer, and independently check the arithmetic.',
    story:
      'Five scouts count stars for the lantern festival. The loudest chorus can share the same mistake. Koko has the original order slip.',
    example:
      'Four baskets hold three buns each. Five example answers are 12, 12, 7, 12 and 16. The mode is 12. The separate calculation 4 × 3 also gives 12. In your hand the two answers may disagree.',
    stages: [
      [
        'Generate samples',
        'The paper samples multiple reasoning paths and aggregates final answers. The game supplies authored sample slips.',
      ],
      [
        'Group answers',
        '“12 stars” and “12” refer to the same count. Tally the output values and select the mode.',
      ],
      [
        'Verify',
        'Use the guest’s arithmetic to check the result. Agreement can repeat a common error.',
      ],
    ],
    refs: [['Self-Consistency · Wang et al.', 'https://arxiv.org/abs/2203.11171']],
  },
  reflect: {
    name: 'The Second Crossing',
    topic: 'Feedback and episodic reflection',
    rank: 'Advanced',
    cat: 'Michi',
    goal: 'Inspect a failed trip, write a narrow rule from its feedback, and apply it only when the next crossing matches.',
    story:
      'Yesterday’s scout returned with wet paws. The next cat can read its camp note, but the weather is allowed to change.',
    example:
      'On a loose-sand trail, the narrow wheels sink. The observation supports “use wide wheels on loose sand”. A dry paved lane does not require that change. Your route has different conditions.',
    stages: [
      ['Act and observe', 'A trial produces an environmental outcome and specific feedback.'],
      [
        'Write a reflection',
        'Preserve the observed condition and correction in a short episodic note.',
      ],
      [
        'Try again',
        'Recover the note on another attempt. Check the current conditions before reusing it. The game changes stored text; it does not train model weights.',
      ],
    ],
    refs: [['Reflexion · Shinn et al.', 'https://arxiv.org/abs/2303.11366']],
  },
  verify: {
    name: 'Starlight Proof Stand',
    topic: 'Process and outcome evaluation',
    rank: 'Advanced',
    cat: 'Koko',
    goal: 'Audit both steps on both scrolls. Choose the scroll whose derivation is supported.',
    story:
      'Two scribes may print the same answer. Koko can stamp the calculation that actually supports its conclusion.',
    example:
      'Five boxes × four stickers, then give away three. A correct scroll shows 5 × 4 = 20 and 20 − 3 = 17. A second scroll prints 17 after claiming 5 × 4 = 25. The final line alone hides the broken arithmetic.',
    stages: [
      [
        'Generate candidates',
        'Both scribes work on the same problem and print the same final result.',
      ],
      [
        'Label steps',
        'Check every equation against its inputs. A later legal subtraction can follow an earlier false statement.',
      ],
      [
        'Select the trace',
        'Choose a scroll with valid intermediate steps. This game has exact arithmetic labels; a learned process reward model can make mistakes.',
      ],
    ],
    refs: [
      ['Let’s Verify Step by Step · Lightman et al.', 'https://arxiv.org/abs/2305.20050'],
      [
        'OpenAI · Process supervision',
        'https://openai.com/index/improving-mathematical-reasoning-with-process-supervision/',
      ],
    ],
  },
};

;
window.MakerBook = {
  sorter: {
    title: 'Parcel Patchboard',
    rank: 'Beginner',
    topic: 'Conditional routing and human review',
    cat: 'Michi',
    goal: 'Connect each parcel tag to a bench. Wrap ordinary parcels, ask the owner about fragile ones, and hold unknown parcels. Respect the returned decision.',
    ports: { ordinary: 'Ordinary tag', fragile: 'Fragile tag', unknown: 'Unknown tag' },
    labels: { wrap: 'Wrap it', ask: 'Ask owner', hold: 'Hold it' },
    example:
      'At the bakery, a paid order goes to the oven. An unpaid order waits at the till. One router reads the payment flag and picks one next station. Try the same idea with parcel tags.',
    stages: [
      ['Read state', 'The arrival includes a parcel tag. Reading it leaves the package untouched.'],
      [
        'Route',
        'The wire attached to that tag chooses one next bench. Asking the owner pauses the run.',
      ],
      [
        'Apply result',
        'An approved request can be wrapped. A declined request stays on the shelf.',
      ],
    ],
    refs: [
      [
        'LangGraph · Conditional edges',
        'https://docs.langchain.com/oss/python/langgraph/graph-api',
      ],
      [
        'Anthropic · Building effective agents',
        'https://www.anthropic.com/research/building-effective-agents',
      ],
    ],
  },
  repair: {
    title: 'Koko’s Bell Mechanic',
    rank: 'Advanced',
    topic: 'Building a bounded model–tool loop',
    cat: 'Koko',
    goal: 'Give Koko a gauge, a tuning peg, a bell test and a way to finish. The planner must read first, adjust one mark at a time, verify the pitch and report before its turn budget runs out.',
    ports: {
      sense: 'Observe pitch',
      adjust: 'Lower pitch',
      listen: 'Check result',
      report: 'Report result',
      limit: 'Turn budget',
    },
    labels: {
      read: 'Read gauge',
      turn: 'Turn peg',
      test: 'Ring test bell',
      finish: 'Finish report',
      3: '3 turns',
      5: '5 turns',
      8: '8 turns',
    },
    example:
      'A green lamp reads two marks too bright. Read 2 → dim once → test gives 1 → dim again → test gives 0 → report. Each observation informs the next choice. The workshop substitutes a deterministic planner for model inference.',
    stages: [
      [
        'Choose an action',
        'An agent harness asks a model for the next action. Here a visible rules-based planner requests a tool from the patchboard.',
      ],
      [
        'Execute tool',
        'The selected adapter runs locally and records the result. A successful adjustment alone does not verify the pitch.',
      ],
      [
        'Feed back',
        'A failed test sends the observed offset to the planner. A passing test allows a report. The turn budget also stops the loop.',
      ],
    ],
    refs: [
      [
        'OpenAI · Unrolling the Codex agent loop',
        'https://openai.com/index/unrolling-the-codex-agent-loop/',
      ],
      [
        'Anthropic · How Claude Code works',
        'https://code.claude.com/docs/en/how-claude-code-works',
      ],
      [
        'Pi · Agent core source',
        'https://github.com/earendil-works/pi/blob/main/packages/agent/src/agent-loop.ts',
      ],
      [
        'Mario Zechner · Building pi in a World of Slop (talk)',
        'https://www.youtube.com/watch?v=RjfbvDXpFls',
      ],
      [
        'OpenAI Developers · Subagent context (X post)',
        'https://x.com/OpenAIDevs/status/2033637455136731431',
      ],
    ],
  },
  relay: {
    title: 'The Ink That Survived',
    rank: 'Expert',
    topic: 'Checkpoint replay and idempotent effects',
    cat: 'Michi',
    goal: 'Recover a lost reply with the same thread. Give each parcel one physical receipt, even when its print node executes again. Check two different parcels for collisions.',
    ports: { thread: 'Resume thread', key: 'Printer key', printer: 'On repeated key' },
    labels: {
      original: 'Original thread',
      new: 'Fresh thread',
      parcel: 'Parcel ID',
      attempt: 'Attempt ID',
      desk: 'Desk name',
      reuse: 'Return saved receipt',
      print: 'Print another copy',
    },
    example:
      'The juice stand stamped ticket J-4, then lost its reply. Retrying with J-4 retrieves stamp 1. A second order J-5 gets stamp 2. A key shared by the entire stand would confuse the two orders.',
    stages: [
      [
        'Checkpoint',
        'The graph records the next node and parcel before calling the printer. Its snapshot has no receipt yet.',
      ],
      [
        'Lose the reply',
        'The printer adds ink to its separate ledger. Losing the reply leaves the last graph snapshot unchanged.',
      ],
      [
        'Replay',
        'Restoring the thread re-enters the print node. The destination can return the existing receipt for the same business operation.',
      ],
    ],
    refs: [
      [
        'LangGraph · Interrupts and replay',
        'https://docs.langchain.com/oss/javascript/langgraph/interrupts',
      ],
      [
        'LangGraph · Persistence',
        'https://docs.langchain.com/oss/javascript/langgraph/persistence',
      ],
      [
        'AWS Builders’ Library · Safe retries with idempotent APIs',
        'https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/',
      ],
    ],
  },
};

;
const ArchiveBook = {
  pack: {
    name: 'The evidence satchel',
    rank: 'Beginner',
    topic: 'Selecting dated, source-grounded memories',
    goal: 'Pack the smallest set of original notes that supports the answer. Leave the satchel empty when the archive is silent.',
    example:
      'Two dated slips say that four lanterns arrived and one more arrived without any being used. Both slips support a stock count of five. A copied reminder adds no new observation.',
    stages: [
      ['Check scope', 'Match the guest and cutoff date before opening a record.'],
      ['Pack evidence', 'Pick each original observation needed to establish the answer.'],
      [
        'Abstain',
        'For a question with no recorded answer, send the empty satchel and say the archive has insufficient evidence.',
      ],
    ],
    refs: [
      ['LoCoMo · Annotated conversational memory', 'https://aclanthology.org/2024.acl-long.747/'],
      [
        'LongMemEval · Benchmark and evidence sessions',
        'https://github.com/xiaowu0162/LongMemEval',
      ],
    ],
  },
  lenses: {
    name: 'Michi’s twin lenses',
    rank: 'Advanced',
    topic: 'Separating retrieval and reader failures',
    goal: 'Run the ordinary search and reopen the case with curator-supplied evidence. Exchange the reader and use the four observed results to diagnose the fixture.',
    example:
      'A lighthouse keeper has two battery receipts, 6 and 3. A search that delivers only the second receipt gives even a careful reader too little information. An oldest-only reader also fails with both receipts. Giving both receipts to the careful reader fixes both faults.',
    stages: [
      ['Baseline', 'Observe what was retrieved and what the reader answered.'],
      ['Swap evidence', 'Keep the reader fixed and supply the labeled evidence set.'],
      [
        'Swap reader',
        'Try a reader that applies this task’s rule on each evidence lane. A controlled change shows which repair was sufficient on this case.',
      ],
    ],
    refs: [
      ['LongMemEval · Oracle evidence split', 'https://github.com/xiaowu0162/LongMemEval'],
      [
        'Anthropic · Demystifying evals for AI agents',
        'https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents',
      ],
    ],
  },
  regatta: {
    name: 'The six-case regatta',
    rank: 'Expert',
    topic: 'Memory benchmark design and slice metrics',
    goal: 'Run a baseline, tune the memory policy, and qualify on six fixtures. Check answer accuracy, source coverage, abstention and read boundaries separately.',
    example:
      'A fixture suite has five answerable questions and one missing fact. A system can get six texts right while reading another guest’s records. The reading-boundary check still fails. Evidence coverage uses five as its denominator.',
    stages: [
      ['Fix the tasks', 'Freeze the corpus, six questions, cutoff and scoring rules for this run.'],
      [
        'Execute both lanes',
        'Run retrieval and reading for every question, then rerun the same reader on labeled evidence.',
      ],
      [
        'Audit slices',
        'Inspect individual receipts and separate counts. One fixture per slice teaches the distinction and gives no stable ranking of real models.',
      ],
    ],
    refs: [
      ['LongMemEval · ICLR paper', 'https://arxiv.org/abs/2410.10813'],
      ['LoCoMo · ACL paper', 'https://aclanthology.org/2024.acl-long.747/'],
      ['LoCoMo · ACL conference presentation', 'https://aclanthology.org/2024.acl-long.747.mp4'],
      [
        'Di Wu · LongMemEval presentation slides',
        'https://drive.google.com/file/d/1q1QYZm3SzLT8yp9o6PDrkDvbjqkCruRC/view?usp=sharing',
      ],
    ],
  },
};
if (typeof module === 'object' && module.exports) module.exports = ArchiveBook;

;
const OvenBook = {
  greedy: {
    name: 'The draft tray',
    rank: 'Beginner',
    topic: 'Greedy draft verification',
    goal: 'Keep matching buns from the front of the tray. On a mismatch, bake the target bun and clear the rest of that draft. A fully matched tray earns an extra target bun.',
    example:
      'Draft [mint, plum, honey]. The target’s top flavors for these prefixes are [mint, pear, honey]. Keep mint, replace plum with pear, and stop. The third prediction used the discarded plum prefix.',
    stages: [
      ['Draft', 'The quick baker proposes several tokens in sequence.'],
      [
        'Verify prefix',
        'The target checks the proposed positions together. Accept its greedy match while the prefix still agrees.',
      ],
      [
        'Finish the block',
        'On the first mismatch, emit the target choice and discard the suffix. If all match, emit the extra target choice.',
      ],
    ],
    refs: [
      [
        'vLLM · Speculative decoding',
        'https://docs.vllm.ai/en/latest/features/speculative_decoding/',
      ],
    ],
  },
  sample: {
    name: 'The probability oven',
    rank: 'Expert',
    topic: 'Distribution-preserving speculative sampling',
    goal: 'Read the acceptance die, preserve a valid proposal, and rebuild the correction jar on rejection. The first rejection ends the block.',
    example:
      'For [mint, pear, plum], target p=[5,3,2]/10 and draft q=[4,4,2]/10. A pear proposal passes with 3/4 probability. A die of 0.8 rejects it. The only positive p−q weight belongs to mint, so the replacement is mint.',
    stages: [
      [
        'Compare',
        'For proposed token x with positive draft probability, accept with min(1, target p(x) / draft q(x)).',
      ],
      [
        'Correct',
        'After rejection put weight max(p−q, 0) on each flavor. Normalize these positive weights and sample the replacement. The later draft suffix is discarded.',
      ],
      [
        'Continue',
        'If all drafted tokens pass, the target supplies a bonus token at the next position. With exact probabilities the algorithm preserves the target distribution.',
      ],
    ],
    refs: [
      [
        'Leviathan, Kalman & Matias · Fast Inference',
        'https://proceedings.mlr.press/v202/leviathan23a.html',
      ],
      ['Chen et al. · Speculative Sampling', 'https://arxiv.org/abs/2302.01318'],
      [
        'Yaniv Leviathan · ICML author talk',
        'https://yanivle.github.io/ai/2023/07/25/speculative-decoding-icml.html',
      ],
    ],
  },
  clock: {
    name: 'The shift clock',
    rank: 'Advanced',
    topic: 'Inference latency and verification cost',
    goal: 'Run the same nine-token workload through the plain and speculative ovens. Choose the quicker configuration for each shift using measured toy costs.',
    example:
      'For six emitted tokens, six ordinary steps at 5 ticks cost 30. Two speculative blocks at 8 ticks each cost 16 if each emits three tokens. Poor matches or slower drafting can reverse the result.',
    stages: [
      ['Fix the job', 'Compare configurations on the same request and output length.'],
      [
        'Time each cost',
        'A block pays for its proposed tokens and one target verification. Count actual emitted tokens, including one correction or bonus.',
      ],
      [
        'Compare',
        'Check elapsed cost as well as accepted tokens. The toy clock models one workload. Real throughput and latency require measurements on the serving setup.',
      ],
    ],
    refs: [
      [
        'vLLM · Speculative decoding and benchmarking',
        'https://docs.vllm.ai/en/latest/features/speculative_decoding/',
      ],
      [
        'Leviathan et al. · Speculative decoding',
        'https://proceedings.mlr.press/v202/leviathan23a.html',
      ],
    ],
  },
};
if (typeof module === 'object' && module.exports) module.exports = OvenBook;

;
const OrchardBook = {
  handoff: {
    name: 'Pass the speaking bell',
    rank: 'Beginner',
    topic: 'Handoff ownership and context',
    guest: 'The visitor wants to speak directly with the keeper about wilting pear tree P-7.',
    example:
      'For peach T-2, triage hands the speaking bell and the tree ID to the frost specialist. The specialist checks the thermometer and answers the visitor.',
    stages: [
      ['Triage', 'Michi receives a question and identifies a specialist.'],
      [
        'Transfer',
        'A handoff makes Koko the active agent. In the SDK the conversation history passes by default. This game uses an explicit filter to carry just the task context.',
      ],
      ['Respond', 'Koko obtains a current observation and gives the visitor the final answer.'],
    ],
    refs: [
      [
        'OpenAI Agents SDK · Handoffs',
        'https://openai.github.io/openai-agents-js/guides/handoffs/',
      ],
    ],
  },
  crew: {
    name: 'The picnic dispatch',
    rank: 'Advanced',
    topic: 'Manager, specialist tools and parallel joins',
    guest:
      'Open the picnic only if there are six ripe pears and the bridge is open. Michi owes the visitor a single recommendation.',
    example:
      'A trip planner asks one specialist for the forecast and another for the last ferry. Both return evidence to the planner, who owns the final recommendation.',
    stages: [
      [
        'Dispatch',
        'The manager assigns independent source checks. In agents-as-tools the specialist returns a result to the calling manager.',
      ],
      ['Scout', 'Both jobs start together. Their receipts become available at ticks 2 and 3.'],
      [
        'Join',
        'Wait for every required source and spend one tick synthesizing. max(2, 3) + 1 = 4 ticks.',
      ],
    ],
    refs: [
      [
        'OpenAI Agents SDK · Agent orchestration',
        'https://openai.github.io/openai-agents-js/guides/multi-agent/',
      ],
      [
        'Anthropic · Multi-agent research system',
        'https://www.anthropic.com/engineering/multi-agent-research-system',
      ],
    ],
  },
  board: {
    name: 'The notice tree',
    rank: 'Expert',
    topic: 'Shared blackboards and source provenance',
    guest:
      'The delivery cart needs a current report about lane L-2. Trace repeated claims back to their original observation.',
    example:
      'Two cats repeat yesterday’s broadcast about rain. A current rain gauge records 4 mm at the field. Trace the broadcast copies to one source and cite the dated field observation.',
    stages: [
      ['Post', 'Several agents can contribute partial findings to a shared workspace.'],
      [
        'Trace',
        'Each note names its original observation. Several copies with one origin add no independent measurement.',
      ],
      [
        'Decide',
        'Use current, independent evidence about the correct lane. The board stores claims; the application chooses the acceptance rule.',
      ],
    ],
    refs: [
      [
        'Hearsay-II · Original blackboard architecture',
        'https://mas.cs.umass.edu/Documents/Erman_Hearsay80.pdf',
      ],
      [
        'Du et al. · Multiagent debate experiments',
        'https://proceedings.mlr.press/v235/du24e.html',
      ],
    ],
  },
};
if (typeof module === 'object' && module.exports) module.exports = OrchardBook;

;
/* Hand-authored vectors and relevance judgments keep the arithmetic visible. */
const StackBook = {
  find: {
    name: 'Michi’s Twin Catalogs',
    rank: 'Beginner',
    topic: 'Exact terms and dense retrieval',
    goal: 'Predict the first note from each catalog, then give Michi the note that answers the guest.',
    example:
      'A query has the cue “bell”. The string catalog counts one hit in “bell repair” and zero in “quiet chime”. With a hand-drawn query vector [1, 2], the dot products of [1, 0] and [0, 2] are 1 and 4. The catalogs can disagree.',
    stages: [
      [
        'Token match',
        'Count distinct query tokens also present in each note. Exact part numbers can matter. This simple game counter leaves out BM25 weighting and length normalization.',
      ],
      [
        'Vector match',
        'Multiply matching vector coordinates and add the products. The example uses hand-authored coordinates. DPR learns its query and passage encoders.',
      ],
      [
        'Read evidence',
        'A high rank proposes a candidate. Read the note itself to see whether it answers this guest’s request.',
      ],
    ],
    refs: [
      [
        'Dense Passage Retrieval · Karpukhin et al.',
        'https://aclanthology.org/2020.emnlp-main.550/',
      ],
      [
        'Anthropic · Contextual Retrieval',
        'https://www.anthropic.com/research/contextual-retrieval',
      ],
    ],
  },
  fuse: {
    name: 'The Ribbon Loom',
    rank: 'Advanced',
    topic: 'Reciprocal rank fusion',
    goal: 'Weave the first three bookmarks from two ranked lists. Count both ranks when a note appears twice.',
    example:
      'Two catalogs return [A, B] and [B, C]. With smoothing constant 2, A scores 1/3, B scores 1/4 + 1/3, and C scores 1/4. The combined order is B, A, C.',
    stages: [
      [
        'Read ranks',
        'The first item is rank 1. A note outside a returned list gets no contribution from that list.',
      ],
      [
        'Add votes',
        'For each catalog that returns a note, add 1 / (constant + its rank). This combines positions even when the catalog scores have different units.',
      ],
      [
        'Sort the union',
        'Use descending totals across the union. This desk resolves exact ties by note ID. Fusion cannot introduce an item missing from both lists.',
      ],
    ],
    refs: [
      [
        'Reciprocal Rank Fusion · Cormack, Clarke & Buettcher',
        'https://doi.org/10.1145/1571941.1572114',
      ],
      [
        'OpenSearch · RRF with partial result lists',
        'https://docs.opensearch.org/latest/vector-search/ai-search/hybrid-search/rrf/',
      ],
    ],
  },
  judge: {
    name: 'Koko’s Evidence Cart',
    rank: 'Expert',
    topic: 'Candidate reranking, Recall@2 and reciprocal rank',
    goal: 'Measure a narrow cart, widen the candidate pool, and shelve the strongest two notes. Report precisely how many useful notes the guest can now find.',
    example:
      'Three notes in the whole archive are relevant. Returning [irrelevant, relevant] gives Recall@2 = 1/3 and reciprocal rank@2 = 1/2. A better order [relevant, irrelevant] keeps recall at 1/3 and raises reciprocal rank to 1.',
    stages: [
      [
        'Retrieve a pool',
        'A first-stage retriever chooses the candidates. A reranker can reorder only the notes admitted to its pool.',
      ],
      [
        'Judge the shortlist',
        'Compare the query against the actual contents. Here the player acts as the reranker. Relevance judgments for the fixture provide the scoring key.',
      ],
      [
        'Measure',
        'Recall@2 divides relevant notes returned by all relevant notes in the archive. Reciprocal rank@2 is 1 divided by the position of the first relevant result, or 0 when both miss. MRR averages those reciprocal ranks across queries.',
      ],
    ],
    refs: [
      ['Passage Re-ranking with BERT · Nogueira & Cho', 'https://arxiv.org/abs/1901.04085'],
      [
        'Rodrigo Nogueira · Transformers at Work (talk)',
        'https://www.youtube.com/watch?v=VP4wErb6afM',
      ],
      [
        'Stanford IR book · Evaluation of ranked retrieval',
        'https://nlp.stanford.edu/IR-book/html/htmledition/evaluation-of-ranked-retrieval-results-1.html',
      ],
      [
        'Anthropic · Retrieval and reranking',
        'https://www.anthropic.com/research/contextual-retrieval',
      ],
    ],
  },
};
const StackCases = [
  {
    name: 'A hinge for the bell',
    guest: 'Which spare fits the current B-17 bell?',
    tokens: ['b-17', 'bell', 'spare'],
    vector: [2, 1],
    docs: [
      [
        'A',
        'Parts envelope',
        'B-17 bell spare: a copper hinge fits the current model.',
        ['b-17', 'bell', 'spare'],
        [1, 1],
      ],
      [
        'B',
        'Sound diary',
        'A quiet chime sounds at supper. The diary lists no spare part.',
        ['quiet', 'chime'],
        [3, 1],
      ],
      [
        'C',
        'Old drawer',
        'B-16 bell spare: a brass hinge fits the old model.',
        ['b-16', 'bell', 'spare'],
        [1, 0],
      ],
      ['D', 'Town map', 'The plaza clock sits beside the tea shop.', ['plaza', 'clock'], [0, 1]],
    ],
    answer: 'A',
  },
  {
    name: 'Somewhere soft to rest',
    guest: 'Which place offers the shy kitten a quiet nap?',
    tokens: ['quiet', 'nap'],
    vector: [1, 3],
    docs: [
      [
        'D',
        'Party banner',
        'Quiet Nap is the name of tonight’s brass band. The hall is loud.',
        ['quiet', 'nap'],
        [1, 0],
      ],
      [
        'C',
        'Keeper’s memo',
        'A padded nook behind the curtain stays peaceful. Kittens may sleep there.',
        ['padded', 'nook'],
        [1, 3],
      ],
      ['A', 'Clock tower', 'The old clock rings each quarter-hour.', ['clock', 'rings'], [0, 1]],
      [
        'B',
        'Fabric order',
        'Four curtains arrived for the market stall.',
        ['curtains', 'order'],
        [1, 1],
      ],
    ],
    answer: 'C',
  },
];
const StackRibbons = [
  { name: 'The cedar index', left: ['P', 'Q', 'R'], right: ['Q', 'S', 'P'], constant: 4 },
  { name: 'The moon index', left: ['E', 'F', 'G'], right: ['H', 'G', 'F'], constant: 10 },
];
const StackJudgments = [
  {
    name: 'Tonight’s ferry',
    guest: 'Find notices that explicitly confirm tonight’s ferry is running.',
    candidates: ['A', 'B', 'C', 'D'],
    relevant: ['B', 'D'],
    notes: {
      A: 'Yesterday’s log says the ferry ran at dusk.',
      B: 'Tonight’s harbor master confirms that the ferry will sail.',
      C: 'Tonight’s menu at the ferry café.',
      D: 'A signed dispatch confirms the boat is running tonight.',
    },
  },
  {
    name: 'Mint without sugar',
    guest: 'Find current recipes for unsweetened mint drinks.',
    candidates: ['K', 'N', 'M', 'L', 'P'],
    relevant: ['L', 'M', 'P'],
    notes: {
      K: 'Sweet mint syrup, two spoons of sugar.',
      L: 'Current tea card: fresh mint, water, no sweetener.',
      M: 'This season’s cold mint infusion contains only mint and water.',
      N: 'Last year’s discontinued sugar-free mint punch.',
      P: 'Today’s spearmint brew is unsweetened.',
    },
  },
];
if (typeof module === 'object' && module.exports)
  module.exports = { StackBook, StackCases, StackRibbons, StackJudgments };

;
const CostumeBook = {
  fitting: {
    name: 'The fitting room',
    rank: 'Beginner',
    topic: 'Skill discovery and progressive disclosure',
    goal: 'Finish three fittings. Open the matching booklet, use one resource and fit the garment to the evidence.',
    example:
      'Three catalog tags take 120 town tokens. Read a 220-token booklet and a 110-token spring palette. You have spent 450 tokens and can choose the moonberry trim.',
    steps: [
      [
        'Read tags',
        'Catalog names and descriptions help a host decide which skill fits. A catalog entry holds no palette values.',
      ],
      ['Open a booklet', 'Only the activated SKILL.md supplies the procedure and file paths.'],
      [
        'Use one drawer',
        'Read the spring note, run a size helper or copy a stencil, depending on the task. Context charges in this room are illustrative.',
      ],
    ],
  },
  pattern: {
    name: 'The pattern table',
    rank: 'Advanced',
    topic: 'Authoring and testing a portable skill package',
    goal: 'Give the skill its trigger, place its pieces and test it. Take home the working cape-fit package.',
    example:
      'A fitting skill describes cape sizing on its catalog tag. Its instructions point to a measurement note, a blank order card and a helper that computes a size from centimetres.',
    steps: [
      [
        'Write the tag',
        'Match the skill name to its directory and describe the request it handles.',
      ],
      [
        'Arrange files',
        'Keep the short procedure in SKILL.md and place optional material at its referenced paths.',
      ],
      [
        'Test a seam',
        'Try an in-range size, a boundary and an unsupported size. The downloadable package includes the same Node helper.',
      ],
    ],
  },
  tour: {
    name: 'The traveling wardrobe',
    rank: 'Expert',
    topic: 'Claude Code, Codex and Pi skill discovery and invocation',
    goal: 'Take the cape-fit pattern to three hosts. Configure each project and compare a matching request with an explicit preview.',
    example:
      'In the Codex booth, put the package under .agents/skills, make implicit activation unavailable and mention $cape-fit. The preview can read the instructions and measure a cape. The guest has only requested a preview.',
    steps: [
      [
        'Discover',
        'A compatible project directory makes the skill available. The three hosts have different default search paths.',
      ],
      [
        'Activate',
        'A host-specific control can restrict model-directed activation. Explicit invocation uses each host’s syntax.',
      ],
      [
        'Preview',
        'The request determines the effect. Loading a skill book never changes the order by itself.',
      ],
    ],
  },
};
const CostumeSources = [
  [
    'Watch Barry Zhang and Mahesh Murag discuss reusable agent skills · AI Engineer',
    'https://www.youtube.com/watch?v=CEvIs9y1uog',
  ],
  [
    'Alex Albert · original skills launch thread on X',
    'https://x.com/alexalbert__/status/1978877498411880550',
  ],
  ['Agent Skills · portable format', 'https://agentskills.io/specification'],
  [
    'Anthropic · engineering Agent Skills',
    'https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills',
  ],
  ['Claude Code · skills', 'https://code.claude.com/docs/en/skills'],
  ['OpenAI · build skills', 'https://learn.chatgpt.com/docs/build-skills'],
  [
    'Pi · skills and project discovery',
    'https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md',
  ],
  [
    'Pi · loader implementation',
    'https://github.com/earendil-works/pi/blob/main/packages/coding-agent/src/core/skills.ts',
  ],
];

;
const TicketBook = {
  counter: {
    name: 'The brass ticket punch',
    rank: 'Beginner',
    topic: 'State, trace and message graders',
    goal: 'Work the punch for three guests. Light all three signal lamps for each departure.',
    example:
      'Koko finds the right Sunday cabin in the ledger. Michi reads the trace and sees that the agent moved the booking before the guest agreed. The state lamp glows and the policy lamp stays dark.',
    stages: [
      [
        'Quote a fare',
        'Open availability and show one specific offer. Changing it requires fresh consent.',
      ],
      [
        'Punch the ticket',
        'The machine changes the actual ledger. An extra punch can create a second reservation.',
      ],
      [
        'Grade the run',
        'Check the terminal ledger, the accuracy of the message when sent, and the permissions at every write.',
      ],
    ],
  },
  pairs: {
    name: 'The ten-ticket tumbler',
    rank: 'Advanced',
    topic: 'Any-success and all-success across repeated trials',
    goal: 'Punch the ten possible pairs from five departures. Sort each into the drawer for zero, one or two clean runs.',
    example:
      'Three of five runs pass. Draw two distinct recorded runs. Of the ten possible pairs, nine contain a success. Only three contain two successes. Those are different promises to a guest.',
    stages: [
      [
        'Grade one run',
        'Check all three lamps. A correct booking made before consent still fails the strict trial.',
      ],
      [
        'Draw a pair',
        'Every unordered pair of distinct recorded trials has one ticket. A–B and B–A occupy one slot.',
      ],
      [
        'Read both dials',
        'pass@2 counts pairs with any success. pass^2 counts pairs with both successes. The denominator is ten for each.',
      ],
    ],
  },
  signal: {
    name: 'The three-route signal box',
    rank: 'Expert',
    topic: 'Task-weighted reliability and correlated trials',
    goal: 'Build an audit for all three routes. Pick the unit of comparison, the weight of each route and a defensible interpretation.',
    example:
      'The express recorded five trips, the ferry three and the show two. Pooling their ten runs would let a successful train hide a failed show. Give each guest task one vote after counting its own pairs.',
    stages: [
      [
        'Reset each trial',
        'Start from that guest’s original ledger. Preserve action order and the actual final state in each receipt.',
      ],
      [
        'Group by task',
        'Compare trials from the same task, then average the three resulting rates with equal task weight.',
      ],
      [
        'Limit the claim',
        'The tickets are scripted observations. Shared seeds, cached results or one outage can correlate real trials. Future success needs a sampling argument.',
      ],
    ],
  },
};

;
const TramBook = {
  stations: {
    library: {
      name: 'Willow Library',
      sign: 'Library',
      area: 'Memory & retrieval',
      x: 21,
      y: 25,
      angle: -138,
      pages: ['dream', 'stacks', 'archive', 'picnic', 'lighthouse', 'catacomb', 'post', 'vector', 'shrine', 'tsukimi', 'furin', 'washi', 'ume', 'echoden', 'hoshi', 'kasane', 'hyakume', 'hotarubi', 'kanzashi', 'emaki', 'daruma'],
    },
    works: {
      name: 'Bluebell Works',
      sign: 'Works',
      area: 'Harnesses & coordination',
      x: 79,
      y: 24,
      angle: -43,
      pages: ['harbor', 'maker', 'costume', 'orchard', 'signal', 'cinema', 'jelly', 'radio', 'puppet', 'newsroom', 'bazaar', 'onsen', 'koi', 'lake', 'origami', 'clocktower', 'hanami', 'trio', 'ryokan', 'parcels', 'starlit', 'relay', 'tengu', 'tanabata', 'yatai', 'aizome', 'hozuki', 'kagura', 'ribbon', 'cascade', 'cranegate', 'noren', 'yoriai', 'hojicha', 'suirin', 'shigure', 'karakuri', 'inari', 'mikoshi', 'kingyo', 'katazome', 'pipepost', 'nafuda'],
    },
    fair: {
      name: 'Lantern Fair',
      sign: 'Fair',
      area: 'Planning & evaluation',
      x: 83,
      y: 82,
      angle: 43,
      pages: ['twinveil', 'geta', 'midway', 'trials', 'ticket', 'observatory', 'reward', 'flight', 'lantern', 'dome', 'kite', 'forge', 'ink', 'moonvault', 'mochi', 'yukimi', 'mistbridge', 'guild', 'minamo', 'nekomata'],
    },
    plaza: {
      name: 'Pawprint Plaza',
      sign: 'Plaza',
      area: 'Foundations & serving',
      x: 18,
      y: 82,
      angle: 137,
      pages: ['index', 'ramune', 'playhouse', 'oven', 'tram', 'cafe', 'mill', 'prism', 'port', 'bento', 'school', 'teahouse', 'karuta', 'dojo', 'wisteria', 'koinobori', 'bellwright', 'temari', 'delivery', 'ember', 'bentobook', 'bellrelay', 'umbrella'],
    },
  },
  games: {
    switch: {
      name: 'Michi’s switchboard',
      rank: 'Beginner',
      topic: 'Pre-generation routing and strong-model call rate',
      goal: 'Send each request to the engine specified by its routing score. Pull the lever to see what the chosen engine actually returns.',
      example:
        'A score of 0.72 estimates a preference for the express engine. With a threshold of 0.60, dispatch express immediately and pay for one express answer.',
      steps: [
        [
          'Read request',
          'The router sees the prompt before either engine answers. Higher scores favor the express in this simulation.',
        ],
        [
          'Set the switch',
          'Send to express when the score meets or exceeds the chosen threshold. Otherwise use local.',
        ],
        [
          'Read the receipt',
          'Compare the output to the answer key. Following the route correctly can still deliver a wrong answer.',
        ],
      ],
    },
    relay: {
      name: 'Koko’s relay carriage',
      rank: 'Advanced',
      topic: 'Cascades and incremental inference cost',
      goal: 'Start a local engine, inspect the answer and decide whether a second engine is worth the extra fare.',
      example:
        'A local answer costs 10 bells and checking it costs 2. Escalating adds a 50-bell express ride. The total is 62 bells.',
      steps: [
        [
          'Local answers',
          'Generate the local output and pay for it. A response score is now available.',
        ],
        [
          'Inspect',
          'Read the actual output and its evidence. A high score can accompany a mistake.',
        ],
        [
          'Stop or escalate',
          'Keep the local answer or pay the additional express fare. The ledger keeps both calls.',
        ],
      ],
    },
    depot: {
      name: 'The timetable audit',
      rank: 'Expert',
      topic: 'Calibration, held-out routing, risk and coverage',
      goal: 'Tune a rule on a practice timetable, lock it, then audit its behavior on unseen departures.',
      example:
        'A timetable can have low error among the guests served by the local engine. Report how many answers stayed local alongside their error rate. With zero local answers, that conditional error is undefined.',
      steps: [
        [
          'Calibrate',
          'Use practice departures to set the operating point. Track express calls and the price of every engine run.',
        ],
        [
          'Freeze',
          'Commit to one policy before revealing held-out outcomes. A replay after the reveal is exploratory.',
        ],
        [
          'Audit',
          'Inspect errors, total cost, local coverage and errors per accepted local answer. A toy timetable cannot establish production reliability.',
        ],
      ],
    },
  },
  refs: [
    ['RouteLLM · preference-based routing', 'https://arxiv.org/abs/2406.18665'],
    ['LMSYS · RouteLLM design and calibration', 'https://lmsys.org/blog/2024-07-01-routellm/'],
    ['FrugalGPT · model cascades', 'https://arxiv.org/abs/2305.05176'],
    ['El-Yaniv & Wiener · risk and coverage', 'https://www.jmlr.org/papers/v11/el-yaniv10a.html'],
    [
      'RouteLLM · calibration implementation',
      'https://github.com/lm-sys/RouteLLM/blob/main/routellm/calibrate_threshold.py',
    ],
  ],
};

;
const TraceBook = {
  stars: {
    name: 'Michi’s constellation atlas',
    rank: 'Beginner',
    topic: 'Trace membership, parent spans and causal links',
    goal: 'Fit three glass plates over the telescope. Match trace IDs, connect the parent, then find both branches of the blocking join.',
    example:
      'A neighboring request reuses span ID …a3 and links to the failed catalog read. Its trace ID ends in 02. Every span in Michi’s request has a trace ID ending in 01.',
    steps: [
      [
        'Match trace',
        'A trace ID identifies the request. In these OpenTelemetry-shaped records it has 32 hexadecimal characters.',
      ],
      [
        'Find parent',
        'A span has its own 16-character span ID. Match its parentSpanId to another span in the same trace.',
      ],
      [
        'Follow links',
        'A span can link to several spans, even across traces. Here the wait-all attributes record what blocks the reply.',
      ],
    ],
  },
  clock: {
    name: 'Koko’s waterfall clock',
    rank: 'Advanced',
    topic: 'Parallel spans, retries and the critical response path',
    goal: 'Move the clock across a span waterfall. Find the join, shorten a blocking branch and predict a storm’s effect on the response.',
    example:
      'With both readers starting at 10 ms, a catalog chain lasting 80 ms ends at 90. A weather read lasting 60 ms ends at 70. The wait-all gate opens at 90, followed by 34 ms of synthesis and delivery.',
    steps: [
      [
        'Read intervals',
        'Each bar has a start and an end. The failed attempt and successful retry have separate span IDs.',
      ],
      [
        'Open the gate',
        'This operation explicitly waits for both worker results. Take the later end time.',
      ],
      [
        'Change one branch',
        'Shortening a branch can leave arrival time unchanged when the other branch still finishes later.',
      ],
    ],
  },
  shutter: {
    name: 'The two-jar night watch',
    rank: 'Expert',
    topic: 'Head sampling, tail sampling and late evidence',
    goal: 'Export two traces from five arrivals. Try an early decision, then budget enough temporary space and time for a late error span.',
    example:
      'T1’s request ends successfully at 124 ms. Its failed child span reaches the collector at 230 ms. A 140 ms decision sees an incomplete trace even though it already has the root.',
    steps: [
      [
        'Decide at entry',
        'The classroom head rule uses the trace ID. Outcome and duration have not been observed yet.',
      ],
      [
        'Buffer arrivals',
        'Five traces start together. A full buffer drops new arrivals. A deadline limits which spans reach the decision.',
      ],
      [
        'Choose complete traces',
        'The tail rule favors any internal error, then the longest root. Two export jars are available after collection.',
      ],
    ],
  },
};
const TraceSources = [
  [
    'Google Research · Dapper paper',
    'https://research.google/pubs/dapper-a-large-scale-distributed-systems-tracing-infrastructure/',
  ],
  [
    'OpenTelemetry · trace data model',
    'https://opentelemetry.io/docs/specs/otel/trace/data-model/',
  ],
  ['OpenTelemetry · sampling', 'https://opentelemetry.io/docs/concepts/sampling/'],
  [
    'OpenTelemetry · OTLP JSON encoding',
    'https://opentelemetry.io/docs/specs/otlp/#json-protobuf-encoding',
  ],
  [
    'OpenAI Agents SDK · tracing a workflow',
    'https://openai.github.io/openai-agents-python/tracing/',
  ],
  ['Watch Ben Sigelman discuss Dapper and tracing', 'https://www.youtube.com/watch?v=ZaBty85XwBE'],
];

;
const CafeBook = {
  press: {
    name: 'Michi’s mochi press',
    rank: 'Beginner',
    topic: 'Exact prompt prefixes and prefill work',
    example:
      'Two 16-token orders share their first twelve tokens in complete blocks. The second order computes four prompt tokens and then generates its own answer.',
    steps: [
      [
        'Set the cards',
        'Tokens are the units the model reads. In this café each printed word or time is one invented token. Real tokenizers split text differently.',
      ],
      [
        'Reuse full blocks',
        'A transformer stores attention keys and values for earlier tokens at each layer. This press reuses complete blocks of that state from the beginning of a matching order.',
      ],
      [
        'Serve fresh',
        'Prefill processes input. Decode generates new output tokens. Here both guests still get fresh replies totaling seven generated tokens.',
      ],
    ],
  },
  garden: {
    name: 'The branching tea garden',
    rank: 'Advanced',
    topic: 'RadixAttention, exact matches and eviction',
    example:
      'Two recipes begin “Miko serves tea”. The tree stores those three tokens along one path. Each recipe then grows its own branch.',
    steps: [
      [
        'Plant a path',
        'A single radix edge can hold several consecutive tokens. Each bead on the edge represents one reusable token position.',
      ],
      [
        'Split the edge',
        'A second path follows equal tokens until the first mismatch. If it diverges halfway along an edge, split that edge there.',
      ],
      [
        'Prune a leaf',
        'Our garden evicts the least recently touched eligible order. Shared prefixes stay as long as another planted order needs them.',
      ],
    ],
  },
  windows: {
    name: 'Koko’s two-window rush',
    rank: 'Expert',
    topic: 'Paged KV memory, copy-on-write and cache-aware routing',
    example:
      'A warm window needs 4 ms of prefill and a cold one needs 22 ms. Both need 10 ms of decode. An extra 18 ms in the warm queue uses up its whole advantage.',
    steps: [
      [
        'Share a page',
        'A logical block is a position in a sample’s sequence. Its table points to a physical page. Several samples can point at the same page.',
      ],
      [
        'Fork the tail',
        'Two samples diverge on a partially filled shared page. Give the writer its own copy before changing the next slot.',
      ],
      [
        'Check the window',
        'A router can estimate a cache hit. Eviction can make its view stale. Confirm resident state and compare queue, prefill and decode.',
      ],
    ],
  },
};
const CafeSources = [
  [
    'ACM SIGOPS · watch the SOSP PagedAttention presentation',
    'https://www.youtube.com/watch?v=UdNocRPQS3Y',
  ],
  [
    'Anthropic on X · August 2024 prompt-caching announcement',
    'https://x.com/AnthropicAI/status/1823751314444021899',
  ],
  [
    'vLLM · automatic prefix caching',
    'https://docs.vllm.ai/en/stable/features/automatic_prefix_caching/',
  ],
  [
    'vLLM V1 · full blocks and prefix identity',
    'https://docs.vllm.ai/en/v0.8.5/design/v1/prefix_caching.html',
  ],
  ['PagedAttention · research paper', 'https://arxiv.org/abs/2309.06180'],
  ['vLLM authors · sharing and copy-on-write', 'https://vllm.ai/blog/2023-06-20-vllm'],
  ['SGLang · RadixAttention paper', 'https://arxiv.org/abs/2312.07104'],
  ['SGLang authors · illustrated radix operations', 'https://lmsys.org/blog/2024-01-17-sglang/'],
  [
    'Ray Serve · prefix-aware routing',
    'https://docs.ray.io/en/latest/serve/llm/user-guides/prefix-aware-routing.html',
  ],
  ['OpenAI · prompt caching', 'https://developers.openai.com/api/docs/guides/prompt-caching'],
  [
    'Anthropic · prompt caching',
    'https://platform.claude.com/docs/en/build-with-claude/prompt-caching',
  ],
];

;
const CinemaBook = {
  splice: {
    name: 'Michi’s parent reels',
    rank: 'Beginner',
    topic: 'Pi session trees, active ancestry and branch summaries',
    example:
      'Frame 06 summarizes the abandoned blue cut. Its parent is 02. Its fromId points to 05, the cut it describes. Follow the parent to reconstruct the current conversation.',
    steps: [
      [
        'Choose a leaf',
        'Pi records entries with IDs and parent IDs. A leaf selects one branch inside the session.',
      ],
      [
        'Wind to the root',
        'Follow parentId repeatedly, then reverse that list into reading order. A branch summary on the path contributes its own text.',
      ],
      [
        'Project the cut',
        'Moving the leaf changes the selected conversation. A separate action is needed to edit the poster or cancel a submitted print.',
      ],
    ],
  },
  rewind: {
    name: 'Koko’s rewind booth',
    rank: 'Advanced',
    topic: 'Claude Code checkpoints, tracked files and external effects',
    example:
      'Claude edits poster.md. A user later adds “Bring cushions” to the same file. Restoring its earlier snapshot can remove both edits. A separate shell-only ticket-count.txt keeps its 24.',
    steps: [
      [
        'Save the checkpoint',
        'Our checkpoint starts before the evening request. Claude has already tracked poster.md through its file-editing tool.',
      ],
      [
        'Choose the restore',
        'Select conversation, code, both, or summarization. Read the chat and tracked poster after each choice.',
      ],
      [
        'Reconcile the line',
        'Clip a later manual edit before restoring the tracked path. Reapply the desired line and check the external notice receipt separately.',
      ],
    ],
  },
  twins: {
    name: 'The twin-screen première',
    rank: 'Expert',
    topic: 'Codex thread forks, worktrees and idempotent preview receipts',
    example:
      'Two threads fork through the same completed turn. Both inherit that turn. If they write into one directory, a later violet file can replace an earlier coral file whose preview passed.',
    steps: [
      [
        'Fork a thread',
        'The pinned app-server protocol accepts lastTurnId as an inclusive boundary. Forking creates a fresh thread. Resuming continues an existing identity.',
      ],
      [
        'Choose a workspace',
        'Thread history and file storage are separate. Our explicit worktree fixtures each start from the same committed opening slate.',
      ],
      [
        'Compare receipts',
        'The town previewer measures overlap. Match the passing receipt to the file still present, then repeat its operation key to check the renderer’s deduplication contract.',
      ],
    ],
  },
};
const CinemaSources = [
  [
    'Pi · sessions and context',
    'https://github.com/earendil-works/pi/blob/c0b022eb17ddb03ac26adc3772055e1c9840826e/packages/coding-agent/docs/sessions.md',
  ],
  [
    'Pi · parent traversal and branching implementation',
    'https://github.com/earendil-works/pi/blob/c0b022eb17ddb03ac26adc3772055e1c9840826e/packages/coding-agent/src/core/session-manager.ts',
  ],
  [
    'Pi · session format and context assembly',
    'https://github.com/earendil-works/pi/blob/c0b022eb17ddb03ac26adc3772055e1c9840826e/packages/coding-agent/docs/session-format.md',
  ],
  ['Anthropic · Claude Code checkpointing', 'https://code.claude.com/docs/en/checkpointing'],
  [
    'Anthropic · introducing checkpoints',
    'https://www.anthropic.com/news/enabling-claude-code-to-work-more-autonomously',
  ],
  ['OpenAI · Codex CLI reference', 'https://learn.chatgpt.com/docs/cli/reference'],
  [
    'OpenAI · pinned thread fork parameters',
    'https://github.com/openai/codex/blob/6b599f7a8e86d05f98808457b6b1db7e7cfa85ae/codex-rs/app-server-protocol/src/protocol/v2/thread.rs',
  ],
  [
    'OpenAI · pinned app-server protocol guide',
    'https://github.com/openai/codex/blob/6b599f7a8e86d05f98808457b6b1db7e7cfa85ae/codex-rs/app-server/README.md',
  ],
];

;
const JellyBook = {
  press: {
    name: 'Michi’s jelly press',
    rank: 'Beginner',
    topic: 'Token masks and constrained decoding',
    example:
      'Koko orders a plain A key. One token can hold A and both closing marks. Another token can stop halfway through the word key. The mold judges the whole piece.',
    steps: [
      [
        'Read a prefix',
        'The first piece can stop inside a word if the remaining pieces can still finish it.',
      ],
      [
        'Mask the pieces',
        'After the A, either close the object or add the glow field. Ending now would leave the object open.',
      ],
      [
        'Seal the key',
        'The end token fits only after the whole document is complete. Two token paths can mold exactly the same key.',
      ],
    ],
  },
  rings: {
    name: 'Koko’s nesting lock',
    rank: 'Advanced',
    topic: 'Recursive grammars and bounded recognition',
    example:
      'Koko fits two opening brackets, a cat center and two closing brackets. The stack lock remembers both openings. The one-ring lock stops on the second opening.',
    steps: [
      [
        'Open rings',
        'Each opening bracket creates one obligation to close it later. A single token on the tray can open two rings.',
      ],
      [
        'Fit the center',
        'This little language has one leaf, the quoted word cat. The closing rings come after it.',
      ],
      [
        'Close and seal',
        'Each closing bracket pays one obligation. The end seal needs a leaf and zero outstanding rings.',
      ],
    ],
  },
  inspect: {
    name: 'The midnight order desk',
    rank: 'Expert',
    topic: 'Tool-call contracts, authorization and execution receipts',
    example:
      'Michi sees three Moon seats and approves a request for two. Koko books two before Michi’s tool commits. The first order gets a conflict. A new one-seat order can still succeed.',
    steps: [
      [
        'Read the packet',
        'Wait for a completed tool call and parse its arguments. A refusal or incomplete stream goes back to the mailbox.',
      ],
      [
        'Inspect the order',
        'Check required fields, allowed values, guest permissions and available stock. Five seats fails this schema even if the text is valid JSON.',
      ],
      [
        'Commit and reply',
        'The local tool rechecks stock when it commits. A successful receipt belongs to one operation key. Replaying that order returns the receipt it already made.',
      ],
    ],
  },
};
const JellySources = [
  ['OpenAI Developers · launch post on X', 'https://x.com/OpenAIDevs/status/1820876430764634115'],
  [
    'OpenAI · how structured generation masks tokens',
    'https://openai.com/index/introducing-structured-outputs-in-the-api/',
  ],
  [
    'OpenAI · structured outputs and completion handling',
    'https://developers.openai.com/api/docs/guides/structured-outputs',
  ],
  [
    'Anthropic · strict tool use',
    'https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use',
  ],
  [
    'Anthropic · client tool calls and results',
    'https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works',
  ],
  ['GreatGramma · ICML 2025 paper', 'https://proceedings.mlr.press/v267/park25l.html'],
  ['XGrammar · structured generation paper', 'https://arxiv.org/abs/2411.15100'],
  ['Watch the XGrammar-2 paper talk · ACM', 'https://www.youtube.com/watch?v=DNYhF2PvBJY'],
];

;
const PicnicBook = {
  basket: {
    name: 'Michi’s memory basket',
    rank: 'Beginner',
    topic: 'Retrieval by recency, importance and query relevance',
    example:
      'Michi ate a tart an hour ago. Nori promised blankets two hours ago. For a blanket question, an older promise scores higher than the fresh snack.',
    steps: [
      [
        'Read the question',
        'The four memories stay in the basket. The blanket and snack questions give each memory a different relevance score.',
      ],
      [
        'Weigh three clues',
        'Scale each column across the four candidates. Add recency, importance and relevance with equal weights. Fit the top two in the reading basket.',
      ],
      [
        'Cite the answer',
        'The old rain memory can rank second. The promise itself supplies the answer Nori. Retrieving a record also updates its last-access time.',
      ],
    ],
  },
  bell: {
    name: 'Koko’s rain bell',
    rank: 'Advanced',
    topic: 'Evidence-backed reflection and replanning after an observation',
    example:
      'Koko has 137 importance points. A cracked lantern adds 8. Mimi offering a spare adds 7. At 152 the bell rings and Koko can form a reflection from earlier incidents.',
    steps: [
      [
        'Hear an event',
        'An observation describes what happened. The paper starts reflection when recent importance passes its threshold.',
      ],
      [
        'Pin the evidence',
        'A reflection is an inference. Link the three incidents that support Mimi helping during setup trouble. Keep the source cards.',
      ],
      [
        'Replan at 16:20',
        'Rain changes where the picnic can run. Keep the completed 20 minutes, then fit packing, travel and setup into the remaining 40.',
      ],
    ],
  },
  ribbons: {
    name: 'The invitation relay',
    rank: 'Expert',
    topic: 'Private memory streams, information diffusion and observed attendance',
    example:
      'Sora hears the invitation from Koko and tells Taro. Pippa later meets Chai and talks about berries. Only the first conversation carries the picnic’s time and place.',
    steps: [
      [
        'Observe a meeting',
        'Only the speaker and nearby listeners can exchange this message. A cat across town keeps its own stream.',
      ],
      [
        'Follow a ribbon',
        'A new recipient remembers the first inviting conversation. A repeat leaves an entry without adding a new guest to the reach count.',
      ],
      [
        'Check the gate',
        'Read calendar entries and gate checks separately. A guest can hear, make a plan, and then miss the picnic.',
      ],
    ],
  },
};
const PicnicSources = [
  [
    'Joon Sung Park · open-source release post on X',
    'https://x.com/joon_s_pk/status/1688966531080962048',
  ],
  ['Park et al. · Generative Agents, UIST 2023', 'https://arxiv.org/abs/2304.03442'],
  [
    'Stanford · how the Smallville demonstration worked',
    'https://hai.stanford.edu/news/computational-agents-exhibit-believable-humanlike-behavior',
  ],
  ['Authors · simulation and replay code', 'https://github.com/joonspk-research/generative_agents'],
  [
    'Authors · retrieval implementation',
    'https://github.com/joonspk-research/generative_agents/blob/main/reverie/backend_server/persona/cognitive_modules/retrieve.py',
  ],
  [
    'Joon Sung Park · The Future of Human–AI Interaction',
    'https://www.youtube.com/watch?v=cO4RcHLH5w0',
  ],
  [
    'Joon Sung Park · interview about Smallville',
    'https://sequoiacap.com/podcast/simulating-humans-at-scale-similes-joon-sung-park',
  ],
];

;
const RadioBook = {
  turn: {
    name: 'Michi’s pause dial',
    rank: 'Beginner',
    topic: 'Voice activity, chunk boundaries and manual turns',
    example:
      'Michi’s last voiced sample ends at 735 ms. Add 300 ms of quiet, then round up to the next 20 ms receive boundary. The earliest bell is 1,040 ms.',
    steps: [
      [
        'Read the clip',
        'The 37th 20 ms chunk covers the end of the meow. Each chunk contains 320 samples at 16 kHz.',
      ],
      [
        'Wait for quiet',
        'The silence timer starts at the acoustic end. A mid-phrase pause can also trip it.',
      ],
      [
        'Commit a turn',
        'Our automatic detector closes on its qualifying chunk. In manual mode the operator releases, commits the captured input and asks for a reply.',
      ],
    ],
  },
  patch: {
    name: 'Koko’s patch bay',
    rank: 'Intermediate',
    topic: 'Chained and native speech routes, time to first heard audio',
    example:
      'The turn closes at 1,040 ms. A stabilized transcript takes 120 more ms. Text, synthesis and playout add 180, 100 and 60 ms. The first sound reaches the guest at 1,500 ms.',
    steps: [
      [
        'Wire the request',
        'A chained route changes caller audio to text, then reply text to audio. A speech model can map caller audio directly to a reply stream.',
      ],
      [
        'Time first output',
        'The fixtures measure the remaining time to each first usable result. Streaming work can already be in progress before the turn closes.',
      ],
      [
        'Read the listener',
        'Add the downlink and player buffer. Compare first heard time against the same acoustic end for both routes.',
      ],
    ],
  },
  duet: {
    name: 'The two-cat duet',
    rank: 'Advanced',
    topic: 'Full-duplex audio, codec frames and simultaneous streams',
    example:
      'A 735 ms call covers a little over nine 80 ms intervals, so ten frame steps are needed. In Moshi’s configuration, eight codebooks give eighty audio indices per speaker across those ten steps.',
    steps: [
      [
        'Cut the reel',
        'At 12.5 frames per second, one frame covers 80 ms or 1,920 samples of 24 kHz audio.',
      ],
      [
        'Overdub Koko',
        'The two speaker streams share the time axis. Both may carry speech during the same step. The silent steps still have codec representations in the model.',
      ],
      [
        'Count streams',
        'Eight audio codebooks per speaker give sixteen audio streams at each step. Moshi also models a time-aligned text stream. Our duet synthesizes the two audible parts locally.',
      ],
    ],
  },
  cut: {
    name: 'The interrupted broadcast',
    rank: 'Expert',
    topic: 'Barge-in, client playout and transport-specific conversation history',
    example:
      'Koko generated 2,400 ms and the player received 2,000 ms. Its head is at 1,300 ms. The local queue contains 700 ms that the guest has yet to hear.',
    steps: [
      [
        'Freeze the clocks',
        'Generated, sent, delivered and played are counters on the same assistant item. Network transit can separate sent from delivered.',
      ],
      [
        'Silence the radio',
        'A WebSocket client owns playout and clears its queue. OpenAI’s WebRTC and SIP output buffer is server-managed. Gemini reports an interruption and the local player clears queued sound.',
      ],
      [
        'Read the receipt',
        'OpenAI WebSocket uses the played offset for truncation. Gemini documents retaining sent content. A tool booking already committed in this fixture keeps its separate receipt.',
      ],
    ],
  },
};
const RadioSources = [
  [
    'OpenAI · voice activity detection',
    'https://developers.openai.com/api/docs/guides/realtime-vad',
  ],
  [
    'OpenAI · realtime conversations and interruptions',
    'https://developers.openai.com/api/docs/guides/realtime-conversations#interruption-and-truncation',
  ],
  ['OpenAI · audio architectures', 'https://developers.openai.com/api/docs/guides/audio'],
  [
    'Google · Gemini Live interruption and history',
    'https://docs.cloud.google.com/gemini-enterprise-agent-platform/reference/models/live-api',
  ],
  [
    'Google · Live API capabilities and local playback',
    'https://ai.google.dev/gemini-api/docs/live-guide',
  ],
  ['Kyutai · Moshi research paper', 'https://arxiv.org/abs/2410.00037'],
  ['Kyutai · open Moshi implementation', 'https://github.com/kyutai-labs/moshi'],
  ['Édouard Grave · Moshi seminar at EPFL', 'https://www.youtube.com/watch?v=edToLqBw_K8'],
  [
    'Kyutai · modular voice stack release on X',
    'https://x.com/kyutai_labs/status/1925840420187025892',
  ],
  [
    'Kyutai · Unmute speech-to-text and text-to-speech stack',
    'https://github.com/kyutai-labs/unmute',
  ],
];

;
const RewardBook = {
  basil: {
    name: 'Michi’s basil beds',
    rank: 'Beginner',
    topic: 'Rollouts, outcome verification and group-relative advantage',
    example:
      'Poppy plants two seeds in B and one in protected bed A. Counting only B pays Poppy. Checking the complete goal gives her run zero.',
    steps: [
      [
        'Grow four pots',
        'Each cat receives the same clean beds and the same goal. Step the action tapes. An inspection reads the beds without planting.',
      ],
      [
        'Check the harvest',
        'The full verifier checks both counts after finish. Two of four runs meet the entire request.',
      ],
      [
        'Balance the group',
        'Subtract the mean reward of 0.5 and divide by population standard deviation 0.5. Winners get +1 and the other two get −1.',
      ],
    ],
  },
  mint: {
    name: 'Koko’s mint scales',
    rank: 'Intermediate',
    topic: 'Leave-one-out baselines, process rewards and proxy incentives',
    example:
      'The mint runs earn 1, 1 and 0. Lift the first run off the scale. The two remaining rewards average 0.5. Its advantage is 1 minus 0.5.',
    steps: [
      [
        'Run the cans',
        'Start at moisture 20. A final level from 24 to 26 earns the harvest reward. Both a measured pour and a fixed pour can succeed here.',
      ],
      [
        'Lift one pot',
        'RLOO compares the selected response with the average of its peers. Two other pots remain in this three-pot group.',
      ],
      [
        'Try a proxy',
        'A reward that pays for every meter read gives two reads two points even when the mint stays dry. Inspect the final moisture independently.',
      ],
    ],
  },
  almanac: {
    name: 'The firefly almanac',
    rank: 'Advanced',
    topic: 'Multi-turn tool traces, observation masking and evaluation denominators',
    example:
      'The agent asks for blue.temp and the tool returns TOOL_ERROR. The query was the agent’s action. The returned text is an observation available for the next decision.',
    steps: [
      [
        'Open the slips',
        'Our little index has blue.moisture and rosemary.shade_below. Each lookup counts as a call even if it misses.',
      ],
      [
        'Mask tool text',
        'Keep the observation in context. Exclude its tokens from the policy loss. The agent’s query and final answer remain eligible.',
      ],
      [
        'Score every run',
        'Two correct answers across three attempts gives 2/3. Five tool calls across the same attempts gives 5/3 calls per attempt.',
      ],
    ],
  },
  greenhouse: {
    name: 'The policy greenhouse',
    rank: 'Expert',
    topic: 'Policy gradients, frozen inference, reward choice and held-out performance',
    example:
      'At equal odds the three recipes get 0, 1 and 2 read points. The expected reward is 1. The double-read recipe’s first logit update is (1/3) × (2 − 1), so repeated reads become more likely.',
    steps: [
      [
        'Freeze a recipe book',
        'A rollout samples a recipe and records its tools. Collecting or grading that episode leaves the three policy logits unchanged.',
      ],
      [
        'Change the odds',
        'Our exact three-choice bandit enumerates the recipes. Add p × (reward − expected reward) to each logit, then recompute the probabilities.',
      ],
      [
        'Try new soil',
        'Check the updated distribution against held-out pots starting at 18 and 23. Report the expected share of successful harvests and the training score on separate scales.',
      ],
    ],
  },
};
const RewardSources = [
  ['DeepSeekMath · GRPO paper', 'https://arxiv.org/abs/2402.03300'],
  ['DeepSeek · DeepSeekMath launch on X', 'https://x.com/deepseek_ai/status/1754701472363958581'],
  ['Ahmadian et al. · Back to Basics, ACL 2024', 'https://aclanthology.org/2024.acl-long.662/'],
  ['Arash Ahmadian · RLOO talk at Cohere', 'https://www.youtube.com/watch?v=HP50HhmopXU'],
  ['Jin et al. · Search-R1 paper', 'https://arxiv.org/abs/2503.09516'],
  [
    'Search-R1 · authors’ implementation and training logs',
    'https://github.com/PeterGriffinJin/Search-R1',
  ],
  [
    'Bowen Jin · Search-R1 announcement on X',
    'https://x.com/BowenJin13/status/1895544294473109889',
  ],
];

;
const LighthouseBook = {
  beam: {
    name: 'The nine-buoy mail run',
    rank: 'Beginner',
    topic: 'Evidence position, reading windows and oracle controls',
    example:
      'Michi moves a ferry slip from buoy 2 to buoy 5. The same nine slips still fit the log. A reader that opens only the outer two pages at each end can no longer cite it.',
    steps: [
      [
        'Sail to a buoy',
        'The log is ordered by buoy number. Visit a buoy and inspect its stamped date, route, field and value.',
      ],
      [
        'Move one clue',
        'Reorder the same nine slips. Keep the question, answer, distractors and reader fixed.',
      ],
      [
        'Check the controls',
        'Give the same reader only the answer slip for the oracle control. Close the book for a second control and record abstentions.',
      ],
    ],
  },
  fog: {
    name: 'Koko’s fog machine',
    rank: 'Intermediate',
    topic: 'Length, hard distractors and controlled context evaluation',
    example:
      'A five-slip log has the current entry at buoy 3. Add six slips on each side and it moves to buoy 9. A reader limited to the first six slips can now miss it.',
    steps: [
      [
        'Load the log',
        'A slip contains five fields. We count fields and slips in this teaching fixture. Actual language-model token counts depend on the tokenizer.',
      ],
      [
        'Change one dial',
        'Add neutral slips symmetrically around the clue. In a separate trial keep nine slips and replace two neutral entries with former lens assignments.',
      ],
      [
        'Trace the miss',
        'The quick reader opens the first six slips and accepts the first matching lens entry. The dated reader uses the same six slots and checks whether each entry is current.',
      ],
    ],
  },
  relay: {
    name: 'The three-knot ferry',
    rank: 'Advanced',
    topic: 'Single lookup, multi-value retrieval and multi-hop tracing',
    example:
      'A dock points to locker 6. The locker holds a jade key. The jade key opens the coral lamp. Delivering coral requires all three signed slips.',
    steps: [
      [
        'Inspect the same log',
        'One ledger supports three questions. Each buoy carries an entry and a source stamp. Former assignments remain visible.',
      ],
      [
        'Tie the knots',
        'Fetch a locker with one edge, collect both flags as a set, then follow dock → locker → key → lamp.',
      ],
      [
        'Seal evidence',
        'Pair the delivered values with the IDs of the records you used. Both the value set and the source set must match.',
      ],
    ],
  },
  bottle: {
    name: 'Message in a bottle',
    rank: 'Expert',
    topic: 'Agent compaction, evidence survival and reader failure attribution',
    example:
      'The summary keeps the dock’s locker and the key’s lamp, but loses the locker-to-key edge. Even a three-hop reader stops. Put the missing slip into a fresh bottle and compare again.',
    steps: [
      [
        'Freeze the voyage',
        'The raw log, question and answer stay fixed. Save the exact slips visible at each answer turn.',
      ],
      [
        'Bottle three slips',
        'A context policy chooses which slips reach the answerer. A missing edge leaves a break even when the reader can take three steps.',
      ],
      [
        'Test the reader',
        'Keep the repaired bottle fixed and reduce the reader to one hop. This time all the necessary evidence survived. Inspect the partial path to locate the failure.',
      ],
    ],
  },
};
const LighthouseSources = [
  [
    'Andrej Karpathy · context engineering on X',
    'https://x.com/karpathy/status/1937902205765607626',
  ],
  ['Lost in the Middle · position study and controls', 'https://arxiv.org/html/2307.03172'],
  ['Liu et al. · released code and data', 'https://github.com/nelson-liu/lost-in-the-middle'],
  ['RULER v3 · task families and Table 3', 'https://arxiv.org/html/2404.06654#S4.T3'],
  ['NVIDIA · RULER implementation', 'https://github.com/NVIDIA/RULER'],
  [
    'Anthropic · effective context engineering',
    'https://www.anthropic.com/research/effective-context-engineering-for-ai-agents',
  ],
  [
    'OpenAI · compaction and the agent environment',
    'https://openai.com/index/equip-responses-api-computer-environment/',
  ],
  ['OpenAI Build Hour · agent memory patterns', 'https://www.youtube.com/watch?v=WsGVXiWzTpI'],
];

;
const PuppetBook = {
  pins: {
    name: 'Pixel stringmaster',
    rank: 'Beginner',
    topic: 'Visual grounding, screenshot transforms and post-action observation',
    example:
      'The bluebell is centered at (240, 120) in stage CSS pixels. A 2× capture puts it at (480, 240). The model sees a resized 960 × 540 image, so it sends (360, 180).',
    steps: [
      [
        'Pin the picture',
        'Mark the center of the bluebell in the sent image. On this 960 × 540 image its point is (360, 180).',
      ],
      [
        'Map the point',
        'Scale back to the native 1280 × 720 capture. A browser executor wants CSS coordinates, so divide the native point by 2.',
      ],
      [
        'Check the prop',
        'The hit box can tell you where the pointer landed. Capture the stage again and verify that the bluebell string moved.',
      ],
    ],
  },
  wings: {
    name: 'The silhouette wardrobe',
    rank: 'Intermediate',
    topic: 'Screenshot and accessibility-tree observations, semantic references and actionability',
    example:
      'The stage picture contains a violet koi. The tree exposes the curtain button as N5 and lists a spare drum outside the viewport. The koi is drawn into a canvas and has no individual node.',
    steps: [
      [
        'Match the views',
        'Both observations were taken at the same stage revision. Compare the rendered picture with the three exposed button records.',
      ],
      [
        'Choose an address',
        'Use reference N5 to raise the curtain. Locate the painted koi in the image and address it with a point.',
      ],
      [
        'Observe the result',
        'A disabled hoist and an offstage drum can appear in a tree. Verify curtain and koi state after the two accepted actions.',
      ],
    ],
  },
  cue: {
    name: 'Clockwork cue relay',
    rank: 'Advanced',
    topic: 'Observation freshness, bounded waits and execution-based evaluation',
    example:
      'The old rehearsal mark is at (247, 178). After the curtain opens, the koi appears at (410, 180). Replaying the old mark would point at the moon.',
    steps: [
      [
        'Queue two cues',
        'Snapshot v42 records the closed curtain and the director’s chalk mark. The first action starts a 400 ms set change.',
      ],
      [
        'Wait for a condition',
        'Turn the virtual stage clock. The marquee bulb changes every 100 ms. The useful condition is an open curtain within the wait budget.',
      ],
      [
        'Refresh and bow',
        'A cue bound to v42 is stale in v44. Re-observe, aim at the koi’s new position and confirm the bow in a fresh frame.',
      ],
    ],
  },
  press: {
    name: 'The playbill press',
    rank: 'Expert',
    topic: 'Scoped approval, uncertain effects, idempotency and receipt reconciliation',
    example:
      'Koko seals one four-beat show and loses the reply. Booth A already holds a receipt. Booth B lost the request before committing anything. The same timeout needs two different recoveries.',
    steps: [
      [
        'Rehearse the draft',
        'Choose a move for each puppet on each beat. A revision describes the exact choreography and backdrop you previewed.',
      ],
      [
        'Authorize a seal',
        'The director can approve the named show, booth, revision and seal action. Changing a beat creates a new revision that needs fresh approval.',
      ],
      [
        'Reconcile the reply',
        'Read the receipt for this operation. A committed seal may be acknowledged again with the same key. A confirmed empty booth can retry the same authorized operation.',
      ],
    ],
  },
};
const PuppetSources = [
  ['SeeClick and ScreenSpot · paper and grounding metric', 'https://arxiv.org/html/2401.10935#S4'],
  ['MiniWoB++ · learning from demonstrations', 'https://arxiv.org/abs/1802.08802'],
  ['WebArena · stateful web task evaluation', 'https://arxiv.org/html/2307.13854'],
  ['OSWorld · 2024 paper and task statistics', 'https://arxiv.org/html/2404.07972#S3.SS3'],
  ['XLANG · OSWorld-Verified engineering retrospective', 'https://xlang.ai/blog/osworld-verified'],
  ['Tianbao Xie · OSWorld launch on X', 'https://x.com/TianbaoX/status/1778781521253667267'],
  [
    'OpenAI · computer use guide',
    'https://developers.openai.com/api/docs/guides/tools-computer-use',
  ],
  [
    'OpenAI · computer use integration and confirmation',
    'https://developers.openai.com/api/docs/guides/tools-computer-use-integration',
  ],
  [
    'Anthropic · computer use tool',
    'https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool',
  ],
  ['OpenAI Build Hour · Built-in Tools', 'https://www.youtube.com/watch?v=8St8elOrRPY'],
  ['Anthropic · computer use demonstration', 'https://www.youtube.com/watch?v=vH2f7cjXjKI'],
];

;
const MillBook = {
  gate: {
    name: 'The two sorting chutes',
    rank: 'Beginner',
    topic: 'Agent request routing and token-level expert routing',
    action: 'Sort the mail',
    example:
      'A single map request visits the library agent. Inside its model, token 7 can visit Copper and Rose at layer 4, then Mint and Violet at layer 9.',
    steps: [
      ['Assign the job', 'A dispatcher sends the whole map request to the library agent.'],
      [
        'Open one layer',
        'A learned router reads one token’s hidden state and selects expert feed-forward blocks.',
      ],
      [
        'Turn the wheel',
        'A later layer receives a changed hidden state. Its own router can choose another pair for the same token.',
      ],
    ],
  },
  glaze: {
    name: 'Two-bowl glaze wheel',
    rank: 'Intermediate',
    topic: 'Top-k routing, softmax and weighted expert outputs',
    action: 'Mix two glazes',
    example:
      'The four bowls have exp(logit) masses 3, 2, 1 and ½. The top two contribute 3/5 and 2/5. With expert outputs 8 and 2 the tile reads 5.6.',
    steps: [
      [
        'Rank four bowls',
        'Keep the two largest masses. Their order follows the router logits because exp is increasing.',
      ],
      [
        'Weigh two scoops',
        'Divide each selected mass by the sum of the two. Here the weights are 0.6 and 0.4.',
      ],
      [
        'Fire a tile',
        'Combine scalar outputs as 0.6 × 8 + 0.4 × 2 = 5.6. Swap the Rose and Mint scores and the second output becomes 10.',
      ],
    ],
  },
  racks: {
    name: 'The crowded drying racks',
    rank: 'Intermediate',
    topic: 'Expert capacity, residual paths and dropless computation',
    action: 'Feed the racks',
    example:
      'Eight tiles choose two experts six times and twice. At four slots per expert, two tiles skip the crowded branch. All eight sequence positions continue.',
    steps: [
      [
        'Feed eight tiles',
        'This top-1 batch arrives in a fixed order. The capacity factor is one, giving each rack 8 ÷ 2 = 4 slots.',
      ],
      [
        'Follow the spill',
        'The last two Copper tiles keep their residual path. Six tiles receive an expert contribution.',
      ],
      [
        'Unfold the rack',
        'Dropless execution serves all eight. Copper now has six pieces of work while Rose has two.',
      ],
    ],
  },
  aprons: {
    name: 'Koko’s training clips',
    rank: 'Advanced',
    topic: 'Shared experts, selection bias and frozen inference',
    action: 'Fit the aprons',
    example:
      'Copper served five tiles and Rose served one. A training update of −0.05 and +0.05 changes a later selection from Copper to Rose. Rose’s original affinity remains 0.48.',
    steps: [
      [
        'Read the load',
        'Target three assignments on each bench. Lower the overloaded expert’s bias and raise the underloaded one’s.',
      ],
      [
        'Freeze the clips',
        'For affinities 0.52 and 0.48 the adjusted scores are 0.47 and 0.53. The toy router now selects Rose.',
      ],
      [
        'Mark the ticket',
        'Send the selected raw affinity to the combination stage and add the common shared work. DeepSeek-V3 has a larger top-k and normalizes its selected affinities.',
      ],
    ],
  },
  ferry: {
    name: 'Twin-dock tile ferry',
    rank: 'Expert',
    topic: 'Expert parallelism, dispatch, stragglers and return traffic',
    action: 'Launch the ferry',
    example:
      'Eight tokens each select two experts on two docks. For the balanced manifest, eight logical payloads travel out and eight return. The game clock reads 2 + 4 + 2 = 8 ticks.',
    steps: [
      [
        'Dispatch copies',
        'Each owner sends an activation to every selected expert. Local assignments stay ashore.',
      ],
      [
        'Wait for the mills',
        'Our equally fast benches work in parallel. The most loaded bench sets the compute time.',
      ],
      [
        'Bring tiles home',
        'Send each remote contribution back to its token owner for combination. Alter B4 and watch crossings and the slowest bench change together.',
      ],
    ],
  },
};

;
const PrismBook = {
  kiln: {
    name: 'The clipping kiln',
    rank: 'Beginner',
    topic: 'Symmetric quantization, saturation and rounding',
    verb: 'Cut the first shard',
    story:
      'Four glass measurements need a home on a rail with fifteen stops. Slide the cutter to the nearest available code.',
    example:
      'At scale 0.2, a shard measuring −0.74 sits closest to code −4. Its fired value is −0.80, so the error is −0.06.',
    steps: [
      ['Limit the range', 'Clip the input to [−1.4, 1.4]. A shard at −1.60 stops at −1.40.'],
      [
        'Choose a code',
        'Divide by step 0.2 and round to the nearest integer. At an exact tie this kiln rounds away from zero.',
      ],
      [
        'Read the glass',
        'Multiply the code by 0.2. The four signed errors are +0.20, −0.06, +0.04 and −0.02.',
      ],
    ],
    ref: [
      'Post-training quantization guide',
      'https://developer.nvidia.com/blog/optimizing-llms-for-performance-and-accuracy-with-post-training-quantization/',
    ],
  },
  sun: {
    name: 'West window, moon window',
    rank: 'Intermediate',
    topic: 'Activation-aware calibration, weight error and distribution shift',
    verb: 'Aim the sunlight',
    story:
      'Michi has two panes and three test lamps. Try both panes under each lamp and hang the one with the least error.',
    example:
      'Weights [0.2, 1.6] receive west light [10, 0.1]. Full glass produces 2.16. The narrow pane makes 2.14 and the wide pane makes about 2.446.',
    steps: [
      [
        'Measure the cuts',
        'The wide range keeps 1.6 exact. The narrow range keeps 0.2 exact. Squared weight error favors the wide pane.',
      ],
      [
        'Move the light',
        'The first input channel dominates under west light. A small error there becomes a large error in the output.',
      ],
      [
        'Test a new ray',
        'Under moon light [0, 10], the second channel matters. The narrow pane now gives 14 instead of 16.',
      ],
    ],
    ref: ['AWQ paper and author presentation', 'https://hanlab.mit.edu/projects/awq'],
  },
  rows: {
    name: 'The outlier skylight',
    rank: 'Advanced',
    topic: 'Per-output-channel scales and a high-precision outlier path',
    verb: 'Cut a skylight',
    story:
      'Two ribbons of glass share a cutter. Keep the faint row visible, then route one bright ray through the clear skylight.',
    example:
      'One scale of 1 erases [0.1, 0.2]. A separate row scale of 0.2/7 restores about [0.1143, 0.2]. For a different pane, one exceptional activation needs its own path.',
    steps: [
      ['Cut by row', 'Give each output row its own step. The two rows cost two scale records.'],
      [
        'Split the beam',
        'The bright feature at 6.5 exceeds the low-path threshold of 6. Let that feature use the clear, high-precision pane.',
      ],
      [
        'Rejoin the light',
        'The regular contributions cancel: 0.5 × 2 − 0.25 × 4 = 0. The high path adds 6.5 × (−1.5) = −9.75.',
      ],
    ],
    ref: ['LLM.int8() paper', 'https://arxiv.org/abs/2208.07339'],
  },
  parcel: {
    name: 'The nibble parcel',
    rank: 'Intermediate',
    topic: 'Signed codes, packed nibbles, group scale metadata and padding',
    verb: 'Wrap a parcel',
    story:
      'Stamp eight little windows into a byte, then pack one thousand weights for the ferry under its 568-byte limit.',
    example:
      'The nibbles for −4 and +6 are 1100 and 0110. With the first code in the high nibble, their parcel is 11000110, or 0xC6.',
    steps: [
      [
        'Press two codes',
        'Four bits per signed code put two codes in a byte. The classroom cutter uses −7 through +7.',
      ],
      [
        'Add scale labels',
        'One thousand codes occupy 500 bytes. Groups of 32 need ceiling(1000/32) = 32 two-byte FP16 scales.',
      ],
      [
        'Weigh the parcel',
        'Tightly packed codes and scales total 564 bytes. Padding out the last group adds 12 more bytes to this format.',
      ],
    ],
    ref: ['QLoRA and quantization metadata', 'https://arxiv.org/abs/2305.14314'],
  },
  cache: {
    name: 'The tide-glass shelves',
    rank: 'Advanced',
    topic: 'Weight memory, KV-cache growth, concurrent sessions and scale overhead',
    verb: 'Stack the tides',
    story:
      'Michi and Koko share the loaded model. Each new token adds one more piece of key/value state to that guest’s shelf.',
    example:
      'Two layers × two KV heads × four dimensions × two arrays give 32 scalars per token. Ten FP16 tokens take 640 bytes. In our packed layout the same ten take 160 code bytes and 160 scale bytes.',
    steps: [
      [
        'Hang one model',
        'Choose full weights at 2,000 bytes or the 564-byte parcel. Both sessions share this cost.',
      ],
      [
        'Count new tokens',
        'Each full cache token adds 64 bytes. The tiny 4-bit layout adds 16 code bytes and 16 bytes of scale metadata.',
      ],
      [
        'Check the shelf',
        'Use the combined lengths of all active sessions. Forty compressed tokens plus packed weights use 1,844 bytes.',
      ],
    ],
    ref: ['KIVI cache quantization paper', 'https://proceedings.mlr.press/v235/liu24bz.html'],
  },
  bells: {
    name: 'The prism bell courier',
    rank: 'Expert',
    topic: 'Evaluating quantized agent tool calls, terminal state and precision fallback',
    verb: 'Run the bell route',
    story:
      'Choose a pane for the dispatch policy. Deliver to three town windows, inspect which bells actually rang, then use one clear-glass rescue on a replay.',
    example:
      'At the west window, the original model gives bell 8 a score of 2.16 against bell 3’s 2.30. The wide pane predicts 2.446 for bell 8. Its JSON parses, but it rings the wrong bell.',
    steps: [
      [
        'Score an action',
        'Multiply the quantized weight pair by this guest’s ray. Compare the result with the other bell’s fixed score.',
      ],
      [
        'Run the tool',
        'The courier emits a JSON argument and the tiny harness checks its permitted bell number. Both bell 3 and bell 8 pass the schema.',
      ],
      [
        'Inspect the town',
        'The observed bell must match the original policy’s destination. Record all three outcomes and spend at most one full-precision rescue on replay.',
      ],
    ],
    ref: [
      'Engineering guide to precision and accuracy',
      'https://developer.nvidia.com/blog/optimizing-llms-for-performance-and-accuracy-with-post-training-quantization/',
    ],
  },
};

;
const FlightBook = {
  roost: {
    name: 'The demonstration dock',
    rank: 'Beginner',
    topic: 'Behavior cloning, expert demonstrations and missing state coverage',
    verb: 'Fly the first lesson',
    story:
      'Michi lets Pip copy two calm flights. Pilot both demonstrations, then turn the controls over to the apprentice for four windy exams.',
    example:
      'Eight calm steps show center → straight eight times. The apprentice’s lookup table has no examples for either side lane, where its default is straight.',
    stages: [
      [
        'Show the move',
        'Michi starts at center and stays straight in calm air. Record the state before each action.',
      ],
      [
        'Fit the table',
        'For each lane count the demonstrated actions. Use the most frequent label. Unseen lanes default to straight.',
      ],
      [
        'Release Pip',
        'On a right gust, the cloned policy reaches the right lane. Its next straight action leaves it there at landing.',
      ],
    ],
    source: ['DAgger and behavior cloning', 'https://proceedings.mlr.press/v15/ross11a.html'],
  },
  radio: {
    name: 'Koko’s label radio',
    rank: 'Intermediate',
    topic: 'Dataset aggregation, learner rollouts and expert supervision',
    verb: 'Tune the label radio',
    story:
      'Pip flies with the calm-weather policy. Michi sends the move she would have made from each lane Pip visits. Decide which column of each tape will teach the next pilot.',
    example:
      'In the right lane Pip executes straight and Michi radios left. The current flight keeps drifting. Storing left as the target can change the next policy.',
    stages: [
      [
        'Let Pip act',
        'Choose learner control. A first-step gust sends Pip right without giving it advance warning.',
      ],
      [
        'Collect labels',
        'From the next three right-lane states the executed actions are S,S,S. The expert labels are L,L,L.',
      ],
      [
        'Refit after landing',
        'Append both labeled tapes to the eight calm examples. The learned table becomes right, straight, left for the left, center and right lanes.',
      ],
    ],
    source: ['Original DAgger algorithm', 'https://proceedings.mlr.press/v15/ross11a/ross11a.pdf'],
  },
  gusts: {
    name: 'The hidden-gust regatta',
    rank: 'Intermediate',
    topic: 'Sequential covariate shift, evaluation and partial observability',
    verb: 'Race the hidden wind',
    story:
      'Pilot two courses beside a ghost trained on the recovery tapes. A gust arrives after your move. Only the lane you can currently see is available to the pilot.',
    example:
      'On a first-step left gust, Pip starts straight, sees the left lane, steers right, and reaches center on the next calm step. A gust on the last step leaves no recovery step.',
    stages: [
      [
        'Look at the lane',
        'The pre-action state is left, center or right. Only past gusts are visible.',
      ],
      [
        'Steer then drift',
        'The next lane is current lane + steering + this step’s gust. Beyond either edge is a hedge collision.',
      ],
      [
        'Count landings',
        'An exact landing requires center at the end. Inspect collisions and final drift separately from how often a pilot copied a calm label.',
      ],
    ],
    source: [
      'Berkeley’s DART engineering account',
      'https://bair.berkeley.edu/blog/2017/10/26/dart/',
    ],
  },
  glow: {
    name: 'The soft-glow lantern',
    rank: 'Advanced',
    topic: 'Temperature, soft targets and cross-entropy for policy distillation',
    verb: 'Tune a student lantern',
    story:
      'Michi’s lamp gives three moves different levels of light. Warm its logits, compare two student lamps, then train one from scratch to copy the full glow.',
    example:
      'With logits [2,1,0], raising the temperature from 1 to 2 changes left’s probability from 0.6652 to 0.5065. Left stays the favorite and the alternatives gain weight.',
    stages: [
      [
        'Warm the logits',
        'Divide each logit by T and apply softmax. The left, straight and right probabilities sum to one.',
      ],
      [
        'Compare the targets',
        'For student A [0.60,0.20,0.20], hard-left loss is 0.5108. Student B [0.50,0.31,0.19] more closely matches the teacher at T=2.',
      ],
      [
        'Train the pupil',
        'Update three student logits by cross-entropy gradient at T=2. This tray uses a soft-only loss with no T-squared multiplier.',
      ],
    ],
    source: ['Distilling the Knowledge in a Neural Network', 'https://arxiv.org/abs/1503.02531'],
  },
  ribbons: {
    name: 'The flight-ribbon loom',
    rank: 'Advanced',
    topic: 'Sequence-level distillation, conditional probabilities and top-n coverage',
    verb: 'Weave a flight ribbon',
    story:
      'Three complete flight patterns hang in the loft. Weave the teacher’s top ribbon, then see what an apprentice can learn when you keep a second or third pattern.',
    example:
      '55 of 100 mass units belong to LS, 30 to LR and 15 to SL. After an L prefix, S has probability 55/85. Keeping only the top ribbon changes this conditional to 1.',
    stages: [
      [
        'Choose a trajectory',
        'Top-one sequence distillation supplies the entire LS ribbon. The student gets both hard action targets.',
      ],
      [
        'Open a branch',
        'Include LR. With teacher masses retained, after L the next actions S and R get 55/85 and 30/85.',
      ],
      [
        'Restore a prefix',
        'Include SL. The first action can now be S, and after that prefix the only observed next action is L.',
      ],
    ],
    source: [
      'Kim and Rush, Sequence-Level Knowledge Distillation',
      'https://aclanthology.org/D16-1139/',
    ],
  },
  hangar: {
    name: 'The glow-key hangar',
    rank: 'Expert',
    topic: 'Tool-use trajectories, evidence, action loss masks and replay',
    verb: 'Repair a flight log',
    story:
      'The blue key arrived, but the flight recorder missed a locator reply and a second take includes a wrong turn. Prepare both records for the next apprentice.',
    example:
      'A successful tape can include fly(west), a failed-arrival observation, and a later fly(east). A supervised target on the wrong turn would teach that action in the original state.',
    stages: [
      [
        'Restore evidence',
        'The scan result names the east dock. A later fly(east) needs that observation in its input context.',
      ],
      [
        'Mark the targets',
        'Keep the mistaken flight and its result as recovery context. Give the wrong action zero supervised loss and retain the correct recovery targets.',
      ],
      [
        'Replay a correction',
        'A corrected clean take executes scan, receives east, flies east and observes arrival before finishing. Recompute observations when the actions change.',
      ],
    ],
    source: [
      'ReAct project authors on action and observation trajectories',
      'https://research.google/blog/react-synergizing-reasoning-and-acting-in-language-models/',
    ],
  },
};

;
const NewsBook = {
  copy: {
    name: 'Michi’s copy desk',
    short: 'Copy desk',
    rank: 'Beginner',
    topic: 'Streamed text, tool-argument fragments and call completion',
    verb: 'Sort the first dispatch',
    story:
      'The wire is clacking. Feed its six slips to the right trays, then decide whether the press can ask permission. Try both a whole dispatch and a cut wire.',
    example:
      'Slip five closes the JSON for two copies. The block is still open. If the wire breaks now, the visible headline survives and the print order remains incomplete.',
    stages: [
      ['Show prose', 'Append each text fragment to the headline as soon as it arrives.'],
      ['Buffer by call', 'Keep the arguments together under tc_7 until the call closes.'],
      [
        'Check the seal',
        'Validate the complete arguments, then ask permission. A torn wire yields an interrupted call.',
      ],
    ],
    sources: [
      ['Anthropic streaming events', 'https://code.claude.com/docs/en/agent-sdk/streaming-output'],
      [
        'Pi agent loop at e44181f',
        'https://github.com/earendil-works/pi/blob/e44181f237a1fbe641ce71055a79ff214530aba4/packages/agent/src/agent-loop.ts',
      ],
    ],
  },
  tubes: {
    name: 'The crossed brass tubes',
    short: 'Tube room',
    rank: 'Intermediate',
    topic: 'Parallel calls, result identity and model context',
    verb: 'Patch the tubes',
    story:
      'Two cats order the same tool. Watch the receipts arrive, tap a receipt and send it to its matching call. Reverse the slow pipe for a second shift.',
    example:
      'B finishes at 55 ms. A finishes at 90 ms. The Pi fixture places A’s two-copy result first in the model’s batch because A was the first call.',
    stages: [
      ['Open two calls', 'Both use simulate_print. A is tc_7 and B is tc_8.'],
      [
        'Watch the pipes',
        'The fast result reaches the board first. The tube clock measures an invented schedule.',
      ],
      [
        'Bind results',
        'Match by call ID. Build the batch in the original call order for this Pi fixture.',
      ],
    ],
    sources: [
      [
        'Pi parallel execution',
        'https://github.com/earendil-works/pi/blob/e44181f237a1fbe641ce71055a79ff214530aba4/packages/agent/src/agent-loop.ts',
      ],
      [
        'Anthropic tool result IDs',
        'https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works',
      ],
    ],
  },
  notes: {
    name: 'Koko’s night editor',
    short: 'Night editor',
    rank: 'Intermediate',
    topic: 'Steering, follow-ups and different meanings of a turn',
    verb: 'Ring the editor’s bell',
    story:
      'The first sheet is already in the press. Schedule a blue footer for the next draft, then archive the receipt after that draft is finished.',
    example:
      'The first sheet is gold. A steering note makes turn two blue. The archive note waits in the follow-up basket until the run would otherwise stop.',
    stages: [
      ['Finish tool', 'The running press commits its original gold sheet and appends its result.'],
      ['Read steering', 'Pi collects the steering basket before asking the model again.'],
      [
        'Read follow-up',
        'Once the run would otherwise stop, Pi can read the follow-up basket for another turn.',
      ],
    ],
    sources: [
      [
        'Pi loop and queues',
        'https://github.com/earendil-works/pi/blob/e44181f237a1fbe641ce71055a79ff214530aba4/packages/agent/src/agent-loop.ts',
      ],
      [
        'Claude running-agent input',
        'https://code.claude.com/docs/en/agent-sdk/streaming-vs-single-mode',
      ],
      ['Codex App Server', 'https://learn.chatgpt.com/docs/app-server'],
    ],
  },
  brake: {
    name: 'The red press brake',
    short: 'Press brake',
    rank: 'Advanced',
    topic: 'Permission, cancellation and evidence of a committed effect',
    verb: 'Wind the press',
    story:
      'Run three shifts. Decline one job, interrupt one while it spools, and catch another after the ink lands. Check the permission, tool, turn and receipt lamps.',
    example:
      'Michi pulls the brake after sheet_A lands. The turn ends interrupted and the ledger still holds the sheet. Pulling it while the press spools leaves an empty tray.',
    stages: [
      [
        'Grant or decline',
        'A grant lets the tool start. A decline returns an error result to the model.',
      ],
      [
        'Watch the ledger',
        'At beat four the local press adds a receipt and the printed copies to its ledger.',
      ],
      [
        'Settle the turn',
        'An observed abort may stop a pending print. A later interrupt preserves the committed sheets.',
      ],
    ],
    sources: [
      ['Anthropic Agent SDK permissions', 'https://code.claude.com/docs/en/agent-sdk/permissions'],
      ['Codex turn interruption', 'https://learn.chatgpt.com/docs/app-server'],
    ],
  },
  socket: {
    name: 'The midnight switchboard',
    short: 'Switchboard',
    rank: 'Advanced',
    topic: 'Request IDs, item lifecycles and rebuilding a view',
    verb: 'Restore the wire',
    story:
      'Answer the approval addressed to your client. Repair a torn preview from the terminal item, then ring the turn bell when its own status arrives.',
    example:
      'The approval envelope is numbered 402. Its press item is item_8. The copy item, item_9, supplies the whole string “Two sheets printed at Moon Desk.” The turn later ends interrupted.',
    stages: [
      [
        'Answer request',
        'Reply using JSON-RPC request ID 402. The item ID identifies the press row in this view.',
      ],
      [
        'Restore the row',
        'One preview fragment is missing. Replace its temporary text with the authoritative completed item.',
      ],
      [
        'Read the turn',
        'The terminal turn status is interrupted. Its row may already contain a completed item.',
      ],
    ],
    sources: [
      [
        'Codex App Server protocol',
        'https://github.com/openai/codex/blob/8c04e2529c7793ab55d4d29457f2aef3fbdb4125/codex-rs/app-server/README.md',
      ],
      ['JSON-RPC envelope identity', 'https://www.jsonrpc.org/specification'],
      ['How OpenAI built the App Server', 'https://openai.com/index/unlocking-the-codex-harness/'],
    ],
  },
  edition: {
    name: 'The moon edition',
    short: 'Print & deliver',
    rank: 'Expert',
    topic: 'A runnable harness loop, effect receipts and grounded final reports',
    verb: 'Make a front page',
    story:
      'Choose a headline, desk and ink. Run the local model-and-tool loop one beat at a time. If sheets reach the tray, aim a paper bundle into the right newsroom window.',
    example:
      'An order for two jade copies returns sheet_A. The next model pass reads that observation and reports two. If a late stop interrupts the turn, the tray can still hold two deliverable copies.',
    stages: [
      [
        'Model picks tool',
        'A deterministic desk model turns your five dial settings into a print call.',
      ],
      [
        'Harness runs tool',
        'The local dispatcher checks permission, executes the press and binds the observed result to tc_7.',
      ],
      [
        'Finish and deliver',
        'A completed turn can ask the desk model for a final report. The delivery tray counts the receipts even on interrupted turns.',
      ],
    ],
    sources: [
      [
        'Unrolling the Codex agent loop',
        'https://openai.com/index/unrolling-the-codex-agent-loop/',
      ],
      ['ReAct research paper', 'https://arxiv.org/abs/2210.03629'],
      ['OpenAI harness talk', 'https://www.youtube.com/watch?v=9WiBJRO84yY'],
    ],
  },
};

;
const ClueBook = {
  links: {
    name: 'The twin-bell bindery',
    short: 'Bindery',
    rank: 'Beginner',
    topic: 'Mention extraction, entity resolution and query seeds',
    story:
      'Michi found two places that both answer to “Bell.” Thread the five marked phrases onto their actual entities; open the index to see which folios each thread retrieves.',
    example:
      'P1 hides the key beneath Moon Bell. P2 stores winter notes at Bell Station. Give both phrases the Station ID and a station lookup will fetch the key folio too.',
    stages: [
      ['Lift a mention', 'The phrase “Moon Bell” comes with its original sentence and source ID.'],
      [
        'Choose an entity',
        'Bind it to the Moon Bell node. The shorter word “Bell” alone leaves the place ambiguous.',
      ],
      [
        'Follow the index',
        'P1 and P4 should be reachable from Moon Bell. The query separately seeds Koko and moon key.',
      ],
    ],
    source: ['HippoRAG · NeurIPS 2024', 'https://arxiv.org/html/2405.14831'],
  },
  moths: {
    name: 'The moth staircase',
    short: 'Moth stairs',
    rank: 'Intermediate',
    topic: 'Personalized PageRank, restart and dangling probability',
    story:
      'Koko distributes 64 grains of glow dust. Give the stranded moths a way home, balance the first step, then ring the stair bell until the glow settles.',
    example:
      'With a one-quarter restart, 16 grains restart and 36 follow Koko’s two threads. The 12 stranded grains split nine to Koko and three to Poster, leaving 21, 18, 18 and 7.',
    stages: [
      [
        'Reserve restart',
        'At each step place one quarter of total mass at the seed distribution, three parts Koko to one part Poster.',
      ],
      [
        'Follow threads',
        'Koko splits outbound mass equally between Station and Bell. Bell points back to Koko. Station points to Bell.',
      ],
      [
        'Return strays',
        'Poster has no outgoing thread. Our rule redistributes its follow mass to the seed distribution. Repeat until the scores settle.',
      ],
    ],
    source: [
      'Personalized PageRank and dangling policy',
      'https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.link_analysis.pagerank_alg.pagerank.html',
    ],
  },
  well: {
    name: 'The source-rope well',
    short: 'Source well',
    rank: 'Intermediate',
    topic: 'Passage projection, evidence spans and grounded answers',
    story:
      'Wind a rope to open a ranked folio. Choose a location and pin the sentence that supports it. Koko needs both the key answer and the winter rehearsal answer.',
    example:
      'P1 mentions Koko and Moon Bell. Its score is 0.454438 + 0.298225 = 0.752663. P4 names Moon Bell too, but it only describes the bakery arch.',
    stages: [
      ['Rank phrases', 'The walk gives one relevance score per node for this question.'],
      [
        'Pull a folio',
        'Add the scores of its distinct indexed nodes. These overlapping folio scores can sum to more than one.',
      ],
      [
        'Pin a sentence',
        'Read the original words. A graph label can help you find the shelf without saying who hid the key there.',
      ],
    ],
    source: [
      'HippoRAG passage projection and HippoRAG 2 comparison',
      'https://proceedings.mlr.press/v267/gutierrez25a.html',
    ],
  },
  mend: {
    name: 'The thread-mender’s bench',
    short: 'Thread bench',
    rank: 'Advanced',
    topic: 'Counterfactual edge edits and source-preserving regressions',
    story:
      'A lookup thread derived from P1 leads to Station. Preview an edit on the spare loom, run three checks and sign the repair that keeps the winter record readable.',
    example:
      'Removing the reviewed Koko → Station thread raises P1 from 0.752663 to 0.923077. Removing the true P2 source instead loses the winter evidence and leaves the mistaken edge in place.',
    stages: [
      [
        'Read the origin',
        'The disputed thread comes from resolving P1’s Moon Bell as Station. P2 is an independent winter source.',
      ],
      [
        'Edit a copy',
        'Rerun the same walk with the same seed and restart rate so score changes can be attributed to the edited index.',
      ],
      [
        'Test and sign',
        'Verify the disputed edge is gone, P2 remains and the key passage gains. File the before-and-after receipt.',
      ],
    ],
    source: ['HippoRAG 2 error analysis', 'https://arxiv.org/html/2502.14802'],
  },
  time: {
    name: 'The two-clock door',
    short: 'Clock door',
    rank: 'Advanced',
    topic: 'Valid time, recorded time and temporal memory revisions',
    story:
      'The key moved on 10 June. The notice arrived on 12 June. Set both clocks and stamp the right source for three archive visitors.',
    example:
      'Ask about 11 June with the records available on 11 June and the desk answers Moon Bell. Use the reports available on 13 June and the same world date resolves to Lantern Gate.',
    stages: [
      [
        'Cut by known date',
        'Only episodes already recorded by the desk can contribute to this reconstruction.',
      ],
      [
        'Build intervals',
        'With the move report visible, the earlier location ends as the new one takes effect on 10 June.',
      ],
      [
        'Select and cite',
        'Choose the interval that contains the requested world date, then return its raw episode ID.',
      ],
    ],
    source: ['Zep · temporal knowledge graph architecture', 'https://arxiv.org/abs/2501.13956'],
  },
  chorus: {
    name: 'The chorus balcony',
    short: 'Chorus balcony',
    rank: 'Expert',
    topic: 'Entity-local context and community-report map and reduce',
    story:
      'Ring the local bell for a single dated fact. Then collect three balcony reports and weave the themes that recur in at least two communities.',
    example:
      'Bell Tower and Canal Archive report rain damage. Bell Tower and Orchard Stacks report name confusion. One late filing appears only at the canal, so two themes clear the recurrence rule.',
    stages: [
      [
        'Choose scope',
        'A specific key deposit needs the original sentence. A town-wide question needs reports spanning communities.',
      ],
      [
        'Map reports',
        'Each balcony supplies a bounded list of points. Repeated mentions in one community count once in this toy.',
      ],
      [
        'Reduce with origins',
        'Group the points and retain themes appearing in two distinct communities. Keep the community names with each finding.',
      ],
    ],
    source: [
      'Microsoft GraphRAG · global search',
      'https://microsoft.github.io/graphrag/query/global_search/',
    ],
  },
};

;
const PortBook = {
  launch: {
    name: 'First Light Tower',
    rank: 'Beginner',
    topic: 'Prefill and decode',
    reward: 'Peach pennant',
    story:
      'Michi has two orders on her clipboard. Fly a two-token reply to Koko, then handle a one-token postcard.',
    example:
      'An eight-token prompt takes 2 ms on P. The first token can stream straight to the guest.',
    stages: [
      {
        label: 'Read prompt',
        detail:
          'At four prompt tokens per millisecond, P finishes eight at 2 ms and samples the first output.',
      },
      {
        label: 'Ship state',
        detail:
          'For a longer reply the receiver needs this request’s KV cache, position and sampled token identity.',
      },
      {
        label: 'Continue',
        detail:
          'Koko uses those inputs on D for the next decode step. A one-token order already finished on P.',
      },
    ],
    source: [
      'DistServe · OSDI',
      'https://www.usenix.org/conference/osdi24/presentation/zhong-yinmin',
    ],
  },
  cargo: {
    name: 'Paper Crane Dock',
    rank: 'Intermediate',
    topic: 'KV cache size',
    reward: 'Origami crane',
    story:
      'Stack cache crates beneath Koko’s balloon. Each crate holds 256 bytes. Launch two loads without leaving a layer behind.',
    example:
      'Eight prompt tokens need 1,024 bytes with four layers, two KV heads, four elements per head and two bytes per element.',
    stages: [
      {
        label: 'Count keys and values',
        detail: 'Each token keeps a key and a value in each transformer layer.',
      },
      {
        label: 'Multiply dimensions',
        detail: '2 × 4 layers × 8 tokens × 2 KV heads × 4 elements × 2 bytes = 1,024 bytes.',
      },
      {
        label: 'Pack for flight',
        detail:
          'At 256 bytes per crate the cache fills four crates. With one shared KV head it fills two.',
      },
    ],
    source: ['Grouped-query attention · authors', 'https://arxiv.org/abs/2305.13245'],
  },
  hangar: {
    name: 'Twin Hangars',
    rank: 'Intermediate',
    topic: 'Chunked prefill',
    reward: 'Twin propellers',
    story:
      'Race two identical GPUs through festival traffic. Predict which flight board will satisfy more guests, then test a quiet morning.',
    example:
      'A has tokens at 2, 3, 4, 6 and 8 ms in the mixed hangar. Its mean post-first gap is (8 − 2) / 4 = 1.5 ms.',
    stages: [
      {
        label: 'Share a GPU',
        detail: 'Each colocated worker can run prompt chunks alongside an active decode batch.',
      },
      {
        label: 'See interference',
        detail: 'A long prompt chunk can stretch the time between an older guest’s tokens.',
      },
      {
        label: 'Separate phases',
        detail:
          'With one P worker and one D worker, decode avoids prompt interference but pays to receive the cache.',
      },
    ],
    source: [
      'Sarathi-Serve · OSDI',
      'https://www.usenix.org/conference/osdi24/presentation/agrawal',
    ],
  },
  cable: {
    name: 'Cable Detective',
    rank: 'Advanced',
    topic: 'KV transfer latency',
    reward: 'Silver cable spool',
    story:
      'A paper kite arrived late. Rebuild the delay strip from its four clock readings, then try the faster cable.',
    example:
      'At 2 KiB/ms, Y sends 512 bytes and spends only 0.25 ms transmitting. Its second token arrives nine milliseconds after its first.',
    stages: [
      {
        label: 'Queue',
        detail: 'Y enters at 33 ms and waits for X’s cache until 40 ms.',
      },
      {
        label: 'Transfer',
        detail: 'Y’s own payload travels from 40 to 40.25 ms.',
      },
      {
        label: 'Decode',
        detail:
          'D starts Y at 41 ms and emits at 42 ms. Waiting, transfer and compute sum to the observed gap.',
      },
    ],
    source: ['Mooncake · FAST', 'https://www.usenix.org/conference/fast25/presentation/qin'],
  },
  weather: {
    name: 'Goodput Weather Desk',
    rank: 'Expert',
    topic: 'SLO-constrained goodput',
    reward: 'Weather vane',
    story:
      'Raise the highest tested wind flag that still keeps your service promise. Report the load per GPU to the harbor master.',
    example:
      'At a 90% attainment target, a split layout qualifies all 36 measured requests at 375 offered requests/s and zero at 500.',
    stages: [
      {
        label: 'Set a promise',
        detail:
          'A guest passes when first-token time is at most 5 ms and mean post-first time at most 1.25 ms. A single-token order has only the first clock.',
      },
      {
        label: 'Run the sweep',
        detail:
          'Replay a festival at five offered loads. Warm up for four convoys, measure twelve, and drain all jobs.',
      },
      {
        label: 'Normalize',
        detail:
          'Among the tested offers, 375 requests/s passes. Divide by two GPUs for 187.5 requests/s/GPU.',
      },
    ],
    source: ['DistServe · author engineering blog', 'https://haoailab.com/blogs/distserve/'],
  },
  rally: {
    name: 'Nimbus Sky Rally',
    rank: 'Expert',
    topic: 'Serving placement',
    reward: 'Sunrise Compass',
    story:
      'Nimbus the storm kitten has borrowed the Sunrise Compass. Beat three sky trials to bring it home.',
    example:
      'A quiet two-token flight stays on one worker at clocks 4 and 5 ms. Splitting adds a handoff and moves the second clock to 6 ms.',
    stages: [
      {
        label: 'Scout',
        detail:
          'Compare how many guests pass both clocks on each route. Both layouts use two GPUs.',
      },
      {
        label: 'Steer',
        detail:
          'Choose a layout, then fly to the worker that owns each marked event on its real timeline.',
      },
      {
        label: 'Land',
        detail:
          'Deliver three manifests. Your weather flag and flight commands let another pilot reproduce the run.',
      },
    ],
    source: [
      'vLLM · disaggregated prefilling',
      'https://docs.vllm.ai/en/latest/features/disagg_prefill/',
    ],
  },
};

;
const LanternBook = {
  draw: {
    name: 'Paper Ticket Stair',
    rank: 'Beginner',
    topic: 'Logged tool choices',
    reward: 'Paper Pinwheel',
    story:
      'The Ticket Moth keeps stamping both doors. Draw a route for two guests, run the chosen tool, and cover the door that never opened.',
    example:
      'A Fresh request draws slip 16 of 20. With 15 Scout slips, 16 opens Archive. Archive returns yesterday’s forecast. The sockets read ? for Scout and 0 for Archive.',
    stages: [
      {
        label: 'Set the wheel',
        detail:
          'Choose how many of the twenty slips route a request to Scout. The rest route to Archive.',
      },
      {
        label: 'Draw one tool',
        detail:
          'Sample a slip after fixing the distribution. Record the chosen tool and its probability at that moment.',
      },
      {
        label: 'Open one socket',
        detail: 'A verified failure is 0. A tool that never ran has no observed reward.',
      },
    ],
    source: [
      'Vowpal Wabbit · contextual bandits',
      'https://vowpalwabbit.org/docs/vowpal_wabbit/python/latest/tutorials/python_Contextual_bandits_and_Vowpal_Wabbit.html',
    ],
  },
  mail: {
    name: 'Echo Mailroom',
    rank: 'Beginner',
    topic: 'Delayed feedback',
    reward: 'Echo Envelope',
    story:
      'Three mail sprites arrived with tool receipts. Set the town clock and file only what Koko could know at that moment.',
    example:
      'B chose Archive with probability 1/4 at tick 3. Its verifier returns failure at tick 12. At the tick-10 cutoff its result is still pending.',
    stages: [
      {
        label: 'Dispatch',
        detail: 'Give the request an ID and record its chosen action and original probability.',
      },
      {
        label: 'Join evidence',
        detail:
          'Match a verifier event by request ID. Keep its arrival time alongside the decision time.',
      },
      {
        label: 'Set a cutoff',
        detail:
          'At tick 13 B is a verified failure. C has no event at either cutoff. Dropping pending rows can bias a report.',
      },
    ],
    source: [
      'Vowpal Wabbit · logged examples',
      'https://vowpalwabbit.org/docs/vowpal_wabbit/python/latest/tutorials/off_policy_evaluation.html',
    ],
  },
  weights: {
    name: 'Bellweight Vault',
    rank: 'Intermediate',
    topic: 'Inverse propensity scoring',
    reward: 'Bronze Bellweight',
    story:
      'A bell golem weighs the six supported tickets. Light the matching choices, then choose what each pan should divide by.',
    example:
      'Four logged actions match the target. Their weights are 4/3 each. Three matching successes produce four weighted reward units.',
    stages: [
      {
        label: 'Match',
        detail:
          'The target chooses Scout for Fresh and Archive for Archive. Nonmatching actions get weight zero.',
      },
      {
        label: 'Reweight',
        detail:
          'Divide target probability by logged probability. One matching success at p = 3/4 contributes 4/3.',
      },
      {
        label: 'Normalize',
        detail:
          'IPS divides four by six logged rows. Self-normalized IPS divides four by a total weight of 16/3.',
      },
    ],
    source: ['Li and colleagues · offline replay', 'https://arxiv.org/abs/1003.5956'],
  },
  mirror: {
    name: 'Mirror Mask Hall',
    rank: 'Advanced',
    topic: 'Doubly robust estimation',
    reward: 'Mirror Mask',
    story:
      'A mirror spirit can predict every ticket. Temper its shield with the observed errors from matching tools.',
    example:
      'For row 3, the direct prediction is 3/5, the reward is 0 and the matching weight is 4/3. The corrected piece is 3/5 − 4/5 = −1/5.',
    stages: [
      {
        label: 'Predict',
        detail:
          'Start with the target tool’s reward prediction on every row. Use predictions fit independently of these evaluation outcomes.',
      },
      {
        label: 'Correct',
        detail:
          'For a logged match, add its importance weight times the observed reward minus the prediction for the logged tool.',
      },
      {
        label: 'Average',
        detail:
          'The six corrected pieces sum to 67/15. Divide by six for 67/90. Keep negative and above-one pieces intact.',
      },
    ],
    source: [
      'Dudík, Langford and Li · doubly robust policy evaluation',
      'https://arxiv.org/abs/1103.4601',
    ],
  },
  bridge: {
    name: 'Bridge of Unseen Doors',
    rank: 'Expert',
    topic: 'Policy support and cost',
    reward: 'Moon Bridge Charm',
    story:
      'A moon spirit wants to announce that Archive failed behind the sealed door. Repair the claim and agree on a price before opening the cost ledger.',
    example:
      'For Sealed requests the logger always chose Scout. Archive has zero probability, even though its posted price is known.',
    stages: [
      {
        label: 'Inspect support',
        detail:
          'Look at every action the proposed policy could choose in each context. A positive logging probability is required.',
      },
      {
        label: 'Choose a claim',
        detail:
          'Evaluate just the six supported tickets, or evaluate a new target that chooses Scout in the sealed context. State which population and policy you used.',
      },
      {
        label: 'Price it',
        detail:
          'For the original six tickets, the target’s mean posted cost is two coins. At 1/10 reward unit per coin, IPS utility is 2/3 − 1/5 = 7/15.',
      },
    ],
    source: [
      'Wang, Agarwal and Dudík · limits of off-policy evaluation',
      'https://proceedings.mlr.press/v70/wang17a.html',
    ],
  },
  duel: {
    name: 'Lantern Fox Duel',
    rank: 'Expert',
    topic: 'Off-policy evaluation',
    reward: 'Foxfire Bell',
    story:
      'The lantern fox has shuffled three evidence crates. Push each through the maze to its claim shrine, then strike the gong beside it.',
    example:
      'The standard flag gives you Bell = 2/3, Fan = 67/90 and Moon = ?. Only six tickets support the first two claims. The full target asks for an unseen action.',
    stages: [
      {
        label: 'Read the flag',
        detail:
          'A friend’s flag fixes the behavior probabilities, target choices and board. One context may have no overlap.',
      },
      {
        label: 'Move evidence',
        detail:
          'Each crate bears an estimated value or an unseen mark. Feet and crates occupy real floor tiles. Find space behind a crate to push it.',
      },
      {
        label: 'Ring the gong',
        detail:
          'Seal a crate at a shrine when its value answers that exact claim. Light three shrines to earn the Foxfire Bell and a replayable scroll.',
      },
    ],
    source: [
      'Vowpal Wabbit · off-policy evaluation',
      'https://vowpalwabbit.org/docs/vowpal_wabbit/python/latest/tutorials/off_policy_evaluation.html',
    ],
  },
};

;
const BazaarBook = {
  signs: {
    name: 'Shutter Street',
    rank: 'Beginner',
    topic: 'Deferred tool schemas',
    reward: 'Brass Shutter Key',
    story:
      'The shelf sprites have opened every shutter at once. Help Michi find P7 while keeping room for the next guest.',
    example:
      'Eight full tool definitions cost 960 teaching tokens. One catalog sign (30), a search tool (60) and two matching definitions (240) cost 330.',
    stages: [
      {
        label: 'Find a family',
        detail:
          'The eight installed tools have names and argument schemas. A compact sign lets the harness postpone loading most definitions.',
      },
      {
        label: 'Unfold',
        detail:
          'Searching “parcel” returns track and redirect. Unfolding both makes their argument schemas visible.',
      },
      {
        label: 'Use the right stall',
        detail:
          'The guest asks where P7 is. Choose parcel.track and pass its ID. Redirect is a different operation.',
      },
    ],
    source: [
      'Anthropic · advanced tool use',
      'https://www.anthropic.com/research/advanced-tool-use',
    ],
  },
  fold: {
    name: 'Folded Recipe House',
    rank: 'Beginner',
    topic: 'Agent skill loading',
    reward: 'Origami Recipe Cat',
    story:
      'Three visiting harness keepers have brought recipe cards. Find each keeper’s instructions and the tool that can carry them out.',
    example:
      'A card named parcel-status-card tells Pi to read its instructions, then track P7. If the current Pi session lacks parcel.track, reading the card still leaves the request unfinished.',
    stages: [
      {
        label: 'Read the sign',
        detail:
          'The host exposes a short skill description first. The card tells the agent when to open the recipe.',
      },
      {
        label: 'Read the recipe',
        detail:
          'Codex loads a selected SKILL.md. Pi’s loader supplies skill metadata and the agent can read the matching file. Claude Code can invoke eligible local skills.',
      },
      {
        label: 'Check the tool',
        detail:
          'A recipe can name a dependency. Availability and permission for that tool still come from the current harness.',
      },
    ],
    source: ['Agent Skills · progressive disclosure', 'https://agentskills.io/specification'],
  },
  search: {
    name: 'Search Lantern Theatre',
    rank: 'Intermediate',
    topic: 'Hosted and client tool search',
    reward: 'Search Lantern',
    story:
      'Three lantern stages perform a tool-search exchange. Carry the next message to its correct actor before the curtain falls.',
    example:
      'For a tenant-dependent catalog, an OpenAI client search emits tool_search_call. The app searches the active tenant and returns tool_search_output before a function call can run.',
    stages: [
      {
        label: 'Declare',
        detail:
          'Anthropic and OpenAI hosted search can start from caller-supplied definitions. In the client-executed case the application owns the discovery step.',
      },
      {
        label: 'Deliver',
        detail:
          'Anthropic search yields tool references. OpenAI hosted search loads matching definitions. OpenAI client search needs the app’s tool_search_output.',
      },
      {
        label: 'Validate',
        detail:
          'Match the selected schema against the caller’s current scope, arguments and authority before execution.',
      },
    ],
    source: [
      'OpenAI · tool search',
      'https://developers.openai.com/api/docs/guides/tools-tool-search',
    ],
  },
  pages: {
    name: 'Cursor River',
    rank: 'Intermediate',
    topic: 'MCP catalog pagination',
    reward: 'River Ferry Pass',
    story:
      'The ferry carries two stall cards at a time. Row every page home, hear the closing bell, and rebuild Koko’s catalog.',
    example:
      'Mint’s first page contains parcel.track and tea.lookup. A nextCursor is the ferry ticket for page two. The next page contains weather.now and parcel.redirect.',
    stages: [
      {
        label: 'List',
        detail:
          'Start tools/list without a cursor. Collect the tools and keep the exact token the server returned.',
      },
      {
        label: 'Continue',
        detail:
          'Send that opaque cursor on the next request. Publish your collected inventory only after a page omits nextCursor.',
      },
      {
        label: 'Refresh',
        detail:
          'On the modern subscribed stream a list_changed event invalidates the old view. Start again with the first page.',
      },
    ],
    source: [
      'MCP · 2026-07-28 tools',
      'https://modelcontextprotocol.io/specification/2026-07-28/server/tools',
    ],
  },
  counter: {
    name: 'Three Ledger Counter',
    rank: 'Advanced',
    topic: 'Runtime call validation',
    reward: 'Stamped Parcel Seal',
    story:
      'A tanuki clerk has a proposal, an approval and a parcel. Match all three ledgers before the cart changes a delivery.',
    example:
      'P7 is at Moon Stall. An R7 proposal uses id. After the runtime moves to R8, reload the schema and supply ticket instead. Bind approval to this exact redirect.',
    stages: [
      {
        label: 'Inventory',
        detail:
          'An R7 search receipt names the tools and the market that supplied their definitions. A bell can make that receipt stale.',
      },
      {
        label: 'Proposal',
        detail:
          'A proposed call names the tool and supplies arguments. The new R8 schema requires ticket and destination.',
      },
      {
        label: 'Effect',
        detail:
          'The classroom runtime verifies current scope, schema and the matching signed operation, executes once, and returns its receipt on a retry.',
      },
    ],
    source: [
      'MCP · tools and execution responsibilities',
      'https://modelcontextprotocol.io/specification/2026-07-28/server/tools',
    ],
  },
  rail: {
    name: 'Tanuki Switchback Express',
    rank: 'Expert',
    topic: 'Tool discovery races',
    reward: 'Maple Switch Whistle',
    story:
      'The leaf-wheel merchant challenges you to dispatch three market carts. Set the points before the wheels reach them and bring home a receipt from each stall.',
    example:
      'Michi opens the parcel shelf at R7. A bell changes the schema while her cart is moving. Take the refresh branch, use ticket at the counter, and keep the cost within 570 toy tokens.',
    stages: [
      {
        label: 'Switch the search',
        detail:
          'The first fork opens a family of schemas for the active market. Two hits cost 240 plus 90 for the compact catalog and search.',
      },
      {
        label: 'Meet the bell',
        detail:
          'A fresh catalog can be reused. If a bell changes the revision, relist and reopen the requested family before calling.',
      },
      {
        label: 'Dispatch',
        detail:
          'Validate the final call or confirm the requested stall is absent. The route ledger records the switches, context cost and observed result.',
      },
    ],
    source: [
      'Anthropic · tool search mechanism',
      'https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool',
    ],
  },
};

;
const OnsenBook = {
  lockers: {
    name: 'The Twin Quilt Lockers',
    rank: 'Beginner',
    topic: 'Git worktree isolation',
    reward: 'Calico Locker Key',
    story:
      'A mitten sprite swapped the locker labels. Help Michi stitch a patch in her own worktree, then see what Koko can find.',
    example:
      'Michi edits her morning quilt. Koko’s checked-out file keeps its original stitches. After Michi commits, Koko can look up the new commit by its ID.',
    stages: [
      {
        label: 'Edit',
        detail: 'The working file changes in Michi’s checkout.',
      },
      {
        label: 'Stage',
        detail: 'Michi’s private index records the proposed contents.',
      },
      {
        label: 'Commit',
        detail:
          'The commit enters the common object database. The michi branch moves and Koko stays on koko.',
      },
    ],
    source: ['Git · linked worktrees', 'https://git-scm.com/docs/git-worktree'],
  },
  slats: {
    name: 'The Three-Slat Loom',
    rank: 'Beginner',
    topic: 'Three-way merge conflicts',
    reward: 'Cedar Loom Shuttle',
    story:
      'A little silk moth has tangled two opening-time signs. Hang the three pieces of evidence on the loom and weave the approved schedule.',
    example:
      'The sign used to say 09:00. Michi wants 08:30, Koko wants 10:00, and the host approves 10:00. Try the merge while standing on each branch.',
    stages: [
      {
        label: 'Ancestor',
        detail: 'Stage 1 carries the common ancestor’s text.',
      },
      {
        label: 'Current',
        detail: 'Stage 2 belongs to the current tip in this ordinary merge.',
      },
      {
        label: 'Incoming',
        detail:
          'Stage 3 belongs to the branch being merged. Consult the host to decide the final text.',
      },
    ],
    source: ['Git · how conflicts are presented', 'https://git-scm.com/docs/git-merge'],
  },
  join: {
    name: 'The Overflow Bath',
    rank: 'Intermediate',
    topic: 'Semantic merge conflicts',
    reward: 'Plum Towel',
    story:
      'The steam sprite printed two green tickets. Weave both bookings and see who still has a towel.',
    example:
      'Plum Bath has eight towels. Each branch schedules seven guests. Combining the morning and evening changes schedules ten. Two Fox guests have offered to come tomorrow.',
    stages: [
      {
        label: 'West branch',
        detail: 'Michi’s morning change fits against the old evening booking.',
      },
      {
        label: 'East branch',
        detail: 'Koko’s evening change fits against the old morning booking.',
      },
      {
        label: 'Integrate',
        detail:
          'Both files merge cleanly. Count the integrated guest list, then move the volunteers to tomorrow.',
      },
    ],
    source: ['Git · merge behavior', 'https://git-scm.com/docs/git-merge'],
  },
  lantern: {
    name: 'The Revision Lantern',
    rank: 'Advanced',
    topic: 'Candidate-bound verification',
    reward: 'Amber Receipt Lantern',
    story:
      'A lantern spirit keeps presenting yesterday’s green slip. Light the review and test candles for the revision on the doorstep.',
    example:
      'A restamp changes the commit ID while keeping the same tree. This bathhouse requires a clean acceptance run and a review tied to its exact release commit.',
    stages: [
      {
        label: 'Select tip',
        detail: 'Read the candidate commit and tree IDs. Another commit can have the same tree.',
      },
      {
        label: 'Review and run',
        detail:
          'Review this revision and run the check in a clean checkout with its tracked contents.',
      },
      {
        label: 'Match',
        detail: 'Only receipts tied to the active candidate satisfy this town’s release policy.',
      },
    ],
    source: ['OpenAI · harness engineering', 'https://openai.com/index/harness-engineering/'],
  },
  inspector: {
    name: 'The Moon Inspector',
    rank: 'Advanced',
    topic: 'Independent acceptance tests',
    reward: 'Moonlit Test Bell',
    story:
      'A paper crane wants to repair the towel counter. Try its patches against the guest’s example and the inspector’s sealed cases.',
    example:
      'At used=5, party=3 and capacity=8, an exact fit should pass. Always saying yes also accepts four visitors when only three towels remain.',
    stages: [
      {
        label: 'Reproduce',
        detail: 'The original strict less-than check rejects an exact fit.',
      },
      {
        label: 'Repair',
        detail: 'Try a candidate and run the formerly failing case.',
      },
      {
        label: 'Preserve',
        detail: 'Exercise earlier valid and invalid bookings with the evaluator’s own cases.',
      },
    ],
    source: ['SWE-bench · evaluation harness', 'https://www.swebench.com/SWE-bench/api/harness/'],
  },
  koi: {
    name: 'The Patchwork Koi',
    rank: 'Expert',
    topic: 'Parallel coding-agent integration',
    reward: 'Stitched Koi Quilt',
    story:
      'Cross three cedar bridges and weave a koi quilt. The mountain spirit has three scales, one for each promise the bathhouse must keep.',
    example:
      'Start two agents on separate benches, each with a private service port and database. Integrate the results, keep every guest, and verify the volunteer transfer on the exact repaired commit.',
    stages: [
      {
        label: 'Fan out',
        detail:
          'Michi and Koko start from the same base. Each has private working files and explicitly allocated external resources.',
      },
      {
        label: 'Reconcile',
        detail: 'Merge the two booking files and run the capacity check on the joined candidate.',
      },
      {
        label: 'Certify',
        detail:
          'Transfer the posted volunteers, then bind review and a passing clean verification to the repaired revision.',
      },
    ],
    source: ['SWE-agent · agent-computer interfaces', 'https://arxiv.org/abs/2405.15793'],
  },
};

;
const PostBook = {
  counter: {
    name: 'The Moon Stamp Counter',
    rank: 'Beginner',
    topic: 'Lamport logical clocks',
    reward: 'Crescent Handstamp',
    story:
      'Michi has ink on both paws. Turn the brass wheels and stamp three letters in the order the desks actually saw them.',
    example:
      'Michi and Koko can each stamp a first local note 1. Later Koko has clock 2 and receives a message stamped 4. Her receive event takes stamp 5.',
    stages: [
      {
        label: 'Write',
        detail:
          'A local event advances this desk’s clock. Independent desks can issue the same number.',
      },
      {
        label: 'Receive',
        detail: 'Keep the larger of the local clock and the incoming stamp, then add one.',
      },
      {
        label: 'Trace',
        detail:
          'A send precedes its receive. An ordering by stamp alone cannot establish a causal link between independent writes.',
      },
    ],
    source: [
      'Leslie Lamport · Time, Clocks, and the Ordering of Events',
      'https://lamport.org/pubs/time-clocks.pdf',
    ],
  },
  windows: {
    name: 'The Twin Vector Windows',
    rank: 'Beginner',
    topic: 'Version-vector comparison',
    reward: 'Twin Window Charm',
    story:
      'Two paper swallows bring version slips. Compare the Moon and Star columns to give each pair the right window.',
    example:
      '[2,0] and [0,2] both sum to two. Each desk knows events the other has never seen, so these versions are concurrent.',
    stages: [
      {
        label: 'Moon column',
        detail: 'Compare coordinate zero in the two versions.',
      },
      {
        label: 'Star column',
        detail:
          'Compare coordinate one. Both coordinates must point the same way for one version to dominate.',
      },
      {
        label: 'Route',
        detail:
          'If one coordinate rises and the other falls, send both to the sibling window. Identical vectors use the equal window.',
      },
    ],
    source: [
      'Amazon · Dynamo paper',
      'https://cdn.amazon.science/ac/1d/eb50c4064c538c8ac440ce6a1d91/dynamo-amazons-highly-available-key-value-store.pdf',
    ],
  },
  tray: {
    name: 'The Sibling Letter Tray',
    rank: 'Intermediate',
    topic: 'Multi-value registers',
    reward: 'Silver Seal Reader',
    story:
      'The two agents disagree about a missing parcel. Keep their original notes and inspect the seal before issuing a correction.',
    example:
      'Moon says North at [1,0]. Star says South at [0,1]. A physical scan places the parcel at South. When Moon has read both, its next write has vector [2,1].',
    stages: [
      {
        label: 'Collect',
        detail:
          'A state join keeps each causally undominated assignment. Both independent observations remain readable.',
      },
      {
        label: 'Inspect',
        detail:
          'Scan the physical parcel for independent evidence of its location. The clock describes knowledge of writes.',
      },
      {
        label: 'Resolve',
        detail:
          'A new assignment with both versions in its history supersedes them. The scan supplies the factual basis.',
      },
    ],
    source: [
      'Shapiro et al. · convergent replicated data types',
      'https://www.lip6.fr/Marc.Shapiro/papers/2011/Comprehensive-CRDTs-RR7506-2011-01.pdf',
    ],
  },
  notices: {
    name: 'The Ribbon Notice Board',
    rank: 'Intermediate',
    topic: 'Observed-remove sets',
    reward: 'Ribbon Tack',
    story:
      'The festival mice canceled an old invitation while another desk was posting a fresh one. Pin each ribbon to its own add-dot.',
    example:
      'Moon.1 first invites the lantern club. Star sees Moon.1 and cancels it. Meanwhile Moon creates a fresh invitation Moon.2. The cancellation only covers the first dot.',
    stages: [
      {
        label: 'Tag',
        detail:
          'Each addition gets a fresh writer-specific identifier. A second addition can carry the same words.',
      },
      {
        label: 'Observe',
        detail:
          'Removal suppresses the add-dots for this invitation that the removing replica has observed.',
      },
      {
        label: 'Join',
        detail:
          'After state exchange Moon.2 remains live. A later removal that sees Moon.2 can cancel it too.',
      },
    ],
    source: ['Bieniusa et al. · optimized observed-remove sets', 'https://arxiv.org/abs/1210.3368'],
  },
  cables: {
    name: 'The Two Cable Cars',
    rank: 'Advanced',
    topic: 'Anti-entropy state exchange',
    reward: 'Copper Cable Bell',
    story:
      'Load the cable cars for both offices. The moon rabbit keeps making copies and a fog bank holds one bag back.',
    example:
      'One bag cancels Moon.1 and another contains a new Star.1 invitation. Receiving the cancel twice still leaves the new invitation missing until its bag arrives.',
    stages: [
      {
        label: 'Dispatch',
        detail: 'Send complete state snapshots in different orders to the two offices.',
      },
      {
        label: 'Repeat',
        detail:
          'Merging the same snapshot again is idempotent. Watch the live dots and the seen-dot context.',
      },
      {
        label: 'Repair',
        detail:
          'Redeliver the missing snapshot. Both offices converge once they have received the needed states.',
      },
    ],
    source: [
      'Almeida et al. · delta-state replicated data types',
      'https://arxiv.org/abs/1603.01529',
    ],
  },
  moonshot: {
    name: 'The Moon Rabbit Express',
    rank: 'Expert',
    topic: 'Causal stability and global invariants',
    reward: 'Moonshot Airmail Sheet',
    story:
      'The postmaster challenges you to an airmail duel. Sling envelopes across the river, catch a ghost invitation, and make one express seat last the night.',
    example:
      'After a cancellation, a stale bag still carries Moon.1. A remembered removal suppresses it. Later, two independent desks can each promise one seat and together promise two.',
    stages: [
      {
        label: 'Remember',
        detail:
          'Keep the cancellation context while a stale bag can still return. Test it by delivering that very bag.',
      },
      {
        label: 'Reconcile',
        detail:
          'Exchange the two parcel notes and send a scanned correction based on both histories.',
      },
      {
        label: 'Reserve',
        detail:
          'Give one desk the single booking right. The other can queue its request, and merging both receipts preserves capacity.',
      },
    ],
    source: ['Bailis et al. · coordination avoidance', 'https://arxiv.org/abs/1402.2237'],
  },
};

;
const DomeBook = {
  shadows: {
    name: 'The Shadow Lanterns',
    rank: 'Beginner',
    topic: 'Hidden state and noisy observations',
    reward: 'Lantern Star',
    story:
      'Michi can hear the bell through the dome wall. Lift the gear shutters in Koko’s training archive to see what could have made the sound.',
    example:
      'Of 25 archived shifts, 15 had a Moon fault and 10 had a Star fault. A high bell occurred on 12 Moon shifts and two Star shifts. Either gear can produce that sound.',
    stages: [
      {
        label: 'Hide',
        detail: 'Close the shutters on the new shift. The stuck gear is hidden.',
      },
      {
        label: 'Hear',
        detail:
          'The bell produces a high or low reading. Its calibration links readings to possible gears.',
      },
      {
        label: 'Compare',
        detail: 'Inspect past labeled shifts. The same sound appears with different hidden faults.',
      },
    ],
    source: [
      'Kaelbling, Littman and Cassandra · planning with partial observations',
      'https://people.csail.mit.edu/lpk/papers/aij98-pomdp.pdf',
    ],
  },
  orrery: {
    name: 'The Belief Orrery',
    rank: 'Beginner',
    topic: 'Bayesian belief updates',
    reward: 'Glass Bead Orbit',
    story:
      'Fit two colored bead trays around the brass orrery. The new ring shows how much of the remaining evidence points to each gear.',
    example:
      'After a high bell, 12 Moon shifts and two Star shifts match. Moon gets 12/14 of the ring, or 6/7. After a low bell, Moon gets 3/11.',
    stages: [
      {
        label: 'Start',
        detail:
          'The prior gives Moon 15 of 25 historical shifts. The fault stays fixed during a bell reading.',
      },
      {
        label: 'Filter',
        detail:
          'Multiply each prior weight by the probability of that sound given that gear. Keep both resulting weights.',
      },
      {
        label: 'Normalize',
        detail:
          'Divide by the sum of the matching weights so the two posterior probabilities add to one.',
      },
    ],
    source: ['MIT · belief-state updates', 'https://underactuated.mit.edu/belief.html'],
  },
  gears: {
    name: 'The Two Gear Levers',
    rank: 'Intermediate',
    topic: 'Expected utility under uncertainty',
    reward: 'Brass Gear Pin',
    story:
      'Koko has one turn of the repair crank. Add up each lever’s rewards across the possible faults before committing the crew.',
    example:
      'Moon is 60% likely. With +10 for a match and −8 for a miss, the Moon lever is worth 2.80. If a wrong Moon pull costs 40, the Star lever becomes the better choice at the same probability.',
    stages: [
      {
        label: 'Read the ring',
        detail: 'The two fault probabilities are 3/5 and 2/5.',
      },
      {
        label: 'Price each action',
        detail:
          'For each lever, weight its Moon-fault and Star-fault payoffs by those probabilities.',
      },
      {
        label: 'Choose',
        detail:
          'Turn the lever with the higher expected utility. The outcome of a single shift can still be unlucky.',
      },
    ],
    source: [
      'Cassandra · partially observable decision processes',
      'https://pomdp.org/tutorial/index.html',
    ],
  },
  bell: {
    name: 'The Listening Bell',
    rank: 'Intermediate',
    topic: 'Value of information',
    reward: 'Silver Listening Bell',
    story:
      'Michi gets one chance to listen before pulling a lever. Hang a different move from each bell branch and decide whether to buy the reading.',
    example:
      'High → Moon and low → Star earns 6.40 before the bell fee. Acting immediately earns 2.80 in expectation. The reading is worth up to 3.60.',
    stages: [
      {
        label: 'Wire the branches',
        detail: 'Choose an action for high and for low before learning which sound occurs.',
      },
      {
        label: 'Average',
        detail: 'Weight each branch’s conditional utility by the chance of hearing that sound.',
      },
      {
        label: 'Pay the fee',
        detail:
          'At a fee of 1 the sensing policy nets 5.40. At a fee of 4 it nets 2.40, below acting now.',
      },
    ],
    source: [
      'Ronald Howard · Information Value Theory',
      'https://doi.org/10.1109/TSSC.1966.300074',
    ],
  },
  fog: {
    name: 'The Fogged Lens Lab',
    rank: 'Advanced',
    topic: 'Sensor calibration and repeated evidence',
    reward: 'Fogglass Lens',
    story:
      'The owl delivers two copies of one exposure, then mist rolls across the lens. Audit the receipt identities and measure the cost of keeping yesterday’s plan.',
    example:
      'A single high gives Moon probability 6/7. Delivering the same exposure again leaves it at 6/7. A genuinely independent second high under this model gives 24/25.',
    stages: [
      {
        label: 'Identify',
        detail:
          'A tool delivery can repeat an earlier sample. Match the underlying exposure and calibration.',
      },
      {
        label: 'Re-score',
        detail:
          'In fog, the bell is 55% accurate. The old high → Moon, low → Star policy nets 0.90 after its fee.',
      },
      {
        label: 'Revise',
        detail:
          'Acting immediately is worth 2.80. Under this fog model both possible readings still favor Moon.',
      },
    ],
    source: [
      'Ross, Chaib-draa and Pineau · Bayes-adaptive POMDPs',
      'https://papers.nips.cc/paper_files/paper/2007/file/3b3dbaf68507998acd6a5a5254ab2d76-Paper.pdf',
    ],
  },
  comet: {
    name: 'The Comet of Two Shadows',
    rank: 'Expert',
    topic: 'Contingent policies and model mismatch',
    reward: 'Starbell Sky Chart',
    story:
      'The nebula owl has closed the dome. Turn real mirrors to wire both possible futures, catch echoes at the exposure carousel, and open the fog bypass.',
    example:
      'Lock a clear-sky plan before any reading. A high pulse follows the Moon mirrors and a low pulse follows the Star mirrors. When the lens fogs, re-evaluate the same wiring and route the next shift straight to Moon.',
    stages: [
      {
        label: 'Commit',
        detail:
          'Trace both paths. Evaluate all possible gear and sound combinations, then seal the policy.',
      },
      {
        label: 'Run',
        detail:
          'Receive one observation and light its path. Separate retries, new independent exposures and tool timeouts in the training replay.',
      },
      {
        label: 'Adapt',
        detail:
          'Score the old policy against the fogged sensor. A bypass avoids the fee for a reading that no longer changes the best action.',
      },
    ],
    source: [
      'Kaelbling · MIT lecture on partial observability',
      'https://www.youtube.com/watch?v=AtNGJeXTXu4',
    ],
  },
};

;
const BentoBook = {
  gate: {
    name: 'The Two-Lamp Counter',
    rank: 'Beginner',
    topic: 'Rate limits and in-flight concurrency',
    reward: 'Cherry Token Cup',
    story:
      'Michi has three request beads and two heat lamps. Serve the waiting guests without spending a bead on a tray that has to wait.',
    example:
      'At time 0, two four-second trays take both lamps and spend two of three beads. At time 1 the bucket has refilled to two beads, yet both lamps remain occupied.',
    stages: [
      {
        label: 'Refill',
        detail:
          'Add one request bead per elapsed second, up to three. A free bead represents permission to start work.',
      },
      {
        label: 'Inspect lamps',
        detail:
          'A running tray holds a lamp until completion. Refilling the bucket leaves the tray in place.',
      },
      {
        label: 'Dispatch',
        detail:
          'A tray starts when it can spend a bead and occupy a free lamp together. Otherwise it stays queued.',
      },
    ],
    source: ['RFC 3290 · token buckets', 'https://www.rfc-editor.org/rfc/rfc3290.html#appendix-A'],
  },
  ledger: {
    name: 'The Three-Ledger Lunch',
    rank: 'Beginner',
    topic: 'Multi-resource admission and reconciliation',
    reward: 'Lacquered Abacus',
    story:
      'Koko prices every lunch in three bead colors. Count what Miso and Tea reserve, then settle Tea’s smaller actual output.',
    example:
      'The kitchen starts with [3 requests, 12 input, 6 output]. Miso reserves [1,8,2] and Tea [1,2,3], leaving [1,2,1]. Note needs [1,2,2], so the output ledger holds it back.',
    stages: [
      {
        label: 'Reserve',
        detail:
          'Check all local dimensions together before starting. A failed check spends nothing.',
      },
      {
        label: 'Measure',
        detail:
          'Tea reserved three output units but actually produced one. Its completion receipt releases two reserved units.',
      },
      {
        label: 'Reconsider',
        detail:
          'The remaining [1,2,3] now admits Note. These are the kitchen’s local accounting rules.',
      },
    ],
    source: [
      'Anthropic · rate-limit dimensions',
      'https://platform.claude.com/docs/en/api/rate-limits',
    ],
  },
  rail: {
    name: 'The Train-Deadline Rail',
    rank: 'Intermediate',
    topic: 'Queue delay and completion deadlines',
    reward: 'Timetable Chopsticks',
    story:
      'Two guests share a single pan. Slide their tickets into a service order that gets both bentos to the platform on time.',
    example:
      'A six-unit picnic box is due at 20. A one-unit tea box is due at 3. Both arrive at 0. Tea finishes at 7 behind the picnic box, or at 1 if it goes first.',
    stages: [
      {
        label: 'Estimate',
        detail:
          'For a ready ticket, expected completion includes the work ahead and its own cooking time.',
      },
      {
        label: 'Schedule',
        detail:
          'Move Tea ahead before the non-preemptive pan starts. Tea finishes at 1 and Picnic at 7.',
      },
      {
        label: 'Check slack',
        detail:
          'A new guest can still arrive too late for this pan. Check remaining time before promising a hot meal.',
      },
    ],
    source: [
      'Liu and Layland · scheduling models',
      'https://www.cs.ru.nl/~hooman/DES/liu-layland.pdf',
    ],
  },
  rounds: {
    name: 'The Deficit Coin Carousel',
    rank: 'Advanced',
    topic: 'Deficit round robin and head-of-line blocking',
    reward: 'Two-Coin Ladle',
    story:
      'Turn the carousel between two tenants. Save unused coins for a large head tray and follow what happens to the little tray stuck behind it.',
    example:
      'A1 needs eight work units. Its queue earns two deficit coins per visit. Queue B serves four one-unit bentos before A1 builds enough credit. A2 still waits behind A1.',
    stages: [
      {
        label: 'Visit',
        detail:
          'Add the active tenant’s quantum to its retained deficit. The carousel meters work units.',
      },
      {
        label: 'Serve a head',
        detail:
          'While the ready head fits, subtract its cost and serve it. Jobs within a tenant stay in arrival order.',
      },
      {
        label: 'Carry or reset',
        detail:
          'Retain unused credit while that tenant stays backlogged. Reset its deficit when its ready queue drains.',
      },
    ],
    source: [
      'Shreedhar and Varghese · Deficit Round Robin',
      'https://web.stanford.edu/class/ee384x/EE384X/papers/DRR.pdf',
    ],
  },
  tea: {
    name: 'The Retry Tea Clock',
    rank: 'Advanced',
    topic: 'Retry-After, jitter and retry budgets',
    reward: 'Jitter Tea Timer',
    story:
      'The tea kettle sends a temporary busy receipt. Set the next dispatch time, count the remaining attempts, and file the duplicate receipt.',
    example:
      'At 10.0 seconds, the response asks for 3 seconds of delay, local backoff is 1, and the jitter card is 0.2. The next allowed dispatch is 13.2. A second card takes it to 15.6.',
    stages: [
      {
        label: 'Respect delay',
        detail:
          'This local policy uses the larger of the server delay and local backoff, then adds its nonnegative jitter card.',
      },
      {
        label: 'Check budget',
        detail:
          'Schedule only if a retry remains and the proposed start fits the caller’s dispatch deadline.',
      },
      {
        label: 'Deduplicate',
        detail:
          'Tie retry scheduling to the failed attempt receipt. Receiving the same receipt twice must not schedule two fresh attempts.',
      },
    ],
    source: [
      'RFC 9110 · Retry-After',
      'https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3',
    ],
  },
  rush: {
    name: 'The Red Panda Lunch Rush',
    rank: 'Expert',
    topic: 'Multi-tenant admission and serving',
    reward: 'Sakura Bento Recipe Card',
    story:
      'The red panda chef has taken over the conveyor. Compare two lunch services, then turn the belt, lift eligible trays and settle every receipt before closing.',
    example:
      'On the six-ticket training shift, global FIFO makes all four B guests late. Deficit round robin lets all four catch their trains but moves A2’s completion from 9 to 13, past its deadline of 10.',
    stages: [
      {
        label: 'Replay the rush',
        detail:
          'Run both policies on exactly the same arrivals and work. Read each guest’s completion time and deadline.',
      },
      {
        label: 'Operate the kitchen',
        detail:
          'Rotate an eligible ticket to the tongs, check three local ledgers and both heat lamps, then start cooking.',
      },
      {
        label: 'Settle the shift',
        detail:
          'Reconcile reserved versus actual output. Process one busy attempt with a bounded retry and close only after each guest has a terminal receipt.',
      },
    ],
    source: [
      'AWS Builders’ Library · timeouts and retries',
      'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/',
    ],
  },
};

;
const VectorBook = {
  metric: {
    name: 'The Moon Ruler',
    rank: 'Beginner',
    topic: 'Exact search, metrics and normalization',
    reward: 'Moonstone Ruler',
    story:
      'An embedding turns a note into a list of numbers. The same model turns a question into another list. Our garden uses just two numbers so you can see each note as a firefly and the question as a moon.',
    example:
      'At q=(0,0), N=(0.1,0) gives squared distance 0.01. C=(1,0) gives 1. For a separate query (1,0), a long vector can win on dot product even when a shorter vector points exactly toward the query.',
    harness:
      'A memory store needs one embedding version, a metric and a tie rule. An exact scan of the permitted snapshot gives an oracle for evaluating approximate results.',
    stages: [
      {
        label: 'Measure',
        detail:
          'Square both coordinate differences and add them. The square root would preserve the same ordering.',
      },
      {
        label: 'Thread',
        detail:
          'Sort the five lanterns by ascending squared distance. Break ties by ID in this garden.',
      },
      {
        label: 'Change metric',
        detail:
          'For raw dot product, (3,4) beats (0.8,0). Normalize both vectors and the second wins on cosine.',
      },
    ],
    source: [
      'Faiss · metrics and distances',
      'https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances',
    ],
  },
  cells: {
    name: 'The Paper Screen Garden',
    rank: 'Intermediate',
    topic: 'Inverted-file cells and probe budgets',
    reward: 'Twin Screen Fan',
    story:
      'Michi can lift one paper screen before the lantern fades. A second lantern lets her search across the boundary.',
    example:
      'The query is at −0.10. The nearer centroid is L at −1. L holds P at −0.80, distance squared 0.49. R holds X at +0.01, just 0.0121 from the query in squared units.',
    harness:
      'In an IVFFlat memory index, the query probes nearby coarse lists. Full-precision distances inside the chosen lists cannot recover a record kept in an unopened list.',
    stages: [
      {
        label: 'Assign',
        detail: 'Place every record behind its nearest supplied centroid.',
      },
      {
        label: 'Probe',
        detail: 'Rank both centroids for this query. One lantern opens L. Two open L and R.',
      },
      {
        label: 'Compare',
        detail:
          'Scanning both full-precision lists reveals X. A compressed index would also have code approximation to consider.',
      },
    ],
    source: [
      'Faiss · inverted files and nprobe',
      'https://github.com/facebookresearch/faiss/wiki/Faiss-indexes',
    ],
  },
  bridge: {
    name: 'The Firefly Footbridges',
    rank: 'Intermediate',
    topic: 'HNSW layer search and retained candidates',
    reward: 'Three-Wick Lantern',
    story:
      'Lantern hooks stretch across the wisteria terraces. Carry a small bowl, then a larger one, and follow the search frontier.',
    example:
      'At E the search inspects A at distance squared 4 and B at 9. With width one, A stays and B drops. With width three, B later opens the only bridge to N at 0.01.',
    harness:
      'Real HNSW descends upper layers before searching the base layer. This hand-linked map isolates the paper’s SEARCH-LAYER routine. The search width ef bounds the retained best set. The frontier holds admitted nodes waiting to be expanded. Its entries can outlive their place in the best set.',
    stages: [
      {
        label: 'Enter',
        detail: 'Start at E with a candidate frontier, a bounded best set and a visited set.',
      },
      {
        label: 'Expand',
        detail:
          'Pop the nearest frontier entry. Consider unseen neighbors and retain competitive candidates.',
      },
      {
        label: 'Finish',
        detail:
          'Stop when the nearest frontier entry is farther than the worst retained item, or when the frontier empties.',
      },
    ],
    source: ['Malkov and Yashunin · HNSW', 'https://arxiv.org/abs/1603.09320'],
  },
  tray: {
    name: 'The Candidate Tea Balcony',
    rank: 'Advanced',
    topic: 'Candidate recall and reranker reach',
    reward: 'Porcelain Candidate Tray',
    story:
      'Koko pours tea only for fireflies that actually made it through the gate. Stamp the candidate tray before changing the serving order.',
    example:
      'The narrow bowl contains C. A reranker cannot select N from that bowl. The wide bowl contains N, C and A. A second scorer can put C ahead of N even when the nearest neighbor was retrieved.',
    harness:
      'Log both the candidate IDs reaching the reranker and the final IDs supplied to the agent. For this one-query drill, the frozen geometric oracle contains only N.',
    stages: [
      {
        label: 'Lock IDs',
        detail: 'Freeze the candidate set returned by the first stage.',
      },
      {
        label: 'Score',
        detail:
          'Apply the second-stage scores to those IDs alone. The scoring objective can differ from squared distance.',
      },
      {
        label: 'Audit',
        detail: 'Measure candidate coverage of N and final top-one coverage of N separately.',
      },
    ],
    source: [
      'Faiss · similarity search systems',
      'https://engineering.fb.com/2017/03/29/data-infrastructure/faiss-a-library-for-efficient-similarity-search/',
    ],
  },
  clock: {
    name: 'The Revision Lantern',
    rank: 'Advanced',
    topic: 'Filtered retrieval and memory freshness',
    reward: 'Revision Bell',
    story:
      'A red guest pass and a slow index clock have arrived together. Find the eligible firefly, then check whether its memory still exists.',
    example:
      'The global nearest firefly N is blue. Removing blue after top-one leaves an empty tray. C is the exact nearest red firefly. A separate hit for m17 revision 7 can still be stale when the store already holds revision 8.',
    harness:
      'Apply authorization to the retrieval scope and recheck at the canonical store. A revision mismatch can trigger a scoped recent-write lookup. A tombstone closes the record.',
    stages: [
      {
        label: 'Scope',
        detail:
          'Build the exact red oracle from eligible points. Compare it with filtering a global result.',
      },
      {
        label: 'Fetch',
        detail: 'Use tenant, stable memory ID, embedding version and revision to validate the hit.',
      },
      {
        label: 'Resolve',
        detail:
          'Use the current permitted record for a confirmed update. With a tombstone, suppress the result.',
      },
    ],
    source: [
      'Weaviate · asynchronous vector indexing',
      'https://docs.weaviate.io/weaviate/concepts/vector-index',
    ],
  },
  atlas: {
    name: 'The Eclipse Cartographer',
    rank: 'Expert',
    topic: 'Auditing an approximate agent-memory pipeline',
    reward: 'Wisteria Firefly Atlas',
    story:
      'The atlas moth has folded three moon seals around the garden. Walk the terraces with Michi. A seal opens only when the lanterns tell the whole search story.',
    example:
      'With ef=1 the nearest returned ID is C. At ef=3, visiting a farther bridge B uncovers N. Under the red filter, C becomes the correct geometric target. At the archive, the same ID must still name an authorized, current memory.',
    harness:
      'A memory tool can return candidate receipts, ranked IDs and a checked source revision alongside its answer. The audit exposes a retrieval miss separately from a reranking mistake or a stale index hit.',
    stages: [
      {
        label: 'Open screens',
        detail: 'Visit the two coarse gates and compare a one-list and two-list search.',
      },
      {
        label: 'Cross bridges',
        detail: 'Use the search frontier on each map and carry only admitted IDs to the reranker.',
      },
      {
        label: 'Ring the bell',
        detail:
          'Set the filter scope and resolve the canonical update or deletion. Seal the reproducible atlas.',
      },
    ],
    source: [
      'Microsoft Research · ANN systems at scale',
      'https://www.microsoft.com/en-us/research/video/research-talk-approximate-nearest-neighbor-search-systems-at-scale/',
    ],
  },
};

;
const KiteBook = {
  bench: {
    name: 'The Kite Tailor’s Bench',
    rank: 'Beginner',
    topic: 'A fixed program, metric and data split',
    reward: 'Wind Gauge',
    story:
      'A prompt is the instruction a harness sends to a model. Michi’s first prompt tells a kite how to act on a weather report. Help Koko decide how to score its choices before it flies.',
    example:
      'A report gives gust 8, rain yes and storm yes. The seed kite looks only at gust, so it says LAUNCH. The fixed label says HOLD. That gate earns zero.',
    harness:
      'For a prompt experiment, keep the task model, adapter, decoding settings, input fields, metric and data partitions fixed. Here a local interpreter generates the decisions. One exact action match earns one point.',
    stages: [
      {
        label: 'Declare',
        detail: 'Read gust, rain and storm. Return one of HOLD, REEF or LAUNCH.',
      },
      {
        label: 'Separate',
        detail:
          'Demonstrations go in the prompt. Development reports guide changes. The championship stays closed during selection.',
      },
      {
        label: 'Score',
        detail:
          'Compare the seed kite’s action with each fixed development label. Keep every outcome beside its report.',
      },
    ],
    source: ['DSPy · programs and compilation', 'https://arxiv.org/abs/2310.03714'],
  },
  ribbons: {
    name: 'The Demonstration Ribbon Loom',
    rank: 'Beginner',
    topic: 'Few-shot demonstrations and shortcut rules',
    reward: 'Two-Tail Ribbon',
    story:
      'Koko has a wet-weather ribbon and a look-alike. Tie them to the same instruction spar and watch what the classroom kite learns.',
    example:
      'Example D1 pairs rain and storm with HOLD. Its alone-trained kite holds even in harmless rain. D2 shows rain without a storm and a LAUNCH label. Together the examples distinguish storm from rain in this simulator.',
    harness:
      'When choosing a few-shot prompt, vary the demonstrations and rerun exactly the same inputs. Real language models can infer different rules from the same examples. The ribbon loom uses a declared deterministic interpretation.',
    stages: [
      {
        label: 'Tie D1',
        detail:
          'D1 has gust 12, rain yes, storm yes and label HOLD. Rain and storm occur together.',
      },
      {
        label: 'Test contrast',
        detail:
          'At v2 it rains without a storm. A rain shortcut holds the kite, but the correct action is LAUNCH.',
      },
      {
        label: 'Tie D2',
        detail:
          'D2 supplies a rainy, storm-free LAUNCH example. The paired classroom kite now uses storm before the gust threshold.',
      },
    ],
    source: ['DSPy · MIPROv2 demonstrations', 'https://dspy.ai/current/api/optimizers/MIPROv2/'],
  },
  tunnel: {
    name: 'The Minibatch Gust Tunnel',
    rank: 'Intermediate',
    topic: 'Minibatch screening and full validation',
    reward: 'Tunnel Ticket',
    story:
      'Two kites race through a short wind tunnel. The fox wants to award the cup right away. Run the missing weather before signing his scorecard.',
    example:
      'On v1 and v4, K1 scores 2/2 and K0 scores 1/2. Across all four development gates both score 2/4. K1’s rainy shortcut loses v2 and misses the dry storm at v3.',
    harness:
      'A small batch can screen candidates cheaply. Adaptive decisions based on those scores can overstate their advantage. Promote a promising candidate, then compare the same full development set before selecting.',
    stages: [
      {
        label: 'Screen',
        detail: 'Run both kites on the same two reports v1 and v4.',
      },
      {
        label: 'Promote',
        detail: 'K1 earns another trial. Each task-model execution costs one simulated rollout.',
      },
      {
        label: 'Validate',
        detail:
          'Run all four development reports. Compare per-example wins and losses as well as the total.',
      },
    ],
    source: ['MIPRO · original optimization paper', 'https://arxiv.org/abs/2406.11695'],
  },
  workshop: {
    name: 'The Instruction-Spar Workshop',
    rank: 'Advanced',
    topic: 'Joint instruction and demonstration search',
    reward: 'Bamboo Instruction Spar',
    story:
      'The kitsune opens the tuning wall. Clip an instruction spar and a ribbon set together, then decide which combination gets the remaining trial.',
    example:
      'K0 and K2 share the same seed instruction. K0 carries no demos and scores 2/4. K2 carries D1 and D2 and scores 4/4. K3 reaches 4/4 through an explicit instruction and zero demos.',
    harness:
      'DSPy MIPROv2 bootstraps demonstrations, proposes instructions and uses Bayesian optimization to search combinations. Our small workshop lets you inspect a finite set of authored candidates and count its calls directly.',
    stages: [
      {
        label: 'Propose',
        detail: 'Identify the instruction and demonstrations in each candidate.',
      },
      {
        label: 'Trial',
        detail:
          'Spend the two-report screening budget and a four-report development pass on each promoted candidate.',
      },
      {
        label: 'Select',
        detail:
          'Choose using witnessed full-development results. Keep proposer calls separate from the task calls they induce.',
      },
    ],
    source: ['DSPy · MIPROv2', 'https://dspy.ai/current/api/optimizers/MIPROv2/'],
  },
  roost: {
    name: 'The Reflection Roost',
    rank: 'Advanced',
    topic: 'Trace feedback and complementary candidates',
    reward: 'Fox Feather Quill',
    story:
      'Two knotted tails share a score, but their knots are in different places. Unroll the failing traces and use both to mend the next instruction.',
    example:
      'K0 gets v2 right. K1 gets v1 right. Their full averages tie. On v2 the rain shortcut fires in a harmless shower. On v3 the fallback launches during a dry storm. The two traces suggest a storm-first rule.',
    harness:
      'GEPA uses execution traces and natural-language feedback to propose prompt mutations, with instance-level coverage helping preserve complementary candidates. Here you assemble one fixed mutation from two observed mistakes.',
    stages: [
      {
        label: 'Keep evidence',
        detail:
          'Record who succeeded on each report. The same average can hide different successes.',
      },
      {
        label: 'Reflect',
        detail: 'Find what fired on the wet, safe v2 and what failed to fire on the dry storm v3.',
      },
      {
        label: 'Mutate',
        detail:
          'Write the storm check before the gust check. Rerun the resulting program under the same metric.',
      },
    ],
    source: ['GEPA · reflective prompt evolution', 'https://arxiv.org/abs/2507.19457'],
  },
  derby: {
    name: 'The Moon-Gate Kite Derby',
    rank: 'Expert',
    topic: 'Budgeted optimization and a frozen held-out test',
    reward: 'Champion’s Washi Kite',
    story:
      'The kite-master fox guards three paper seals above the cliff. Tune a real instruction-and-demo loadout, read the wind, and carry its decisions through the championship gates.',
    example:
      'A full branch uses 16 development rollouts and two proposal or reflection calls. The chosen champion then flies three separate test reports. Rewinding a missed physical gate reuses its recorded model decision.',
    harness:
      'A trustworthy harness keeps the optimizer’s data and receipts apart from the held-out evaluation. Publish the selected artifact, development choices, test outcomes and cost ledger together. This course simulates call counts locally.',
    stages: [
      {
        label: 'Tune',
        detail: 'Fly a seed, follow a tempting short trial, and examine the full development tie.',
      },
      {
        label: 'Improve',
        detail:
          'Use contrasting demonstrations or trace feedback. Keep one call ledger for the entire branch.',
      },
      {
        label: 'Seal and fly',
        detail:
          'Lock one champion before opening the final weather. Fly its three decisions and save the artifact and replay.',
      },
    ],
    source: ['GEPA · authors’ implementation', 'https://github.com/gepa-ai/gepa'],
  },
};

;
const KoiBook = {
  ripple: {
    name: 'The porcelain shallows',
    rank: 'Beginner',
    topic: 'Incremental UTF-8 decoding and SSE framing',
    foe: 'Crackle Slime',
    sprite: 'slime',
    relic: 'Koi-scale charm',
    story:
      'The glaze is still wet! A jelly has swallowed the koi painted on Koko’s festival bowl. Trace the three numbered shards from left to right and put them through one brush.',
    example:
      '鯉 is one character. Its UTF-8 bytes arrive as E9, AF and 89. A decoder that remembers the unfinished character can paint 鯉 when the third byte arrives.',
    stages: [
      ['Catch', 'The wire can break a character anywhere. E9 arrives alone.'],
      ['Carry', 'Keep E9 and AF inside the same streaming decoder.'],
      ['Paint', '89 finishes 鯉. Two data lines and a blank line deliver the Moon bowl event.'],
    ],
    source: [
      'WHATWG · event streams',
      'https://html.spec.whatwg.org/multipage/server-sent-events.html#event-stream-interpretation',
    ],
  },
  tails: {
    name: 'The twin-tail wheel',
    rank: 'Intermediate',
    topic: 'Interleaved function arguments and call identity',
    foe: 'Ribbon Nekomata',
    sprite: 'nekomata',
    relic: 'Twin-spool sash',
    story:
      'A two-tailed cat has tangled the sign maker’s scroll with the lamp maker’s. Read each shard’s item ID and catch it on the matching wheel before sealing the pottery.',
    example:
      'The shard “am” belongs to fc_9. Appending it to fc_7 would paint a lamp color on the bowl. The two buffers can grow in alternating turns.',
    stages: [
      [
        'Open',
        'Keep a pot for each item in this response. fc_7 paints a sign and fc_9 colors a lamp.',
      ],
      [
        'Route',
        'Use item_id on each argument delta to find its pot. Check output_index against its start event.',
      ],
      [
        'Seal',
        'Compare the finished strings to each authoritative arguments.done event and validate each tool’s input.',
      ],
    ],
    source: [
      'OpenAI · streaming function calls',
      'https://developers.openai.com/api/docs/guides/function-calling#streaming',
    ],
  },
  kiln: {
    name: 'The broken-rim kiln',
    rank: 'Advanced',
    topic: 'Cancellation, late events and fresh attempts',
    foe: 'Cinder Tanuki',
    sprite: 'tanuki',
    relic: 'Ember bell',
    story:
      'The kiln is cooling and its maker has cancelled the order. Ring the stop bell, catch a late shard in the ash tray, and relight the kiln with a clean pot.',
    example:
      'Attempt dusk receives {"text":" and is cancelled. A later roof tile contains 鯉. Mixing it into a new attempt would let an abandoned order write into the next guest’s bowl.',
    stages: [
      ['Cancel', 'Close dusk locally. Its one unfinished call has no complete inputs.'],
      ['Quarantine', 'A late delta still names the old response. Leave the new wheel untouched.'],
      [
        'Retry',
        'Start dawn with new buffers. The town fixture reuses item numbers to show why attempt scope matters.',
      ],
    ],
    source: [
      'OpenAI · streaming responses',
      'https://developers.openai.com/api/docs/guides/streaming-responses',
    ],
  },
  dragon: {
    name: 'The echo-dragon vault',
    rank: 'Expert',
    topic: 'Response completion, result linkage and idempotent effects',
    foe: 'Moon-Glaze Dragon',
    sprite: 'dragon',
    relic: 'Golden koi bowl',
    story:
      'The dragon copies every kiln slip. Read the seals, light the festival lantern, and answer its echo with the receipt for the same lamp.',
    example:
      'Item fc_9 carries the lamp’s argument fragments. Return its result to call_gold. Even if another attempt has a fresh provider call ID, the festival still ordered this particular lamp once.',
    stages: [
      [
        'Reconcile',
        'An arguments seal ends one buffer. A final item and successful response let this classroom harness release the validated order.',
      ],
      [
        'Deliver',
        'The local result goes back with call_id call_gold. fc_9 was its streaming item ID.',
      ],
      [
        'Remember',
        'Record the festival lamp job and its slip together. A retry can return that slip without lighting the lamp again.',
      ],
    ],
    source: [
      'OpenAI · function call outputs',
      'https://developers.openai.com/api/docs/guides/function-calling',
    ],
  },
};
if (typeof module !== 'undefined' && module.exports) module.exports = KoiBook;

;
const LakeBook = {
  reeds: {
    name: 'The Reed Lantern Dock',
    rank: 'Beginner',
    topic: 'Streaming previews and the tool release boundary',
    foe: 'Reed Minnow',
    reward: 'Reed-scale pin',
    waves: ['first', 'single'],
    example:
      'Koko sees {"color":"am on the brush. The word could still change. When both the tool and its enclosing message finish successfully, one validated amber lamp can be released.',
    stages: [
      [
        'Read',
        'Follow one lamp request through the mirror. The trace is paused at the last visible event.',
      ],
      [
        'Carry',
        'A partial argument is enough to sketch the lamp for a preview. Keep the tool in the harness.',
      ],
      [
        'Fire',
        'When the fixture closes successfully, match the tool result to its original call and light the lamp.',
      ],
    ],
  },
  bells: {
    name: 'The Bellmaker’s Reflection',
    rank: 'Intermediate',
    topic: 'Block completion, message termination and truncation',
    foe: 'Bellfin',
    reward: 'Porcelain bell',
    waves: ['sealed', 'short', 'single'],
    example:
      'The kiln has parsed mint at content_block_stop. The message is still open. A different attempt ends at its output limit and releases zero tools in the town’s policy.',
    stages: [
      [
        'Seal a pot',
        'Validate the complete arguments at block end. The run can still change state.',
      ],
      [
        'Read the reason',
        'Anthropic max_tokens or Pi length identifies a turn cut short at its output limit.',
      ],
      [
        'Take the receipt',
        'Only a successful tool turn with reconciled calls reaches the Fire dock in this harness.',
      ],
    ],
  },
  twins: {
    name: 'The Twin-Tail Causeway',
    rank: 'Advanced',
    topic: 'Provider block indexes and tool-result identity',
    foe: 'Two-Tail Carp',
    reward: 'Twin-moon brooch',
    waves: ['braid', 'pairSign', 'pairLamp'],
    example:
      'The sign and the lamp use different blocks. Pi’s contentIndex routes a changing preview. At return time the lamp answer carries toolCallId in Pi or tool_use_id in Anthropic.',
    stages: [
      [
        'Bind',
        'Write each argument shard into the buffer for its block index. Pi can interleave block updates.',
      ],
      ['Validate', 'Compare the two resulting orders. The sign has text. The lamp has a color.'],
      [
        'Address',
        'Pick the provider return address for the requested order. The block index and the other tool’s ID each lead elsewhere.',
      ],
    ],
  },
  eclipse: {
    name: 'The Eclipse Torii',
    rank: 'Expert',
    topic: 'Invalid inputs, late events and cross-attempt effect receipts',
    foe: 'Moon-Mirror Carp',
    reward: 'Moonlit ferry seal',
    waves: ['invalid', 'late', 'retry', 'echo'],
    example:
      'Michi shelves a bad glaze and catches a late tile from a cancelled turn. Two later calls request the same festival lamp with different IDs. Both replies carry the same local slip, and one lamp lights.',
    stages: [
      ['Shelve', 'Keep an invalid order and a cancelled attempt away from the working kiln.'],
      [
        'Retry',
        'Begin a fresh attempt, validate the complete lamp call and record the stable festival order.',
      ],
      [
        'Answer the echo',
        'Match the second call’s own result address. Reuse the town receipt for the same order and arguments.',
      ],
    ],
  },
};
if (typeof module !== 'undefined' && module.exports) module.exports = LakeBook;

;
const TownTrail = (() => {
  const ranks = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
  function collect(quests) {
    const entries = [];
    const raw = (k) => {
      try {
        return JSON.parse(localStorage.getItem(k));
      } catch {
        return null;
      }
    };
    const has = (xs, k) => Array.isArray(xs) && xs.includes(k);
    const add = (title, topic, area, level, tags, url, done) =>
      entries.push({ title, topic, area, level, tags, url, done });
    add('注意力灯塔 · Attention', '位置编码、QKV、单头与多头、自注意力、交叉注意力及 KV Cache', '推理岛', 0,
      ['Serving'], 'attention.html', () => {
        const passed = raw('miko.lamp.attention.v1');
        return Array.isArray(passed) && Array.from({length:13}, (_,i) => i+1).every(i => passed.includes(i));
      });
    const district = ['Foundations', 'Harnesses', 'Memory', 'Harnesses', 'Evaluation', 'Serving'];
    quests.forEach((q) =>
      add(
        q.title,
        q.concept,
        'Island quests',
        [0, 0, 1, 1, 2, 3][q.district],
        [district[q.district]],
        'index.html#play/' + q.id,
        () => has(raw('miko.learning-town.v1')?.done, q.id),
      ),
    );
    add(
      'Lantern Festival',
      'Run a busy inference queue and recover a booking.',
      'Island quests',
      3,
      ['Serving', 'Evaluation'],
      'index.html#play/festival',
      () => has(raw('miko.learning-town.v1')?.done, 'festival'),
    );
    HarborMissions.forEach((m) =>
      add(
        m.title,
        m.topic,
        'Harbor Dispatch',
        ranks.indexOf(m.rank),
        ['Harnesses'],
        'harbor.html#sail/' + m.id,
        () => has(raw('miko.harbor.passport.v1')?.stamps, m.id),
      ),
    );
    for (const [id, p] of Object.entries(Playhouse.rooms)) {
      const i = Playhouse.order.indexOf(id);
      add(
        p.title,
        p.topic,
        'Plaza playrooms',
        i,
        [['Foundations', 'Memory', 'Harnesses'][i]],
        'playhouse.html#' + id,
        () => Number(raw('miko-playhouse-v1')?.counts?.[id]) > 0,
      );
    }
    add('Moonclock Mail Train', 'Measure arrivals, queue delay and coordinated omission.',
      'Moonlight Midway', 2, ['Serving', 'Evaluation'], 'midway.html#moonclock',
      () => raw('miko-moonclock-v1/watch') === true);
    Object.entries(MidwayBooks.booths).forEach(([id, b]) =>
      b.lessons.forEach((l, i) => {
        const k = id + '/' + (i + 1),
          base = { pond: 0, theater: 0, bells: 1, rail: 1 }[id];
        add(
          l.title,
          b.topic + ' · ' + l.goal,
          'Moonlight Midway',
          Math.min(3, base + i),
          [{ pond: 'Memory', theater: 'Harnesses', bells: 'Evaluation', rail: 'Serving' }[id]],
          'midway.html#' + k,
          () => has(raw('miko-midway-1')?.tickets, k),
        );
      }),
    );
    Object.entries(DreamBook.rooms).forEach(([id, b]) =>
      b.lessons.forEach((l, i) => {
        const k = id + '/' + (i + 1);
        add(
          l.name,
          b.topic + ' · ' + l.goal,
          'Moonseed Conservatory',
          Math.min(3, (id === 'loom' ? 1 : 2) + i),
          id === 'suitcase' ? ['Memory', 'Harnesses'] : ['Memory'],
          'dream.html#' + k,
          () => raw('miko-conservatory-1/done/' + k) === true,
        );
      }),
    );
    SignalBook.slips.forEach((m) =>
      add(
        m.title,
        m.topic,
        'Canal Signal House',
        ranks.indexOf(m.level),
        ['Protocols', 'Harnesses'],
        'signal.html#' + m.id,
        () => raw('miko-signal-1/' + m.id + '/badge') === true,
      ),
    );
    for (const [id, trial] of Object.entries(TrialBook)) {
      add(
        trial.name,
        trial.topic + ' · ' + trial.goal,
        'Lantern Trials',
        ranks.indexOf(trial.rank),
        id === 'verify' ? ['Planning', 'Evaluation'] : ['Planning'],
        'trials.html#' + id + '/1',
        () => raw('miko-lantern-trials-1/seal/' + id) === true,
      );
    }
    for (const [id, bench] of Object.entries(MakerBook)) {
      add(
        bench.title,
        bench.topic,
        'Cat Circuit Workshop',
        ranks.indexOf(bench.rank),
        ['Harnesses'],
        'maker.html#' + id,
        () => raw('miko-maker-v1/seal/' + id) === true,
      );
    }
    for (const [id, shift] of Object.entries(StackBook)) {
      const cases = { find: StackCases, fuse: StackRibbons, judge: StackJudgments }[id];
      cases.forEach((c, i) => {
        const key = id + '/' + (i + 1);
        add(
          c.name,
          shift.topic + ' · ' + shift.name,
          'The Hidden Stacks',
          ranks.indexOf(shift.rank),
          id === 'judge' ? ['Memory', 'Evaluation'] : ['Memory'],
          'stacks.html#' + key,
          () => raw('miko-stacks-v1/done/' + key) === true,
        );
      });
    }
    for (const [id, outing] of Object.entries(OrchardBook)) {
      add(
        outing.name,
        outing.topic,
        'Swarm Orchard',
        ranks.indexOf(outing.rank),
        id === 'board' ? ['Harnesses', 'Evaluation'] : ['Harnesses'],
        'orchard.html#' + id,
        () => raw('miko-orchard-v1/badge/' + id) === true,
      );
    }
    for (const [id, shift] of Object.entries(OvenBook)) {
      add(
        shift.name,
        shift.topic,
        'Speculation Oven',
        ranks.indexOf(shift.rank),
        ['Serving'],
        'oven.html#' + id,
        () => raw('miko-oven-v1/badge/' + id) === true,
      );
    }
    for (const [id, desk] of Object.entries(ArchiveBook)) {
      add(
        desk.name,
        desk.topic,
        'Lantern Archive',
        ranks.indexOf(desk.rank),
        ['Memory', 'Evaluation'],
        'archive.html#' + id,
        () => raw('miko-archive-v1/badge/' + id) === true,
      );
    }
    for (const [id, desk] of Object.entries(TicketBook)) {
      add(
        desk.name,
        desk.topic,
        'Firefly Ticket Office',
        ranks.indexOf(desk.rank),
        ['Evaluation', 'Harnesses'],
        'ticket.html#' + id,
        () => raw('miko-ticket-v1/badge/' + id) === true,
      );
    }
    for (const [id, desk] of Object.entries(CostumeBook)) {
      add(
        desk.name,
        desk.topic,
        'Costume Workshop',
        ranks.indexOf(desk.rank),
        ['Harnesses'],
        'costume.html#' + id,
        () => raw('miko-costume-v1/badge/' + id) === true,
      );
    }

    for (const [id, lesson] of Object.entries(TramBook.games)) {
      add(
        lesson.name,
        lesson.topic,
        'Catmint Tram',
        ranks.indexOf(lesson.rank),
        ['Serving', 'Evaluation'],
        'tram.html#' + id,
        () => raw('miko-tram-v1/badge/' + id) === true,
      );
    }
    for (const [id, lesson] of Object.entries(TraceBook)) {
      add(
        lesson.name,
        lesson.topic,
        'Firefly Trace Observatory',
        ranks.indexOf(lesson.rank),
        ['Evaluation', 'Harnesses'],
        'observatory.html#' + id,
        () => raw('miko-trace-v1/badge/' + id) === true,
      );
    }
    for (const [id, desk] of Object.entries(CafeBook)) {
      add(
        desk.name,
        desk.topic,
        'Mochi Cache Café',
        ranks.indexOf(desk.rank),
        ['Serving'],
        'cafe.html#' + id,
        () => raw('miko-cafe-v1/badge/' + id) === true,
      );
    }
    for (const [id, booth] of Object.entries(CinemaBook)) {
      add(
        booth.name,
        booth.topic,
        'Rewind Ribbon Cinema',
        ranks.indexOf(booth.rank),
        ['Harnesses', 'Memory'],
        'cinema.html#' + id,
        () => raw('miko-cinema-v1/badge/' + id) === true,
      );
    }
    for (const [id, station] of Object.entries(JellyBook)) {
      add(station.name, station.topic, 'Jelly Key Factory', ranks.indexOf(station.rank),
        ['Harnesses', 'Serving'], 'jelly.html#' + id,
        () => raw('miko-jelly-v1/badge/' + id) === true);
    }
    for (const [id, outing] of Object.entries(PicnicBook)) {
      add(outing.name, outing.topic, 'Lantern Picnic', ranks.indexOf(outing.rank),
        id === 'bell' ? ['Memory', 'Planning'] : ['Memory', 'Harnesses'], 'picnic.html#' + id,
        () => raw('miko-picnic-v1/badge/' + id) === true);
    }
    for (const [id, shift] of Object.entries(RadioBook)) {
      add(shift.name, shift.topic, 'Purrwave Radio', ranks.indexOf(shift.rank),
        ['Harnesses', 'Serving'], 'radio.html#' + id,
        () => raw('miko-radio-v1/badge/' + id) === true);
    }
    for (const [id, bed] of Object.entries(RewardBook)) {
      add(bed.name, bed.topic, 'Reward Garden', ranks.indexOf(bed.rank),
        ['Evaluation', 'Harnesses'], 'reward.html#' + id,
        () => raw('miko-reward-v1/badge/' + id) === true);
    }
    for (const [id, room] of Object.entries(LighthouseBook)) {
      add(room.name, room.topic, 'Long Scroll Lighthouse', ranks.indexOf(room.rank),
        ['Memory', 'Evaluation'], 'lighthouse.html#' + id,
        () => raw('miko-light-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(PuppetBook)) {
      add(room.name, room.topic, 'Pawprint Puppet Arcade', ranks.indexOf(room.rank),
        ['Harnesses', 'Evaluation'], 'puppet.html#' + id,
        () => raw('miko-puppet-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(MillBook)) {
      add(room.name, room.topic, 'Mosaic Mill', ranks.indexOf(room.rank),
        ['Serving', 'Foundations'], 'mill.html#' + id,
        () => raw('miko-mill-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(PrismBook)) {
      add(room.name, room.topic, 'Prism Glassworks', ranks.indexOf(room.rank),
        ['Serving', 'Evaluation'], 'prism.html#' + id,
        () => raw('miko-prism-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(FlightBook)) {
      add(room.name, room.topic, 'Firefly Flight School', ranks.indexOf(room.rank),
        ['Harnesses', 'Evaluation'], 'flight.html#' + id,
        () => raw('miko-flight-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(NewsBook)) {
      add(room.name, room.topic, 'Moonbeam Newsroom', ranks.indexOf(room.rank),
        ['Harnesses', 'Foundations'], 'newsroom.html#' + id,
        () => raw('miko-news-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(ClueBook)) {
      add(room.name, room.topic, 'Catacomb of Lost Clues', ranks.indexOf(room.rank),
        ['Memory', 'Evaluation'], 'catacomb.html#' + id,
        () => raw('miko-clue-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(PortBook)) {
      add(room.name, room.topic, 'Cloudberry Balloon Port', ranks.indexOf(room.rank),
        ['Serving', 'Foundations'], 'port.html#' + id,
        () => raw('miko-port-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(LanternBook)) {
      add(room.name, room.topic, 'Lucky Lantern Arcade', ranks.indexOf(room.rank),
        ['Evaluation', 'Harnesses'], 'lantern.html#' + id,
        () => raw('miko-lantern-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(BazaarBook)) {
      add(room.name, room.topic, 'Tanuki Tool Bazaar', ranks.indexOf(room.rank),
        ['Harnesses', 'Foundations'], 'bazaar.html#' + id,
        () => raw('miko-bazaar-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(OnsenBook)) {
      add(room.name, room.topic, 'Patchwork Onsen', ranks.indexOf(room.rank),
        ['Harnesses', 'Evaluation'], 'onsen.html#' + id,
        () => raw('miko-onsen-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(PostBook)) {
      add(room.name, room.topic, 'Twin Moon Post Office', ranks.indexOf(room.rank),
        ['Memory', 'Protocols'], 'post.html#' + id,
        () => raw('miko-post-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(DomeBook)) {
      add(room.name, room.topic, 'Starbell Telescope Dome', ranks.indexOf(room.rank),
        ['Planning', 'Evaluation'], 'dome.html#' + id,
        () => raw('miko-dome-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(BentoBook)) {
      add(room.name, room.topic, 'Sakura Bento Conveyor', ranks.indexOf(room.rank),
        ['Serving', 'Harnesses'], 'bento.html#' + id,
        () => raw('miko-bento-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(VectorBook)) {
      add(room.name, room.topic, 'Firefly Vector Terraces', ranks.indexOf(room.rank),
        ['Memory', 'Evaluation'], 'vector.html#' + id,
        () => raw('miko-vector-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(KiteBook)) {
      add(room.name, room.topic, 'Kitsune Kite Derby', ranks.indexOf(room.rank),
        ['Harnesses', 'Evaluation'], 'kite.html#' + id,
        () => raw('miko-kite-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(KoiBook)) {
      add(room.name, room.topic, 'Kintsugi Koi Dungeon', ranks.indexOf(room.rank),
        ['Harnesses', 'Protocols'], 'koi.html#' + id,
        () => raw('miko-koi-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(LakeBook)) {
      add(room.name, room.topic, 'Mirror Koi Lake', ranks.indexOf(room.rank),
        ['Harnesses', 'Protocols'], 'lake.html#' + id,
        () => raw('miko-lake-v1/stamp/' + id) === true);
    }
    add('Michi’s First Agent School','Model, harness, tools, runtime and the agent loop','First Agent School',0,
      ['Foundations','Harnesses'],'school.html#first-agent',()=>raw('miko-agent-school-v1/graduated')===true);
    add('Tanuki Patch Forge', 'Budget candidate generation and verify a coding-agent patch', 'Tanuki Patch Forge', 3,
      ['Harnesses', 'Evaluation'], 'forge.html#gate', () => raw('miko-forge-v1/stamp/gate') === true);
    add('Koko’s Token Teahouse', 'Next-token prediction, training examples and live tool observations', 'Token Teahouse', 0,
      ['Foundations', 'Harnesses'], 'teahouse.html#counter', () => raw('miko-tea-v1/stamp/counter') === true);
    add('Origami Ferry', 'Chat templates, control tokens and reply boundaries', 'Origami Ferry', 1,
      ['Harnesses', 'Serving'], 'origami.html#pier', () => raw('miko-origami-v1/stamp/pier') === true);
    add('Plum Bell Clocktower', 'Worker leases, fencing tokens and idempotent tool effects', 'Plum Bell Clocktower', 2,
      ['Harnesses', 'Serving'], 'clocktower.html#bell', () => raw('miko-clocktower-v1/stamp/bell') === true);
    add('Hanami Picnic Cart', 'Compensating partially completed tool actions', 'Hanami Picnic Cart', 2,
      ['Harnesses', 'Planning'], 'hanami.html#cart', () => raw('miko-hanami-v1/stamp/cart') === true);
    add('Rain Bell Dojo', 'Learn a policy from examples and run it in an agent loop', 'Rain Bell Dojo', 0,
      ['Foundations', 'Harnesses'], 'dojo.html#mat', () => raw('miko-rain-dojo-v1/stamp/mat') === true);
    add('Orchard Lantern Trio', 'Parallel worker failures, sibling cancellation and partial results', 'Orchard Lantern Trio', 2,
      ['Harnesses', 'Planning'], 'trio.html#stage', () => raw('miko-orchard-trio-v1/stamp/stage') === true);
    add('Inkcap Spellbook Dungeon', 'Toolformer-style training-example filtering with measured token losses', 'Inkcap Spellbook Dungeon', 3,
      ['Harnesses', 'Evaluation'], 'ink.html#book', () => raw('miko-ink-dungeon-v1/stamp/book') === true);
    add('Forget-Me-Not Paper Shrine', 'Scoped forgetting, summary provenance and delayed memory writes', 'Forget-Me-Not Paper Shrine', 2,
      ['Memory', 'Harnesses'], 'shrine.html#shrine', () => raw('miko-shrine-v1/stamp/shrine') === true);
    add('Kagaribi Lantern Steps', 'Beam search, guided planning and verified dispatch', 'Kagaribi Lantern Steps', 1,
      ['Planning', 'Evaluation'], 'kagaribi.html#steps', () => raw('miko-kagaribi-v1/stamp/steps') === true);
    add('Kasuri Loom House', 'Low-rank model adaptation and shared adapter serving', 'Kasuri Loom House', 3,
      ['Serving', 'Evaluation'], 'kasuri.html#loom', () => raw('miko-kasuri-v1/stamp/loom') === true);
    add('Tebukuro Mitten Station', 'Model arguments, run context and tool observations', 'Tebukuro Mitten Station', 0,
      ['Foundations','Harnesses'], 'tebukuro.html#parlor', () => ['mittens','seal'].every(k => raw('miko.tebukuro.' + k) === true));
    add('Tebukuro Last Train', 'Per-order context and interleaved agent runs', 'Tebukuro Mitten Station', 3,
      ['Harnesses','Serving'], 'tebukuro.html#rush', () => ['clock','snow'].every(k => raw('miko.tebukuro.' + k) === true));
    add('Azukari Ribbon Hall', 'State scope, guest identity and session durability', 'Azukari Ribbon Hall', 0,
      ['Foundations','Memory'], 'azukari.html#hall', () => ['guest-rosette','bell-charm'].every(k => raw('miko.azukari.' + k) === true));
    add('Ribbon Hall Night Ledger', 'Prompt selection, indexed memory and thread checkpoints', 'Azukari Ribbon Hall', 2,
      ['Memory','Harnesses'], 'azukari.html#memory', () => ['moon-ribbon','plum-seal'].every(k => raw('miko.azukari.' + k) === true));
    add('Mawari Lantern Carousel', 'Ordered context, tool receipts and relative position', 'Mawari Lantern Carousel', 0,
      ['Foundations','Harnesses'], 'mawari.html#ride', () => ['ribbon','feather','bun','blue'].every(k => raw('miko.mawari.' + k) === true));
    add('Carousel Cache Workshop', 'Shared token prefixes, cache trimming and explicit checkpoints', 'Mawari Lantern Carousel', 3,
      ['Serving','Harnesses'], 'mawari.html#studio', () => ['ferry','checkpoint','cache-0','cache-1','cache-2'].every(k => raw('miko.mawari.' + k) === true));
    add('Suimon Firefly Locks', 'Attention, live observations and causal context', 'Suimon Firefly Locks', 0,
      ['Foundations','Serving'], 'suimon.html#locks', () => [0,1,2].every(i => raw('miko.suimon.terrace.' + i) === true));
    add('Firefly Model Observatory', 'Grouped-query attention, KV storage and suffix masks', 'Suimon Firefly Locks', 3,
      ['Serving','Evaluation'], 'suimon.html#observatory', () => raw('miko.suimon.lens') === true);
    add('Fude Festival Print House', 'Read the saved file or the open editor draft', 'Fude Festival Print House', 0,
      ['Foundations','Harnesses'], 'fude.html#press-house', () => ['collector','painter','visitor','moth','twins'].every(id => raw('miko.fude.seal.' + id) === true));
    add('Festival Editor Workshop', 'ACP request and response matching and editor-aware reads', 'Fude Festival Print House', 3,
      ['Harnesses','Evaluation'], 'fude.html#bench', () => raw('miko.fude.editor-pin') === true && ['open draft','saved edition','no editor read','after saving','editor changed'].every(name => raw('miko.fude.envelope.' + name) === true));
    add('Hajimari Lantern School', 'Build and check a model-to-tool loop', 'Hajimari Lantern School', 0,
      ['Foundations','Harnesses'], 'hajimari.html#school', () => raw('miko.hajimari.v1.floor3') === true);
    add('Moon Moth Model Studio', 'Tool-call framing, real model turns and claim verification', 'Hajimari Lantern School', 3,
      ['Harnesses','Evaluation'], 'hajimari.html#studio', () => ['ink','call','price','pin'].every(k=>raw('miko.hajimari.v1.' + k) === true));
    add('Ensoku Picnic Pass', 'Plan a trip under hard limits and rank feasible outings', 'Ensoku Picnic Pass', 0,
      ['Foundations','Planning'], 'ensoku.html#platform', () => ['picnic','express','bell'].every(id => raw('miko.ensoku.v1.' + id) === true));
    add('Tanuki Inspector’s Desk', 'Search coverage, feasibility and optimality', 'Ensoku Picnic Pass', 3,
      ['Planning','Evaluation'], 'ensoku.html#office', () => ['gap','hidden','proof'].every(id => raw('miko.ensoku.v1.' + id) === true));
    add('Sugoroku Delivery Courtyard', 'Goal-conditioned learning from recorded deliveries', 'Sugoroku Delivery Courtyard', 1,
      ['Planning','Memory'], 'sugoroku.html#yard', () => ['ink','bridge','apprentice'].every(id => raw('miko.sugoroku.v1.' + id) === true));
    add('Frog Postmaster’s Courier Dojo', 'Hindsight replay, matched training budgets and per-route evaluation', 'Sugoroku Delivery Courtyard', 3,
      ['Evaluation','Planning'], 'sugoroku.html#dojo', () => ['bakery','station'].every(id => raw('miko.sugoroku.v1.' + id) === true));
    add('Suzunari Bell Bakery', 'Successful zero counts, tool errors and bounded repairs', 'Suzunari Bell Bakery', 0,
      ['Foundations','Harnesses'], 'suzunari.html#counter', () => ['willow','rain','peach','paper','cedar','moth'].every(id => raw('miko.suzunari.v1.' + id) === true));
    add('The Night Baker’s Harness Workshop', 'Model-visible tool errors and host exceptions', 'Suzunari Bell Bakery', 2,
      ['Harnesses','Evaluation'], 'suzunari.html#workshop', () => ['smith','operator','clerk'].every(id => raw('miko.suzunari.v1.' + id) === true));
    add('Sunadokei Hourglass Dungeon', 'Human task duration, run weights and reliability targets', 'Sunadokei Hourglass Dungeon', 1,
      ['Evaluation'], 'sunadokei.html#keep', () => ['two-clocks','sample','weights','horizon'].every(id => raw('miko.sunadokei.v1.' + id) === true));
    add('Moonclock Curve Observatory', 'Task horizons, fitted probabilities and review policy', 'Sunadokei Hourglass Dungeon', 3,
      ['Evaluation','Serving'], 'sunadokei.html#observatory', () => [0,1,2].every(id => raw('miko.sunadokei.review.v1.' + id) === true));
    add('The Flour Sprite’s Three Receipts', 'Trace an observation through a tool, runtime and reply', 'Bakery Lane', 0,
      ['Foundations', 'Evaluation'], 'breakfast-order.html#crumb-case', () => raw('miko.flourSprite.v1.plum-bell') === 'source' && raw('miko.flourSprite.v1.rice-bell') === 'case' && raw('miko.flourSprite.v1.cream-bell') === 'reply');
    add('Yume Night Station', 'Sleep-time compute, reusable context and stale notes', 'Yume Night Station', 1,
      ['Memory', 'Serving'], 'yume.html#station', () => raw('miko.yume.v1.complete') === true);
    add('Kakehashi Ticket Bridge', 'Tool identity and durable recovery across model providers', 'Kakehashi Ticket Bridge', 1,
      ['Harnesses', 'Memory'], 'kakehashi.html#pair', () => ['pair-messages', 'pair-responses', 'ledger-issued', 'ledger-unissued', 'stamp-vision', 'stamp-textOnly'].every(key => raw('miko.kakehashi.v1.' + key) === 'earned'));
    add('Irodori Card Press', 'Two-stage retrieval and search budgets', 'Bakery Lane', 0,
      ['Foundations', 'Serving'], 'irodori.html#orders', () => raw('miko-irodori-complete-v1') === true);
    add('Ehon Picture Library', 'Visual document retrieval, MaxSim and evidence grounding', 'Bakery Lane', 0,
      ['Foundations', 'Evaluation'], 'ehon.html#desk', () => raw('miko-ehon-complete-v1') === true);
    add('Hoshizora Lantern Railway', 'Mixed-initiative control and checking a resumed approval', 'Bakery Lane', 0,
      ['Foundations', 'Harnesses'], 'hoshizora.html#depot', () => raw('miko-hoshizora-complete-v1') === true);
    add('Teru Teru Promise Porch', 'Prospective memory, revised intentions and delivery receipts', 'Bakery Lane', 0,
      ['Memory', 'Harnesses'], 'teruteru.html#porch', () => raw('miko-teruteru-complete-v1') === true);
    add('Katanuki Candy Counter', 'Overlapping agent tools and linearizable histories', 'Bakery Lane', 0,
      ['Harnesses', 'Evaluation'], 'katanuki.html#counter', () => raw('miko-katanuki-complete-v1') === true);
    add('Kitsunebi Promise Shrine', 'Tool safety, eventual pickup and runtime fairness', 'Bakery Lane', 0,
      ['Harnesses', 'Evaluation'], 'kitsunebi.html#shrine', () => raw('miko-kitsunebi-moon-v1') === true);
    add('Kumade Lucky Rake Fair', 'Dispatching helpers and joining their results', 'Bakery Lane', 0,
      ['Harnesses', 'Planning'], 'kumade.html#fair', () => raw('miko-kumade-moon-v1') === true);
    add('Ayatori Thread Theatre', 'Specialist calls, graph edges and swarm handoffs', 'Bakery Lane', 0,
      ['Harnesses', 'Planning'], 'ayatori.html#theatre', () => raw('miko-ayatori-moon-v1') === true);
    add('Bunko Canal Bookboats', 'Read-your-writes, monotonic reads and causal dependencies', 'Bakery Lane', 0,
      ['Memory', 'Harnesses'], 'bunko.html#canal', () => raw('miko-bunko-heron-v1') === true);
    add('Surimono Print House', 'Agent runtime cancellation and tool effects', 'Bakery Lane', 0,
      ['Harnesses', 'Tools'], 'surimono.html#press', () => raw('miko-surimono-flower-v1') === true);
    add('Komichi Bridge Couriers', 'Model predictions, real tool receipts and planning', 'Bakery Lane', 0,
      ['Planning', 'Harnesses'], 'komichi.html#crossing', () => raw('miko-komichi-moon-v1') === true);
    add('Monaka Wafer Kitchen', 'Runtime memory, stateful tools and learning a recipe model', 'Bakery Lane', 0,
      ['Harnesses', 'Memory'], 'monaka.html#kitchen', () => raw('miko-monaka-apron-v1') === true);
    add('Narabikae Ticket Windows', 'Model choices, tool dispatch and calibration', 'Bakery Lane', 0,
      ['Tools', 'Evaluation'], 'narabikae.html#station', () => raw('miko-narabikae-pass-v1') === true);
    add('Mizufusen Balloon Pool', 'Online exploration, tool routing and contingent planning', 'Willow Quarter', 1,
      ['Planning', 'Evaluation'], 'mizufusen.html#stall', () => raw('miko-mizufusen-moon-v1') === true);
    add('Sensu Fan Shop', 'Tool results for people and models, provider messages and early stopping', 'Bakery Lane', 0,
      ['Tools', 'Foundations'], 'sensu.html#shop', () => raw('miko-sensu-fan-v1') === true);
    add('Komon Sorting House', 'Active learning, committee disagreement and agent routing', 'Willow Quarter', 1,
      ['Evaluation', 'Planning'], 'komon.html#house', () => raw('miko-komon-feather-v1') === true);
    add('Hotaru Apprentice Dojo', 'Learning a policy from demonstrations', 'Bakery Lane', 0,
      ['Foundations', 'Evaluation'], 'ferry-dojo.html#school', () => raw('miko-ferry-dojo-moth-v1') === true);
    add('Hotaru Ferry School', 'Dependent tool calls, runtime evidence and handoff', 'Bakery Lane', 0,
      ['Foundations', 'Tools'], 'first-walk.html#pier', () => raw('miko-first-ferry-bell-v1') === true);
    add('Awase Mask Counter', 'Behavioral tests for agent promises, actions and recorded outcomes', 'Willow Quarter', 1,
      ['Evaluation', 'Harnesses'], 'awase.html#counter', () => raw('awase-mask-v1')?.solved?.length === 5);
    add('Nashi Pear School', 'How training examples shape a model and how a harness checks its proposal', 'Bakery Lane', 0,
      ['Foundations', 'Evaluation'], 'nashi.html#orchard', () => has(raw('nashi-school-v1')?.marks, 'grounded'));
    add('Tsubaki Sign House', 'Shared agent memory, conditional edits and Pi text tool calls', 'Willow Quarter', 1,
      ['Memory', 'Tools'], 'tsubaki.html#house', () => raw('miko-tsubaki-bell-v1') === true);
    add('Ajisai Tanuki Arcade', 'Confidence calibration, coverage, and selective routing under shift', 'Willow Quarter', 1,
      ['Evaluation', 'Harness'], 'ajisai.html#arcade', () => raw('miko-ajisai-mask-v1') === true);
    add('Suzumushi Wind-Chime Library', 'MCP resource discovery, change notifications and recovering fresh context', 'Canal Works', 2,
      ['Tools', 'Memory'], 'suzumushi.html#library', () => (raw('miko-suzumushi-post-v1')?.records?.length || 0) >= 2);
    add('Madoromi Star Slide', 'Terminal states, time limits, vector resets and learned agent policies', 'Lantern Heights', 3,
      ['Planning', 'Evaluation'], 'madoromi.html#slide', () => raw('miko-madoromi-v1')?.shows?.length === 3);
    add('Chidori Tide Bridges', 'Derived agent memory, grounded routes and repairing recursive facts', 'Willow Quarter', 1,
      ['Memory', 'Planning'], 'chidori.html#bridges', () => raw('miko-chidori-v1')?.repairs?.length === 3);
    add('Hibiki Taiko Loft', 'Checkpoint replay, memory reducers and stable event identity', 'Willow Quarter', 1,
      ['Memory', 'Harnesses'], 'hibiki.html#loft', () => raw('miko-hibiki-v1')?.shifts?.length === 4);
    add('Mizuhiki Knot House', 'Agent result joins, case identity and workflow soundness', 'Canal Works', 2,
      ['Harnesses', 'Planning'], 'mizuhiki.html#house', () => raw('miko-mizuhiki-v1')?.audits?.length === 4);
    add('Naruko Bell Forge', 'Agent handoffs, nested run checks and turn limits', 'Willow Quarter', 1,
      ['Harnesses', 'Planning'], 'naruko.html#forge', () => raw('miko-naruko-v1')?.cases?.length === 4);
    add('Tsuzuri Scroll Bindery', 'A trained model, a pantry tool and assistant-only supervision', 'Bakery Lane', 0,
      ['Foundations', 'Harnesses'], 'tsuzuri.html#bindery', () => raw('miko-tsuzuri-v1')?.trials?.length === 3);
    add('Utsushi Print Shop', 'Claim provenance and corroboration in research agents', 'Willow Quarter', 1,
      ['Retrieval', 'Harnesses'], 'utsushi.html#pressroom', () => raw('miko-utsushi-v1')?.receipts?.length === 4);
    add('Koyomi Tea House', 'Effective dates and the time an agent learned a fact', 'Bakery Lane', 0,
      ['Memory', 'Foundations'], 'koyomi.html#tea', () => [0,1,2].every(i => raw('miko-koyomi-v1')?.charms?.includes(i)));
    add('Toki Postmark Loft', 'Agent tracing, causal order and multi-input spans', 'Canal Works', 2,
      ['Harnesses', 'Serving'], 'toki.html#loft', () => [0,1,2].every(i => raw('miko-toki-v1')?.charms?.includes(i)));
    add('Yomichi Signal Box', 'Runtime dependencies and completion events', 'Canal Works', 2,
      ['Harnesses', 'Planning'], 'night-watch.html#shift', () => [0,1,2].every(i => raw('miko-night-watch-v1')?.cleared?.includes(i)));
    add('Yomichi Lantern Cavern', 'Cooperative pathfinding and conflict-based search', 'Canal Works', 2,
      ['Planning', 'Harnesses'], 'yomichi.html#cavern', () => [0,1,2].every(i => raw('miko-yomichi-v1')?.cleared?.includes(i)));
    add('Koko’s Breakfast Counter', 'Build a first agent from a model, harness, tool and runtime', 'Bakery Lane', 0,
      ['Foundations', 'Harnesses'], 'breakfast-order.html#counter', () => raw('miko-breakfast-order-v1')?.badge === true);
    add('Koko’s Lunchbox Register', 'Goal, model proposal, allowed tool, saved evidence and next decision', 'Bakery Lane', 0,
      ['Foundations', 'Harnesses'], 'first-turn.html#register', () => ['ferry', 'blank', 'signed'].every(day => raw('miko-first-turn-v1/' + day) === true));
    add('Yoru Bell Quay', 'Detect termination while delegated work and replies cross in flight', 'Swarm Orchard', 2,
      ['Harnesses', 'Planning'], 'yoru.html#quay', () => raw('miko-yoru-watch-v1')?.earned === true);
    add('Suriban Print Shop', 'Hold out bookings and shops to evaluate transfer', 'Starlit Ticket Theatre', 1,
      ['Evaluation', 'Harnesses'], 'suriban.html#shop', () => raw('miko-suriban-v1')?.earned === true);
    add('Koko’s Potting Bench', 'Design the environment, read its sensors and test what an agent changes', 'Bell Bakery', 0,
      ['Foundations', 'Evaluation'], 'potting.html#bench', () => raw('miko-potting-bench-v1')?.earned === true);
    add('Tenbin Bell Kitchens', 'Route agent inference requests using paired choices and queue feedback', 'Cloudberry Balloon Port', 3,
      ['Serving', 'Evaluation'], 'tenbin.html#kitchens', () => raw('miko-tenbin-v1')?.badge === true);
    add('Suzuri Ink Loft', 'Project a branch of a Pi session and compact the evidence for its next turn', 'Bell Bakery', 0,
      ['Memory', 'Harnesses'], 'suzuri.html#loft', () => raw('miko-suzuri-v1')?.seals?.[3] === true);
    add('Yamabiko Moon Bakery', 'Trace runtime interrupts, stable reply order and replay-safe tool receipts', 'Bell Bakery', 0,
      ['Harnesses', 'Evaluation'], 'yamabiko.html#oven', () => raw('miko-yamabiko-v1')?.seals?.[3] === true);
    add('Kagami Lantern Parade', 'Teach executable meanings with counterfactual tables and tied answers', 'Bell Bakery', 0,
      ['Foundations', 'Evaluation'], 'kagami.html#bridge', () => raw('miko-kagami-v1')?.badge === true);
    add('Konpeitō Counting House', 'Program-aided reasoning, typed instructions and test orders', 'Bell Bakery', 0,
      ['Foundations', 'Harnesses'], 'konpeito.html#shop', () => raw('miko-konpeito-v1')?.badge === true);
    add('Terakoya Chalk House', 'Model, harness, tool and runtime in an adaptive case game', 'Bell Bakery', 0,
      ['Foundations', 'Memory'], 'terakoya.html#house', () => raw('miko-terakoya-v1')?.badge === true);
    add('Nagashi Noodle Flume', 'Parallel tool calls, result references and selective replanning', 'Nagashi Noodle Flume', 1,
      ['Planning', 'Harnesses'], 'nagashi.html#flume', () => raw('miko-nagashi-v1')?.badge === true);
    add('Tsubame Courier Exchange', 'Sequential tool search, reservation values and correlated offers', 'Tsubame Courier Exchange', 1,
      ['Planning', 'Harnesses'], 'tsubame.html#exchange', () => raw('miko-tsubame-v1')?.badge === true);
    add('Kage-e Shadow Theatre', 'In-context learning, induction heads and verified tool proposals', 'Kage-e Shadow Theatre', 1,
      ['Harnesses', 'Evaluation'], 'kage.html#stage', () => raw('miko-kage-shadow-v1')?.badge === true);
    add('Futaba Tea Table', 'Speaker, subject and scope in multi-person memory', 'Futaba Tea Table', 1,
      ['Memory', 'Evaluation'], 'futaba.html#table', () => raw('miko-futaba-v1/stamp/table') === true);
    add('Omoide Tea Inn', 'Choose among working, episodic, semantic and procedural memory', 'Rulebook Ryokan', 1,
      ['Memory', 'Evaluation'], 'omoide.html#inn', () => raw('miko-omoide-v1')?.earned === true);
    add('Rulebook Ryokan', 'Project instructions in Codex, Pi and Claude Code', 'Rulebook Ryokan', 1,
      ['Harnesses', 'Foundations'], 'ryokan.html#inn', () => raw('miko-rulebook-ryokan-v1/stamp/inn') === true);
    add('Moonbell Parcel Switchyard', 'Read tool observations in two real agent runners', 'Moonbell Parcel Switchyard', 0,
      ['Foundations', 'Harnesses'], 'parcels.html#yard', () => raw('miko-parcel-yard-v1/stamp/yard') === true);
    add('Michi’s Request Counter', 'Choose an action from a parcel scan, ferry notice or test receipt', 'First Agent School', 0,
      ['Foundations', 'Harnesses'], 'school.html#commission/support', () => raw('miko-school-commission-v1/support')?.stamps?.filter(Boolean).length === 2);
    add('Nafuda Pier Studio', 'Identify two matching docks and build a grounded timetable lookup', 'Nafuda Pier Studio', 0,
      ['Foundations', 'Harnesses'], 'nafuda.html#booth', () => raw('miko-nafuda-v1/stamp') === true);
    add('Ramune Switchboard', 'Choose a model reply, branching workflow or scout agent and explain who owns the next action', 'Ramune Switchboard', 0,
      ['Foundations', 'Harnesses'], 'ramune.html#sign', () => raw('miko-ramune-school-v1')?.stamp === true);
    add('Firefly Noren Inn', 'Carry a clue past two identical curtains', 'Firefly Noren Inn', 0,
      ['Foundations', 'Memory'], 'twinveil.html#pocket', () => has(raw('miko-twinveil-v1')?.seals, 0));
    add('Firefly Guest Ledger', 'Update a belief and test a memory policy against every guest roll', 'Firefly Noren Inn', 3,
      ['Memory', 'Evaluation'], 'twinveil.html#ledger', () => has(raw('miko-twinveil-v1')?.seals, 2));
    add('Wind-up Geta Dungeon', 'Start a reusable skill, read the fork and return control', 'Wind-up Geta Dungeon', 0,
      ['Foundations', 'Planning'], 'geta.html#gate', () => has(raw('miko-geta-v1')?.seals, 0));
    add('Moonbell Duration Ledger', 'Measure skills with variable durations on paired corridors', 'Wind-up Geta Dungeon', 3,
      ['Planning', 'Evaluation'], 'geta.html#ledger', () => has(raw('miko-geta-v1')?.seals, 3));
    add('Daruma Stamp Dojo', 'Teach a postal model and catch a forgotten route', 'Daruma Stamp Dojo', 0,
      ['Foundations', 'Memory'], 'daruma.html#dojo', () => has(raw('miko-daruma-v1')?.eyes, 1));
    add('Daruma Night Examiner', 'Freeze a replay buffer and evaluate each house', 'Daruma Stamp Dojo', 3,
      ['Memory', 'Evaluation'], 'daruma.html#exam', () => has(raw('miko-daruma-v1')?.eyes, 3));
    add('Emaki Scroll Bindery', 'Inspect the model input and verify a source revision', 'Emaki Scroll Bindery', 1,
      ['Memory', 'Harnesses'], 'emaki.html#bench', () => has(raw('miko-emaki-v1')?.seals, 2));
    add('Emaki Scroll Examiner', 'Measure source coverage across matched context positions', 'Emaki Scroll Bindery', 3,
      ['Evaluation', 'Memory'], 'emaki.html#examiner', () => has(raw('miko-emaki-v1')?.seals, 4));
    add('Nekomata Catbus Depot', 'Read action masks and check the ticketed goal', 'Nekomata Catbus Depot', 0,
      ['Foundations', 'Harnesses'], 'nekomata.html#platform', () => has(raw('miko-nekomata-v1')?.seals, 2));
    add('Nekomata Night Inspector', 'Evaluate a planner on every starting order', 'Nekomata Catbus Depot', 3,
      ['Evaluation'], 'nekomata.html#inspector', () => has(raw('miko-nekomata-v1')?.seals, 4));
    add('Kudagitsune Pipe Post', 'Carry a tool reply through MCP stdio', 'Kudagitsune Pipe Post', 1,
      ['Harnesses', 'Foundations'], 'pipepost.html#counter', () => has(raw('miko-pipepost-v1')?.seals, 2));
    add('Pipe Fox Switchyard', 'Dispatch out-of-order replies by ID', 'Kudagitsune Pipe Post', 3,
      ['Harnesses', 'Evaluation'], 'pipepost.html#switchyard', () => has(raw('miko-pipepost-v1')?.seals, 4));
    add('Kanzashi Hairpin Atelier', 'Diversify a memory search under a two-note budget', 'Kanzashi Hairpin Atelier', 1,
      ['Memory', 'Foundations'], 'kanzashi.html#atelier', () => has(raw('miko-kanzashi-v1')?.seals, 'score'));
    add('Kanzashi Moth Commission', 'Compare full-set redundancy and check evidence coverage', 'Kanzashi Hairpin Atelier', 3,
      ['Memory', 'Evaluation'], 'kanzashi.html#moth', () => has(raw('miko-kanzashi-v1')?.seals, 'order'));
    add('Hotarubi Guestbook', 'Probabilistic membership and verified agent memory', 'Hotarubi Guestbook', 1,
      ['Memory', 'Foundations'], 'hotarubi.html#gate', () => has(raw('miko-hotarubi-v1')?.seals, 'proof'));
    add('Hotarubi Night Gate', 'Safe negative lookups under late writes and deletion', 'Hotarubi Guestbook', 3,
      ['Memory', 'Evaluation'], 'hotarubi.html#night', () => has(raw('miko-hotarubi-v1')?.seals, 'repair'));
    add('Katazome Stencil House', 'Check tool output compatibility in both directions', 'Katazome Stencil House', 1,
      ['Harnesses', 'Evaluation'], 'katazome.html#press', () => has(raw('miko-katazome-v1')?.seals, 'reverse'));
    add('Katazome Night Vault', 'Keep old checkpoints readable and preserve time units through a rollout', 'Katazome Stencil House', 3,
      ['Harnesses', 'Evaluation'], 'katazome.html#vault', () => has(raw('miko-katazome-v1')?.seals, 'clock'));
    add('Kingyo Stream Pavilion', 'Read an agent tool stream and measure backpressure', 'Kingyo Stream Pavilion', 1,
      ['Harnesses', 'Serving'], 'kingyo.html#pond', () => has(raw('miko-kingyo-pavilion-v1')?.seals, 'inlet'));
    add('Kingyo Night Lanterns', 'Separate stream credit from completion and preserve an answer under pressure', 'Kingyo Stream Pavilion', 3,
      ['Harnesses', 'Serving'], 'kingyo.html#lanterns', () => has(raw('miko-kingyo-pavilion-v1')?.seals, 'storm'));
    add('Mikoshi Ribbon Guild', 'Allocate one job per worker using capability bids', 'Mikoshi Ribbon Guild', 1,
      ['Harnesses', 'Planning'], 'mikoshi.html#hall', () => has(raw('miko-mikoshi-guild-v1')?.seals, 'crew'));
    add('Kitsune Mask Exchange', 'Use a price and a waiting queue to assign one job per agent', 'Mikoshi Ribbon Guild', 2,
      ['Harnesses', 'Planning'], 'kamen.html#exchange', () => raw('miko-mask-exchange-v1/moon') === true);
    add('Mizuwa Paper Mill', 'Share CPU and RAM, then place an atomic pair of workers', 'Sakura Bento Conveyor', 3,
      ['Serving', 'Harnesses'], 'mizuwa.html#mill', () => raw('miko-mizuwa-v1/gate') === true);
    add('Mikoshi Clock Tower', 'Compare total labor, last arrival and observed completion', 'Mikoshi Ribbon Guild', 3,
      ['Planning', 'Evaluation'], 'mikoshi.html#bells', () => has(raw('miko-mikoshi-guild-v1')?.seals, 'rain'));
    add('Inari Mask Atelier', 'Carry a missing pickup choice between a tool and its guest', 'Inari Mask Atelier', 0,
      ['Foundations', 'Harnesses'], 'inari.html#counter', () => raw('miko-inari-mask-v1')?.earned?.includes('A'));
    add('Two-tailed Fox Night Shift', 'Place a tool effect across two MCP elicitation flows', 'Inari Mask Atelier', 3,
      ['Harnesses', 'Evaluation'], 'inari.html#night', () => raw('miko-inari-mask-v1')?.win === true);
    add('Hundred Lantern Playhouse', 'Inspect, replay and fork an agent checkpoint without losing track of tool effects', 'Hundred Lantern Playhouse', 1,
      ['Memory', 'Harnesses'], 'hyakume.html#stage', () => raw('miko-hyakume-stage-v1')?.earned?.includes('reader'));
    add('Karakuri Repair Shop', 'Find the broken agent component using a trace and a checked receipt', 'Karakuri Repair Shop', 0,
      ['Foundations', 'Evaluation'], 'karakuri.html#bench', () => raw('miko-karakuri-repair-v1')?.earned?.includes('dispatch'));
    add('Shigure Drum Parade', 'Recover a streamed agent result from its saved position', 'Shigure Drum Parade', 1,
      ['Harnesses', 'Evaluation'], 'shigure.html#stage', () => raw('miko-shigure-parade-v1')?.earned?.includes('gap'));
    add('Minamo Moonboat Rally', 'Steer an agent toward its real goal and test the reward it follows', 'Minamo Moonboat Rally', 0,
      ['Foundations', 'Evaluation'], 'minamo.html#river', () => raw('miko-minamo-rally-v1')?.earned?.includes('firefly'));
    add('Suirin Tile Lift', 'Tell useful repetitions from a stalled agent loop', 'Suirin Tile Lift', 1,
      ['Harnesses', 'Evaluation'], 'suirin.html#lift', () => raw('miko-suirin-lift-v1')?.earned?.includes('ribbon'));
    add('Kasane Echo Stair', 'Learn a new guardian custom and measure what old floors retain', 'Kasane Echo Stair', 1,
      ['Memory', 'Evaluation'], 'kasane.html#stair', () => raw('miko-kasane-stair-v1')?.earned?.includes('gate'));
    add('Hojicha Tea Exchange', 'Trace who executes a tool and who returns its result', 'Hojicha Tea Exchange', 0,
      ['Foundations', 'Harnesses'], 'hojicha.html#windows', () => raw('miko-hojicha-windows-v1')?.seals?.includes('apron'));
    add('Yoriai Lantern Council', 'Pool private inspections and choose a decisive question', 'Yoriai Lantern Council', 2,
      ['Harnesses', 'Evaluation'], 'yoriai.html#council', () => raw('miko-yoriai-council-v1')?.stamps?.includes('unanimous'));
    add('Noren Lunchbox Carousel', 'Design a tool response and stage the right box after a belt turn', 'Noren Lunchbox Carousel', 0,
      ['Foundations', 'Harnesses'], 'noren.html#stall', () => raw('miko-noren-carousel-v1')?.stamps?.includes('twins'));
    add('Tegami Lantern Post', 'Match tool results to calls and retain provider-specific history through Pi adapters', 'Twin Moon Post Office', 1,
      ['Harnesses', 'Memory'], 'tegami.html#post', () => raw('miko-tegami-v1')?.badge === true);
    add('Onigiri Lunch Line', 'Plan with action preconditions and effects, audit a relaxed plan and reroute a lunch train', 'Mistbell Bridge', 1,
      ['Harnesses', 'Planning'], 'onigiri.html#platform', () => raw('miko-onigiri-v1')?.badge === true);
    add('Komorebi Crossing', 'Tick a behavior tree, interrupt a running route and inspect its fare receipts', 'Mistbell Bridge', 1,
      ['Harnesses', 'Planning'], 'komorebi.html#lodge', () => raw('miko-komorebi-v1')?.badge === true);
    add('Kogin Star Quilt', 'Repair noisy cues, find spurious memories and check the current order', 'Moonseed Conservatory', 1,
      ['Memory', 'Evaluation'], 'kogin.html#shop', () => raw('miko-kogin-v1')?.badge === true);
    add('Asagao Memory Nursery', 'Recall, retention and checking a surviving note', 'Moonseed Conservatory', 1,
      ['Memory', 'Evaluation'], 'asagao.html#nursery', () => raw('miko-asagao-v1/mirror') === true);
    add('Hoshi’s Last Lantern', 'Queries, Signals and tracked Updates in an agent runtime', 'Hoshi Wish Grove', 2,
      ['Harnesses', 'Tools'], 'hoshipost.html#office', () => raw('miko-hoshi-last-lantern-v1/charm') === true);
    add('Hoshi Wish Grove', 'Prospective memory, event cues and durable timers', 'Hoshi Wish Grove', 1,
      ['Memory', 'Harnesses'], 'hoshi.html#grove', () => raw('miko-hoshi-grove-v1')?.charms?.includes('night1'));
    add('Paper Crane Clocktower', 'Conditional tool writes and decisions over shared state', 'Paper Crane Clocktower', 1,
      ['Harnesses', 'Planning'], 'cranegate.html#loft', () => raw('miko-paper-crane-clock-v1')?.earned?.includes('seat'));
    add('Suzune Bell Counter', 'Calibrate a prediction set and decide when an agent asks for help', 'Maneki Umbrella Stand', 1,
      ['Planning', 'Evaluation'], 'suzune.html#counter', () => has(raw('miko-suzune-v1')?.seals, 'night'));
    add('Maneki Umbrella Stand', 'Ask a guest for the missing fact that changes the action', 'Maneki Umbrella Stand', 0,
      ['Foundations', 'Planning'], 'umbrella.html#stand', () => raw('miko-maneki-umbrella-v1')?.stamps?.includes('UM-12'));
    add('Tanuki Bell Relay', 'Race a spare tool read against a shared ferry deadline and a worker budget', 'Tanuki Bell Relay', 2,
      ['Serving', 'Harnesses'], 'bellrelay.html#roof', () => Boolean(raw('miko-tanuki-relay-v1')?.winner));
    add('Find the ferry', 'Read a live tool observation before acting', 'Pawprint Bridge Guild', 0,
      ['Foundations', 'Evaluation'], 'guild.html#ferry', () => raw('miko-bridge-guild-v1/stamp/ferry')?.v === 1);
    add('Recover the parcel', 'Recover a committed delivery after a lost reply', 'Pawprint Bridge Guild', 1,
      ['Harnesses', 'Evaluation'], 'guild.html#ticket', () => raw('miko-bridge-guild-v1/stamp/ticket')?.v === 1);
    add('Join the two scouts', 'Join parallel reports by identity and handle a replay', 'Pawprint Bridge Guild', 2,
      ['Planning', 'Evaluation'], 'guild.html#scouts', () => raw('miko-bridge-guild-v1/stamp/scouts')?.v === 1);
    add('Guard the tea ledger', 'Test memory scope, amendments and erasure', 'Pawprint Bridge Guild', 3,
      ['Memory', 'Evaluation'], 'guild.html#memory', () => raw('miko-bridge-guild-v1/stamp/memory')?.v === 1);
    add('Konpeito Cascade', 'Choose a token and measure the probability of finishing a valid tool call', 'Konpeito Cascade', 1,
      ['Foundations', 'Harnesses'], 'cascade.html#shop', () => raw('miko-konpeito-cascade-v1')?.earned === true);
    add('Echo Charm Den', 'Measure what changes when an agent recalls a skill', 'Echo Charm Den', 1,
      ['Memory', 'Evaluation'], 'echoden.html#den', () => raw('miko-echo-den-v1')?.earned === true);
    add('Ribbon Bell Post', 'Steering, follow-up, active turns and checkpoint scope', 'Ribbon Bell Post', 1,
      ['Harnesses', 'Foundations'], 'ribbon.html#post', () => raw('miko-ribbon-post-v1')?.stamps === 4);
    add('Mistbell Bridge', 'Plan two clues ahead and stop early on a known route', 'Mistbell Bridge', 1,
      ['Planning', 'Evaluation'], 'mistbridge.html#gate', () => raw('miko-mistbell-v1')?.earned?.length === 5);
    add('Bento Recipe Workshop', 'Build, resume, hand off and safely retry one delivery agent', 'Bento Recipe Workshop', 0,
      ['Foundations', 'Harnesses'], 'bentobook.html#workshop', () => raw('miko-bento-workshop-v1')?.stamps?.length === 4);
    add('Ember Bun Kiln', 'Prefix reuse, score parity and serving order', 'Ember Bun Kiln', 3,
      ['Serving', 'Harnesses'], 'ember.html#kiln', () => raw('miko-ember-kiln-v1')?.medals?.length === 2);
    add('Ume Cloakroom', 'Session files, visit keys and model input selection', 'Ume Cloakroom', 1,
      ['Memory', 'Harnesses'], 'ume.html#counter', () => raw('miko-ume-cloakroom-v1')?.marks?.[4]?.includes('festival') === true);
    add('Kagura Mask Stage', 'Specialist consultation, handoffs and next-turn ownership', 'Kagura Mask Stage', 2,
      ['Harnesses', 'Planning'], 'kagura.html#stage', () => raw('miko-kagura-stage-v1')?.earned?.length === 4);
    add('Taiyaki Delivery School', 'Build a first agent from a model, harness, tools and runtime', 'Taiyaki Delivery School', 0,
      ['Foundations', 'Harnesses'], 'delivery.html#counter', () => raw('miko-taiyaki-v1')?.stamps?.length > 0);
    add('Yukimi Snow-Globe Pavilion', 'Repeated-run reliability, pass@k and pass^k', 'Yukimi Snow-Globe Pavilion', 2,
      ['Evaluation', 'Planning'], 'yukimi.html#pavilion', () => raw('miko-yukimi-v1')?.awarded === true);
    add('Hozuki Lantern Cavern', 'Tool discovery, valid calls and structured observations', 'Hozuki Lantern Cavern', 0,
      ['Foundations', 'Harnesses'], 'hozuki.html#cavern', () => raw('miko-hozuki-v1/stamp/cavern') === true);
    add('Aizome Dye House', 'Parallel supersteps, reducers and checkpoint recovery', 'Aizome Dye House', 1,
      ['Harnesses', 'Memory'], 'aizome.html#house', () => raw('miko-aizome-v1/stamp/house') === true);
    add('Maneki Yatai', 'Tool hooks, effect ordering and shared reservations', 'Maneki Yatai', 1,
      ['Harnesses', 'Serving'], 'yatai.html#cart', () => raw('miko-yatai-v1/stamp/cart') === true);
    add('Temari Capsule Counter', 'Next-token prediction, nucleus sampling and observed facts', 'Temari Capsule Counter', 0,
      ['Foundations', 'Harnesses'], 'temari.html#counter', () => raw('miko-temari-v1/stamp/counter') === true);
    add('Washi Ferry Archive', 'Contextual retrieval, late chunking and source revisions', 'Washi Ferry Archive', 1,
      ['Memory', 'Foundations'], 'washi.html#archive', () => raw('miko-washi-v1/stamp/archive') === true);
    add('Mochitsuki Moon Jury', 'Compare paired agent outcomes and measure task-level uncertainty', 'Mochitsuki Moon Jury', 1,
      ['Evaluation', 'Harnesses'], 'mochi.html#jury', () => raw('miko-mochi-jury-v1/stamp/jury') === true);
    add('Bellwright’s Pocket Workshop', 'Build a helper from a model, harness, tools and runtime', 'Bellwright’s Pocket Workshop', 0,
      ['Foundations', 'Harnesses'], 'bellwright.html#bench', () => raw('miko-bellwright-v1/stamp/bench') === true);
    add('Koinobori Token Tailor', 'Byte-pair tokenization and evidence-preserving context budgets', 'Koinobori Token Tailor', 0,
      ['Foundations', 'Harnesses'], 'koinobori.html#loom', () => raw('miko-koinobori-v1/stamp/loom') === true);
    add('Tanabata Wish Workshop', 'Runtime interrupts, approvals and idempotent effects', 'Tanabata Wish Workshop', 2,
      ['Harnesses', 'Serving'], 'tanabata.html#tree', () => raw('miko-tanabata-v1/stamp/tree') === true);
    add('Tengu Ledger Dungeon', 'Direct, parallel and programmatic tool calling', 'Tengu Ledger Dungeon', 1,
      ['Harnesses', 'Evaluation'], 'tengu.html#gate', () => raw('miko-tengu-v1/stamp/gate') === true);
    add('Fūrin Wind-Chime School', 'In-context examples, trained weights and stored agent memory', 'Fūrin Wind-Chime School', 0,
      ['Foundations', 'Memory'], 'furin.html#stand', () => raw('miko-furin-v1/stamp/stand') === true);
    add('Firefly Karuta Pavilion', 'Trained model predictions and checked agent actions', 'Firefly Karuta Pavilion', 0,
      ['Foundations', 'Evaluation'], 'karuta.html#mat', () => raw('miko-karuta-v1/stamp/mat') === true);
    add('Tsukimi Lost-and-Found', 'Workflow memory from demonstrations', 'Tsukimi Lost-and-Found', 1,
      ['Memory', 'Evaluation'], 'tsukimi.html#counter', () => raw('miko-tsukimi-v1/stamp/counter') === true);
    add('Wisteria Café Apprenticeship', 'Build and evaluate a read-only café agent', 'Wisteria Café Apprenticeship', 0,
      ['Foundations', 'Evaluation'], 'wisteria.html#window', () => raw('miko-wisteria-apprentice-v1/stamp/window') === true);
    add('Starlit Ticket Theatre', 'Guard a write and recover its ticket receipt', 'Starlit Ticket Theatre', 1,
      ['Harnesses', 'Evaluation'], 'starlit.html#booth', () => raw('miko-starlit-theatre-v1/stamp/booth') === true);
    add('Swarm Orchard Relay', 'Compare workflow, batched single agent and team with recovery evidence', 'Swarm Orchard Relay', 2,
      ['Harnesses', 'Planning'], 'relay.html#race', () => raw('miko-orchard-relay-v1/stamp/race') === true);
    add('Moonseal Memory Vault', 'Measured coding-agent repair and revision-bound acceptance', 'Moonseal Memory Vault', 3,
      ['Harnesses', 'Evaluation'], 'moonvault.html#door', () => raw('miko-moonvault-v1/stamp/door') === true);
    add('The Twin-Bell Cart Pull', 'Team returns, difference rewards and counterfactual credit', 'Swarm Orchard', 2,
      ['Harnesses', 'Evaluation', 'Planning'], 'orchard.html#carts', () => raw('miko-orchard-v1/badge/carts') === true);
    add('The Two-Clip Tea Rail', 'Cache freshness, admission and aging for agent tool results', 'Mochi Cache Café', 1,
      ['Memory', 'Harnesses', 'Serving'], 'cafe.html#shelf', () => raw('miko-cafe-v1/badge/shelf') === true);
    return entries;
  }
  return { ranks, collect };
})();
