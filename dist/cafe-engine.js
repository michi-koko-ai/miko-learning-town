/* Deterministic serving fixtures. Each displayed word is one classroom token. */
const CafeEngine = (() => {
  const blockSize = 4;
  const names = { shop: 'Shop card', rules: 'Kitchen rules', menu: 'Menu', guest: 'Guest ticket' };
  const first = {
    shop: ['You', 'are', 'Miko', 'barista'],
    rules: ['Use', 'safe', 'local', 'facts'],
    menu: ['Menu', 'tea', 'cocoa', 'cake'],
    guest: ['Question', 'mint', 'tea', 'price'],
  };
  function orderCards(order, index, clock = 'off') {
    const rows = order.map((key) => {
      const tokens =
        key === 'guest' && index === 1 ? ['Question', 'cocoa', 'price', 'please'] : [...first[key]];
      if (clock === 'header' && key === 'shop') tokens[2] = index === 0 ? '10:02' : '10:03';
      if (clock === 'ticket' && key === 'guest') tokens[3] = index === 0 ? '10:02' : '10:03';
      return { key, tokens };
    });
    return rows;
  }
  function prefix(a, b) {
    let n = 0;
    while (n < a.length && n < b.length && a[n] === b[n]) n++;
    return n;
  }
  function press(order, clock = 'off', guests = ['pond', 'pond']) {
    const trays = [0, 1].map((i) => orderCards(order, i, clock));
    const [a, b] = trays.map((rows) => rows.flatMap((r) => r.tokens));
    const sameGroup = guests[0] === guests[1];
    const match = sameGroup ? prefix(a, b) : 0;
    const reused = blockSize * Math.floor(match / blockSize);
    return {
      trays,
      sameGroup,
      match,
      reused,
      cold: a.length + b.length,
      prefill: a.length + b.length - reused,
      decode: 7,
    };
  }

  const orders = [
    ['Miko', 'serves', 'tea', 'mint', 'warm'],
    ['Miko', 'serves', 'tea', 'peach', 'iced'],
    ['Miko', 'serves', 'cake', 'berry'],
    ['Miko', 'serves', 'tea', 'peach', 'tart'],
  ];
  // Build the token trie and combine single-child runs into radix edges for display.
  function garden(planted) {
    const root = { children: new Map(), end: false };
    let entries = 0;
    for (const id of planted) {
      let node = root;
      for (const word of orders[id]) {
        if (!node.children.has(word)) {
          node.children.set(word, { children: new Map(), end: false });
          entries++;
        }
        node = node.children.get(word);
      }
      node.end = true;
    }
    function edges(node, path) {
      return [...node.children].map(([word, child]) => {
        const words = [word];
        while (!child.end && child.children.size === 1) {
          const [next, following] = child.children.entries().next().value;
          words.push(next);
          child = following;
        }
        const full = [...path, ...words];
        return { words, prior: path, children: edges(child, full) };
      });
    }
    return {
      entries,
      edges: edges(root, []),
      unshared: planted.reduce((n, i) => n + orders[i].length, 0),
    };
  }
  function longest(planted, query) {
    return Math.max(0, ...planted.map((i) => prefix(orders[i], query)));
  }
  function oldest(planted, touches, pinned) {
    return planted.filter((i) => !pinned.includes(i)).sort((a, b) => touches[a] - touches[b])[0];
  }

  function newPress(tokens) {
    const pages = [],
      tables = { Michi: [] };
    for (let i = 0; i < tokens.length; i += blockSize) {
      tables.Michi.push(pages.length);
      pages.push(tokens.slice(i, i + blockSize));
    }
    return { pages, tables };
  }
  function fork(machine, owner, from, choice) {
    const table = machine.tables[from];
    if (Object.hasOwn(machine.tables, owner)) return;
    machine.tables[owner] = table.map((id) => {
      if (choice === 'share') return id;
      machine.pages.push([...machine.pages[id]]);
      return machine.pages.length - 1;
    });
  }
  function references(machine, id) {
    return Object.values(machine.tables)
      .flat()
      .filter((p) => p === id).length;
  }
  function makePrivate(machine, owner, logical) {
    const table = machine.tables[owner],
      old = table[logical];
    if (old === undefined || references(machine, old) === 1) return old;
    table[logical] = machine.pages.length;
    machine.pages.push([...machine.pages[old]]);
    return table[logical];
  }
  function append(machine, owner, token) {
    const table = machine.tables[owner];
    let id = table.at(-1);
    if (id === undefined || machine.pages[id].length === blockSize) {
      id = machine.pages.length;
      table.push(id);
      machine.pages.push([]);
    } else id = makePrivate(machine, owner, table.length - 1);
    machine.pages[id].push(token);
  }
  const dough = ['rice', 'flour', 'water', 'steam', 'shape', 'dust', 'rest', 'serve'];
  const flavors = {
    Michi: ['red', 'bean', 'bun'],
    Koko: ['mint', 'tea', 'bun'],
    Pip: ['plum', 'jam', 'bun'],
  };
  function fullBoard(forks, served = false) {
    const m = newPress(dough);
    for (const [i, choice] of forks.entries()) fork(m, ['Koko', 'Pip'][i], 'Michi', choice);
    if (served)
      for (const owner of Object.keys(m.tables))
        for (const token of flavors[owner]) append(m, owner, token);
    return m;
  }
  function partialBoard(diverged = false) {
    const m = newPress(dough.slice(0, 6));
    fork(m, 'Koko', 'Michi', 'share');
    if (diverged) {
      append(m, 'Koko', 'mint');
      append(m, 'Michi', 'plum');
    }
    return m;
  }
  function route(queue, resident = true) {
    const warm = { queue, prefill: resident ? 4 : 22, decode: 10 },
      other = { queue: 0, prefill: 22, decode: 10 };
    for (const window of [warm, other])
      window.total = window.queue + window.prefill + window.decode;
    return {
      warm,
      other,
      fastest: warm.total === other.total ? 'tie' : warm.total < other.total ? 'warm' : 'other',
    };
  }
  return {
    blockSize,
    names,
    orderCards,
    prefix,
    press,
    orders,
    garden,
    longest,
    oldest,
    newPress,
    fork,
    references,
    append,
    fullBoard,
    partialBoard,
    route,
  };
})();
if (typeof module === 'object' && module.exports) module.exports = CafeEngine;
