/* Single-process fixture for the kitchen bench. No credentials or provider calls. */
const BentoAdapter = (() => {
  const K = typeof module === 'undefined' ? BentoKitchen : require('./bento-kitchen.js');
  function counter() {
    let tokens = [3, 12, 6],
      running = 0;
    const attempts = new Map(),
      events = [];
    function start(ticket, model) {
      const price = [1, ticket.input, ticket.reserve],
        signature = JSON.stringify([ticket.prompt, ...price]);
      if (
        !Number.isSafeInteger(ticket.input) ||
        ticket.input < 0 ||
        !Number.isSafeInteger(ticket.reserve) ||
        ticket.reserve < 0
      )
        throw Error('Invalid local estimate');
      const prior = attempts.get(ticket.id);
      if (prior) {
        if (prior.signature !== signature) throw Error('Attempt ID reused for a different request');
        events.push(ticket.id + ' · duplicate joins the existing call');
        return prior.result;
      }
      const check = K.gate({
        tokens,
        capacity: [3, 12, 6],
        refill: [0, 0, 0],
        last: 0,
        now: 0,
        running,
        slots: 2,
        price,
      });
      if (!check.ok) {
        events.push(
          ticket.id + ' · held by ' + check.reasons.join(' + ') + ' · balances ' + tokens.join('/'),
        );
        return Promise.resolve({ held: true });
      }
      tokens = check.after;
      running++;
      events.push(ticket.id + ' · reserve ' + price.join('/') + ' · balances ' + tokens.join('/'));
      const result = Promise.resolve()
        .then(() => model(ticket.prompt))
        .then((reply) => {
          if (
            !Number.isSafeInteger(reply.output) ||
            reply.output < 0 ||
            reply.output > ticket.reserve
          )
            throw Error('Usage outside this mock adapter contract');
          const refund = ticket.reserve - reply.output;
          tokens[2] += refund;
          events.push(ticket.id + ' · actual output ' + reply.output + ' · return ' + refund);
          return reply;
        })
        .catch((error) => {
          events.push(ticket.id + ' · unknown usage · hold reservation for reconciliation');
          throw error;
        })
        .finally(() => {
          running--;
        });
      attempts.set(ticket.id, { signature, result });
      return result;
    }
    return { start, events, balances: () => [...tokens] };
  }
  async function demo(actual = 1) {
    if (![1, 2, 3].includes(actual)) throw Error('Choose a Tea output of one to three units');
    const c = counter(),
      ticket = (id, input, reserve) => ({ id, input, reserve, prompt: 'Prepare ' + id }),
      miso = ticket('Miso-01', 8, 2),
      tea = ticket('Tea-01', 2, 3),
      note = ticket('Note-01', 2, 2);
    let calls = 0;
    const reply = (n) => async (prompt) => {
      calls++;
      return { text: prompt + ' complete', output: n };
    };
    const a = c.start(miso, reply(2)),
      b = c.start(tea, reply(actual)),
      same = c.start(tea, reply(actual));
    const first = await c.start(note, reply(2));
    await Promise.all([a, b, same]);
    const second = await c.start(note, reply(2));
    return { events: c.events, first, second, calls, balances: c.balances() };
  }
  return { counter, demo };
})();
if (typeof module !== 'undefined') module.exports = BentoAdapter;
