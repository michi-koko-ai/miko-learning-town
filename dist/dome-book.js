const DomeBook = {
  shadows: {
    name: 'The Shadow Lanterns',
    rank: 'Beginner',
    topic: 'Hidden state and noisy observations',
    reward: 'Lantern Star',
    story:
      'Michi can hear the bell through the dome wall. Lift the gear shutters in Koko’s training archive to see what could have made the sound.',
    example:
      'Of 25 archived shifts, 15 had a Moon fault and 10 had a Star fault. A high bell occurred on 12 Moon shifts and two Star shifts. Either gear can produce that sound.',
    stages: [
      {
        label: 'Hide',
        detail: 'Close the shutters on the new shift. The stuck gear is hidden.',
      },
      {
        label: 'Hear',
        detail:
          'The bell produces a high or low reading. Its calibration links readings to possible gears.',
      },
      {
        label: 'Compare',
        detail: 'Inspect past labeled shifts. The same sound appears with different hidden faults.',
      },
    ],
    source: [
      'Kaelbling, Littman and Cassandra · planning with partial observations',
      'https://people.csail.mit.edu/lpk/papers/aij98-pomdp.pdf',
    ],
  },
  orrery: {
    name: 'The Belief Orrery',
    rank: 'Beginner',
    topic: 'Bayesian belief updates',
    reward: 'Glass Bead Orbit',
    story:
      'Fit two colored bead trays around the brass orrery. The new ring shows how much of the remaining evidence points to each gear.',
    example:
      'After a high bell, 12 Moon shifts and two Star shifts match. Moon gets 12/14 of the ring, or 6/7. After a low bell, Moon gets 3/11.',
    stages: [
      {
        label: 'Start',
        detail:
          'The prior gives Moon 15 of 25 historical shifts. The fault stays fixed during a bell reading.',
      },
      {
        label: 'Filter',
        detail:
          'Multiply each prior weight by the probability of that sound given that gear. Keep both resulting weights.',
      },
      {
        label: 'Normalize',
        detail:
          'Divide by the sum of the matching weights so the two posterior probabilities add to one.',
      },
    ],
    source: ['MIT · belief-state updates', 'https://underactuated.mit.edu/belief.html'],
  },
  gears: {
    name: 'The Two Gear Levers',
    rank: 'Intermediate',
    topic: 'Expected utility under uncertainty',
    reward: 'Brass Gear Pin',
    story:
      'Koko has one turn of the repair crank. Add up each lever’s rewards across the possible faults before committing the crew.',
    example:
      'Moon is 60% likely. With +10 for a match and −8 for a miss, the Moon lever is worth 2.80. If a wrong Moon pull costs 40, the Star lever becomes the better choice at the same probability.',
    stages: [
      {
        label: 'Read the ring',
        detail: 'The two fault probabilities are 3/5 and 2/5.',
      },
      {
        label: 'Price each action',
        detail:
          'For each lever, weight its Moon-fault and Star-fault payoffs by those probabilities.',
      },
      {
        label: 'Choose',
        detail:
          'Turn the lever with the higher expected utility. The outcome of a single shift can still be unlucky.',
      },
    ],
    source: [
      'Cassandra · partially observable decision processes',
      'https://pomdp.org/tutorial/index.html',
    ],
  },
  bell: {
    name: 'The Listening Bell',
    rank: 'Intermediate',
    topic: 'Value of information',
    reward: 'Silver Listening Bell',
    story:
      'Michi gets one chance to listen before pulling a lever. Hang a different move from each bell branch and decide whether to buy the reading.',
    example:
      'High → Moon and low → Star earns 6.40 before the bell fee. Acting immediately earns 2.80 in expectation. The reading is worth up to 3.60.',
    stages: [
      {
        label: 'Wire the branches',
        detail: 'Choose an action for high and for low before learning which sound occurs.',
      },
      {
        label: 'Average',
        detail: 'Weight each branch’s conditional utility by the chance of hearing that sound.',
      },
      {
        label: 'Pay the fee',
        detail:
          'At a fee of 1 the sensing policy nets 5.40. At a fee of 4 it nets 2.40, below acting now.',
      },
    ],
    source: [
      'Ronald Howard · Information Value Theory',
      'https://doi.org/10.1109/TSSC.1966.300074',
    ],
  },
  fog: {
    name: 'The Fogged Lens Lab',
    rank: 'Advanced',
    topic: 'Sensor calibration and repeated evidence',
    reward: 'Fogglass Lens',
    story:
      'The owl delivers two copies of one exposure, then mist rolls across the lens. Audit the receipt identities and measure the cost of keeping yesterday’s plan.',
    example:
      'A single high gives Moon probability 6/7. Delivering the same exposure again leaves it at 6/7. A genuinely independent second high under this model gives 24/25.',
    stages: [
      {
        label: 'Identify',
        detail:
          'A tool delivery can repeat an earlier sample. Match the underlying exposure and calibration.',
      },
      {
        label: 'Re-score',
        detail:
          'In fog, the bell is 55% accurate. The old high → Moon, low → Star policy nets 0.90 after its fee.',
      },
      {
        label: 'Revise',
        detail:
          'Acting immediately is worth 2.80. Under this fog model both possible readings still favor Moon.',
      },
    ],
    source: [
      'Ross, Chaib-draa and Pineau · Bayes-adaptive POMDPs',
      'https://papers.nips.cc/paper_files/paper/2007/file/3b3dbaf68507998acd6a5a5254ab2d76-Paper.pdf',
    ],
  },
  comet: {
    name: 'The Comet of Two Shadows',
    rank: 'Expert',
    topic: 'Contingent policies and model mismatch',
    reward: 'Starbell Sky Chart',
    story:
      'The nebula owl has closed the dome. Turn real mirrors to wire both possible futures, catch echoes at the exposure carousel, and open the fog bypass.',
    example:
      'Lock a clear-sky plan before any reading. A high pulse follows the Moon mirrors and a low pulse follows the Star mirrors. When the lens fogs, re-evaluate the same wiring and route the next shift straight to Moon.',
    stages: [
      {
        label: 'Commit',
        detail:
          'Trace both paths. Evaluate all possible gear and sound combinations, then seal the policy.',
      },
      {
        label: 'Run',
        detail:
          'Receive one observation and light its path. Separate retries, new independent exposures and tool timeouts in the training replay.',
      },
      {
        label: 'Adapt',
        detail:
          'Score the old policy against the fogged sensor. A bypass avoids the fee for a reading that no longer changes the best action.',
      },
    ],
    source: [
      'Kaelbling · MIT lecture on partial observability',
      'https://www.youtube.com/watch?v=AtNGJeXTXu4',
    ],
  },
};
