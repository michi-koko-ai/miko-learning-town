/* Each move changes either the coordinator journal or a participant through its own shop API. */
const HanamiTrip = (() => {
  const L = typeof module === 'undefined' ? HanamiLedgers : require('./hanami-ledgers.js');
  const stops = ['bento', 'cart', 'ferry'];
  const names = { bento: 'Bento kitchen', cart: 'Picnic pavilion', ferry: 'Ferry booth' };
  const days = ['First blossoms', 'Last ferry', 'Rain at the market', 'Rain at the bridge'];
  const tasks = {
    planB: [
      'cart',
      'Register the kitchen release',
      'Before Koko sends a booking, write down how to release her two lunches if something fails.',
      'plan',
    ],
    sendB: [
      'bento',
      'Hold two bentos',
      'Take the recorded request to the kitchen. The shop owns its inventory.',
      'reserve',
    ],
    planF: [
      'cart',
      'Register the ferry release',
      'The kitchen replied. Record the matching release for the ferry before asking for seats.',
      'plan',
    ],
    sendF: [
      'ferry',
      'Hold two ferry seats',
      'Koko needs two seats on the same ferry. Ask the booth for both.',
      'reserve',
    ],
    finishGood: [
      'cart',
      'Confirm the picnic',
      'Inspect the two shop replies. Complete the booking when both reservations are confirmed.',
      'finish',
    ],
    diagnose: [
      'cart',
      'Read the wet delivery slip',
      'The reply timed out. Decide what the coordinator can conclude from that observation.',
      'unknown',
    ],
    stop: [
      'cart',
      'Start cancellation',
      'Koko asked for both parts together. Record that she is cancelling this picnic.',
      'cancel',
    ],
    undoF: [
      'ferry',
      'Close Koko’s seat request',
      'Start with the last registered shop. Close only the two-seat request for this picnic.',
      'release',
    ],
    undoB: [
      'bento',
      'Release Koko’s lunch order',
      'Use the picnic’s order ID. Fig’s separate lunch belongs to another customer.',
      'release',
    ],
    retry: [
      'bento',
      'Recover the kitchen’s release reply',
      'The release reply was lost. Retry the release with the same order ID to learn its outcome.',
      'retry',
    ],
    late: [
      'bento',
      'Deliver the late reservation',
      'The rain delayed the original reserve message. Send it now and inspect what the kitchen does.',
      'deliver',
    ],
    finishCancel: [
      'cart',
      'Verify the cancellation',
      'Check every registered release and the unrelated order before closing the journal.',
      'finish',
    ],
  };
  function fresh(i) {
    const world = L.start({ ferry: i === 1 ? 1 : 2 });
    if (i >= 2) L.change(world.shops.bento, 'fig', 1, 'reserve');
    return world;
  }
  function begin() {
    return {
      day: 0,
      at: 'cart',
      phase: 'planB',
      world: fresh(0),
      summaries: [],
      moves: [],
      last: null,
    };
  }
  function record(s, type, value = null) {
    s.moves.push(value === null ? { type } : { type, value });
  }
  function apply(s, type, value) {
    if (type === 'walk') {
      if (!stops.includes(value) || value === s.at || s.phase === 'won') return false;
      s.at = value;
      record(s, type, value);
      return true;
    }
    if (type === 'next' && s.phase === 'summary') {
      if (s.day === 3) s.phase = 'won';
      else {
        s.day++;
        s.at = 'cart';
        s.phase = 'planB';
        s.world = fresh(s.day);
        s.last = null;
      }
      record(s, type);
      return true;
    }
    const task = tasks[s.phase];
    if (!task || s.at !== task[0] || type !== task[3]) return false;
    const w = s.world;
    let response, next;
    switch (s.phase) {
      case 'planB':
      case 'planF': {
        const shop = s.phase === 'planB' ? 'bento' : 'ferry';
        if (!L.plan(w, shop)) return false;
        response = { status: 'release_registered', shop };
        next = shop === 'bento' ? 'sendB' : 'sendF';
        break;
      }
      case 'sendB':
        response = L.send(w, 'bento', { loseReply: s.day === 2, offline: s.day === 3 });
        // Fig arrives after the picnic's lunch hold in the sold-out scenario.
        if (s.day === 1) L.change(w.shops.bento, 'fig', 1, 'reserve');
        next = response.status === 'timeout' ? 'diagnose' : 'planF';
        break;
      case 'sendF':
        response = L.send(w, 'ferry');
        next = response.status === 'sold_out' ? 'stop' : 'finishGood';
        break;
      case 'diagnose':
        response = { status: 'outcome_unknown' };
        next = 'stop';
        break;
      case 'stop':
        if (!L.stop(w)) return false;
        response = { status: 'cancelling' };
        next = w.journal.planned.includes('ferry') ? 'undoF' : 'undoB';
        break;
      case 'undoF':
        response = L.undo(w);
        next = 'undoB';
        break;
      case 'undoB':
        response = L.undo(w, { loseReply: s.day >= 2 });
        next = response.status === 'timeout' ? 'retry' : 'finishCancel';
        break;
      case 'retry':
        response = L.undo(w);
        next = s.day === 3 ? 'late' : 'finishCancel';
        break;
      case 'late':
        response = L.change(w.shops.bento, L.keyFor('bento'), 2, 'reserve');
        next = 'finishCancel';
        break;
      case 'finishGood':
      case 'finishCancel': {
        const outcome = L.finish(w);
        if (outcome === 'pending') return false;
        response = { status: outcome };
        next = 'summary';
        s.summaries.push({
          day: days[s.day],
          outcome,
          journal: JSON.parse(JSON.stringify(w.journal)),
          shops: JSON.parse(JSON.stringify(w.shops)),
        });
        break;
      }
      default:
        return false;
    }
    s.last = { action: type, shop: s.at, ...response };
    s.phase = next;
    record(s, type);
    return true;
  }
  function replay(moves) {
    const s = begin();
    if (!Array.isArray(moves)) return s;
    for (const m of moves) if (!m || !apply(s, m.type, m.value)) return begin();
    return s;
  }
  return { names, stops, days, tasks, begin, apply, replay };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = HanamiTrip;
