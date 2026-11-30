const PostcardClock = (() => {
  const gaps = [1, 3, 7, 14];
  function day(date = new Date()) {
    return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  }
  function available(cards, stats, today) {
    return cards
      .filter((c) => !stats[c.id] || stats[c.id].due <= today)
      .sort((a, b) => {
        const x = stats[a.id],
          y = stats[b.id];
        if (x && y) return x.due - y.due;
        if (x) return -1;
        return y ? 1 : 0;
      });
  }
  function record(old, today, help) {
    if (old?.last === today) return old;
    const grade = help ? 0 : Math.min((old?.grade ?? -1) + 1, gaps.length - 1);
    return {
      grade,
      last: today,
      due: today + gaps[grade],
      count: (old?.count || 0) + 1,
      clean: (old?.clean || 0) + (help ? 0 : 1),
    };
  }
  function select(cards, stats, today) {
    return available(cards, stats, today)
      .slice(0, 3)
      .map((c) => ({ id: c.id, variant: (stats[c.id]?.count || 0) % c.cases.length }));
  }
  return { day, available, record, select };
})();
if (typeof module === 'object' && module.exports) module.exports = PostcardClock;
