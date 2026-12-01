const TerraceAgent = (() => {
  const V = typeof module === 'undefined' ? VectorSearch : require('./vector-search.js');
  function answer({ width = 1, update = 'revised', scope = 'Willow' } = {}) {
    if (![1, 3].includes(width) || !['revised', 'deleted'].includes(update))
      throw Error('Unknown garden fixture');
    if (scope !== 'Willow') return { calls: [], answer: null, reason: 'No permitted index' };
    const graph = V.layer([0, 0], width),
      top = graph.candidates[0],
      id = top === 'N' ? 'tea-hours' : 'tea-color';
    const canonical = {
      'tea-hours': {
        tenant: 'Willow',
        revision: 8,
        model: 'fern',
        text: 'The tea balcony closes at six.',
        deleted: update === 'deleted',
      },
      'tea-color': { tenant: 'Willow', revision: 3, model: 'fern', text: 'The teacups are green.' },
    };
    const hit = { tenant: scope, id, revision: top === 'N' ? 7 : 3, model: 'fern' },
      calls = [
        {
          id: 'search-1',
          tool: 'search permitted index',
          width,
          candidates: graph.candidates,
          expanded: graph.expanded,
        },
      ];
    let row = V.fetchMemory(hit, canonical, scope);
    calls.push({ id: 'read-1', tool: 'check canonical revision', memory: id, state: row.state });
    if (row.state === 'stale') {
      const overlay = { ...hit, revision: 8 };
      row = V.fetchMemory(overlay, canonical, scope);
      calls.push({
        id: 'overlay-1',
        tool: 'read permitted recent write',
        memory: id,
        revision: 8,
        state: row.state,
      });
    }
    const usable = row.state === 'fresh' && id === 'tea-hours';
    return {
      calls,
      answer: usable ? row.text : null,
      reason: usable
        ? 'Confirmed closing time'
        : row.state === 'unavailable'
          ? 'Memory unavailable'
          : 'Nearest candidate does not contain a closing time',
    };
  }
  return { answer };
})();
if (typeof module !== 'undefined') module.exports = TerraceAgent;
