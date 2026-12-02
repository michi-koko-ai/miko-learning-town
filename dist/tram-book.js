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
