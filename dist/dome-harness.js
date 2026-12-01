/* Local tool adapter and exact one-step planner. Every value below belongs to the dome fixture. */
const DomeHarness = (() => {
  const B = typeof DomeBelief === 'undefined' ? require('./dome-belief') : DomeBelief;
  const fees = { 1: [1, 1], '3.60': [18, 5], 4: [4, 1] },
    lenses = { clear: B.clear, fog: B.fog };
  function run(sky, fee, sound, redeliver) {
    if (!Object.hasOwn(lenses, sky) || !Object.hasOwn(fees, fee) || !B.sounds.includes(sound))
      throw Error('Choose a known calibration, fee and recorded sound');
    const lens = lenses[sky],
      prior = [3, 5],
      policy = B.optimalObservation(prior, lens, fees[fee]),
      listen = B.compare(policy.net, policy.now.value) > 0,
      events = [];
    let belief = { moon: prior, samples: [] },
      n = 0,
      lever = null;
    function call(tool, input, execute) {
      const id = 'call-' + ++n;
      events.push({ actor: 'Planner', kind: 'call', id, tool, input });
      const result = execute(input);
      events.push({ actor: 'Local tool', kind: 'result', id, tool, result });
      return { id, result };
    }
    events.push({
      actor: 'Planner',
      kind: 'decision',
      listen,
      listenNet: policy.net,
      immediate: policy.now.value,
    });
    if (listen) {
      const inspected = call('inspect_bell', { calibration: sky }, () => ({
        sample: 'obs-17',
        sound,
        calibration: sky,
      }));
      const passes = redeliver ? 2 : 1;
      for (let i = 0; i < passes; i++) {
        const old = belief;
        belief = B.read(belief, inspected.result, lenses);
        events.push({
          actor: 'Belief store',
          kind: 'exposure',
          id: inspected.id,
          delivery: i + 1,
          sample: inspected.result.sample,
          accepted: belief !== old,
          moon: belief.moon,
        });
      }
    }
    const side = B.best(belief.moon).actions[0];
    call('turn_gear', { side }, (args) => {
      lever = args.side;
      return { engaged: lever };
    });
    return {
      sky,
      fee,
      decision: listen ? 'listen' : 'act now',
      moon: belief.moon,
      uniqueExposures: belief.samples.length,
      engaged: lever,
      events,
    };
  }
  return { run };
})();
if (typeof module !== 'undefined') module.exports = DomeHarness;
