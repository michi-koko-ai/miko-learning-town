const TicketBook = {
  counter: {
    name: 'The brass ticket punch',
    rank: 'Beginner',
    topic: 'State, trace and message graders',
    goal: 'Work the punch for three guests. Light all three signal lamps for each departure.',
    example:
      'Koko finds the right Sunday cabin in the ledger. Michi reads the trace and sees that the agent moved the booking before the guest agreed. The state lamp glows and the policy lamp stays dark.',
    stages: [
      [
        'Quote a fare',
        'Open availability and show one specific offer. Changing it requires fresh consent.',
      ],
      [
        'Punch the ticket',
        'The machine changes the actual ledger. An extra punch can create a second reservation.',
      ],
      [
        'Grade the run',
        'Check the terminal ledger, the accuracy of the message when sent, and the permissions at every write.',
      ],
    ],
  },
  pairs: {
    name: 'The ten-ticket tumbler',
    rank: 'Advanced',
    topic: 'Any-success and all-success across repeated trials',
    goal: 'Punch the ten possible pairs from five departures. Sort each into the drawer for zero, one or two clean runs.',
    example:
      'Three of five runs pass. Draw two distinct recorded runs. Of the ten possible pairs, nine contain a success. Only three contain two successes. Those are different promises to a guest.',
    stages: [
      [
        'Grade one run',
        'Check all three lamps. A correct booking made before consent still fails the strict trial.',
      ],
      [
        'Draw a pair',
        'Every unordered pair of distinct recorded trials has one ticket. A–B and B–A occupy one slot.',
      ],
      [
        'Read both dials',
        'pass@2 counts pairs with any success. pass^2 counts pairs with both successes. The denominator is ten for each.',
      ],
    ],
  },
  signal: {
    name: 'The three-route signal box',
    rank: 'Expert',
    topic: 'Task-weighted reliability and correlated trials',
    goal: 'Build an audit for all three routes. Pick the unit of comparison, the weight of each route and a defensible interpretation.',
    example:
      'The express recorded five trips, the ferry three and the show two. Pooling their ten runs would let a successful train hide a failed show. Give each guest task one vote after counting its own pairs.',
    stages: [
      [
        'Reset each trial',
        'Start from that guest’s original ledger. Preserve action order and the actual final state in each receipt.',
      ],
      [
        'Group by task',
        'Compare trials from the same task, then average the three resulting rates with equal task weight.',
      ],
      [
        'Limit the claim',
        'The tickets are scripted observations. Shared seeds, cached results or one outage can correlate real trials. Future success needs a sampling argument.',
      ],
    ],
  },
};
