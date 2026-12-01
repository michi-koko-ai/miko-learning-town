const WalkTown = (() => {
  const districts = ['Bakery Lane', 'Willow Quarter', 'Canal Works', 'Lantern Heights'];
  const ranks = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
  const backgrounds = [
    'walk-beginner.webp',
    'walk-intermediate.webp',
    'walk-advanced.webp',
    'walk-expert.webp',
  ];
  const bridges = [
    ['Willow Footbridge', 'index.html#play/q14'],
    ['Clockwork Bridge', 'index.html#play/q18'],
    ['Starlight Viaduct', 'mill.html#ferry'],
  ];
  const focus = {
    'index.html#play/q01': 'Agent loops',
    'index.html#play/q02': 'Workflow selection',
    'index.html#play/q03': 'Context budgets',
    'index.html#play/q04': 'Stop conditions',
    'index.html#play/q05': 'Tool contracts',
    'index.html#play/q06': 'MCP components',
    'index.html#play/q07': 'Least privilege',
    'index.html#play/q08': 'Source trust',
    'index.html#play/q09': 'Retrieval methods',
    'index.html#play/q10': 'Chunk provenance',
    'index.html#play/q11': 'Retrieval precision',
    'index.html#play/q12': 'Durable memory',
    'index.html#play/q13': 'Request routing',
    'index.html#play/q14': 'Dependency barriers',
    'index.html#play/q15': 'Handoff ownership',
    'index.html#play/q16': 'Evaluator feedback',
    'index.html#play/q17': 'Regression tests',
    'index.html#play/q18': 'Critical paths',
    'index.html#play/q19': 'Idempotent operations',
    'index.html#play/q20': 'Retry policies',
    'index.html#play/q21': 'Prefill latency',
    'index.html#play/q22': 'Continuous batching',
    'index.html#play/q23': 'Paged KV allocation',
    'index.html#play/q24': 'Admission control',
    'index.html#play/festival': 'Queue recovery',
    'harbor.html#sail/bell': 'Model–tool loops',
    'harbor.html#sail/satchel': 'Context compaction',
    'harbor.html#sail/seal': 'Tool permissions',
    'harbor.html#sail/baton': 'Agent handoffs',
    'harbor.html#sail/three-piers': 'Parallel dispatch',
    'harbor.html#sail/pi': 'Pi steering',
    'harbor.html#sail/claude': 'Claude Code verification',
    'harbor.html#sail/codex': 'Codex reconnection',
    'harbor.html#sail/bridge': 'Dependency joins',
    'harbor.html#sail/receipt': 'Replay after a crash',
    'harbor.html#sail/one-pier': 'Swarm overhead',
    'harbor.html#sail/parade': 'Swarm evaluation',
    'playhouse.html#bakery': 'The agent loop',
    'playhouse.html#tea': 'Context packing',
    'playhouse.html#post': 'Agent dependencies',
    'midway.html#pond/1': 'Memory updates',
    'midway.html#pond/2': 'Episodic recall',
    'midway.html#pond/3': 'Abstaining on missing evidence',
    'midway.html#theater/1': 'Tool call arguments',
    'midway.html#theater/2': 'Call and result matching',
    'midway.html#theater/3': 'Duplicate effects',
    'midway.html#bells/1': 'Evaluation sampling',
    'midway.html#bells/2': 'Alert thresholds',
    'midway.html#bells/3': 'Evaluation drift',
    'midway.html#rail/1': 'Batch occupancy',
    'midway.html#rail/2': 'Queue latency',
    'midway.html#rail/3': 'Cache costs',
    'dream.html#loom/1': 'Offline memory preparation',
    'dream.html#loom/2': 'Memory freshness',
    'dream.html#ledger/1': 'Sharing private notes',
    'dream.html#ledger/2': 'Updating shared facts',
    'dream.html#suitcase/1': 'Compaction handoffs',
    'dream.html#suitcase/2': 'Recovering source pointers',
    'signal.html#eras': 'Protocol negotiation',
    'signal.html#catalogs': 'Capability discovery',
    'signal.html#cursor': 'Catalog pagination',
    'signal.html#parcel': 'Nested protocol requests',
    'signal.html#relay': 'Protocol handoffs',
    'trials.html#search/1': 'Tree search',
    'trials.html#chorus/1': 'Self-consistency',
    'trials.html#reflect/1': 'Reflection',
    'trials.html#verify/1': 'Process verification',
    'maker.html#sorter': 'Tool dispatch',
    'maker.html#repair': 'Error recovery',
    'maker.html#relay': 'Effect reconciliation',
    'stacks.html#find/1': 'Lexical retrieval',
    'stacks.html#find/2': 'Dense retrieval',
    'stacks.html#fuse/1': 'Reciprocal rank fusion',
    'stacks.html#fuse/2': 'Reranking',
    'stacks.html#judge/1': 'Retrieval recall',
    'stacks.html#judge/2': 'Reciprocal rank',
    'orchard.html#handoff': 'Swarm handoffs',
    'orchard.html#crew': 'Task decomposition',
    'orchard.html#board': 'Shared work boards',
    'oven.html#greedy': 'Speculative decoding',
    'oven.html#sample': 'Rejection sampling',
    'oven.html#clock': 'Speculation cost',
    'archive.html#pack': 'Evidence selection',
    'archive.html#lenses': 'Reader diagnosis',
    'archive.html#regatta': 'Memory evaluation',
    'ticket.html#counter': 'Effect receipts',
    'ticket.html#pairs': 'Evaluation uncertainty',
    'ticket.html#signal': 'Route selection',
    'costume.html#fitting': 'Skill discovery',
    'costume.html#pattern': 'Skill packaging',
    'costume.html#tour': 'Skill portability',
    'tram.html#switch': 'Model routing',
    'tram.html#relay': 'Model cascades',
    'tram.html#depot': 'Routing evaluation',
    'observatory.html#stars': 'Trace context',
    'observatory.html#clock': 'Critical-path timing',
    'observatory.html#shutter': 'Tail sampling',
    'cafe.html#press': 'Prefix reuse',
    'cafe.html#garden': 'Prefix branches',
    'cafe.html#windows': 'Cache eviction',
    'cinema.html#splice': 'Session ancestry',
    'cinema.html#rewind': 'Rewinding a thread',
    'cinema.html#twins': 'Session forks',
    'jelly.html#press': 'Constrained decoding',
    'jelly.html#rings': 'Nested grammar state',
    'jelly.html#inspect': 'Semantic validation',
    'picnic.html#basket': 'Memory salience',
    'picnic.html#bell': 'Reflection triggers',
    'picnic.html#ribbons': 'Plan revision',
    'radio.html#turn': 'Turn detection',
    'radio.html#patch': 'Voice pipelines',
    'radio.html#duet': 'Overlapping speech',
    'radio.html#cut': 'Audio interruption',
    'reward.html#basil': 'Outcome rewards',
    'reward.html#mint': 'Pairwise preferences',
    'reward.html#almanac': 'Reward hacking',
    'reward.html#greenhouse': 'Policy optimization',
    'lighthouse.html#beam': 'Context position',
    'lighthouse.html#fog': 'Distractor resistance',
    'lighthouse.html#relay': 'Multi-hop reading',
    'lighthouse.html#bottle': 'Context compression',
    'puppet.html#pins': 'Screen grounding',
    'puppet.html#wings': 'Coordinate transforms',
    'puppet.html#cue': 'Action feedback',
    'puppet.html#press': 'Visual agent evaluation',
    'mill.html#gate': 'Expert routing',
    'mill.html#glaze': 'Expert output mixing',
    'mill.html#racks': 'Expert capacity',
    'mill.html#aprons': 'Training updates',
    'mill.html#ferry': 'Expert communication',
    'prism.html#kiln': 'Quantization clipping',
    'prism.html#sun': 'Calibration shift',
    'prism.html#rows': 'Outlier handling',
    'prism.html#parcel': 'Four-bit packing',
    'prism.html#cache': 'KV-cache memory',
    'prism.html#bells': 'Quantized tool use',
    'flight.html#roost': 'Behavior cloning',
    'flight.html#radio': 'Dataset aggregation',
    'flight.html#gusts': 'Closed-loop evaluation',
    'flight.html#glow': 'Soft-target distillation',
    'flight.html#ribbons': 'Sequence distillation',
    'flight.html#hangar': 'Tool trajectory repair',
    'newsroom.html#copy': 'Streaming boundaries',
    'newsroom.html#tubes': 'Result correlation',
    'newsroom.html#notes': 'Steering queues',
    'newsroom.html#brake': 'Cancellation races',
    'newsroom.html#socket': 'Client state repair',
    'newsroom.html#edition': 'Agent harness loops',
    'bazaar.html#signs': 'Deferred tool schemas',
    'bazaar.html#fold': 'Agent skill loading',
    'bazaar.html#search': 'Hosted and client tool search',
    'bazaar.html#pages': 'MCP catalog pagination',
    'bazaar.html#counter': 'Runtime call validation',
    'bazaar.html#rail': 'Tool discovery races',
    'lantern.html#draw': 'Logged tool choices',
    'lantern.html#mail': 'Delayed feedback',
    'lantern.html#weights': 'Inverse propensity scoring',
    'lantern.html#mirror': 'Doubly robust estimation',
    'lantern.html#bridge': 'Policy support and cost',
    'lantern.html#duel': 'Off-policy evaluation',
    'port.html#launch': 'Prefill and decode',
    'port.html#cargo': 'KV cache size',
    'port.html#hangar': 'Chunked prefill',
    'port.html#cable': 'KV transfer latency',
    'port.html#weather': 'SLO-constrained goodput',
    'port.html#rally': 'Serving placement',
    'catacomb.html#links': 'Entity linking',
    'catacomb.html#moths': 'Personalized PageRank',
    'catacomb.html#well': 'Source attribution',
    'catacomb.html#mend': 'Graph index repair',
    'catacomb.html#time': 'Bitemporal memory',
    'catacomb.html#chorus': 'Community summarization',
  };
  const front = [
    ['playhouse.html#bakery', 'index.html#play/q02', 'catacomb.html#links', 'lantern.html#draw', 'bazaar.html#signs'],
    ['playhouse.html#tea', 'harbor.html#sail/pi', 'catacomb.html#moths'],
    ['playhouse.html#post', 'harbor.html#sail/claude', 'harbor.html#sail/codex'],
    ['newsroom.html#edition', 'orchard.html#board', 'catacomb.html#chorus'],
  ];
  function build(entries) {
    const scenes = [],
      doors = new Map(),
      first = [],
      bridgeStops = [];
    for (let grade = 0; grade < 4; grade++) {
      const houseEntries = entries.filter(
        (e) => e.level === grade && !bridges.some((b) => b[1] === e.url),
      );
      const ordered = [
        ...front[grade].map((p) => houseEntries.find((e) => e.url === p)).filter(Boolean),
        ...houseEntries.filter((e) => !front[grade].includes(e.url)),
      ];
      first.push(scenes.length);
      for (let i = 0; i < ordered.length; i += 3) {
        const street = {
          grade,
          kind: 'street',
          block: Math.floor(i / 3) + 1,
          blocks: Math.ceil(ordered.length / 3),
          name: districts[grade],
          entries: ordered.slice(i, i + 3),
        };
        street.entries.forEach((e, slot) => doors.set(e.url, { scene: scenes.length, slot }));
        scenes.push(street);
      }
      if (grade < 3) {
        const [name, path] = bridges[grade],
          lesson = entries.find((e) => e.url === path);
        if (!lesson) throw Error('Missing bridge lesson ' + path);
        bridgeStops.push(scenes.length);
        doors.set(path, { scene: scenes.length, slot: 0 });
        scenes.push({ grade, kind: 'bridge', name, entries: [lesson] });
      }
    }
    return { scenes, doors, first, bridgeStops };
  }
  function arrive(scene, slot) {
    return scene.kind === 'bridge' ? { x: 50, y: 57 } : { x: [19, 50, 81][slot], y: 75 };
  }
  function concept(entry) {
    return focus[entry.url] || entry.topic.split(/[·,]/)[0];
  }
  function entryLink(path) {
    const [file, hash] = path.split('#');
    return file + '?street=' + encodeURIComponent(path) + '#' + hash;
  }
  return { districts, ranks, backgrounds, bridges, focus, build, arrive, concept, entryLink };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WalkTown;
