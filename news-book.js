const NewsBook = {
  copy: {
    name: 'Michi’s copy desk',
    short: 'Copy desk',
    rank: 'Beginner',
    topic: 'Streamed text, tool-argument fragments and call completion',
    verb: 'Sort the first dispatch',
    story:
      'The wire is clacking. Feed its six slips to the right trays, then decide whether the press can ask permission. Try both a whole dispatch and a cut wire.',
    example:
      'Slip five closes the JSON for two copies. The block is still open. If the wire breaks now, the visible headline survives and the print order remains incomplete.',
    stages: [
      ['Show prose', 'Append each text fragment to the headline as soon as it arrives.'],
      ['Buffer by call', 'Keep the arguments together under tc_7 until the call closes.'],
      [
        'Check the seal',
        'Validate the complete arguments, then ask permission. A torn wire yields an interrupted call.',
      ],
    ],
    sources: [
      ['Anthropic streaming events', 'https://code.claude.com/docs/en/agent-sdk/streaming-output'],
      [
        'Pi agent loop at e44181f',
        'https://github.com/earendil-works/pi/blob/e44181f237a1fbe641ce71055a79ff214530aba4/packages/agent/src/agent-loop.ts',
      ],
    ],
  },
  tubes: {
    name: 'The crossed brass tubes',
    short: 'Tube room',
    rank: 'Intermediate',
    topic: 'Parallel calls, result identity and model context',
    verb: 'Patch the tubes',
    story:
      'Two cats order the same tool. Watch the receipts arrive, tap a receipt and send it to its matching call. Reverse the slow pipe for a second shift.',
    example:
      'B finishes at 55 ms. A finishes at 90 ms. The Pi fixture places A’s two-copy result first in the model’s batch because A was the first call.',
    stages: [
      ['Open two calls', 'Both use simulate_print. A is tc_7 and B is tc_8.'],
      [
        'Watch the pipes',
        'The fast result reaches the board first. The tube clock measures an invented schedule.',
      ],
      [
        'Bind results',
        'Match by call ID. Build the batch in the original call order for this Pi fixture.',
      ],
    ],
    sources: [
      [
        'Pi parallel execution',
        'https://github.com/earendil-works/pi/blob/e44181f237a1fbe641ce71055a79ff214530aba4/packages/agent/src/agent-loop.ts',
      ],
      [
        'Anthropic tool result IDs',
        'https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works',
      ],
    ],
  },
  notes: {
    name: 'Koko’s night editor',
    short: 'Night editor',
    rank: 'Intermediate',
    topic: 'Steering, follow-ups and different meanings of a turn',
    verb: 'Ring the editor’s bell',
    story:
      'The first sheet is already in the press. Schedule a blue footer for the next draft, then archive the receipt after that draft is finished.',
    example:
      'The first sheet is gold. A steering note makes turn two blue. The archive note waits in the follow-up basket until the run would otherwise stop.',
    stages: [
      ['Finish tool', 'The running press commits its original gold sheet and appends its result.'],
      ['Read steering', 'Pi collects the steering basket before asking the model again.'],
      [
        'Read follow-up',
        'Once the run would otherwise stop, Pi can read the follow-up basket for another turn.',
      ],
    ],
    sources: [
      [
        'Pi loop and queues',
        'https://github.com/earendil-works/pi/blob/e44181f237a1fbe641ce71055a79ff214530aba4/packages/agent/src/agent-loop.ts',
      ],
      [
        'Claude running-agent input',
        'https://code.claude.com/docs/en/agent-sdk/streaming-vs-single-mode',
      ],
      ['Codex App Server', 'https://learn.chatgpt.com/docs/app-server'],
    ],
  },
  brake: {
    name: 'The red press brake',
    short: 'Press brake',
    rank: 'Advanced',
    topic: 'Permission, cancellation and evidence of a committed effect',
    verb: 'Wind the press',
    story:
      'Run three shifts. Decline one job, interrupt one while it spools, and catch another after the ink lands. Check the permission, tool, turn and receipt lamps.',
    example:
      'Michi pulls the brake after sheet_A lands. The turn ends interrupted and the ledger still holds the sheet. Pulling it while the press spools leaves an empty tray.',
    stages: [
      [
        'Grant or decline',
        'A grant lets the tool start. A decline returns an error result to the model.',
      ],
      [
        'Watch the ledger',
        'At beat four the local press adds a receipt and the printed copies to its ledger.',
      ],
      [
        'Settle the turn',
        'An observed abort may stop a pending print. A later interrupt preserves the committed sheets.',
      ],
    ],
    sources: [
      ['Anthropic Agent SDK permissions', 'https://code.claude.com/docs/en/agent-sdk/permissions'],
      ['Codex turn interruption', 'https://learn.chatgpt.com/docs/app-server'],
    ],
  },
  socket: {
    name: 'The midnight switchboard',
    short: 'Switchboard',
    rank: 'Advanced',
    topic: 'Request IDs, item lifecycles and rebuilding a view',
    verb: 'Restore the wire',
    story:
      'Answer the approval addressed to your client. Repair a torn preview from the terminal item, then ring the turn bell when its own status arrives.',
    example:
      'The approval envelope is numbered 402. Its press item is item_8. The copy item, item_9, supplies the whole string “Two sheets printed at Moon Desk.” The turn later ends interrupted.',
    stages: [
      [
        'Answer request',
        'Reply using JSON-RPC request ID 402. The item ID identifies the press row in this view.',
      ],
      [
        'Restore the row',
        'One preview fragment is missing. Replace its temporary text with the authoritative completed item.',
      ],
      [
        'Read the turn',
        'The terminal turn status is interrupted. Its row may already contain a completed item.',
      ],
    ],
    sources: [
      [
        'Codex App Server protocol',
        'https://github.com/openai/codex/blob/8c04e2529c7793ab55d4d29457f2aef3fbdb4125/codex-rs/app-server/README.md',
      ],
      ['JSON-RPC envelope identity', 'https://www.jsonrpc.org/specification'],
      ['How OpenAI built the App Server', 'https://openai.com/index/unlocking-the-codex-harness/'],
    ],
  },
  edition: {
    name: 'The moon edition',
    short: 'Print & deliver',
    rank: 'Expert',
    topic: 'A runnable harness loop, effect receipts and grounded final reports',
    verb: 'Make a front page',
    story:
      'Choose a headline, desk and ink. Run the local model-and-tool loop one beat at a time. If sheets reach the tray, aim a paper bundle into the right newsroom window.',
    example:
      'An order for two jade copies returns sheet_A. The next model pass reads that observation and reports two. If a late stop interrupts the turn, the tray can still hold two deliverable copies.',
    stages: [
      [
        'Model picks tool',
        'A deterministic desk model turns your five dial settings into a print call.',
      ],
      [
        'Harness runs tool',
        'The local dispatcher checks permission, executes the press and binds the observed result to tc_7.',
      ],
      [
        'Finish and deliver',
        'A completed turn can ask the desk model for a final report. The delivery tray counts the receipts even on interrupted turns.',
      ],
    ],
    sources: [
      [
        'Unrolling the Codex agent loop',
        'https://openai.com/index/unrolling-the-codex-agent-loop/',
      ],
      ['ReAct research paper', 'https://arxiv.org/abs/2210.03629'],
      ['OpenAI harness talk', 'https://www.youtube.com/watch?v=9WiBJRO84yY'],
    ],
  },
};
