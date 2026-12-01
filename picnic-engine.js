/* A deterministic picnic. All observations and action outcomes are classroom fixtures. */
const PicnicEngine = (() => {
  const memories = [
    { id: 'A', text: 'Nori promised two blue blankets.', hours: 2, importance: 6, cos: [0.9, 0.1] },
    { id: 'B', text: 'Michi ate a berry tart.', hours: 1, importance: 2, cos: [0.1, 0.95] },
    {
      id: 'C',
      text: 'Rain once soaked a picnic blanket.',
      hours: 100,
      importance: 9,
      cos: [0.8, 0.05],
    },
    { id: 'D', text: 'Koko swept the gazebo.', hours: 10, importance: 4, cos: [0.4, 0.1] },
  ];
  const questions = ['Who promised the blankets?', 'What did Michi eat?'];
  function rank(query, weights = [1, 1, 1], accessed = []) {
    const rows = memories.map((m) => {
      const hours = accessed.includes(m.id) ? 0 : m.hours;
      return { ...m, hours, raw: [0.995 ** hours, m.importance, m.cos[query]] };
    });
    const ranges = [0, 1, 2].map((i) => {
      const values = rows.map((r) => r.raw[i]);
      return [Math.min(...values), Math.max(...values)];
    });
    for (const row of rows) {
      row.norm = row.raw.map((n, i) => {
        const [lo, hi] = ranges[i];
        return hi === lo ? 0 : (n - lo) / (hi - lo);
      });
      row.score = row.norm.reduce((sum, n, i) => sum + n * weights[i], 0);
    }
    return rows.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  }
  const evidence = [
    { id: 'E07', time: 'Last picnic', text: 'Mimi brought dry blankets when the bench flooded.' },
    { id: 'E11', time: 'This morning', text: 'The sweet shop painted its sign yellow.' },
    { id: 'E19', time: 'Yesterday', text: 'Mimi found a spare rope when a lantern line snapped.' },
    { id: 'E21', time: '16:05', text: 'A copper lantern cracked.', importance: 8 },
    { id: 'E22', time: '16:10', text: 'Mimi offered spare lanterns.', importance: 7 },
  ];
  const tasks = {
    pack: { label: 'Pack blankets', minutes: 10 },
    walk: { label: 'Walk to gazebo', minutes: 10 },
    set: { label: 'Set up under cover', minutes: 20 },
    light: { label: 'Light meadow lanterns', minutes: 20 },
    wait: { label: 'Wait for sun', minutes: 10 },
  };
  function plan(ids) {
    let minute = 20,
      place = 'meadow',
      packed = false,
      ready = false;
    const slots = [];
    for (const id of ids) {
      const task = tasks[id];
      if (!task) return { slots, ok: false, why: 'Unknown plan card.' };
      let why = '';
      if (minute + task.minutes > 60) why = 'This card runs past the 17:00 picnic.';
      else if (id === 'pack' && (packed || place !== 'meadow'))
        why = 'The blankets must be packed once, at the meadow.';
      else if (id === 'walk' && (!packed || place !== 'meadow'))
        why = 'Pack the blankets at the meadow before walking them to the gazebo.';
      else if (id === 'set' && (place !== 'gazebo' || !packed || ready))
        why = 'The gazebo needs the packed blankets before setup.';
      else if (id === 'light') why = 'The meadow lanterns cannot be lit in this rain.';
      const slot = { id, start: minute, end: minute + task.minutes, why };
      slots.push(slot);
      if (why) return { slots, ok: false, why };
      minute = slot.end;
      if (id === 'pack') packed = true;
      if (id === 'walk') place = 'gazebo';
      if (id === 'set') ready = true;
    }
    return {
      slots,
      ok: ready && minute === 60,
      why:
        ready && minute === 60
          ? 'The gazebo is ready at 17:00.'
          : 60 - minute + ' minute(s) remain before the picnic.',
    };
  }
  const cats = ['Michi', 'Koko', 'Nori', 'Sora', 'Pippa', 'Taro', 'Chai', 'Yuzu'];
  const meetings = [
    {
      id: 'D1',
      time: '09:00',
      speaker: 'Michi',
      listeners: ['Koko', 'Nori'],
      at: 'Bakery',
      topic: 'picnic',
    },
    {
      id: 'D2',
      time: '10:00',
      speaker: 'Koko',
      listeners: ['Sora', 'Nori'],
      at: 'Footbridge',
      topic: 'picnic',
    },
    {
      id: 'D3',
      time: '11:00',
      speaker: 'Nori',
      listeners: ['Pippa'],
      at: 'Gazebo',
      topic: 'picnic',
    },
    {
      id: 'D4',
      time: '11:30',
      speaker: 'Sora',
      listeners: ['Taro'],
      at: 'Bakery',
      topic: 'picnic',
    },
    {
      id: 'D5',
      time: '12:00',
      speaker: 'Pippa',
      listeners: ['Chai'],
      at: 'Footbridge',
      topic: 'berries',
    },
  ];
  const appointment = ['Michi', 'Koko', 'Nori', 'Sora'];
  function replay(topics, at = 'morning') {
    const logs = Object.fromEntries(cats.map((c) => [c, []]));
    logs.Michi.push({
      id: 'SEED',
      type: 'invitation',
      from: null,
      text: 'I will host the gazebo picnic at 17:00.',
    });
    const ribbons = [],
      events = [];
    const knows = (c) => logs[c].some((m) => m.type === 'invitation');
    for (let i = 0; i < Math.min(topics.length, meetings.length); i++) {
      const m = meetings[i],
        topic = topics[i],
        informed = knows(m.speaker);
      const shares = topic === 'picnic' && informed,
        added = [];
      const words = shares
        ? 'Meet at the gazebo at 17:00.'
        : topic === 'berries'
          ? 'The berries are ripe today.'
          : 'I have no invitation to pass on.';
      logs[m.speaker].push({
        id: m.id,
        type: 'speech',
        text: 'I said “' + words + '” to ' + m.listeners.join(' and ') + '.',
      });
      for (const name of m.listeners) {
        const fresh = !knows(name);
        logs[name].push({
          id: m.id,
          type: shares ? 'invitation' : 'chat',
          from: m.speaker,
          text: words,
        });
        if (shares) {
          ribbons.push({ id: m.id, from: m.speaker, to: name, first: fresh });
          if (fresh) added.push(name);
        }
      }
      events.push({ id: m.id, words, added });
    }
    const heard = cats.filter(knows);
    const planned = at === 'morning' ? [] : appointment.filter(knows);
    const arrived = at === 'gates' ? planned.filter((c) => c !== 'Nori') : [];
    if (at !== 'morning')
      for (const c of planned)
        logs[c].push({
          id: 'P-' + c,
          type: 'plan',
          text: 'Added the 17:00 gazebo picnic to my calendar.',
        });
    if (at === 'gates' && planned.includes('Nori'))
      logs.Nori.push({
        id: 'VET',
        type: 'conflict',
        text: '16:50 veterinary appointment overlaps the picnic.',
      });
    if (at === 'gates')
      for (const c of arrived)
        logs[c].push({ id: 'G-' + c, type: 'arrival', text: '17:00 gate check at the gazebo.' });
    return { logs, ribbons, events, heard, planned, arrived };
  }
  function chain(world, to) {
    if (!world.heard.includes(to)) return [];
    const path = [];
    let name = to;
    while (name !== 'Michi') {
      const edge = world.ribbons.find((e) => e.first && e.to === name);
      if (!edge) break;
      path.unshift(edge);
      name = edge.from;
    }
    return path;
  }
  function reflection(ids, idea) {
    return (
      idea === 'help' && ids.length === 3 && ['E07', 'E19', 'E22'].every((k) => ids.includes(k))
    );
  }
  function clock(min) {
    return 16 + Math.floor(min / 60) + ':' + String(min % 60).padStart(2, '0');
  }
  return {
    memories,
    questions,
    rank,
    evidence,
    tasks,
    plan,
    cats,
    meetings,
    replay,
    chain,
    reflection,
    clock,
  };
})();
if (typeof module === 'object' && module.exports) module.exports = PicnicEngine;
