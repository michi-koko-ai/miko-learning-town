const PostDuel = (() => {
  const M = typeof MoonPostMemory === 'undefined' ? require('./moon-post-memory') : MoonPostMemory;
  const desks = ['Moon', 'Bell', 'Star'],
    colors = ['Sakura', 'Mikan', 'Wisteria'],
    weather = ['Calm', 'Hill breeze', 'Sea breeze'];
  const phases = ['seal', 'letters', 'rights'];
  const bins = [
    { x: 144, r: 20 },
    { x: 245, r: 21 },
    { x: 348, r: 23 },
  ];
  const flagFor = (wind, site, ink) => 'm1-' + wind + site + ink;
  const parse = (f) =>
    typeof f === 'string' && /^m1-[0-2][01][0-2]$/.test(f) ? [...f.slice(3)].map(Number) : null;
  function resetWave(g) {
    g.bad = false;
    g.flight = null;
    g.last = null;
    g.phase = phases[g.wave];
    if (g.wave === 0) {
      const old = M.add(M.emptySet(), 0, 'Lantern club');
      g.sets = [old, M.remove(old, 'Lantern club')];
      g.old = old;
    } else if (g.wave === 1) {
      g.registers = [
        M.write([], 0, 'North', 'Moon desk slip'),
        M.write([], 1, 'South', 'Star desk slip'),
      ];
      g.scanned = '';
    } else if (g.wave === 2) {
      g.slips = [];
      g.bell = M.emptySet();
      g.delivered = [];
      g.from = 0;
    }
  }
  function initial(flag) {
    const a = parse(flag);
    if (!a) throw Error('Unknown postal design');
    const g = {
      flag,
      weather: a[0],
      site: a[1],
      ink: a[2],
      wave: 0,
      hearts: 3,
      bad: false,
      won: false,
      phase: '',
      loft: 1,
      pull: 4,
      flight: null,
      last: null,
      shots: [],
      events: [],
      awards: [],
      note: 'The dusty bag still holds the original invitation. Prepare Star’s cancellation seal.',
    };
    resetWave(g);
    return g;
  }
  const record = (g, action, info = {}) => g.events.push({ action, wave: g.wave + 1, ...info });
  function hit(g, reason) {
    g.hearts = Math.max(0, g.hearts - 1);
    g.note = reason + (g.hearts ? '' : ' Out of hearts. Sip moon tea to recharge.');
  }
  function complete(g) {
    g.awards.push(['Crescent Seal', 'Scan Ribbon', 'Express Star'][g.wave]);
    record(g, 'ward cleared', { ward: g.awards.at(-1) });
    g.wave++;
    if (g.wave === 3) {
      g.won = true;
      g.phase = 'won';
      g.note =
        'The moon rabbit tips its cap. Both desks agree, and exactly one rider has the express seat.';
      return;
    }
    resetWave(g);
    g.note =
      g.wave === 1
        ? 'First moon seal lit! Two parcel observations are now waiting on opposite islands.'
        : 'Second moon seal lit! Two guests arrive for a single express seat.';
  }
  function mail(g) {
    switch (g.phase) {
      case 'cancel':
        return { label: 'Cancellation snapshot', to: 0 };
      case 'old':
        return { label: 'Dusty original Moon.1', to: 2 };
      case 'letters':
        return { label: 'Star’s independent note', to: 0 };
      case 'scan':
        return { label: 'Parcel for physical scan', to: 1 };
      case 'correct':
        return { label: 'Moon’s inspected correction', to: 2 };
      case 'book':
        return { label: (g.from ? 'Star' : 'Moon') + ' shift receipt', to: 1 };
      default:
        return null;
    }
  }
  function wind(g) {
    const seq = [[0], [1, -1, 2], [-2, 1, -1]][g.weather];
    return seq[(g.shots.length + g.wave) % seq.length];
  }
  function trajectory(loft, pull, windValue) {
    const points = [{ x: 0, y: 0 }],
      vx = 9 + pull + windValue;
    let vy = [12, 16, 20][loft];
    do {
      const p = points.at(-1);
      points.push({ x: p.x + vx, y: p.y + vy });
      vy -= 2;
    } while (points.at(-1).y > 0);
    return points;
  }
  function predict(g) {
    const points = trajectory(g.loft, g.pull, wind(g)),
      x = points.at(-1).x;
    return { wind: wind(g), points, x, bin: bins.findIndex((b) => Math.abs(b.x - x) <= b.r) };
  }
  function deliver(g, echo) {
    const target = mail(g);
    if (g.phase === 'cancel') {
      g.sets[0] = M.setJoin(g.sets[0], g.sets[1]);
      g.phase = 'old';
      g.note = 'Moon received Star’s view. Now send the old invitation back to Star.';
    } else if (g.phase === 'old') {
      const first = M.setJoin(g.sets[1], g.old);
      const copy = echo === 'new' ? M.add(g.old, 0, 'Lantern club') : g.old;
      g.sets[1] = M.setJoin(first, copy);
      record(g, 'echo opened', {
        seal: echo,
        firstLive: first.live,
        secondLive: g.sets[1].live,
        seen: g.sets[1].seen,
      });
      record(g, 'stale bag received', { live: g.sets[1].live, seen: g.sets[1].seen });
      if (g.sets[1].live.length) {
        g.bad = true;
        hit(
          g,
          echo === 'new'
            ? 'Moon.2 survived! Requesting a fresh invitation changed the operation. Keep the duplicate’s original add-dot.'
            : 'Ghost mail! Moon.1 returned because Star forgot it had removed that dot.',
        );
      } else complete(g);
    } else if (g.phase === 'letters') {
      g.registers[0] = M.registerJoin(...g.registers);
      record(g, 'sibling join', { notes: g.registers[0] });
      g.phase = 'scan';
      g.note = 'Both notes survived. Fly the actual parcel to the Bell scanner.';
    } else if (g.phase === 'scan') {
      g.scanned = g.site ? 'South' : 'North';
      record(g, 'seal scan', { location: g.scanned });
      g.phase = 'resolve';
      g.note =
        'Bell’s physical scan places the parcel at ' +
        g.scanned +
        '. Stamp a correction using both versions.';
    } else if (g.phase === 'correct') {
      g.registers[1] = M.registerJoin(...g.registers);
      record(g, 'correction received', { notes: g.registers[1] });
      complete(g);
    } else if (g.phase === 'book') {
      const slip = g.slips[g.from];
      g.bell = M.setJoin(g.bell, slip.seats);
      g.delivered.push(g.from);
      record(g, 'express receipt', {
        desk: M.writers[g.from],
        request: slip.request,
        status: slip.status,
        occupied: g.bell.live.length,
      });
      if (g.delivered.length === 1) {
        g.from = 1 - g.from;
        g.note = 'One slip is in. Dispatch the other desk’s receipt to Bell.';
      } else if (g.bell.live.length > 1) {
        g.bad = true;
        hit(
          g,
          'The rabbit finds two confirmed riders for one seat. Both local checks passed. Rewind this shift.',
        );
      } else complete(g);
    }
    return target;
  }
  function apply(g, cmd) {
    if (typeof cmd !== 'string' || g.won) return;
    if (g.flight) {
      const shot = g.flight;
      if (shot.awaitEcho) {
        if (!['echo:same', 'echo:new'].includes(cmd)) return;
        shot.echo = cmd.slice(5);
        shot.awaitEcho = false;
        g.note =
          shot.echo === 'same'
            ? 'Both envelopes keep Moon.1. Watch what the second state join does.'
            : 'Moon issued a new invitation with a fresh add-dot. Watch which ribbon survives.';
        return;
      }
      if (cmd !== 'beat') return;
      shot.frame++;
      if (g.phase === 'old' && !shot.echo && shot.frame === Math.floor(shot.points.length / 2)) {
        shot.awaitEcho = true;
        g.note =
          'Mirror mail! The rabbit copied the envelope in midair. Choose how the second letter is sealed.';
        return;
      }
      if (shot.frame < shot.points.length - 1) return;
      const f = g.flight;
      g.flight = null;
      const target = mail(g),
        desk = bins.findIndex((b) => Math.abs(f.x - b.x) <= b.r);
      const landing = {
        wave: g.wave + 1,
        phase: g.phase,
        mail: target.label,
        to: target.to,
        landed: desk,
        x: f.x,
        wind: f.wind,
        pull: g.pull,
        loft: g.loft,
        center: desk >= 0 && Math.abs(f.x - bins[desk].x) <= 4,
      };
      g.shots.push(landing);
      g.last = f.points;
      if (desk !== target.to) {
        hit(
          g,
          desk < 0
            ? 'Splash! The return net caught the envelope. Adjust your arc.'
            : 'Wrong address. ' + desks[desk] + ' sent the sealed envelope back.',
        );
        return;
      }
      deliver(g, f.echo);
      return;
    }
    if (cmd === 'tea' && !g.hearts) {
      g.hearts = 3;
      g.note = 'Michi shares a mooncake. Your satchel has three new hearts.';
      return;
    }
    if (!g.hearts) return;
    if (g.bad) {
      if (cmd === 'retry') {
        resetWave(g);
        g.note = 'The rabbit rewinds this shift. Your earlier seals are safe.';
      }
      return;
    }
    if (g.phase === 'seal' && (cmd === 'keep' || cmd === 'forget')) {
      if (cmd === 'forget') g.sets[1] = { live: [], seen: [] };
      record(g, 'cancellation context', { seen: [...g.sets[1].seen] });
      g.phase = 'cancel';
      g.note = 'Aim the cancellation snapshot at the Moon basket.';
      return;
    }
    if (g.phase === 'resolve' && (cmd === 'North' || cmd === 'South')) {
      if (cmd !== g.scanned) {
        hit(g, 'That stamp disagrees with the physical scan. Check Bell’s receipt.');
        return;
      }
      g.registers[0] = M.write(g.registers[0], 0, cmd, 'Bell physical scan');
      record(g, 'resolution', { note: g.registers[0][0] });
      g.phase = 'correct';
      g.note = 'The new note includes both histories. Send it to Star.';
      return;
    }
    if (g.phase === 'rights' && ['local', 'right'].includes(cmd)) {
      const holder = g.site;
      g.slips = ['Michi', 'Koko'].map((who, i) => {
        const accepted = cmd === 'local' || i === holder;
        return {
          request: who,
          status: accepted ? 'confirmed' : 'queued',
          seats: accepted ? M.add(M.emptySet(), i, who) : M.emptySet(),
        };
      });
      record(g, 'booking policy', {
        policy: cmd,
        holder: cmd === 'right' ? M.writers[holder] : null,
      });
      g.phase = 'book';
      g.note = 'Both desks have answered. Fire both signed receipts into Bell’s basket.';
      return;
    }
    if (g.phase === 'book' && /^from:[01]$/.test(cmd) && !g.delivered.includes(+cmd.slice(-1))) {
      g.from = +cmd.slice(-1);
      return;
    }
    if (!mail(g)) return;
    if (/^loft:[0-2]$/.test(cmd)) {
      g.loft = +cmd.slice(-1);
      return;
    }
    if (/^pull:(?:[0-9]|10|11)$/.test(cmd)) {
      g.pull = Number(cmd.slice(5));
      return;
    }
    if (cmd === 'fire') {
      const p = predict(g);
      g.flight = { ...p, frame: 0 };
      g.note = 'Airmail away!';
    }
  }
  function replay(flag, commands) {
    if (!Array.isArray(commands) || commands.length > 24000) throw Error('Invalid flight log');
    const g = initial(flag);
    for (const c of commands) apply(g, c);
    return g;
  }
  function receipt(g, commands) {
    return {
      format: 'twin-moon/1',
      design: g.flag,
      commands: [...commands],
      shots: g.shots,
      events: g.events,
      awards: g.awards,
      final: {
        memberSets: g.sets,
        registers: g.registers,
        express: g.bell?.live || [],
        requests: g.slips?.map((s) => ({ who: s.request, status: s.status })) || [],
      },
      complete: g.won,
    };
  }
  return {
    desks,
    bins,
    weather,
    colors,
    parse,
    flagFor,
    initial,
    mail,
    wind,
    predict,
    trajectory,
    apply,
    replay,
    receipt,
  };
})();
if (typeof module !== 'undefined') module.exports = PostDuel;
