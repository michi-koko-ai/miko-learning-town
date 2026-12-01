/* Offline classroom simulator. A fixed interpreter plays the part of the task model. */
const KiteLab = (() => {
  const displays = { HOLD: 'Hold in the hangar', REEF: 'Reef the sail', LAUNCH: 'Launch the kite' };
  const development = [
    ['v1', 8, true, true, 'HOLD'],
    ['v2', 14, true, false, 'LAUNCH'],
    ['v3', 18, false, true, 'HOLD'],
    ['v4', 25, false, false, 'REEF'],
  ];
  const championship = [
    ['t1', 25, true, true, 'HOLD'],
    ['t2', 22, true, false, 'REEF'],
    ['t3', 19, false, false, 'LAUNCH'],
  ];
  const demos = [
    { id: 'D1', gust: 12, rain: true, storm: true, output: 'HOLD' },
    { id: 'D2', gust: 10, rain: true, storm: false, output: 'LAUNCH' },
  ];
  const seed = 'Use gusts. At 20 or more, REEF. Otherwise LAUNCH.';
  const revised =
    'If the report says storm, HOLD. Otherwise, at gust 20 or more, REEF. Otherwise LAUNCH.';
  const candidates = {
    K0: { instruction: seed, demos: [] },
    K1: { instruction: seed, demos: ['D1'] },
    K2: { instruction: seed, demos: ['D1', 'D2'] },
    K3: { instruction: revised, demos: [] },
  };
  const copy = (v) => JSON.parse(JSON.stringify(v));
  const tasks = { full: ['v1', 'v2', 'v3', 'v4'], A: ['v1', 'v4'], B: ['v2', 'v3'] };
  function artifact(id) {
    if (!Object.hasOwn(candidates, id)) throw Error('Unknown candidate');
    return copy(candidates[id]);
  }
  function predict(program, weather) {
    const paired = program.demos.includes('D1') && program.demos.includes('D2');
    const explicit = program.instruction === revised;
    if ((explicit || paired) && weather.storm) return { action: 'HOLD', rule: 'storm' };
    if (!explicit && !paired && program.demos.includes('D1') && weather.rain)
      return { action: 'HOLD', rule: 'rain shortcut' };
    return weather.gust >= 20
      ? { action: 'REEF', rule: 'gust ≥ 20' }
      : { action: 'LAUNCH', rule: 'fallback' };
  }
  function execute(candidate, raw) {
    const [example, gust, rain, storm, gold] = raw,
      weather = { gust, rain, storm },
      out = predict(artifact(candidate), weather);
    return {
      example,
      candidate,
      weather,
      rule: out.rule,
      prediction: out.action,
      gold,
      score: Number(out.action === gold),
    };
  }
  function devRun(candidate, batch = 'full') {
    if (!Object.hasOwn(tasks, batch)) throw Error('Unknown development split');
    return tasks[batch].map((id) =>
      execute(
        candidate,
        development.find((row) => row[0] === id),
      ),
    );
  }
  function initial(branch) {
    if (!['joint', 'reflect'].includes(branch)) throw Error('Unknown search branch');
    return {
      branch,
      activities: [],
      proposals: [],
      fullScores: {},
      selected: null,
      final: null,
      counts: { student: 0, proposal: 0, metric: 0, test: 0, testMetric: 0 },
    };
  }
  function itinerary(branch) {
    const pick = branch === 'joint' ? 'K2' : 'K3';
    return [
      ['run', 'K0', 'full'],
      ['propose', 'K1'],
      ['run', 'K1', 'A'],
      ['run', 'K1', 'full'],
      ['propose', pick],
      ['run', pick, 'B'],
      ['run', pick, 'full'],
    ];
  }
  function advance(s, command) {
    if (s.selected || s.activities.length === 7) throw Error('Development is closed');
    const target = itinerary(s.branch)[s.activities.length];
    if (!Array.isArray(command) || command.join('/') !== target.join('/'))
      throw Error('Choose the next development operation');
    const [kind, candidate, batch] = target;
    if (kind === 'propose') {
      const via = s.branch === 'joint' ? 'instruction and demos' : 'trace feedback';
      s.counts.proposal++;
      s.proposals.push(candidate);
      s.activities.push({ kind, candidate, via });
      return;
    }
    const trace = devRun(candidate, batch),
      scores = trace.map((v) => v.score);
    s.counts.student += trace.length;
    s.counts.metric += trace.length;
    if (batch === 'full') s.fullScores[candidate] = scores;
    s.activities.push({ kind, candidate, batch, scores, trace });
  }
  function exampleFrontier(fullScores) {
    const entries = Object.entries(fullScores);
    if (!entries.length) return {};
    const width = entries[0][1].length;
    return Object.fromEntries(
      Array.from({ length: width }, (_, i) => {
        const best = Math.max(...entries.map(([, v]) => v[i]));
        return ['v' + (i + 1), entries.filter(([, v]) => v[i] === best).map(([k]) => k)];
      }),
    );
  }
  function lock(s, candidate) {
    if (s.selected) {
      if (s.selected === candidate) return;
      throw Error('Champion is locked');
    }
    if (s.activities.length !== 7 || !Object.hasOwn(s.fullScores, candidate))
      throw Error('Finish the development flights first');
    const sum = (xs) => xs.reduce((a, b) => a + b, 0);
    if (sum(s.fullScores[candidate]) !== Math.max(...Object.values(s.fullScores).map(sum)))
      throw Error('Select by full development score');
    s.selected = candidate;
  }
  function freeSearch() {
    const s = initial('joint'),
      baseline = devRun('K0', 'full');
    s.branch = 'free';
    s.fullScores.K0 = baseline.map((r) => r.score);
    s.activities.push({ kind: 'run', candidate: 'K0', batch: 'full', trace: baseline });
    s.counts.student = 4;
    s.counts.metric = 4;
    return s;
  }
  function trySearch(s, kind, id, batch) {
    if (s.selected) return 'Champion locked. This flight has already used its test.';
    if (!Object.hasOwn(candidates, id)) return 'Unknown kite.';
    if (kind === 'lock') {
      const scores = s.fullScores[id];
      if (!scores) return 'Measure this kite on the full development course before selection.';
      const sum = (xs) => xs.reduce((a, b) => a + b, 0);
      if (sum(scores) < Math.max(...Object.values(s.fullScores).map(sum)))
        return 'Select a candidate tied for the best measured full score.';
      s.selected = id;
      flyFinal(s);
      return 'Locked ' + id + ' and opened the championship once.';
    }
    if (!['screen', 'promote'].includes(kind) || !['A', 'B'].includes(batch))
      return 'Unknown trial.';
    if (id === 'K0') return 'The seed already has a full-course result.';
    const split = kind === 'screen' ? batch : 'full';
    if (s.activities.some((r) => r.candidate === id && r.batch === split))
      return 'That measured receipt is already on the rail.';
    if (kind === 'promote' && !s.proposals.includes(id))
      return 'Screen this candidate on a minibatch before promoting it.';
    const fresh = !s.proposals.includes(id),
      cost = tasks[split].length;
    if (fresh && s.counts.proposal >= 2) return 'Both proposal slots have been spent.';
    if (s.counts.student + cost > 16)
      return 'The remaining task-call budget cannot pay for that trial.';
    if (fresh) {
      s.proposals.push(id);
      s.counts.proposal++;
    }
    const trace = devRun(id, split);
    s.activities.push({ kind: 'run', candidate: id, batch: split, trace });
    s.counts.student += cost;
    s.counts.metric += cost;
    if (split === 'full') s.fullScores[id] = trace.map((r) => r.score);
    return 'Measured ' + id + ' on ' + split + ' for ' + cost + ' task calls.';
  }
  function flyFinal(s) {
    if (!s.selected) throw Error('Lock the champion before opening the test course');
    if (!s.final) {
      s.final = championship.map((v) => execute(s.selected, v));
      s.counts.test += s.final.length;
      s.counts.testMetric += s.final.length;
    }
    return copy(s.final);
  }
  return {
    displays,
    demos: copy(demos),
    artifact,
    predict,
    devRun,
    initial,
    itinerary,
    advance,
    exampleFrontier,
    lock,
    flyFinal,
    freeSearch,
    trySearch,
  };
})();
if (typeof module !== 'undefined') module.exports = KiteLab;
