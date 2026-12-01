const BentoBook = {
  gate: {
    name: 'The Two-Lamp Counter',
    rank: 'Beginner',
    topic: 'Rate limits and in-flight concurrency',
    reward: 'Cherry Token Cup',
    story:
      'Michi has three request beads and two heat lamps. Serve the waiting guests without spending a bead on a tray that has to wait.',
    example:
      'At time 0, two four-second trays take both lamps and spend two of three beads. At time 1 the bucket has refilled to two beads, yet both lamps remain occupied.',
    stages: [
      {
        label: 'Refill',
        detail:
          'Add one request bead per elapsed second, up to three. A free bead represents permission to start work.',
      },
      {
        label: 'Inspect lamps',
        detail:
          'A running tray holds a lamp until completion. Refilling the bucket leaves the tray in place.',
      },
      {
        label: 'Dispatch',
        detail:
          'A tray starts when it can spend a bead and occupy a free lamp together. Otherwise it stays queued.',
      },
    ],
    source: ['RFC 3290 · token buckets', 'https://www.rfc-editor.org/rfc/rfc3290.html#appendix-A'],
  },
  ledger: {
    name: 'The Three-Ledger Lunch',
    rank: 'Beginner',
    topic: 'Multi-resource admission and reconciliation',
    reward: 'Lacquered Abacus',
    story:
      'Koko prices every lunch in three bead colors. Count what Miso and Tea reserve, then settle Tea’s smaller actual output.',
    example:
      'The kitchen starts with [3 requests, 12 input, 6 output]. Miso reserves [1,8,2] and Tea [1,2,3], leaving [1,2,1]. Note needs [1,2,2], so the output ledger holds it back.',
    stages: [
      {
        label: 'Reserve',
        detail:
          'Check all local dimensions together before starting. A failed check spends nothing.',
      },
      {
        label: 'Measure',
        detail:
          'Tea reserved three output units but actually produced one. Its completion receipt releases two reserved units.',
      },
      {
        label: 'Reconsider',
        detail:
          'The remaining [1,2,3] now admits Note. These are the kitchen’s local accounting rules.',
      },
    ],
    source: [
      'Anthropic · rate-limit dimensions',
      'https://platform.claude.com/docs/en/api/rate-limits',
    ],
  },
  rail: {
    name: 'The Train-Deadline Rail',
    rank: 'Intermediate',
    topic: 'Queue delay and completion deadlines',
    reward: 'Timetable Chopsticks',
    story:
      'Two guests share a single pan. Slide their tickets into a service order that gets both bentos to the platform on time.',
    example:
      'A six-unit picnic box is due at 20. A one-unit tea box is due at 3. Both arrive at 0. Tea finishes at 7 behind the picnic box, or at 1 if it goes first.',
    stages: [
      {
        label: 'Estimate',
        detail:
          'For a ready ticket, expected completion includes the work ahead and its own cooking time.',
      },
      {
        label: 'Schedule',
        detail:
          'Move Tea ahead before the non-preemptive pan starts. Tea finishes at 1 and Picnic at 7.',
      },
      {
        label: 'Check slack',
        detail:
          'A new guest can still arrive too late for this pan. Check remaining time before promising a hot meal.',
      },
    ],
    source: [
      'Liu and Layland · scheduling models',
      'https://www.cs.ru.nl/~hooman/DES/liu-layland.pdf',
    ],
  },
  rounds: {
    name: 'The Deficit Coin Carousel',
    rank: 'Advanced',
    topic: 'Deficit round robin and head-of-line blocking',
    reward: 'Two-Coin Ladle',
    story:
      'Turn the carousel between two tenants. Save unused coins for a large head tray and follow what happens to the little tray stuck behind it.',
    example:
      'A1 needs eight work units. Its queue earns two deficit coins per visit. Queue B serves four one-unit bentos before A1 builds enough credit. A2 still waits behind A1.',
    stages: [
      {
        label: 'Visit',
        detail:
          'Add the active tenant’s quantum to its retained deficit. The carousel meters work units.',
      },
      {
        label: 'Serve a head',
        detail:
          'While the ready head fits, subtract its cost and serve it. Jobs within a tenant stay in arrival order.',
      },
      {
        label: 'Carry or reset',
        detail:
          'Retain unused credit while that tenant stays backlogged. Reset its deficit when its ready queue drains.',
      },
    ],
    source: [
      'Shreedhar and Varghese · Deficit Round Robin',
      'https://web.stanford.edu/class/ee384x/EE384X/papers/DRR.pdf',
    ],
  },
  tea: {
    name: 'The Retry Tea Clock',
    rank: 'Advanced',
    topic: 'Retry-After, jitter and retry budgets',
    reward: 'Jitter Tea Timer',
    story:
      'The tea kettle sends a temporary busy receipt. Set the next dispatch time, count the remaining attempts, and file the duplicate receipt.',
    example:
      'At 10.0 seconds, the response asks for 3 seconds of delay, local backoff is 1, and the jitter card is 0.2. The next allowed dispatch is 13.2. A second card takes it to 15.6.',
    stages: [
      {
        label: 'Respect delay',
        detail:
          'This local policy uses the larger of the server delay and local backoff, then adds its nonnegative jitter card.',
      },
      {
        label: 'Check budget',
        detail:
          'Schedule only if a retry remains and the proposed start fits the caller’s dispatch deadline.',
      },
      {
        label: 'Deduplicate',
        detail:
          'Tie retry scheduling to the failed attempt receipt. Receiving the same receipt twice must not schedule two fresh attempts.',
      },
    ],
    source: [
      'RFC 9110 · Retry-After',
      'https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3',
    ],
  },
  rush: {
    name: 'The Red Panda Lunch Rush',
    rank: 'Expert',
    topic: 'Multi-tenant admission and serving',
    reward: 'Sakura Bento Recipe Card',
    story:
      'The red panda chef has taken over the conveyor. Compare two lunch services, then turn the belt, lift eligible trays and settle every receipt before closing.',
    example:
      'On the six-ticket training shift, global FIFO makes all four B guests late. Deficit round robin lets all four catch their trains but moves A2’s completion from 9 to 13, past its deadline of 10.',
    stages: [
      {
        label: 'Replay the rush',
        detail:
          'Run both policies on exactly the same arrivals and work. Read each guest’s completion time and deadline.',
      },
      {
        label: 'Operate the kitchen',
        detail:
          'Rotate an eligible ticket to the tongs, check three local ledgers and both heat lamps, then start cooking.',
      },
      {
        label: 'Settle the shift',
        detail:
          'Reconcile reserved versus actual output. Process one busy attempt with a bounded retry and close only after each guest has a terminal receipt.',
      },
    ],
    source: [
      'AWS Builders’ Library · timeouts and retries',
      'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/',
    ],
  },
};
