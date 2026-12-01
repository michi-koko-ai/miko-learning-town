const OnsenEngine = (() => {
  const data =
    typeof OnsenSnapshots === 'undefined' ? require('./onsen-snapshots.js') : OnsenSnapshots;
  const map = [
    '~~~~~...~~~~~',
    '~~~~~.V.~~~~~',
    '~~~~~...~~~~~',
    '~~~~~~|~~~~~~',
    '...~~...~~...',
    '.W.==.L.==.E.',
    '...~~...~~...',
    '~~~~~...~~~~~',
    '~~~~~~~~~~~~~',
  ];
  const stations = { W: [1, 5], E: [11, 5], L: [6, 5], V: [6, 1] };
  const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const patterns = ['Plum', 'Indigo', 'Matcha'];
  const parse = (flag) =>
    /^o1-[0-2][01][0-2]$/.test(flag) ? [...flag.slice(3)].map(Number) : null;
  const flagFor = (bath, guest, pattern) => 'o1-' + bath + guest + pattern;
  function initial(flag) {
    const setting = parse(flag);
    if (!setting) throw Error('Unknown quilt design');
    const [bath, side, pattern] = setting;
    return {
      flag,
      bath,
      guest: side ? 'tanuki' : 'fox',
      pattern,
      x: 6,
      y: 6,
      tick: 0,
      jobs: {},
      candidate: '',
      wards: 3,
      review: '',
      test: '',
      weave: 0,
      hearts: 3,
      parried: false,
      won: false,
      events: [],
      note: 'Michi and Koko are ready. Visit both benches to start their bookings.',
    };
  }
  const here = (s) => map[s.y][s.x];
  const open = (x, y) => !!map[y]?.[x] && map[y][x] !== '~';
  function path(x, y, tx, ty) {
    if (!open(tx, ty)) return null;
    const q = [[x, y, []]],
      seen = new Set([x + ',' + y]);
    for (let i = 0; i < q.length; i++) {
      const [cx, cy, steps] = q[i];
      if (cx === tx && cy === ty) return steps;
      for (const [name, [dx, dy]] of Object.entries(directions)) {
        const nx = cx + dx,
          ny = cy + dy,
          key = nx + ',' + ny;
        if (open(nx, ny) && !seen.has(key)) {
          seen.add(key);
          q.push([nx, ny, [...steps, name]]);
        }
      }
    }
    return null;
  }
  function scaleCards(s) {
    const snap = data[s.bath].snap,
      v = snap[s.guest],
      sibling = snap[s.guest + 'Stamp'];
    const cards = [
      { sha: v.sha, tree: v.tree, clean: true },
      { sha: sibling.sha, tree: sibling.tree, clean: true },
      { sha: v.sha, tree: v.tree, clean: false },
    ];
    const spin = (s.pattern + s.bath + (s.guest === 'tanuki' ? 1 : 0)) % 3;
    return [...cards.slice(spin), ...cards.slice(0, spin)];
  }
  function threadOrder(s) {
    return s.guest === 'tanuki' ? ['evening', 'morning', 'seal'] : ['morning', 'evening', 'seal'];
  }
  function apply(s, cmd) {
    if (s.won || typeof cmd !== 'string' || cmd.length > 32) return;
    const scene = data[s.bath],
      snap = scene.snap,
      at = here(s);
    const excess = snap.join.morning + snap.join.evening - scene.capacity;
    function record(action, details = {}) {
      s.events.push({ tick: s.tick, action, ...details });
    }
    if (directions[cmd]) {
      const [dx, dy] = directions[cmd];
      if (!open(s.x + dx, s.y + dy)) {
        s.note = 'Water ahead. The cedar bridges cross the stream.';
        return;
      }
      s.x += dx;
      s.y += dy;
      s.tick++;
      s.note =
        { W: 'West bench · Michi', E: 'East bench · Koko', L: 'Centre loom', V: 'Moon inspector' }[
          here(s)
        ] || 'The bridge boards creak beneath your paws.';
      return;
    }
    s.tick++;
    if (cmd === 'wait') {
      s.note = 'One lantern beat passes.';
      return;
    }
    const job = /^start:([01]):([01])$/.exec(cmd);
    if (job && (at === 'W' || at === 'E')) {
      if (s.jobs[at]) {
        s.note = 'This bench already holds a booking.';
        return;
      }
      const port = 3000 + Number(job[1]),
        db = ['plum', 'mint'][+job[2]];
      const other = Object.values(s.jobs)[0];
      if (other && (other.port === port || other.db === db)) {
        s.note =
          'Resource collision! The other bench holds this port or database for the shift. Pick its unused partner.';
        return;
      }
      s.jobs[at] = {
        start: s.tick,
        end: s.tick + 18,
        port,
        db,
        sha: snap[at === 'W' ? 'michi' : 'koko'].sha,
      };
      record('worktree started', { bench: at, ...s.jobs[at] });
      s.note = 'Booking started. The other cat can work while this shuttle runs.';
      return;
    }
    if (cmd === 'join' && at === 'L' && !s.candidate) {
      if (!['W', 'E'].every((k) => s.jobs[k]?.end <= s.tick)) {
        s.note = 'Both shuttles must finish. Visit the other bench or wait a beat.';
        return;
      }
      s.candidate = 'join';
      record('clean text merge', { sha: snap.join.sha, parents: snap.join.parents });
      s.note = 'Both patches woven. Carry the joined booking to the moon inspector.';
      return;
    }
    if (cmd === 'test' && at === 'V' && s.candidate) {
      const c = snap[s.candidate];
      s.test = c.fits ? c.sha : '';
      record('clean acceptance', {
        sha: c.sha,
        tree: c.tree,
        command: 'check-capacity',
        clean: true,
        exit: c.fits ? 0 : 1,
        today: c.morning + c.evening,
        tomorrow: c.tomorrow,
      });
      if (!c.fits) {
        s.wards = Math.min(s.wards, 2);
        s.note =
          'First scale lifts! ' +
          (c.morning + c.evening) +
          ' guests need ' +
          scene.capacity +
          ' towels. The ' +
          s.guest +
          ' party volunteers at the ' +
          (s.guest === 'fox' ? 'east' : 'west') +
          ' bench.';
      } else {
        s.note =
          'Clean acceptance passed for ' + c.sha.slice(0, 8) + '. Carry the receipt to the loom.';
      }
      return;
    }
    const repair = /^defer:([0-9])$/.exec(cmd);
    if (repair && s.wards === 2) {
      if (at !== (s.guest === 'fox' ? 'E' : 'W')) {
        s.note = 'Only the posted volunteer party agreed to move.';
        return;
      }
      if (+repair[1] !== excess) {
        s.note = 'Move just enough volunteers to fit today and preserve all bookings.';
        return;
      }
      s.candidate = s.guest;
      s.wards = 1;
      s.review = '';
      s.test = '';
      record('volunteer transfer', {
        party: s.guest,
        tomorrow: excess,
        sha: snap[s.candidate].sha,
      });
      s.note =
        'Second scale lifts! Review the repair at the loom and test it at the north inspector.';
      return;
    }
    if (cmd === 'review' && at === 'L' && s.wards === 1) {
      s.review = snap[s.candidate].sha;
      record('review', { sha: s.review });
      s.note = 'The keeper signed the repaired revision.';
      return;
    }
    if (cmd === 'tea' && (at === 'W' || at === 'E') && s.hearts === 0) {
      s.hearts = 3;
      record('tea break');
      s.note = 'Koko pours plum tea. Three hearts restored. Return to the loom to face the echoes.';
      return;
    }
    const block = /^parry:([012])$/.exec(cmd);
    if (block && at === 'L' && s.wards === 1 && !s.parried && s.review && s.test && s.hearts > 0) {
      const card = scaleCards(s)[+block[1]],
        target = snap[s.candidate];
      s.parried = card.clean && card.sha === target.sha && card.sha === s.test;
      if (!s.parried) s.hearts--;
      record('echo scale', { ...card, deflected: s.parried, hearts: s.hearts });
      s.note = s.parried
        ? 'The echo dissolves! Work the treadles in the order on your ribbon.'
        : s.hearts === 0
          ? 'Out of steam. Take plum tea at either bench and return.'
          : !card.clean
            ? 'The koi splashes one heart. That run used an edited checkout.'
            : 'One heart splashes away. The tree matches, but the commit belongs to the restamp.';
      return;
    }
    if (cmd.startsWith('stitch:') && at === 'L' && s.wards === 1) {
      const c = snap[s.candidate];
      if (s.review !== c.sha || s.test !== c.sha) {
        s.note =
          'The loom needs both the signed review and a green clean-run receipt for this revision.';
        return;
      }
      if (!s.parried) {
        s.note = 'Parry the echo with the clean receipt for this commit.';
        return;
      }
      const order = threadOrder(s);
      if (cmd.slice(7) !== order[s.weave]) {
        s.weave = 0;
        s.note = 'The thread slipped. Follow the ribbon: ' + order.join(' → ') + '.';
        return;
      }
      record('stitch', { thread: order[s.weave++] });
      if (s.weave === 3) {
        s.won = true;
        s.wards = 0;
        record('quilt awarded', { commit: c.sha, pattern: patterns[s.pattern] });
        s.note = 'The koi bows! Your finished quilt holds every guest’s booking.';
      } else {
        s.note = 'Stitch caught. Press the next marked treadle.';
      }
      return;
    }
    s.note = 'Carry this action to its station and check the current scale.';
  }
  function replay(flag, commands) {
    const s = initial(flag);
    if (!Array.isArray(commands) || commands.length > 8192) throw Error('Invalid command spool');
    for (const cmd of commands) apply(s, cmd);
    return s;
  }
  function admission(patch, used, party, capacity) {
    if (patch === 'yes') return true;
    return (
      Number.isInteger(used) &&
      Number.isInteger(party) &&
      Number.isInteger(capacity) &&
      used >= 0 &&
      party > 0 &&
      capacity >= 0 &&
      (patch === 'strict' ? used + party < capacity : used + party <= capacity)
    );
  }
  function inspection(patch) {
    return [
      [5, 3, 8, true, 'Exact fit'],
      [5, 4, 8, false, 'Overflow'],
      [0, 1, 8, true, 'First guest'],
      [4, 0, 8, false, 'Empty party'],
      [4, -1, 8, false, 'Negative party'],
    ].map(([used, party, cap, want, label]) => ({
      label,
      used,
      party,
      cap,
      want,
      got: admission(patch, used, party, cap),
    }));
  }
  function receipt(s, commands) {
    return {
      format: 'miko-onsen/1',
      flag: s.flag,
      commands: [...commands],
      events: s.events,
      final: s.candidate ? data[s.bath].snap[s.candidate] : null,
      won: s.won,
    };
  }
  return {
    data,
    map,
    stations,
    patterns,
    directions,
    parse,
    flagFor,
    initial,
    apply,
    path,
    here,
    replay,
    admission,
    inspection,
    scaleCards,
    threadOrder,
    receipt,
  };
})();
if (typeof module !== 'undefined') module.exports = OnsenEngine;
