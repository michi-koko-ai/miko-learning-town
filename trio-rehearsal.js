/* The player cues a join policy and a delivery order. Each frame comes from an actual asyncio run. */
const LanternTrio = (() => {
  const cues = typeof module === 'undefined' ? TrioCues : require('./trio-cues.js');
  const missions = [
    {
      title: 'The three-lantern opening',
      goal: 'The opening needs all three reports. Gold will fail while Blue is still out. Stop the remaining work and wait for its lamp to come back.',
      policy: 'group',
      timing: 'late',
      seal: 'Opening drum',
    },
    {
      title: 'The light after the letter',
      goal: 'Show Michi the first error immediately while Blue is still out. Find who owns the blue lamp after the coordinator receives that error.',
      policy: 'gather',
      timing: 'late',
      seal: 'Night watch',
    },
    {
      title: 'The optional market posters',
      goal: 'Two independent posters can go up even with Gold’s notice missing. Let Gold fail first. Wait for Blue and return a result or a labeled error for every scout.',
      policy: 'collect',
      timing: 'late',
      seal: 'Paper crane',
    },
    {
      title: 'The notice already on the wall',
      goal: 'Repeat the all-required opening. This time let Blue finish before Gold fails. Find which earlier notices survive the group failure.',
      policy: 'group',
      timing: 'early',
      seal: 'Twin lantern',
    },
  ];
  const batons = {
    group: 'Cancel siblings and wait',
    gather: 'Return the first error',
    collect: 'Collect every outcome',
  };
  function initial() {
    return {
      mission: 0,
      stage: 'choose',
      policy: null,
      timing: null,
      index: 0,
      completed: [],
      attempts: [],
      moves: [],
    };
  }
  function frame(s) {
    if (!s.policy) return null;
    return cues[s.policy][s.timing || 'late'][s.index];
  }
  function resetTrial(s) {
    s.stage = 'choose';
    s.policy = null;
    s.timing = null;
    s.index = 0;
  }
  function reportKind(f) {
    return f.parent === 'results' ? 'labeled' : 'failed';
  }
  function apply(s, cmd, value) {
    if (s.stage === 'choose' && cmd === 'hire' && Object.hasOwn(batons, value)) {
      s.policy = value;
      s.index = 0;
      s.stage = 'red';
    } else if (s.stage === 'red' && cmd === 'red') {
      s.index++;
      s.stage = 'order';
    } else if (s.stage === 'order' && cmd === 'cue' && ['early', 'late'].includes(value)) {
      s.timing = value;
      s.index++;
      s.stage = value === 'early' ? 'gold' : 'inspect';
    } else if (s.stage === 'gold' && cmd === 'gold') {
      s.index++;
      s.stage = 'inspect';
    } else if (
      s.stage === 'inspect' &&
      cmd === 'lamp' &&
      value === (frame(s).borrowed.includes('blue') ? 'blue' : 'none')
    )
      s.stage = 'settle';
    else if (s.stage === 'settle' && cmd === 'settle') {
      s.index++;
      s.stage = 'report';
    } else if (s.stage === 'report' && cmd === 'report' && value === reportKind(frame(s))) {
      const m = missions[s.mission],
        match = s.policy === m.policy && s.timing === m.timing;
      s.attempts.push({
        mission: m.title,
        policy: s.policy,
        timing: s.timing,
        matched: match,
        frames: cues[s.policy][s.timing],
      });
      if (match) {
        s.completed.push(m.seal);
        s.stage = 'reward';
      } else s.stage = 'repeat';
    } else if (s.stage === 'repeat' && cmd === 'again') {
      resetTrial(s);
    } else if (s.stage === 'reward' && cmd === 'next') {
      if (s.mission === missions.length - 1) s.stage = 'won';
      else {
        s.mission++;
        resetTrial(s);
      }
    } else return false;
    s.moves.push(value === undefined ? { cmd } : { cmd, value });
    return true;
  }
  function replay(moves) {
    const s = initial();
    if (Array.isArray(moves))
      for (const m of moves) if (!m || !apply(s, m.cmd, m.value)) return initial();
    return s;
  }
  return { missions, batons, initial, frame, reportKind, apply, replay };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = LanternTrio;
