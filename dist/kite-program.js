const KiteProgram = (() => {
  const L = typeof module === 'undefined' ? KiteLab : require('./kite-lab.js');
  function pack(candidate) {
    const c = L.artifact(candidate);
    return {
      format: 'miko-kite-program/1',
      candidate,
      instructions: c.instruction,
      inputs: ['gust', 'rain', 'storm'],
      outputs: ['HOLD', 'REEF', 'LAUNCH'],
      demonstrations: c.demos.map((id) => ({ ...L.demos.find((d) => d.id === id) })),
    };
  }
  function describe(w) {
    return (
      'gust=' + w.gust + ', rain=' + (w.rain ? 'yes' : 'no') + ', storm=' + (w.storm ? 'yes' : 'no')
    );
  }
  function messages(p, weather) {
    if (
      !Number.isFinite(weather.gust) ||
      typeof weather.rain !== 'boolean' ||
      typeof weather.storm !== 'boolean'
    )
      throw Error('A weather report needs a gust, rain and storm flag');
    const parts = [
      { role: 'system', content: p.instructions + ' Return one action from HOLD, REEF, LAUNCH.' },
    ];
    for (const d of p.demonstrations)
      parts.push({ role: 'user', content: describe(d) }, { role: 'assistant', content: d.output });
    parts.push({ role: 'user', content: describe(weather) });
    return parts;
  }
  async function call(p, weather, invoke) {
    const prompt = messages(p, weather),
      raw = await invoke(prompt);
    const action = typeof raw === 'string' ? raw.trim() : '';
    if (!p.outputs.includes(action)) throw Error('The adapter returned an unknown kite action');
    return { candidate: p.candidate, prompt, action };
  }
  return { pack, messages, call };
})();
if (typeof module !== 'undefined') module.exports = KiteProgram;
