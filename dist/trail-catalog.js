const TownTrail = (() => {
  const ranks = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
  function collect(quests) {
    const entries = [];
    const raw = (k) => {
      try {
        return JSON.parse(localStorage.getItem(k));
      } catch {
        return null;
      }
    };
    const has = (xs, k) => Array.isArray(xs) && xs.includes(k);
    const add = (title, topic, area, level, tags, url, done) =>
      entries.push({ title, topic, area, level, tags, url, done });
    add('注意力灯塔 · Attention', '位置编码、QKV、单头与多头、自注意力、交叉注意力及 KV Cache', '推理岛', 0,
      ['Serving'], 'attention.html', () => {
        const passed = raw('miko.lamp.attention.v1');
        return Array.isArray(passed) && Array.from({length:13}, (_,i) => i+1).every(i => passed.includes(i));
      });
    const district = ['Foundations', 'Harnesses', 'Memory', 'Harnesses', 'Evaluation', 'Serving'];
    quests.forEach((q) =>
      add(
        q.title,
        q.concept,
        'Island quests',
        [0, 0, 1, 1, 2, 3][q.district],
        [district[q.district]],
        'index.html#play/' + q.id,
        () => has(raw('miko.learning-town.v1')?.done, q.id),
      ),
    );
    add(
      'Lantern Festival',
      'Run a busy inference queue and recover a booking.',
      'Island quests',
      3,
      ['Serving', 'Evaluation'],
      'index.html#play/festival',
      () => has(raw('miko.learning-town.v1')?.done, 'festival'),
    );
    HarborMissions.forEach((m) =>
      add(
        m.title,
        m.topic,
        'Harbor Dispatch',
        ranks.indexOf(m.rank),
        ['Harnesses'],
        'harbor.html#sail/' + m.id,
        () => has(raw('miko.harbor.passport.v1')?.stamps, m.id),
      ),
    );
    for (const [id, p] of Object.entries(Playhouse.rooms)) {
      const i = Playhouse.order.indexOf(id);
      add(
        p.title,
        p.topic,
        'Plaza playrooms',
        i,
        [['Foundations', 'Memory', 'Harnesses'][i]],
        'playhouse.html#' + id,
        () => Number(raw('miko-playhouse-v1')?.counts?.[id]) > 0,
      );
    }
    add('Moonclock Mail Train', 'Measure arrivals, queue delay and coordinated omission.',
      'Moonlight Midway', 2, ['Serving', 'Evaluation'], 'midway.html#moonclock',
      () => raw('miko-moonclock-v1/watch') === true);
    Object.entries(MidwayBooks.booths).forEach(([id, b]) =>
      b.lessons.forEach((l, i) => {
        const k = id + '/' + (i + 1),
          base = { pond: 0, theater: 0, bells: 1, rail: 1 }[id];
        add(
          l.title,
          b.topic + ' · ' + l.goal,
          'Moonlight Midway',
          Math.min(3, base + i),
          [{ pond: 'Memory', theater: 'Harnesses', bells: 'Evaluation', rail: 'Serving' }[id]],
          'midway.html#' + k,
          () => has(raw('miko-midway-1')?.tickets, k),
        );
      }),
    );
    Object.entries(DreamBook.rooms).forEach(([id, b]) =>
      b.lessons.forEach((l, i) => {
        const k = id + '/' + (i + 1);
        add(
          l.name,
          b.topic + ' · ' + l.goal,
          'Moonseed Conservatory',
          Math.min(3, (id === 'loom' ? 1 : 2) + i),
          id === 'suitcase' ? ['Memory', 'Harnesses'] : ['Memory'],
          'dream.html#' + k,
          () => raw('miko-conservatory-1/done/' + k) === true,
        );
      }),
    );
    SignalBook.slips.forEach((m) =>
      add(
        m.title,
        m.topic,
        'Canal Signal House',
        ranks.indexOf(m.level),
        ['Protocols', 'Harnesses'],
        'signal.html#' + m.id,
        () => raw('miko-signal-1/' + m.id + '/badge') === true,
      ),
    );
    for (const [id, trial] of Object.entries(TrialBook)) {
      add(
        trial.name,
        trial.topic + ' · ' + trial.goal,
        'Lantern Trials',
        ranks.indexOf(trial.rank),
        id === 'verify' ? ['Planning', 'Evaluation'] : ['Planning'],
        'trials.html#' + id + '/1',
        () => raw('miko-lantern-trials-1/seal/' + id) === true,
      );
    }
    for (const [id, bench] of Object.entries(MakerBook)) {
      add(
        bench.title,
        bench.topic,
        'Cat Circuit Workshop',
        ranks.indexOf(bench.rank),
        ['Harnesses'],
        'maker.html#' + id,
        () => raw('miko-maker-v1/seal/' + id) === true,
      );
    }
    for (const [id, shift] of Object.entries(StackBook)) {
      const cases = { find: StackCases, fuse: StackRibbons, judge: StackJudgments }[id];
      cases.forEach((c, i) => {
        const key = id + '/' + (i + 1);
        add(
          c.name,
          shift.topic + ' · ' + shift.name,
          'The Hidden Stacks',
          ranks.indexOf(shift.rank),
          id === 'judge' ? ['Memory', 'Evaluation'] : ['Memory'],
          'stacks.html#' + key,
          () => raw('miko-stacks-v1/done/' + key) === true,
        );
      });
    }
    for (const [id, outing] of Object.entries(OrchardBook)) {
      add(
        outing.name,
        outing.topic,
        'Swarm Orchard',
        ranks.indexOf(outing.rank),
        id === 'board' ? ['Harnesses', 'Evaluation'] : ['Harnesses'],
        'orchard.html#' + id,
        () => raw('miko-orchard-v1/badge/' + id) === true,
      );
    }
    for (const [id, shift] of Object.entries(OvenBook)) {
      add(
        shift.name,
        shift.topic,
        'Speculation Oven',
        ranks.indexOf(shift.rank),
        ['Serving'],
        'oven.html#' + id,
        () => raw('miko-oven-v1/badge/' + id) === true,
      );
    }
    for (const [id, desk] of Object.entries(ArchiveBook)) {
      add(
        desk.name,
        desk.topic,
        'Lantern Archive',
        ranks.indexOf(desk.rank),
        ['Memory', 'Evaluation'],
        'archive.html#' + id,
        () => raw('miko-archive-v1/badge/' + id) === true,
      );
    }
    for (const [id, desk] of Object.entries(TicketBook)) {
      add(
        desk.name,
        desk.topic,
        'Firefly Ticket Office',
        ranks.indexOf(desk.rank),
        ['Evaluation', 'Harnesses'],
        'ticket.html#' + id,
        () => raw('miko-ticket-v1/badge/' + id) === true,
      );
    }
    for (const [id, desk] of Object.entries(CostumeBook)) {
      add(
        desk.name,
        desk.topic,
        'Costume Workshop',
        ranks.indexOf(desk.rank),
        ['Harnesses'],
        'costume.html#' + id,
        () => raw('miko-costume-v1/badge/' + id) === true,
      );
    }

    for (const [id, lesson] of Object.entries(TramBook.games)) {
      add(
        lesson.name,
        lesson.topic,
        'Catmint Tram',
        ranks.indexOf(lesson.rank),
        ['Serving', 'Evaluation'],
        'tram.html#' + id,
        () => raw('miko-tram-v1/badge/' + id) === true,
      );
    }
    for (const [id, lesson] of Object.entries(TraceBook)) {
      add(
        lesson.name,
        lesson.topic,
        'Firefly Trace Observatory',
        ranks.indexOf(lesson.rank),
        ['Evaluation', 'Harnesses'],
        'observatory.html#' + id,
        () => raw('miko-trace-v1/badge/' + id) === true,
      );
    }
    for (const [id, desk] of Object.entries(CafeBook)) {
      add(
        desk.name,
        desk.topic,
        'Mochi Cache Café',
        ranks.indexOf(desk.rank),
        ['Serving'],
        'cafe.html#' + id,
        () => raw('miko-cafe-v1/badge/' + id) === true,
      );
    }
    for (const [id, booth] of Object.entries(CinemaBook)) {
      add(
        booth.name,
        booth.topic,
        'Rewind Ribbon Cinema',
        ranks.indexOf(booth.rank),
        ['Harnesses', 'Memory'],
        'cinema.html#' + id,
        () => raw('miko-cinema-v1/badge/' + id) === true,
      );
    }
    for (const [id, station] of Object.entries(JellyBook)) {
      add(station.name, station.topic, 'Jelly Key Factory', ranks.indexOf(station.rank),
        ['Harnesses', 'Serving'], 'jelly.html#' + id,
        () => raw('miko-jelly-v1/badge/' + id) === true);
    }
    for (const [id, outing] of Object.entries(PicnicBook)) {
      add(outing.name, outing.topic, 'Lantern Picnic', ranks.indexOf(outing.rank),
        id === 'bell' ? ['Memory', 'Planning'] : ['Memory', 'Harnesses'], 'picnic.html#' + id,
        () => raw('miko-picnic-v1/badge/' + id) === true);
    }
    for (const [id, shift] of Object.entries(RadioBook)) {
      add(shift.name, shift.topic, 'Purrwave Radio', ranks.indexOf(shift.rank),
        ['Harnesses', 'Serving'], 'radio.html#' + id,
        () => raw('miko-radio-v1/badge/' + id) === true);
    }
    for (const [id, bed] of Object.entries(RewardBook)) {
      add(bed.name, bed.topic, 'Reward Garden', ranks.indexOf(bed.rank),
        ['Evaluation', 'Harnesses'], 'reward.html#' + id,
        () => raw('miko-reward-v1/badge/' + id) === true);
    }
    for (const [id, room] of Object.entries(LighthouseBook)) {
      add(room.name, room.topic, 'Long Scroll Lighthouse', ranks.indexOf(room.rank),
        ['Memory', 'Evaluation'], 'lighthouse.html#' + id,
        () => raw('miko-light-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(PuppetBook)) {
      add(room.name, room.topic, 'Pawprint Puppet Arcade', ranks.indexOf(room.rank),
        ['Harnesses', 'Evaluation'], 'puppet.html#' + id,
        () => raw('miko-puppet-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(MillBook)) {
      add(room.name, room.topic, 'Mosaic Mill', ranks.indexOf(room.rank),
        ['Serving', 'Foundations'], 'mill.html#' + id,
        () => raw('miko-mill-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(PrismBook)) {
      add(room.name, room.topic, 'Prism Glassworks', ranks.indexOf(room.rank),
        ['Serving', 'Evaluation'], 'prism.html#' + id,
        () => raw('miko-prism-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(FlightBook)) {
      add(room.name, room.topic, 'Firefly Flight School', ranks.indexOf(room.rank),
        ['Harnesses', 'Evaluation'], 'flight.html#' + id,
        () => raw('miko-flight-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(NewsBook)) {
      add(room.name, room.topic, 'Moonbeam Newsroom', ranks.indexOf(room.rank),
        ['Harnesses', 'Foundations'], 'newsroom.html#' + id,
        () => raw('miko-news-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(ClueBook)) {
      add(room.name, room.topic, 'Catacomb of Lost Clues', ranks.indexOf(room.rank),
        ['Memory', 'Evaluation'], 'catacomb.html#' + id,
        () => raw('miko-clue-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(PortBook)) {
      add(room.name, room.topic, 'Cloudberry Balloon Port', ranks.indexOf(room.rank),
        ['Serving', 'Foundations'], 'port.html#' + id,
        () => raw('miko-port-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(LanternBook)) {
      add(room.name, room.topic, 'Lucky Lantern Arcade', ranks.indexOf(room.rank),
        ['Evaluation', 'Harnesses'], 'lantern.html#' + id,
        () => raw('miko-lantern-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(BazaarBook)) {
      add(room.name, room.topic, 'Tanuki Tool Bazaar', ranks.indexOf(room.rank),
        ['Harnesses', 'Foundations'], 'bazaar.html#' + id,
        () => raw('miko-bazaar-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(OnsenBook)) {
      add(room.name, room.topic, 'Patchwork Onsen', ranks.indexOf(room.rank),
        ['Harnesses', 'Evaluation'], 'onsen.html#' + id,
        () => raw('miko-onsen-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(PostBook)) {
      add(room.name, room.topic, 'Twin Moon Post Office', ranks.indexOf(room.rank),
        ['Memory', 'Protocols'], 'post.html#' + id,
        () => raw('miko-post-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(DomeBook)) {
      add(room.name, room.topic, 'Starbell Telescope Dome', ranks.indexOf(room.rank),
        ['Planning', 'Evaluation'], 'dome.html#' + id,
        () => raw('miko-dome-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(BentoBook)) {
      add(room.name, room.topic, 'Sakura Bento Conveyor', ranks.indexOf(room.rank),
        ['Serving', 'Harnesses'], 'bento.html#' + id,
        () => raw('miko-bento-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(VectorBook)) {
      add(room.name, room.topic, 'Firefly Vector Terraces', ranks.indexOf(room.rank),
        ['Memory', 'Evaluation'], 'vector.html#' + id,
        () => raw('miko-vector-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(KiteBook)) {
      add(room.name, room.topic, 'Kitsune Kite Derby', ranks.indexOf(room.rank),
        ['Harnesses', 'Evaluation'], 'kite.html#' + id,
        () => raw('miko-kite-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(KoiBook)) {
      add(room.name, room.topic, 'Kintsugi Koi Dungeon', ranks.indexOf(room.rank),
        ['Harnesses', 'Protocols'], 'koi.html#' + id,
        () => raw('miko-koi-v1/stamp/' + id) === true);
    }
    for (const [id, room] of Object.entries(LakeBook)) {
      add(room.name, room.topic, 'Mirror Koi Lake', ranks.indexOf(room.rank),
        ['Harnesses', 'Protocols'], 'lake.html#' + id,
        () => raw('miko-lake-v1/stamp/' + id) === true);
    }
    add('Michi’s First Agent School','Model, harness, tools, runtime and the agent loop','First Agent School',0,
      ['Foundations','Harnesses'],'school.html#first-agent',()=>raw('miko-agent-school-v1/graduated')===true);
    add('Tanuki Patch Forge', 'Budget candidate generation and verify a coding-agent patch', 'Tanuki Patch Forge', 3,
      ['Harnesses', 'Evaluation'], 'forge.html#gate', () => raw('miko-forge-v1/stamp/gate') === true);
    add('Koko’s Token Teahouse', 'Next-token prediction, training examples and live tool observations', 'Token Teahouse', 0,
      ['Foundations', 'Harnesses'], 'teahouse.html#counter', () => raw('miko-tea-v1/stamp/counter') === true);
    add('Origami Ferry', 'Chat templates, control tokens and reply boundaries', 'Origami Ferry', 1,
      ['Harnesses', 'Serving'], 'origami.html#pier', () => raw('miko-origami-v1/stamp/pier') === true);
    add('Plum Bell Clocktower', 'Worker leases, fencing tokens and idempotent tool effects', 'Plum Bell Clocktower', 2,
      ['Harnesses', 'Serving'], 'clocktower.html#bell', () => raw('miko-clocktower-v1/stamp/bell') === true);
    add('Hanami Picnic Cart', 'Compensating partially completed tool actions', 'Hanami Picnic Cart', 2,
      ['Harnesses', 'Planning'], 'hanami.html#cart', () => raw('miko-hanami-v1/stamp/cart') === true);
    add('Rain Bell Dojo', 'Learn a policy from examples and run it in an agent loop', 'Rain Bell Dojo', 0,
      ['Foundations', 'Harnesses'], 'dojo.html#mat', () => raw('miko-rain-dojo-v1/stamp/mat') === true);
    add('Orchard Lantern Trio', 'Parallel worker failures, sibling cancellation and partial results', 'Orchard Lantern Trio', 2,
      ['Harnesses', 'Planning'], 'trio.html#stage', () => raw('miko-orchard-trio-v1/stamp/stage') === true);
    add('Inkcap Spellbook Dungeon', 'Toolformer-style training-example filtering with measured token losses', 'Inkcap Spellbook Dungeon', 3,
      ['Harnesses', 'Evaluation'], 'ink.html#book', () => raw('miko-ink-dungeon-v1/stamp/book') === true);
    add('Forget-Me-Not Paper Shrine', 'Scoped forgetting, summary provenance and delayed memory writes', 'Forget-Me-Not Paper Shrine', 2,
      ['Memory', 'Harnesses'], 'shrine.html#shrine', () => raw('miko-shrine-v1/stamp/shrine') === true);
    add('Kagaribi Lantern Steps', 'Beam search, guided planning and verified dispatch', 'Kagaribi Lantern Steps', 1,
      ['Planning', 'Evaluation'], 'kagaribi.html#steps', () => raw('miko-kagaribi-v1/stamp/steps') === true);
    add('Kasuri Loom House', 'Low-rank model adaptation and shared adapter serving', 'Kasuri Loom House', 3,
      ['Serving', 'Evaluation'], 'kasuri.html#loom', () => raw('miko-kasuri-v1/stamp/loom') === true);
    add('Tebukuro Mitten Station', 'Model arguments, run context and tool observations', 'Tebukuro Mitten Station', 0,
      ['Foundations','Harnesses'], 'tebukuro.html#parlor', () => ['mittens','seal'].every(k => raw('miko.tebukuro.' + k) === true));
    add('Tebukuro Last Train', 'Per-order context and interleaved agent runs', 'Tebukuro Mitten Station', 3,
      ['Harnesses','Serving'], 'tebukuro.html#rush', () => ['clock','snow'].every(k => raw('miko.tebukuro.' + k) === true));
    add('Azukari Ribbon Hall', 'State scope, guest identity and session durability', 'Azukari Ribbon Hall', 0,
      ['Foundations','Memory'], 'azukari.html#hall', () => ['guest-rosette','bell-charm'].every(k => raw('miko.azukari.' + k) === true));
    add('Ribbon Hall Night Ledger', 'Prompt selection, indexed memory and thread checkpoints', 'Azukari Ribbon Hall', 2,
      ['Memory','Harnesses'], 'azukari.html#memory', () => ['moon-ribbon','plum-seal'].every(k => raw('miko.azukari.' + k) === true));
    add('Mawari Lantern Carousel', 'Ordered context, tool receipts and relative position', 'Mawari Lantern Carousel', 0,
      ['Foundations','Harnesses'], 'mawari.html#ride', () => ['ribbon','feather','bun','blue'].every(k => raw('miko.mawari.' + k) === true));
    add('Carousel Cache Workshop', 'Shared token prefixes, cache trimming and explicit checkpoints', 'Mawari Lantern Carousel', 3,
      ['Serving','Harnesses'], 'mawari.html#studio', () => ['ferry','checkpoint','cache-0','cache-1','cache-2'].every(k => raw('miko.mawari.' + k) === true));
    add('Suimon Firefly Locks', 'Attention, live observations and causal context', 'Suimon Firefly Locks', 0,
      ['Foundations','Serving'], 'suimon.html#locks', () => [0,1,2].every(i => raw('miko.suimon.terrace.' + i) === true));
    add('Firefly Model Observatory', 'Grouped-query attention, KV storage and suffix masks', 'Suimon Firefly Locks', 3,
      ['Serving','Evaluation'], 'suimon.html#observatory', () => raw('miko.suimon.lens') === true);
    add('Fude Festival Print House', 'Read the saved file or the open editor draft', 'Fude Festival Print House', 0,
      ['Foundations','Harnesses'], 'fude.html#press-house', () => ['collector','painter','visitor','moth','twins'].every(id => raw('miko.fude.seal.' + id) === true));
    add('Festival Editor Workshop', 'ACP request and response matching and editor-aware reads', 'Fude Festival Print House', 3,
      ['Harnesses','Evaluation'], 'fude.html#bench', () => raw('miko.fude.editor-pin') === true && ['open draft','saved edition','no editor read','after saving','editor changed'].every(name => raw('miko.fude.envelope.' + name) === true));
    add('Hajimari Lantern School', 'Build and check a model-to-tool loop', 'Hajimari Lantern School', 0,
      ['Foundations','Harnesses'], 'hajimari.html#school', () => raw('miko.hajimari.v1.floor3') === true);
    add('Moon Moth Model Studio', 'Tool-call framing, real model turns and claim verification', 'Hajimari Lantern School', 3,
      ['Harnesses','Evaluation'], 'hajimari.html#studio', () => ['ink','call','price','pin'].every(k=>raw('miko.hajimari.v1.' + k) === true));
    add('Ensoku Picnic Pass', 'Plan a trip under hard limits and rank feasible outings', 'Ensoku Picnic Pass', 0,
      ['Foundations','Planning'], 'ensoku.html#platform', () => ['picnic','express','bell'].every(id => raw('miko.ensoku.v1.' + id) === true));
    add('Tanuki Inspector’s Desk', 'Search coverage, feasibility and optimality', 'Ensoku Picnic Pass', 3,
      ['Planning','Evaluation'], 'ensoku.html#office', () => ['gap','hidden','proof'].every(id => raw('miko.ensoku.v1.' + id) === true));
    add('Sugoroku Delivery Courtyard', 'Goal-conditioned learning from recorded deliveries', 'Sugoroku Delivery Courtyard', 1,
      ['Planning','Memory'], 'sugoroku.html#yard', () => ['ink','bridge','apprentice'].every(id => raw('miko.sugoroku.v1.' + id) === true));
    add('Frog Postmaster’s Courier Dojo', 'Hindsight replay, matched training budgets and per-route evaluation', 'Sugoroku Delivery Courtyard', 3,
      ['Evaluation','Planning'], 'sugoroku.html#dojo', () => ['bakery','station'].every(id => raw('miko.sugoroku.v1.' + id) === true));
    add('Suzunari Bell Bakery', 'Successful zero counts, tool errors and bounded repairs', 'Suzunari Bell Bakery', 0,
      ['Foundations','Harnesses'], 'suzunari.html#counter', () => ['willow','rain','peach','paper','cedar','moth'].every(id => raw('miko.suzunari.v1.' + id) === true));
    add('The Night Baker’s Harness Workshop', 'Model-visible tool errors and host exceptions', 'Suzunari Bell Bakery', 2,
      ['Harnesses','Evaluation'], 'suzunari.html#workshop', () => ['smith','operator','clerk'].every(id => raw('miko.suzunari.v1.' + id) === true));
    add('Sunadokei Hourglass Dungeon', 'Human task duration, run weights and reliability targets', 'Sunadokei Hourglass Dungeon', 1,
      ['Evaluation'], 'sunadokei.html#keep', () => ['two-clocks','sample','weights','horizon'].every(id => raw('miko.sunadokei.v1.' + id) === true));
    add('Moonclock Curve Observatory', 'Task horizons, fitted probabilities and review policy', 'Sunadokei Hourglass Dungeon', 3,
      ['Evaluation','Serving'], 'sunadokei.html#observatory', () => [0,1,2].every(id => raw('miko.sunadokei.review.v1.' + id) === true));
    add('The Flour Sprite’s Three Receipts', 'Trace an observation through a tool, runtime and reply', 'Bakery Lane', 0,
      ['Foundations', 'Evaluation'], 'breakfast-order.html#crumb-case', () => raw('miko.flourSprite.v1.plum-bell') === 'source' && raw('miko.flourSprite.v1.rice-bell') === 'case' && raw('miko.flourSprite.v1.cream-bell') === 'reply');
    add('Yume Night Station', 'Sleep-time compute, reusable context and stale notes', 'Yume Night Station', 1,
      ['Memory', 'Serving'], 'yume.html#station', () => raw('miko.yume.v1.complete') === true);
    add('Kakehashi Ticket Bridge', 'Tool identity and durable recovery across model providers', 'Kakehashi Ticket Bridge', 1,
      ['Harnesses', 'Memory'], 'kakehashi.html#pair', () => ['pair-messages', 'pair-responses', 'ledger-issued', 'ledger-unissued', 'stamp-vision', 'stamp-textOnly'].every(key => raw('miko.kakehashi.v1.' + key) === 'earned'));
    add('Irodori Card Press', 'Two-stage retrieval and search budgets', 'Bakery Lane', 0,
      ['Foundations', 'Serving'], 'irodori.html#orders', () => raw('miko-irodori-complete-v1') === true);
    add('Ehon Picture Library', 'Visual document retrieval, MaxSim and evidence grounding', 'Bakery Lane', 0,
      ['Foundations', 'Evaluation'], 'ehon.html#desk', () => raw('miko-ehon-complete-v1') === true);
    add('Hoshizora Lantern Railway', 'Mixed-initiative control and checking a resumed approval', 'Bakery Lane', 0,
      ['Foundations', 'Harnesses'], 'hoshizora.html#depot', () => raw('miko-hoshizora-complete-v1') === true);
    add('Teru Teru Promise Porch', 'Prospective memory, revised intentions and delivery receipts', 'Bakery Lane', 0,
      ['Memory', 'Harnesses'], 'teruteru.html#porch', () => raw('miko-teruteru-complete-v1') === true);
    add('Katanuki Candy Counter', 'Overlapping agent tools and linearizable histories', 'Bakery Lane', 0,
      ['Harnesses', 'Evaluation'], 'katanuki.html#counter', () => raw('miko-katanuki-complete-v1') === true);
    add('Kitsunebi Promise Shrine', 'Tool safety, eventual pickup and runtime fairness', 'Bakery Lane', 0,
      ['Harnesses', 'Evaluation'], 'kitsunebi.html#shrine', () => raw('miko-kitsunebi-moon-v1') === true);
    add('Kumade Lucky Rake Fair', 'Dispatching helpers and joining their results', 'Bakery Lane', 0,
      ['Harnesses', 'Planning'], 'kumade.html#fair', () => raw('miko-kumade-moon-v1') === true);
    add('Ayatori Thread Theatre', 'Specialist calls, graph edges and swarm handoffs', 'Bakery Lane', 0,
      ['Harnesses', 'Planning'], 'ayatori.html#theatre', () => raw('miko-ayatori-moon-v1') === true);
    add('Bunko Canal Bookboats', 'Read-your-writes, monotonic reads and causal dependencies', 'Bakery Lane', 0,
      ['Memory', 'Harnesses'], 'bunko.html#canal', () => raw('miko-bunko-heron-v1') === true);
    add('Surimono Print House', 'Agent runtime cancellation and tool effects', 'Bakery Lane', 0,
      ['Harnesses', 'Tools'], 'surimono.html#press', () => raw('miko-surimono-flower-v1') === true);
    add('Komichi Bridge Couriers', 'Model predictions, real tool receipts and planning', 'Bakery Lane', 0,
      ['Planning', 'Harnesses'], 'komichi.html#crossing', () => raw('miko-komichi-moon-v1') === true);
    add('Monaka Wafer Kitchen', 'Runtime memory, stateful tools and learning a recipe model', 'Bakery Lane', 0,
      ['Harnesses', 'Memory'], 'monaka.html#kitchen', () => raw('miko-monaka-apron-v1') === true);
    add('Narabikae Ticket Windows', 'Model choices, tool dispatch and calibration', 'Bakery Lane', 0,
      ['Tools', 'Evaluation'], 'narabikae.html#station', () => raw('miko-narabikae-pass-v1') === true);
    add('Mizufusen Balloon Pool', 'Online exploration, tool routing and contingent planning', 'Willow Quarter', 1,
      ['Planning', 'Evaluation'], 'mizufusen.html#stall', () => raw('miko-mizufusen-moon-v1') === true);
    add('Sensu Fan Shop', 'Tool results for people and models, provider messages and early stopping', 'Bakery Lane', 0,
      ['Tools', 'Foundations'], 'sensu.html#shop', () => raw('miko-sensu-fan-v1') === true);
    add('Komon Sorting House', 'Active learning, committee disagreement and agent routing', 'Willow Quarter', 1,
      ['Evaluation', 'Planning'], 'komon.html#house', () => raw('miko-komon-feather-v1') === true);
    add('Hotaru Apprentice Dojo', 'Learning a policy from demonstrations', 'Bakery Lane', 0,
      ['Foundations', 'Evaluation'], 'ferry-dojo.html#school', () => raw('miko-ferry-dojo-moth-v1') === true);
    add('Hotaru Ferry School', 'Dependent tool calls, runtime evidence and handoff', 'Bakery Lane', 0,
      ['Foundations', 'Tools'], 'first-walk.html#pier', () => raw('miko-first-ferry-bell-v1') === true);
    add('Awase Mask Counter', 'Behavioral tests for agent promises, actions and recorded outcomes', 'Willow Quarter', 1,
      ['Evaluation', 'Harnesses'], 'awase.html#counter', () => raw('awase-mask-v1')?.solved?.length === 5);
    add('Nashi Pear School', 'How training examples shape a model and how a harness checks its proposal', 'Bakery Lane', 0,
      ['Foundations', 'Evaluation'], 'nashi.html#orchard', () => has(raw('nashi-school-v1')?.marks, 'grounded'));
    add('Tsubaki Sign House', 'Shared agent memory, conditional edits and Pi text tool calls', 'Willow Quarter', 1,
      ['Memory', 'Tools'], 'tsubaki.html#house', () => raw('miko-tsubaki-bell-v1') === true);
    add('Ajisai Tanuki Arcade', 'Confidence calibration, coverage, and selective routing under shift', 'Willow Quarter', 1,
      ['Evaluation', 'Harness'], 'ajisai.html#arcade', () => raw('miko-ajisai-mask-v1') === true);
    add('Suzumushi Wind-Chime Library', 'MCP resource discovery, change notifications and recovering fresh context', 'Canal Works', 2,
      ['Tools', 'Memory'], 'suzumushi.html#library', () => (raw('miko-suzumushi-post-v1')?.records?.length || 0) >= 2);
    add('Madoromi Star Slide', 'Terminal states, time limits, vector resets and learned agent policies', 'Lantern Heights', 3,
      ['Planning', 'Evaluation'], 'madoromi.html#slide', () => raw('miko-madoromi-v1')?.shows?.length === 3);
    add('Chidori Tide Bridges', 'Derived agent memory, grounded routes and repairing recursive facts', 'Willow Quarter', 1,
      ['Memory', 'Planning'], 'chidori.html#bridges', () => raw('miko-chidori-v1')?.repairs?.length === 3);
    add('Hibiki Taiko Loft', 'Checkpoint replay, memory reducers and stable event identity', 'Willow Quarter', 1,
      ['Memory', 'Harnesses'], 'hibiki.html#loft', () => raw('miko-hibiki-v1')?.shifts?.length === 4);
    add('Mizuhiki Knot House', 'Agent result joins, case identity and workflow soundness', 'Canal Works', 2,
      ['Harnesses', 'Planning'], 'mizuhiki.html#house', () => raw('miko-mizuhiki-v1')?.audits?.length === 4);
    add('Naruko Bell Forge', 'Agent handoffs, nested run checks and turn limits', 'Willow Quarter', 1,
      ['Harnesses', 'Planning'], 'naruko.html#forge', () => raw('miko-naruko-v1')?.cases?.length === 4);
    add('Tsuzuri Scroll Bindery', 'A trained model, a pantry tool and assistant-only supervision', 'Bakery Lane', 0,
      ['Foundations', 'Harnesses'], 'tsuzuri.html#bindery', () => raw('miko-tsuzuri-v1')?.trials?.length === 3);
    add('Utsushi Print Shop', 'Claim provenance and corroboration in research agents', 'Willow Quarter', 1,
      ['Retrieval', 'Harnesses'], 'utsushi.html#pressroom', () => raw('miko-utsushi-v1')?.receipts?.length === 4);
    add('Koyomi Tea House', 'Effective dates and the time an agent learned a fact', 'Bakery Lane', 0,
      ['Memory', 'Foundations'], 'koyomi.html#tea', () => [0,1,2].every(i => raw('miko-koyomi-v1')?.charms?.includes(i)));
    add('Toki Postmark Loft', 'Agent tracing, causal order and multi-input spans', 'Canal Works', 2,
      ['Harnesses', 'Serving'], 'toki.html#loft', () => [0,1,2].every(i => raw('miko-toki-v1')?.charms?.includes(i)));
    add('Yomichi Signal Box', 'Runtime dependencies and completion events', 'Canal Works', 2,
      ['Harnesses', 'Planning'], 'night-watch.html#shift', () => [0,1,2].every(i => raw('miko-night-watch-v1')?.cleared?.includes(i)));
    add('Yomichi Lantern Cavern', 'Cooperative pathfinding and conflict-based search', 'Canal Works', 2,
      ['Planning', 'Harnesses'], 'yomichi.html#cavern', () => [0,1,2].every(i => raw('miko-yomichi-v1')?.cleared?.includes(i)));
    add('Koko’s Breakfast Counter', 'Build a first agent from a model, harness, tool and runtime', 'Bakery Lane', 0,
      ['Foundations', 'Harnesses'], 'breakfast-order.html#counter', () => raw('miko-breakfast-order-v1')?.badge === true);
    add('Koko’s Lunchbox Register', 'Goal, model proposal, allowed tool, saved evidence and next decision', 'Bakery Lane', 0,
      ['Foundations', 'Harnesses'], 'first-turn.html#register', () => ['ferry', 'blank', 'signed'].every(day => raw('miko-first-turn-v1/' + day) === true));
    add('Yoru Bell Quay', 'Detect termination while delegated work and replies cross in flight', 'Swarm Orchard', 2,
      ['Harnesses', 'Planning'], 'yoru.html#quay', () => raw('miko-yoru-watch-v1')?.earned === true);
    add('Suriban Print Shop', 'Hold out bookings and shops to evaluate transfer', 'Starlit Ticket Theatre', 1,
      ['Evaluation', 'Harnesses'], 'suriban.html#shop', () => raw('miko-suriban-v1')?.earned === true);
    add('Koko’s Potting Bench', 'Design the environment, read its sensors and test what an agent changes', 'Bell Bakery', 0,
      ['Foundations', 'Evaluation'], 'potting.html#bench', () => raw('miko-potting-bench-v1')?.earned === true);
    add('Tenbin Bell Kitchens', 'Route agent inference requests using paired choices and queue feedback', 'Cloudberry Balloon Port', 3,
      ['Serving', 'Evaluation'], 'tenbin.html#kitchens', () => raw('miko-tenbin-v1')?.badge === true);
    add('Suzuri Ink Loft', 'Project a branch of a Pi session and compact the evidence for its next turn', 'Bell Bakery', 0,
      ['Memory', 'Harnesses'], 'suzuri.html#loft', () => raw('miko-suzuri-v1')?.seals?.[3] === true);
    add('Yamabiko Moon Bakery', 'Trace runtime interrupts, stable reply order and replay-safe tool receipts', 'Bell Bakery', 0,
      ['Harnesses', 'Evaluation'], 'yamabiko.html#oven', () => raw('miko-yamabiko-v1')?.seals?.[3] === true);
    add('Kagami Lantern Parade', 'Teach executable meanings with counterfactual tables and tied answers', 'Bell Bakery', 0,
      ['Foundations', 'Evaluation'], 'kagami.html#bridge', () => raw('miko-kagami-v1')?.badge === true);
    add('Konpeitō Counting House', 'Program-aided reasoning, typed instructions and test orders', 'Bell Bakery', 0,
      ['Foundations', 'Harnesses'], 'konpeito.html#shop', () => raw('miko-konpeito-v1')?.badge === true);
    add('Terakoya Chalk House', 'Model, harness, tool and runtime in an adaptive case game', 'Bell Bakery', 0,
      ['Foundations', 'Memory'], 'terakoya.html#house', () => raw('miko-terakoya-v1')?.badge === true);
    add('Nagashi Noodle Flume', 'Parallel tool calls, result references and selective replanning', 'Nagashi Noodle Flume', 1,
      ['Planning', 'Harnesses'], 'nagashi.html#flume', () => raw('miko-nagashi-v1')?.badge === true);
    add('Tsubame Courier Exchange', 'Sequential tool search, reservation values and correlated offers', 'Tsubame Courier Exchange', 1,
      ['Planning', 'Harnesses'], 'tsubame.html#exchange', () => raw('miko-tsubame-v1')?.badge === true);
    add('Kage-e Shadow Theatre', 'In-context learning, induction heads and verified tool proposals', 'Kage-e Shadow Theatre', 1,
      ['Harnesses', 'Evaluation'], 'kage.html#stage', () => raw('miko-kage-shadow-v1')?.badge === true);
    add('Futaba Tea Table', 'Speaker, subject and scope in multi-person memory', 'Futaba Tea Table', 1,
      ['Memory', 'Evaluation'], 'futaba.html#table', () => raw('miko-futaba-v1/stamp/table') === true);
    add('Omoide Tea Inn', 'Choose among working, episodic, semantic and procedural memory', 'Rulebook Ryokan', 1,
      ['Memory', 'Evaluation'], 'omoide.html#inn', () => raw('miko-omoide-v1')?.earned === true);
    add('Rulebook Ryokan', 'Project instructions in Codex, Pi and Claude Code', 'Rulebook Ryokan', 1,
      ['Harnesses', 'Foundations'], 'ryokan.html#inn', () => raw('miko-rulebook-ryokan-v1/stamp/inn') === true);
    add('Moonbell Parcel Switchyard', 'Read tool observations in two real agent runners', 'Moonbell Parcel Switchyard', 0,
      ['Foundations', 'Harnesses'], 'parcels.html#yard', () => raw('miko-parcel-yard-v1/stamp/yard') === true);
    add('Michi’s Request Counter', 'Choose an action from a parcel scan, ferry notice or test receipt', 'First Agent School', 0,
      ['Foundations', 'Harnesses'], 'school.html#commission/support', () => raw('miko-school-commission-v1/support')?.stamps?.filter(Boolean).length === 2);
    add('Nafuda Pier Studio', 'Identify two matching docks and build a grounded timetable lookup', 'Nafuda Pier Studio', 0,
      ['Foundations', 'Harnesses'], 'nafuda.html#booth', () => raw('miko-nafuda-v1/stamp') === true);
    add('Ramune Switchboard', 'Choose a model reply, branching workflow or scout agent and explain who owns the next action', 'Ramune Switchboard', 0,
      ['Foundations', 'Harnesses'], 'ramune.html#sign', () => raw('miko-ramune-school-v1')?.stamp === true);
    add('Firefly Noren Inn', 'Carry a clue past two identical curtains', 'Firefly Noren Inn', 0,
      ['Foundations', 'Memory'], 'twinveil.html#pocket', () => has(raw('miko-twinveil-v1')?.seals, 0));
    add('Firefly Guest Ledger', 'Update a belief and test a memory policy against every guest roll', 'Firefly Noren Inn', 3,
      ['Memory', 'Evaluation'], 'twinveil.html#ledger', () => has(raw('miko-twinveil-v1')?.seals, 2));
    add('Wind-up Geta Dungeon', 'Start a reusable skill, read the fork and return control', 'Wind-up Geta Dungeon', 0,
      ['Foundations', 'Planning'], 'geta.html#gate', () => has(raw('miko-geta-v1')?.seals, 0));
    add('Moonbell Duration Ledger', 'Measure skills with variable durations on paired corridors', 'Wind-up Geta Dungeon', 3,
      ['Planning', 'Evaluation'], 'geta.html#ledger', () => has(raw('miko-geta-v1')?.seals, 3));
    add('Daruma Stamp Dojo', 'Teach a postal model and catch a forgotten route', 'Daruma Stamp Dojo', 0,
      ['Foundations', 'Memory'], 'daruma.html#dojo', () => has(raw('miko-daruma-v1')?.eyes, 1));
    add('Daruma Night Examiner', 'Freeze a replay buffer and evaluate each house', 'Daruma Stamp Dojo', 3,
      ['Memory', 'Evaluation'], 'daruma.html#exam', () => has(raw('miko-daruma-v1')?.eyes, 3));
    add('Emaki Scroll Bindery', 'Inspect the model input and verify a source revision', 'Emaki Scroll Bindery', 1,
      ['Memory', 'Harnesses'], 'emaki.html#bench', () => has(raw('miko-emaki-v1')?.seals, 2));
    add('Emaki Scroll Examiner', 'Measure source coverage across matched context positions', 'Emaki Scroll Bindery', 3,
      ['Evaluation', 'Memory'], 'emaki.html#examiner', () => has(raw('miko-emaki-v1')?.seals, 4));
    add('Nekomata Catbus Depot', 'Read action masks and check the ticketed goal', 'Nekomata Catbus Depot', 0,
      ['Foundations', 'Harnesses'], 'nekomata.html#platform', () => has(raw('miko-nekomata-v1')?.seals, 2));
    add('Nekomata Night Inspector', 'Evaluate a planner on every starting order', 'Nekomata Catbus Depot', 3,
      ['Evaluation'], 'nekomata.html#inspector', () => has(raw('miko-nekomata-v1')?.seals, 4));
    add('Kudagitsune Pipe Post', 'Carry a tool reply through MCP stdio', 'Kudagitsune Pipe Post', 1,
      ['Harnesses', 'Foundations'], 'pipepost.html#counter', () => has(raw('miko-pipepost-v1')?.seals, 2));
    add('Pipe Fox Switchyard', 'Dispatch out-of-order replies by ID', 'Kudagitsune Pipe Post', 3,
      ['Harnesses', 'Evaluation'], 'pipepost.html#switchyard', () => has(raw('miko-pipepost-v1')?.seals, 4));
    add('Kanzashi Hairpin Atelier', 'Diversify a memory search under a two-note budget', 'Kanzashi Hairpin Atelier', 1,
      ['Memory', 'Foundations'], 'kanzashi.html#atelier', () => has(raw('miko-kanzashi-v1')?.seals, 'score'));
    add('Kanzashi Moth Commission', 'Compare full-set redundancy and check evidence coverage', 'Kanzashi Hairpin Atelier', 3,
      ['Memory', 'Evaluation'], 'kanzashi.html#moth', () => has(raw('miko-kanzashi-v1')?.seals, 'order'));
    add('Hotarubi Guestbook', 'Probabilistic membership and verified agent memory', 'Hotarubi Guestbook', 1,
      ['Memory', 'Foundations'], 'hotarubi.html#gate', () => has(raw('miko-hotarubi-v1')?.seals, 'proof'));
    add('Hotarubi Night Gate', 'Safe negative lookups under late writes and deletion', 'Hotarubi Guestbook', 3,
      ['Memory', 'Evaluation'], 'hotarubi.html#night', () => has(raw('miko-hotarubi-v1')?.seals, 'repair'));
    add('Katazome Stencil House', 'Check tool output compatibility in both directions', 'Katazome Stencil House', 1,
      ['Harnesses', 'Evaluation'], 'katazome.html#press', () => has(raw('miko-katazome-v1')?.seals, 'reverse'));
    add('Katazome Night Vault', 'Keep old checkpoints readable and preserve time units through a rollout', 'Katazome Stencil House', 3,
      ['Harnesses', 'Evaluation'], 'katazome.html#vault', () => has(raw('miko-katazome-v1')?.seals, 'clock'));
    add('Kingyo Stream Pavilion', 'Read an agent tool stream and measure backpressure', 'Kingyo Stream Pavilion', 1,
      ['Harnesses', 'Serving'], 'kingyo.html#pond', () => has(raw('miko-kingyo-pavilion-v1')?.seals, 'inlet'));
    add('Kingyo Night Lanterns', 'Separate stream credit from completion and preserve an answer under pressure', 'Kingyo Stream Pavilion', 3,
      ['Harnesses', 'Serving'], 'kingyo.html#lanterns', () => has(raw('miko-kingyo-pavilion-v1')?.seals, 'storm'));
    add('Mikoshi Ribbon Guild', 'Allocate one job per worker using capability bids', 'Mikoshi Ribbon Guild', 1,
      ['Harnesses', 'Planning'], 'mikoshi.html#hall', () => has(raw('miko-mikoshi-guild-v1')?.seals, 'crew'));
    add('Kitsune Mask Exchange', 'Use a price and a waiting queue to assign one job per agent', 'Mikoshi Ribbon Guild', 2,
      ['Harnesses', 'Planning'], 'kamen.html#exchange', () => raw('miko-mask-exchange-v1/moon') === true);
    add('Mizuwa Paper Mill', 'Share CPU and RAM, then place an atomic pair of workers', 'Sakura Bento Conveyor', 3,
      ['Serving', 'Harnesses'], 'mizuwa.html#mill', () => raw('miko-mizuwa-v1/gate') === true);
    add('Mikoshi Clock Tower', 'Compare total labor, last arrival and observed completion', 'Mikoshi Ribbon Guild', 3,
      ['Planning', 'Evaluation'], 'mikoshi.html#bells', () => has(raw('miko-mikoshi-guild-v1')?.seals, 'rain'));
    add('Inari Mask Atelier', 'Carry a missing pickup choice between a tool and its guest', 'Inari Mask Atelier', 0,
      ['Foundations', 'Harnesses'], 'inari.html#counter', () => raw('miko-inari-mask-v1')?.earned?.includes('A'));
    add('Two-tailed Fox Night Shift', 'Place a tool effect across two MCP elicitation flows', 'Inari Mask Atelier', 3,
      ['Harnesses', 'Evaluation'], 'inari.html#night', () => raw('miko-inari-mask-v1')?.win === true);
    add('Hundred Lantern Playhouse', 'Inspect, replay and fork an agent checkpoint without losing track of tool effects', 'Hundred Lantern Playhouse', 1,
      ['Memory', 'Harnesses'], 'hyakume.html#stage', () => raw('miko-hyakume-stage-v1')?.earned?.includes('reader'));
    add('Karakuri Repair Shop', 'Find the broken agent component using a trace and a checked receipt', 'Karakuri Repair Shop', 0,
      ['Foundations', 'Evaluation'], 'karakuri.html#bench', () => raw('miko-karakuri-repair-v1')?.earned?.includes('dispatch'));
    add('Shigure Drum Parade', 'Recover a streamed agent result from its saved position', 'Shigure Drum Parade', 1,
      ['Harnesses', 'Evaluation'], 'shigure.html#stage', () => raw('miko-shigure-parade-v1')?.earned?.includes('gap'));
    add('Minamo Moonboat Rally', 'Steer an agent toward its real goal and test the reward it follows', 'Minamo Moonboat Rally', 0,
      ['Foundations', 'Evaluation'], 'minamo.html#river', () => raw('miko-minamo-rally-v1')?.earned?.includes('firefly'));
    add('Suirin Tile Lift', 'Tell useful repetitions from a stalled agent loop', 'Suirin Tile Lift', 1,
      ['Harnesses', 'Evaluation'], 'suirin.html#lift', () => raw('miko-suirin-lift-v1')?.earned?.includes('ribbon'));
    add('Kasane Echo Stair', 'Learn a new guardian custom and measure what old floors retain', 'Kasane Echo Stair', 1,
      ['Memory', 'Evaluation'], 'kasane.html#stair', () => raw('miko-kasane-stair-v1')?.earned?.includes('gate'));
    add('Hojicha Tea Exchange', 'Trace who executes a tool and who returns its result', 'Hojicha Tea Exchange', 0,
      ['Foundations', 'Harnesses'], 'hojicha.html#windows', () => raw('miko-hojicha-windows-v1')?.seals?.includes('apron'));
    add('Yoriai Lantern Council', 'Pool private inspections and choose a decisive question', 'Yoriai Lantern Council', 2,
      ['Harnesses', 'Evaluation'], 'yoriai.html#council', () => raw('miko-yoriai-council-v1')?.stamps?.includes('unanimous'));
    add('Noren Lunchbox Carousel', 'Design a tool response and stage the right box after a belt turn', 'Noren Lunchbox Carousel', 0,
      ['Foundations', 'Harnesses'], 'noren.html#stall', () => raw('miko-noren-carousel-v1')?.stamps?.includes('twins'));
    add('Tegami Lantern Post', 'Match tool results to calls and retain provider-specific history through Pi adapters', 'Twin Moon Post Office', 1,
      ['Harnesses', 'Memory'], 'tegami.html#post', () => raw('miko-tegami-v1')?.badge === true);
    add('Onigiri Lunch Line', 'Plan with action preconditions and effects, audit a relaxed plan and reroute a lunch train', 'Mistbell Bridge', 1,
      ['Harnesses', 'Planning'], 'onigiri.html#platform', () => raw('miko-onigiri-v1')?.badge === true);
    add('Komorebi Crossing', 'Tick a behavior tree, interrupt a running route and inspect its fare receipts', 'Mistbell Bridge', 1,
      ['Harnesses', 'Planning'], 'komorebi.html#lodge', () => raw('miko-komorebi-v1')?.badge === true);
    add('Kogin Star Quilt', 'Repair noisy cues, find spurious memories and check the current order', 'Moonseed Conservatory', 1,
      ['Memory', 'Evaluation'], 'kogin.html#shop', () => raw('miko-kogin-v1')?.badge === true);
    add('Asagao Memory Nursery', 'Recall, retention and checking a surviving note', 'Moonseed Conservatory', 1,
      ['Memory', 'Evaluation'], 'asagao.html#nursery', () => raw('miko-asagao-v1/mirror') === true);
    add('Hoshi’s Last Lantern', 'Queries, Signals and tracked Updates in an agent runtime', 'Hoshi Wish Grove', 2,
      ['Harnesses', 'Tools'], 'hoshipost.html#office', () => raw('miko-hoshi-last-lantern-v1/charm') === true);
    add('Hoshi Wish Grove', 'Prospective memory, event cues and durable timers', 'Hoshi Wish Grove', 1,
      ['Memory', 'Harnesses'], 'hoshi.html#grove', () => raw('miko-hoshi-grove-v1')?.charms?.includes('night1'));
    add('Paper Crane Clocktower', 'Conditional tool writes and decisions over shared state', 'Paper Crane Clocktower', 1,
      ['Harnesses', 'Planning'], 'cranegate.html#loft', () => raw('miko-paper-crane-clock-v1')?.earned?.includes('seat'));
    add('Suzune Bell Counter', 'Calibrate a prediction set and decide when an agent asks for help', 'Maneki Umbrella Stand', 1,
      ['Planning', 'Evaluation'], 'suzune.html#counter', () => has(raw('miko-suzune-v1')?.seals, 'night'));
    add('Maneki Umbrella Stand', 'Ask a guest for the missing fact that changes the action', 'Maneki Umbrella Stand', 0,
      ['Foundations', 'Planning'], 'umbrella.html#stand', () => raw('miko-maneki-umbrella-v1')?.stamps?.includes('UM-12'));
    add('Tanuki Bell Relay', 'Race a spare tool read against a shared ferry deadline and a worker budget', 'Tanuki Bell Relay', 2,
      ['Serving', 'Harnesses'], 'bellrelay.html#roof', () => Boolean(raw('miko-tanuki-relay-v1')?.winner));
    add('Find the ferry', 'Read a live tool observation before acting', 'Pawprint Bridge Guild', 0,
      ['Foundations', 'Evaluation'], 'guild.html#ferry', () => raw('miko-bridge-guild-v1/stamp/ferry')?.v === 1);
    add('Recover the parcel', 'Recover a committed delivery after a lost reply', 'Pawprint Bridge Guild', 1,
      ['Harnesses', 'Evaluation'], 'guild.html#ticket', () => raw('miko-bridge-guild-v1/stamp/ticket')?.v === 1);
    add('Join the two scouts', 'Join parallel reports by identity and handle a replay', 'Pawprint Bridge Guild', 2,
      ['Planning', 'Evaluation'], 'guild.html#scouts', () => raw('miko-bridge-guild-v1/stamp/scouts')?.v === 1);
    add('Guard the tea ledger', 'Test memory scope, amendments and erasure', 'Pawprint Bridge Guild', 3,
      ['Memory', 'Evaluation'], 'guild.html#memory', () => raw('miko-bridge-guild-v1/stamp/memory')?.v === 1);
    add('Konpeito Cascade', 'Choose a token and measure the probability of finishing a valid tool call', 'Konpeito Cascade', 1,
      ['Foundations', 'Harnesses'], 'cascade.html#shop', () => raw('miko-konpeito-cascade-v1')?.earned === true);
    add('Echo Charm Den', 'Measure what changes when an agent recalls a skill', 'Echo Charm Den', 1,
      ['Memory', 'Evaluation'], 'echoden.html#den', () => raw('miko-echo-den-v1')?.earned === true);
    add('Ribbon Bell Post', 'Steering, follow-up, active turns and checkpoint scope', 'Ribbon Bell Post', 1,
      ['Harnesses', 'Foundations'], 'ribbon.html#post', () => raw('miko-ribbon-post-v1')?.stamps === 4);
    add('Mistbell Bridge', 'Plan two clues ahead and stop early on a known route', 'Mistbell Bridge', 1,
      ['Planning', 'Evaluation'], 'mistbridge.html#gate', () => raw('miko-mistbell-v1')?.earned?.length === 5);
    add('Bento Recipe Workshop', 'Build, resume, hand off and safely retry one delivery agent', 'Bento Recipe Workshop', 0,
      ['Foundations', 'Harnesses'], 'bentobook.html#workshop', () => raw('miko-bento-workshop-v1')?.stamps?.length === 4);
    add('Ember Bun Kiln', 'Prefix reuse, score parity and serving order', 'Ember Bun Kiln', 3,
      ['Serving', 'Harnesses'], 'ember.html#kiln', () => raw('miko-ember-kiln-v1')?.medals?.length === 2);
    add('Ume Cloakroom', 'Session files, visit keys and model input selection', 'Ume Cloakroom', 1,
      ['Memory', 'Harnesses'], 'ume.html#counter', () => raw('miko-ume-cloakroom-v1')?.marks?.[4]?.includes('festival') === true);
    add('Kagura Mask Stage', 'Specialist consultation, handoffs and next-turn ownership', 'Kagura Mask Stage', 2,
      ['Harnesses', 'Planning'], 'kagura.html#stage', () => raw('miko-kagura-stage-v1')?.earned?.length === 4);
    add('Taiyaki Delivery School', 'Build a first agent from a model, harness, tools and runtime', 'Taiyaki Delivery School', 0,
      ['Foundations', 'Harnesses'], 'delivery.html#counter', () => raw('miko-taiyaki-v1')?.stamps?.length > 0);
    add('Yukimi Snow-Globe Pavilion', 'Repeated-run reliability, pass@k and pass^k', 'Yukimi Snow-Globe Pavilion', 2,
      ['Evaluation', 'Planning'], 'yukimi.html#pavilion', () => raw('miko-yukimi-v1')?.awarded === true);
    add('Hozuki Lantern Cavern', 'Tool discovery, valid calls and structured observations', 'Hozuki Lantern Cavern', 0,
      ['Foundations', 'Harnesses'], 'hozuki.html#cavern', () => raw('miko-hozuki-v1/stamp/cavern') === true);
    add('Aizome Dye House', 'Parallel supersteps, reducers and checkpoint recovery', 'Aizome Dye House', 1,
      ['Harnesses', 'Memory'], 'aizome.html#house', () => raw('miko-aizome-v1/stamp/house') === true);
    add('Maneki Yatai', 'Tool hooks, effect ordering and shared reservations', 'Maneki Yatai', 1,
      ['Harnesses', 'Serving'], 'yatai.html#cart', () => raw('miko-yatai-v1/stamp/cart') === true);
    add('Temari Capsule Counter', 'Next-token prediction, nucleus sampling and observed facts', 'Temari Capsule Counter', 0,
      ['Foundations', 'Harnesses'], 'temari.html#counter', () => raw('miko-temari-v1/stamp/counter') === true);
    add('Washi Ferry Archive', 'Contextual retrieval, late chunking and source revisions', 'Washi Ferry Archive', 1,
      ['Memory', 'Foundations'], 'washi.html#archive', () => raw('miko-washi-v1/stamp/archive') === true);
    add('Mochitsuki Moon Jury', 'Compare paired agent outcomes and measure task-level uncertainty', 'Mochitsuki Moon Jury', 1,
      ['Evaluation', 'Harnesses'], 'mochi.html#jury', () => raw('miko-mochi-jury-v1/stamp/jury') === true);
    add('Bellwright’s Pocket Workshop', 'Build a helper from a model, harness, tools and runtime', 'Bellwright’s Pocket Workshop', 0,
      ['Foundations', 'Harnesses'], 'bellwright.html#bench', () => raw('miko-bellwright-v1/stamp/bench') === true);
    add('Koinobori Token Tailor', 'Byte-pair tokenization and evidence-preserving context budgets', 'Koinobori Token Tailor', 0,
      ['Foundations', 'Harnesses'], 'koinobori.html#loom', () => raw('miko-koinobori-v1/stamp/loom') === true);
    add('Tanabata Wish Workshop', 'Runtime interrupts, approvals and idempotent effects', 'Tanabata Wish Workshop', 2,
      ['Harnesses', 'Serving'], 'tanabata.html#tree', () => raw('miko-tanabata-v1/stamp/tree') === true);
    add('Tengu Ledger Dungeon', 'Direct, parallel and programmatic tool calling', 'Tengu Ledger Dungeon', 1,
      ['Harnesses', 'Evaluation'], 'tengu.html#gate', () => raw('miko-tengu-v1/stamp/gate') === true);
    add('Fūrin Wind-Chime School', 'In-context examples, trained weights and stored agent memory', 'Fūrin Wind-Chime School', 0,
      ['Foundations', 'Memory'], 'furin.html#stand', () => raw('miko-furin-v1/stamp/stand') === true);
    add('Firefly Karuta Pavilion', 'Trained model predictions and checked agent actions', 'Firefly Karuta Pavilion', 0,
      ['Foundations', 'Evaluation'], 'karuta.html#mat', () => raw('miko-karuta-v1/stamp/mat') === true);
    add('Tsukimi Lost-and-Found', 'Workflow memory from demonstrations', 'Tsukimi Lost-and-Found', 1,
      ['Memory', 'Evaluation'], 'tsukimi.html#counter', () => raw('miko-tsukimi-v1/stamp/counter') === true);
    add('Wisteria Café Apprenticeship', 'Build and evaluate a read-only café agent', 'Wisteria Café Apprenticeship', 0,
      ['Foundations', 'Evaluation'], 'wisteria.html#window', () => raw('miko-wisteria-apprentice-v1/stamp/window') === true);
    add('Starlit Ticket Theatre', 'Guard a write and recover its ticket receipt', 'Starlit Ticket Theatre', 1,
      ['Harnesses', 'Evaluation'], 'starlit.html#booth', () => raw('miko-starlit-theatre-v1/stamp/booth') === true);
    add('Swarm Orchard Relay', 'Compare workflow, batched single agent and team with recovery evidence', 'Swarm Orchard Relay', 2,
      ['Harnesses', 'Planning'], 'relay.html#race', () => raw('miko-orchard-relay-v1/stamp/race') === true);
    add('Moonseal Memory Vault', 'Measured coding-agent repair and revision-bound acceptance', 'Moonseal Memory Vault', 3,
      ['Harnesses', 'Evaluation'], 'moonvault.html#door', () => raw('miko-moonvault-v1/stamp/door') === true);
    add('The Twin-Bell Cart Pull', 'Team returns, difference rewards and counterfactual credit', 'Swarm Orchard', 2,
      ['Harnesses', 'Evaluation', 'Planning'], 'orchard.html#carts', () => raw('miko-orchard-v1/badge/carts') === true);
    add('The Two-Clip Tea Rail', 'Cache freshness, admission and aging for agent tool results', 'Mochi Cache Café', 1,
      ['Memory', 'Harnesses', 'Serving'], 'cafe.html#shelf', () => raw('miko-cafe-v1/badge/shelf') === true);
    return entries;
  }
  return { ranks, collect };
})();
