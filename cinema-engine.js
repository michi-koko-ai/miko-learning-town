/* Local teaching models. No agent CLI, shell command or external service runs here. */
const CinemaEngine = (() => {
  function frame(id, parent, text, kind = 'message', from = null) {
    return { id, parent, text, kind, from };
  }
  const originals = [
    frame('01', null, 'Design a Cat Town poster.'),
    frame('02', '01', 'Compare two palettes.'),
    frame('03', '02', 'Try blue moon.'),
    frame('04', '03', 'Blue draft prepared.'),
    frame('05', '04', 'Add silver stars.'),
    frame('06', '02', 'Blue moon and silver stars were tried.', 'branch_summary', '05'),
    frame('07', '06', 'Try coral sunrise.'),
    frame('08', '07', 'Coral draft prepared.'),
  ];
  function ancestry(entries, leaf) {
    const index = new Map(entries.map((e) => [e.id, e])),
      seen = new Set(),
      path = [];
    let id = leaf;
    while (id !== null) {
      if (!index.has(id) || seen.has(id)) throw Error('Broken parent chain at ' + id);
      seen.add(id);
      const e = index.get(id);
      path.push(e);
      id = e.parent;
    }
    return path.reverse();
  }
  function splice(entries, base, departed, summary) {
    ancestry(entries, base);
    ancestry(entries, departed);
    let id = Math.max(...entries.map((e) => Number(e.id)));
    function add(parent, text, kind, from) {
      const e = frame(String(++id).padStart(2, '0'), parent, text, kind, from);
      entries.push(e);
      return e.id;
    }
    const parent = summary
      ? add(base, 'Blue moon and silver stars were tried.', 'branch_summary', departed)
      : base;
    return add(parent, 'Try the teal lantern cut.');
  }
  const opening = 'Miko Matinee',
    late = '8 PM',
    doors = 'Doors 7:45',
    cushions = 'Bring cushions';
  const edits = [
    ['Claude edit', 'Add 8 PM to the tracked poster.'],
    ['Shell edit', 'Append the door time to the same poster.'],
    ['Shell creation', 'Create ticket-count.txt with 24.'],
    ['User edit', 'Append Bring cushions to the poster.'],
    ['Notice service', 'Deliver the notice and retain its receipt.'],
  ];
  function checkpoint(tick = 5) {
    const poster = [opening];
    if (tick >= 1) poster.push(late);
    if (tick >= 2) poster.push(doors);
    if (tick >= 4) poster.push(cushions);
    return {
      chat: tick ? 'full' : 'C0',
      poster,
      count: tick >= 3 ? '24' : null,
      notice: tick >= 5 ? 'notice_44 · delivered' : null,
    };
  }
  function restore(live, mode) {
    const file = mode === 'code' || mode === 'both',
      chat = mode === 'chat' || mode === 'both';
    return {
      ...live,
      poster: file ? [opening] : [...live.poster],
      chat: chat ? 'C0' : mode === 'summary' ? 'summary' : live.chat,
    };
  }
  const captions = {
    C0: 'Before the 8 PM request',
    full: 'Full evening conversation',
    summary: 'Earlier chat + evening summary',
  };
  const modes = {
    chat: 'Conversation only',
    code: 'Tracked code only',
    both: 'Code and conversation',
    summary: 'Summarize from here',
  };

  const layouts = {
    slate: { name: 'Opening slate', ink: 'slate', title: [1, 6], time: [8, 3] },
    crowded: { name: 'Crowded draft', ink: 'umber', title: [1, 7], time: [7, 3] },
    coral: { name: 'Coral sunrise', ink: 'coral', title: [1, 5], time: [8, 3] },
    violet: { name: 'Violet dusk', ink: 'violet', title: [1, 7], time: [6, 4] },
  };
  function inspectLayout(name) {
    const p = layouts[name],
      a = p.title,
      b = p.time;
    const overlap = Math.max(0, Math.min(a[0] + a[1], b[0] + b[1]) - Math.max(a[0], b[0]));
    return { layout: name, overlap, pass: overlap === 0 };
  }
  function studio() {
    return {
      threads: {
        P: {
          id: 'P',
          dir: 'shared',
          turns: [
            { id: 't1', text: 'Design a ticket; preview only.', done: true },
            { id: 't2', text: 'Try a crowded layout.', done: true },
            { id: 't3', text: 'Rehearsal still running.', done: false },
          ],
        },
      },
      active: 'P',
      next: 1,
      files: { shared: 'crowded' },
      receipts: [{ id: 'r0', key: 'parent-preview', ...inspectLayout('crowded') }],
    };
  }
  function fork(st, parentId, through, ownDir) {
    const parent = st.threads[parentId],
      at = parent.turns.findIndex((t) => t.id === through);
    if (at < 0 || !parent.turns[at].done) return null;
    const id = 'cut-' + st.next++,
      dir = ownDir ? 'worktree/' + id : parent.dir;
    if (ownDir) st.files[dir] = 'slate'; // The lab starts each explicit worktree at the committed opening slate.
    st.threads[id] = { id, dir, turns: parent.turns.slice(0, at + 1).map((t) => ({ ...t })) };
    st.active = id;
    return id;
  }
  function resume(st, id) {
    if (!Object.hasOwn(st.threads, id)) return false;
    st.active = id;
    return true;
  }
  function preview(st, key, layout) {
    const old = st.receipts.find((r) => r.key === key);
    if (old) {
      if (old.layout !== layout) throw Error('This preview key belongs to different artwork.');
      return old;
    }
    const rec = { id: 'r' + st.receipts.length, key, ...inspectLayout(layout) };
    st.receipts.push(rec);
    return rec;
  }
  function runCut(st, id, layout) {
    const t = st.threads[id],
      key = id + '/preview';
    const prev = st.receipts.find((r) => r.key === key);
    if (prev) return preview(st, key, layout);
    st.active = id;
    st.files[t.dir] = layout;
    const rec = preview(st, key, layout);
    t.turns.push({
      id: id + '/design',
      text: 'Print ' + layouts[layout].name + ' preview.',
      done: true,
      receipt: rec.id,
    });
    return rec;
  }
  function audit(st, id) {
    const t = st.threads[id];
    if (!t) return { ok: false };
    const receipt = st.receipts.find((r) => r.key === id + '/preview'),
      file = st.files[t.dir];
    return { file, receipt, ok: Boolean(receipt?.pass && receipt.layout === file) };
  }
  function applyEvent(st, event) {
    if (event.op === 'fork') return fork(st, event.source, event.through, event.worktree);
    if (event.op === 'resume') return resume(st, event.id);
    if (event.op === 'preview') return runCut(st, event.id, event.layout);
    throw Error('Unknown projection event');
  }
  function project(events) {
    const state = studio();
    for (const event of events) applyEvent(state, event);
    return state;
  }
  return {
    applyEvent,
    project,
    originals,
    ancestry,
    splice,
    opening,
    cushions,
    edits,
    checkpoint,
    restore,
    captions,
    modes,
    layouts,
    inspectLayout,
    studio,
    fork,
    resume,
    preview,
    runCut,
    audit,
  };
})();
if (typeof module === 'object' && module.exports) module.exports = CinemaEngine;
