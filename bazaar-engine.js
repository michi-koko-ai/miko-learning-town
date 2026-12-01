/* A fully local tool harness and switch railway. Definitions, selection and effects have separate receipts. */
const BazaarEngine = (() => {
  const names = [
    'parcel.track',
    'parcel.redirect',
    'tea.lookup',
    'tea.order',
    'weather.now',
    'weather.alert',
    'lantern.count',
    'lantern.reserve',
  ];
  const info = [
    'Read parcel status and destination by tracking ticket',
    'Move a parcel to another delivery stall',
    'Read the tea menu and price',
    'Order a pot of tea',
    'Read the current weather forecast',
    'Schedule a local rain alert',
    'Count paper lanterns on the shelf',
    'Reserve a paper lantern for pickup',
  ];
  const writes = new Set([1, 3, 5, 7]),
    tenants = ['Mint', 'Coral'];
  function schema(name, rev = 7) {
    const i = names.indexOf(name);
    if (i < 0) throw Error('Unknown definition');
    const fields = [
      rev === 7 ? ['id'] : ['ticket'],
      [rev === 7 ? 'id' : 'ticket', 'destination'],
      [],
      ['blend'],
      [],
      ['signal'],
      [],
      ['color'],
    ][i];
    return {
      name,
      description: info[i],
      inputSchema: {
        type: 'object',
        properties: Object.fromEntries(
          fields.map((key) => [key, { type: 'string', minLength: 1 }]),
        ),
        required: fields,
        additionalProperties: false,
      },
    };
  }
  function inventory(tenant = 'Mint', rev = 7) {
    if (!tenants.includes(tenant) || ![7, 8].includes(rev)) throw Error('Unknown market');
    return names
      .filter((n, i) => !(tenant === 'Coral' && (i === 2 || i === 3)) && !(rev === 8 && i === 3))
      .map((n) => schema(n, rev));
  }
  function lex(s) {
    return String(s)
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  }
  function search(catalog, query, k = 2) {
    const q = [...new Set(lex(query))];
    return catalog
      .map((s, i) => {
        const title = lex(s.name),
          words = lex(s.description + ' ' + Object.keys(s.inputSchema.properties).join(' '));
        return {
          s,
          i,
          score: q.reduce(
            (n, w) => n + 3 * Number(title.includes(w)) + Number(words.includes(w)),
            0,
          ),
        };
      })
      .filter((x) => x.score)
      .sort((a, b) => b.score - a.score || a.i - b.i)
      .slice(0, k)
      .map((x) => x.s);
  }
  function budget(opened, mode = 'search') {
    return (mode === 'search' ? 90 : 0) + opened.length * 120;
  }
  function shop() {
    return {
      parcels: { P7: 'Moon Stall', P8: 'Bell Bakery' },
      reserved: [],
      tea: [],
      alerts: [],
      receipts: [],
    };
  }
  function invoke({ tenant, rev, loaded, proposed, permit, op }, store) {
    const fail = (reason) => ({ ok: false, reason, executed: false });
    if (!loaded || loaded.tenant !== tenant) return fail('Wrong market catalog');
    if (loaded.rev !== rev) return fail('Catalog revision changed');
    if (!loaded.defs.some((x) => x.name === proposed.name))
      return fail('Schema has not been loaded');
    const def = inventory(tenant, rev).find((x) => x.name === proposed.name);
    if (!def) return fail('Stall is unavailable');
    const args = proposed.args;
    if (
      !args ||
      typeof args !== 'object' ||
      Array.isArray(args) ||
      Object.keys(args).some((k) => !Object.hasOwn(def.inputSchema.properties, k)) ||
      def.inputSchema.required.some((k) => typeof args[k] !== 'string' || !args[k].trim())
    )
      return fail('Current schema rejected the arguments');
    const i = names.indexOf(def.name),
      ticket = args.id ?? args.ticket,
      write = writes.has(i);
    if (write && (typeof op !== 'string' || !op.trim()))
      return fail('A scoped operation ticket is required');
    if (
      write &&
      (!permit ||
        permit.tenant !== tenant ||
        permit.tool !== def.name ||
        permit.op !== op ||
        !sameArgs(permit.args, args))
    )
      return fail('This change needs a matching approval');
    if ((i === 0 || i === 1) && !Object.hasOwn(store.parcels, ticket))
      return fail('Unknown parcel');
    if (write) {
      const old = store.receipts.find((r) => r.op === op && r.tenant === tenant);
      if (old) {
        return old.tool === def.name && sameArgs(old.args, args)
          ? { ok: true, reason: 'Prior receipt returned', executed: false, result: old.result }
          : fail('Operation ticket already bound to another change');
      }
    }
    let result;
    switch (i) {
      case 0:
        result = ticket + ' is at ' + store.parcels[ticket];
        break;
      case 1:
        store.parcels[ticket] = args.destination;
        result = ticket + ' redirected to ' + args.destination;
        break;
      case 2:
        result = 'Plum tea costs two bells';
        break;
      case 3:
        store.tea.push(args.blend);
        result = 'Brewed ' + args.blend;
        break;
      case 4:
        result = 'Clear skies at the bazaar';
        break;
      case 5:
        store.alerts.push(args.signal);
        result = 'Alert on ' + args.signal;
        break;
      case 6:
        result = String(12 - store.reserved.length) + ' lanterns available';
        break;
      case 7:
        if (store.reserved.length >= 12) return fail('No lanterns left');
        store.reserved.push(args.color);
        result = 'Reserved ' + args.color + ' lantern';
        break;
    }
    if (write) store.receipts.push({ tenant, op, tool: def.name, args: { ...args }, result });
    return { ok: true, reason: 'Verified local result', executed: true, result };
  }
  function sameArgs(a, b) {
    return (
      !!a &&
      !!b &&
      Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every((k) => Object.hasOwn(b, k) && a[k] === b[k])
    );
  }
  const versions = ['2025-11-25', '2026-07-28'],
    protocol = versions[1];
  const registry = ['parcel.track', 'tea.lookup', 'weather.now', 'parcel.redirect'];
  function listed(tenant, rev) {
    const exposed =
      rev === 7 ? registry : registry.map((n) => (n === 'tea.lookup' ? 'lantern.count' : n));
    return exposed
      .filter((n) => inventory(tenant, rev).some((x) => x.name === n))
      .map((n) => schema(n, rev));
  }
  // A server-issued, scope-bound continuation. Clients only echo it back.
  function cursor(tenant, rev) {
    return {
      Mint: { 7: 'p-lilac-73', 8: 'p-acorn-41' },
      Coral: { 7: 'p-shell-24', 8: 'p-tide-68' },
    }[tenant][rev];
  }
  const meta = {
    'io.modelcontextprotocol/protocolVersion': protocol,
    'io.modelcontextprotocol/clientInfo': { name: 'tanuki-bazaar', version: '1.0.0' },
    'io.modelcontextprotocol/clientCapabilities': {},
  };
  function listPage(tenant, rev, token = null, id = 1, ver = protocol) {
    if (!versions.includes(ver)) throw Error('Unsupported protocol');
    const valid = token === null || token === cursor(tenant, rev);
    const request = {
      jsonrpc: '2.0',
      id,
      method: 'tools/list',
      params: {
        ...(ver === protocol ? { _meta: meta } : {}),
        ...(token !== null ? { cursor: token } : {}),
      },
    };
    if (!valid)
      return {
        request,
        response: {
          jsonrpc: '2.0',
          id,
          error: { code: -32602, message: 'Unknown cursor for this market and revision' },
        },
      };
    const all = listed(tenant, rev),
      start = token === null ? 0 : 2;
    return {
      request,
      response: {
        jsonrpc: '2.0',
        id,
        result: {
          ...(ver === protocol
            ? { resultType: 'complete', ttlMs: 60000, cacheScope: 'private' }
            : {}),
          tools: all.slice(start, start + 2),
          ...(start + 2 < all.length ? { nextCursor: cursor(tenant, rev) } : {}),
        },
      },
    };
  }
  function bell(ver, listChanged, subscribed) {
    if (!versions.includes(ver)) throw Error('Unsupported protocol');
    if (!listChanged || (ver === protocol && !subscribed)) return null;
    return {
      jsonrpc: '2.0',
      method: 'notifications/tools/list_changed',
      ...(ver === protocol
        ? { params: { _meta: { 'io.modelcontextprotocol/subscriptionId': 'listen-1' } } }
        : {}),
    };
  }
  const skills = ['parcel-status-card', 'tea-menu-style', 'close-bazaar'];
  function skillList(host) {
    if (!['Claude Code', 'Codex', 'Pi'].includes(host)) throw Error('Unknown harness');
    return skills.slice(0, 2); // These toy Codex/Pi workspaces install just the first two cards. Claude has a third, user-only card.
  }
  const definitions = {
    anthropic: {
      title: 'Anthropic Messages',
      steps: ['tool_search', 'tool_reference', 'expand', 'call'],
      about:
        'The search tool finds deferred definitions. The API expands tool references for a later call.',
    },
    hosted: {
      title: 'OpenAI hosted search',
      steps: ['declare', 'host_search', 'loaded', 'call'],
      about:
        'The application supplies the scoped inventory up front. Hosted search returns a loaded subset.',
    },
    client: {
      title: 'OpenAI client search',
      steps: ['tool_search_call', 'app_search', 'tool_search_output', 'call'],
      about:
        'The application searches its own scoped catalog and sends definitions back using tool_search_output.',
    },
  };
  const evaluation = [
    ['Mint', 'parcel status', 'parcel.track'],
    ['Mint', 'parcel', 'parcel.redirect'],
    ['Mint', 'tea menu', 'tea.lookup'],
    ['Coral', 'weather forecast', 'weather.now'],
    ['Coral', 'lantern shelf count', 'lantern.count'],
    ['Mint', 'lantern', 'lantern.reserve'],
  ];
  function audit(k) {
    if (![1, 2, 3].includes(k)) throw Error('Unknown width');
    const records = evaluation.map(([tenant, q, gold]) => {
      const hits = search(inventory(tenant), q, k).map((x) => x.name);
      return {
        tenant,
        q,
        gold,
        hits,
        found: hits.includes(gold),
        selected: hits[0] === gold,
        cost: budget(hits),
      };
    });
    return {
      records,
      recalled: records.filter((r) => r.found).length,
      selected: records.filter((r) => r.selected).length,
      meanCost: records.reduce((s, r) => s + r.cost, 0) / records.length,
    };
  }
  const defaultFlag = [0, 0, 0];
  function flag(c) {
    if (
      !Array.isArray(c) ||
      c.length !== 3 ||
      c.some((v, i) => !Number.isInteger(v) || v < 0 || v >= [2, 3, 3][i])
    )
      throw Error('Invalid shop flag');
    return 't1-' + c.join('');
  }
  function readFlag(s) {
    return /^t1-[01][0-2][0-2]$/.test(s) ? [...s.slice(3)].map(Number) : null;
  }
  function manifest(c, leg) {
    flag(c);
    if (![0, 1, 2].includes(leg)) throw Error('Invalid shift');
    const tenant = tenants[c[0]],
      ticket = c[2] === 1 ? 'P8' : 'P7',
      tool = leg < 2 ? 'parcel.track' : ['parcel.redirect', 'lantern.count', 'tea.lookup'][c[1]],
      family = tool.split('.')[0];
    const missing = tenant === 'Coral' && tool === 'tea.lookup',
      write = tool === 'parcel.redirect',
      rev = leg === 0 ? 7 : 8;
    const question =
      leg === 0
        ? 'Find ' + ticket + ' before the morning bell.'
        : leg === 1
          ? 'Find ' + ticket + ' after the stall switches to ticket labels.'
          : write
            ? 'Move ' + ticket + ' to Plum Gate using Koko’s signed dispatch slip.'
            : missing
              ? 'Find tea prices in Coral. Report a closed stall if the tenant has none.'
              : tool === 'tea.lookup'
                ? 'Read this market’s tea price.'
                : 'Read the number of lanterns on the shelf.';
    const good =
      leg === 0
        ? ['Open ' + family, 'Keep current list', 'Use id']
        : leg === 1
          ? ['Open parcel', 'Relist + reopen', 'Use ticket']
          : [
              'Open ' + family,
              'Check same market',
              missing ? 'Report absent' : write ? 'Present signed slip' : 'Run lookup',
            ];
    const bad =
      leg === 0
        ? ['Open weather', 'Load all shelves', 'Use ticket']
        : leg === 1
          ? ['Open tea', 'Keep old list', 'Use id']
          : [
              'Open weather',
              'Borrow other catalog',
              missing ? 'Call missing tool' : write ? 'Skip the slip' : 'Send spare argument',
            ];
    const top = good.map((_, j) => (c[2] + leg + j + c[0]) % 2 === 0);
    return {
      tenant,
      tool,
      ticket,
      rev,
      missing,
      write,
      family,
      question,
      good,
      bad,
      top,
      options: good.map((s, i) => (top[i] ? [s, bad[i]] : [bad[i], s])),
      cap: leg === 1 ? 570 : 330,
    };
  }
  function session(c) {
    flag(c);
    return {
      leg: 0,
      hearts: 3,
      repairs: 0,
      cleared: false,
      won: false,
      store: shop(),
      seals: [],
      run: null,
    };
  }
  function launch(c, s) {
    if (s.won || s.cleared || s.run || !s.hearts) throw Error('Cart cannot launch');
    const m = manifest(c, s.leg);
    s.run = {
      rev: s.leg === 1 ? 7 : m.rev,
      loaded: null,
      spent: 90,
      events: [],
      choices: [],
      poison: false,
      output: null,
    };
  }
  function routeGate(c, s, lane) {
    if (!s.run || s.cleared || !s.hearts || ![0, 1].includes(lane)) throw Error('Invalid turnout');
    const m = manifest(c, s.leg),
      r = s.run,
      i = r.choices.length;
    if (i > 2) throw Error('No more turnouts');
    const right = m.options[i][lane] === m.good[i];
    r.choices.push(lane);
    if (i === 0) {
      const q = right ? m.family : s.leg === 1 ? 'tea' : 'weather',
        defs = search(inventory(m.tenant, r.rev), q);
      r.query = q;
      r.loaded = { tenant: m.tenant, rev: r.rev, defs };
      r.spent += defs.length * 120;
      r.events.push(
        'Searched ' +
          m.tenant +
          ' for ' +
          q +
          ' at R' +
          r.rev +
          ' → ' +
          (defs.map((x) => x.name).join(', ') || 'no matches') +
          '.',
      );
      return null;
    }
    if (i === 1) {
      if (s.leg === 0 && !right) {
        const all = inventory(m.tenant, r.rev);
        r.spent += (all.length - r.loaded.defs.length) * 120;
        r.loaded.defs = all;
      }
      if (s.leg === 1) {
        r.rev = 8;
        if (right) {
          const defs = search(inventory(m.tenant, 8), r.query);
          r.loaded = { tenant: m.tenant, rev: 8, defs };
          r.spent += defs.length * 120;
        }
      }
      if (s.leg === 2 && !right) r.poison = true;
      r.events.push(
        s.leg === 1
          ? 'Bell changed runtime to R8. Loaded catalog is R' + r.loaded.rev + '.'
          : s.leg === 0
            ? 'Visible definition cost now ' + r.spent + ' teaching tokens.'
            : right
              ? 'Confirmed the active market is ' + m.tenant + '.'
              : 'Cross-market transfer rejected.',
      );
      return null;
    }
    let result;
    const operation = 'rail-' + s.leg,
      lookupArgs =
        s.leg < 2
          ? { [(s.leg === 0 ? right : !right) ? 'id' : 'ticket']: m.ticket }
          : m.write
            ? { ticket: m.ticket, destination: 'Plum Gate' }
            : right
              ? {}
              : { extra: 'spare' };
    if (r.poison)
      result = {
        ok: false,
        executed: false,
        reason: 'Private inventory cannot cross market boundaries',
      };
    else if (r.spent > m.cap)
      result = {
        ok: false,
        executed: false,
        reason: 'Cart exceeded the manifest’s context budget',
      };
    else if (m.missing && right) {
      const absent = !inventory(m.tenant, r.rev).some((x) => x.name === m.tool),
        scoped = r.loaded.tenant === m.tenant && r.loaded.rev === r.rev && r.query === 'tea';
      result = {
        ok: absent && scoped,
        executed: false,
        reason:
          absent && scoped
            ? 'Confirmed absence against the current private inventory'
            : 'Check the requested shelf before reporting absence',
        ...(absent && scoped ? { result: 'Tea stall closed in ' + m.tenant } : {}),
      };
    } else
      result = invoke(
        {
          tenant: m.tenant,
          rev: r.rev,
          loaded: r.loaded,
          proposed: { name: m.tool, args: lookupArgs },
          permit:
            m.write && right
              ? { tenant: m.tenant, tool: m.tool, op: operation, args: lookupArgs }
              : null,
          op: operation,
        },
        s.store,
      );
    r.output = result;
    r.events.push(result.reason + (result.result ? ' · ' + result.result : '') + '.');
    const receipt = {
      leg: s.leg + 1,
      tenant: m.tenant,
      tool: m.tool,
      spent: r.spent,
      choices: [...r.choices],
      events: [...r.events],
      output: { ...result },
    };
    if (result.ok) {
      s.seals.push(receipt);
      s.cleared = true;
      s.won = s.leg === 2;
    } else s.hearts--;
    return receipt;
  }
  function progress(c, s, cmd) {
    if (cmd === 'launch') return launch(c, s);
    if (cmd === 0 || cmd === 1) return routeGate(c, s, cmd);
    if (cmd === 'rest') {
      if (s.hearts || s.won) throw Error('No repair needed');
      s.hearts = 3;
      s.repairs++;
      s.run = null;
      return;
    }
    if (cmd === 'retry') {
      if (!s.hearts || !s.run?.output || s.cleared) throw Error('Cannot retry');
      s.run = null;
      return;
    }
    if (cmd === 'next') {
      if (!s.cleared || s.won) throw Error('Route still open');
      s.leg++;
      s.run = null;
      s.cleared = false;
      return;
    }
    throw Error('Unknown command');
  }
  function replay(c, commands) {
    if (!Array.isArray(commands)) throw Error('Invalid dispatch ledger');
    const s = session(c);
    for (const cmd of commands) progress(c, s, cmd);
    return { schema: 'miko-bazaar-rail/v1', flag: flag(c), commands: [...commands], state: s };
  }
  return {
    names,
    info,
    tenants,
    schema,
    inventory,
    search,
    budget,
    shop,
    invoke,
    versions,
    protocol,
    listPage,
    listed,
    bell,
    skills,
    skillList,
    definitions,
    audit,
    defaultFlag,
    flag,
    readFlag,
    manifest,
    session,
    progress,
    replay,
  };
})();
if (typeof module !== 'undefined') module.exports = BazaarEngine;
