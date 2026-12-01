(() => {
  const T = LanternTrio,
    el = (id) => document.getElementById(id),
    key = 'miko-orchard-trio-v1/';
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  const colors = { red: '#ef9e88', gold: '#f6d47c', blue: '#8ccad7' };
  const who = { red: 'Michi · Red', gold: 'Koko · Gold', blue: 'Fig · Blue' };
  const code = {
    group: 'asyncio.TaskGroup()',
    gather: 'asyncio.gather()',
    collect: 'gather(return_exceptions=True)',
  };
  const status = {
    waiting: 'On assignment',
    failed: 'Notice missing',
    returned: 'Slip returned',
    cancelled: 'Work cancelled',
  };
  function read(k) {
    try {
      return JSON.parse(localStorage.getItem(key + k));
    } catch {
      return null;
    }
  }
  function save(k, v) {
    try {
      localStorage.setItem(key + k, JSON.stringify(v));
    } catch {}
  }
  let s = T.replay(read('moves'));
  const btn = (cmd, v, label) =>
    '<button type="button" data-cmd="' + cmd + '" data-v="' + v + '">' + label + '</button>';
  function needed(actor) {
    if (s.stage === 'red' && actor === 'red') return ['red'];
    if (s.stage === 'order' && actor !== 'red') return ['cue', actor === 'gold' ? 'late' : 'early'];
    if (s.stage === 'gold' && actor === 'gold') return ['gold'];
    return null;
  }
  function stage(f) {
    el('beat').textContent = f ? cap(f.beat) : 'Before the curtain';
    el('cast').innerHTML = Object.keys(who)
      .map((name) => {
        const prop = f?.scouts[name],
          held = f?.borrowed.includes(name);
        return (
          '<button type="button" class="actor ' +
          name +
          '" data-actor="' +
          name +
          '" data-lit="' +
          Boolean(held) +
          '" style="--light:' +
          colors[name] +
          '" ' +
          (needed(name) ? '' : 'disabled') +
          ' aria-label="Cue ' +
          name +
          ' scout"><span class="light" aria-hidden="true">' +
          (held ? '✦' : '·') +
          '</span><i class="cat" aria-hidden="true"></i><b>' +
          who[name] +
          '</b><small>' +
          (prop ? status[prop] : 'Backstage') +
          '</small></button>'
        );
      })
      .join('');
    const cabinet = f?.borrowed.map(cap).join(', ') || 'None',
      slips = f?.slips.map(cap).join(', ') || 'None';
    el('ledgers').innerHTML =
      '<article><b>Coordinator</b><span>' +
      (f ? cap(f.parent) : 'Not started') +
      '</span><small>' +
      (s.policy ? code[s.policy] : 'Choose a baton') +
      '</small></article><article><b>Checked-out lamps</b><span>' +
      cabinet +
      '</span></article><article><b>Recorded slips</b><span>' +
      slips +
      '</span><small>' +
      (f?.items.length
        ? 'Parent result · ' + f.items.join(' / ')
        : 'Each slip belongs to its own scout.') +
      '</small></article>';
    el('stamps').innerHTML = s.completed.map((x) => '<span>✦ ' + x + '</span>').join('');
  }
  function draw(note = '', focus = false) {
    const m = T.missions[s.mission],
      f = T.frame(s);
    el('round').textContent = 'Performance ' + (s.mission + 1) + ' of 4';
    el('request').textContent = m.goal;
    const screens = {
      choose: [
        'Choose the conductor’s baton',
        m.title,
        Object.entries(T.batons)
          .map(([k, v]) => btn('hire', k, v))
          .join(''),
      ],
      red: [
        'Send Red to the noticeboard',
        'Tap Michi’s lantern or use the cue below. All three scouts have started and borrowed lamps.',
        btn('red', '', 'Cue Red’s notice'),
      ],
      order: [
        'Who gets the next cue?',
        'Gold will find a missing notice. Blue can bring back a real report. Cue one of them first and watch the other scout.',
        btn('cue', 'early', 'Cue Blue before the failure') +
          btn('cue', 'late', 'Cue Gold while Blue waits'),
      ],
      gold: [
        'Bring Gold onstage',
        'Blue has already filed a slip. Let Gold report the missing notice.',
        btn('gold', '', 'Cue Gold’s missing notice'),
      ],
      inspect: [
        'Who still holds a lamp?',
        'Freeze the stage immediately after the failure response shown in the notebook. Use both the coordinator state and the checked-out lamps to answer.',
        btn('lamp', 'blue', 'Only the blue scout') +
          btn('lamp', 'none', 'No scout') +
          btn('lamp', 'red', 'Only the red scout'),
      ],
      settle: [
        'Let the remaining work settle',
        'Give any waiting scout its cue. Compare the parent’s earlier response with the slips on the wall at the end.',
        btn('settle', '', 'Finish the rehearsal'),
      ],
      report: [
        'What can the coordinator report?',
        'The public slips show completed work. Read the coordinator result before writing the festival bulletin.',
        btn('report', 'passed', 'All three notices succeeded') +
          btn('report', 'failed', 'The coordinator received an error') +
          btn('report', 'labeled', 'A result list marks the missing notice'),
      ],
      repeat: [
        'Try a different rehearsal',
        'Your report matches what happened. The booking for this show asks for a different combination of sibling behavior and cue order.',
        btn('again', '', 'Return to the baton rack'),
      ],
      reward: [
        m.seal + ' seal earned',
        'This performance met the visitor’s request. The lamps are back in the cabinet.',
        btn('next', '', s.mission === 3 ? 'Collect the lantern playbill' : 'Open the next booking'),
      ],
      won: [
        'Orchard Lantern Conductor earned',
        'All four performances are in your playbill. Export the cue order, recorded Python snapshots, and the result of every attempt.',
        btn('export', '', 'Save the playbill') + btn('restart', '', 'Direct the show again'),
      ],
    };
    const [title, prompt, controls] = screens[s.stage];
    el('task').textContent = title;
    el('prompt').textContent = prompt;
    el('controls').innerHTML = controls;
    el('feedback').textContent = note;
    stage(f);
    if (focus) el('task').focus({ preventScroll: true });
  }
  function perform(cmd, v) {
    if (cmd === 'restart') {
      s = T.initial();
      save('moves', []);
      draw('The scouts are backstage again.', true);
      return;
    }
    if (cmd === 'export') {
      const url = URL.createObjectURL(
        new Blob(
          [
            JSON.stringify(
              {
                game: 'Orchard Lantern Trio',
                moves: s.moves,
                performances: s.attempts,
                seals: s.completed,
              },
              null,
              2,
            ),
          ],
          { type: 'application/json' },
        ),
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = 'orchard-lantern-playbill.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }
    const f = T.frame(s);
    if (!T.apply(s, cmd, v || undefined)) {
      if (cmd === 'lamp')
        el('feedback').textContent =
          'Check the cabinet again. The checked-out list is ' +
          (f.borrowed.join(', ') || 'empty') +
          '. A returned slip alone does not say whether a different scout is still running.';
      if (cmd === 'report')
        el('feedback').textContent =
          f.parent === 'results'
            ? 'Gold’s LookupError is an item in the result list. Return the list with that failure labeled.'
            : 'Gold raised a LookupError. The parent state is “' +
              f.parent +
              '”. The gathered call did not return a result list.';
      return;
    }
    save('moves', s.moves);
    if (s.stage === 'won') save('stamp/stage', true);
    let note = '';
    if (cmd === 'hire') note = code[s.policy] + ' is conducting this rehearsal.';
    else if (cmd === 'lamp')
      note = 'The checked-out lamps agree. A scout returns its lamp when its cleanup runs.';
    else if (cmd === 'report' && s.stage === 'repeat')
      note =
        'You used ' +
        T.batons[s.policy] +
        ' and cued Blue ' +
        (s.timing === 'early' ? 'before' : 'after') +
        ' Gold. Re-read the booking and try it another way.';
    draw(note, true);
  }
  el('controls').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cmd]');
    if (b) perform(b.dataset.cmd, b.dataset.v);
  });
  el('cast').addEventListener('click', (e) => {
    const b = e.target.closest('[data-actor]');
    if (!b) return;
    const operation = needed(b.dataset.actor);
    if (operation) perform(...operation);
  });
  el('trio-flow').innerHTML = MikoFlow.html({
    example:
      'Michi records the red slip. Gold fails while Fig still holds the blue lamp under default gather.',
    stages: [
      {
        label: 'Start three scouts',
        detail:
          'Each read-only worker borrows one lamp. The coordinator waits on the gathered tasks.',
      },
      {
        label: 'One fails',
        detail:
          'Gold raises LookupError. The parent receives that first exception. Blue is still waiting for a cue.',
      },
      {
        label: 'Finish the sibling',
        detail:
          'The director keeps the event loop alive and releases Blue. Fig records the blue slip and returns the borrowed lamp in cleanup.',
      },
      {
        label: 'Read the evidence',
        detail:
          'Two observations exist even though the original gather raised. Repeating the run with TaskGroup cancels a still-waiting Blue instead.',
      },
    ],
  });
  draw();
})();
