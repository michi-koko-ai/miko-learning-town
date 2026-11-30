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
