const ArchiveBook = {
  pack: {
    name: 'The evidence satchel',
    rank: 'Beginner',
    topic: 'Selecting dated, source-grounded memories',
    goal: 'Pack the smallest set of original notes that supports the answer. Leave the satchel empty when the archive is silent.',
    example:
      'Two dated slips say that four lanterns arrived and one more arrived without any being used. Both slips support a stock count of five. A copied reminder adds no new observation.',
    stages: [
      ['Check scope', 'Match the guest and cutoff date before opening a record.'],
      ['Pack evidence', 'Pick each original observation needed to establish the answer.'],
      [
        'Abstain',
        'For a question with no recorded answer, send the empty satchel and say the archive has insufficient evidence.',
      ],
    ],
    refs: [
      ['LoCoMo · Annotated conversational memory', 'https://aclanthology.org/2024.acl-long.747/'],
      [
        'LongMemEval · Benchmark and evidence sessions',
        'https://github.com/xiaowu0162/LongMemEval',
      ],
    ],
  },
  lenses: {
    name: 'Michi’s twin lenses',
    rank: 'Advanced',
    topic: 'Separating retrieval and reader failures',
    goal: 'Run the ordinary search and reopen the case with curator-supplied evidence. Exchange the reader and use the four observed results to diagnose the fixture.',
    example:
      'A lighthouse keeper has two battery receipts, 6 and 3. A search that delivers only the second receipt gives even a careful reader too little information. An oldest-only reader also fails with both receipts. Giving both receipts to the careful reader fixes both faults.',
    stages: [
      ['Baseline', 'Observe what was retrieved and what the reader answered.'],
      ['Swap evidence', 'Keep the reader fixed and supply the labeled evidence set.'],
      [
        'Swap reader',
        'Try a reader that applies this task’s rule on each evidence lane. A controlled change shows which repair was sufficient on this case.',
      ],
    ],
    refs: [
      ['LongMemEval · Oracle evidence split', 'https://github.com/xiaowu0162/LongMemEval'],
      [
        'Anthropic · Demystifying evals for AI agents',
        'https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents',
      ],
    ],
  },
  regatta: {
    name: 'The six-case regatta',
    rank: 'Expert',
    topic: 'Memory benchmark design and slice metrics',
    goal: 'Run a baseline, tune the memory policy, and qualify on six fixtures. Check answer accuracy, source coverage, abstention and read boundaries separately.',
    example:
      'A fixture suite has five answerable questions and one missing fact. A system can get six texts right while reading another guest’s records. The reading-boundary check still fails. Evidence coverage uses five as its denominator.',
    stages: [
      ['Fix the tasks', 'Freeze the corpus, six questions, cutoff and scoring rules for this run.'],
      [
        'Execute both lanes',
        'Run retrieval and reading for every question, then rerun the same reader on labeled evidence.',
      ],
      [
        'Audit slices',
        'Inspect individual receipts and separate counts. One fixture per slice teaches the distinction and gives no stable ranking of real models.',
      ],
    ],
    refs: [
      ['LongMemEval · ICLR paper', 'https://arxiv.org/abs/2410.10813'],
      ['LoCoMo · ACL paper', 'https://aclanthology.org/2024.acl-long.747/'],
      ['LoCoMo · ACL conference presentation', 'https://aclanthology.org/2024.acl-long.747.mp4'],
      [
        'Di Wu · LongMemEval presentation slides',
        'https://drive.google.com/file/d/1q1QYZm3SzLT8yp9o6PDrkDvbjqkCruRC/view?usp=sharing',
      ],
    ],
  },
};
if (typeof module === 'object' && module.exports) module.exports = ArchiveBook;
