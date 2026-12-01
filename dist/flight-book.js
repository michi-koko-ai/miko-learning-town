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
