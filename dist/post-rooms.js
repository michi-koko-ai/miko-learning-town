const PostRooms = (() => {
  const M = MoonPostMemory;
  const btn = (k, v, d = false) =>
    '<button type="button" data-act="' + k + '" ' + (d ? 'disabled' : '') + '>' + v + '</button>';
  const row = (...a) => '<div class="buttons">' + a.join('') + '</div>';
  const vec = (v) => '[' + v.join(', ') + ']';
  const dotlist = (s) => s.live.map((x) => x.dot).join(', ') || '∅';
  const card = (label, body) =>
    '<div class="paper"><small>' + label + '</small><strong>' + body + '</strong></div>';
  const stamps = [
    { who: 'Moon · local write', local: 0, remote: 0 },
    { who: 'Star · independent local write', local: 0, remote: 0 },
    { who: 'Star · receive Moon’s message', local: 2, remote: 4 },
  ];
  const pairs = [
    [
      [1, 0],
      [2, 1],
    ],
    [
      [2, 0],
      [0, 2],
    ],
    [
      [1, 1],
      [1, 1],
    ],
    [
      [3, 2],
      [2, 1],
    ],
  ];
  const relation = ['ancestor', 'concurrent', 'equal', 'descendant'];
  function fresh() {
    const old = M.add(M.emptySet(), 0, 'Lantern club'),
      removed = M.remove(old, 'Lantern club'),
      outside = M.add(M.emptySet(), 1, 'Lantern club');
    return {
      i: 0,
      num: 0,
      notes: [],
      signed: [],
      inc: [],
      read: false,
      v: [1, 1],
      clean: false,
      done: false,
      note: '',
      joined: false,
      stage: 0,
      bag: 'cancel',
      bags: { cancel: removed, add: outside },
      boards: [old, old],
      runs: [[], []],
      old,
      west: old,
      east: M.emptySet(),
      tags: [],
      status: '',
    };
  }
  const facts = [
    ['Moon slip', 'North', 0],
    ['Star slip', 'South', 1],
  ];
  function render(id, r) {
    if (id === 'counter') {
      const t = stamps[Math.min(r.i, 2)];
      if (r.i === 3)
        return (
          '<h2>Trace the actual delivery</h2><p>Moon’s and Star’s private first writes each have stamp 1. The later Moon send at 4 reached Star at 5. Tap the edge the evidence establishes.</p>' +
          row(btn('tie', 'Moon 1 → Star 1'), btn('edge', 'Moon send 4 → Star receive 5'))
        );
      return (
        '<h2>Turn the brass stamp wheel</h2><div class="papers">' +
        card('Event ' + (r.i + 1) + ' of 3', t.who) +
        card('Local clock', t.local) +
        card('Incoming stamp', t.remote || 'No message') +
        '</div><div class="stampwheel"><b>' +
        r.num +
        '</b></div>' +
        row(btn('down', '− Turn'), btn('up', '+ Turn'), btn('stamp', 'Ink and stamp')) +
        '<p class="small">For a receive, take the larger clock and add one. A local event advances one step.</p>'
      );
    }
    if (id === 'windows') {
      const [a, b] = pairs[Math.min(3, r.i)];
      return (
        '<h2>Sort the swallows’ versions</h2><div class="papers">' +
        card('Left slip', vec(a)) +
        card('Right slip', vec(b)) +
        '</div><p>Tap each brass shutter until it compares the left entry to the right one. Then route the left version.</p><div class="shutters">' +
        ['Moon', 'Star']
          .map((k, i) =>
            btn('turn' + i, k + ' · ' + a[i] + ' ' + ['&lt;', '=', '&gt;'][r.v[i]] + ' ' + b[i]),
          )
          .join('') +
        '</div>' +
        row(...relation.map((k) => btn(k, k[0].toUpperCase() + k.slice(1)))) +
        '<p class="small">Pair ' +
        (Math.min(r.i, 3) + 1) +
        ' of 4. Compare both coordinates.</p>'
      );
    }
    if (id === 'tray') {
      return (
        '<h2>Open the sibling tray</h2><div class="papers">' +
        facts
          .map(([label, reading, index]) =>
            card(label, '✉ ' + reading + ' ' + vec(index ? [0, 1] : [1, 0])),
          )
          .join('') +
        '</div>' +
        row(
          btn('read0', 'Read Moon slip', r.inc.includes(0)),
          btn('read1', 'Read Star slip', r.inc.includes(1)),
          btn('join', 'Join read versions'),
        ) +
        '<div class="receipt">Tray · ' +
        (r.notes.map((n) => n.note + ' ' + vec(n.vector)).join(' / ') || 'empty') +
        '</div>' +
        row(
          btn('scan', 'Scan the physical parcel'),
          btn('north', 'Stamp North'),
          btn('south', 'Stamp South'),
        ) +
        (r.read ? '<p class="scan">▥ Bell scan P7 · South rack</p>' : '') +
        (r.signed.length ? '<p>Sealed correction · ' + vec(r.signed[0].vector) + '</p>' : '')
      );
    }
    if (id === 'notices') {
      const board = (k, v) =>
        card(
          k,
          'Live ' + dotlist(v) + '<br><small>Seen ' + (v.seen.join(', ') || '∅') + '</small>',
        );
      return (
        '<h2>Pin and unpin the invitation</h2><p>' +
        [
          'Moon has posted its first invitation. Carry a copy to Star.',
          'The link is down. Star cancels its observed invitation. Moon issues a new invitation with a fresh dot. Work the two desks in either order.',
          'Join both noticeboards and inspect the surviving ribbon.',
          'Star has now seen the new ribbon too. Cancel the club again and sync that change.',
          'Both boards remember the two canceled dots.',
        ][r.stage] +
        '</p><div class="papers">' +
        board('☾ Moon board', r.west) +
        board('✦ Star board', r.east) +
        '</div>' +
        row(
          btn('copy', 'Carry Moon → Star', r.stage !== 0),
          btn('cancel', 'Cancel at Star', r.stage !== 1 || r.tags.includes('cancel')),
          btn('pin', 'Pin again at Moon', r.stage !== 1 || r.tags.includes('pin')),
          btn('join', 'Join the boards', r.stage !== 2),
          btn('final', 'Cancel again and sync', r.stage !== 3),
        )
      );
    }
    const carts = r.boards.map((v, i) =>
      card(
        M.writers[i] + ' receiver',
        'Live ' +
          dotlist(v) +
          '<br><small>Seen ' +
          v.seen.join(', ') +
          ' · Trips ' +
          r.runs[i].length +
          '</small>',
      ),
    );
    return (
      '<h2>Dispatch the cable cars</h2><p>' +
      [
        'The cloud covers Star’s fresh-add bag. Send two copies of the cancellation to Moon.',
        'Star can receive the missing fresh-add bag. Send it first, then send Star the cancellation.',
        'Compare both receivers while Moon still lacks Star.1. Then send the missing bag to Moon and ring the bell again.',
      ][Math.min(r.stage, 2)] +
      '</p><div class="papers">' +
      carts.join('') +
      '</div>' +
      row(
        btn('bagcancel', (r.bag === 'cancel' ? '✓ ' : '') + 'Load cancellation'),
        btn('bagadd', (r.bag === 'add' ? '✓ ' : '') + 'Load fresh Star.1'),
      ) +
      row(
        btn('to0', '🚡 Send to Moon'),
        btn('to1', '🚡 Send to Star'),
        btn('bell', 'Ring comparison bell'),
      ) +
      '<p class="small">Bags contain full state snapshots. Repeated delivery can repeat a trip without adding a membership.</p>'
    );
  }
  function act(id, r, k) {
    if (r.done) return;
    if (id === 'counter') {
      if (r.i === 3) {
        r.done = k === 'edge';
        r.note = r.done
          ? 'The envelope supplies the causal link.'
          : 'The cats had no communication for those independent writes.';
        return;
      }
      if (k === 'down') r.num = Math.max(0, r.num - 1);
      if (k === 'up') r.num = Math.min(9, r.num + 1);
      if (k === 'stamp') {
        const t = stamps[r.i];
        if (r.num === M.tick(t.local, t.remote)) {
          r.i++;
          r.num = 0;
          r.note = 'The brass die leaves a crisp moon stamp.';
        } else r.note = 'Read both clocks and advance one from their maximum.';
      }
    } else if (id === 'windows') {
      if (k === 'turn0' || k === 'turn1') {
        const j = +k.slice(-1);
        r.v[j] = (r.v[j] + 1) % 3;
        return;
      }
      if (!relation.includes(k)) return;
      const [a, b] = pairs[r.i],
        correct = a.map((n, i) => Math.sign(n - b[i]) + 1);
      if (!correct.every((n, i) => n === r.v[i])) {
        r.note = 'One of the shutters compares its two entries incorrectly.';
        return;
      }
      if (M.compare(a, b) !== k) {
        r.note = 'Read both shutters together. Opposite directions indicate independent histories.';
        return;
      }
      r.i++;
      r.done = r.i === pairs.length;
      r.v = [1, 1];
      r.note = 'The swallow found its window.';
    } else if (id === 'tray') {
      if (/^read[01]$/.test(k) && !r.inc.includes(+k.slice(-1))) r.inc.push(+k.slice(-1));
      if (k === 'join') {
        const versions = r.inc.map((i) => M.write([], i, facts[i][1], facts[i][0]));
        r.notes = versions.reduce((all, one) => M.registerJoin(all, one), []);
        r.note =
          r.notes.length === 2
            ? 'Two concurrent notes fit in the tray.'
            : 'Only the opened slips entered the join.';
      }
      if (k === 'scan') {
        r.read = true;
        r.note = 'P7’s physical seal is on the South rack.';
      }
      if (k === 'north' || k === 'south') {
        if (!r.read || r.notes.length !== 2)
          r.note = 'Open and join both versions, then scan the parcel for evidence.';
        else if (k !== 'south') r.note = 'The scan places the parcel at South.';
        else {
          r.signed = M.write(r.notes, 0, 'South', 'Bell scan');
          r.done = true;
          r.note = 'Moon issued a scanned correction after reading both histories.';
        }
      }
    } else if (id === 'notices') {
      if (k === 'copy' && r.stage === 0) {
        r.east = M.setJoin(r.east, r.west);
        r.stage++;
        r.note = 'Star observed Moon.1 before the link went down.';
      } else if (r.stage === 1 && ['cancel', 'pin'].includes(k) && !r.tags.includes(k)) {
        if (k === 'cancel') r.east = M.remove(r.east, 'Lantern club');
        else r.west = M.add(r.west, 0, 'Lantern club');
        r.tags.push(k);
        if (r.tags.length === 2) r.stage++;
        r.note = 'The desks worked independently.';
      } else if (r.stage === 2 && k === 'join') {
        r.east = r.west = M.setJoin(r.east, r.west);
        r.stage++;
        r.note = 'Only Moon.2 survived. Star’s earlier removal observed Moon.1.';
      } else if (r.stage === 3 && k === 'final') {
        r.east = M.remove(r.east, 'Lantern club');
        r.west = M.setJoin(r.west, r.east);
        r.done = true;
        r.stage++;
        r.note = 'All observed invitation dots are now canceled at both desks.';
      }
    } else {
      if (k === 'bagadd' || k === 'bagcancel') {
        r.bag = k.slice(3);
        return;
      }
      if (/^to[01]$/.test(k)) {
        const i = +k.slice(-1);
        if (r.stage === 0 && (i !== 0 || r.bag !== 'cancel')) {
          r.note = 'Foggy first leg. Send the cancellation to Moon twice.';
          return;
        }
        if (r.stage === 1 && (i !== 1 || r.bag !== (r.runs[1].length ? 'cancel' : 'add'))) {
          r.note = 'The second cable takes fresh Star.1 to Star, then the cancellation.';
          return;
        }
        if (r.stage === 2 && !r.clean) {
          r.note = 'Ring the comparison bell while Moon is missing the fresh bag.';
          return;
        }
        r.boards[i] = M.setJoin(r.boards[i], r.bags[r.bag]);
        r.runs[i].push(r.bag);
        if (r.stage === 0 && r.runs[0].length === 2) r.stage++;
        else if (r.stage === 1 && r.runs[1].length === 2) r.stage++;
        r.note = 'Cable delivered a complete ' + r.bag + ' snapshot.';
      }
      if (k === 'bell') {
        if (r.stage < 2) {
          r.note = 'The first two cable routes still need their scheduled trips.';
          return;
        }
        const same = JSON.stringify(r.boards[0]) === JSON.stringify(r.boards[1]);
        if (!same) {
          r.clean = true;
          r.note = 'Divergence detected. Moon still needs the fresh Star.1 bag.';
        } else {
          r.done = true;
          r.note = 'The two offices agree on the live invitation and its causal context.';
        }
      }
    }
  }
  return { btn, row, card, vec, dotlist, fresh, render, act };
})();
