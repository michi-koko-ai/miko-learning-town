const RadioBook = {
  turn: {
    name: 'Michi’s pause dial',
    rank: 'Beginner',
    topic: 'Voice activity, chunk boundaries and manual turns',
    example:
      'Michi’s last voiced sample ends at 735 ms. Add 300 ms of quiet, then round up to the next 20 ms receive boundary. The earliest bell is 1,040 ms.',
    steps: [
      [
        'Read the clip',
        'The 37th 20 ms chunk covers the end of the meow. Each chunk contains 320 samples at 16 kHz.',
      ],
      [
        'Wait for quiet',
        'The silence timer starts at the acoustic end. A mid-phrase pause can also trip it.',
      ],
      [
        'Commit a turn',
        'Our automatic detector closes on its qualifying chunk. In manual mode the operator releases, commits the captured input and asks for a reply.',
      ],
    ],
  },
  patch: {
    name: 'Koko’s patch bay',
    rank: 'Intermediate',
    topic: 'Chained and native speech routes, time to first heard audio',
    example:
      'The turn closes at 1,040 ms. A stabilized transcript takes 120 more ms. Text, synthesis and playout add 180, 100 and 60 ms. The first sound reaches the guest at 1,500 ms.',
    steps: [
      [
        'Wire the request',
        'A chained route changes caller audio to text, then reply text to audio. A speech model can map caller audio directly to a reply stream.',
      ],
      [
        'Time first output',
        'The fixtures measure the remaining time to each first usable result. Streaming work can already be in progress before the turn closes.',
      ],
      [
        'Read the listener',
        'Add the downlink and player buffer. Compare first heard time against the same acoustic end for both routes.',
      ],
    ],
  },
  duet: {
    name: 'The two-cat duet',
    rank: 'Advanced',
    topic: 'Full-duplex audio, codec frames and simultaneous streams',
    example:
      'A 735 ms call covers a little over nine 80 ms intervals, so ten frame steps are needed. In Moshi’s configuration, eight codebooks give eighty audio indices per speaker across those ten steps.',
    steps: [
      [
        'Cut the reel',
        'At 12.5 frames per second, one frame covers 80 ms or 1,920 samples of 24 kHz audio.',
      ],
      [
        'Overdub Koko',
        'The two speaker streams share the time axis. Both may carry speech during the same step. The silent steps still have codec representations in the model.',
      ],
      [
        'Count streams',
        'Eight audio codebooks per speaker give sixteen audio streams at each step. Moshi also models a time-aligned text stream. Our duet synthesizes the two audible parts locally.',
      ],
    ],
  },
  cut: {
    name: 'The interrupted broadcast',
    rank: 'Expert',
    topic: 'Barge-in, client playout and transport-specific conversation history',
    example:
      'Koko generated 2,400 ms and the player received 2,000 ms. Its head is at 1,300 ms. The local queue contains 700 ms that the guest has yet to hear.',
    steps: [
      [
        'Freeze the clocks',
        'Generated, sent, delivered and played are counters on the same assistant item. Network transit can separate sent from delivered.',
      ],
      [
        'Silence the radio',
        'A WebSocket client owns playout and clears its queue. OpenAI’s WebRTC and SIP output buffer is server-managed. Gemini reports an interruption and the local player clears queued sound.',
      ],
      [
        'Read the receipt',
        'OpenAI WebSocket uses the played offset for truncation. Gemini documents retaining sent content. A tool booking already committed in this fixture keeps its separate receipt.',
      ],
    ],
  },
};
const RadioSources = [
  [
    'OpenAI · voice activity detection',
    'https://developers.openai.com/api/docs/guides/realtime-vad',
  ],
  [
    'OpenAI · realtime conversations and interruptions',
    'https://developers.openai.com/api/docs/guides/realtime-conversations#interruption-and-truncation',
  ],
  ['OpenAI · audio architectures', 'https://developers.openai.com/api/docs/guides/audio'],
  [
    'Google · Gemini Live interruption and history',
    'https://docs.cloud.google.com/gemini-enterprise-agent-platform/reference/models/live-api',
  ],
  [
    'Google · Live API capabilities and local playback',
    'https://ai.google.dev/gemini-api/docs/live-guide',
  ],
  ['Kyutai · Moshi research paper', 'https://arxiv.org/abs/2410.00037'],
  ['Kyutai · open Moshi implementation', 'https://github.com/kyutai-labs/moshi'],
  ['Édouard Grave · Moshi seminar at EPFL', 'https://www.youtube.com/watch?v=edToLqBw_K8'],
  [
    'Kyutai · modular voice stack release on X',
    'https://x.com/kyutai_labs/status/1925840420187025892',
  ],
  [
    'Kyutai · Unmute speech-to-text and text-to-speech stack',
    'https://github.com/kyutai-labs/unmute',
  ],
];
