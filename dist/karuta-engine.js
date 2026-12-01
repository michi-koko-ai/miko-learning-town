/* The pavilion and the downloadable Node lab use the same forward pass. */
const Karuta = (() => {
  const actions = ['inspect', 'cross', 'wait'];
  const hands = [
    {
      id: 'willow',
      title: 'The dawn bell',
      model: 'matching-0',
      ribbon: ['michi', 'dawn', 'leaf', 'blue'],
      poster: 'shut',
      lamp: 'open',
    },
    {
      id: 'rain',
      title: 'Rain at the bridge',
      model: 'mixed-0',
      ribbon: ['koko', 'dusk', 'bell', 'plum'],
      poster: 'open',
      lamp: 'shut',
    },
    {
      id: 'echo',
      title: 'The Painted Echo',
      model: 'mixed-1',
      ribbon: ['koko', 'dusk', 'bell', 'plum'],
      poster: 'open',
      lamp: 'shut',
    },
  ];
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  const add = (a, b) => a.map((v, i) => v + b[i]);
  function linear(x, w, name) {
    return w[name + '.weight'].map((row, i) => dot(row, x) + w[name + '.bias'][i]);
  }
  function norm(x, w, name) {
    const mean = x.reduce((s, v) => s + v, 0) / x.length;
    const variance = x.reduce((s, v) => s + (v - mean) ** 2, 0) / x.length;
    const scale = 1 / Math.sqrt(variance + 1e-5);
    return x.map((v, i) => (v - mean) * scale * w[name + '.weight'][i] + w[name + '.bias'][i]);
  }
  function softmax(scores) {
    const peak = Math.max(...scores);
    const exp = scores.map((x) => Math.exp(x - peak));
    const total = exp.reduce((s, x) => s + x, 0);
    return exp.map((x) => x / total);
  }
  function infer(book, id, tokens) {
    if (!Object.hasOwn(book.models, id)) throw Error('Unknown training run.');
    const w = book.models[id].weights,
      d = book.width;
    if (!tokens.length || tokens.length > w['position.weight'].length)
      throw Error('Sequence length outside the trained model.');
    const inputs = tokens.map((token, i) => {
      const t = book.vocab.indexOf(token);
      if (t < 0) throw Error('Unknown token: ' + token);
      return add(w['token.weight'][t], w['position.weight'][i]);
    });
    const qkv = inputs.map((x) => linear(norm(x, w, 'norm'), w, 'qkv'));
    const keys = qkv.map((x) => x.slice(d, 2 * d)),
      values = qkv.map((x) => x.slice(2 * d));
    const attention = qkv.map((x, i) => {
      const q = x.slice(0, d);
      const past = softmax(keys.slice(0, i + 1).map((k) => dot(q, k) / Math.sqrt(d)));
      return past.concat(Array(tokens.length - past.length).fill(0));
    });
    const i = tokens.length - 1;
    const context = Array.from({ length: d }, (_, j) =>
      attention[i].reduce((s, p, k) => s + p * values[k][j], 0),
    );
    const h = add(inputs[i], linear(context, w, 'proj'));
    const hidden = linear(norm(h, w, 'norm2'), w, 'up').map((x) => Math.max(0, x));
    const logits = linear(add(h, linear(hidden, w, 'down')), w, 'head'),
      probs = softmax(logits);
    const best = logits.indexOf(Math.max(...logits));
    return {
      tokens,
      attention,
      logits,
      probs,
      proposal: book.vocab[best],
      confidence: probs[best],
    };
  }
  const row = (ribbon, poster, observed) => [...ribbon, 'poster', poster, 'live', observed, 'move'];
  const target = (live) => ({ unknown: 'inspect', open: 'cross', shut: 'wait' })[live];
  function play(book, hand, moves) {
    let observed = 'unknown',
      outcome = null,
      reads = 0;
    const trace = [];
    for (const choice of moves) {
      if (outcome || !['model', ...actions].includes(choice)) break;
      const before = observed;
      const prediction = infer(book, hand.model, row(hand.ribbon, hand.poster, observed));
      const action = choice === 'model' ? prediction.proposal : choice;
      const correct = target(observed);
      let message,
        accepted = false;
      if (action === correct) {
        accepted = true;
        if (action === 'inspect') {
          reads++;
          observed = hand.lamp;
          message =
            'Bridge tool returned ' + observed + '. Its receipt is now in the model’s input.';
        } else {
          outcome = action === 'cross' ? 'crossed' : 'waited';
          message =
            action === 'cross'
              ? 'The bridge receipt says open. The harness lets the cat cross.'
              : 'The bridge receipt says shut. The cat waits at the pavilion.';
        }
      } else if (observed === 'unknown')
        message = 'The harness needs a current bridge receipt before it can accept that answer.';
      else if (action === 'inspect')
        message =
          'The harness already has a current receipt. It blocks a repeated read and keeps the ' +
          observed +
          ' observation.';
      else
        message =
          'The proposed action conflicts with the current ' +
          observed +
          ' receipt. The harness leaves the cat in place.';
      trace.push({
        choice,
        proposed: prediction.proposal,
        action,
        accepted,
        before,
        observed,
        reads,
        message,
      });
    }
    return { observed, outcome, reads, trace };
  }
  function score(book, id) {
    const model = book.models[id],
      stats = { held: [0, 0], conflict: [0, 0] };
    for (const c of book.cases.filter((c) => c.held)) {
      const got = infer(book, id, c.row).proposal,
        pass = got === c.target ? 1 : 0;
      stats.held[0] += pass;
      stats.held[1]++;
      if (c.row[7] !== 'unknown' && c.row[7] !== c.row[5]) {
        stats.conflict[0] += pass;
        stats.conflict[1]++;
      }
    }
    return { ...stats, seed: model.seed, mode: model.mode };
  }
  function check(book) {
    let maxLogit = 0,
      maxAttention = 0,
      n = 0;
    const expected = book.cases.flatMap((c, i) => (c.held ? [i] : []));
    if (!expected.length || !Object.keys(book.models).length) throw Error('No native test deck.');
    for (const [id, m] of Object.entries(book.models)) {
      const indices = new Set(m.checks.map((p) => p.index));
      if (m.checks.length !== expected.length || expected.some((i) => !indices.has(i)))
        throw Error('Native test deck incomplete for ' + id);
      for (const probe of m.checks) {
        const prediction = infer(book, id, book.cases[probe.index].row),
          last = prediction.attention.at(-1);
        if (probe.logits.length !== book.vocab.length || probe.attention.length !== last.length)
          throw Error('Incomplete native result for ' + id);
        if (prediction.proposal !== book.vocab[probe.logits.indexOf(Math.max(...probe.logits))])
          throw Error('Winner differs on ' + id + ' card ' + probe.index);
        for (let i = 0; i < last.length; i++)
          maxAttention = Math.max(maxAttention, Math.abs(last[i] - probe.attention[i]));
        for (let i = 0; i < probe.logits.length; i++)
          maxLogit = Math.max(maxLogit, Math.abs(prediction.logits[i] - probe.logits[i]));
        n++;
      }
    }
    if (!(maxAttention <= 0.0001 && maxLogit <= 0.001))
      throw Error('Native parity exceeded tolerance.');
    return { nativeRows: n, maxLogit, maxAttention };
  }
  return { actions, hands, row, target, infer, play, score, check };
})();
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Karuta;
  if (require.main === module) {
    const fs = require('node:fs'),
      assert = require('node:assert/strict');
    const [bookFile, reportFile] = process.argv.slice(2);
    if (!bookFile)
      throw Error('Run: node karuta-engine.cjs karuta-models.json [karuta-ribbon.json]');
    const bytes = fs.readFileSync(bookFile);
    const book = JSON.parse(bytes);
    console.log('Native parity', JSON.stringify(Karuta.check(book)));
    if (reportFile) {
      const saved = JSON.parse(fs.readFileSync(reportFile));
      assert.equal(saved.lab, 'Firefly Karuta');
      if (saved.modelSetSha256 !== null) {
        assert.equal(
          saved.modelSetSha256,
          require('node:crypto').createHash('sha256').update(bytes).digest('hex'),
          'Wrong weight file for this notebook',
        );
      }
      assert.equal(saved.comparison.length, 2, 'Expected two compared inputs');
      for (const h of Karuta.hands) {
        const session = saved.hands[h.id];
        assert.deepEqual(Karuta.play(book, h, session.moves), session.run);
        assert.equal(session.run.trace.length, session.moves.length, 'Invalid or trailing move');
      }
      for (const scenario of saved.comparison) {
        const actual = Karuta.infer(book, scenario.model, scenario.tokens);
        assert.equal(actual.proposal, scenario.proposal);
        assert.ok(Math.abs(actual.confidence - scenario.confidence) < 1e-8);
      }
      console.log('PASS replayed three hands and both compared predictions.');
    }
  }
}
