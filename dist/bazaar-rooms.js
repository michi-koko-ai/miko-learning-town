const BazaarRooms = (() => {
  const E = BazaarEngine,
    esc = MikoFlow.clean;
  const btn = (a, label, v = '', style = '') =>
    '<button type="button" data-a="' +
    a +
    '" data-v="' +
    esc(v) +
    '" class="' +
    style +
    '">' +
    esc(label) +
    '</button>';
  const table = (heads, body) =>
    '<div class="tablewrap"><table><thead><tr>' +
    heads.map((x) => '<th scope="col">' + esc(x) + '</th>').join('') +
    '</tr></thead><tbody>' +
    body.map((r) => '<tr>' + r.map((x) => '<td>' + esc(x) + '</td>').join('') + '</tr>').join('') +
    '</tbody></table></div>';
  const tape = (entries = []) =>
    entries.length
      ? '<ol class="tape-list">' + entries.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ol>'
      : '';
  const code = (obj) => '<pre>' + esc(JSON.stringify(obj, null, 2)) + '</pre>';
  const mark = (text, ok = true, win = false) => ({ text, ok, win });
  const signs = ['📦', '✉️', '🍵', '🫖', '☀️', '🌦️', '🏮', '🎐'];
  function storefront(defs, select = true) {
    return (
      '<div class="stalls">' +
      defs
        .map((d) => {
          const i = E.names.indexOf(d.name);
          return (
            '<div class="stall"><span class="awning"></span><i>' +
            signs[i] +
            '</i><b>' +
            d.name +
            '</b><small>' +
            esc(d.description) +
            '</small>' +
            (select ? btn('pick', 'Open schema', d.name) : '') +
            '</div>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function shutters(s) {
    const all = E.inventory(),
      defs = s.mode === 'eager' ? all : s.open || [];
    return (
      '<h2>Find the parcel stall</h2><p>Guest order · Locate P7. You have 330 teaching tokens. Tap a shop shutter to open its family, or compare the full market below.</p><div class="shopfront">' +
      ['parcel', 'tea', 'lantern']
        .map(
          (q) =>
            '<button type="button" data-a="shutter" data-v="' +
            q +
            '" class="shop-door ' +
            (s.mode === 'search' && s.q === q ? 'lift' : '') +
            '"><span>' +
            q +
            ' stall</span></button>',
        )
        .join('') +
      '</div><div class="actions">' +
      btn('layout', 'Open all eight', 'eager', s.mode === 'eager' ? 'selected' : '') +
      btn('layout', 'Use the search sign', 'search', s.mode === 'search' ? 'selected' : '') +
      '</div>' +
      (s.mode === 'search'
        ? '<form id="stall-search"><label>Search the market <input id="query" maxlength="80" placeholder="parcel" value="' +
          esc(s.q ?? 'parcel') +
          '"></label><button type="submit">Ring search bell</button></form>'
        : '') +
      '<div class="market-meter">' +
      (s.mode ? E.budget(defs, s.mode) : 0) +
      ' / 330 teaching tokens</div>' +
      storefront(defs) +
      (s.inspected
        ? '<div class="slip"><b>' +
          s.inspected +
          '</b>' +
          code(E.schema(s.inspected).inputSchema) +
          btn('locate', 'Send this tool P7', '', 'primary') +
          '</div>'
        : '')
    );
  }
  const hosts = ['Claude Code', 'Codex', 'Pi'];
  function fold(s) {
    const i = s.n || 0,
      h = hosts[i];
    const n = E.skillList(h);
    return (
      '<h2>Unfold a skill for ' +
      h +
      '</h2><p>Guest ' +
      (i + 1) +
      ' / 3 · ' +
      [
        'Find P7 without changing its destination. This local workspace also has a user-only closing recipe.',
        'Find the status of P8. The recipe points to a small parcel guide.',
        'Look up P7 in a Pi SDK session whose active tools currently contain only read.',
      ][i] +
      '</p><div class="recipe-row">' +
      n
        .map((k) =>
          btn(
            'recipe',
            k +
              ' · ' +
              (k === 'parcel-status-card' ? 'Explain one parcel’s status' : 'Style a tea menu'),
            k,
            s.recipe === k ? 'selected' : '',
          ),
        )
        .join(' ') +
      '</div>' +
      (i === 0
        ? '<p class="small">The sample close-bazaar card has disable-model-invocation: true. Claude Code keeps it off the model’s automatic menu.</p>'
        : '') +
      (s.recipe
        ? '<div class="paper"><b>' +
          s.recipe +
          ' / SKILL.md</b><p>' +
          (s.recipe === 'tea-menu-style'
            ? 'Format a tea menu with its blend and posted price.'
            : i === 0
              ? 'Read the parcel using parcel.track. In this fixture the local card pre-approves that read for this invoking turn. The tool must already be available.'
              : i === 1
                ? 'Read references/parcels.md for this workspace’s parcel identifier, then use the loaded tracking tool.'
                : 'Use the read tool to inspect this recipe. Look for parcel.track among the active session tools before proposing a call.') +
          '</p></div>'
        : '') +
      (i === 1 && s.recipe === 'parcel-status-card'
        ? btn('reference', 'Open references/parcels.md')
        : '') +
      (s.reference
        ? '<p class="slip">The parcel guide identifies P8 as the bakery’s delivery.</p>'
        : '') +
      (i === 2 && s.recipe === 'parcel-status-card'
        ? '<p>Active session tools · ' +
          (s.installed ? 'read, parcel.track' : 'read') +
          '</p>' +
          btn('dependency', 'Inspect the tool dependency') +
          (s.missing
            ? btn('install', 'Start the fixture session with parcel.track registered')
            : '')
        : '') +
      '<div class="actions">' +
      btn('skillrun', 'Try the parcel read', '', 'primary') +
      '</div>' +
      tape(s.log)
    );
  }
  const titles = {
    tool_search: 'Send model search',
    tool_reference: 'Return tool_reference',
    expand: 'Expand referenced schemas',
    call: 'Call parcel.track',
    declare: 'Declare scoped candidates',
    host_search: 'Run hosted search',
    loaded: 'Receive loaded subset',
    tool_search_call: 'Emit tool_search_call',
    app_search: 'Search in the application',
    tool_search_output: 'Return tool_search_output',
  };
  function theatre(s) {
    const flow = E.definitions[Object.keys(E.definitions)[s.n || 0]],
      step = s.step || 0;
    const cards = [...new Set([...flow.steps, 'app_search', 'tool_reference', 'loaded'])].sort();
    return (
      '<h2>Stage the ' +
      flow.title +
      ' exchange</h2><p>' +
      flow.about +
      '</p><p class="market-meter">Scene ' +
      ((s.n || 0) + 1) +
      ' / 3 · ' +
      step +
      ' / ' +
      flow.steps.length +
      ' messages dispatched · ' +
      (s.wire?.loaded?.length || 0) +
      ' schemas ready</p>' +
      (s.n === 2
        ? '<p>Client order · Coral guest, parcel P7</p><div class="actions">' +
          E.tenants
            .map((t) => btn('market', t + ' catalog', t, s.market === t ? 'selected' : ''))
            .join('') +
          '</div>'
        : '') +
      '<div class="actions">' +
      cards.map((k) => btn('scene', titles[k], k)).join('') +
      '</div>' +
      tape(s.events)
    );
  }
  function pages(s) {
    const rev = s.rev || 7,
      phase = s.phase || 'start';
    return (
      '<h2>Ferry the catalog across</h2><p>Mint ferry · server R' +
      rev +
      ' · MCP ' +
      E.protocol +
      '. A boat holds two stall cards.</p><div class="river"><span>⛩️</span><span class="boat">' +
      (phase === 'partial' ? '🛶 📜' : '🛶') +
      '</span><span>🏮</span></div><div class="market-meter">' +
      (s.collected || []).length +
      ' staged · ' +
      (s.committed?.tools?.length || 0) +
      ' committed' +
      (s.dirty ? ' · refresh required' : '') +
      '</div><div class="actions">' +
      btn('first', 'Land on page one') +
      btn('more', 'Return server cursor') +
      btn('guess', 'Guess a cursor') +
      btn('commit', 'Publish complete catalog') +
      btn('listen', s.listen ? 'Subscribed ✓' : 'Subscribe to list changes') +
      btn('bell', 'Ring the change bell') +
      '</div>' +
      (s.last
        ? '<details><summary>Read the last wire exchange</summary>' + code(s.last) + '</details>'
        : '') +
      (s.committed
        ? '<p class="slip">Committed parcel.track field · ' +
          s.committed.tools[0].inputSchema.required[0] +
          ' · R' +
          s.committed.rev +
          (s.dirty ? ' (stale)' : '') +
          '</p>'
        : '') +
      (s.cursor ? '<p class="slip">Server ticket · ' + esc(s.cursor) + '</p>' : '') +
      tape(s.events) +
      (s.compare
        ? '<p>Legacy MCP 2025-11-25 · the server advertised listChanged. Which event flow applies to this older session?</p>' +
          btn('legacy', 'Receive the session notification', 'session') +
          ' ' +
          btn('legacy', 'Require a 2026 subscription', 'stream')
        : '')
    );
  }
  function ledger(s) {
    const r = s.rev || 7,
      store = s.store || E.shop();
    return (
      '<h2>Dispatch P7 to Plum Gate</h2><p>The closing bell changes this classroom schema after the first proposal. Prove the edit happened once by retrying the same signed dispatch.</p>' +
      table(
        ['Ledger', 'Current contents'],
        [
          ['Runtime', 'Mint · R' + r + ' · P7 at ' + store.parcels.P7],
          [
            'Loaded schema',
            s.loaded
              ? 'Mint · R' + s.loaded.rev + ' · ' + s.loaded.defs.map((x) => x.name).join(', ')
              : 'Folded',
          ],
          ['Proposed arguments', s.proposal ? JSON.stringify(s.proposal.args) : 'No proposal'],
          ['Signed destination', s.permit ? s.permit.args.destination : 'No slip'],
          ['Effect receipts', store.receipts.length],
        ],
      ) +
      '<div class="actions">' +
      btn('load', 'Load current schema') +
      btn('draft', 'Propose with id', 'id') +
      btn('draft', 'Propose with ticket', 'ticket') +
      btn('sign', 'Sign for Plum Gate', 'Plum Gate') +
      btn('sign', 'Sign for Moon Stall', 'Moon Stall') +
      btn('deliver', 'Send dispatch', '', 'primary') +
      '</div>' +
      tape(s.events)
    );
  }
  function audit(s) {
    const a = E.audit(s.k || 1);
    return (
      '<section class="machine"><h3>Search-width lab</h3><p>Run six labeled shop queries. The toy caller chooses the first returned tool. Gold labels specify the guest’s intended tool.</p><div class="actions">' +
      [1, 2, 3]
        .map((k) =>
          btn(
            'width',
            'Return up to ' + k,
            k,
            a === null ? '' : (s.k || 1) === k ? 'selected' : '',
          ),
        )
        .join('') +
      '</div>' +
      table(
        ['Query', 'Target', 'Returned'],
        a.records.map((r) => [r.q, r.gold, r.hits.join(', ')]),
      ) +
      '<p class="slip">Gold tool visible ' +
      a.recalled +
      '/6 · top choice correct ' +
      a.selected +
      '/6 · mean ' +
      Math.round(a.meanCost) +
      ' toy tokens. Search recall and final selection can differ even on the same queries.</p></section>'
    );
  }
  function view(id, s) {
    if (s.finished)
      return (
        '<div class="gift"><h2>' +
        BazaarBook[id].reward +
        '</h2><p>' +
        esc(s.summary || 'This stall is open.') +
        '</p>' +
        btn('practice', 'Play this stop again') +
        '</div>' +
        (id === 'search' ? audit(s) : '')
      );
    return { signs: shutters, fold, search: theatre, pages, counter: ledger }[id](s);
  }
  function act(id, s, a, v) {
    if (a === 'practice') return { reset: true, text: 'A new guest arrives.' };
    if (a === 'width') {
      s.k = +v;
      return mark('Search width changed.');
    }
    if (s.finished) return mark('This stop is complete.');
    function done(text) {
      s.finished = true;
      s.summary = text;
      return mark(text, true, true);
    }
    function log(line) {
      s.events = [...(s.events || []), line];
      return mark(line);
    }
    if (id === 'signs') {
      if (a === 'shutter') {
        s.mode = 'search';
        s.q = v;
        s.open = E.search(E.inventory(), v);
        s.inspected = null;
        return mark('The ' + v + ' shutter opens. ' + s.open.length + ' definitions are visible.');
      }
      if (a === 'layout') {
        s.mode = v;
        s.open = [];
        s.inspected = null;
        return mark(
          v === 'eager'
            ? 'All eight schemas opened. Check the budget.'
            : 'The family sign and search tool cost 90 tokens.',
        );
      }
      if (a === 'query') {
        s.q = String(v).slice(0, 80);
        s.open = E.search(E.inventory(), s.q);
        s.inspected = null;
        return mark(s.open.length + ' matching definitions loaded.');
      }
      if (a === 'pick') {
        s.inspected = v;
        return mark('Opened ' + v + ' and its argument schema.');
      }
      if (a === 'locate') {
        const defs = s.mode === 'eager' ? E.inventory() : s.open || [];
        if (E.budget(defs, s.mode) > 330)
          return mark('All eight definitions exceed this cart’s 330-token budget.', false);
        if (s.inspected !== 'parcel.track')
          return mark(
            'The guest wants a read-only parcel location. Compare the visible functions.',
            false,
          );
        const result = E.invoke(
          {
            tenant: 'Mint',
            rev: 7,
            loaded: { tenant: 'Mint', rev: 7, defs },
            proposed: { name: s.inspected, args: { id: 'P7' } },
          },
          E.shop(),
        );
        return result.ok
          ? done(result.result + '. Your context used ' + E.budget(defs, s.mode) + ' toy tokens.')
          : mark(result.reason, false);
      }
    }
    if (id === 'fold') {
      const i = s.n || 0;
      if (a === 'recipe') {
        s.recipe = v;
        return mark('Read ' + v + '/SKILL.md.');
      }
      if (a === 'reference') {
        s.reference = true;
        return mark('Only the referenced parcel guide was opened.');
      }
      if (a === 'dependency') {
        s.missing = true;
        return mark(
          s.installed
            ? 'The active session now contains the dependency.'
            : 'The recipe is readable, but parcel.track is absent from the active tool set.',
        );
      }
      if (a === 'install') {
        s.installed = true;
        return mark('The new toy session registers parcel.track as an active tool.');
      }
      if (a === 'skillrun') {
        if (s.recipe !== 'parcel-status-card')
          return mark('Choose a skill whose description fits a parcel status request.', false);
        if (i === 1 && !s.reference)
          return mark('Read the workspace reference named in the recipe.', false);
        if (i === 2 && !s.installed)
          return mark(
            'Reading a skill does not install its missing tool. Inspect the dependency.',
            false,
          );
        const result = E.invoke(
          {
            tenant: 'Mint',
            rev: 7,
            loaded: { tenant: 'Mint', rev: 7, defs: [E.schema('parcel.track')] },
            proposed: { name: 'parcel.track', args: { id: i === 1 ? 'P8' : 'P7' } },
          },
          E.shop(),
        );
        s.log = [...(s.log || []), hosts[i] + ' · ' + result.result];
        s.n = i + 1;
        s.recipe = null;
        s.reference = false;
        s.missing = false;
        if (s.n === 3)
          return done('Three hosts read their recipes and obtained a real local parcel result.');
        return mark(result.result + '. A new keeper is at the door.');
      }
    }
    if (id === 'search' && a === 'market') {
      s.market = v;
      return mark(v + ' catalog selected for this search.');
    }
    if (id === 'search' && a === 'scene') {
      const n = s.n || 0,
        flow = E.definitions[Object.keys(E.definitions)[n]],
        step = s.step || 0;
      if (v !== flow.steps[step])
        return mark(
          'That event does not follow the current ' +
            flow.title +
            ' exchange. Consult the diagram or the scene description.',
          false,
        );
      const market = n === 2 ? 'Coral' : 'Mint',
        w = (s.wire ||= { declared: [], matches: [], refs: [], loaded: [] });
      let detail;
      if (v === 'tool_search' || v === 'declare') {
        w.declared = E.inventory(market);
        detail = w.declared.length + ' scoped candidates declared';
        if (v === 'tool_search') {
          w.matches = E.search(w.declared, 'parcel');
          detail += '; search requested for parcel';
        }
      } else if (v === 'tool_reference') {
        w.refs = w.matches.map((d) => d.name);
        detail = 'tool_reference → ' + w.refs.join(', ');
      } else if (v === 'expand') {
        w.loaded = w.declared.filter((d) => w.refs.includes(d.name));
        detail = 'Expanded ' + w.loaded.length + ' referenced schemas';
      } else if (v === 'host_search') {
        w.matches = E.search(w.declared, 'parcel');
        detail = 'Hosted service searched the declared inventory';
      } else if (v === 'loaded') {
        w.loaded = [...w.matches];
        detail = 'Loaded subset → ' + w.loaded.map((d) => d.name).join(', ');
      } else if (v === 'tool_search_call') {
        w.query = 'parcel';
        detail = 'tool_search_call requested parcel for Coral';
      } else if (v === 'app_search') {
        if (s.market !== market)
          return mark(
            'This guest is from Coral. Choose its catalog before the application searches.',
            false,
          );
        w.matches = E.search(E.inventory(market), w.query);
        detail = 'Application searched only Coral’s inventory';
      } else if (v === 'tool_search_output') {
        w.loaded = [...w.matches];
        detail = 'App returned ' + w.loaded.length + ' scoped definitions';
      } else {
        const res = E.invoke(
          {
            tenant: market,
            rev: 7,
            loaded: { tenant: market, rev: 7, defs: w.loaded },
            proposed: { name: 'parcel.track', args: { id: 'P7' } },
          },
          E.shop(),
        );
        if (!res.ok) return mark(res.reason, false);
        detail = res.result;
      }
      s.events = [...(s.events || []), flow.title + ' · ' + detail];
      s.step = step + 1;
      if (s.step === flow.steps.length) {
        s.step = 0;
        s.n = n + 1;
        s.wire = null;
        if (s.n === 3)
          return done(
            'All three discovery exchanges reached a verified parcel lookup. Explore the six-query search-width lab below.',
          );
      }
      return mark(detail + '.');
    }
    if (id === 'pages') {
      const rev = s.rev || 7;
      if (a === 'listen') {
        s.listen = true;
        return log('Opened subscriptions/listen with toolsListChanged enabled.');
      }
      if (a === 'bell') {
        if (rev === 8) return mark('The market is already on R8.', false);
        if (s.committed?.rev !== 7)
          return mark('Finish the R7 snapshot before calling the change demonstration.', false);
        const notification = E.bell(E.protocol, true, !!s.listen);
        if (!notification)
          return mark(
            'The modern client has no subscribed stream. Set up the listener first.',
            false,
          );
        s.last = notification;
        s.rev = 8;
        s.dirty = true;
        s.collected = [];
        s.phase = 'start';
        s.cursor = null;
        return log('list_changed arrived without definitions. The R7 snapshot is marked stale.');
      }
      if (a === 'first' || a === 'guess' || a === 'more') {
        if (a === 'more' && !s.cursor)
          return mark('There is no continuation ticket. Start on page one.', false);
        const token = a === 'first' ? null : a === 'guess' ? 'page-2' : s.cursor,
          wire = E.listPage('Mint', rev, token, (s.seq || 0) + 1);
        s.seq = wire.request.id;
        s.last = wire;
        if (wire.response.error)
          return mark(wire.response.error.message + '. Use the exact server ticket.', false);
        const res = wire.response.result;
        s.collected = [...(a === 'first' ? [] : s.collected), ...res.tools];
        s.cursor = res.nextCursor || null;
        s.phase = s.cursor ? 'partial' : 'ready';
        return log(
          'R' +
            rev +
            ' returned ' +
            res.tools.map((d) => d.name).join(', ') +
            (s.cursor ? ' with a continuation.' : ' and no nextCursor.'),
        );
      }
      if (a === 'commit') {
        if (s.phase !== 'ready')
          return mark(
            'A partial or unopened catalog cannot be published. Bring both pages home.',
            false,
          );
        const previous = s.committed?.tools || [];
        if (previous.length && s.committed.rev !== rev) {
          const old = new Map(previous.map((d) => [d.name, d])),
            fresh = new Map(s.collected.map((d) => [d.name, d]));
          const added = s.collected.filter((d) => !old.has(d.name)).map((d) => d.name),
            retired = previous.filter((d) => !fresh.has(d.name)).map((d) => d.name);
          const changed = s.collected
            .filter(
              (d) =>
                old.has(d.name) &&
                JSON.stringify(old.get(d.name).inputSchema) !== JSON.stringify(d.inputSchema),
            )
            .map((d) => d.name);
          s.events.push(
            'Opened ' +
              added.join(', ') +
              ' · retired ' +
              retired.join(', ') +
              ' · changed ' +
              changed.join(', ') +
              '.',
          );
        }
        s.committed = { tenant: 'Mint', rev, tools: [...s.collected] };
        s.dirty = false;
        s.phase = 'committed';
        s.compare = rev === 8;
        return log(
          'Published four scoped R' +
            rev +
            ' schemas together. ' +
            (rev === 7
              ? 'Subscribe and ring the change bell.'
              : 'Compare the legacy delivery next.'),
        );
      }
      if (a === 'legacy') {
        if (v !== 'session')
          return mark('The older session notification follows capability negotiation.', false);
        return done(
          'Both complete revisions are reconciled. The subscribed modern stream and the legacy session deliver their changes differently.',
        );
      }
    }
    if (id === 'counter') {
      s.store ||= E.shop();
      s.rev ||= 7;
      if (a === 'load') {
        s.loaded = {
          tenant: 'Mint',
          rev: s.rev,
          defs: E.search(E.inventory('Mint', s.rev), 'parcel'),
        };
        return log('Loaded Mint’s R' + s.rev + ' parcel schemas.');
      }
      if (a === 'draft') {
        if (!s.loaded) return mark('Open a current schema before drafting the call.', false);
        s.proposal = { name: 'parcel.redirect', args: { [v]: 'P7', destination: 'Plum Gate' } };
        if (s.rev === 7 && s.loaded) {
          s.rev = 8;
          return log('Closing bell! Runtime is R8; the prepared schema is still R7.');
        }
        return log('Drafted ' + JSON.stringify(s.proposal.args) + '.');
      }
      if (a === 'sign') {
        if (!s.proposal) return mark('Draft a proposed change before signing.', false);
        s.permit = {
          tenant: 'Mint',
          tool: 'parcel.redirect',
          op: 'desk-7',
          args: { ...s.proposal.args, destination: v },
        };
        return log('Signed exactly ' + JSON.stringify(s.permit.args) + '.');
      }
      if (a === 'deliver') {
        if (!s.proposal) return mark('A tool proposal is missing.', false);
        const r = E.invoke(
          {
            tenant: 'Mint',
            rev: s.rev,
            loaded: s.loaded,
            proposed: s.proposal,
            permit: s.permit,
            op: 'desk-7',
          },
          s.store,
        );
        s.events = [...(s.events || []), r.reason + (r.result ? ' · ' + r.result : '')];
        if (!r.ok) return mark(r.reason + '. No dispatch effect.', false);
        if (!r.executed)
          return done(
            r.result + '. The retry returned the same receipt; exactly one redirect was applied.',
          );
        return mark(r.result + '. Retry that signed operation to inspect its receipt.');
      }
    }
    return mark('Choose an action in the active room.', false);
  }
  return { btn, table, code, tape, view, act, audit };
})();
