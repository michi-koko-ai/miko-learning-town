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
