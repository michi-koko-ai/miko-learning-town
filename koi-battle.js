const KoiBattle = (() => {
  const S =
    typeof module !== 'undefined' && module.exports ? require('./koi-stream.js') : KoiStream;
  const T = typeof module !== 'undefined' && module.exports ? require('./koi-trace.js') : KoiTrace;
  const steps = { ripple: 4, tails: 7, kiln: 3, dragon: 5 };
  const choice = (id, label) => ({ id, label });
  function init(floor, charm = false) {
    if (!Object.hasOwn(steps, floor)) throw Error('Unknown kiln floor');
    const run = T.begin('dusk');
    if (floor === 'kiln') run.accept(T.ribbons()[0]);
    if (floor === 'dragon') {
      T.ribbons().forEach((e) => run.accept(e));
      T.seal(run, 0);
      T.seal(run, 1);
    }
    return {
      floor,
      run,
      turn: 0,
      hearts: 3,
      charge: charm,
      ward: false,
      ink: [],
      ledger: new Map(),
      note: '',
      preview: '',
      log: [],
    };
  }
  function hand(s) {
    const t = s.turn;
    if (t >= steps[s.floor] || !s.hearts) return { title: '', detail: '', options: [] };
    if (s.floor === 'ripple') {
      if (t < 3)
        return {
          title: 'Catch shard ' + (t + 1),
          detail:
            'Michi reads the marks near the rim: ① E9 → ② AF → ③ 89. The slime has shuffled your hand.',
          options: ['89', 'E9', 'AF'].filter((x) => !s.ink.includes(x)).map((x) => choice(x, x)),
        };
      return {
        title: 'Paint the koi',
        detail:
          'Feed all three arriving bytes through the brush. The kiln rings on the blank line at the end of the event.',
        options: [
          choice('apart', 'Use a fresh decoder per shard'),
          choice('joined', 'Keep one decoder across shards'),
        ],
      };
    }
    if (s.floor === 'tails') {
      if (t === 6)
        return {
          title: 'Seal the two pots',
          detail:
            'The final argument strings have arrived. Compare both with your wheels and validate each finished tool call.',
          options: [
            choice('seal', 'Match both final seals'),
            choice('first', 'Seal only the first pot'),
          ],
        };
      const tile = T.ribbons()[t];
      return {
        title: 'Catch ribbon ' + (t + 1) + ' of 6',
        detail:
          'Item ' +
          tile.item_id +
          ' · index ' +
          tile.output_index +
          ' · fragment ' +
          JSON.stringify(tile.delta),
        options: T.pots.map((p) =>
          choice(p.item, p.item + ' · ' + (p.index ? 'lamp wheel' : 'sign wheel')),
        ),
      };
    }
    if (s.floor === 'kiln')
      return [
        {
          title: 'The kiln master pulls the stop cord',
          detail: 'Dusk has received one unfinished argument. The guest cancels this attempt.',
          options: [
            choice('serve', 'Fire the partial bowl'),
            choice('cancel', 'Ring the stop bell'),
          ],
        },
        {
          title: 'A late shard flies at the new wheel',
          detail: 'This delta came from the cancelled dusk stream. Its item number is fc_7.',
          options: [
            choice('catch', 'Catch it in dusk’s ash tray'),
            choice('mix', 'Mix it into dawn’s glaze'),
          ],
        },
        {
          title: 'Give the new guest a wheel',
          detail:
            'A new attempt will receive the order again. Decide which state it should start with.',
          options: [
            choice('inherit', 'Keep dusk’s half-painted pot'),
            choice('fresh', 'Light dawn with empty buffers'),
          ],
        },
      ][t];
    return [
      {
        title: 'Break the last response seal',
        detail:
          'Both function items are closed. The response itself is still open. The dragon wants to ship the lamp now.',
        options: [
          choice('early', 'Ship before the response ends'),
          choice('finish', 'Observe response.completed'),
        ],
      },
      {
        title: 'Address the tool result',
        detail:
          'The lamp item is fc_9. Its original function-call envelope carries call_gold. Match the result to the waiting call.',
        options: [choice('fc_9', 'fc_9 · item ID'), choice('call_gold', 'call_gold · call ID')],
      },
      {
        title: 'Light the festival lamp',
        detail:
          'The town approved one lamp for order festa-7:lamp. Set its color and write its receipt together in the local ledger.',
        options: [
          choice('apply', 'Light amber and file a receipt'),
          choice('no-slip', 'Light amber and forget the slip'),
        ],
      },
      {
        title: 'Catch the echo',
        detail:
          'A repeat delivery arrives carrying the same festival order and a new provider call ID. The first lamp is already lit.',
        options: [
          choice('again', 'Light a second lamp'),
          choice('reuse', 'Return the filed receipt'),
        ],
      },
      {
        title: 'Count the lamps in the vault',
        detail: 'Read the ledger. The dragon tried to turn two deliveries into two effects.',
        options: [
          choice('two', 'Two lamps for two deliveries'),
          choice('one', 'One lamp and one receipt'),
        ],
      },
    ][t];
  }
  function act(s, id) {
    const { options } = hand(s);
    if (!options.length) return false;
    if (id === 'ward') {
      if (!s.charge || s.ward) return false;
      s.charge = false;
      s.ward = true;
      s.note = 'Koko raises the koi-scale charm. It will catch the next mistake.';
      s.log.push(id);
      return true;
    }
    if (!options.some((o) => o.id === id)) return false;
    const t = s.turn;
    let right, note, miss;
    if (s.floor === 'ripple') {
      right = t < 3 ? T.shards[t] : 'joined';
      if (t < 3) {
        note = 'Shard ' + right + ' settles into the glaze.';
        miss = 'That mark belongs in a later position. Read the number etched beside each byte.';
      } else {
        const frame = T.glaze(s.ink, id === 'joined');
        s.preview = frame.data;
        note = '鯉 glows on Koko’s bowl. The slime gives back its brush.';
        miss =
          'The fresh brush forgot the unfinished character. Look at the replacement marks in the bowl.';
      }
      if (id === right && t < 3) s.ink.push(id);
    } else if (s.floor === 'tails') {
      const tile = T.ribbons()[t];
      right = tile ? tile.item_id : 'seal';
      note = tile
        ? 'The matching wheel catches ' + JSON.stringify(tile.delta) + '.'
        : 'The sign reads 鯉 Moon. The lamp glows amber. Both seals agree.';
      miss = tile
        ? 'The ribbon still carries ' + tile.item_id + '. Compare it with the wheel’s item ID.'
        : 'The lamp still needs its own final seal.';
      if (id === right) {
        if (tile) s.run.accept(tile);
        else {
          T.seal(s.run, 0);
          T.seal(s.run, 1);
          T.finish(s.run);
        }
      }
    } else if (s.floor === 'kiln') {
      right = ['cancel', 'catch', 'fresh'][t];
      note = [
        'Dusk is cancelled. It has released zero calls.',
        'The late shard remains with dusk. Its partial buffer did not change.',
        'Dawn has two empty buffers. The tanuki gives you its ember bell.',
      ][t];
      miss = [
        'A half-painted bowl has no validated argument or successful response.',
        'Its attempt is dusk. Keep it away from dawn.',
        'A retry starts its own response. Reusing dusk’s prefix can corrupt it.',
      ][t];
      if (id === right) {
        if (t === 0) s.run.cancel();
        if (t === 1) s.run.accept(T.ribbons()[3]);
        if (t === 2) {
          s.old = s.run;
          s.run = T.begin('dawn');
        }
      }
    } else {
      right = ['finish', 'call_gold', 'apply', 'reuse', 'one'][t];
      miss = [
        'This harness releases calls after response success. The lamp counter still reads zero.',
        'The API result must carry the original call_id. The item ID only routes argument shards.',
        'Without a receipt the next delivery can light another lamp.',
        'The town already has a slip for this job. Match its identity and arguments.',
        'Count the entries under festa-7:lamp. Both deliveries refer to one effect.',
      ][t];
      note = [
        'The response completed. Two validated tools are eligible.',
        'The return envelope points to call_gold.',
        'The lantern glows amber. Kiln slip 1 is in the vault.',
        'The echo gets Kiln slip 1 under its own return address. The lamp count stays one.',
        'The moon dragon curls around the lamp. Your golden koi bowl is ready.',
      ][t];
      if (id === right) {
        if (t === 0) T.finish(s.run);
        if (t === 2) s.result = S.redeem(s.ledger, T.jobs[1], s.run.ready()[1]);
        if (t === 3)
          s.result = S.redeem(s.ledger, T.jobs[1], {
            ...T.replay('dawn').ready()[1],
            call_id: 'echo_gold',
          });
      }
    }
    s.log.push(id);
    if (id === right) {
      s.turn++;
      s.note = note;
      return true;
    }
    if (s.ward) {
      s.ward = false;
      s.note = 'Your scale charm absorbed the hit. ' + miss;
    } else {
      s.hearts--;
      s.note = miss;
    }
    return true;
  }
  function board(s) {
    if (s.floor === 'ripple')
      return (
        'Glaze brush  ' + (s.ink.join(' · ') || 'empty') + (s.preview ? '\nBowl  ' + s.preview : '')
      );
    if (s.floor === 'tails')
      return [...s.run.calls.values()]
        .map((c) => c.item + ' · ' + c.name + '  ' + (c.raw || '∅') + '  [' + c.phase + ']')
        .join('\n');
    if (s.floor === 'kiln')
      return (
        'Attempt  ' +
        s.run.id +
        ' · ' +
        s.run.status +
        '\nSign buffer  ' +
        (s.run.calls.get('fc_7').raw || '∅') +
        '\nLate shards  ' +
        (s.old || s.run).late.length +
        '\nReleased calls  ' +
        s.run.ready().length
      );
    return (
      'Response  ' +
      s.run.status +
      '  ·  ready orders  ' +
      s.run.ready().length +
      '\nFestival lamps lit  ' +
      s.ledger.size +
      (s.result ? '\n' + s.result.receipt + ' → ' + s.result.call_id : '')
    );
  }
  return { steps, init, hand, act, board };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = KoiBattle;
