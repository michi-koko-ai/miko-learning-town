const LanternBook = {
  draw: {
    name: 'Paper Ticket Stair',
    rank: 'Beginner',
    topic: 'Logged tool choices',
    reward: 'Paper Pinwheel',
    story:
      'The Ticket Moth keeps stamping both doors. Draw a route for two guests, run the chosen tool, and cover the door that never opened.',
    example:
      'A Fresh request draws slip 16 of 20. With 15 Scout slips, 16 opens Archive. Archive returns yesterday’s forecast. The sockets read ? for Scout and 0 for Archive.',
    stages: [
      {
        label: 'Set the wheel',
        detail:
          'Choose how many of the twenty slips route a request to Scout. The rest route to Archive.',
      },
      {
        label: 'Draw one tool',
        detail:
          'Sample a slip after fixing the distribution. Record the chosen tool and its probability at that moment.',
      },
      {
        label: 'Open one socket',
        detail: 'A verified failure is 0. A tool that never ran has no observed reward.',
      },
    ],
    source: [
      'Vowpal Wabbit · contextual bandits',
      'https://vowpalwabbit.org/docs/vowpal_wabbit/python/latest/tutorials/python_Contextual_bandits_and_Vowpal_Wabbit.html',
    ],
  },
  mail: {
    name: 'Echo Mailroom',
    rank: 'Beginner',
    topic: 'Delayed feedback',
    reward: 'Echo Envelope',
    story:
      'Three mail sprites arrived with tool receipts. Set the town clock and file only what Koko could know at that moment.',
    example:
      'B chose Archive with probability 1/4 at tick 3. Its verifier returns failure at tick 12. At the tick-10 cutoff its result is still pending.',
    stages: [
      {
        label: 'Dispatch',
        detail: 'Give the request an ID and record its chosen action and original probability.',
      },
      {
        label: 'Join evidence',
        detail:
          'Match a verifier event by request ID. Keep its arrival time alongside the decision time.',
      },
      {
        label: 'Set a cutoff',
        detail:
          'At tick 13 B is a verified failure. C has no event at either cutoff. Dropping pending rows can bias a report.',
      },
    ],
    source: [
      'Vowpal Wabbit · logged examples',
      'https://vowpalwabbit.org/docs/vowpal_wabbit/python/latest/tutorials/off_policy_evaluation.html',
    ],
  },
  weights: {
    name: 'Bellweight Vault',
    rank: 'Intermediate',
    topic: 'Inverse propensity scoring',
    reward: 'Bronze Bellweight',
    story:
      'A bell golem weighs the six supported tickets. Light the matching choices, then choose what each pan should divide by.',
    example:
      'Four logged actions match the target. Their weights are 4/3 each. Three matching successes produce four weighted reward units.',
    stages: [
      {
        label: 'Match',
        detail:
          'The target chooses Scout for Fresh and Archive for Archive. Nonmatching actions get weight zero.',
      },
      {
        label: 'Reweight',
        detail:
          'Divide target probability by logged probability. One matching success at p = 3/4 contributes 4/3.',
      },
      {
        label: 'Normalize',
        detail:
          'IPS divides four by six logged rows. Self-normalized IPS divides four by a total weight of 16/3.',
      },
    ],
    source: ['Li and colleagues · offline replay', 'https://arxiv.org/abs/1003.5956'],
  },
  mirror: {
    name: 'Mirror Mask Hall',
    rank: 'Advanced',
    topic: 'Doubly robust estimation',
    reward: 'Mirror Mask',
    story:
      'A mirror spirit can predict every ticket. Temper its shield with the observed errors from matching tools.',
    example:
      'For row 3, the direct prediction is 3/5, the reward is 0 and the matching weight is 4/3. The corrected piece is 3/5 − 4/5 = −1/5.',
    stages: [
      {
        label: 'Predict',
        detail:
          'Start with the target tool’s reward prediction on every row. Use predictions fit independently of these evaluation outcomes.',
      },
      {
        label: 'Correct',
        detail:
          'For a logged match, add its importance weight times the observed reward minus the prediction for the logged tool.',
      },
      {
        label: 'Average',
        detail:
          'The six corrected pieces sum to 67/15. Divide by six for 67/90. Keep negative and above-one pieces intact.',
      },
    ],
    source: [
      'Dudík, Langford and Li · doubly robust policy evaluation',
      'https://arxiv.org/abs/1103.4601',
    ],
  },
  bridge: {
    name: 'Bridge of Unseen Doors',
    rank: 'Expert',
    topic: 'Policy support and cost',
    reward: 'Moon Bridge Charm',
    story:
      'A moon spirit wants to announce that Archive failed behind the sealed door. Repair the claim and agree on a price before opening the cost ledger.',
    example:
      'For Sealed requests the logger always chose Scout. Archive has zero probability, even though its posted price is known.',
    stages: [
      {
        label: 'Inspect support',
        detail:
          'Look at every action the proposed policy could choose in each context. A positive logging probability is required.',
      },
      {
        label: 'Choose a claim',
        detail:
          'Evaluate just the six supported tickets, or evaluate a new target that chooses Scout in the sealed context. State which population and policy you used.',
      },
      {
        label: 'Price it',
        detail:
          'For the original six tickets, the target’s mean posted cost is two coins. At 1/10 reward unit per coin, IPS utility is 2/3 − 1/5 = 7/15.',
      },
    ],
    source: [
      'Wang, Agarwal and Dudík · limits of off-policy evaluation',
      'https://proceedings.mlr.press/v70/wang17a.html',
    ],
  },
  duel: {
    name: 'Lantern Fox Duel',
    rank: 'Expert',
    topic: 'Off-policy evaluation',
    reward: 'Foxfire Bell',
    story:
      'The lantern fox has shuffled three evidence crates. Push each through the maze to its claim shrine, then strike the gong beside it.',
    example:
      'The standard flag gives you Bell = 2/3, Fan = 67/90 and Moon = ?. Only six tickets support the first two claims. The full target asks for an unseen action.',
    stages: [
      {
        label: 'Read the flag',
        detail:
          'A friend’s flag fixes the behavior probabilities, target choices and board. One context may have no overlap.',
      },
      {
        label: 'Move evidence',
        detail:
          'Each crate bears an estimated value or an unseen mark. Feet and crates occupy real floor tiles. Find space behind a crate to push it.',
      },
      {
        label: 'Ring the gong',
        detail:
          'Seal a crate at a shrine when its value answers that exact claim. Light three shrines to earn the Foxfire Bell and a replayable scroll.',
      },
    ],
    source: [
      'Vowpal Wabbit · off-policy evaluation',
      'https://vowpalwabbit.org/docs/vowpal_wabbit/python/latest/tutorials/off_policy_evaluation.html',
    ],
  },
};
