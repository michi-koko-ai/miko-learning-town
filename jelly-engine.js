/* Classroom machines use invented tokens and a local seat ledger. */
const JellyEngine = (() => {
  const molds = ['A', 'B'].flatMap((key) => [
    JSON.stringify({ key }),
    JSON.stringify({ key, glow: true }),
  ]);
  const pieces = [
    '{"key":"',
    'A',
    'B',
    '"}',
    '","glow":true}',
    'A"}',
    'A","glow":true}',
    '{"key',
    '":"',
    'C',
    '}',
  ];
  function press(ids) {
    let surface = '',
      sealed = false;
    for (const id of ids) {
      if (sealed) return { surface, bad: true, live: [] };
      if (id === 'end' && molds.includes(surface)) sealed = true;
      else if (
        Number.isInteger(id) &&
        pieces[id] &&
        molds.some((s) => s.startsWith(surface + pieces[id]))
      )
        surface += pieces[id];
      else return { surface, bad: true, live: [] };
    }
    const matches = molds.filter((s) => s.startsWith(surface));
    const live = sealed
      ? []
      : pieces.flatMap((v, i) => (matches.some((s) => s.startsWith(surface + v)) ? [i] : []));
    if (!sealed && matches.includes(surface)) live.push('end');
    return { surface, sealed, live, matches };
  }

  const ringPieces = ['[', ']', '"cat"', '[[', ']]', '["cat"]', ',', '"dog"'];
  function scan(ids, limit = Infinity) {
    let depth = 0,
      peak = 0,
      leaf = false,
      sealed = false;
    const trace = [];
    const report = (status, reason) => ({ status, reason, depth, peak, leaf, trace });
    for (const id of ids) {
      if (sealed) return report('reject', 'A piece arrived after the end seal.');
      if (id === 'end') {
        if (!leaf || depth)
          return report(
            'reject',
            leaf
              ? 'The end seal arrived with ' + depth + ' open ring(s).'
              : 'A cat center is still missing.',
          );
        sealed = true;
        trace.push('End seal fits');
        continue;
      }
      if (!Number.isInteger(id) || !ringPieces[id]) return report('reject', 'Unknown piece.');
      const symbols = ringPieces[id].match(/"[^"]*"|./g);
      for (const s of symbols) {
        if (s === '[' && !leaf) {
          if (depth === limit)
            return report('reject', 'This lock has room for only ' + limit + ' ring.');
          depth++;
          peak = Math.max(peak, depth);
          trace.push('Open ring ' + depth);
        } else if (s === '"cat"' && !leaf) {
          leaf = true;
          trace.push('Set cat center');
        } else if (s === ']' && leaf && depth) {
          trace.push('Close ring ' + depth);
          depth--;
        } else
          return report(
            'reject',
            s === '"dog"' ? 'The mold requires the word "cat".' : 'This piece cannot fit here.',
          );
      }
    }
    if (sealed) return report('accepted', 'Finished and sealed.');
    if (leaf && !depth) return report('ready', 'Complete shape. Add the end seal.');
    return report(
      'open',
      leaf ? depth + ' closing ring(s) to fit.' : 'Fit the cat center inside the open rings.',
    );
  }
  const schema = {
    type: 'object',
    properties: {
      show: { type: 'string', enum: ['moon', 'sun'] },
      seats: { type: 'integer', enum: [1, 2, 4] },
      vip: { type: 'boolean' },
    },
    required: ['show', 'seats', 'vip'],
    additionalProperties: false,
  };
  const order = (show = 'moon', seats = 2, vip = false) => ({ show, seats, vip });
  const cases = [
    { title: 'The torn wrapper', kind: 'incomplete', body: '{"show":"moon","seats":2' },
    { title: 'The empty envelope', kind: 'refusal', body: 'The caller declined.' },
    { title: 'Five little stools', kind: 'tool_call', body: JSON.stringify(order('moon', 5)) },
    {
      title: 'A handwritten extra',
      kind: 'tool_call',
      body: JSON.stringify({ ...order(), note: 'please' }),
    },
    { title: 'The sunny matinee', kind: 'tool_call', body: JSON.stringify(order('sun')) },
    {
      title: 'The velvet balcony',
      kind: 'tool_call',
      body: JSON.stringify(order('moon', 1, true)),
    },
  ];
  function checkShape(args) {
    if (!args || Array.isArray(args) || typeof args !== 'object')
      return 'The arguments must form an object.';
    for (const k of schema.required) if (!Object.hasOwn(args, k)) return 'Missing field ' + k + '.';
    for (const k of Object.keys(args))
      if (!Object.hasOwn(schema.properties, k))
        return 'Extra field ' + k + ' is outside the contract.';
    if (!schema.properties.show.enum.includes(args.show)) return 'Choose the moon or sun show.';
    if (!schema.properties.seats.enum.includes(args.seats))
      return 'The seat die fits only 1, 2 or 4.';
    if (typeof args.vip !== 'boolean') return 'VIP must be true or false.';
    return '';
  }
  function permission(args, desk) {
    if (args.vip && !desk.pass) return 'This guest has an ordinary pass.';
    if (desk.stock[args.show] < args.seats)
      return 'The ' + args.show + ' show has only ' + desk.stock[args.show] + ' seat(s).';
    return '';
  }
  function gates(packet, desk) {
    if (packet.kind !== 'tool_call')
      return {
        stop: 0,
        why:
          packet.kind === 'refusal'
            ? 'The provider returned a refusal. No completed call arrived.'
            : 'The stream stopped before a completed call arrived.',
      };
    let args;
    try {
      args = JSON.parse(packet.body);
    } catch {
      return { stop: 0, why: 'The argument text is unfinished or invalid JSON.' };
    }
    const wrong = checkShape(args);
    if (wrong) return { stop: 1, why: wrong };
    const blocked = permission(args, desk);
    return blocked
      ? { stop: 2, why: blocked }
      : { stop: 3, why: 'Preflight passed. The tool still needs to commit.', args };
  }
  function ledger() {
    return { stock: { moon: 3, sun: 0 }, pass: false, operations: {}, receipts: [] };
  }
  function commit(desk, key, packet, transient = false) {
    const inspected = gates(packet, desk);
    if (inspected.stop < 2) return { status: 'INVALID', why: inspected.why };
    const args = JSON.parse(packet.body);
    const signature = JSON.stringify([args.show, args.seats, args.vip]);
    const old = Object.hasOwn(desk.operations, key) ? desk.operations[key] : undefined;
    if (old?.signature !== undefined && old.signature !== signature)
      return { status: 'KEY_MISMATCH' };
    if (old?.receipt) return { status: 'REPLAY', receipt: old.receipt };
    if (!/^[a-z][a-z0-9-]{0,40}$/.test(key) || Object.hasOwn(Object.prototype, key))
      return { status: 'INVALID_KEY' };
    desk.operations[key] = { signature };
    if (inspected.stop === 2) return { status: 'CONFLICT', why: inspected.why };
    if (transient) return { status: 'TRY_AGAIN' };
    desk.stock[args.show] -= args.seats;
    const receipt = {
      id: 'JELLY-' + String(desk.receipts.length + 1).padStart(2, '0'),
      key,
      ...args,
    };
    desk.operations[key].receipt = receipt;
    desk.receipts.push(receipt);
    return { status: 'COMMITTED', receipt };
  }
  return {
    molds,
    pieces,
    press,
    ringPieces,
    scan,
    schema,
    order,
    cases,
    checkShape,
    gates,
    ledger,
    commit,
  };
})();
if (typeof module === 'object' && module.exports) module.exports = JellyEngine;
