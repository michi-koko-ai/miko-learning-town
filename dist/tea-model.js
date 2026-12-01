/* Koko's Tea Counter: a count-based teaching model with a separate, changing shop.
   Each word is one token here. The player can inspect every training sentence. */
const TeaModel = (() => {
  const menuBook = [
    'mint kettle ready',
    'mint kettle ready',
    'mint kettle ready',
    'plum kettle empty',
    'plum kettle empty',
    'plum kettle ready',
  ];
  const recipes = ['mint', 'plum', 'yuzu'];
  function tally(corpus, context, windowSize) {
    if (!Number.isInteger(windowSize) || windowSize < 1 || context.length < windowSize) return [];
    const wanted = context.slice(-windowSize);
    const counts = new Map();
    for (const line of corpus) {
      const words = line.trim().toLowerCase().split(/\s+/);
      for (let i = windowSize; i < words.length; i++) {
        if (!wanted.every((word, offset) => word === words[i - windowSize + offset])) continue;
        counts.set(words[i], (counts.get(words[i]) || 0) + 1);
      }
    }
    const total = [...counts.values()].reduce((sum, n) => sum + n, 0);
    return [...counts]
      .map(([token, count]) => ({ token, count, total, probability: count / total }))
      .sort((a, b) => b.count - a.count || a.token.localeCompare(b.token, 'en'));
  }
  function serve({ cups, flavor, order, ticket = 'TEA-1' }, move) {
    if (!recipes.includes(flavor) || !Number.isInteger(cups) || cups < 0) return null;
    if (move === 'read_kettle') return { kind: 'observation', flavor, cups };
    if (move === 'pour' && cups > 0 && !order)
      return { kind: 'receipt', flavor, cups: cups - 1, order: ticket };
    return null;
  }
  return { menuBook, tally, serve };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = TeaModel;
