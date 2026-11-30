const JellyBook = {
  press: {
    name: 'Michi’s jelly press',
    rank: 'Beginner',
    topic: 'Token masks and constrained decoding',
    example:
      'Koko orders a plain A key. One token can hold A and both closing marks. Another token can stop halfway through the word key. The mold judges the whole piece.',
    steps: [
      [
        'Read a prefix',
        'The first piece can stop inside a word if the remaining pieces can still finish it.',
      ],
      [
        'Mask the pieces',
        'After the A, either close the object or add the glow field. Ending now would leave the object open.',
      ],
      [
        'Seal the key',
        'The end token fits only after the whole document is complete. Two token paths can mold exactly the same key.',
      ],
    ],
  },
  rings: {
    name: 'Koko’s nesting lock',
    rank: 'Advanced',
    topic: 'Recursive grammars and bounded recognition',
    example:
      'Koko fits two opening brackets, a cat center and two closing brackets. The stack lock remembers both openings. The one-ring lock stops on the second opening.',
    steps: [
      [
        'Open rings',
        'Each opening bracket creates one obligation to close it later. A single token on the tray can open two rings.',
      ],
      [
        'Fit the center',
        'This little language has one leaf, the quoted word cat. The closing rings come after it.',
      ],
      [
        'Close and seal',
        'Each closing bracket pays one obligation. The end seal needs a leaf and zero outstanding rings.',
      ],
    ],
  },
  inspect: {
    name: 'The midnight order desk',
    rank: 'Expert',
    topic: 'Tool-call contracts, authorization and execution receipts',
    example:
      'Michi sees three Moon seats and approves a request for two. Koko books two before Michi’s tool commits. The first order gets a conflict. A new one-seat order can still succeed.',
    steps: [
      [
        'Read the packet',
        'Wait for a completed tool call and parse its arguments. A refusal or incomplete stream goes back to the mailbox.',
      ],
      [
        'Inspect the order',
        'Check required fields, allowed values, guest permissions and available stock. Five seats fails this schema even if the text is valid JSON.',
      ],
      [
        'Commit and reply',
        'The local tool rechecks stock when it commits. A successful receipt belongs to one operation key. Replaying that order returns the receipt it already made.',
      ],
    ],
  },
};
const JellySources = [
  ['OpenAI Developers · launch post on X', 'https://x.com/OpenAIDevs/status/1820876430764634115'],
  [
    'OpenAI · how structured generation masks tokens',
    'https://openai.com/index/introducing-structured-outputs-in-the-api/',
  ],
  [
    'OpenAI · structured outputs and completion handling',
    'https://developers.openai.com/api/docs/guides/structured-outputs',
  ],
  [
    'Anthropic · strict tool use',
    'https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use',
  ],
  [
    'Anthropic · client tool calls and results',
    'https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works',
  ],
  ['GreatGramma · ICML 2025 paper', 'https://proceedings.mlr.press/v267/park25l.html'],
  ['XGrammar · structured generation paper', 'https://arxiv.org/abs/2411.15100'],
  ['Watch the XGrammar-2 paper talk · ACM', 'https://www.youtube.com/watch?v=DNYhF2PvBJY'],
];
