const OrchardEngine = (() => {
  const stations = {
    gate: { x: 51, y: 72, name: 'Welcome gate', symbol: '✉' },
    grove: { x: 17, y: 36, name: 'Pear grove', symbol: '❀' },
    glass: { x: 75, y: 27, name: 'Greenhouse', symbol: '⌂' },
    bridge: { x: 19, y: 78, name: 'Creek bridge', symbol: '≈' },
    desk: { x: 79, y: 59, name: 'Notice tree', symbol: '▤' },
  };
  const trails = {
    handoff: ['gate', 'grove', 'glass'],
    crew: ['gate', 'desk', 'glass', 'bridge'],
    board: ['desk', 'grove', 'bridge', 'gate'],
  };
  const slips = {
    G12: { place: 'Greenhouse', text: 'Today · 7 ripe pears', origin: 'G-12' },
    B4: { place: 'Bridge', text: 'Today · bridge open', origin: 'B-4' },
    Y8: { place: 'Old gate log', text: 'Yesterday · lane L-2 clear', origin: 'Y-8' },
    COPY: {
      place: 'Copy at the gate',
      text: '“Pip says clear” · copies last night’s log',
      origin: 'Y-8',
    },
    ECHO: {
      place: 'Third-hand note',
      text: '“Three cats agree” · copies Pip’s note',
      origin: 'Y-8',
    },
    F3: { place: 'Foot patrol', text: '08:10 today · fallen branch across L-2', origin: 'F-3' },
    S7: { place: 'Cart sensor', text: '08:12 today · blockage on L-2', origin: 'S-7' },
  };
  function start(id) {
    return {
      id,
      x: 48,
      y: 70,
      owner: 'Michi',
      stage: 'start',
      msg: 'Meet the guest at the welcome gate.',
      slips: [],
      packed: [],
      pinned: [],
      jobs: {},
      tick: 0,
      won: false,
    };
  }
  function add(list, x) {
    if (!list.includes(x)) list.push(x);
  }
  function won(s, msg) {
    s.won = true;
    s.msg = msg;
  }
  function near(s) {
    return trails[s.id].find(
      (k) => Math.hypot(s.x - stations[k].x, (s.y - stations[k].y) * 0.78) < 11,
    );
  }
  const failed = (s, msg) => (s.msg = msg);
  function handoff(s, loc, a, v) {
    if (a === 'inspect' && loc === 'gate' && s.stage === 'start') {
      s.stage = 'pack';
      s.msg =
        'The visitor asks about P-7 and today’s curling leaves. Pack the context, then take the bell to the pear grove.';
      return;
    }
    if (a === 'pack' && s.stage === 'pack' && loc === 'gate') {
      if (!['tree', 'symptom', 'errand'].includes(v)) return;
      if (s.packed.includes(v)) s.packed = s.packed.filter((k) => k !== v);
      else s.packed.push(v);
      return;
    }
    if (a === 'handoff' && loc === 'grove' && s.stage === 'pack') {
      if (v !== 'Koko')
        return failed(
          s,
          'A manager can request a helper result, but this guest wants to continue directly with the keeper. Transfer the speaking bell.',
        );
      if (
        !s.packed.includes('tree') ||
        !s.packed.includes('symptom') ||
        s.packed.includes('errand')
      )
        return failed(
          s,
          'Return to the gate. The keeper needs the tree ID and current symptom. The unrelated apple errand belongs to another visit.',
        );
      s.stage = 'observe';
      s.owner = 'Koko';
      s.msg =
        'Koko now holds the speaking bell for P-7. Walk to the greenhouse and check the soil probe.';
      return;
    }
    if (a === 'inspect' && loc === 'glass' && s.stage === 'observe') {
      s.stage = 'reply';
      add(s.slips, 'P7');
      s.msg =
        'Probe P-7 reports dry soil today. The keeper’s rule permits watering a dry tree. Return to the guest.';
      return;
    }
    if (a === 'deliver' && loc === 'gate' && s.stage === 'reply') {
      if (v !== 'water')
        return failed(s, 'Check the dated probe reading. What does the keeper do for dry soil?');
      won(
        s,
        'Koko answered the visitor with today’s P-7 reading. The speaking bell stayed with the specialist.',
      );
      return;
    }
    failed(
      s,
      'Follow the current orchard errand. The gate holds the task, the grove transfers the bell, and the greenhouse holds the probe.',
    );
  }
  function crew(s, loc, a, v) {
    if (a === 'inspect' && loc === 'gate' && s.stage === 'start') {
      s.stage = 'assign';
      s.msg = 'Walk to the notice tree. Assign two independent scouts before starting the clock.';
      return;
    }
    if (a === 'job' && loc === 'desk' && s.stage === 'assign') {
      const [cat, where] = v.split('/');
      if (['Koko', 'Pip'].includes(cat) && ['glass', 'bridge'].includes(where)) s.jobs[cat] = where;
      return;
    }
    if (a === 'dispatch' && loc === 'desk' && s.stage === 'assign') {
      if (new Set(Object.values(s.jobs)).size !== 2)
        return failed(
          s,
          'Two scouts visiting one source leave the other job uncovered. Assign the greenhouse and the bridge.',
        );
      s.stage = 'scout';
      s.msg = 'Both scouts set off at tick 0. Ring the clock to advance their independent routes.';
      return;
    }
    if (a === 'tick' && s.stage === 'scout') {
      s.tick++;
      if (s.tick >= 2) add(s.slips, 'G12');
      if (s.tick >= 3) add(s.slips, 'B4');
      s.msg =
        s.tick === 1
          ? 'Both scouts are on their way.'
          : s.tick === 2
            ? 'Greenhouse receipt G-12 arrived. The bridge scout is still checking.'
            : 'Both task receipts have reached Michi. Join them at the notice tree.';
      return;
    }
    if (a === 'join' && loc === 'desk' && s.stage === 'scout') {
      if (!s.slips.includes('B4'))
        return failed(
          s,
          'Michi still needs both assigned receipts. A greenhouse count cannot confirm the bridge is open.',
        );
      s.tick++;
      s.stage = 'report';
      s.msg = 'Michi joined G-12 and B-4. Carry the manager’s recommendation to the welcome gate.';
      return;
    }
    if (a === 'deliver' && loc === 'gate' && s.stage === 'report') {
      if (v !== 'open')
        return failed(
          s,
          'The greenhouse counted seven ripe pears, and the bridge receipt says open. Check the picnic rule.',
        );
      won(
        s,
        'Michi opened the picnic using both receipts in ' +
          s.tick +
          ' ticks. Specialists returned results to the manager.',
      );
      return;
    }
    failed(
      s,
      'The welcome gate gives the assignment. At the notice tree, dispatch scouts and join their receipts.',
    );
  }
  function board(s, loc, a, v) {
    if (a === 'inspect' && loc === 'gate' && s.stage === 'start') {
      s.stage = 'collect';
      s.msg =
        'Start at the notice tree. Read the three posted claims, then collect current observations at the grove and bridge.';
      return;
    }
    if (s.stage !== 'collect')
      return failed(s, 'Read the delivery assignment at the welcome gate first.');
    if (a === 'inspect' && loc === 'desk') {
      for (const v of ['Y8', 'COPY', 'ECHO']) add(s.slips, v);
      s.msg = 'Three notes at the tree cite origin Y-8. Its “clear” report is from yesterday.';
      return;
    }
    if (a === 'inspect' && ['grove', 'bridge'].includes(loc)) {
      const k = loc === 'grove' ? 'F3' : 'S7';
      add(s.slips, k);
      s.msg =
        slips[k].place + ' recorded ' + slips[k].text + '. Return the receipt to the shared board.';
      return;
    }
    if (a === 'pin' && loc === 'desk' && s.slips.includes(v)) {
      if (s.pinned.includes(v)) s.pinned = s.pinned.filter((k) => k !== v);
      else s.pinned.push(v);
      return;
    }
    if (a === 'submit' && loc === 'desk') {
      if (!s.slips.includes('ECHO'))
        return failed(s, 'Read the existing board before updating the route.');
      if (s.pinned.length !== 2 || !['F3', 'S7'].every((k) => s.pinned.includes(k)))
        return failed(
          s,
          'The cart needs two independent, current L-2 observations. Inspect dates and original IDs, then pin only those receipts.',
        );
      if (v !== 'blocked')
        return failed(s, 'Both current sources report a blockage on L-2. Reconsider the route.');
      won(
        s,
        'The board now reports L-2 blocked. F-3 and S-7 are distinct observations. Three older copies still trace to one log.',
      );
      return;
    }
    failed(
      s,
      'Take observations at the grove and bridge. Read, pin and publish at the notice tree.',
    );
  }
  function act(s, a, v = '') {
    if (s.won) return;
    const loc = near(s);
    if (!loc && a !== 'tick') return failed(s, 'Walk closer to a marked station before using it.');
    ({ handoff, crew, board })[s.id](s, loc, a, v);
  }
  return { stations, trails, slips, start, near, act };
})();
if (typeof module === 'object' && module.exports) module.exports = OrchardEngine;
