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
