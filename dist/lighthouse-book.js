const LighthouseBook = {
  beam: {
    name: 'The nine-buoy mail run',
    rank: 'Beginner',
    topic: 'Evidence position, reading windows and oracle controls',
    example:
      'Michi moves a ferry slip from buoy 2 to buoy 5. The same nine slips still fit the log. A reader that opens only the outer two pages at each end can no longer cite it.',
    steps: [
      [
        'Sail to a buoy',
        'The log is ordered by buoy number. Visit a buoy and inspect its stamped date, route, field and value.',
      ],
      [
        'Move one clue',
        'Reorder the same nine slips. Keep the question, answer, distractors and reader fixed.',
      ],
      [
        'Check the controls',
        'Give the same reader only the answer slip for the oracle control. Close the book for a second control and record abstentions.',
      ],
    ],
  },
  fog: {
    name: 'Koko’s fog machine',
    rank: 'Intermediate',
    topic: 'Length, hard distractors and controlled context evaluation',
    example:
      'A five-slip log has the current entry at buoy 3. Add six slips on each side and it moves to buoy 9. A reader limited to the first six slips can now miss it.',
    steps: [
      [
        'Load the log',
        'A slip contains five fields. We count fields and slips in this teaching fixture. Actual language-model token counts depend on the tokenizer.',
      ],
      [
        'Change one dial',
        'Add neutral slips symmetrically around the clue. In a separate trial keep nine slips and replace two neutral entries with former lens assignments.',
      ],
      [
        'Trace the miss',
        'The quick reader opens the first six slips and accepts the first matching lens entry. The dated reader uses the same six slots and checks whether each entry is current.',
      ],
    ],
  },
  relay: {
    name: 'The three-knot ferry',
    rank: 'Advanced',
    topic: 'Single lookup, multi-value retrieval and multi-hop tracing',
    example:
      'A dock points to locker 6. The locker holds a jade key. The jade key opens the coral lamp. Delivering coral requires all three signed slips.',
    steps: [
      [
        'Inspect the same log',
        'One ledger supports three questions. Each buoy carries an entry and a source stamp. Former assignments remain visible.',
      ],
      [
        'Tie the knots',
        'Fetch a locker with one edge, collect both flags as a set, then follow dock → locker → key → lamp.',
      ],
      [
        'Seal evidence',
        'Pair the delivered values with the IDs of the records you used. Both the value set and the source set must match.',
      ],
    ],
  },
  bottle: {
    name: 'Message in a bottle',
    rank: 'Expert',
    topic: 'Agent compaction, evidence survival and reader failure attribution',
    example:
      'The summary keeps the dock’s locker and the key’s lamp, but loses the locker-to-key edge. Even a three-hop reader stops. Put the missing slip into a fresh bottle and compare again.',
    steps: [
      [
        'Freeze the voyage',
        'The raw log, question and answer stay fixed. Save the exact slips visible at each answer turn.',
      ],
      [
        'Bottle three slips',
        'A context policy chooses which slips reach the answerer. A missing edge leaves a break even when the reader can take three steps.',
      ],
      [
        'Test the reader',
        'Keep the repaired bottle fixed and reduce the reader to one hop. This time all the necessary evidence survived. Inspect the partial path to locate the failure.',
      ],
    ],
  },
};
const LighthouseSources = [
  [
    'Andrej Karpathy · context engineering on X',
    'https://x.com/karpathy/status/1937902205765607626',
  ],
  ['Lost in the Middle · position study and controls', 'https://arxiv.org/html/2307.03172'],
  ['Liu et al. · released code and data', 'https://github.com/nelson-liu/lost-in-the-middle'],
  ['RULER v3 · task families and Table 3', 'https://arxiv.org/html/2404.06654#S4.T3'],
  ['NVIDIA · RULER implementation', 'https://github.com/NVIDIA/RULER'],
  [
    'Anthropic · effective context engineering',
    'https://www.anthropic.com/research/effective-context-engineering-for-ai-agents',
  ],
  [
    'OpenAI · compaction and the agent environment',
    'https://openai.com/index/equip-responses-api-computer-environment/',
  ],
  ['OpenAI Build Hour · agent memory patterns', 'https://www.youtube.com/watch?v=WsGVXiWzTpI'],
];
