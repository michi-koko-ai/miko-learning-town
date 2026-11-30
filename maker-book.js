window.MakerBook = {
  sorter: {
    title: 'Parcel Patchboard',
    rank: 'Beginner',
    topic: 'Conditional routing and human review',
    cat: 'Michi',
    goal: 'Connect each parcel tag to a bench. Wrap ordinary parcels, ask the owner about fragile ones, and hold unknown parcels. Respect the returned decision.',
    ports: { ordinary: 'Ordinary tag', fragile: 'Fragile tag', unknown: 'Unknown tag' },
    labels: { wrap: 'Wrap it', ask: 'Ask owner', hold: 'Hold it' },
    example:
      'At the bakery, a paid order goes to the oven. An unpaid order waits at the till. One router reads the payment flag and picks one next station. Try the same idea with parcel tags.',
    stages: [
      ['Read state', 'The arrival includes a parcel tag. Reading it leaves the package untouched.'],
      [
        'Route',
        'The wire attached to that tag chooses one next bench. Asking the owner pauses the run.',
      ],
      [
        'Apply result',
        'An approved request can be wrapped. A declined request stays on the shelf.',
      ],
    ],
    refs: [
      [
        'LangGraph · Conditional edges',
        'https://docs.langchain.com/oss/python/langgraph/graph-api',
      ],
      [
        'Anthropic · Building effective agents',
        'https://www.anthropic.com/research/building-effective-agents',
      ],
    ],
  },
  repair: {
    title: 'Koko’s Bell Mechanic',
    rank: 'Advanced',
    topic: 'Building a bounded model–tool loop',
    cat: 'Koko',
    goal: 'Give Koko a gauge, a tuning peg, a bell test and a way to finish. The planner must read first, adjust one mark at a time, verify the pitch and report before its turn budget runs out.',
    ports: {
      sense: 'Observe pitch',
      adjust: 'Lower pitch',
      listen: 'Check result',
      report: 'Report result',
      limit: 'Turn budget',
    },
    labels: {
      read: 'Read gauge',
      turn: 'Turn peg',
      test: 'Ring test bell',
      finish: 'Finish report',
      3: '3 turns',
      5: '5 turns',
      8: '8 turns',
    },
    example:
      'A green lamp reads two marks too bright. Read 2 → dim once → test gives 1 → dim again → test gives 0 → report. Each observation informs the next choice. The workshop substitutes a deterministic planner for model inference.',
    stages: [
      [
        'Choose an action',
        'An agent harness asks a model for the next action. Here a visible rules-based planner requests a tool from the patchboard.',
      ],
      [
        'Execute tool',
        'The selected adapter runs locally and records the result. A successful adjustment alone does not verify the pitch.',
      ],
      [
        'Feed back',
        'A failed test sends the observed offset to the planner. A passing test allows a report. The turn budget also stops the loop.',
      ],
    ],
    refs: [
      [
        'OpenAI · Unrolling the Codex agent loop',
        'https://openai.com/index/unrolling-the-codex-agent-loop/',
      ],
      [
        'Anthropic · How Claude Code works',
        'https://code.claude.com/docs/en/how-claude-code-works',
      ],
      [
        'Pi · Agent core source',
        'https://github.com/earendil-works/pi/blob/main/packages/agent/src/agent-loop.ts',
      ],
      [
        'Mario Zechner · Building pi in a World of Slop (talk)',
        'https://www.youtube.com/watch?v=RjfbvDXpFls',
      ],
      [
        'OpenAI Developers · Subagent context (X post)',
        'https://x.com/OpenAIDevs/status/2033637455136731431',
      ],
    ],
  },
  relay: {
    title: 'The Ink That Survived',
    rank: 'Expert',
    topic: 'Checkpoint replay and idempotent effects',
    cat: 'Michi',
    goal: 'Recover a lost reply with the same thread. Give each parcel one physical receipt, even when its print node executes again. Check two different parcels for collisions.',
    ports: { thread: 'Resume thread', key: 'Printer key', printer: 'On repeated key' },
    labels: {
      original: 'Original thread',
      new: 'Fresh thread',
      parcel: 'Parcel ID',
      attempt: 'Attempt ID',
      desk: 'Desk name',
      reuse: 'Return saved receipt',
      print: 'Print another copy',
    },
    example:
      'The juice stand stamped ticket J-4, then lost its reply. Retrying with J-4 retrieves stamp 1. A second order J-5 gets stamp 2. A key shared by the entire stand would confuse the two orders.',
    stages: [
      [
        'Checkpoint',
        'The graph records the next node and parcel before calling the printer. Its snapshot has no receipt yet.',
      ],
      [
        'Lose the reply',
        'The printer adds ink to its separate ledger. Losing the reply leaves the last graph snapshot unchanged.',
      ],
      [
        'Replay',
        'Restoring the thread re-enters the print node. The destination can return the existing receipt for the same business operation.',
      ],
    ],
    refs: [
      [
        'LangGraph · Interrupts and replay',
        'https://docs.langchain.com/oss/javascript/langgraph/interrupts',
      ],
      [
        'LangGraph · Persistence',
        'https://docs.langchain.com/oss/javascript/langgraph/persistence',
      ],
      [
        'AWS Builders’ Library · Safe retries with idempotent APIs',
        'https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/',
      ],
    ],
  },
};
