const OnsenBook = {
  lockers: {
    name: 'The Twin Quilt Lockers',
    rank: 'Beginner',
    topic: 'Git worktree isolation',
    reward: 'Calico Locker Key',
    story:
      'A mitten sprite swapped the locker labels. Help Michi stitch a patch in her own worktree, then see what Koko can find.',
    example:
      'Michi edits her morning quilt. Koko’s checked-out file keeps its original stitches. After Michi commits, Koko can look up the new commit by its ID.',
    stages: [
      {
        label: 'Edit',
        detail: 'The working file changes in Michi’s checkout.',
      },
      {
        label: 'Stage',
        detail: 'Michi’s private index records the proposed contents.',
      },
      {
        label: 'Commit',
        detail:
          'The commit enters the common object database. The michi branch moves and Koko stays on koko.',
      },
    ],
    source: ['Git · linked worktrees', 'https://git-scm.com/docs/git-worktree'],
  },
  slats: {
    name: 'The Three-Slat Loom',
    rank: 'Beginner',
    topic: 'Three-way merge conflicts',
    reward: 'Cedar Loom Shuttle',
    story:
      'A little silk moth has tangled two opening-time signs. Hang the three pieces of evidence on the loom and weave the approved schedule.',
    example:
      'The sign used to say 09:00. Michi wants 08:30, Koko wants 10:00, and the host approves 10:00. Try the merge while standing on each branch.',
    stages: [
      {
        label: 'Ancestor',
        detail: 'Stage 1 carries the common ancestor’s text.',
      },
      {
        label: 'Current',
        detail: 'Stage 2 belongs to the current tip in this ordinary merge.',
      },
      {
        label: 'Incoming',
        detail:
          'Stage 3 belongs to the branch being merged. Consult the host to decide the final text.',
      },
    ],
    source: ['Git · how conflicts are presented', 'https://git-scm.com/docs/git-merge'],
  },
  join: {
    name: 'The Overflow Bath',
    rank: 'Intermediate',
    topic: 'Semantic merge conflicts',
    reward: 'Plum Towel',
    story:
      'The steam sprite printed two green tickets. Weave both bookings and see who still has a towel.',
    example:
      'Plum Bath has eight towels. Each branch schedules seven guests. Combining the morning and evening changes schedules ten. Two Fox guests have offered to come tomorrow.',
    stages: [
      {
        label: 'West branch',
        detail: 'Michi’s morning change fits against the old evening booking.',
      },
      {
        label: 'East branch',
        detail: 'Koko’s evening change fits against the old morning booking.',
      },
      {
        label: 'Integrate',
        detail:
          'Both files merge cleanly. Count the integrated guest list, then move the volunteers to tomorrow.',
      },
    ],
    source: ['Git · merge behavior', 'https://git-scm.com/docs/git-merge'],
  },
  lantern: {
    name: 'The Revision Lantern',
    rank: 'Advanced',
    topic: 'Candidate-bound verification',
    reward: 'Amber Receipt Lantern',
    story:
      'A lantern spirit keeps presenting yesterday’s green slip. Light the review and test candles for the revision on the doorstep.',
    example:
      'A restamp changes the commit ID while keeping the same tree. This bathhouse requires a clean acceptance run and a review tied to its exact release commit.',
    stages: [
      {
        label: 'Select tip',
        detail: 'Read the candidate commit and tree IDs. Another commit can have the same tree.',
      },
      {
        label: 'Review and run',
        detail:
          'Review this revision and run the check in a clean checkout with its tracked contents.',
      },
      {
        label: 'Match',
        detail: 'Only receipts tied to the active candidate satisfy this town’s release policy.',
      },
    ],
    source: ['OpenAI · harness engineering', 'https://openai.com/index/harness-engineering/'],
  },
  inspector: {
    name: 'The Moon Inspector',
    rank: 'Advanced',
    topic: 'Independent acceptance tests',
    reward: 'Moonlit Test Bell',
    story:
      'A paper crane wants to repair the towel counter. Try its patches against the guest’s example and the inspector’s sealed cases.',
    example:
      'At used=5, party=3 and capacity=8, an exact fit should pass. Always saying yes also accepts four visitors when only three towels remain.',
    stages: [
      {
        label: 'Reproduce',
        detail: 'The original strict less-than check rejects an exact fit.',
      },
      {
        label: 'Repair',
        detail: 'Try a candidate and run the formerly failing case.',
      },
      {
        label: 'Preserve',
        detail: 'Exercise earlier valid and invalid bookings with the evaluator’s own cases.',
      },
    ],
    source: ['SWE-bench · evaluation harness', 'https://www.swebench.com/SWE-bench/api/harness/'],
  },
  koi: {
    name: 'The Patchwork Koi',
    rank: 'Expert',
    topic: 'Parallel coding-agent integration',
    reward: 'Stitched Koi Quilt',
    story:
      'Cross three cedar bridges and weave a koi quilt. The mountain spirit has three scales, one for each promise the bathhouse must keep.',
    example:
      'Start two agents on separate benches, each with a private service port and database. Integrate the results, keep every guest, and verify the volunteer transfer on the exact repaired commit.',
    stages: [
      {
        label: 'Fan out',
        detail:
          'Michi and Koko start from the same base. Each has private working files and explicitly allocated external resources.',
      },
      {
        label: 'Reconcile',
        detail: 'Merge the two booking files and run the capacity check on the joined candidate.',
      },
      {
        label: 'Certify',
        detail:
          'Transfer the posted volunteers, then bind review and a passing clean verification to the repaired revision.',
      },
    ],
    source: ['SWE-agent · agent-computer interfaces', 'https://arxiv.org/abs/2405.15793'],
  },
};
