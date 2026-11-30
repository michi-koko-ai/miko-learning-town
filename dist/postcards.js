const TownPostOffice = (() => {
  const key = 'miko-postcards-v1',
    E = PostcardClock,
    esc = MikoFlow.clean,
    node = document.getElementById('passport-view');
  let backup = { stats: {}, bag: null },
    catalog = [],
    shareMessage = '';
  function read() {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      if (v && v.stats && typeof v.stats === 'object') backup = v;
    } catch {}
    return backup;
  }
  function save(v) {
    backup = v;
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {}
  }
  const count = (xs, predicate) => xs.filter(predicate).length;
  function totals() {
    const ranks = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
    const completed = catalog.filter((c) => c.done());
    return {
      completed,
      ranks: ranks.map((rank, i) => ({
        rank,
        n: count(completed, (c) => c.level === i),
        total: count(catalog, (c) => c.level === i),
      })),
    };
  }
  function postcard(data) {
    const t = totals(),
      last = t.completed.slice(-3).map((g) => g.title);
    return [
      'My Miko Learning Town postcard',
      t.completed.length + ' of ' + catalog.length + ' game destinations completed on this device.',
      ...t.ranks.map((l) => l.rank + ' · ' + l.n + ' of ' + l.total),
      Object.keys(data.stats).length + ' of ' + MailCards.length + ' recall topics practiced.',
      ...(last.length ? ['A few places I completed: ' + last.join(', ') + '.'] : []),
      'Play with Michi and Koko: https://michi-koko-ai.github.io/miko-learning-town/journey.html',
    ].join('\n');
  }
  function report(data) {
    const all = totals();
    return (
      '<section class="pocket-pass"><span class="mini">Your town passport</span><h2>' +
      all.completed.length +
      ' <small>of ' +
      catalog.length +
      ' destinations</small></h2><div class="rank-bars">' +
      all.ranks
        .map(
          (r) =>
            '<label><span>' +
            r.rank +
            '</span><progress value="' +
            r.n +
            '" max="' +
            r.total +
            '"></progress><b>' +
            r.n +
            ' / ' +
            r.total +
            '</b></label>',
        )
        .join('') +
      '</div><p>' +
      Object.keys(data.stats).length +
      ' of ' +
      MailCards.length +
      ' recall topics practiced on this device.</p><details id="share"><summary>Make a progress postcard</summary><pre>' +
      esc(postcard(data)) +
      '</pre><button data-mail="download">Download postcard</button><small>' +
      esc(shareMessage) +
      '</small></details></section>'
    );
  }
  function guide() {
    return '<details class="practice-guide"><summary>How return visits work</summary><p>Try the new situation before opening its explanation. On a clean return, a topic comes back after 1, 3, 7, then 14 days. If you need help, it returns tomorrow. These intervals are the town’s game rules. Researchers found the best gap depends on how long you need to remember.</p><a href="https://doi.org/10.1111/j.1467-9280.2006.01693.x">Roediger &amp; Karpicke · Retrieval practice</a> · <a href="https://doi.org/10.1111/j.1467-9280.2008.02209.x">Cepeda et al. · Spacing effects</a></details>';
  }
  function desk(d, today) {
    const bag = d.bag?.day === today ? d.bag : null,
      available = E.available(MailCards, d.stats, today);
    if (!bag || bag.at >= bag.cards.length) {
      const next = Math.min(...Object.values(d.stats).map((v) => v.due));
      const summary = bag
        ? '<p class="receipt">Delivered ' +
          bag.cards.length +
          ' postcards · ' +
          bag.clean +
          ' on the first try.</p>'
        : '';
      return (
        '<h2>' +
        (!bag ? 'Today’s delivery' : 'Mailbag delivered') +
        '</h2>' +
        summary +
        (available.length
          ? '<p>' +
            available.length +
            ' topics are ready. Pick up to three postcards and solve each guest’s new problem.</p><button class="bigbutton" data-mail="start">Pick up a mailbag</button>'
          : '<p>All eight topics have had a turn. Your next scheduled topic returns ' +
            (next === today + 1 ? 'tomorrow' : 'in ' + (next - today) + ' days') +
            '. You can revisit any linked game today.</p>') +
        guide()
      );
    }
    const item = bag.cards[bag.at],
      c = MailCards.find((c) => c.id === item.id),
      q = c.cases[item.variant],
      answer = bag.answer || {};
    const options = c.options
      .map(
        (txt, i) =>
          '<button type="button" data-mail="choose" data-choice="' +
          i +
          '" aria-pressed="' +
          (answer.choice === i) +
          '">' +
          esc(txt) +
          '</button>',
      )
      .join('');
    const show = bag.help || bag.solved;
    const clue = show
      ? '<div class="return-note"><h3>' +
        (bag.solved ? 'Stamped answer' : 'Open correction') +
        '</h3>' +
        MikoFlow.html({
          example: q[2],
          stages: c.stages.map(([label, detail]) => ({ label, detail })),
        }) +
        '<p>' +
        esc(c.options[c.correct]) +
        '.</p><a href="' +
        c.ref[1] +
        '">' +
        esc(c.ref[0]) +
        '</a> · <a href="' +
        c.play +
        '">Practice in town</a></div>'
      : '';
    return (
      '<span class="mini">Postcard ' +
      (bag.at + 1) +
      ' of ' +
      bag.cards.length +
      ' · ' +
      c.topic +
      '</span><h2>' +
      c.title +
      '</h2><p class="letter-body">' +
      esc(q[0]) +
      '</p>' +
      (bag.solved
        ? ''
        : '<div class="mail-choices">' +
          options +
          '</div><form id="mail-form"><label>Your number <input id="mail-value" type="number" step="any" inputmode="decimal" value="' +
          esc(String(answer.number ?? '')) +
          '" required></label><button>Stamp my answer</button></form>') +
      '<p class="mail-message" role="status">' +
      esc(bag.message || 'Choose an action and calculate the number.') +
      '</p>' +
      clue +
      (bag.solved
        ? '<button data-mail="next">' +
          (bag.at + 1 === bag.cards.length ? 'Deliver the mailbag' : 'Next guest') +
          '</button>'
        : '')
    );
  }
  function render(entries) {
    catalog = entries;
    const d = read(),
      today = E.day();
    node.innerHTML =
      '<div class="passport-heading"><div><span class="mini">Michi &amp; Koko’s post office</span><h1>Your learning passport</h1><p>Test a memory, earn a postmark, and share the journey you’ve played.</p></div></div><div class="passport-grid"><section id="mail-desk">' +
      desk(d, today) +
      '</section>' +
      report(d) +
      '</div><p class="passport-links"><a href="letters.html">Read the town’s field letters</a> · <a href="#all">Find your next game</a></p>';
  }
  function active(d) {
    const bag = d.bag;
    return bag?.day === E.day() && bag.at < bag.cards.length ? bag : null;
  }
  node.addEventListener('input', (e) => {
    if (e.target.id !== 'mail-value') return;
    const d = read(),
      bag = active(d);
    if (bag && !bag.solved) {
      bag.answer.number = e.target.value;
      save(d);
    }
  });
  node.addEventListener('submit', (e) => {
    if (e.target.id !== 'mail-form') return;
    e.preventDefault();
    const d = read(),
      bag = active(d);
    if (!bag || bag.solved) {
      render(catalog);
      return;
    }
    const item = bag.cards[bag.at],
      c = MailCards.find((v) => v.id === item.id),
      q = c.cases[item.variant],
      value = e.target.querySelector('input').value;
    bag.answer.number = value;
    if (bag.answer.choice === undefined || value === '') {
      bag.message = 'Choose an action and enter a number before stamping.';
    } else if (bag.answer.choice !== c.correct || Number(value) !== q[1]) {
      bag.help = true;
      bag.message = 'Read the correction, then try the guest’s order again.';
    } else {
      bag.solved = true;
      bag.message = bag.help
        ? 'Delivered after correction. This topic returns tomorrow.'
        : 'First-try postmark earned.';
      if (!bag.help) bag.clean++;
      d.stats[c.id] = E.record(d.stats[c.id], E.day(), bag.help);
    }
    save(d);
    render(catalog);
    (node.querySelector('[data-mail="next"]') || node.querySelector('#mail-value'))?.focus({
      preventScroll: true,
    });
  });
  node.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mail]');
    if (!b) return;
    const a = b.dataset.mail,
      d = read(),
      day = E.day(),
      bag = active(d);
    if (a === 'download') {
      const blob = new Blob([postcard(d) + '\n'], { type: 'text/plain;charset=utf-8' }),
        url = URL.createObjectURL(blob),
        el = document.createElement('a');
      el.href = url;
      el.download = 'miko-town-postcard.txt';
      document.body.append(el);
      el.click();
      el.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      shareMessage = 'Saved a plain-text postcard.';
      node.querySelector('#share small').textContent = shareMessage;
      return;
    }
    if (a === 'start' && !bag) {
      const cards = E.select(MailCards, d.stats, day);
      if (cards.length)
        d.bag = {
          day,
          cards,
          at: 0,
          clean: 0,
          answer: {},
          help: false,
          solved: false,
          message: '',
        };
    }
    if (a === 'choose' && bag && !bag.solved) {
      bag.answer.choice = Number(b.dataset.choice);
    }
    if (a === 'next' && bag?.solved) {
      bag.at++;
      bag.answer = {};
      bag.help = false;
      bag.solved = false;
      bag.message = '';
    }
    save(d);
    render(catalog);
    (a === 'choose'
      ? node.querySelector('[data-choice="' + b.dataset.choice + '"]')
      : node.querySelector('[data-mail="choose"],[data-mail="start"],summary')
    )?.focus({ preventScroll: true });
  });
  return { render };
})();
