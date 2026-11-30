/* Each reappearance alternates between two small transfer problems. */
const MailCards = [
  {
    id: 'tools',
    topic: 'Tool use',
    title: 'The flour scale',
    ref: ['Toolformer', 'https://arxiv.org/abs/2302.04761'],
    play: 'maker.html#repair',
    options: ['Calculator', 'Weather gauge', 'Timetable'],
    correct: 0,
    cases: [
      [
        'Three baskets hold seven buns each. Add four loose buns. Which tool can calculate the total, and what should it return?',
        25,
        '3 × 7 + 4 = 25.',
      ],
      [
        'Five trays hold six biscuits each. Two break. Which tool fits, and how many remain?',
        28,
        '5 × 6 − 2 = 28.',
      ],
    ],
    stages: [
      ['Choose', 'Select a tool whose contract accepts the needed inputs.'],
      ['Call', 'Give it the count expression for this guest.'],
      ['Observe', 'Read the returned number before telling the guest.'],
    ],
  },
  {
    id: 'cache',
    topic: 'Response caching',
    title: 'Tea for repeat guests',
    ref: ['GPTCache', 'https://openreview.net/forum?id=ivwM8NwM4Z'],
    play: 'dream.html#loom/2',
    options: ['Serve a fresh, permitted hit', 'Reuse across any guest', 'Reuse an expired reply'],
    correct: 0,
    cases: [
      [
        'Of 12 orders, five exact-key hits and three additional similarity hits have valid scope and freshness. Which hits may be served, and how many orders still need the model?',
        4,
        '12 − 5 − 3 = 4 model calls.',
      ],
      [
        'Of nine orders, four pass the cache checks. One more looks similar but has expired. Which hit rule applies, and how many need new calls?',
        5,
        'Only four qualify. 9 − 4 = 5 fresh calls.',
      ],
    ],
    stages: [
      ['Look up', 'Exact or similar inputs can suggest cached answers.'],
      ['Check scope', 'Verify freshness and who may use the answer.'],
      ['Count misses', 'Only accepted hits avoid a model call in this fixture.'],
    ],
  },
  {
    id: 'harness',
    topic: 'Harness feedback',
    title: 'The repair receipt',
    ref: ['OpenAI · Harness engineering', 'https://openai.com/index/harness-engineering/'],
    play: 'maker.html#repair',
    options: ['A generic red light', 'Named checks and diagnostics', 'An untested guess'],
    correct: 1,
    cases: [
      [
        'Koko runs three checks after each of four patches. Which feedback should return to the agent, and how many check executions occur?',
        12,
        '4 patches × 3 checks = 12 executions.',
      ],
      [
        'Michi makes five edits and runs two checks per edit. What feedback helps the next turn, and how many executions occur?',
        10,
        '5 edits × 2 checks = 10 executions.',
      ],
    ],
    stages: [
      ['Edit', 'The agent changes one local artifact.'],
      ['Run checks', 'The harness executes each declared check for every revision.'],
      ['Return evidence', 'A named failure and diagnostic can guide the next edit.'],
    ],
  },
  {
    id: 'swarm',
    topic: 'Parallel agents',
    title: 'Three pier scouts',
    ref: [
      'Anthropic · Multi-agent research system',
      'https://www.anthropic.com/engineering/multi-agent-research-system',
    ],
    play: 'harbor.html#sail/three-piers',
    options: ['Wait for all assigned pier slips', 'Publish the fastest slip', 'Add every duration'],
    correct: 0,
    cases: [
      [
        'Three independent scouts start together. They take 3, 5 and 7 ticks. Joining evidence takes 2 more. Which join rule meets the assignment, and what is total elapsed time?',
        9,
        'max(3, 5, 7) + 2 = 9 ticks.',
      ],
      [
        'Two parallel scouts take 4 and 8 ticks. Cross-checking their results takes 3 more. What join rule preserves both reports, and how many ticks elapse?',
        11,
        'max(4, 8) + 3 = 11 ticks.',
      ],
    ],
    stages: [
      ['Split', 'Give each independent scout a distinct source.'],
      ['Wait', 'The slower required branch determines when the join can begin.'],
      ['Join', 'Add the time to compare the returned evidence.'],
    ],
  },
  {
    id: 'memory',
    topic: 'Agent memory',
    title: 'The tiny satchel',
    ref: ['MemGPT', 'https://arxiv.org/abs/2310.08560'],
    play: 'dream.html#suitcase/1',
    options: [
      'Assume the model recalls it',
      'Retrieve the needed archived note',
      'Discard every old note',
    ],
    correct: 1,
    cases: [
      [
        'Michi owns seven notes. Four can stay in active context. What should she do when an archived note matters, and how many notes are outside active context?',
        3,
        '7 − 4 = 3 notes outside. Retrieve the relevant one, freeing space if needed.',
      ],
      [
        'Koko has nine notes and five active slots. How can an archived note help, and how many notes currently live outside?',
        4,
        '9 − 5 = 4 notes outside the active window.',
      ],
    ],
    stages: [
      ['Store', 'Keep notes across the working and external tiers.'],
      ['Retrieve', 'Select a relevant archived note for the current query.'],
      ['Fit', 'Account for the active window before inserting it.'],
    ],
  },
  {
    id: 'retrieve',
    topic: 'Dense retrieval',
    title: 'The compass shelf',
    ref: ['Dense Passage Retrieval', 'https://aclanthology.org/2020.emnlp-main.550/'],
    play: 'stacks.html#find/1',
    options: ['Prefer note A', 'Prefer note B', 'Always use both'],
    correct: 1,
    cases: [
      [
        'Query [1, 2], note A [2, 0], note B [1, 2]. Which wins by dot product, and what is its score?',
        5,
        'A = 2. B = 1 × 1 + 2 × 2 = 5.',
      ],
      [
        'Query [2, 1], note A [1, 1], note B [2, 2]. Which wins by dot product, and what is its score?',
        6,
        'A = 3. B = 2 × 2 + 1 × 2 = 6.',
      ],
    ],
    stages: [
      ['Encode', 'Give the query and each candidate a vector.'],
      ['Score', 'Multiply matching coordinates and sum the products.'],
      ['Inspect', 'Read the winning candidate to verify it answers the question.'],
    ],
  },
  {
    id: 'eval',
    topic: 'Agent evaluation',
    title: 'The test kitchen',
    ref: ['SWE-bench', 'https://arxiv.org/abs/2310.06770'],
    play: 'trials.html#verify/1',
    options: [
      'Count every applied patch',
      'Count submissions',
      'Count tasks passing required tests',
    ],
    correct: 2,
    cases: [
      [
        'Eight tasks receive patches. Six patches apply, and three pass all required tests. Which rule measures resolved tasks, and what percentage resolved?',
        37.5,
        '3 ÷ 8 × 100 = 37.5 percent.',
      ],
      [
        'Ten tasks receive patches. Eight patches apply, and four pass all required tests. Which rule measures resolution, and what percentage resolved?',
        40,
        '4 ÷ 10 × 100 = 40 percent.',
      ],
    ],
    stages: [
      ['Run fixtures', 'Attempt the same defined task set.'],
      ['Grade', 'Check each task’s required behavioral and regression tests.'],
      ['Report', 'Divide resolved tasks by the full attempted task count.'],
    ],
  },
  {
    id: 'serve',
    topic: 'Inference serving',
    title: 'The Moonbeam platform',
    ref: ['PagedAttention', 'https://arxiv.org/abs/2309.06180'],
    play: 'midway.html#rail/2',
    options: [
      'Release the finished request’s blocks',
      'Free all active requests',
      'Keep all blocks forever',
    ],
    correct: 0,
    cases: [
      [
        'Ten equal KV blocks are available. A occupies four and B occupies three, without sharing. B finishes. What should the allocator do, and how many blocks are now free?',
        6,
        '10 − 4 = 6 free blocks after B returns its three.',
      ],
      [
        'A worker has twelve blocks. A uses five and B uses four. A finishes. What action fits, and how many blocks become available in total?',
        8,
        '12 − 4 = 8 free blocks with only B active.',
      ],
    ],
    stages: [
      ['Allocate', 'Assign blocks to active sequences in this simplified pool.'],
      ['Finish', 'A sequence releases its unshared blocks.'],
      ['Count', 'Subtract the remaining occupied blocks from total capacity.'],
    ],
  },
];
if (typeof module === 'object' && module.exports) module.exports = MailCards;
