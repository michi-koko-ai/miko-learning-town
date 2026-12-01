/* Melody notation is [first interval, second interval, pitch offset, beats per minute]. */
const Furin = (() => {
  const bells = ['Leaf', 'Koi', 'Star', 'Sun'];
  const songs = [
    [3, 2, 5, 100],
    [-2, -3, 13, 158],
    [4, -2, -7, 114],
    [-3, 4, 1, 80],
  ];
  const sheets = {
    brook: { name: 'Brook rehearsal', labels: [0, 1, 2, 3] },
    lantern: { name: 'Lantern rehearsal', labels: [1, 2, 0, 3] },
  };
  const shows = [
    {
      name: 'The brook awakens',
      scope: 'brook',
      query: [3, 2, 14, 160],
      teacher: true,
      lesson:
        'Use a labeled example to interpret a new performance. The little fox plays the same rising tune higher and faster.',
    },
    {
      name: 'Lanterns at sundown',
      scope: 'lantern',
      query: [3, 2, 14, 160],
      teacher: true,
      lesson:
        'The festival reassigned the bells. The fox plays exactly the same song. Find out what changed when you give Koko tonight’s examples.',
    },
    {
      name: 'The moonlit encore',
      scope: 'lantern',
      query: [4, -2, 6, 138],
      teacher: false,
      lesson:
        'Michi has gone home. A new session starts with an empty music stand. Retrieve the page that belongs to the lantern festival and guide the fox home.',
    },
  ];
  function examples(scope) {
    if (!Object.hasOwn(sheets, scope)) throw Error('Unknown rehearsal page');
    return songs.map((song, i) => ({ song, bell: sheets[scope].labels[i] }));
  }
  const scales = [4, 4, 4, 15];
  function predict(query, page, weights) {
    if (!page.length) return null;
    const scores = Array(4).fill(-Infinity);
    for (const { song, bell } of page) {
      scores[bell] = -weights.reduce(
        (sum, w, k) => sum + w * ((song[k] - query[k]) / scales[k]) ** 2,
        0,
      );
    }
    const peak = Math.max(...scores);
    const exps = scores.map((s) => Math.exp(s - peak));
    const total = exps.reduce((a, b) => a + b, 0);
    return { best: scores.indexOf(peak), scores, probabilities: exps.map((x) => x / total) };
  }
  function fresh() {
    return {
      act: 0,
      page: null,
      saved: [],
      receipts: [],
      complete: false,
      message: 'Listen to the fox or read its three notes, then find a labeled rehearsal page.',
    };
  }
  function move(state, action, weights) {
    const show = shows[state.act];
    if (state.complete) return false;
    const delivered = state.receipts.length > state.act;
    if (action === 'next') {
      if (!delivered || !state.saved.includes(show.scope) || state.act === shows.length - 1)
        return false;
      state.act++;
      state.page = null;
      state.message =
        'Fresh session. The music stand is empty. Your saved pages stay in Koko’s notebook.';
    } else if (action === 'finish') {
      if (!delivered || state.act !== shows.length - 1) return false;
      state.complete = true;
      state.message =
        'Glass Fox Charm earned. You carried the right examples across sessions and finished all three performances.';
    } else if (action === 'rehearse') {
      if (!show.teacher || state.page === show.scope) return false;
      state.page = show.scope;
      state.message =
        'Michi put four labeled examples on the stand. Koko can now compare the fox’s notes with these performances.';
    } else if (action === 'save') {
      if (!state.page || state.saved.includes(state.page)) return false;
      state.saved.push(state.page);
      state.message =
        sheets[state.page].name + ' is in the notebook. A future session can retrieve this page.';
    } else if (action === 'clear') {
      if (!state.page || delivered) return false;
      state.page = null;
      state.message =
        'You cleared the stand. The matcher has no examples to compare. Saved pages and trained weights stay available.';
    } else if (typeof action === 'string' && action.startsWith('recall/')) {
      const scope = action.slice(7);
      if (!state.saved.includes(scope) || state.page === scope || delivered) return false;
      state.page = scope;
      state.message =
        'Retrieved ' + sheets[scope].name + '. Its labels are now part of the model input.';
    } else if (typeof action === 'string' && /^ring\/[0-3]$/.test(action)) {
      if (delivered) return false;
      const bell = Number(action.slice(-1));
      if (!state.page)
        state.message =
          'The harness needs a labeled page before it can send a bell command. Ask Michi or retrieve a page.';
      else if (state.page !== show.scope)
        state.message =
          'The harness blocked this command. The page belongs to ' +
          sheets[state.page].name +
          ', while the fox is at ' +
          sheets[show.scope].name +
          '. Look up the current page.';
      else {
        const motif = songs.findIndex((s) => s[0] === show.query[0] && s[1] === show.query[1]);
        if (bell !== sheets[show.scope].labels[motif])
          state.message =
            bells[bell] +
            ' sounded. The fox stayed by the rail. Match both jumps in its melody and try another bell.';
        else {
          const best = predict(show.query, examples(state.page), weights).best;
          state.receipts.push({ act: state.act + 1, page: state.page, bell, proposed: best });
          state.message =
            bells[bell] +
            ' answered! The fox reached its perch. The bell keeper stamped your performance.';
        }
      }
    } else return false;
    return true;
  }
  function replay(actions, weights) {
    const state = fresh();
    for (const action of actions)
      if (!move(state, action, weights)) throw Error('Invalid concert action: ' + action);
    return state;
  }
  function audit(book) {
    const counts = { initial: 0, learned: 0 };
    let maxError = 0;
    for (const c of book.cases) {
      for (const name of ['initial', 'learned']) {
        const run = predict(c.query, c.examples, name === 'initial' ? [1, 1, 1, 1] : book.weights);
        counts[name] += Number(run.best === c.target);
        for (let i = 0; i < bells.length; i++)
          maxError = Math.max(maxError, Math.abs(run.scores[i] - c[name][i]));
      }
    }
    if (
      book.cases.length !== 240 ||
      counts.initial !== book.report.initial ||
      counts.learned !== book.report.learned ||
      !(maxError < 0.001)
    )
      throw Error('Native test mismatch');
    return { counts, maxError, cases: book.cases.length };
  }
  return { bells, songs, sheets, shows, examples, predict, fresh, move, replay, audit };
})();
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Furin;
  if (require.main === module) {
    const fs = require('node:fs'),
      assert = require('node:assert/strict');
    const [model, notebook] = process.argv.slice(2);
    if (!model) throw Error('Usage: node furin-choir.cjs furin-model.json [furin-notebook.json]');
    const book = JSON.parse(fs.readFileSync(model));
    console.log('Native score check', Furin.audit(book));
    if (notebook) {
      const log = JSON.parse(fs.readFileSync(notebook));
      assert.equal(log.game, 'Furin Wind-Chime School');
      assert.deepEqual(log.weights, book.weights);
      assert.deepEqual(Furin.replay(log.moves, book.weights), log.state);
      console.log('PASS replayed the player’s concert and every earned receipt.');
    }
  }
}
