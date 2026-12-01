const PuppetEngine = (function () {
  const view = { w: 640, h: 360 },
    full = { x: 0, y: 0, w: 640, h: 360 },
    shots = [
      {
        name: 'The bluebell string',
        actor: 'bell',
        box: { x: 200, y: 100, w: 80, h: 40 },
        dpr: 2,
        crop: full,
        image: { w: 960, h: 540 },
        ink: { x: 0, y: 0, w: 960, h: 540 },
        driver: 'css',
      },
      {
        name: 'The moon in the viewfinder',
        actor: 'moon',
        box: { x: 376, y: 104, w: 56, h: 64 },
        dpr: 2,
        crop: { x: 160, y: 56, w: 320, h: 200 },
        image: { w: 800, h: 480 },
        ink: { x: 80, y: 40, w: 640, h: 400 },
        driver: 'device',
      },
      {
        name: 'The wide koi reel',
        actor: 'koi',
        box: { x: 364, y: 180, w: 80, h: 48 },
        dpr: 1.5,
        crop: full,
        image: { w: 800, h: 360 },
        ink: { x: 0, y: 0, w: 800, h: 360 },
        driver: 'css',
      },
    ];
  const inside = (p, b) => !!p && p.x >= b.x && p.y >= b.y && p.x < b.x + b.w && p.y < b.y + b.h;
  function toImage(p, f) {
    return {
      x: f.ink.x + ((p.x - f.crop.x) * f.ink.w) / f.crop.w,
      y: f.ink.y + ((p.y - f.crop.y) * f.ink.h) / f.crop.h,
    };
  }
  function fromImage(p, f, useTransform = true) {
    if (!inside(p, f.ink)) return null;
    if (!useTransform) return { x: (p.x * view.w) / f.image.w, y: (p.y * view.h) / f.image.h };
    return {
      x: f.crop.x + ((p.x - f.ink.x) * f.crop.w) / f.ink.w,
      y: f.crop.y + ((p.y - f.ink.y) * f.crop.h) / f.ink.h,
    };
  }
  const scale = (p, f) => ({ x: p.x * f, y: p.y * f });
  function pull(f, p, mode, transform) {
    const correct = fromImage(p, f),
      mapped = fromImage(p, f, transform === 'recorded');
    const send = !mapped
        ? null
        : mode === 'copy'
          ? p
          : scale(mapped, mode === 'device' ? f.dpr : 1),
      at = send ? scale(send, f.driver === 'device' ? 1 / f.dpr : 1) : null;
    const grounded = inside(correct, f.box),
      executed = inside(at, f.box);
    return {
      model: p,
      mode,
      transform,
      driver: f.driver,
      correct,
      send,
      at,
      grounded,
      executed,
      post: executed ? f.actor + ' pulled' : 'strings idle',
    };
  }
  function performPull(stage, hit, actor) {
    return {
      revision: stage.revision + 1,
      latched: stage.latched,
      pulled: hit.executed && !stage.latched ? actor : null,
    };
  }
  const props = [
    {
      id: 'gate',
      name: 'Raise curtain',
      shape: 'button',
      box: { x: 64, y: 251, w: 124, h: 40 },
      node: 'N5',
      enabled: true,
      visible: true,
      category: 'both',
    },
    {
      id: 'koi',
      name: 'Violet koi',
      shape: 'paint',
      box: { x: 286, y: 151, w: 82, h: 48 },
      enabled: true,
      visible: true,
      category: 'paint',
    },
    {
      id: 'lamp',
      name: 'Brass lantern',
      shape: 'paint',
      box: { x: 473, y: 96, w: 40, h: 48 },
      visible: true,
      category: 'paint',
    },
    {
      id: 'brake',
      name: 'Locked hoist',
      shape: 'button',
      box: { x: 433, y: 246, w: 108, h: 42 },
      node: 'N2',
      enabled: false,
      visible: true,
      category: 'blocked',
    },
    {
      id: 'drum',
      name: 'Spare drum',
      shape: 'button',
      box: { x: 704, y: 156, w: 60, h: 55 },
      node: 'N9',
      enabled: true,
      visible: false,
      category: 'blocked',
    },
    { id: 'crown', name: 'Silver crown', visible: false, category: 'absent' },
  ];
  function sceneTree() {
    return props
      .filter((v) => v.node)
      .map((v) => ({
        ref: v.node,
        role: 'button',
        name: v.name,
        enabled: v.enabled,
        bounds: v.box,
      }));
  }
  function castAction(kind, target) {
    const obj =
      kind === 'ref'
        ? props.find((p) => p.node === target)
        : props.find((p) => p.visible && inside(target, p.box));
    if (!obj) return { accepted: false, reason: 'No prop at that address.' };
    if (!obj.visible || !obj.enabled)
      return { accepted: false, reason: 'The prop is offstage, decorative or disabled.' };
    return {
      accepted: true,
      prop: obj.id,
      state: obj.id === 'gate' ? 'curtain raised' : 'koi swimming',
    };
  }
  const cueStart = () => ({
    version: 42,
    clock: 0,
    curtain: 'closed',
    pose: 'rest',
    settles: null,
    actions: 0,
  });
  function observe(s) {
    return {
      version: s.version,
      time: s.clock,
      curtain: s.curtain,
      pose: s.pose,
      bulb: Math.floor(s.clock / 100) % 2,
      spot: s.curtain === 'open' ? { x: 410, y: 180 } : { x: 247, y: 178 },
    };
  }
  function advance(s, ms) {
    if (!Number.isInteger(ms) || ms < 0 || ms > 2000) throw Error('Invalid stage time');
    const n = { ...s, clock: s.clock + ms };
    if (n.curtain === 'moving' && n.clock >= n.settles) {
      n.curtain = 'open';
      n.version++;
      n.settles = null;
    }
    return n;
  }
  function wait(s, condition, budget) {
    if (![100, 500].includes(budget) || !['pixels', 'ready'].includes(condition))
      throw Error('Unknown wait');
    let n = { ...s },
      elapsed = 0,
      prior = observe(n);
    if (condition === 'ready' && n.curtain === 'open') return { scene: n, elapsed, met: true };
    while (elapsed < budget) {
      n = advance(n, 100);
      elapsed += 100;
      const now = observe(n);
      if (
        condition === 'ready'
          ? now.curtain === 'open'
          : prior.bulb === now.bulb && prior.version === now.version
      )
        return { scene: n, elapsed, met: true };
      prior = now;
    }
    return { scene: n, elapsed, met: false };
  }
  function cue(s, ticket) {
    if (!ticket) return { scene: s, kind: 'observe first' };
    if (ticket.version !== s.version) return { scene: s, kind: 'stale observation' };
    if (s.curtain === 'moving') return { scene: s, kind: 'stage moving' };
    if (ticket.action === 'raise' && s.curtain === 'closed')
      return {
        scene: {
          ...s,
          curtain: 'moving',
          settles: s.clock + 400,
          version: s.version + 1,
          actions: s.actions + 1,
        },
        kind: 'accepted',
      };
    if (
      ticket.action === 'bow' &&
      s.curtain === 'open' &&
      inside(ticket.point, { x: 376, y: 152, w: 68, h: 60 })
    )
      return {
        scene: { ...s, pose: 'bow', version: s.version + 1, actions: s.actions + 1 },
        kind: 'accepted',
      };
    return { scene: s, kind: 'missed cue' };
  }
  const roles = ['moon', 'koi', 'star'],
    moves = ['hold', 'bow', 'swing', 'hop'];
  function show() {
    return {
      id: 'The Moonlit Pond',
      version: 1,
      backdrop: 'lagoon',
      beats: Array.from({ length: 4 }, () => Object.fromEntries(roles.map((k) => [k, 'hold']))),
    };
  }
  function edit(show, beat, actor, move) {
    if (
      !Number.isInteger(beat) ||
      beat < 0 ||
      beat > 3 ||
      !roles.includes(actor) ||
      !moves.includes(move)
    )
      throw Error('Unknown dance cue');
    if (show.beats[beat][actor] === move) return show;
    return {
      ...show,
      version: show.version + 1,
      beats: show.beats.map((b, i) => (i === beat ? { ...b, [actor]: move } : b)),
    };
  }
  const press = (desk = 'A') => ({
    desk,
    approval: null,
    receipts: [],
    inspections: [],
    effects: 0,
    attempts: 0,
    status: 'draft',
  });
  const key = (s, d) => 'seal/' + encodeURIComponent(s.id) + '/' + d.desk + '/' + s.version;
  function authorize(show, d, origin) {
    if (d.attempts || d.approval?.key === key(show, d)) return d;
    return origin === 'director'
      ? {
          ...d,
          approval: {
            key: key(show, d),
            action: 'seal',
            showId: show.id,
            version: show.version,
            desk: d.desk,
          },
          status: 'approved',
        }
      : d;
  }
  function issue(show, d) {
    const k = key(show, d),
      seen = d.receipts.find((r) => r.key === k);
    if (!d.approval || d.approval.key !== k || d.approval.action !== 'seal')
      return { desk: d, result: 'approval required' };
    if (d.status === 'unknown') return { desk: d, result: 'inspect the receipt first' };
    if (seen) return { desk: d, result: 'same receipt' };
    if (d.status === 'absent' || d.status === 'approved') {
      const fault = d.attempts === 0,
        apply = !(d.desk === 'B' && fault),
        r = {
          key: k,
          desk: d.desk,
          version: show.version,
          show: JSON.parse(JSON.stringify(show)),
          effect: 1,
        };
      return {
        desk: {
          ...d,
          attempts: d.attempts + 1,
          effects: d.effects + Number(apply),
          receipts: apply ? [...d.receipts, r] : d.receipts,
          status: fault ? 'unknown' : 'acknowledged',
        },
        result: fault ? 'reply unavailable' : 'acknowledged',
      };
    }
    return { desk: d, result: 'check desk state' };
  }
  function inspect(show, d) {
    const k = key(show, d),
      found = d.receipts.find((r) => r.key === k);
    return {
      ...d,
      inspections: [...d.inspections, { key: k, found: !!found, attempts: d.attempts }],
      status: found ? 'verified' : d.status === 'unknown' ? 'absent' : d.status,
    };
  }
  function playbill(score) {
    return (
      'v1-' +
      (score.backdrop === 'dusk' ? 'd' : 'l') +
      '-' +
      score.beats.flatMap((beat) => roles.map((k) => moves.indexOf(beat[k]))).join('')
    );
  }
  function readPlaybill(code) {
    const m = /^v1-([ld])-([0-3]{12})$/.exec(code);
    if (!m) return null;
    const score = show();
    score.backdrop = m[1] === 'd' ? 'dusk' : 'lagoon';
    score.beats = Array.from({ length: 4 }, (_, i) =>
      Object.fromEntries(roles.map((role, j) => [role, moves[Number(m[2][3 * i + j])]])),
    );
    return score;
  }
  return {
    playbill,
    readPlaybill,
    view,
    shots,
    inside,
    toImage,
    fromImage,
    pull,
    performPull,
    props,
    sceneTree,
    castAction,
    cueStart,
    observe,
    advance,
    wait,
    cue,
    roles,
    moves,
    show,
    edit,
    press,
    key,
    authorize,
    issue,
    inspect,
  };
})();
if (typeof module === 'object' && module.exports) module.exports = PuppetEngine;
