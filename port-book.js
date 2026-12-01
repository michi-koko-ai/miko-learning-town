const PortBook = {
  launch: {
    name: 'First Light Tower',
    rank: 'Beginner',
    topic: 'Prefill and decode',
    reward: 'Peach pennant',
    story:
      'Michi has two orders on her clipboard. Fly a two-token reply to Koko, then handle a one-token postcard.',
    example:
      'An eight-token prompt takes 2 ms on P. The first token can stream straight to the guest.',
    stages: [
      {
        label: 'Read prompt',
        detail:
          'At four prompt tokens per millisecond, P finishes eight at 2 ms and samples the first output.',
      },
      {
        label: 'Ship state',
        detail:
          'For a longer reply the receiver needs this request’s KV cache, position and sampled token identity.',
      },
      {
        label: 'Continue',
        detail:
          'Koko uses those inputs on D for the next decode step. A one-token order already finished on P.',
      },
    ],
    source: [
      'DistServe · OSDI',
      'https://www.usenix.org/conference/osdi24/presentation/zhong-yinmin',
    ],
  },
  cargo: {
    name: 'Paper Crane Dock',
    rank: 'Intermediate',
    topic: 'KV cache size',
    reward: 'Origami crane',
    story:
      'Stack cache crates beneath Koko’s balloon. Each crate holds 256 bytes. Launch two loads without leaving a layer behind.',
    example:
      'Eight prompt tokens need 1,024 bytes with four layers, two KV heads, four elements per head and two bytes per element.',
    stages: [
      {
        label: 'Count keys and values',
        detail: 'Each token keeps a key and a value in each transformer layer.',
      },
      {
        label: 'Multiply dimensions',
        detail: '2 × 4 layers × 8 tokens × 2 KV heads × 4 elements × 2 bytes = 1,024 bytes.',
      },
      {
        label: 'Pack for flight',
        detail:
          'At 256 bytes per crate the cache fills four crates. With one shared KV head it fills two.',
      },
    ],
    source: ['Grouped-query attention · authors', 'https://arxiv.org/abs/2305.13245'],
  },
  hangar: {
    name: 'Twin Hangars',
    rank: 'Intermediate',
    topic: 'Chunked prefill',
    reward: 'Twin propellers',
    story:
      'Race two identical GPUs through festival traffic. Predict which flight board will satisfy more guests, then test a quiet morning.',
    example:
      'A has tokens at 2, 3, 4, 6 and 8 ms in the mixed hangar. Its mean post-first gap is (8 − 2) / 4 = 1.5 ms.',
    stages: [
      {
        label: 'Share a GPU',
        detail: 'Each colocated worker can run prompt chunks alongside an active decode batch.',
      },
      {
        label: 'See interference',
        detail: 'A long prompt chunk can stretch the time between an older guest’s tokens.',
      },
      {
        label: 'Separate phases',
        detail:
          'With one P worker and one D worker, decode avoids prompt interference but pays to receive the cache.',
      },
    ],
    source: [
      'Sarathi-Serve · OSDI',
      'https://www.usenix.org/conference/osdi24/presentation/agrawal',
    ],
  },
  cable: {
    name: 'Cable Detective',
    rank: 'Advanced',
    topic: 'KV transfer latency',
    reward: 'Silver cable spool',
    story:
      'A paper kite arrived late. Rebuild the delay strip from its four clock readings, then try the faster cable.',
    example:
      'At 2 KiB/ms, Y sends 512 bytes and spends only 0.25 ms transmitting. Its second token arrives nine milliseconds after its first.',
    stages: [
      {
        label: 'Queue',
        detail: 'Y enters at 33 ms and waits for X’s cache until 40 ms.',
      },
      {
        label: 'Transfer',
        detail: 'Y’s own payload travels from 40 to 40.25 ms.',
      },
      {
        label: 'Decode',
        detail:
          'D starts Y at 41 ms and emits at 42 ms. Waiting, transfer and compute sum to the observed gap.',
      },
    ],
    source: ['Mooncake · FAST', 'https://www.usenix.org/conference/fast25/presentation/qin'],
  },
  weather: {
    name: 'Goodput Weather Desk',
    rank: 'Expert',
    topic: 'SLO-constrained goodput',
    reward: 'Weather vane',
    story:
      'Raise the highest tested wind flag that still keeps your service promise. Report the load per GPU to the harbor master.',
    example:
      'At a 90% attainment target, a split layout qualifies all 36 measured requests at 375 offered requests/s and zero at 500.',
    stages: [
      {
        label: 'Set a promise',
        detail:
          'A guest passes when first-token time is at most 5 ms and mean post-first time at most 1.25 ms. A single-token order has only the first clock.',
      },
      {
        label: 'Run the sweep',
        detail:
          'Replay a festival at five offered loads. Warm up for four convoys, measure twelve, and drain all jobs.',
      },
      {
        label: 'Normalize',
        detail:
          'Among the tested offers, 375 requests/s passes. Divide by two GPUs for 187.5 requests/s/GPU.',
      },
    ],
    source: ['DistServe · author engineering blog', 'https://haoailab.com/blogs/distserve/'],
  },
  rally: {
    name: 'Nimbus Sky Rally',
    rank: 'Expert',
    topic: 'Serving placement',
    reward: 'Sunrise Compass',
    story:
      'Nimbus the storm kitten has borrowed the Sunrise Compass. Beat three sky trials to bring it home.',
    example:
      'A quiet two-token flight stays on one worker at clocks 4 and 5 ms. Splitting adds a handoff and moves the second clock to 6 ms.',
    stages: [
      {
        label: 'Scout',
        detail:
          'Compare how many guests pass both clocks on each route. Both layouts use two GPUs.',
      },
      {
        label: 'Steer',
        detail:
          'Choose a layout, then fly to the worker that owns each marked event on its real timeline.',
      },
      {
        label: 'Land',
        detail:
          'Deliver three manifests. Your weather flag and flight commands let another pilot reproduce the run.',
      },
    ],
    source: [
      'vLLM · disaggregated prefilling',
      'https://docs.vllm.ai/en/latest/features/disagg_prefill/',
    ],
  },
};
