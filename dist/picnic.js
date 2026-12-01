(function () {
  const E = PicnicEngine,
    esc = MikoFlow.clean,
    root = document.querySelector('#picnic'),
    ids = Object.keys(PicnicBook),
    cache = {};
  const labels = { basket: 'Memory basket', bell: 'Rain bell', ribbons: 'Invitation relay' };
  let id = '',
    s = null,
    message = '',
    selectedCat = 'Michi';
  const key = (type, station) => 'miko-picnic-v1/' + type + '/' + station;
  function get(type, station) {
    try {
      return JSON.parse(localStorage.getItem(key(type, station)));
    } catch {
      return null;
    }
  }
  function save(type, station, value) {
    try {
      localStorage.setItem(key(type, station), JSON.stringify(value));
    } catch {}
  }
  function start(k) {
    if (k === 'basket')
      return { round: 0, packed: [], weights: [1, 1, 1], phase: 'pack', answers: [] };
    if (k === 'bell') return { seen: 0, phase: 'listen', idea: '', pins: [], tasks: [] };
    return { topics: [], phase: 'meet', counts: [0, 0, 0], path: [], fork: false };
  }
  function seal() {
    s.done = true;
    save('badge', id, true);
  }
  const button = (op, v, label, on, cls = '') =>
    `<button type="button" class="${cls}" data-op="${op}" data-v="${esc(v)}"${on === undefined ? '' : ` aria-pressed="${on}"`}>${esc(label)}</button>`;
  const go = (k, label, cl = '') => `<a class="${cl}" href="${location.search}#${k}">${label}</a>`;
  function sourceShelf() {
    return `<details class="p-sources"><summary>Research shelf</summary><ul>${PicnicSources.map(([t, u]) => `<li><a href="${u}">${esc(t)}</a></li>`).join('')}</ul></details>`;
  }
  function home() {
    const next = ids.find((k) => !get('badge', k)) || ids[0];
    root.innerHTML = `<section class="picnic-poster"><img src="assets/lantern-picnic.webp" alt="Michi hands Koko a folded invitation under the lanterns. A third cat sits on a distant bench."><div class="invite"><span class="seal-icon" aria-hidden="true">✉</span><p class="overline">An invitation from Michi &amp; Koko</p><h1>Lantern Picnic</h1><p>There’s room on the blanket. Find the promise, follow the rain, and see how far one invitation travels.</p>${go(next, 'Open the picnic gate →', 'cta')}</div></section><div class="outing-list">${ids.map((k, i) => go(k, `<span class="out-icon">${['▤', '♢', '✉'][i]}</span><div><small>${PicnicBook[k].rank}</small><strong>${PicnicBook[k].name}</strong><span>${PicnicBook[k].topic}</span></div>`, 'outing-card')).join('')}</div>${sourceShelf()}`;
  }
  const toggled = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  const objective = (title, desc) =>
    `<div class="picnic-order"><strong>${esc(title)}</strong><p>${esc(desc)}</p></div>`;
  const tools = (...items) => '<div class="picnic-tools">' + items.join('') + '</div>';
  const call = (op, label) => button(op, '', label, undefined, 'cta');
  function basketView() {
    const q = s.round === 0 ? 0 : 1,
      rows = E.rank(q, s.weights, s.round === 2 ? ['A', 'C'] : []);
    const question = E.questions[q];
    const instructions =
      s.phase === 'cite'
        ? 'Pick the record that directly answers the question.'
        : s.round === 2
          ? 'Reopen the snack question after reading A and C at noon. Their ages are now zero. Pack the two highest-scoring records.'
          : 'Pack the top two records under the paper’s equal-weight rule. Try turning a scoring ingredient off to see what moves.';
    const tray = [...rows]
      .sort((a, b) => a.id.localeCompare(b.id))
      .map(
        (r) =>
          `<div class="memory-row"><span class="memory-id">${r.id}</span><div><b>${esc(r.text)}</b><div class="score-track" aria-label="Score ${r.score.toFixed(3)}">${r.norm.map((n, j) => `<i class="bar-${j}" style="width:${n * s.weights[j] * 33.333}%"></i>`).join('')}</div><small>${r.hours} h since read · importance ${r.importance} · cosine ${r.cos[q].toFixed(2)}</small></div><strong>${r.score.toFixed(3)}</strong>${button(s.phase === 'cite' ? 'cite' : 'pack', r.id, s.phase === 'cite' ? 'Cite ' + r.id : s.packed.includes(r.id) ? 'In basket' : 'Pack ' + r.id, s.phase === 'pack' ? s.packed.includes(r.id) : undefined)}</div>`,
      )
      .join('');
    const math = rows
      .map(
        (r) =>
          `<li><b>${r.id}</b> · ${r.norm.map((n, i) => n.toFixed(3) + (s.weights[i] ? '' : ' × 0')).join(' + ')} = ${r.score.toFixed(3)}</li>`,
      )
      .join('');
    return (
      objective(question, instructions) +
      `<div class="timebar"><span>${['Noon · blankets', 'Same noon snapshot · snack', 'After reading A and C · snack'][s.round]}</span><b>Basket ${s.packed.length} / 2</b></div><div class="weigh">${['Recency', 'Importance', 'Relevance'].map((t, i) => button('weight', i, t, !!s.weights[i], 'weight-' + i)).join('')}</div><div class="memory-stack">${tray}</div>` +
      (s.phase === 'pack' ? tools(call('weigh', 'Weigh my basket')) : '') +
      `<details class="math"><summary>Show the arithmetic</summary><p>Recency is 0.995 raised to hours since last access. For each column, subtract its minimum and divide by its range. Add the three terms using full precision.</p><ul>${math}</ul><p>The game supplies the importance values and cosine similarities. Two records fit this basket.</p></details>`
    );
  }
  function basketAction(op, v) {
    const q = s.round === 0 ? 0 : 1,
      rows = E.rank(q, s.weights, s.round === 2 ? ['A', 'C'] : []);
    if (op === 'weight') {
      s.weights[v] = 1 - s.weights[v];
      s.phase = 'pack';
      message = 'The scores and order now use the lit ingredients.';
      return;
    }
    if (op === 'pack' && s.phase === 'pack') {
      if (!s.packed.includes(v) && s.packed.length === 2) {
        message = 'Both basket spaces are full. Tap a packed record to lift it out.';
        return;
      }
      s.packed = toggled(s.packed, v);
      message = '';
      return;
    }
    if (op === 'weigh' && s.phase === 'pack') {
      if (s.weights.some((w) => !w)) {
        message = 'Light all three ingredients to reproduce the reported equal-weight rule.';
        return;
      }
      if (
        !same(
          s.packed,
          rows.slice(0, 2).map((r) => r.id),
        )
      ) {
        message = 'Compare the totals. Both spaces belong to the two highest-scoring records.';
        return;
      }
      s.phase = 'cite';
      message = 'The basket is packed. Which record actually answers the question?';
      return;
    }
    if (op === 'cite' && s.phase === 'cite') {
      if (!s.packed.includes(v)) {
        message = 'Only records carried in the basket are available to the reader.';
        return;
      }
      if (v !== (q === 0 ? 'A' : 'B')) {
        message = 'That memory ranked well. Read its wording for the promise or the food itself.';
        return;
      }
      s.answers.push({
        question: E.questions[q],
        basket: rows.slice(0, 2).map((r) => r.id),
        citation: v,
      });
      if (s.round === 2) {
        seal();
        message = 'Even after the old storm became recent, the tart supplied the snack answer.';
      } else {
        s.round++;
        s.phase = 'pack';
        s.packed = [];
        message =
          s.round === 1
            ? 'Nori promised the blankets. Replay the same noon with a different question.'
            : 'The tart supplied the answer. Now let the first basket update its last-access times.';
      }
    }
  }
  function bellView() {
    const points = 137 + E.evidence.slice(3, 3 + s.seen).reduce((n, e) => n + e.importance, 0);
    if (s.phase === 'listen')
      return (
        objective(
          'Ring the reflection bell.',
          'Read the afternoon events in order. Ring when the running importance goes above 150.',
        ) +
        `<div class="bell-counter"><span aria-hidden="true">♢</span><strong>${points}</strong><small>importance points</small></div><progress max="160" value="${points}"></progress><div class="event-list">${
          E.evidence
            .slice(3, 3 + s.seen)
            .map((e) => `<p><b>${e.time} · ${e.id}</b> ${e.text} <b>+${e.importance}</b></p>`)
            .join('') || '<p>Koko starts this shift with 137 points.</p>'
        }</div>` +
        tools(
          s.seen < 2 ? call('observe', 'Listen for the next event') : '',
          button('ring', '', 'Ring the bell'),
        )
      );
    if (s.phase === 'reflect')
      return (
        objective(
          'Sew an inference to its evidence.',
          'Choose a claim, then pin three observations that support it. Each pin keeps its own source ID.',
        ) +
        tools(
          button('idea', 'help', 'Mimi helps when setup goes wrong.', s.idea === 'help'),
          button('idea', 'shop', 'Mimi owns the lantern shop.', s.idea === 'shop'),
        ) +
        `<div class="pinboard">${E.evidence.map((e) => button('pin', e.id, `${e.id} · ${e.text}`, s.pins.includes(e.id))).join('')}</div>` +
        tools(call('reflect', 'Stitch the reflection'))
      );
    const a = E.plan(s.tasks),
      schedule = s.tasks.length
        ? a.slots
            .map(
              (t) =>
                `<li class="${t.why ? 'clash' : ''}"><b>${E.clock(t.start)}–${E.clock(t.end)}</b> ${E.tasks[t.id].label}</li>`,
            )
            .join('')
        : '<li>The next 40 minutes are open.</li>';
    return (
      objective(
        'Get the picnic under cover by 17:00.',
        s.phase === 'rain'
          ? 'Rain begins at 16:20. The gazebo is dry. Decide what Koko should do with the rest of the meadow schedule.'
          : 'Add task cards in the order Koko should perform them. Each card takes time and starts where the last card ended.',
      ) +
      `<div class="weather-strip">☂ <b>16:20 · Rain at the meadow</b><span>Dry shelter at the gazebo</span></div><ol class="schedule"><li class="past"><b>16:00–16:20</b> Blankets set at meadow · completed</li>${s.phase === 'rain' ? '<li><b>16:20–16:30</b> Finish setting meadow blankets</li><li><b>16:30–17:00</b> Light meadow lanterns</li>' : schedule}</ol>` +
      (s.phase === 'rain'
        ? tools(button('continue', '', 'Keep the meadow plan'), call('react', 'React to rain'))
        : tools(
            ...Object.entries(E.tasks).map(([k, v]) =>
              button('task', k, v.label + ' · ' + v.minutes + 'm'),
            ),
          ) + tools(button('lift', '', 'Lift last task'), call('plan', 'Run Koko’s plan')))
    );
  }
  function bellAction(op, v) {
    if (s.phase === 'listen') {
      if (op === 'observe' && s.seen < 2) {
        s.seen++;
        message = E.evidence[2 + s.seen].text;
        return;
      }
      if (op === 'ring') {
        if (s.seen !== 2) {
          message = 'The bell needs a total above 150. Listen for the next event.';
          return;
        }
        s.phase = 'reflect';
        message = '152 crosses the threshold. Look for a pattern in Koko’s memories.';
      }
      return;
    }
    if (s.phase === 'reflect') {
      if (op === 'idea') s.idea = v;
      else if (op === 'pin') s.pins = toggled(s.pins, v);
      else if (op === 'reflect') {
        if (!E.reflection(s.pins, s.idea)) {
          message =
            'Look for three occasions on which Mimi offered help. The shop sign does not establish ownership.';
          return;
        }
        s.phase = 'rain';
        message = 'Reflection added with sources E07, E19 and E22. A new observation has arrived.';
      }
      return;
    }
    if (s.phase === 'rain') {
      if (op === 'continue')
        message =
          'At 16:30 the original plan needs dry meadow lanterns. Koko can already see the rain.';
      if (op === 'react') {
        s.phase = 'plan';
        message = 'Only the time from 16:20 onward is open for replanning.';
      }
      return;
    }
    if (op === 'task') {
      if (s.tasks.length >= 5) {
        message = 'Lift a task to make room on the schedule.';
        return;
      }
      s.tasks.push(v);
      message = '';
    }
    if (op === 'lift') {
      s.tasks.pop();
      message = 'Last task lifted.';
    }
    if (op === 'plan') {
      const a = E.plan(s.tasks);
      message = a.why;
      if (a.ok) seal();
    }
  }
  function world() {
    const at = ['gates', 'trace', 'compare', 'done'].includes(s.phase)
      ? 'gates'
      : s.phase === 'calendar'
        ? 'calendar'
        : 'morning';
    const topics = s.done && s.fork ? [...s.topics.slice(0, 4), 'picnic'] : s.topics;
    return { sim: E.replay(topics, at), at, topics };
  }
  const standard = E.meetings.map((m) => m.topic);
  function baseline() {
    return E.replay(standard, 'gates');
  }
  function encounterView() {
    const { sim } = world(),
      m = E.meetings[s.topics.length];
    if (m)
      return (
        objective(
          m.time + ' · ' + m.at + ' meeting',
          `${m.speaker} meets ${m.listeners.join(' and ')}. The town reporter’s note reads “${m.topic === 'picnic' ? 'Meet at the gazebo at 17:00.' : 'The berries are ripe today.'}” Choose what the speaker actually shares.`,
        ) +
        tools(
          call('say', 'Pass the invitation'),
          button('berries', '', 'Talk about berries'),
          s.topics.length ? button('back', '', 'Rewind one meeting') : '',
        )
      );
    if (!s.topics.every((t, i) => t === standard[i]))
      return (
        objective(
          'Compare your morning to the reporter’s notebook.',
          'Your conversations made a different history. Rewind to the first changed meeting to reproduce the recorded picnic.',
        ) +
        tools(
          button('back', '', 'Rewind one meeting'),
          button('diverge', '', 'Return to first changed meeting'),
        )
      );
    return (
      objective(
        'The morning route is complete.',
        'Inspect the cats’ memories. Advance to see which guests added a plan to their calendar.',
      ) +
      tools(
        call('calendar', 'Open the afternoon calendars'),
        button('back', '', 'Rewind one meeting'),
      )
    );
  }
  function ribbonsWork() {
    if (s.phase === 'meet') return encounterView();
    if (s.phase === 'calendar')
      return (
        objective(
          'Who put the picnic on their calendar?',
          'Tap a cat to inspect its private stream. Four invited or organizing cats have calendar entries. Advance to 17:00 to check the gazebo.',
        ) + tools(call('gate', 'Open the gazebo gate'))
      );
    if (s.phase === 'gates')
      return (
        objective(
          'Count the town, its plans and its arrivals.',
          'Use each cat’s invitation, calendar and gate records. Count the host among the eight residents. Nori’s afternoon schedule changed.',
        ) +
        `<div class="tallies">${['Heard or hosting', 'Planned before conflict', 'Arrived at gate'].map((n, i) => `<label>${n}<select data-count="${i}">${Array.from({ length: 9 }, (_, j) => `<option value="${j}" ${j === s.counts[i] ? 'selected' : ''}>${j}</option>`).join('')}</select></label>`).join('')}</div>` +
        tools(call('audit', 'Check the attendance book'))
      );
    if (s.phase === 'trace')
      return (
        objective(
          'Trace Taro’s invitation to its source.',
          'Pin the dialogue IDs from the host to Taro in order. A repeated invitation is still a separate dialogue entry.',
        ) +
        tools(
          ...E.meetings.map((m) =>
            button('thread', m.id, m.id + ' · ' + m.speaker, s.path.includes(m.id)),
          ),
        ) +
        `<p class="threadline">${s.path.join(' → ') || 'No ribbons pinned yet.'}</p>` +
        tools(button('unthread', '', 'Lift last pin'), call('prove', 'Trace the ribbon'))
      );
    return (
      objective(
        'Change one conversation.',
        'Replay D5 with Pippa sharing the time and place. The morning’s other encounters and the calendar fixtures stay the same. Check Chai’s memory and compare both runs.',
      ) + tools(call('fork', 'Give Chai the invitation'))
    );
  }
  function ribbonAction(op, v) {
    if (s.phase === 'meet') {
      if ((op === 'say' || op === 'berries') && s.topics.length < 5) {
        s.topics.push(op === 'say' ? 'picnic' : 'berries');
        const event = E.replay(s.topics).events.at(-1);
        message =
          event.id +
          ' · “' +
          event.words +
          '” ' +
          (event.added.length
            ? 'New listeners: ' + event.added.join(', ') + '.'
            : 'No new listener learned the invitation.');
        return;
      }
      if (op === 'back') {
        s.topics.pop();
        message =
          'One conversation rewound. Its memory entries have been removed from this replay.';
      }
      if (op === 'diverge') {
        const i = s.topics.findIndex((t, j) => t !== standard[j]);
        if (i >= 0) s.topics = s.topics.slice(0, i);
        message = 'You are back at the first changed encounter.';
      }
      if (
        op === 'calendar' &&
        s.topics.length === 5 &&
        s.topics.every((t, i) => t === standard[i])
      ) {
        s.phase = 'calendar';
        selectedCat = 'Nori';
        message = 'Nori planned to come. See what happens at 16:50.';
      }
      return;
    }
    if (op === 'gate' && s.phase === 'calendar') {
      s.phase = 'gates';
      selectedCat = 'Nori';
      message = 'The gate is open. Nori received a conflicting appointment.';
      return;
    }
    if (op === 'audit' && s.phase === 'gates') {
      const a = baseline(),
        counts = [a.heard.length, a.planned.length, a.arrived.length];
      if (!counts.every((n, i) => n === s.counts[i])) {
        message =
          'Count each resident once per column. A berry conversation is a chat record. A vet conflict changes arrival after the plan was made.';
        return;
      }
      s.phase = 'trace';
      selectedCat = 'Taro';
      message = '6 of 8 knew, 4 made plans and 3 arrived. Look at Taro’s first invitation.';
      return;
    }
    if (s.phase === 'trace') {
      if (op === 'thread') {
        if (!s.path.includes(v)) s.path.push(v);
        message = '';
      }
      if (op === 'unthread') s.path.pop();
      if (op === 'prove') {
        const path = E.chain(baseline(), 'Taro').map((e) => e.id);
        if (JSON.stringify(s.path) !== JSON.stringify(path)) {
          message =
            'Read Taro’s sender, then that sender’s first invitation. Reverse the chain to start with Michi.';
          return;
        }
        s.phase = 'compare';
        message = 'Michi → Koko → Sora → Taro. Each link has a dialogue ID.';
      }
      return;
    }
    if (op === 'fork' && s.phase === 'compare') {
      s.fork = true;
      s.phase = 'done';
      seal();
      selectedCat = 'Chai';
      message = 'Chai heard the new message. The three observed arrivals stayed the same.';
    }
  }
  function personPanel() {
    const { sim } = world(),
      logs = sim.logs[selectedCat];
    return `<div class="roster" aria-label="Choose a cat">${E.cats.map((c) => button('cat', c, c, c === selectedCat)).join('')}</div><div class="private-log"><h3>${selectedCat}’s memory</h3>${logs.length ? `<ol>${logs.map((l) => `<li><b>${l.id} · ${l.type}</b> ${esc(l.text)}${l.from ? ' <i>From ' + l.from + '</i>' : ''}</li>`).join('')}</ol>` : '<p>No picnic observations in this stream yet.</p>'}</div>`;
  }
  function journal() {
    const b = baseline(),
      fork = E.replay([...standard.slice(0, 4), 'picnic'], 'gates');
    return {
      edition: 'Lantern Picnic',
      fixture: 'eight residents, authored local encounters',
      baseline: b,
      changedD5: fork,
      sourceChain: E.chain(b, 'Taro'),
      basket: cache.basket?.answers || get('work', 'basket')?.answers || [],
      reflection: (cache.bell || get('work', 'bell'))?.done
        ? {
            inference: 'Mimi helps when setup goes wrong',
            evidence: ['E07', 'E19', 'E22'],
            timeline: E.plan((cache.bell || get('work', 'bell')).tasks).slots,
          }
        : null,
    };
  }
  const finishText = {
    basket:
      'Your three reading baskets include the directly cited answer and the memories that competed for space.',
    bell: 'The completed meadow work survives the rain. Koko packs for 10 minutes, walks for 10, and sets up under cover for 20.',
    ribbons:
      'Your baseline reached six residents. Changing only D5 reaches a seventh. Both runs produce three gate records.',
  };
  function finish() {
    const next = ids[ids.indexOf(id) + 1];
    return `<section class="souvenir"><span class="stamp" aria-hidden="true">✉</span><small>Picnic stamp earned</small><h2>${PicnicBook[id].name}</h2><p>${finishText[id]}</p>${id === 'ribbons' ? tools(button('baseline', '', 'Original picnic', !s.fork), button('alternate', '', 'D5 invitation', s.fork), call('download', 'Download the town journal')) : ''}${next ? go(next, 'Visit ' + PicnicBook[next].name + ' →', 'cta') : ''}${button('again', '', 'Play this outing again')}</section>`;
  }
  function draw() {
    const panel = root.querySelector('.work-body');
    panel.innerHTML = s.done
      ? finish()
      : { basket: basketView, bell: bellView, ribbons: ribbonsWork }[id]();
    if (id === 'ribbons') {
      const w = world();
      PicnicSquare.update(
        root.querySelector('.town-square'),
        s.topics.length,
        w.at,
        w.sim,
        selectedCat,
      );
      root.querySelector('.people').innerHTML = personPanel();
      root.querySelector('.ribbons-board').innerHTML = PicnicSquare.ribbonGraph(w.sim, selectedCat);
      root.querySelector('.town-clock').textContent = s.done
        ? '17:00 · ' + (s.fork ? 'D5 invitation' : 'original picnic')
        : w.at === 'gates'
          ? '17:00 · gazebo gate'
          : w.at === 'calendar'
            ? '16:00 · calendars'
            : E.meetings[s.topics.length]?.time || '12:01 · after the encounters';
    }
    root.querySelector('#picnic-status').textContent = message;
  }
  function page() {
    const b = PicnicBook[id],
      diagram = MikoFlow.html({
        example: b.example,
        stages: b.steps.map(([label, detail]) => ({ label, detail })),
      });
    root.innerHTML = `<div class="pic-head"><small>Lantern Picnic · ${b.rank}</small><h1>${b.name}</h1></div><nav class="out-tabs" aria-label="Picnic outings">${ids.map((k) => go(k, labels[k], k === id ? 'selected' : '')).join('')}</nav><div class="p-layout"><section class="work-mat">${id === 'ribbons' ? '<strong class="town-clock"></strong>' + PicnicSquare.build() : ''}<div class="work-body"></div><p id="picnic-status" role="status"></p>${id === 'ribbons' ? '<div class="people"></div>' : ''}</section><aside class="p-book"><h2>Field sketch</h2>${diagram}<p>${{ basket: 'Smallville used model-rated importance and embedding similarity. Here the numbers are printed on the cards so you can check the arithmetic.', bell: 'Smallville generated reflections and future plans with a language model. This five-card board lets you inspect every source and run the timetable yourself.', ribbons: 'Eight simulated cats share five authored encounters. Gold nameplates mark residents with a picnic invitation. Tap any cat to read its own record.' }[id]}</p><a href="field-note-22.html">Read the picnic letter ↗</a>${id === 'ribbons' ? '<section class="ribbons-board"></section>' : ''}</aside></div>${sourceShelf()}`;
    draw();
  }
  function record() {
    cache[id] = s;
    save('work', id, s);
  }
  function chooseCat(v) {
    if (!E.cats.includes(v)) return;
    selectedCat = v;
    const w = world();
    PicnicSquare.update(root.querySelector('.town-square'), s.topics.length, w.at, w.sim, v);
    root.querySelector('.people').innerHTML = personPanel();
    root.querySelector('.ribbons-board').innerHTML = PicnicSquare.ribbonGraph(w.sim, selectedCat);
  }
  root.addEventListener('keydown', (e) => {
    const cat = e.target.closest('[data-cat]');
    if (cat && [' ', 'Enter'].includes(e.key)) {
      e.preventDefault();
      chooseCat(cat.dataset.cat);
    }
  });
  root.addEventListener('change', (e) => {
    if (e.target.matches('[data-count]')) {
      s.counts[Number(e.target.dataset.count)] = Number(e.target.value);
      record();
    }
  });
  root.addEventListener('click', (e) => {
    const cat = e.target.closest('[data-cat]');
    if (cat) {
      chooseCat(cat.dataset.cat);
      return;
    }
    const b = e.target.closest('[data-op]');
    if (!b) return;
    const op = b.dataset.op,
      v = b.dataset.v;
    if (op === 'cat') {
      chooseCat(v);
      root.querySelector(`.roster [data-v="${v}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (op === 'download') {
      const u = URL.createObjectURL(
        new Blob([JSON.stringify(journal(), null, 2)], { type: 'application/json' }),
      );
      const a = document.createElement('a');
      a.href = u;
      a.download = 'miko-lantern-picnic.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 2000);
      return;
    }
    if (op === 'again') {
      s = start(id);
      message = 'The new outing is ready.';
    } else if (s.done && id === 'ribbons' && ['baseline', 'alternate'].includes(op)) {
      s.fork = op === 'alternate';
      selectedCat = 'Chai';
      message = s.fork ? 'Chai received D5 as an invitation.' : 'Chai remembers the berries in D5.';
    } else if (!s.done)
      ({ basket: basketAction, bell: bellAction, ribbons: ribbonAction })[id](op, v);
    record();
    const y = scrollY;
    draw();
    const next = [...root.querySelectorAll('.work-body [data-op]')].find(
      (el) => el.dataset.op === op && el.dataset.v === v,
    );
    (next || root.querySelector('.work-body button,.work-body a'))?.focus({ preventScroll: true });
    scrollTo(0, y);
  });
  function route() {
    id = location.hash.slice(1);
    message = '';
    if (ids.includes(id)) {
      s = cache[id] || get('work', id) || start(id);
      selectedCat = 'Michi';
      page();
    } else {
      id = '';
      home();
    }
    scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();
})();
