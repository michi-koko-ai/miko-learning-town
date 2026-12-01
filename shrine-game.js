/* The notebook stores actions. Reloading replays them against a new SQLite database. */
function createShrineGame(sqlite3, saved = []) {
  let store = openShrineStore(sqlite3);
  const initial = () => ({
    phase: 'select',
    place: 'desk',
    evidence: [],
    order: [],
    trials: [],
    moves: [],
    last: null,
  });
  let s = initial();
  const places = ['desk', 'garden', 'bridge'],
    guests = ['Koko', 'Fig'];
  const evidenceNames = {
    index: 'Koko · stale index hit',
    recall: 'Koko · guarded recall',
    fig: 'Fig · separate rabbit',
    summary: 'Koko · old summary',
  };
  function note(key) {
    if (s.phase === 'inspect' && key && !s.evidence.includes(key)) s.evidence.push(key);
    if (s.evidence.length === 4 && s.phase === 'inspect') s.phase = 'explain';
  }
  function move(type, v) {
    let result;
    if (type === 'walk' && places.includes(v) && s.place !== v && s.phase !== 'won') {
      s.place = v;
      result = { kind: 'walk', place: v };
    } else if (type === 'retire' && s.phase === 'select' && s.place === 'desk' && v === 'K-1') {
      const revision = store.retire('Koko', v);
      result = { kind: 'retire', revision };
      s.phase = 'inspect';
    } else if (
      type === 'search' &&
      s.place === 'garden' &&
      s.phase !== 'won' &&
      v &&
      guests.includes(v.guest) &&
      ['index', 'recall'].includes(v.channel) &&
      typeof v.term === 'string' &&
      v.term.trim() &&
      v.term.length <= 70
    ) {
      const term = v.term.trim(),
        hits = store.search(v.guest, term, v.channel === 'recall');
      result = { kind: 'search', guest: v.guest, term, channel: v.channel, hits };
      if (term.toLowerCase() === 'bean') {
        if (v.guest === 'Koko' && v.channel === 'index' && hits.includes('Nickname: Bean.'))
          note('index');
        if (v.guest === 'Koko' && v.channel === 'recall' && hits.length === 0) note('recall');
        if (
          v.guest === 'Fig' &&
          v.channel === 'recall' &&
          hits.includes('Her rabbit is named Bean.')
        )
          note('fig');
      }
    } else if (
      type === 'summary' &&
      s.place === 'desk' &&
      guests.includes(v) &&
      s.phase !== 'won'
    ) {
      const body = store.summary(v);
      result = {
        kind: 'summary',
        guest: v,
        body,
        ingredients: store.snapshot().ingredients.filter((i) => i.guest === v),
      };
      if (v === 'Koko' && body === null) note('summary');
    } else if (type === 'explain' && s.phase === 'explain' && v === 'withheld') {
      s.phase = 'race';
      result = { kind: 'explained' };
    } else if (
      type === 'preview' &&
      s.phase === 'race' &&
      s.place === 'bridge' &&
      !s.order.includes('worker')
    ) {
      result = { kind: 'preview', ...store.preview() };
    } else if (
      type === 'job' &&
      s.phase === 'race' &&
      ['worker', 'sweep'].includes(v) &&
      s.place === (v === 'worker' ? 'bridge' : 'garden') &&
      !s.order.includes(v)
    ) {
      if (s.trials.length && s.order.length === 0 && s.trials[0].order[0] === v) return false;
      result =
        v === 'worker'
          ? { kind: 'worker', outcome: store.worker() }
          : { kind: 'sweep', removed: store.sweep('Koko') };
      s.order.push(v);
      if (s.order.length === 2) {
        s.trials.push({
          order: [...s.order],
          end: store.snapshot(),
          koko: store.search('Koko', 'Bean', true),
          fig: store.search('Fig', 'Bean', true),
          tea: store.summary('Koko'),
        });
        s.phase = s.trials.length === 1 ? 'rewind' : 'audit';
      }
    } else if (type === 'rewind' && s.phase === 'rewind') {
      store.close();
      store = openShrineStore(sqlite3);
      store.retire('Koko', 'K-1');
      s.order = [];
      s.phase = 'race';
      s.place = 'desk';
      result = { kind: 'rewind' };
    } else if (type === 'audit' && s.phase === 'audit' && v === 'live') {
      s.phase = 'won';
      result = { kind: 'won' };
    } else return false;
    s.last = result;
    s.moves.push(v === undefined ? { type } : { type, v });
    return true;
  }
  if (Array.isArray(saved)) {
    try {
      for (const m of saved) {
        if (!m || !move(m.type, m.v)) throw Error('Incomplete shrine notebook.');
      }
    } catch {
      store.close();
      store = openShrineStore(sqlite3);
      s = initial();
    }
  }
  return {
    get state() {
      return s;
    },
    get store() {
      return store;
    },
    move,
    places,
    guests,
    evidenceNames,
    close: () => store.close(),
  };
}
