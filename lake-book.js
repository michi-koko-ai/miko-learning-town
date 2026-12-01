const LakeBook = {
  reeds: {
    name: 'The Reed Lantern Dock',
    rank: 'Beginner',
    topic: 'Streaming previews and the tool release boundary',
    foe: 'Reed Minnow',
    reward: 'Reed-scale pin',
    waves: ['first', 'single'],
    example:
      'Koko sees {"color":"am on the brush. The word could still change. When both the tool and its enclosing message finish successfully, one validated amber lamp can be released.',
    stages: [
      [
        'Read',
        'Follow one lamp request through the mirror. The trace is paused at the last visible event.',
      ],
      [
        'Carry',
        'A partial argument is enough to sketch the lamp for a preview. Keep the tool in the harness.',
      ],
      [
        'Fire',
        'When the fixture closes successfully, match the tool result to its original call and light the lamp.',
      ],
    ],
  },
  bells: {
    name: 'The Bellmaker’s Reflection',
    rank: 'Intermediate',
    topic: 'Block completion, message termination and truncation',
    foe: 'Bellfin',
    reward: 'Porcelain bell',
    waves: ['sealed', 'short', 'single'],
    example:
      'The kiln has parsed mint at content_block_stop. The message is still open. A different attempt ends at its output limit and releases zero tools in the town’s policy.',
    stages: [
      [
        'Seal a pot',
        'Validate the complete arguments at block end. The run can still change state.',
      ],
      [
        'Read the reason',
        'Anthropic max_tokens or Pi length identifies a turn cut short at its output limit.',
      ],
      [
        'Take the receipt',
        'Only a successful tool turn with reconciled calls reaches the Fire dock in this harness.',
      ],
    ],
  },
  twins: {
    name: 'The Twin-Tail Causeway',
    rank: 'Advanced',
    topic: 'Provider block indexes and tool-result identity',
    foe: 'Two-Tail Carp',
    reward: 'Twin-moon brooch',
    waves: ['braid', 'pairSign', 'pairLamp'],
    example:
      'The sign and the lamp use different blocks. Pi’s contentIndex routes a changing preview. At return time the lamp answer carries toolCallId in Pi or tool_use_id in Anthropic.',
    stages: [
      [
        'Bind',
        'Write each argument shard into the buffer for its block index. Pi can interleave block updates.',
      ],
      ['Validate', 'Compare the two resulting orders. The sign has text. The lamp has a color.'],
      [
        'Address',
        'Pick the provider return address for the requested order. The block index and the other tool’s ID each lead elsewhere.',
      ],
    ],
  },
  eclipse: {
    name: 'The Eclipse Torii',
    rank: 'Expert',
    topic: 'Invalid inputs, late events and cross-attempt effect receipts',
    foe: 'Moon-Mirror Carp',
    reward: 'Moonlit ferry seal',
    waves: ['invalid', 'late', 'retry', 'echo'],
    example:
      'Michi shelves a bad glaze and catches a late tile from a cancelled turn. Two later calls request the same festival lamp with different IDs. Both replies carry the same local slip, and one lamp lights.',
    stages: [
      ['Shelve', 'Keep an invalid order and a cancelled attempt away from the working kiln.'],
      [
        'Retry',
        'Begin a fresh attempt, validate the complete lamp call and record the stable festival order.',
      ],
      [
        'Answer the echo',
        'Match the second call’s own result address. Reuse the town receipt for the same order and arguments.',
      ],
    ],
  },
};
if (typeof module !== 'undefined' && module.exports) module.exports = LakeBook;
