// A local teaching model and read-only shop records. Each decision consumes only observations.
export const days = {
  blossom: { name: 'Blossom morning', lead: 'bridge', found: true },
  lantern: { name: 'Lantern evening', lead: 'post', found: true },
  rain: { name: 'Rainy afternoon', lead: 'post', found: false },
};
export const places = { bakery: 'Bakery', bridge: 'Red Bridge', post: 'Post Office' };

export function freshSearch(day = 'blossom') {
  return { day, events: [], moves: [] };
}

// The scripted model receives the tool results delivered so far. It cannot read the town.
export function propose(observations) {
  if (!observations.length) return { tool: 'inspect', place: 'bakery' };
  const last = observations.at(-1);
  if (last.kind === 'lead') return { tool: 'inspect', place: last.next };
  return { answer: last.kind === 'match' ? 'found' : 'ask' };
}

// Only the harness dispatches this tool. All three town records are local fixtures.
export function inspect(day, place) {
  return readRecord(days[day], place);
}

export function readRecord(market, place) {
  if (!Object.hasOwn(places, place)) throw new Error('Unknown place');
  if (place === 'bakery')
    return {
      kind: 'lead',
      next: market.lead,
      text: 'The baker saw a brass bell taken to the ' + places[market.lead] + '.',
    };
  if (place === market.lead && market.found)
    return { kind: 'match', text: 'Found-item tag: brass bell, red ribbon, white plum charm.' };
  return { kind: 'empty', text: 'Today’s lost-property book has no matching bell.' };
}

export function takeTurn(run, action) {
  const turn = run.moves.length;
  const seen = run.events.filter((event) => event.role === 'Tool').map((event) => event.result);
  const next = propose(seen);
  let event;
  if (turn === 0 || turn === 2) {
    if (action !== next.place) return false;
    event = { role: 'Model', text: 'Proposed inspect(' + places[next.place] + ').' };
  } else if (turn === 1 || turn === 3) {
    if (action !== 'dispatch' || seen.length >= 2) return false;
    const result = inspect(run.day, next.place);
    event = {
      role: 'Tool',
      place: next.place,
      result,
      text: places[next.place] + ' · ' + result.text,
    };
  } else if (turn === 4) {
    if (action !== next.answer) return false;
    event = {
      role: 'Stop',
      text:
        next.answer === 'found'
          ? 'The tag matches Koko’s description. Return the bell.'
          : 'Two searches used. Ask the ferry keeper to help.',
    };
  } else if (turn === 5) {
    if (action !== 'parcel') return false;
    event = {
      role: 'Player',
      text: 'A parcel investigation can use the next depot scan to choose its next lookup.',
    };
  } else return false;
  run.events.push(event);
  run.moves.push(action);
  return true;
}

export function restoreSearch(saved) {
  const day =
    typeof saved?.day === 'string' && Object.hasOwn(days, saved.day) ? saved.day : 'blossom';
  const run = freshSearch(day);
  if (Array.isArray(saved?.moves)) {
    for (const move of saved.moves.slice(0, 6)) {
      if (!takeTurn(run, move)) break;
    }
  }
  return run;
}
