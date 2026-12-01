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
