/* The tide advances on a paddle or a breath. Each room can be practiced from its street door. */
const LakeGame = (() => {
  const node = typeof module !== 'undefined' && module.exports;
  const book = node ? require('./lake-book.js') : LakeBook,
    tides = node ? require('./lake-tides.js') : LakeTides,
    kiln = node ? require('./koi-stream.js') : KoiStream;
  const rooms = Object.keys(book),
    lanes = ['carry', 'fire', 'shelve'],
    moves = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1], wait: [0, 0] };
  const names = { carry: 'Carry', fire: 'Fire', shelve: 'Shelve' };
  function init(room, seed) {
    if (!rooms.includes(room) || !Number.isInteger(seed) || seed < 0 || seed > 99)
      throw Error('Choose a room and a tide number from 0 to 99');
    const s = {
      room,
      seed,
      wave: 0,
      x: 1,
      y: 0,
      beat: 0,
      hearts: 3,
      phase: 'paddle',
      note: '',
      hits: 0,
      retries: 0,
      log: [],
      receipts: [],
      ledger: new Map(),
    };
    return s;
  }
  function provider(s) {
    return (s.wave + s.seed + rooms.indexOf(s.room)) % 2 ? 'pi' : 'anthropic';
  }
  function sample(s, p = provider(s)) {
    return tides.exhibit(s.seed, s.room, s.wave, p);
  }
  function docks(s) {
    const shift = (s.seed + s.wave + rooms.indexOf(s.room)) % 3;
    return lanes.map((_, i) => lanes[(i + shift) % 3]);
  }
  function wake(s) {
    return {
      x: (s.seed + s.beat + s.wave) % 3,
      y: 1 + ((Math.floor(s.seed / 3) + s.wave + Math.floor(s.beat / 2)) % 2),
    };
  }
  function links(v) {
    const answer = v.ready.find((c) => c.name === v.primary),
      other = v.ready.find((c) => c.name !== v.primary);
    if (!answer) return [];
    const choices = [
      { field: v.field, value: answer.call_id },
      { field: v.field, value: other?.call_id || String(answer.index) },
      { field: v.provider === 'pi' ? 'tool_use_id' : 'toolCallId', value: answer.call_id },
    ];
    const rotate = (answer.index + v.records.length) % choices.length;
    return choices.slice(rotate).concat(choices.slice(0, rotate));
  }
  function hurt(s, msg) {
    s.hits++;
    s.hearts--;
    s.note = msg;
    if (!s.hearts) {
      s.phase = 'rest';
      s.note += ' Rest at the pier to replay this crossing.';
    }
  }
  function moor(s) {
    s.x = 1;
    s.y = 0;
    s.beat = 0;
    s.phase = 'paddle';
  }
  function nativeResult(provider, target, content) {
    return provider === 'pi'
      ? {
          role: 'toolResult',
          toolCallId: target.call_id,
          toolName: target.name,
          content: [{ type: 'text', text: content }],
          isError: false,
          timestamp: 0,
        }
      : { type: 'tool_result', tool_use_id: target.call_id, content };
  }
  function award(s, v, lane) {
    const target = v.ready.find((c) => c.name === v.primary),
      result = lane === 'fire' ? kiln.redeem(s.ledger, v.job, target) : null;
    s.receipts.push({
      wave: s.wave + 1,
      provider: v.provider,
      order: v.primary,
      status: v.status,
      dock: lane,
      late: v.late.length,
      returned: result
        ? {
            [v.field]: target.call_id,
            slip: result.receipt,
            applied: result.applied,
            envelope: nativeResult(v.provider, target, result.receipt),
          }
        : null,
    });
    s.note = result
      ? (result.applied ? 'Koko fires the order and files ' : 'Koko returns the existing ') +
        result.receipt +
        ' for ' +
        target.call_id +
        '.'
      : lane === 'carry'
        ? 'The brush stays in its keyed buffer. The kiln stays dark.'
        : 'Michi shelves this attempt. It releases zero calls.';
    s.wave++;
    if (s.wave === book[s.room].waves.length) {
      s.phase = 'won';
      return;
    }
    moor(s);
  }
  function act(s, action) {
    if (s.phase === 'won' || typeof action !== 'string') return false;
    if (s.phase === 'rest') {
      if (action !== 'rest') return false;
      s.retries++;
      s.hearts = 3;
      moor(s);
      s.note = 'The cats dry their paws. Your earlier seals and slips are safe.';
    } else if (s.phase === 'address') {
      const v = sample(s),
        choice = links(v).find((c) => action === 'reply/' + c.field + '/' + c.value);
      if (!choice) return false;
      if (choice.field === v.field && choice.value === v.chosen) {
        if (s.room === 'eclipse') {
          s.phase = 'effect';
          s.note =
            'The return envelope is addressed. Decide how the town should settle this festival job.';
        } else award(s, v, 'fire');
      } else
        hurt(
          s,
          'The reply missed its caller. Match the provider’s return field and the requested tool’s original ID.',
        );
    } else if (s.phase === 'effect') {
      if (!['apply', 'reuse', 'provider-key'].includes(action)) return false;
      const v = sample(s),
        hasReceipt = s.ledger.has(v.job);
      if (action === (hasReceipt ? 'reuse' : 'apply')) award(s, v, 'fire');
      else
        hurt(
          s,
          hasReceipt
            ? 'There is already a slip for this festival job. Filing a new effect under the caller’s ID could light another lamp.'
            : 'There is no receipt for this job yet. The approved lamp and its first receipt must be recorded together.',
        );
    } else if (Object.hasOwn(moves, action)) {
      const [dx, dy] = moves[action],
        x = s.x + dx,
        y = s.y + dy;
      if (x < 0 || x > 2 || y < 0 || y > 3) return false;
      const danger = wake(s);
      s.beat++;
      s.x = x;
      s.y = y;
      if (danger.x === x && danger.y === y)
        hurt(
          s,
          'Splash! The carp landed on the warned lily. Wait or paddle around its next ripple.',
        );
      else
        s.note =
          action === 'wait' ? 'Michi holds the paddle for a beat.' : 'Koko steadies the boat.';
    } else if (action === 'cast' && s.y === 3) {
      const v = sample(s),
        lane = docks(s)[s.x];
      if (lane !== v.lane) {
        const why =
          v.lane === 'carry'
            ? 'A preview or a block seal can arrive while the message is open. Keep this order aboard.'
            : v.lane === 'shelve'
              ? 'This attempt cannot release the order. Read the terminal reason and the validation result.'
              : 'This mirror released the validated order. Send its result back to the caller.';
        hurt(s, why);
      } else if (lane === 'fire') {
        s.phase = 'address';
        s.note = 'The Fire dock opens. Give the waiting caller its own receipt.';
      } else award(s, v, lane);
    } else return false;
    s.log.push(action);
    return true;
  }
  function ribbon(s) {
    if (s.phase !== 'won') throw Error('Finish the room to earn its ribbon');
    return {
      format: 'miko-mirror-lake/1',
      room: s.room,
      seed: s.seed,
      relic: book[s.room].reward,
      moves: s.log.slice(),
      hits: s.hits,
      retries: s.retries,
      effects: s.ledger.size,
      receipts: s.receipts.map((r) => ({ ...r })),
    };
  }
  function replay(tape) {
    if (
      !tape ||
      tape.format !== 'miko-mirror-lake/1' ||
      !Array.isArray(tape.moves) ||
      tape.moves.length > 50000
    )
      throw Error('Unrecognized lake ribbon');
    const s = init(tape.room, tape.seed);
    for (const move of tape.moves) if (!act(s, move)) throw Error('Illegal paddle or reply');
    const expected = ribbon(s);
    for (const k of Object.keys(expected))
      if (JSON.stringify(expected[k]) !== JSON.stringify(tape[k]))
        throw Error('Ribbon mismatch at ' + k);
    return expected;
  }
  return {
    rooms,
    lanes,
    names,
    moves,
    init,
    provider,
    sample,
    docks,
    wake,
    links,
    act,
    ribbon,
    replay,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = LakeGame;
