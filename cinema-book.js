const CinemaBook = {
  splice: {
    name: 'Michi’s parent reels',
    rank: 'Beginner',
    topic: 'Pi session trees, active ancestry and branch summaries',
    example:
      'Frame 06 summarizes the abandoned blue cut. Its parent is 02. Its fromId points to 05, the cut it describes. Follow the parent to reconstruct the current conversation.',
    steps: [
      [
        'Choose a leaf',
        'Pi records entries with IDs and parent IDs. A leaf selects one branch inside the session.',
      ],
      [
        'Wind to the root',
        'Follow parentId repeatedly, then reverse that list into reading order. A branch summary on the path contributes its own text.',
      ],
      [
        'Project the cut',
        'Moving the leaf changes the selected conversation. A separate action is needed to edit the poster or cancel a submitted print.',
      ],
    ],
  },
  rewind: {
    name: 'Koko’s rewind booth',
    rank: 'Advanced',
    topic: 'Claude Code checkpoints, tracked files and external effects',
    example:
      'Claude edits poster.md. A user later adds “Bring cushions” to the same file. Restoring its earlier snapshot can remove both edits. A separate shell-only ticket-count.txt keeps its 24.',
    steps: [
      [
        'Save the checkpoint',
        'Our checkpoint starts before the evening request. Claude has already tracked poster.md through its file-editing tool.',
      ],
      [
        'Choose the restore',
        'Select conversation, code, both, or summarization. Read the chat and tracked poster after each choice.',
      ],
      [
        'Reconcile the line',
        'Clip a later manual edit before restoring the tracked path. Reapply the desired line and check the external notice receipt separately.',
      ],
    ],
  },
  twins: {
    name: 'The twin-screen première',
    rank: 'Expert',
    topic: 'Codex thread forks, worktrees and idempotent preview receipts',
    example:
      'Two threads fork through the same completed turn. Both inherit that turn. If they write into one directory, a later violet file can replace an earlier coral file whose preview passed.',
    steps: [
      [
        'Fork a thread',
        'The pinned app-server protocol accepts lastTurnId as an inclusive boundary. Forking creates a fresh thread. Resuming continues an existing identity.',
      ],
      [
        'Choose a workspace',
        'Thread history and file storage are separate. Our explicit worktree fixtures each start from the same committed opening slate.',
      ],
      [
        'Compare receipts',
        'The town previewer measures overlap. Match the passing receipt to the file still present, then repeat its operation key to check the renderer’s deduplication contract.',
      ],
    ],
  },
};
const CinemaSources = [
  [
    'Pi · sessions and context',
    'https://github.com/earendil-works/pi/blob/c0b022eb17ddb03ac26adc3772055e1c9840826e/packages/coding-agent/docs/sessions.md',
  ],
  [
    'Pi · parent traversal and branching implementation',
    'https://github.com/earendil-works/pi/blob/c0b022eb17ddb03ac26adc3772055e1c9840826e/packages/coding-agent/src/core/session-manager.ts',
  ],
  [
    'Pi · session format and context assembly',
    'https://github.com/earendil-works/pi/blob/c0b022eb17ddb03ac26adc3772055e1c9840826e/packages/coding-agent/docs/session-format.md',
  ],
  ['Anthropic · Claude Code checkpointing', 'https://code.claude.com/docs/en/checkpointing'],
  [
    'Anthropic · introducing checkpoints',
    'https://www.anthropic.com/news/enabling-claude-code-to-work-more-autonomously',
  ],
  ['OpenAI · Codex CLI reference', 'https://learn.chatgpt.com/docs/cli/reference'],
  [
    'OpenAI · pinned thread fork parameters',
    'https://github.com/openai/codex/blob/6b599f7a8e86d05f98808457b6b1db7e7cfa85ae/codex-rs/app-server-protocol/src/protocol/v2/thread.rs',
  ],
  [
    'OpenAI · pinned app-server protocol guide',
    'https://github.com/openai/codex/blob/6b599f7a8e86d05f98808457b6b1db7e7cfa85ae/codex-rs/app-server/README.md',
  ],
];
