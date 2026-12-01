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
