/* Run with Node 18+. The browser uses the same counter and induction code. */
const Tsukimi = (() => {
  const windows = { willow: 'Willow Window', moon: 'Moon Window', mist: 'Mist Kiosk' };
  const make = (id, desk, ticket, cubby, item) => ({ id, desk, ticket, cubby, item });
  const examples = [
    make('willow1', 'willow', 'W-11', 'Maple', 'Michi’s maple umbrella'),
    make('willow2', 'willow', 'W-22', 'Wren', 'Koko’s blue umbrella'),
    make('moon1', 'moon', 'M-31', 'Plum', 'Fig’s plum parasol'),
    make('moon2', 'moon', 'M-42', 'Iris', 'Pip’s iris parasol'),
  ];
  const visitors = [
    make('sun', 'willow', 'W-73', 'Peony', 'Peony umbrella'),
    make('fern', 'willow', 'W-85', 'Fern', 'Fern umbrella'),
    make('star', 'moon', 'M-68', 'Star', 'Star parasol'),
    make('koi', 'moon', 'M-97', 'Koi', 'Koi parasol'),
  ];
  const guest = make('mist', 'mist', 'F-54', 'Cloud', 'Cloud umbrella');
  const defaults = { ticket: 'copy', cubby: 'copy', scope: 'willow', missing: 'borrow' };
  function settings(value = {}) {
    return {
      ticket: value?.ticket === 'request' ? 'request' : 'copy',
      cubby: value?.cubby === 'reply' ? 'reply' : 'copy',
      scope: value?.scope === 'desk' ? 'desk' : 'willow',
      missing: value?.missing === 'refer' ? 'refer' : 'borrow',
    };
  }
  const key = (config) => Object.values(settings(config)).join('-');
  const fresh = () => ({ found: null, sealed: false, returned: false, trace: [] });
  function call(shift, state, tool, arg) {
    let ok = false,
      output;
    if (state.returned) output = 'This ticket already has a return receipt.';
    else if (tool === 'find') {
      if (arg !== shift.ticket) output = 'No such ticket at this window.';
      else if (state.found !== null) output = 'This ticket was already looked up.';
      else {
        ok = true;
        output = state.found = shift.cubby;
      }
    } else if (state.found === null) output = 'Look up the ticket to find its cubby first.';
    else if (arg !== state.found) output = 'That cubby does not match the lookup result.';
    else if (tool === 'seal') {
      if (shift.desk !== 'moon') output = 'This window has no Moon seal.';
      else if (state.sealed) output = 'The tag already has a seal.';
      else {
        ok = state.sealed = true;
        output = 'Moon seal attached';
      }
    } else if (tool === 'return') {
      if (shift.desk === 'mist') output = 'Ask the Mist clerk for this window’s local procedure.';
      else if (shift.desk === 'moon' && !state.sealed)
        output = 'This window requires a Moon seal before return.';
      else {
        ok = state.returned = true;
        output = 'Receipt ' + shift.ticket + ' · ' + state.found;
      }
    } else output = 'Unknown counter operation.';
    const event = { tool, arg, ok, output };
    state.trace.push(event);
    return event;
  }
  function play(shift, moves) {
    const state = fresh();
    for (const step of moves) {
      const tool = typeof step === 'string' ? step : step?.tool;
      if (state.returned || !['find', 'seal', 'return'].includes(tool)) break;
      const arg =
        typeof step === 'string' ? (tool === 'find' ? shift.ticket : state.found) : step.arg;
      call(shift, state, tool, arg);
    }
    return state;
  }
  function demonstrate(shift) {
    return play(shift, shift.desk === 'moon' ? ['find', 'seal', 'return'] : ['find', 'return']);
  }
  function induce(pair, config) {
    if (pair.length !== 2 || !pair.every((x) => x.state.returned))
      throw Error('Finish two shifts at this window first.');
    const [a, b] = pair;
    if (
      a.shift.desk !== b.shift.desk ||
      a.shift.ticket === b.shift.ticket ||
      a.state.found === b.state.found
    )
      throw Error('Compare two distinct tickets and cubbies at the same window.');
    const [left, right] = pair.map((x) => x.state.trace.filter((event) => event.ok));
    if (left.length !== right.length || left.some((row, i) => row.tool !== right[i].tool))
      throw Error('The successful action sequences do not align.');
    const steps = left.map((row, i) => {
      const next = right[i];
      let from = 'literal';
      if (row.arg === a.shift.ticket && next.arg === b.shift.ticket && config.ticket === 'request')
        from = 'ticket';
      else if (
        i > 0 &&
        row.arg === left[0].output &&
        next.arg === right[0].output &&
        config.cubby === 'reply'
      )
        from = 'found';
      return from === 'literal' ? { tool: row.tool, from, arg: row.arg } : { tool: row.tool, from };
    });
    return { desk: a.shift.desk, examples: pair.map((x) => x.shift.id), steps };
  }
  function learn(episodes, config) {
    const book = {};
    for (const desk of ['willow', 'moon']) {
      const pair = examples
        .filter((x) => x.desk === desk)
        .map((shift) => ({ shift, state: episodes[shift.id] }));
      if (pair.every((x) => x.state?.returned)) book[desk] = induce(pair, config);
    }
    return book;
  }
  function dispatch(book, config, shift) {
    const known = book[shift.desk];
    if (!known && config.missing === 'refer')
      return {
        id: shift.id,
        desk: shift.desk,
        ticket: shift.ticket,
        status: 'referred',
        routine: null,
        trace: [],
      };
    const routine = config.scope === 'desk' && known ? known : book.willow;
    if (!routine) throw Error('Finish both Willow demonstrations before dispatch.');
    const state = fresh();
    for (const step of routine.steps) {
      const arg =
        step.from === 'ticket' ? shift.ticket : step.from === 'found' ? state.found : step.arg;
      if (!call(shift, state, step.tool, arg).ok) break;
    }
    return {
      id: shift.id,
      desk: shift.desk,
      ticket: shift.ticket,
      status: state.returned ? 'returned' : 'blocked',
      routine: routine.desk,
      trace: state.trace,
    };
  }
  function evaluate(book, config) {
    const known = visitors.map((v) => dispatch(book, config, v));
    const mist = dispatch(book, config, guest);
    return {
      config: { ...config },
      known,
      mist,
      returned: known.filter((r) => r.status === 'returned').length,
      calls: known.reduce((n, r) => n + r.trace.length, 0),
    };
  }
  function comparisons() {
    const episodes = Object.fromEntries(examples.map((s) => [s.id, demonstrate(s)]));
    return [
      defaults,
      { ...defaults, ticket: 'request', cubby: 'reply' },
      { ticket: 'request', cubby: 'reply', scope: 'desk', missing: 'refer' },
    ].map((config) => evaluate(learn(episodes, config), config));
  }
  function spriteTrial(episodes, fix) {
    if (!['original', 'sora', 'reply', 'willow'].includes(fix))
      throw Error('Unknown handbook repair.');
    const config = settings({
      ticket: 'request',
      cubby: fix === 'reply' || fix === 'willow' ? 'reply' : 'copy',
      scope: fix === 'willow' ? 'willow' : 'desk',
      missing: 'refer',
    });
    const book = learn(episodes, config);
    if (!book.moon || !book.willow)
      throw Error('Finish the four shifts before visiting the sprite.');
    if (fix === 'sora')
      for (const step of book.moon.steps) if (step.tool !== 'find') step.arg = 'Sora';
    const shifts = [
      make('mimic1', 'moon', 'M-104', 'Sora', 'Silver umbrella'),
      make('mimic2', 'moon', 'M-105', 'Clover', 'Clover umbrella'),
    ];
    const receipts = shifts.map((s) => dispatch(book, config, s));
    return { fix, receipts, returned: receipts.filter((r) => r.status === 'returned').length };
  }
  return {
    windows,
    examples,
    visitors,
    guest,
    defaults,
    settings,
    key,
    play,
    demonstrate,
    induce,
    learn,
    dispatch,
    evaluate,
    comparisons,
    spriteTrial,
  };
})();
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Tsukimi;
  if (require.main === module) {
    if (process.argv[2] === '--replay') {
      const assert = require('node:assert/strict');
      const report = JSON.parse(require('node:fs').readFileSync(process.argv[3], 'utf8'));
      assert.equal(report.lab, 'Tsukimi Lost-and-Found');
      const episodes = {};
      for (const shift of Tsukimi.examples) {
        const saved = report.episodes[shift.id];
        const state = Tsukimi.play(shift, saved.trace);
        assert.deepEqual(state, saved, 'Shift record changed for ' + shift.ticket);
        assert.ok(state.returned, 'Missing return receipt for ' + shift.ticket);
        episodes[shift.id] = state;
      }
      const bookFor = (config) => {
        assert.deepEqual(config, Tsukimi.settings(config), 'Unknown settings');
        return Tsukimi.learn(episodes, config);
      };
      assert.deepEqual(
        bookFor(report.settings),
        report.routines,
        'Handbook differs from its demonstrations',
      );
      assert.ok(report.comparisons.length > 0, 'Missing festival comparison');
      for (const saved of report.comparisons) {
        assert.deepEqual(
          Tsukimi.evaluate(bookFor(saved.config), saved.config),
          saved,
          'Festival receipts changed',
        );
      }
      if (report.sprite)
        assert.deepEqual(
          Tsukimi.spriteTrial(episodes, report.sprite.fix),
          report.sprite,
          'Sprite trial changed',
        );
      if (report.ownGuest) {
        const { config, shift, run } = report.ownGuest;
        assert.deepEqual(
          Tsukimi.dispatch(bookFor(config), config, shift),
          run,
          'Custom guest receipt changed',
        );
      }
      console.log(
        'PASS replayed four demonstration traces and ' +
          report.comparisons.length +
          ' festival comparisons' +
          (report.sprite ? ', the sprite trial' : '') +
          (report.ownGuest ? ', and your custom guest' : '') +
          '.',
      );
    } else if (process.argv.includes('--json'))
      console.log(JSON.stringify(Tsukimi.comparisons(), null, 2));
    else
      for (const r of Tsukimi.comparisons())
        console.log(
          Tsukimi.key(r.config),
          r.returned + '/4 known returns,',
          r.calls + ' known tool calls, Mist:',
          r.mist.status,
          '(' + r.mist.trace.length + ' calls)',
        );
  }
}
