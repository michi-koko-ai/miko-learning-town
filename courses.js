const TownCourses = (() => {
  const courses = {
    radio: {
      name: 'Voice engineer',
      image: 'purrwave-radio.webp',
      summary: 'Take a caller from the first acoustic pause to the point where the guest interrupts a reply.',
      project: 'Export your two-voice WAV and a three-transport ledger showing the difference between generated and heard audio.',
      steps: [
        ['radio.html#turn', 'Tune the turn boundary and commit an input manually.'],
        ['index.html#play/q18', 'Trace the operation that delays a reply.'],
        ['radio.html#patch', 'Compare chained and native routes at the listener.'],
        ['radio.html#duet', 'Overdub two streams on one codec timeline.'],
        ['ticket.html#counter', 'Check the external booking separately from the reply.'],
        ['radio.html#cut', 'Reconcile three interruptions against the actual playout head.'],
      ],
    },
    mirrorpilot: {
      name: 'Mirror ferry pilot', image: 'mirror-koi-lake.webp',
      summary: 'Steer a provider-independent pottery tool through partial updates, block closes, terminal reasons and effect receipts.',
      project: 'Bring home four lake seals, compare the two event dialects, and export a replay verified from your actual paddles.',
      steps: [
        ['koi.html#ripple','Carry one split character through the transport decoder.'],
        ['lake.html#reeds','Separate a partial preview from a releasable lamp.'],
        ['lake.html#bells','Distinguish a closed block from a completed tool turn.'],
        ['lake.html#twins','Address each provider’s caller after routing its blocks.'],
        ['koi.html#kiln','Keep abandoned attempts away from a fresh kiln.'],
        ['lake.html#eclipse','Return the same receipt to two distinct call IDs.'],
      ],
    },
    kilnguard: {
      name: 'Moon kiln guardian', image: 'kintsugi-koi-studio.webp',
      summary: 'Follow a streamed tool call from its first broken character to the receipt for one festival lamp.',
      project: 'Earn the four pottery relics, return the echo dragon’s receipt and save the festival postcard.',
      steps: [
        ['koi.html#ripple','Carry the three bytes of a koi through one decoder.'],
        ['newsroom.html#copy','Recognize the boundary between a preview and a complete order.'],
        ['koi.html#tails','Route interleaved pottery ribbons by item identity.'],
        ['jelly.html#inspect','Inspect and validate the completed order before dispatch.'],
        ['koi.html#kiln','Quarantine a cancelled attempt and start a clean retry.'],
        ['koi.html#dragon','Resolve the return address and reuse one effect receipt.'],
      ],
    },
    kitepilot: {
      name: 'Kitsune kite pilot', image: 'kitsune-kite-derby.webp',
      summary: 'Tune instructions and examples under a fixed development budget, then fly one held-out championship.',
      project: 'Steer a champion kite through three moon gates and export its prompt, separate model costs, and printable paper sail.',
      steps: [
        ['kite.html#bench','Pin a fixed evaluator and score the seed program.'],
        ['kite.html#ribbons','Predict what one example and a contrasting pair teach.'],
        ['kite.html#tunnel','Race the minibatch winner on the full development course.'],
        ['kite.html#workshop','Fit instruction spars and demo ribbons under a call budget.'],
        ['kite.html#roost','Read two failed traces and revise the rule order.'],
        ['kite.html#derby','Steer the held-out championship and earn the fox’s seals.'],
      ],
    },
    cartographer: {
      name: 'Firefly cartographer', image: 'vector-terraces.webp',
      summary: 'Carry a query through exact search, two coarse lists, a graph frontier and a canonical memory check.',
      project: 'Walk three moon seals and export an atlas of the candidates, ranking, filter and checked memory revision.',
      steps: [
        ['vector.html#metric','Measure all five lanterns and reverse a ranking with cosine.'],
        ['vector.html#cells','Catch a nearest neighbor across an inverted-list boundary.'],
        ['vector.html#bridge','Compare two frontier widths on the firefly bridges.'],
        ['vector.html#tray','Separate candidate recall from final top-one recall.'],
        ['vector.html#clock','Apply a filter and check the current source revision.'],
        ['vector.html#atlas','Walk the three terraces and open the atlas moth’s seals.'],
      ],
    },
    bentochef: {
      name: 'Sakura bento chef', image: 'sakura-bento.webp',
      summary: 'Run a two-lamp kitchen for agents that share one model endpoint. Follow each lunch from a request bead to a train receipt.',
      project: 'Operate the conveyor, reconcile a busy attempt, and export a recipe card and reproducible shift.',
      steps: [
        ['bento.html#gate', 'Distinguish a full heat lamp from an empty request bucket.'],
        ['bento.html#ledger', 'Reserve three ledgers and settle actual output.'],
        ['bento.html#rail', 'Switch two tickets and measure each guest’s finish time.'],
        ['bento.html#rounds', 'Serve head trays with retained deficit coins.'],
        ['bento.html#tea', 'Wind the retry timer and file a duplicate receipt.'],
        ['bento.html#rush', 'Break three chef shields and close the lunch service.'],
      ],
    },
    skykeeper: {
      name: 'Starbell skykeeper', image: 'starbell-dome.webp',
      summary: 'Trace a noisy bell from a hidden telescope fault through a Bayesian belief ring and an observation-conditioned plan.',
      project: 'Wire two optical branches, audit repeated exposures and export a scored sky chart and bell chime.',
      steps: [
        ['dome.html#shadows', 'Find both possible hidden gears behind a single sound.'],
        ['dome.html#orrery', 'Normalize both observation branches with colored bead trains.'],
        ['dome.html#gears', 'Choose a lever under ordinary and asymmetric payoffs.'],
        ['dome.html#bell', 'Buy, skip or tie a reading at three different prices.'],
        ['dome.html#fog', 'Audit exposure identities and reprice a stale policy.'],
        ['dome.html#comet', 'Turn three brass mirrors and defeat the nebula owl.'],
      ],
    },
    postmaster: {
      name: 'Twin Moon postmaster', image: 'twin-moon-post.webp',
      summary: 'Stamp events, compare shared memories, and reconcile conflicting reports on two islands.',
      project: 'Land seven airmail shots, suppress a ghost invitation, and export a three-stamp sheet and a causal replay.',
      steps: [
        ['post.html#counter', 'Ink three events and trace a proven message edge.'],
        ['post.html#windows', 'Set both shutters for four pairs of version vectors.'],
        ['post.html#tray', 'Inspect a physical parcel and resolve concurrent notes.'],
        ['post.html#notices', 'Cancel an observed dot and recover the fresh invitation.'],
        ['post.html#cables', 'Restore the missing state after duplicated and reordered mail.'],
        ['post.html#moonshot', 'Defeat the moon rabbit and protect the single express seat.'],
      ],
    },
    quiltkeeper: {
      name: 'Mountain quiltkeeper', image: 'patchwork-onsen.webp',
      summary: 'Work on two booking branches, untangle their merge, and prove the repaired candidate can open the bathhouse.',
      project: 'Walk three cedar bridges to weave a koi quilt and export a replay tied to the accepted Git commit.',
      steps: [
        ['onsen.html#lockers', 'Stitch a patch and return six worktree tags.'],
        ['onsen.html#slats', 'Resolve the opening time from both merge orientations.'],
        ['onsen.html#join', 'Fit ten bookings into today and tomorrow.'],
        ['onsen.html#lantern', 'Reissue the receipts for a restamped revision.'],
        ['onsen.html#inspector', 'Pass the exact-fit and regression suites together.'],
        ['onsen.html#koi', 'Cross the cedar bridges and weave a certified quilt.'],
      ],
    },
    switchkeeper: {
      name: 'Tanuki switchkeeper', image: 'tanuki-tool-bazaar.webp',
      summary: 'Take a tool from its folded catalog sign through search, loading, selection and a checked local call.',
      project: 'Dispatch three switch-rail carts and replay their catalog, context costs and effect receipts.',
      steps: [
        ['bazaar.html#signs', 'Find the parcel with a limited schema budget.'],
        ['bazaar.html#fold', 'Run one recipe in three different harness fixtures.'],
        ['bazaar.html#search', 'Stage hosted, client and reference-based search.'],
        ['bazaar.html#pages', 'Complete both catalog pages and relist after the bell.'],
        ['bazaar.html#counter', 'Bind a redirect to an exact approved proposal.'],
        ['bazaar.html#rail', 'Set the turnouts and return three verified receipts.'],
      ],
    },
    keeperfox: {
      name: 'Foxfire ledger keeper', image: 'lucky-lantern-arcade.webp',
      summary: 'Climb a festival tower to learn which tool-routing policies an old log can evaluate.',
      project: 'Seal three counterfactual claims in a push-block duel and share its replay scroll.',
      steps: [
        ['lantern.html#draw', 'Log the chosen tool and cover the unopened socket.'],
        ['lantern.html#mail', 'Sort three receipts at two observation cutoffs.'],
        ['lantern.html#weights', 'Balance IPS, SNIPS and a rare matching action.'],
        ['lantern.html#mirror', 'Forge all six doubly robust shield pieces.'],
        ['lantern.html#bridge', 'Repair an unsupported claim and price the policy.'],
        ['lantern.html#duel', 'Walk the maze, push evidence to its shrine and ring three gongs.'],
      ],
    },
    aeronaut: {
      name: 'Cloudberry aeronaut', image: 'cloudberry-balloon-port.webp',
      summary: 'Fly a model reply across two GPUs with Michi and Koko, from the first token to a completed convoy.',
      project: 'Bring home the Sunrise Compass and share a replayable Nimbus Sky Rally flight ledger.',
      steps: [
        ['port.html#launch', 'Launch a reply and close a one-token order.'],
        ['port.html#cargo', 'Pack two cache sizes for the flight.'],
        ['port.html#hangar', 'Dispatch a festival convoy and a quiet passenger.'],
        ['port.html#cable', 'Reconcile a delayed token on two cables.'],
        ['port.html#weather', 'Read the passing offer and normalize by GPU count.'],
        ['port.html#rally', 'Choose three routes and fly the timeline beacons.'],
      ],
    },
    archivist: {
      name: 'Moon key archivist', image: 'catacomb-lost-clues.webp',
      summary: 'Descend a six-floor memory dungeon with Michi and Koko and collect a relic for each graph skill.',
      project: 'Build a treasure map for a friend and return a dated source from a walkable archive.',
      steps: [
        ['catacomb.html#links', 'Separate mentions, entities and the query seeds.'],
        ['catacomb.html#moths', 'Recover the dangling mass and run a personalized walk.'],
        ['catacomb.html#well', 'Pin the evidence span that supports each answer.'],
        ['catacomb.html#mend', 'Repair one derived edge and check the old source.'],
        ['catacomb.html#time', 'Answer from the world date and the knowledge date.'],
        ['catacomb.html#chorus', 'Map separate community reports and reduce recurring themes.'],
      ],
    },
    editor: {
      name: 'Moonbeam press editor',
      image: 'moonbeam-newsroom.webp',
      summary: 'Operate a coding-agent harness from the first stream fragment to a printed receipt and a reconciled turn.',
      project: 'Make a custom front page, deliver it through a lit window and replay the model context and press ledger.',
      steps: [
        ['newsroom.html#copy', 'Handle a complete call, a cut stream and an oversized order.'],
        ['newsroom.html#tubes', 'Return two parallel receipts to their original calls.'],
        ['newsroom.html#notes', 'Schedule a steering note and an otherwise-stop follow-up.'],
        ['newsroom.html#brake', 'Compare a declined call with two different interruption times.'],
        ['newsroom.html#socket', 'Rebuild separate tool, message and turn state from a torn preview.'],
        ['newsroom.html#edition', 'Publish a local paper and deliver the committed bundle.'],
      ],
    },
    instructor: {
      name: 'Firefly flight instructor',
      image: 'firefly-flight-school.webp',
      summary: 'Teach Pip to fly, measure drift, and turn a corrected tool trajectory into supervised practice.',
      project: 'Build a six-gate airshow with a ghost policy and replay the gold and blue flights from the exported ledger.',
      steps: [
        ['flight.html#roost', 'Fit a steering table from calm demonstrations and open four windy exams.'],
        ['flight.html#radio', 'Collect expert labels on the lanes the learner actually visited.'],
        ['flight.html#gusts', 'Fly the policy yourself and inspect an unrecoverable last-beat gust.'],
        ['flight.html#glow', 'Train a student lantern from a temperature-softened action distribution.'],
        ['flight.html#ribbons', 'Compare a top sequence, a retained pair and prefix-conditioned action mass.'],
        ['flight.html#hangar', 'Repair missing evidence, mask a wrong turn and replay a corrected delivery.'],
      ],
    },
    glazier: {
      name: 'Precision glazier',
      image: 'prism-glassworks.webp',
      summary: 'Follow a number from a glass cutter through storage, a cache shelf and a three-call agent route.',
      project: 'Read the six bell receipts and pack your own three-channel, 24-pane travel lantern.',
      steps: [
        ['prism.html#kiln', 'Fit a clipped or rounded value to the cutter rail.'],
        ['prism.html#sun', 'Test a threshold under two different input distributions.'],
        ['prism.html#parcel', 'Build signed bytes and pack a real 564-byte weight parcel.'],
        ['prism.html#rows', 'Separate channel scale and outlier-path decisions.'],
        ['prism.html#cache', 'Admit two token histories while paying for one copy of the weights.'],
        ['prism.html#bells', 'Inspect valid tool calls and repair the observed delivery within budget.'],
      ],
    },
    miller: {
      name: 'Expert miller',
      image: 'mosaic-mill.webp',
      summary: 'Follow one request into a model and trace one token through its expert benches.',
      project: 'Compare the two ferry manifests and fire a personal mosaic from 36 tokens and their weighted expert colors.',
      steps: [
        ['mill.html#gate', 'Separate whole agent requests from token-level decisions.'],
        ['mill.html#glaze', 'Weigh a top-two route and change the second expert.'],
        ['mill.html#racks', 'Compare branch coverage and the slowest expert on the same batch.'],
        ['mill.html#aprons', 'Update training clips, freeze them and merge the original affinity.'],
        ['oven.html#greedy', 'Follow a separate serving optimization through a draft-and-verify round.'],
        ['mill.html#ferry', 'Change an assignment and read the equal-work, lower-traffic manifest.'],
      ],
    },
    puppeteer: {
      name: 'Computer-use puppeteer',
      image: 'puppet-arcade.webp',
      summary: 'Move from a picture of a puppet string to an observed effect and a sealed four-beat performance.',
      project: 'Print an animated puppet show and inspect its version-bound approvals, ambiguous replies and reconciled booth receipts.',
      steps: [
        ['index.html#play/q01', 'Observe conflicting information before deciding what to do.'],
        ['puppet.html#pins', 'Aim in a model image and map the point into the executor’s coordinate space.'],
        ['puppet.html#wings', 'Distinguish painted props from actionable tree references.'],
        ['puppet.html#cue', 'Wait for a scene change, discard an obsolete cue and observe the bow.'],
        ['ticket.html#counter', 'Compare a guest’s request with the actual recorded side effect.'],
        ['puppet.html#press', 'Direct a show and reconcile two booths with different outcomes after a lost reply.'],
      ],
    },
    keeperlight: {
      name: 'Lighthouse keeper',
      image: 'long-scroll-lighthouse.webp',
      summary: 'Follow a signed slip from the harbor log through a reading window and into a three-slip agent summary.',
      project: 'Export a voyage manifest showing exactly which evidence reached the reader and where each failed path ended.',
      steps: [
        ['playhouse.html#tea', 'Pack a guest request and supporting evidence into a small context.'],
        ['lighthouse.html#beam', 'Move a slip between the beginning, middle and end of the same log.'],
        ['lighthouse.html#fog', 'Change context length and decoy hardness in separate experiments.'],
        ['lighthouse.html#relay', 'Cite one lookup, two flags and a three-hop lamp assignment.'],
        ['archive.html#lenses', 'Locate an error at retrieval or reading time.'],
        ['lighthouse.html#bottle', 'Restore a missing edge, freeze the summary and test the reader again.'],
      ],
    },
    gardener: {
      name: 'Agent training gardener',
      image: 'reward-garden.webp',
      summary: 'Grow a batch of agent rollouts and train three watering policies for Michi’s dinner herbs.',
      project: 'Download the gradient steps and held-out harvests for all three experiments, then replay the ledger locally.',
      steps: [
        ['ticket.html#counter', 'Check whether the environment actually fulfilled the guest order.'],
        ['reward.html#basil', 'Plant four action tapes and weigh a group-relative advantage.'],
        ['reward.html#mint', 'Lift each pot out of its own baseline and try paying for meter readings.'],
        ['index.html#play/q17', 'Inspect how an evaluation scores a result.'],
        ['reward.html#almanac', 'Mark tool observations and audit all launched attempts.'],
        ['reward.html#greenhouse', 'Train three small policies and compare their harvests on new soil.'],
      ],
    },
    keeper: {
      name: 'Social simulation keeper',
      image: 'lantern-picnic.webp',
      summary: 'Follow a simulated cat’s observation into a memory, a revised plan and a conversation.',
      project: 'Export two town journals and trace exactly which cat learned about the gazebo when one conversation changed.',
      steps: [
        ['index.html#play/q09', 'Try three ways of finding a remembered fact.'],
        ['picnic.html#basket', 'Weigh recency, importance and relevance, then cite the record that answers.'],
        ['dream.html#ledger/1', 'Track the source of a scoped observation.'],
        ['picnic.html#bell', 'Reflect on three observations and fit the rain plan into 40 minutes.'],
        ['orchard.html#board', 'Check whether repeated reports share an original observation.'],
        ['picnic.html#ribbons', 'Trace an invitation and replay one meeting with different dialogue.'],
      ],
    },
    smith: {
      name: 'Tool contract smith',
      image: 'jelly-key-factory.webp',
      summary: 'Follow an agent’s call from the first legal token to a booking receipt.',
      project: 'Inspect a seat conflict and a retry, then take home the tool’s JSON Schema.',
      steps: [
        ['index.html#play/q05', 'Read the argument and result contract for a town tool.'],
        ['jelly.html#press', 'Predict the next-token mask and pour the same key two ways.'],
        ['jelly.html#rings', 'Compare a stack recognizer with a one-ring lock.'],
        ['harbor.html#sail/pi', 'Follow a tool call and its result around the model loop.'],
        ['ticket.html#counter', 'Check what a guest requested against the actual booking.'],
        ['jelly.html#inspect', 'Sort incomplete and ineligible orders, then recover one receipt.'],
      ],
    },
    harness: {
      name: 'Harness builder',
      image: 'maker-workshop.webp',
      summary: 'Take one request through a model loop, a tool, a retry and a durable receipt.',
      project:
        'Download a JavaScript harness that survives a lost reply without repeating its side effect.',
      steps: [
        ['index.html#play/q01', 'Wait for an observation before answering the ferry guest.'],
        ['index.html#play/q05', 'Match a tool call to its input and result contract.'],
        ['harbor.html#sail/pi', 'Trace a message through Pi’s model and tool loop.'],
        ['harbor.html#sail/claude', 'Follow a repair through a Claude Code-style work session.'],
        ['harbor.html#sail/codex', 'Trace a Codex-style tool response before the next turn.'],
        ['maker.html#relay', 'Wire and export a harness that recovers the original receipt.'],
      ],
    },
    memory: {
      name: 'Memory keeper',
      image: 'lantern-archive.webp',
      summary: 'Follow a guest’s note from retrieval through an evidence audit.',
      project:
        'Export a six-case scorecard and explain an answer that passes while its guest-boundary check fails.',
      steps: [
        ['archive.html#pack', 'Choose a dated original or leave the answer unknown.'],
        ['index.html#play/q09', 'Try lexical, semantic and structured ways to find a note.'],
        ['index.html#play/q11', 'Choose which retrieved evidence fits in the reading basket.'],
        ['stacks.html#fuse/1', 'Combine rankings from two different shelves.'],
        ['archive.html#lenses', 'Change one stage at a time to localize a wrong answer.'],
        ['archive.html#regatta', 'Run and export the benchmark on a configuration you audited.'],
      ],
    },
    swarm: {
      name: 'Scout captain',
      image: 'swarm-orchard.webp',
      summary: 'Practice handoffs, fan-out, and evidence-based joins with Michi and Koko.',
      project:
        'Choose solo or parallel scouting for a new request and justify the cost of coordination.',
      steps: [
        ['orchard.html#handoff', 'Transfer the speaking bell and just enough context.'],
        ['index.html#play/q13', 'Route independent parts of a request.'],
        [
          'harbor.html#sail/three-piers',
          'Start three independent scouts and collect all three receipts.',
        ],
        ['orchard.html#crew', 'Keep ownership with a manager as specialists return results.'],
        ['orchard.html#board', 'Trace repeated claims to the original observation.'],
        [
          'harbor.html#sail/one-pier',
          'Compare the cost of parallel scouting for a one-source task.',
        ],
      ],
    },
    observer: {
      name: 'Trace keeper',
      image: 'trace-observatory.webp',
      summary: 'Follow a successful reply back through a failed tool call and a parallel read.',
      project:
        'Collect two complete traces and export their spans, timing, status and links in OTLP JSON.',
      steps: [
        ['ticket.html#counter', 'Inspect the final state, action history and guest message.'],
        [
          'observatory.html#stars',
          'Connect the spans of one request and find both inputs to its join.',
        ],
        ['index.html#play/q17', 'Catch a regression across four repeatable guest cases.'],
        ['index.html#play/q18', 'Read a trace to find the operation delaying delivery.'],
        [
          'observatory.html#clock',
          'Predict how a faster tool or a slower weather reader changes the reply time.',
        ],
        [
          'observatory.html#shutter',
          'Budget collector space and time to preserve a late error and a slow request.',
        ],
      ],
    },
    cache: {
      name: 'Cache barista',
      image: 'cache-cafe.webp',
      summary:
        'Take a pair of orders from prompt prefill to shared pages and a busy serving window.',
      project:
        'Export a shift ledger showing physical page ownership and the queue cost that changed your routing decision.',
      steps: [
        [
          'cafe.html#press',
          'Move the changing guest ticket to the end of the stable prompt cards.',
        ],
        [
          'index.html#play/q21',
          'Separate the work to read a prompt from the work to generate a reply.',
        ],
        [
          'cafe.html#garden',
          'Split a radix edge and keep a brewing guest’s path through eviction.',
        ],
        ['index.html#play/q23', 'Fit logical token sequences into fixed physical blocks.'],
        [
          'midway.html#rail/3',
          'Schedule requests while keeping their outstanding cache blocks within budget.',
        ],
        [
          'cafe.html#windows',
          'Fork a shared tail and route guests after inspecting the actual worker cache.',
        ],
      ],
    },
    projection: {
      name: 'Session projectionist',
      image: 'ribbon-cinema.webp',
      summary:
        'Compare the conversation, working files, and external effects of three coding-agent harnesses.',
      project:
        'Export a forked session and replay its event log locally to verify the winning preview.',
      steps: [
        ['harbor.html#sail/pi', 'Steer the next turn after collecting the current Pi tool result.'],
        [
          'cinema.html#splice',
          'Trace a selected Pi leaf and carry a summary into a parallel take.',
        ],
        ['harbor.html#sail/claude', 'Follow a repair through a Claude Code-style work session.'],
        [
          'cinema.html#rewind',
          'Choose a restore mode and recover a later user edit from a clipping.',
        ],
        ['harbor.html#sail/codex', 'Connect a Codex-style command, observation and next turn.'],
        [
          'cinema.html#twins',
          'Compare same-directory and worktree forks, then export a replayable event log.',
        ],
      ],
    },
    serving: {
      name: 'Inference engineer',
      image: 'midway-rail.webp',
      summary: 'Operate an inference service under time, token and cache limits.',
      project:
        'Compare decoding configurations for two workloads and explain the difference using their timing receipts.',
      steps: [
        ['oven.html#greedy', 'Check proposed tokens at the accepted prefix.'],
        ['midway.html#rail/1', 'Admit a new request when a decode seat opens.'],
        ['midway.html#rail/2', 'Serve a late arrival under a first-token deadline.'],
        ['oven.html#clock', 'Compare equal-length orders under different draft costs.'],
        ['midway.html#rail/3', 'Fit outstanding requests into a fixed pool of cache blocks.'],
        ['oven.html#sample', 'Preserve the target distribution when a draft token is rejected.'],
      ],
    },
  };
  const ranks = ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
    saveKey = 'miko-course-v1',
    clean = MikoFlow.clean;
  function selected() {
    try {
      return localStorage.getItem(saveKey) || '';
    } catch {
      return '';
    }
  }
  function start(id) {
    try {
      localStorage.setItem(saveKey, id);
    } catch {}
  }
  const route = (k) => '#course-' + k;
  function resume() {
    const k = selected();
    return courses[k]
      ? '<a href="' + route(k) + '">Resume ' + courses[k].name + '</a>'
      : '<a href="#courses">Choose a guided course</a>';
  }
  function link(url, k) {
    const [page, fragment] = url.split('#');
    return page + '?course=' + k + (fragment ? '#' + fragment : '');
  }
  function render(host, entries, k) {
    const byUrl = new Map(entries.map((g) => [g.url, g]));
    if (!Object.hasOwn(courses, k)) {
      host.innerHTML =
        '<div class="heading"><div><span class="kicker">Town apprenticeships</span><h1>Choose a guided course</h1><p>Six connected games take each apprentice from a first job to an expert challenge.</p></div></div><div class="course-list">' +
        Object.entries(courses)
          .map(([id, c]) => {
            const n = c.steps.filter(([url]) => byUrl.get(url).done()).length;
            return (
              '<a href="' +
              route(id) +
              '"><img src="assets/' +
              c.image +
              '" alt=""><div><span class="mini">' +
              n +
              ' of ' +
              c.steps.length +
              ' cleared</span><h2>' +
              c.name +
              '</h2><p>' +
              c.summary +
              '</p></div></a>'
            );
          })
          .join('') +
        '</div>';
      return;
    }
    const c = courses[k],
      steps = c.steps.map(([url, why]) => ({ game: byUrl.get(url), why })),
      passed = steps.filter((x) => x.game.done()).length,
      next = steps.find((x) => !x.game.done());
    host.innerHTML =
      '<div class="heading"><div><span class="kicker">Town apprenticeship</span><h1>' +
      c.name +
      '</h1><p>' +
      c.summary +
      '</p></div><a href="#courses" class="head-link">All courses</a></div><div class="project-card"><img src="assets/' +
      c.image +
      '" alt=""><div><span class="mini">' +
      passed +
      ' / ' +
      steps.length +
      ' completed on this device</span><h2>' +
      (next ? 'Your next job' : 'Course complete') +
      '</h2><p>' +
      clean(next ? next.why : c.project) +
      '</p>' +
      (next
        ? '<a data-follow="' +
          k +
          '" class="bigbutton" href="' +
          link(next.game.url, k) +
          '">Play ' +
          clean(next.game.title) +
          '</a>'
        : '<a class="bigbutton" href="#passport">Open your passport</a>') +
      '</div></div><ol class="course-stops">' +
      steps
        .map(
          ({ game: g, why }) =>
            '<li><div><span class="mini">' +
            ranks[g.level] +
            ' · ' +
            clean(g.area) +
            '</span><strong>' +
            clean(g.title) +
            '</strong><p>' +
            clean(why) +
            '</p></div><a data-follow="' +
            k +
            '" href="' +
            link(g.url, k) +
            '">' +
            (g.done() ? 'Revisit ✓' : 'Play') +
            '</a></li>',
        )
        .join('') +
      '</ol><p class="course-outcome"><b>At graduation</b> · ' +
      clean(c.project) +
      '</p>';
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-follow]');
    if (a && Object.hasOwn(courses, a.dataset.follow)) start(a.dataset.follow);
  });
  return { render, resume };
})();
