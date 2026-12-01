const OnsenRooms = (() => {
  const E = OnsenEngine,
    fixture = E.data[0],
    s = fixture.snap;
  const button = (action, label, disabled = false) =>
    '<button type="button" data-play="' +
    action +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    label +
    '</button>';
  const short = (v) => '<code>' + v.slice(0, 8) + '</code>';
  const wrap = (task, body) => '<h2>' + task + '</h2>' + body;
  const controls = (items) => '<div class="actions">' + items.join('') + '</div>';
  function ledger(v) {
    return (
      '<div class="ledger"><span>☀ Morning <b>' +
      v.morning +
      '</b></span><span>☾ Evening <b>' +
      v.evening +
      '</b></span><span>🌱 Tomorrow <b>' +
      v.tomorrow +
      '</b></span></div>'
    );
  }
  const things = [
    ['Checked-out file', 'locker'],
    ['Staging index', 'locker'],
    ['Commit object', 'shelf'],
    ['Ordinary branch ref', 'shelf'],
    ['Service port', 'outside'],
    ['Database service', 'outside'],
  ];
  function fresh() {
    return {
      step: 0,
      sorted: 0,
      round: 0,
      slat: 0,
      branches: [],
      joined: false,
      checked: false,
      shift: 0,
      candidate: 'fox',
      review: '',
      test: '',
      dirty: false,
      patch: 'strict',
      runs: {},
      note: '',
      done: false,
    };
  }
  function render(id, r) {
    if (id === 'lockers') {
      const stages = ['Edit morning file', 'Stage the patch', 'Commit it'];
      let content =
        '<div class="benches"><article><b>🐾 Michi · west locker</b><p>File ' +
        (r.step ? 5 : 2) +
        ' guests · Index ' +
        (r.step >= 2 ? 5 : 2) +
        ' · HEAD ' +
        short(r.step >= 3 ? s.michi.sha : s.base.sha) +
        '</p></article><article><b>🐈 Koko · east locker</b><p>File 2 guests · Index 2 · HEAD ' +
        short(s.base.sha) +
        '</p></article></div>';
      if (r.step < 3)
        return wrap(
          'Stitch a morning booking',
          content + controls(stages.map((v, i) => button('step' + i, v, i < r.step))),
        );
      const card = things[r.sorted];
      return wrap(
        'Return the locker tags',
        content +
          '<p>Koko can now look up Michi’s commit ' +
          short(s.michi.sha) +
          ' from her worktree. Sort the six locker tags.</p>' +
          (card
            ? '<div class="slip">Tag ' +
              (r.sorted + 1) +
              ' / 6 <strong>' +
              card[0] +
              '</strong></div>' +
              controls([
                button('locker', 'Private to this worktree'),
                button('shelf', 'Shared repository'),
                button('outside', 'External service'),
              ])
            : '<p>All six tags are back in place.</p>'),
      );
    }
    if (id === 'slats') {
      const order = fixture.slats[r.round],
        who = r.round ? 'Koko' : 'Michi';
      return wrap(
        who + ' stands at the loom',
        '<p>Ordinary two-branch merge · ' +
          who +
          ' holds the current branch. The host has approved <b>10:00</b>.</p><div class="ledger">' +
          ['Ancestor', 'Current', 'Incoming']
            .map(
              (label, i) =>
                '<span>Stage ' +
                (i + 1) +
                ' · ' +
                label +
                '<b>' +
                (i < r.slat ? order[i] : '○') +
                '</b></span>',
            )
            .join('') +
          '</div><p>' +
          (r.slat < 3
            ? 'Hang the ' +
              ['common ancestor', 'current branch', 'incoming branch'][r.slat] +
              ' slat.'
            : 'Choose the final opening time from the host’s sign.') +
          '</p>' +
          controls(['10:00', '09:00', '08:30'].map((v) => button('time' + v, v, r.done))),
      );
    }
    if (id === 'join') {
      const c = r.done ? s.fox : r.joined ? s.join : s.base;
      return wrap(
        'Book the bathhouse',
        ledger(c) +
          '<p>Today’s towel rail holds <b>8</b>. The Fox party can move to tomorrow. Keep all guests and move only the excess.</p>' +
          controls([
            button('michi', 'Test Michi’s branch' + (r.branches.includes('michi') ? ' ✓' : '')),
            button('koko', 'Test Koko’s branch' + (r.branches.includes('koko') ? ' ✓' : '')),
            button('join', 'Pull merge shuttle', r.joined),
            button('check', 'Count joined bookings', !r.joined),
          ]) +
          (r.checked && !r.done
            ? '<div class="slip"><strong>' +
              r.shift +
              ' Fox guests to tomorrow</strong>' +
              controls([
                button('minus', '− One'),
                button('plus', '+ One'),
                button('move', 'Move volunteers'),
              ]) +
              '</div>'
            : ''),
      );
    }
    if (id === 'lantern') {
      const c = s[r.candidate];
      return wrap(
        'Light the two receipt lanterns',
        '<p>Release policy · Review and clean acceptance must name the active commit.</p><div class="slip">Candidate ' +
          short(c.sha) +
          ' · Tree ' +
          short(c.tree) +
          ' · ' +
          (r.dirty ? 'Locally edited file' : 'Clean checkout') +
          '</div><div class="ledger"><span>Review <b>' +
          (r.review ? short(r.review) : '○') +
          '</b></span><span>Clean test <b>' +
          (r.test ? short(r.test) : '○') +
          '</b></span></div>' +
          controls([
            button('review', 'Sign this revision'),
            button('test', 'Run acceptance'),
            button('clean', 'Restore clean checkout'),
            button('seal', 'Seal revision', r.done),
          ]),
      );
    }
    const rows = E.inspection(r.patch);
    return wrap(
      'Repair the admission counter',
      '<p>Choose a patch. The inspector keeps the same cases while you change the implementation.</p>' +
        controls(
          [
            ['strict', 'Original · total &lt; capacity'],
            ['yes', 'Always admit'],
            ['fixed', 'Validate and use ≤'],
          ].map(([k, v]) => button('patch' + k, (r.patch === k ? '✓ ' : '') + v)),
        ) +
        '<div class="slip"><strong>' +
        {
          strict: 'validate inputs → total < capacity',
          yes: 'return true',
          fixed: 'validate inputs → total ≤ capacity',
        }[r.patch] +
        '</strong></div>' +
        controls([
          button('target', 'Run exact-fit case'),
          button('old', 'Run regression cases'),
          button('award', 'Submit patch'),
        ]) +
        '<div class="testlist">' +
        rows
          .map((t, i) => {
            const ran = r.runs[r.patch + (i ? 'old' : 'target')];
            return (
              '<div><b>' +
              t.label +
              '</b> ' +
              t.used +
              ' + ' +
              t.party +
              ' / ' +
              t.cap +
              '<span>' +
              (ran ? (t.want === t.got ? '✓ Pass' : '× Failed') : '○ Sealed') +
              '</span></div>'
            );
          })
          .join('') +
        '</div>',
    );
  }
  function play(id, r, action) {
    if (r.done) return;
    if (id === 'lockers') {
      if (r.step < 3) {
        if (action === 'step' + r.step) {
          r.step++;
          r.note = [
            '',
            'Michi’s working file now has five guests.',
            'The index holds the edited file.',
            'Koko can see the new object in the shared repository.',
          ][r.step];
        } else r.note = 'Follow the patch from working file to index to commit.';
      } else if (action === things[r.sorted][1]) {
        r.sorted++;
        r.done = r.sorted === things.length;
        r.note = 'That tag is home.';
      } else
        r.note =
          'Check which part belongs to the checkout, the common repository, or the service host.';
    } else if (id === 'slats') {
      const expected = r.slat < 3 ? fixture.slats[r.round][r.slat] : '10:00';
      if (action !== 'time' + expected)
        r.note =
          r.slat === 3
            ? 'Read the host’s opening-time decision.'
            : 'Compare the branch names and the ancestor time in the worked example.';
      else if (r.slat < 3) {
        r.slat++;
        r.note = 'Slat fitted.';
      } else if (!r.round) {
        r.round++;
        r.slat = 0;
        r.note = 'Now reverse the merge. Koko stands on her branch.';
      } else {
        r.done = true;
        r.note = 'Both orientations resolve to the approved opening time.';
      }
    } else if (id === 'join') {
      if (['michi', 'koko'].includes(action)) {
        if (!r.branches.includes(action)) r.branches.push(action);
        const v = s[action];
        r.note = v.morning + ' + ' + v.evening + ' = 7. This branch passes.';
      }
      if (action === 'join') {
        if (r.branches.length < 2) r.note = 'Test both separate booking branches first.';
        else {
          r.joined = true;
          r.note = 'Git merged both files without a text conflict.';
        }
      }
      if (action === 'check' && r.joined) {
        r.checked = true;
        r.note = '10 guests for 8 towels. The integrated acceptance check fails.';
      }
      if (r.checked) {
        if (action === 'plus') r.shift = Math.min(3, r.shift + 1);
        if (action === 'minus') r.shift = Math.max(0, r.shift - 1);
        if (action === 'move') {
          r.done = r.shift === 2;
          r.note = r.done
            ? '8 today + 2 tomorrow. Every guest has a booking.'
            : 'Move the minimum number who cannot fit today.';
        }
      }
    } else if (id === 'lantern') {
      const sha = s[r.candidate].sha;
      if (action === 'review') {
        r.review = sha;
        r.note = 'Signed ' + sha.slice(0, 8) + '.';
      }
      if (action === 'test') {
        if (r.dirty)
          r.note =
            'The working file differs from the release tree. Restore the clean checkout first.';
        else {
          r.test = sha;
          r.note = 'Clean run passed for ' + sha.slice(0, 8) + '.';
        }
      }
      if (action === 'clean') {
        r.dirty = false;
        r.note = 'Checkout matches the candidate.';
      }
      if (action === 'seal') {
        if (r.review !== sha || r.test !== sha)
          r.note = 'The two receipt IDs must both match the candidate.';
        else if (r.candidate === 'fox') {
          r.candidate = 'foxStamp';
          r.dirty = true;
          r.note =
            'A restamp made a new commit with the same tree. Someone also edited this checkout. Certify the active revision.';
        } else {
          r.done = true;
          r.note = 'Both lanterns identify the exact repaired release.';
        }
      }
    } else {
      if (action.startsWith('patch') && ['strict', 'yes', 'fixed'].includes(action.slice(5))) {
        r.patch = action.slice(5);
        r.note = 'Candidate loaded.';
      }
      if (['target', 'old'].includes(action)) {
        r.runs[r.patch + action] = true;
        r.note = 'Read the inspector’s case results below.';
      }
      if (action === 'award') {
        r.done = r.patch === 'fixed' && r.runs.fixedold && r.runs.fixedtarget;
        r.note = r.done
          ? 'All five independent checks passed.'
          : 'Run both suites on a candidate that passes every case.';
      }
    }
  }
  return { button, controls, fresh, render, play, short, ledger };
})();
