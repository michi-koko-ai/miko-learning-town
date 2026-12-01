(() => {
  const F = KoinoboriBook.rules,
    M = CarpLoom,
    $ = (id) => document.getElementById(id);
  const encodings = ['cl100k_base', 'o200k_base'];
  const stops = [
    [
      'The carp-scale loom',
      'A windsock has room for two cloth pieces. The name koikoko has seven letters. Which seams should Michi teach her loom first?',
      'A tokenizer turns text into numbered pieces called tokens. In byte-pair encoding, training repeatedly joins the most frequent neighboring pair. A model receives the resulting IDs.',
      'Michi lays the training flags across the workbench.',
      'Michi and Koko sewing a fabric carp.',
    ],
    [
      'The ink spirit’s sign',
      'The ink spirit took apart the sign 猫, meaning cat. Can Koko sew it back together using both festival looms?',
      'Different token vocabularies cut the same text differently. A token can hold part of a UTF-8 character. Join the original bytes before reading the finished sign.',
      'Koko catches the scraps as the ink spirit blows through the sign rack.',
      'An ink spirit scatters a turquoise sign into pieces.',
    ],
    [
      'The bridge toll',
      'The bakery agent needs one stock count and its source slip. The ferry has 84 token spaces including eight for the reply. Two boats use different encodings.',
      'Measure the whole outgoing input with the chosen encoding. Keep each tool result with its matching call and preserve the evidence the agent needs.',
      'Michi and Koko fly their carp streamer over the delivery skiff.',
      'Michi and Koko at a red bridge beneath a golden carp windsock.',
    ],
  ];
  const key = 'miko-koinobori-v1/play',
    stamp = 'miko-koinobori-v1/stamp/loom';
  let old = {};
  try {
    old = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  const limit = (value, max) => (Number.isInteger(value) ? Math.max(0, Math.min(value, max)) : 0);
  let seams = limit(old.seams, 3),
    hem = seams === 3 ? limit(old.hem, 2) : 0;
  let stitches = hem === 2 ? limit(old.stitches, 4) : 0,
    gold = stitches >= 3 && old.gold === true;
  if (stitches === 4) gold = true;
  let sails = stitches === 4 ? limit(old.sails, 2) : 0;
  const open = (i) => i === 0 || (i === 1 ? hem === 2 : stitches === 4);
  let floor = limit(old.floor, 2);
  if (!open(floor)) floor = 0;
  let sign = limit(old.sign, F.signs.length - 1),
    boat = old.boat === 0 && sails > 0 ? 0 : 1;
  let config = {
    note: old.config?.note !== false,
    call: old.config?.call !== false,
    kind: Object.hasOwn(F.cargo.results, old.config?.kind) ? old.config.kind : 'full',
  };
  let feedback = '';
  const clean = (v) =>
    String(v).replace(
      /[&<>"']/g,
      (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x],
    );
  const button = (id, label, primary = false) =>
    '<button data-do="' +
    clean(id) +
    '"' +
    (primary ? ' class="primary"' : '') +
    '>' +
    clean(label) +
    '</button>';
  const tile = (text, note = '') =>
    '<span class="tile">' +
    clean(text) +
    (note ? '<small>' + clean(note) + '</small>' : '') +
    '</span>';
  const award = (name, text, action) =>
    '<div class="award"><b>★ ' + name + '</b><p>' + text + '</p>' + action + '</div>';
  function save() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ seams, hem, stitches, gold, sails, floor, config, boat, sign }),
      );
      if (sails === 2) localStorage.setItem(stamp, 'true');
    } catch {}
  }
  function loom() {
    const learned = [];
    let state = M.train(F.corpus, learned);
    for (let i = 0; i < seams; i++) {
      learned.push(state.choices[0].key.split('/'));
      state = M.train(F.corpus, learned);
    }
    return { ...state, learned };
  }
  function swatch(action, text, detail) {
    return (
      '<button class="swatch" data-do="' +
      clean(action) +
      '">' +
      clean(text) +
      '<small>' +
      clean(detail) +
      '</small></button>'
    );
  }
  function paintWord() {
    const { ranks } = loom();
    const tokens = M.mergeByRank(M.asHex($('word').value), ranks);
    $('word-tiles').innerHTML = tokens.map((t) => tile(M.readable(t.hex), 'ID ' + t.id)).join('');
  }
  function sewing() {
    const s = loom();
    const source = [0, 3, 5]
      .map(
        (idx, i) =>
          '<div class="fabric-row"><small>× ' +
          [3, 2, 1][i] +
          '</small>' +
          s.rows[idx].map((part) => tile(M.readable(part))).join('') +
          '</div>',
      )
      .join('');
    const learned = s.learned
      .map(([a, b], i) => tile(M.readable(a + b), 'ID ' + (256 + i)))
      .join('');
    const book = learned
      ? '<div class="swatches" aria-label="Learned seams">' + learned + '</div>'
      : '';
    if (seams < 3) {
      const options = [...s.choices].sort((a, b) => a.key.localeCompare(b.key));
      return (
        '<h3>Pick seam ' +
        (seams + 1) +
        ' of 3</h3><p>Count neighboring pieces across all six flags. The × shows how many copies are on the table. Sew the pair that appears most often.</p><div class="fabric">' +
        source +
        '</div><div class="swatches">' +
        options
          .map((p) =>
            swatch(
              'sew:' + p.key,
              p.key.split('/').map(M.readable).join(' + '),
              p.count + ' pairs',
            ),
          )
          .join('') +
        '</div>' +
        book
      );
    }
    if (hem === 2)
      return (
        award(
          'Indigo Needle',
          'You trained three new IDs and used the frozen rules on a new word. Try your own word below.',
          button('next', 'Visit the ink spirit →', true),
        ) + book
      );
    const expected = M.mergeByRank(M.asHex('koikoko'), s.ranks);
    return (
      '<h3>Finish the new streamer</h3><p>The rulebook is frozen. Stitch <b>koikoko</b> from left to right using the pieces these rules produce. No more training flags are added.</p><div class="swatches" aria-label="Current streamer">' +
      expected
        .map((v, i) =>
          i < hem ? tile(M.readable(v.hex), 'ID ' + v.id) : '<span class="selvage">?</span>',
        )
        .join('') +
      '</div><div class="swatches">' +
      s.learned
        .map(([a, b], i) => swatch('hem:' + String(256 + i), M.readable(a + b), 'ID ' + (256 + i)))
        .join('') +
      '</div>'
    );
  }
  function tokenLabel(t) {
    return M.readable(t.hex);
  }
  function signGrid() {
    const rows = encodings
      .map((n) => {
        const data = M.measure(F, n, 'sign:' + sign);
        return (
          '<h3>' +
          n +
          ' · ' +
          data.tokens.length +
          (data.tokens.length === 1 ? ' token' : ' tokens') +
          '</h3><div class="swatches">' +
          data.tokens.map((t) => tile(tokenLabel(t), 'ID ' + t.id + ' · ' + t.hex)).join('') +
          '</div>'
        );
      })
      .join('');
    return (
      '<label>Try another sign <select id="sign">' +
      F.signs
        .map(
          (t, i) =>
            '<option value="' +
            i +
            '"' +
            (i === sign ? ' selected' : '') +
            '>' +
            clean(t.startsWith(' ') ? '␣' + t.slice(1) : t) +
            '</option>',
        )
        .join('') +
      '</select></label>' +
      rows
    );
  }
  function ink() {
    if (stitches === 4)
      return (
        award(
          'Turquoise Ink Scale',
          'Both looms restored 猫. Flip through the signs to see how token counts and IDs change.',
          button('next', 'Walk to the bridge →', true),
        ) + signGrid()
      );
    if (stitches === 3 && !gold)
      return (
        '<h3>The indigo sign is whole</h3><p>The three indigo tokens joined into E7 8C AB. Try the same sign on the gold loom. How many of its pieces will Koko need?</p>' +
        button('gold', 'Unroll the gold vocabulary', true)
      );
    const n = encodings[gold ? 1 : 0],
      data = M.measure(F, n, 'sign:0'),
      taken = gold ? 0 : stitches;
    const pool = gold
      ? [...data.tokens, ...M.measure(F, n, 'sign:1').tokens]
      : [...data.tokens].reverse();
    const woven = data.tokens
      .slice(0, taken)
      .map((t) => t.hex)
      .join('');
    return (
      '<h3>Mend 猫 with ' +
      n +
      '</h3><p>The sign’s UTF-8 bytes are <b>E7 8C AB</b>. Match the next uninterrupted stretch of that ribbon. Each scrap below carries a real token ID.</p><div class="byte-line">Sewn bytes <code>' +
      clean(woven ? woven.toUpperCase() : '—') +
      '</code></div><div class="swatches">' +
      pool.map((t) => swatch('ink:' + t.id, t.hex.toUpperCase(), 'ID ' + t.id)).join('') +
      '</div><p>Reading the sewn bytes so far · <b>' +
      (woven
        ? M.readable(woven).startsWith('0x')
          ? 'waiting for the rest of 猫'
          : clean(M.readable(woven))
        : 'empty sign') +
      '</b></p>'
    );
  }
  const resultNames = {
    full: 'Original shop slip',
    compact: 'Compact count + slip ID',
    count: 'Count only',
    wrong: 'Slip from call c9',
    none: 'Leave out the result',
  };
  function harbor() {
    const n = encodings[boat],
      check = M.dispatch(F, n, config),
      total = check.input + check.reserve;
    const select =
      '<label>Tool result <select id="kind">' +
      Object.entries(resultNames)
        .map(
          ([k, v]) =>
            '<option value="' +
            k +
            '"' +
            (config.kind === k ? ' selected' : '') +
            '>' +
            v +
            '</option>',
        )
        .join('') +
      '</select></label>';
    const passage =
      sails === 2
        ? award(
            'Golden Carp Pennant',
            'Both agent envelopes crossed the canal with a matching call, a count, a source slip and room for the reply.',
            '<button data-do="post" class="primary">Deliver the night post’s signs →</button> <a href="journey.html">Game trail</a>',
          )
        : '';
    return (
      passage +
      '<p class="eyebrow">' +
      sails +
      ' / 2 boats delivered</p><h3>' +
      (boat ? 'Gold archive boat' : 'Indigo courier boat') +
      ' · ' +
      n +
      '</h3><p>' +
      (boat
        ? 'The archivist wants the full original slip, including its Japanese wording.'
        : 'The courier needs the stock count and original slip ID. You may shorten the slip while preserving both.') +
      '</p><div class="tray"><label><input id="note" type="checkbox" ' +
      (config.note ? 'checked' : '') +
      '> Yesterday’s carp note</label><label><input id="call" type="checkbox" ' +
      (config.call ? 'checked' : '') +
      '> Matching call c7</label></div>' +
      select +
      '<p id="budget"><b>' +
      check.input +
      ' input + ' +
      check.reserve +
      ' for the reply = ' +
      total +
      ' / ' +
      check.limit +
      '</b></p><div class="meter ' +
      (total > check.limit ? 'over' : '') +
      '"><span style="width:' +
      Math.min(100, (total / check.limit) * 100) +
      '%"></span></div>' +
      '<p class="route">Goal → proposed read_tray(c7) → shop reply → answer</p><details><summary>Inspect the exact JSON on this boat</summary><pre>' +
      clean(JSON.stringify(check.rows)) +
      '</pre></details>' +
      '<div class="actions">' +
      button('launch', 'Raise the carp streamer', true) +
      (sails > 0 ? button('boat', boat ? 'Try the indigo boat' : 'Revisit the gold boat') : '') +
      '</div>'
    );
  }
  function draw() {
    const meta = stops[floor];
    $('poles').innerHTML = ['Scale loom', 'Ink spirit', 'Canal bridge']
      .map(
        (name, i) =>
          '<button data-floor="' +
          i +
          '"' +
          (i === floor ? ' aria-current="step"' : '') +
          (open(i) ? '' : ' disabled') +
          '>' +
          ([hem === 2, stitches === 4, sails === 2][i] ? '★ ' : '') +
          name +
          '</button>',
      )
      .join('');
    $('mural').dataset.n = floor;
    $('mural').setAttribute('aria-label', meta[4]);
    $('companion').textContent = meta[3];
    $('where').textContent = [
      'Beginner · Learn a vocabulary',
      'Beginner · Decode token bytes',
      'Context engineering · Pack an agent request',
    ][floor];
    $('station').textContent = meta[0];
    $('problem').textContent = meta[1];
    $('objective').textContent = meta[2];
    $('table').innerHTML = [sewing, ink, harbor][floor]();
    $('feedback').textContent = feedback;
    $('night-post').hidden = floor !== 2 || sails !== 2;
    $('free-loom').hidden = floor !== 0 || hem !== 2;
    if (!$('free-loom').hidden) paintWord();
  }
  function act(id) {
    if (id.startsWith('sew:') && floor === 0 && seams < 3) {
      const best = loom().choices[0];
      if (id.slice(4) !== best.key)
        return (
          'Try counting the copies again. The winning seam touches ' +
          best.count +
          ' neighboring pairs.'
        );
      seams++;
      feedback =
        'One rule learned. That same pair is now joined everywhere it occurred on these flags.';
    } else if (id.startsWith('hem:') && floor === 0 && seams === 3 && hem < 2) {
      const expected = M.mergeByRank(M.asHex('koikoko'), loom().ranks)[hem];
      if (Number(id.slice(4)) !== expected.id)
        return (
          'Look at the next letters still on the streamer and apply the learned joins. The next piece is ' +
          M.readable(expected.hex) +
          '.'
        );
      hem++;
      feedback =
        hem === 2
          ? 'The held-out name fits on two cloth pieces.'
          : 'The first piece is sewn. Finish the name.';
    } else if (id.startsWith('ink:') && floor === 1 && stitches < 4) {
      const expected = M.measure(F, encodings[gold ? 1 : 0], 'sign:0').tokens[gold ? 0 : stitches];
      if (!expected || Number(id.slice(4)) !== expected.id)
        return 'That scrap would change the bytes. Match the next part of E7 8C AB.';
      stitches++;
      feedback =
        stitches === 4
          ? 'One gold token and three indigo tokens decode to exactly the same character.'
          : 'The original bytes are in order.';
    } else if (id === 'gold' && stitches === 3) {
      gold = true;
    } else if (id === 'next' && floor < 2 && open(floor + 1)) {
      floor++;
    } else if (id === 'boat' && sails > 0) {
      boat = 1 - boat;
      config = { note: false, call: true, kind: 'full' };
    } else if (id === 'launch' && floor === 2) {
      const r = M.dispatch(F, encodings[boat], config);
      if (r.reason === 'budget')
        return (
          'The boat is ' +
          -r.remaining +
          ' tokens over capacity. Inspect the old note and the length of the shop slip.'
        );
      if (r.reason === 'absent')
        return 'Koko has no shop observation. Include the result that supplies the live count and its source.';
      if (r.reason === 'pair')
        return 'Match the result to the actual read_tray call c7. A missing call or a different call ID breaks the evidence trail.';
      if (r.reason === 'evidence')
        return 'The count survived, but its source slip ID disappeared. Keep 猫-7 with the count.';
      if (boat && config.kind !== 'full')
        return 'This version fits, but the archive asked for the original Japanese slip.';
      sails = Math.max(sails, boat ? 1 : 2);
      feedback =
        'Boat delivered. The supported reply is “1 · 猫-7”. It fits the eight reserved token spaces.';
    } else return '';
    return null;
  }
  $('loom').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    feedback = '';
    if (b.hasAttribute('data-floor')) {
      const i = Number(b.dataset.floor);
      if (!open(i)) return;
      floor = i;
    } else if (b.dataset.do) {
      if (b.dataset.do === 'post' && sails === 2) {
        $('night-post').scrollIntoView({ block: 'start' });
        $('post-title').tabIndex = -1;
        $('post-title').focus({ preventScroll: true });
        return;
      }
      const error = act(b.dataset.do);
      if (error !== null) {
        $('feedback').textContent = error;
        return;
      }
    } else return;
    save();
    draw();
    const heading = $('table').querySelector('h3') || $('station');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  });
  $('table').addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'sign') sign = Number(el.value);
    else if (el.id === 'kind') config.kind = el.value;
    else if (el.id === 'note' || el.id === 'call') config[el.id] = el.checked;
    else return;
    feedback = '';
    save();
    draw();
    $(el.id).focus({ preventScroll: true });
  });
  $('word').addEventListener('input', paintWord);
  const illustration = document.createElement('town-flow');
  illustration.model = KoinoboriBook.flow;
  $('diagram').append(illustration);
  draw();
})();
