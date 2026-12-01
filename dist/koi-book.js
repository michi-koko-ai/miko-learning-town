const KoiBook = {
  ripple: {
    name: 'The porcelain shallows',
    rank: 'Beginner',
    topic: 'Incremental UTF-8 decoding and SSE framing',
    foe: 'Crackle Slime',
    sprite: 'slime',
    relic: 'Koi-scale charm',
    story:
      'The glaze is still wet! A jelly has swallowed the koi painted on Koko’s festival bowl. Trace the three numbered shards from left to right and put them through one brush.',
    example:
      '鯉 is one character. Its UTF-8 bytes arrive as E9, AF and 89. A decoder that remembers the unfinished character can paint 鯉 when the third byte arrives.',
    stages: [
      ['Catch', 'The wire can break a character anywhere. E9 arrives alone.'],
      ['Carry', 'Keep E9 and AF inside the same streaming decoder.'],
      ['Paint', '89 finishes 鯉. Two data lines and a blank line deliver the Moon bowl event.'],
    ],
    source: [
      'WHATWG · event streams',
      'https://html.spec.whatwg.org/multipage/server-sent-events.html#event-stream-interpretation',
    ],
  },
  tails: {
    name: 'The twin-tail wheel',
    rank: 'Intermediate',
    topic: 'Interleaved function arguments and call identity',
    foe: 'Ribbon Nekomata',
    sprite: 'nekomata',
    relic: 'Twin-spool sash',
    story:
      'A two-tailed cat has tangled the sign maker’s scroll with the lamp maker’s. Read each shard’s item ID and catch it on the matching wheel before sealing the pottery.',
    example:
      'The shard “am” belongs to fc_9. Appending it to fc_7 would paint a lamp color on the bowl. The two buffers can grow in alternating turns.',
    stages: [
      [
        'Open',
        'Keep a pot for each item in this response. fc_7 paints a sign and fc_9 colors a lamp.',
      ],
      [
        'Route',
        'Use item_id on each argument delta to find its pot. Check output_index against its start event.',
      ],
      [
        'Seal',
        'Compare the finished strings to each authoritative arguments.done event and validate each tool’s input.',
      ],
    ],
    source: [
      'OpenAI · streaming function calls',
      'https://developers.openai.com/api/docs/guides/function-calling#streaming',
    ],
  },
  kiln: {
    name: 'The broken-rim kiln',
    rank: 'Advanced',
    topic: 'Cancellation, late events and fresh attempts',
    foe: 'Cinder Tanuki',
    sprite: 'tanuki',
    relic: 'Ember bell',
    story:
      'The kiln is cooling and its maker has cancelled the order. Ring the stop bell, catch a late shard in the ash tray, and relight the kiln with a clean pot.',
    example:
      'Attempt dusk receives {"text":" and is cancelled. A later roof tile contains 鯉. Mixing it into a new attempt would let an abandoned order write into the next guest’s bowl.',
    stages: [
      ['Cancel', 'Close dusk locally. Its one unfinished call has no complete inputs.'],
      ['Quarantine', 'A late delta still names the old response. Leave the new wheel untouched.'],
      [
        'Retry',
        'Start dawn with new buffers. The town fixture reuses item numbers to show why attempt scope matters.',
      ],
    ],
    source: [
      'OpenAI · streaming responses',
      'https://developers.openai.com/api/docs/guides/streaming-responses',
    ],
  },
  dragon: {
    name: 'The echo-dragon vault',
    rank: 'Expert',
    topic: 'Response completion, result linkage and idempotent effects',
    foe: 'Moon-Glaze Dragon',
    sprite: 'dragon',
    relic: 'Golden koi bowl',
    story:
      'The dragon copies every kiln slip. Read the seals, light the festival lantern, and answer its echo with the receipt for the same lamp.',
    example:
      'Item fc_9 carries the lamp’s argument fragments. Return its result to call_gold. Even if another attempt has a fresh provider call ID, the festival still ordered this particular lamp once.',
    stages: [
      [
        'Reconcile',
        'An arguments seal ends one buffer. A final item and successful response let this classroom harness release the validated order.',
      ],
      [
        'Deliver',
        'The local result goes back with call_id call_gold. fc_9 was its streaming item ID.',
      ],
      [
        'Remember',
        'Record the festival lamp job and its slip together. A retry can return that slip without lighting the lamp again.',
      ],
    ],
    source: [
      'OpenAI · function call outputs',
      'https://developers.openai.com/api/docs/guides/function-calling',
    ],
  },
};
if (typeof module !== 'undefined' && module.exports) module.exports = KoiBook;
