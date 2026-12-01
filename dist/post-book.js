const PostBook = {
  counter: {
    name: 'The Moon Stamp Counter',
    rank: 'Beginner',
    topic: 'Lamport logical clocks',
    reward: 'Crescent Handstamp',
    story:
      'Michi has ink on both paws. Turn the brass wheels and stamp three letters in the order the desks actually saw them.',
    example:
      'Michi and Koko can each stamp a first local note 1. Later Koko has clock 2 and receives a message stamped 4. Her receive event takes stamp 5.',
    stages: [
      {
        label: 'Write',
        detail:
          'A local event advances this desk’s clock. Independent desks can issue the same number.',
      },
      {
        label: 'Receive',
        detail: 'Keep the larger of the local clock and the incoming stamp, then add one.',
      },
      {
        label: 'Trace',
        detail:
          'A send precedes its receive. An ordering by stamp alone cannot establish a causal link between independent writes.',
      },
    ],
    source: [
      'Leslie Lamport · Time, Clocks, and the Ordering of Events',
      'https://lamport.org/pubs/time-clocks.pdf',
    ],
  },
  windows: {
    name: 'The Twin Vector Windows',
    rank: 'Beginner',
    topic: 'Version-vector comparison',
    reward: 'Twin Window Charm',
    story:
      'Two paper swallows bring version slips. Compare the Moon and Star columns to give each pair the right window.',
    example:
      '[2,0] and [0,2] both sum to two. Each desk knows events the other has never seen, so these versions are concurrent.',
    stages: [
      {
        label: 'Moon column',
        detail: 'Compare coordinate zero in the two versions.',
      },
      {
        label: 'Star column',
        detail:
          'Compare coordinate one. Both coordinates must point the same way for one version to dominate.',
      },
      {
        label: 'Route',
        detail:
          'If one coordinate rises and the other falls, send both to the sibling window. Identical vectors use the equal window.',
      },
    ],
    source: [
      'Amazon · Dynamo paper',
      'https://cdn.amazon.science/ac/1d/eb50c4064c538c8ac440ce6a1d91/dynamo-amazons-highly-available-key-value-store.pdf',
    ],
  },
  tray: {
    name: 'The Sibling Letter Tray',
    rank: 'Intermediate',
    topic: 'Multi-value registers',
    reward: 'Silver Seal Reader',
    story:
      'The two agents disagree about a missing parcel. Keep their original notes and inspect the seal before issuing a correction.',
    example:
      'Moon says North at [1,0]. Star says South at [0,1]. A physical scan places the parcel at South. When Moon has read both, its next write has vector [2,1].',
    stages: [
      {
        label: 'Collect',
        detail:
          'A state join keeps each causally undominated assignment. Both independent observations remain readable.',
      },
      {
        label: 'Inspect',
        detail:
          'Scan the physical parcel for independent evidence of its location. The clock describes knowledge of writes.',
      },
      {
        label: 'Resolve',
        detail:
          'A new assignment with both versions in its history supersedes them. The scan supplies the factual basis.',
      },
    ],
    source: [
      'Shapiro et al. · convergent replicated data types',
      'https://www.lip6.fr/Marc.Shapiro/papers/2011/Comprehensive-CRDTs-RR7506-2011-01.pdf',
    ],
  },
  notices: {
    name: 'The Ribbon Notice Board',
    rank: 'Intermediate',
    topic: 'Observed-remove sets',
    reward: 'Ribbon Tack',
    story:
      'The festival mice canceled an old invitation while another desk was posting a fresh one. Pin each ribbon to its own add-dot.',
    example:
      'Moon.1 first invites the lantern club. Star sees Moon.1 and cancels it. Meanwhile Moon creates a fresh invitation Moon.2. The cancellation only covers the first dot.',
    stages: [
      {
        label: 'Tag',
        detail:
          'Each addition gets a fresh writer-specific identifier. A second addition can carry the same words.',
      },
      {
        label: 'Observe',
        detail:
          'Removal suppresses the add-dots for this invitation that the removing replica has observed.',
      },
      {
        label: 'Join',
        detail:
          'After state exchange Moon.2 remains live. A later removal that sees Moon.2 can cancel it too.',
      },
    ],
    source: ['Bieniusa et al. · optimized observed-remove sets', 'https://arxiv.org/abs/1210.3368'],
  },
  cables: {
    name: 'The Two Cable Cars',
    rank: 'Advanced',
    topic: 'Anti-entropy state exchange',
    reward: 'Copper Cable Bell',
    story:
      'Load the cable cars for both offices. The moon rabbit keeps making copies and a fog bank holds one bag back.',
    example:
      'One bag cancels Moon.1 and another contains a new Star.1 invitation. Receiving the cancel twice still leaves the new invitation missing until its bag arrives.',
    stages: [
      {
        label: 'Dispatch',
        detail: 'Send complete state snapshots in different orders to the two offices.',
      },
      {
        label: 'Repeat',
        detail:
          'Merging the same snapshot again is idempotent. Watch the live dots and the seen-dot context.',
      },
      {
        label: 'Repair',
        detail:
          'Redeliver the missing snapshot. Both offices converge once they have received the needed states.',
      },
    ],
    source: [
      'Almeida et al. · delta-state replicated data types',
      'https://arxiv.org/abs/1603.01529',
    ],
  },
  moonshot: {
    name: 'The Moon Rabbit Express',
    rank: 'Expert',
    topic: 'Causal stability and global invariants',
    reward: 'Moonshot Airmail Sheet',
    story:
      'The postmaster challenges you to an airmail duel. Sling envelopes across the river, catch a ghost invitation, and make one express seat last the night.',
    example:
      'After a cancellation, a stale bag still carries Moon.1. A remembered removal suppresses it. Later, two independent desks can each promise one seat and together promise two.',
    stages: [
      {
        label: 'Remember',
        detail:
          'Keep the cancellation context while a stale bag can still return. Test it by delivering that very bag.',
      },
      {
        label: 'Reconcile',
        detail:
          'Exchange the two parcel notes and send a scanned correction based on both histories.',
      },
      {
        label: 'Reserve',
        detail:
          'Give one desk the single booking right. The other can queue its request, and merging both receipts preserves capacity.',
      },
    ],
    source: ['Bailis et al. · coordination avoidance', 'https://arxiv.org/abs/1402.2237'],
  },
};
