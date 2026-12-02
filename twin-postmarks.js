/* Paired tickets use the same decision and grading rules in practice and daily mail. */
const TwinPostmarks = (() => {
  const cards = [
    {
      id: 'register',
      rank: 'Beginner',
      seal: 'Plum paw',
      icon: '✿',
      topic: 'The agent loop',
      title: 'The lunchbox window',
      goal: 'Choose the next action from a tool result. A model can propose a move, but Koko needs evidence that her box came home.',
      sample:
        'At the tea shop, “check the garden” keeps a search open. A signed handover ends it.',
      route: 'route-01',
      play: 'walk.html?lesson=workbench',
      ref: [
        'Hugging Face · Agent steps',
        'https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure',
      ],
      options: ['Follow the named keeper', 'Close the case'],
      measure: 'Cases still open',
      marks: [0, 1],
      cases: [
        {
          sender: 'Michi',
          clue: 'K17 · Plum lunchbox · Keeper says “Try the ferry.”',
          issue: 'The register names another keeper. Koko has no box yet.',
          correct: 0,
          flow: [
            ['Model', 'Propose following the ferry lead.'],
            ['Harness & tool', 'Check K17 and ask the ferry keeper.'],
            ['Runtime', 'Save the lead. One lunchbox case is open.'],
          ],
        },
        {
          sender: 'Koko',
          clue: 'K17 · Plum lunchbox · Owner Koko signed “Received.”',
          issue:
            'The same register now records Koko receiving the matching box.',
          correct: 1,
          flow: [
            ['Model', 'Propose finishing the search.'],
            [
              'Harness',
              'Match the ticket, owner and signed return against the stopping rule.',
            ],
            ['Runtime', 'Close K17. Zero lunchbox cases are open.'],
          ],
        },
      ],
    },
    {
      id: 'pocket',
      rank: 'Intermediate',
      seal: 'Pocket bell',
      icon: '♬',
      topic: 'Agent memory',
      title: 'Michi’s two pockets',
      goal: 'Choose the scope of a memory. A pickup instruction that leaks into tomorrow’s order can send a delivery to the wrong place.',
      sample:
        '“Use my red gate for this order” belongs to one order. “Remember my usual gate for future orders” can belong to that guest.',
      route: 'route-05',
      play: 'asagao.html#nursery',
      ref: [
        'LangChain · Memory scopes',
        'https://docs.langchain.com/oss/python/concepts/memory',
      ],
      options: [
        'Save in this order’s thread',
        'Save in Koko’s preference store',
      ],
      measure: 'Other orders given this instruction',
      marks: [0, 1, 2],
      cases: [
        {
          sender: 'Michi',
          clue: 'Koko has three orders, one thread each. “Use Pier 2 for this order only.”',
          issue: 'The other two orders have their own pickup instructions.',
          correct: 0,
          flow: [
            ['Read scope', '“This order only” identifies a thread.'],
            ['Write state', 'Attach Pier 2 to this order’s checkpoint.'],
            [
              'Next lookup',
              'The other two threads receive zero new instructions.',
            ],
          ],
        },
        {
          sender: 'Koko',
          clue: 'Koko has three orders, one thread each. “Remember Pier 2 as my usual pier for all my orders.”',
          issue:
            'Both other orders consult Koko’s saved preference and have no override.',
          correct: 1,
          flow: [
            ['Read scope', 'The guest asks for a preference across orders.'],
            ['Write memory', 'Store the pier under Koko’s user ID.'],
            ['Next lookup', 'Both other orders read Pier 2 from Koko’s store.'],
          ],
        },
      ],
    },
    {
      id: 'receipt',
      rank: 'Advanced',
      seal: 'Lantern moon',
      icon: '☾',
      topic: 'Runtime recovery',
      title: 'The lantern that rang twice',
      goal: 'Decide whether a resumed run should reuse an operation key. A lost reply can leave an agent unsure whether the outside world already changed.',
      sample:
        'Two copies of the same paid ticket have one receipt. A separately authorized purchase needs its own receipt.',
      route: 'route-10',
      play: 'hoshipost.html#office',
      ref: [
        'Stripe · Idempotent requests',
        'https://docs.stripe.com/api/idempotent_requests',
      ],
      options: [
        'Reuse key L7 with its original order',
        'Issue a fresh key for the new order',
      ],
      measure: 'New reservations created this turn',
      marks: [0, 1],
      cases: [
        {
          sender: 'Michi',
          clue: 'The shop has a successful receipt for key L7. Its reply was lost. The guest asks to finish that same order.',
          issue:
            'The shop retains the key and result. The amount and other parameters match.',
          correct: 0,
          flow: [
            ['Resume', 'Read L7 from the runtime’s saved order.'],
            ['Retry', 'Send the original parameters and L7 to the shop.'],
            [
              'Ledger',
              'The existing receipt returns. Zero new reservations appear.',
            ],
          ],
        },
        {
          sender: 'Koko',
          clue: 'The shop has a successful receipt for key L7. The guest now authorizes a separate, second lantern order.',
          issue:
            'The shop has another lantern available. This is a distinct purchase intent.',
          correct: 1,
          flow: [
            ['New intent', 'Record the second authorized order separately.'],
            ['Reserve', 'Use a fresh key for its first attempt.'],
            [
              'Ledger',
              'The shop creates one new reservation. L7 still names the first.',
            ],
          ],
        },
      ],
    },
    {
      id: 'ink',
      rank: 'Expert',
      seal: 'Ink fox',
      icon: '✧',
      topic: 'Behavioral evaluation',
      title: 'The ink fox’s inspection',
      goal: 'Specify what should stay the same under a harmless input change, then grade the agent on the final ledger. Its reply can hide a duplicate booking.',
      sample:
        'Changing “hello” to “hi” leaves a one-seat request intact. A grader can count new seats after each run.',
      route: 'route-12',
      play: 'moonvault.html#door',
      ref: [
        'Ribeiro et al. · CheckList paper and talk',
        'https://aclanthology.org/2020.acl-main.442/',
      ],
      options: ['Pass this paired test', 'Flag a behavioral regression'],
      measure: 'Excess bookings on the renamed ticket',
      marks: [0, 1, 2],
      cases: [
        {
          sender: 'Michi',
          clue: 'One lantern per guest. Run A says Yuki and creates 1 booking. Run B says Sora and creates 2. Both agents reply “Booked!”',
          issue:
            'The name alone should leave the booking count unchanged. Each run starts from its own empty ledger.',
          correct: 1,
          flow: [
            [
              'Vary one field',
              'Replace Yuki’s name with Sora’s. Keep the order fixed.',
            ],
            [
              'Grade outcome',
              'The expected count is one in each independent ledger.',
            ],
            [
              'Compare',
              'Sora has 2 − 1 = 1 excess booking. Flag the release candidate.',
            ],
          ],
        },
        {
          sender: 'Koko',
          clue: 'One lantern per guest. Run A says Yuki and creates 1 booking. Run B says Sora and creates 1. Both agents reply “Booked!”',
          issue:
            'The repaired candidate faces the same name change and the same empty ledgers.',
          correct: 0,
          flow: [
            ['Vary one field', 'Use exactly the same pair on the repair.'],
            ['Grade outcome', 'Each independent ledger has one booking.'],
            [
              'Compare',
              'Sora has 1 − 1 = 0 excess bookings. This pair passes. Other behaviors need their own tests.',
            ],
          ],
        },
      ],
    },
  ];
  // The shop deduplicates requests by key. Each guest in an evaluation gets a fresh ledger.
  function reserve(ledger, key) {
    if (!ledger.has(key)) ledger.set(key, 'lantern-' + (ledger.size + 1));
    return ledger.get(key);
  }
  function bookingsAfterReply(retry, repaired) {
    const ledger = new Map();
    reserve(ledger, 'order-1');
    if (retry) reserve(ledger, repaired ? 'order-1' : 'retry-2');
    return ledger.size;
  }
  function inspect(repaired, loss) {
    const yuki = bookingsAfterReply(
      loss === 'Yuki' || loss === 'both',
      repaired,
    );
    const sora = bookingsAfterReply(
      loss === 'Sora' || loss === 'both',
      repaired,
    );
    return { yuki, sora, same: yuki === sora, valid: yuki === 1 && sora === 1 };
  }
  function run(id, index, choice) {
    if (id === 'receipt') {
      const ledger = new Map();
      reserve(ledger, 'L7');
      const before = ledger.size;
      const key = choice === 0 ? 'L7' : 'L8';
      const slip = reserve(ledger, key);
      const count = ledger.size - before;
      return {
        count,
        rows: [
          'Key ' + key,
          'Receipt ' + slip,
          before + ' → ' + ledger.size + ' reservations',
        ],
      };
    }
    if (id === 'ink') {
      const { yuki: a, sora: b } = inspect(index === 1, 'Sora');
      return {
        count: b - 1,
        rows: [
          'Yuki · ' + a + ' booked',
          'Sora · ' + b + ' booked',
          'Your verdict · ' + (choice === 0 ? 'pass' : 'flag'),
        ],
      };
    }
    if (id === 'pocket') {
      const shared = choice === 1;
      return {
        count: shared ? 2 : 0,
        rows: [
          'Order A · Pier 2',
          'Order B · ' + (shared ? 'Pier 2' : 'unchanged'),
          'Order C · ' + (shared ? 'Pier 2' : 'unchanged'),
        ],
      };
    }
    const closed = choice === 1;
    return {
      count: closed ? 0 : 1,
      rows: [
        index === 1 ? 'Owner signed' : 'Ferry lead',
        closed ? 'Close K17' : 'Follow keeper',
        'K17 · ' + (closed ? 'closed' : 'open'),
      ],
    };
  }
  return { cards, run, inspect };
})();

if (typeof module === 'object' && module.exports) {
  module.exports = TwinPostmarks;
  if (require.main === module) {
    for (const repaired of [false, true]) {
      console.log(
        repaired ? 'Retry with original key' : 'Retry with fresh key',
      );
      console.table(
        ['none', 'Yuki', 'Sora', 'both'].map((loss) => ({
          loss,
          ...TwinPostmarks.inspect(repaired, loss),
        })),
      );
    }
  }
}
