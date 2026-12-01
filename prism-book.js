const PrismBook = {
  kiln: {
    name: 'The clipping kiln',
    rank: 'Beginner',
    topic: 'Symmetric quantization, saturation and rounding',
    verb: 'Cut the first shard',
    story:
      'Four glass measurements need a home on a rail with fifteen stops. Slide the cutter to the nearest available code.',
    example:
      'At scale 0.2, a shard measuring −0.74 sits closest to code −4. Its fired value is −0.80, so the error is −0.06.',
    steps: [
      ['Limit the range', 'Clip the input to [−1.4, 1.4]. A shard at −1.60 stops at −1.40.'],
      [
        'Choose a code',
        'Divide by step 0.2 and round to the nearest integer. At an exact tie this kiln rounds away from zero.',
      ],
      [
        'Read the glass',
        'Multiply the code by 0.2. The four signed errors are +0.20, −0.06, +0.04 and −0.02.',
      ],
    ],
    ref: [
      'Post-training quantization guide',
      'https://developer.nvidia.com/blog/optimizing-llms-for-performance-and-accuracy-with-post-training-quantization/',
    ],
  },
  sun: {
    name: 'West window, moon window',
    rank: 'Intermediate',
    topic: 'Activation-aware calibration, weight error and distribution shift',
    verb: 'Aim the sunlight',
    story:
      'Michi has two panes and three test lamps. Try both panes under each lamp and hang the one with the least error.',
    example:
      'Weights [0.2, 1.6] receive west light [10, 0.1]. Full glass produces 2.16. The narrow pane makes 2.14 and the wide pane makes about 2.446.',
    steps: [
      [
        'Measure the cuts',
        'The wide range keeps 1.6 exact. The narrow range keeps 0.2 exact. Squared weight error favors the wide pane.',
      ],
      [
        'Move the light',
        'The first input channel dominates under west light. A small error there becomes a large error in the output.',
      ],
      [
        'Test a new ray',
        'Under moon light [0, 10], the second channel matters. The narrow pane now gives 14 instead of 16.',
      ],
    ],
    ref: ['AWQ paper and author presentation', 'https://hanlab.mit.edu/projects/awq'],
  },
  rows: {
    name: 'The outlier skylight',
    rank: 'Advanced',
    topic: 'Per-output-channel scales and a high-precision outlier path',
    verb: 'Cut a skylight',
    story:
      'Two ribbons of glass share a cutter. Keep the faint row visible, then route one bright ray through the clear skylight.',
    example:
      'One scale of 1 erases [0.1, 0.2]. A separate row scale of 0.2/7 restores about [0.1143, 0.2]. For a different pane, one exceptional activation needs its own path.',
    steps: [
      ['Cut by row', 'Give each output row its own step. The two rows cost two scale records.'],
      [
        'Split the beam',
        'The bright feature at 6.5 exceeds the low-path threshold of 6. Let that feature use the clear, high-precision pane.',
      ],
      [
        'Rejoin the light',
        'The regular contributions cancel: 0.5 × 2 − 0.25 × 4 = 0. The high path adds 6.5 × (−1.5) = −9.75.',
      ],
    ],
    ref: ['LLM.int8() paper', 'https://arxiv.org/abs/2208.07339'],
  },
  parcel: {
    name: 'The nibble parcel',
    rank: 'Intermediate',
    topic: 'Signed codes, packed nibbles, group scale metadata and padding',
    verb: 'Wrap a parcel',
    story:
      'Stamp eight little windows into a byte, then pack one thousand weights for the ferry under its 568-byte limit.',
    example:
      'The nibbles for −4 and +6 are 1100 and 0110. With the first code in the high nibble, their parcel is 11000110, or 0xC6.',
    steps: [
      [
        'Press two codes',
        'Four bits per signed code put two codes in a byte. The classroom cutter uses −7 through +7.',
      ],
      [
        'Add scale labels',
        'One thousand codes occupy 500 bytes. Groups of 32 need ceiling(1000/32) = 32 two-byte FP16 scales.',
      ],
      [
        'Weigh the parcel',
        'Tightly packed codes and scales total 564 bytes. Padding out the last group adds 12 more bytes to this format.',
      ],
    ],
    ref: ['QLoRA and quantization metadata', 'https://arxiv.org/abs/2305.14314'],
  },
  cache: {
    name: 'The tide-glass shelves',
    rank: 'Advanced',
    topic: 'Weight memory, KV-cache growth, concurrent sessions and scale overhead',
    verb: 'Stack the tides',
    story:
      'Michi and Koko share the loaded model. Each new token adds one more piece of key/value state to that guest’s shelf.',
    example:
      'Two layers × two KV heads × four dimensions × two arrays give 32 scalars per token. Ten FP16 tokens take 640 bytes. In our packed layout the same ten take 160 code bytes and 160 scale bytes.',
    steps: [
      [
        'Hang one model',
        'Choose full weights at 2,000 bytes or the 564-byte parcel. Both sessions share this cost.',
      ],
      [
        'Count new tokens',
        'Each full cache token adds 64 bytes. The tiny 4-bit layout adds 16 code bytes and 16 bytes of scale metadata.',
      ],
      [
        'Check the shelf',
        'Use the combined lengths of all active sessions. Forty compressed tokens plus packed weights use 1,844 bytes.',
      ],
    ],
    ref: ['KIVI cache quantization paper', 'https://proceedings.mlr.press/v235/liu24bz.html'],
  },
  bells: {
    name: 'The prism bell courier',
    rank: 'Expert',
    topic: 'Evaluating quantized agent tool calls, terminal state and precision fallback',
    verb: 'Run the bell route',
    story:
      'Choose a pane for the dispatch policy. Deliver to three town windows, inspect which bells actually rang, then use one clear-glass rescue on a replay.',
    example:
      'At the west window, the original model gives bell 8 a score of 2.16 against bell 3’s 2.30. The wide pane predicts 2.446 for bell 8. Its JSON parses, but it rings the wrong bell.',
    steps: [
      [
        'Score an action',
        'Multiply the quantized weight pair by this guest’s ray. Compare the result with the other bell’s fixed score.',
      ],
      [
        'Run the tool',
        'The courier emits a JSON argument and the tiny harness checks its permitted bell number. Both bell 3 and bell 8 pass the schema.',
      ],
      [
        'Inspect the town',
        'The observed bell must match the original policy’s destination. Record all three outcomes and spend at most one full-precision rescue on replay.',
      ],
    ],
    ref: [
      'Engineering guide to precision and accuracy',
      'https://developer.nvidia.com/blog/optimizing-llms-for-performance-and-accuracy-with-post-training-quantization/',
    ],
  },
};
