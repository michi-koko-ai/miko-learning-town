const TownPostOffice = (() => {
  const key = 'miko-postcards-v1',
    E = PostcardClock,
    allCards = [...MailCards, ...TwinPostmarks.cards],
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
      t.completed.length +
        ' of ' +
        catalog.length +
        ' game destinations completed on this device.',
      ...t.ranks.map((l) => l.rank + ' · ' + l.n + ' of ' + l.total),
      Object.keys(data.stats).length +
        ' of ' +
        allCards.length +
        ' recall topics practiced.',
      ...(data.seals && Object.keys(data.seals).length
        ? [
            Object.keys(data.seals).length +
              ' of 4 Twin Postmark seals collected.',
          ]
        : []),
      ...(last.length
        ? ['A few places I completed: ' + last.join(', ') + '.']
        : []),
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
      allCards.length +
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
  function pairTopic() {
    return TwinPostmarks.cards.find(
      (c) => location.hash === '#passport/' + c.id,
    );
  }
  function newBag(cards, day) {
    return {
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
  function practiceBag(d, topic) {
    d.pairs ||= {};
    return (d.pairs[topic.id] ||= newBag(
      topic.cases.map((_, variant) => ({ id: topic.id, variant })),
      null,
    ));
  }
  function pairMenu(d) {
    return (
      '<section class="pair-menu"><h2>' +
      (pairTopic() ? 'Choose a shift' : 'Twin Postmarks') +
      '</h2><p>Michi sends a ticket. Koko brings a second case. Stamp both to collect their seal.</p><nav aria-label="Postmark shifts">' +
      TwinPostmarks.cards
        .map(
          (c) =>
            '<a href="#passport/' +
            c.id +
            '"><span class="ink-icon" aria-hidden="true">' +
            c.icon +
            '</span><span><small>' +
            c.rank +
            ' · ' +
            c.topic +
            '</small><b>' +
            c.title +
            '</b></span><span class="pair-check">' +
            (d.seals?.[c.id] ? '✓' : '→') +
            '</span></a>',
        )
        .join('') +
      '</nav></section>'
    );
  }
  function inspectionLab() {
    return (
      '<section class="stamp-lab"><h3>Catch the fox’s false pass</h3><p>Find a run where both ledgers agree and both guests have too many lanterns. Each guest ordered one.</p>' +
      '<form id="fox-lab"><label>Lost reply<select name="loss"><option value="none">Neither guest</option><option>Yuki</option><option selected>Sora</option><option value="both">Both guests</option></select></label>' +
      '<label>Retry policy<select name="policy"><option value="fresh">Issue a fresh key</option><option value="original">Reuse the original key</option></select></label><button>Ring the test bell</button></form>' +
      '<output id="fox-result" aria-live="polite"></output><p><a href="twin-postmarks.js" download>Download the runnable experiment</a> · <code>node twin-postmarks.js</code></p></section>'
    );
  }
  function pairReward(c, d) {
    const next = TwinPostmarks.cards[TwinPostmarks.cards.indexOf(c) + 1];
    return (
      '<div class="seal-reward"><div class="ink-seal" aria-hidden="true">' +
      c.icon +
      '</div><span class="mini">' +
      c.rank +
      ' postmark</span><h2>' +
      c.seal +
      ' seal earned</h2><p>' +
      Object.keys(d.seals || {}).length +
      ' of 4 seals in your passport</p></div>' +
      '<h3>Compare the two receipts</h3><dl class="ticket-pair">' +
      c.cases
        .map(
          (q, i) =>
            '<div><dt>' +
            q.sender +
            '’s ticket</dt><dd>' +
            esc(q.issue) +
            '</dd><dd><strong>' +
            esc(c.options[q.correct]) +
            '</strong> · ' +
            esc(c.measure) +
            ' = ' +
            TwinPostmarks.run(c.id, i, q.correct).count +
            '</dd></div>',
        )
        .join('') +
      '</dl><p class="post-links"><a href="school.html#unit/' +
      c.route +
      '">Study this concept</a> · <a href="field-note-133.html">Read the field letter</a></p><div class="pair-actions">' +
      (next
        ? '<a href="#passport/' +
          next.id +
          '">Try the ' +
          next.rank.toLowerCase() +
          ' shift →</a>'
        : '<a href="school.html#roadmap">Explore the full study path →</a>') +
      '<button data-mail="replay">Play this pair again</button></div>' +
      (c.id === 'ink' ? inspectionLab() : '')
    );
  }
  function desk(d, today) {
    const bag = d.bag?.day === today ? d.bag : null,
      available = E.available(allCards, d.stats, today);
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
          : '<p>Every topic has had a turn. Your next scheduled topic returns ' +
            (next === today + 1
              ? 'tomorrow'
              : 'in ' + (next - today) + ' days') +
            '. You can revisit any linked game today.</p>') +
        guide()
      );
    }
    return ticket(bag);
  }
  function ticket(bag, practice = false) {
    const item = bag.cards[bag.at],
      c = allCards.find((c) => c.id === item.id),
      q = caseDetails(c, item.variant),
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
    const last =
      c.marks && Number.isInteger(bag.lastStamp)
        ? TwinPostmarks.run(c.id, item.variant, bag.lastStamp)
        : null;
    const ledger = last
      ? '<section class="stamp-trace"><h3>Your last stamp</h3><ol>' +
        last.rows.map((row) => '<li>' + esc(row) + '</li>').join('') +
        '</ol><p>' +
        esc(c.measure) +
        ' · <b>' +
        last.count +
        '</b></p></section>'
      : '';
    const clue = show
      ? '<div class="return-note"><h3>' +
        (bag.solved ? 'Stamped answer' : 'Open correction') +
        '</h3>' +
        MikoFlow.html({
          example: q.example,
          stages: q.stages.map(([label, detail]) => ({ label, detail })),
        }) +
        '<p>' +
        esc(c.options[q.correct]) +
        '.</p><a href="' +
        c.ref[1] +
        '">' +
        esc(c.ref[0]) +
        '</a> · <a href="' +
        c.play +
        '">Practice in town</a></div>'
      : '';
    return (
      '<span class="mini">' +
      (practice ? c.rank + ' · Twin Postmark ' : 'Postcard ') +
      (bag.at + 1) +
      ' of ' +
      bag.cards.length +
      ' · ' +
      c.topic +
      '</span><h2>' +
      c.title +
      '</h2>' +
      (c.goal
        ? '<p class="post-goal"><strong>You’ll learn</strong> ' +
          esc(c.goal) +
          '</p><p class="post-example"><b>For example</b> ' +
          esc(c.sample) +
          '</p>'
        : '') +
      (c.goal
        ? '<div class="ticket-slip"><span class="post-cat ' +
          (q.sender === 'Koko' ? 'post-koko' : '') +
          '" aria-hidden="true"></span><span class="mini">' +
          q.sender +
          '’s ticket</span><p>' +
          esc(q.clue) +
          '</p><small>' +
          esc(q.issue) +
          '</small></div>'
        : '<p class="letter-body">' + esc(q.clue) + '</p>') +
      (bag.solved
        ? ''
        : '<div class="mail-choices">' +
          options +
          (c.marks
            ? '</div><form id="mail-form"><fieldset class="count-stamps"><legend>' +
              esc(c.measure) +
              '</legend>' +
              c.marks
                .map(
                  (n) =>
                    '<label><input type="radio" name="post-count" required value="' +
                    n +
                    '"' +
                    (String(answer.number ?? '') === String(n)
                      ? ' checked'
                      : '') +
                    '><span>' +
                    n +
                    '</span></label>',
                )
                .join('') +
              '</fieldset><button>Stamp my answer</button></form>'
            : '</div><form id="mail-form"><label>Your number <input id="mail-value" type="number" step="any" inputmode="decimal" value="' +
              esc(String(answer.number ?? '')) +
              '" required></label><button>Stamp my answer</button></form>')) +
      '<p class="mail-message" role="status">' +
      esc(
        bag.message ||
          (c.marks
            ? 'Pick a move and a number, then press the stamp.'
            : 'Choose an action and calculate the number.'),
      ) +
      '</p>' +
      ledger +
      clue +
      (bag.solved
        ? '<button data-mail="next">' +
          (practice
            ? bag.at + 1 === bag.cards.length
              ? 'Collect the seal'
              : 'Open Koko’s changed ticket'
            : bag.at + 1 === bag.cards.length
              ? 'Deliver the mailbag'
              : 'Next guest') +
          '</button>'
        : '')
    );
  }
  function caseDetails(c, index) {
    const q = c.cases[index];
    if (Array.isArray(q))
      return {
        clue: q[0],
        number: q[1],
        example: q[2],
        correct: c.correct,
        stages: c.stages,
      };
    return {
      ...q,
      number: TwinPostmarks.run(c.id, index, q.correct).count,
      example: q.flow.at(-1)[1],
      stages: q.flow,
    };
  }
  function render(entries) {
    catalog = entries;
    const d = read(),
      today = E.day(),
      topic = pairTopic();
    const practice = topic && practiceBag(d, topic);
    node.innerHTML =
      '<div class="passport-heading"><div><span class="mini">Michi &amp; Koko’s post office</span><h1>' +
      (topic ? 'Twin Postmarks' : 'Your learning passport') +
      '</h1><p>' +
      (topic
        ? 'Read the ticket. Pick the agent’s move. Stamp what happens next.'
        : 'Deliver daily mail or collect a seal with Michi and Koko.') +
      '</p></div></div><div class="passport-grid"><section id="mail-desk">' +
      (topic
        ? '<a class="desk-back" href="#passport">← Daily mailbag</a>' +
          (practice.at === practice.cards.length
            ? pairReward(topic, d)
            : ticket(practice, true))
        : desk(d, today)) +
      '</section><aside>' +
      pairMenu(d) +
      report(d) +
      '</aside>' +
      '</div><p class="passport-links"><a href="letters.html">Read the town’s field letters</a> · <a href="#all">Find your next game</a></p>';
  }
  function active(d) {
    const topic = pairTopic();
    if (topic) {
      const pair = practiceBag(d, topic);
      return pair.at < pair.cards.length ? pair : null;
    }
    const bag = d.bag;
    return bag?.day === E.day() && bag.at < bag.cards.length ? bag : null;
  }
  node.addEventListener('input', (e) => {
    if (e.target.id !== 'mail-value' && e.target.name !== 'post-count') return;
    const d = read(),
      bag = active(d);
    if (bag && !bag.solved) {
      bag.answer.number = e.target.value;
      save(d);
    }
  });
  node.addEventListener('submit', (e) => {
    if (e.target.id === 'fox-lab') {
      e.preventDefault();
      const fields = e.target.elements;
      const result = TwinPostmarks.inspect(
        fields.policy.value === 'original',
        fields.loss.value,
      );
      const output = node.querySelector('#fox-result');
      const verdict = result.valid
        ? 'Both guests received their one lantern.'
        : result.same
          ? 'False pass caught! The counts match, but each guest has an extra lantern.'
          : 'The name-change test caught a different booking count.';
      output.innerHTML =
        '<p><b>Yuki</b> · ' +
        result.yuki +
        ' booked &nbsp; <b>Sora</b> · ' +
        result.sora +
        ' booked</p><p>Same count · ' +
        (result.same ? 'pass' : 'fail') +
        '<br>One each · ' +
        (result.valid ? 'pass' : 'fail') +
        '</p><strong>' +
        verdict +
        '</strong>';
      return;
    }
    if (e.target.id !== 'mail-form') return;
    e.preventDefault();
    const d = read(),
      bag = active(d);
    if (!bag || bag.solved) {
      render(catalog);
      return;
    }
    const item = bag.cards[bag.at],
      c = allCards.find((v) => v.id === item.id),
      q = caseDetails(c, item.variant),
      value =
        e.target.elements['post-count']?.value ??
        e.target.querySelector('input').value;
    bag.answer.number = value;
    if (c.marks && Number.isInteger(bag.answer.choice) && value !== '')
      bag.lastStamp = bag.answer.choice;
    if (bag.answer.choice === undefined || value === '') {
      bag.message = 'Choose an action and enter a number before stamping.';
    } else if (bag.answer.choice !== q.correct || Number(value) !== q.number) {
      bag.help = true;
      bag.message = 'Read the correction, then try the guest’s order again.';
    } else {
      bag.solved = true;
      bag.message = pairTopic()
        ? bag.help
          ? 'Ticket stamped after correction.'
          : 'First-try postmark earned.'
        : bag.help
          ? 'Delivered after correction. This topic returns tomorrow.'
          : 'First-try postmark earned.';
      if (!bag.help) bag.clean++;
      if (!pairTopic())
        d.stats[c.id] = E.record(d.stats[c.id], E.day(), bag.help);
    }
    save(d);
    render(catalog);
    (
      node.querySelector('[data-mail="next"]') ||
      node.querySelector('#mail-value, [name=post-count]')
    )?.focus({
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
      const blob = new Blob([postcard(d) + '\n'], {
          type: 'text/plain;charset=utf-8',
        }),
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
    if (a === 'replay' && pairTopic()) delete d.pairs[pairTopic().id];
    if (a === 'start' && !bag && !pairTopic()) {
      const cards = E.select(allCards, d.stats, day);
      if (cards.length) d.bag = newBag(cards, day);
    }
    if (a === 'choose' && bag && !bag.solved) {
      bag.answer.choice = Number(b.dataset.choice);
    }
    if (a === 'next' && bag?.solved) {
      bag.at++;
      delete bag.lastStamp;
      const topic = pairTopic();
      if (topic && bag.at === bag.cards.length) {
        d.seals ||= {};
        d.seals[topic.id] = true;
      }
      bag.answer = {};
      bag.help = false;
      bag.solved = false;
      bag.message = '';
    }
    save(d);
    render(catalog);
    if (a === 'next' || a === 'replay') {
      const title = node.querySelector('#mail-desk h2');
      title.tabIndex = -1;
      title.focus();
      return;
    }
    (a === 'choose'
      ? node.querySelector('[data-choice="' + b.dataset.choice + '"]')
      : node.querySelector(
          '[data-mail="choose"],[data-mail="start"],.pair-actions a,summary',
        )
    )?.focus({ preventScroll: true });
  });
  return { render };
})();
