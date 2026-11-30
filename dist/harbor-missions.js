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
