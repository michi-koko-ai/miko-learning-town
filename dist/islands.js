(() => {
  'use strict';
  const preview = document.body.dataset.preview;
  const voyage = !preview && window.MikoVoyage;
  let leaveVoyage = () => {};
  const $ = (selector) => document.querySelector(selector);
  const icons = {
    map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16M15 5v16',
    route:
      'M8 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0h9a3 3 0 0 0 0-6H7a3 3 0 1 1 0-6h8 M21 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0z',
    book: 'M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M16 4v7l2-2 2 2V5',
    layers: 'M2 7l10-5 10 5-10 5L2 7z M2 12l10 5 10-5 M2 17l10 5 10-5',
    shelf: 'M4 4h4v16H4zM8 3h4v17H8zM14 5l4-1 4 15-4 1z',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0z M15 15l6 6',
    medal:
      'M7 14l-2 8 5-2 2 2 2-2 5 2-2-8 M19 9A7 7 0 1 1 5 9a7 7 0 1 1 14 0z M12 6l1 2 2 .4-1.6 1.4.4 2.2-1.8-1-1.8 1 .4-2.2L9 8.4l2-.4z',
    arrow: 'M4 12h15M13 5l7 7-7 7',
    x: 'M6 6l12 12M6 18 18 6',
    anchor: 'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 8v13M7 11h10M3 15q9 13 18 0M3 18v-4l4 1M21 18v-4l-4 1',
    gear: 'M10 2h4l.6 3 2 .9 2.6-1.3 2.1 3.2-2 2.1V13l2 2.3-2 3.4-3-1-2 1-.3 3.3h-4l-.6-3-2-1-3 1-2-3.5 2.3-2V10L2.5 8l2-3.5L7.5 6l2-1z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
    ice: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l3.7-1.5L7 5.7M20 13l-3.7 1.5.7 3.8M4 13l3.7 1.5-.7 3.8M20 11l-3.7-1.5.7-3.8',
    star: 'M12 2l2.9 6.6 7.1.7-5.4 5 1.6 7-6.2-3.6-6.2 3.6 1.6-7-5.4-5 7.1-.7z',
    team: 'M15 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 9v4M4 16v-3h16v3M7 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0M23 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  };
  const icon = (key) =>
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[key] +
    '"/></svg>';
  if (voyage) voyage.decorate(icon);
  document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  const arrow = icon('arrow');
  const ranks = ['入门', '进阶', '高级', '专家'];
  const islands = [
    {
      id: 'start',
      name: '启航岛',
      en: 'Agent Basics',
      topic: '智能体基础 · Agent Loop',
      tags: ['Foundations'],
      icon: 'anchor',
      color: '#c34f30',
      pos: [17, 39.5, 23, 28],
      crop: '0% 23%',
      lead: 'index.html#play/q01',
      title: '找回渡船的钟声',
      intro: '码头的两张旧船票写着不同的时间。Michi 要替乘客赶上末班船，第一步该做什么？',
      flow: ['查询|Act', '读站牌|Observe', '核对|Verify', '答复|Answer'],
      answers: ['选两张票里较早的时间', '查今天同一航线的实时站牌'],
      correct: 1,
      why: '今天、同一方向、同一码头的班次才是有效证据。智能体要根据观察结果决定下一步，证据够了就停。',
    },
    {
      id: 'memory',
      name: '记忆岛',
      en: 'Memory',
      topic: '记忆与检索 · Retrieval',
      tags: ['Memory', 'Retrieval'],
      icon: 'book',
      color: '#bc557e',
      pos: [50, 31, 76, 28],
      crop: '50% 12%',
      lead: 'index.html#play/q09',
      title: '在樱花书院找线索',
      intro: 'Koko 昨天改了送信地址。书院里一条旧记录与问题一字不差，另一条是昨天确认的新地址。该用哪条？',
      flow: ['查找|Retrieve', '核对来源|Source', '检查时效|Freshness'],
      answers: ['选同一位收件人最新确认的地址', '选字面最相似的旧地址'],
      correct: 0,
      why: '检索相似度只帮助找到候选。身份、来源和更新时间决定这条记忆能不能用于本次投递。',
    },
    {
      id: 'tools',
      name: '工具岛',
      en: 'Tools & Harness',
      topic: '工具调用与执行框架 · Tool Calling',
      tags: ['Tools', 'Protocols', 'Harnesses', 'Harness'],
      icon: 'gear',
      color: '#a56926',
      pos: [83, 39.5, 77, 53],
      crop: '100% 24%',
      lead: 'index.html#play/q05',
      title: '启动齿轮工坊',
      intro: '工坊收到两笔订单。查库存和查运费的结果逆序返回，Michi 该用什么把结果放回对应的请求？',
      flow: ['发起请求|Tool Call', '匹配编号|Call ID', '读取结果|Result'],
      answers: ['按返回的先后顺序', '按每次调用的唯一编号'],
      correct: 1,
      why: '并行工具的返回顺序不固定。执行框架用调用编号匹配结果，再把正确的观察交还模型。',
    },
    {
      id: 'serving',
      name: '推理岛',
      en: 'Inference',
      topic: '模型推理服务 · Inference Serving',
      tags: ['Serving'],
      icon: 'ice',
      color: '#277bac',
      pos: [83, 79, 76, 80],
      crop: '100% 78%',
      lead: 'index.html#play/q21',
      title: '冰川站的第一枚词元',
      intro: '一封很长的航海日志送到冰川站。模型还没吐出第一个词元，就已经忙了很久。先检查哪个阶段？',
      flow: ['输入|Prompt', '预填充|Prefill', '逐步解码|Decode'],
      answers: ['处理长输入的预填充阶段', '生成后续词元的解码阶段'],
      correct: 0,
      why: '预填充要先处理输入，长提示词会增加首个词元的等待时间。排队也可能造成延迟，需要分开测量。',
    },
    {
      id: 'eval',
      name: '评测岛',
      en: 'Evaluation',
      topic: '评测与可观测性 · Evaluation',
      tags: ['Evaluation'],
      icon: 'star',
      color: '#7054a6',
      pos: [50, 87, 23, 80],
      crop: '50% 90%',
      lead: 'index.html#play/q17',
      title: '观星台的回归测试',
      intro: 'Koko 修好了今天的错票，但担心昨天已经正确的订单被改坏。哪种测试能发现这种退步？',
      flow: ['固定样例|Test Set', '对照版本|Compare', '核查结果|Outcome'],
      answers: ['只重跑今天出错的订单', '让新旧版本跑同一批新旧样例'],
      correct: 1,
      why: '把修复案例和过去成功的案例一起保留，按相同标准比较最终出票结果，就能发现回归。',
    },
    {
      id: 'plan',
      name: '协作岛',
      en: 'Planning',
      topic: '规划与多智能体协作 · Multi-Agent Planning',
      tags: ['Planning'],
      icon: 'team',
      color: '#ba533c',
      pos: [21.5, 72, 22, 53],
      crop: '0% 72%',
      lead: 'index.html#play/q14',
      title: '枫桥两岸的信使',
      intro:
        'Michi 查船期，Koko 查潮汐。两份信息互不依赖，但缺一份都无法决定出发时间。怎么更快拿到可靠结论？',
      flow: ['拆分|Decompose', '并行查询|Parallel', '等齐汇总|Join'],
      answers: ['同时查询，等两份结果都到齐', '等第一份结果到就立刻发船'],
      correct: 0,
      why: '互不依赖的查询可以并行。需要两份结果的决策必须等齐，这个汇合点叫 Join。',
    },
  ];
  // Each connection is a shared exercise. Coordinates follow the two painted charts.
  const routes = [
    [
      '给老顾客认座',
      'azukari.html#hall',
      '智能体怎样记住 Koko 的偏好，又不会把它用到下一位陌生顾客身上？',
      'M280 376 Q356 302 459 305',
      'M309 268 Q492 352 698 263',
    ],
    [
      '挑出这一轮需要的记忆',
      'azukari.html#memory',
      '工具要接着上次的任务做。哪些线索写进提示词，哪些应该留在可检索的记忆里？',
      'M553 302 Q669 298 751 383',
      'M750 286 C492 310 567 433 747 522',
    ],
    [
      '别让工坊超载',
      'bento.html#gate',
      '工具调用同时涌入时，怎样根据并发上限和请求速率决定谁能进站？',
      'M812 399 C593 447 607 559 793 773',
      'M749 533 Q449 636 736 783',
    ],
    [
      '测出真正的排队时间',
      'midway.html#moonclock',
      '只在上一班车离站后才计时，会漏掉多少高峰期的等待？用真实到达时间重新测一次。',
      'M775 791 Q709 883 559 870',
      'M699 790 Q503 876 288 790',
    ],
    [
      '找出错误的那一步',
      'trials.html#verify/1',
      '两条计划都得到了正确答案。逐步检查推导，哪条路线真的有证据支持？',
      'M439 869 Q351 846 266 734',
      'M219 538 Q558 613 262 784',
    ],
    [
      '在限制内安排野餐',
      'ensoku.html#platform',
      '把一句模糊的愿望变成计划。先排除超时或超支的选项，再比较剩下的目的地。',
      'M229 719 C449 565 426 432 232 399',
      'M230 285 Q552 356 279 518',
    ],
  ].map(([title, url, why, wide, tall], i) => ({
    title,
    url,
    why,
    wide,
    tall,
    a: islands[i],
    b: islands[(i + 1) % 6],
  }));
  const catalog = TownTrail.collect(JSON.parse($('#trail-quests').textContent));
  const byURL = new Map(catalog.map((g) => [g.url, g]));
  const allText = new Map();
  const keywords = [
    [/cache/i, '缓存'],
    [/retriev|recall/i, '检索 召回'],
    [/eval|regression/i, '评估 评测 回归'],
    [/agent/i, '智能体'],
    [/token/i, '词元'],
    [/trac(e|ing)/i, '追踪'],
    [/queue/i, '队列 排队'],
    [/context/i, '上下文'],
    [/routing/i, '路由'],
    [/parallel/i, '并行'],
    [/approval/i, '审批'],
    [/tool/i, '工具'],
    [/planning/i, '规划'],
    [/prefill/i, '预填充'],
    [/decode/i, '解码'],
    [/memory/i, '记忆'],
    [/workflow/i, '工作流'],
    [/precision/i, '精确率'],
    [/latency/i, '延迟'],
    [/batch/i, '批处理'],
    [/inference/i, '推理'],
    [/reward/i, '奖励'],
    [/protocol/i, '协议'],
  ];
  for (const land of islands) {
    land.games = catalog.filter(
      (g) =>
        g.tags.some((tag) => land.tags.includes(tag)) ||
        (land.id === 'plan' &&
          /^(index\.html#play\/q1[3456]|playhouse\.html#post|orchard\.html#)/.test(g.url)),
    );
    land.games.sort((a, b) => a.level - b.level);
    for (const game of land.games) {
      const terms = [game.title, game.topic, game.area, ...game.tags, land.name, land.topic, land.en];
      for (const [pattern, zh] of keywords) if (pattern.test(game.topic)) terms.push(zh);
      if (game.url === 'attention.html') terms.push(
        'token embedding position positional encoding rope query key value q k v self attention cross attention single head multi head multi-head softmax mask causal scaling dot product gqa mqa flashattention prefill decode transformer 注意力机制 掩码 词嵌入 点积 键值缓存 预填充 解码'
      );
      if (game.url === land.lead) terms.push(land.title, land.intro, ...land.flow);
      allText.set(game, ((allText.get(game) || '') + ' ' + terms.join(' ')).toLowerCase());
    }
  }
  for (const r of routes)
    allText.set(byURL.get(r.url), allText.get(byURL.get(r.url)) + ' ' + r.title + ' ' + r.why);
  const count = (games) => games.filter((g) => g.done()).length;
  const portrait = matchMedia('(max-aspect-ratio:1/1)');
  const passportKey = 'miko.islands.stars.v1';
  const stars = new Set();
  function readStars() {
    try {
      const saved = JSON.parse(localStorage.getItem(passportKey) || '[]');
      for (const l of islands) if (saved.includes(l.id)) stars.add(l.id);
    } catch {}
  }
  readStars();
  const coord = (x, y) => '--x:' + x + '%;--y:' + y + '%;';
  const pair = (r) => r.a.name + ' ↔ ' + r.b.name;
  const documents = ['file:', 'http:', 'https:'].includes(location.protocol);
  const portable = preview && documents ? new URL(location.href) : null;
  const isIsland = (key) => islands.some((land) => land.id === key);
  const requested = document.body.dataset.island || portable?.searchParams.get('island');
  const entry = isIsland(requested) ? requested : 'map';
  function destinationURL(key) {
    if (!documents) return '#' + key;
    if (!portable) return key === 'map' ? 'islands.html' : 'island-' + key + '.html';
    const url = new URL(portable);
    url.hash = '';
    if (key === 'map') url.searchParams.delete('island');
    else url.searchParams.set('island', key);
    return url.href;
  }
  for (const link of document.querySelectorAll('.brand,[data-home]')) {
    link.setAttribute('href', destinationURL('map'));
  }
  function draw() {
    if (!$('#ports')) return;
    const lanes = $('#lanes'),
      ports = $('#ports');
    lanes.setAttribute('viewBox', '0 0 1000 1000');
    ports.innerHTML = islands
      .map((l, i) => {
        const [x, y] = l.pos.slice(portrait.matches ? 2 : 0);
        return (
          '<a class="port" href="' + clean(destinationURL(l.id)) + '" style="' +
          coord(x, y) +
          '--dye:' +
          l.color +
          '" data-land="' +
          i +
          '" data-open="' +
          l.id +
          '" title="' +
          l.name +
          ' · ' +
          l.topic +
          '">' +
          '<span class="sign"><i>' +
          icon(l.icon) +
          '</i><span><strong>' +
          l.name +
          '</strong><small>' +
          l.en +
          '</small></span></span></a>'
        );
      })
      .join('');
    // Trace the snow island in chart coordinates. Its peak and shoreline extend
    // beyond the label's ellipse. Draw routes above it, below the HTML signs.
    const coast = portrait.matches
      ? 'M505 740 L535 685 L650 615 L689 631 L793 552 L898 595 L940 660 L1000 706 V790 L957 828 L580 805 Z'
      : 'M655 715 L698 610 L748 585 L802 468 L824 501 L872 400 L929 466 L1000 570 V830 L904 795 L731 780 Z';
    lanes.innerHTML =
      '<a tabindex="-1" data-open="serving" href="' + clean(destinationURL('serving')) +
      '"><path class="coast" d="' + coast + '"/></a>' +
      routes.map((r, i) => {
        const d = portrait.matches ? r.tall : r.wide;
        return '<a tabindex="-1" href="#cross-' + i + '"><path class="lane" d="' + d +
          '"/><path class="lane-hit" d="' + d + '"/></a>';
      }).join('');
    const lines = lanes.querySelectorAll('.lane');
    const hits = lanes.querySelectorAll('.lane-hit');
    routes.forEach((r, i) => {
      // Midpoint of the quadratic or cubic curve, in the same 1000-unit viewBox.
      const coords = (portrait.matches ? r.tall : r.wide).match(/\d+/g).map(Number);
      const mid = (axis) =>
        coords.length === 6
          ? (coords[axis] + 2 * coords[axis + 2] + coords[axis + 4]) / 4
          : (coords[axis] + 3 * coords[axis + 2] + 3 * coords[axis + 4] + coords[axis + 6]) / 8;
      const pt = { x: mid(0), y: mid(1) };
      ports.insertAdjacentHTML(
        'beforeend',
        '<button class="cross" data-open="cross-' +
          i +
          '" style="' +
          coord(pt.x / 10, pt.y / 10) +
          '" aria-label="' +
          pair(r) +
          '"></button>',
      );
    });
    [...ports.children].forEach((button, i) => {
      const light = (on) => {
        routes.forEach((r, k) => {
          const adjacent = i < islands.length ? [r.a, r.b].includes(islands[i]) : k === i - islands.length;
          lines[k].classList.toggle('active', on && adjacent);
          if (adjacent && i >= islands.length)
            for (const j of [k, (k + 1) % islands.length]) ports.children[j].classList.toggle('lit', on);
        });
      };
      const shape = button.dataset.open === 'serving'
        ? lanes.querySelector('.coast')
        : hits[i - islands.length];
      for (const el of [button, shape].filter(Boolean)) {
        for (const e of ['pointerenter', 'focus']) el.addEventListener(e, () => light(true));
        for (const e of ['pointerleave', 'blur']) el.addEventListener(e, () => light(false));
      }
      if (button.dataset.open === 'serving') {
        shape.addEventListener('pointerenter', () => button.classList.add('lit'));
        shape.addEventListener('pointerleave', () => button.classList.remove('lit'));
      }
    });
  }
  const page = $('article'),
    activity = $('#activity'),
    atlas = $('#atlas');
  const academy = window.MikoAcademy;
  const homeTitle = document.title;
  let current = null;
  const storeKey = 'miko.islands.log.v1';
  const resumeKey = 'miko.islands.resume.v1';
  function lastGame() {
    try {
      const last = byURL.get(localStorage.getItem(resumeKey));
      if (last) return last;
      // Older passports only recorded the next move, not the most recent page.
      const passport = JSON.parse(localStorage.getItem('miko.learning-town.v1') || '{}');
      const unfinished = Object.keys(passport.steps || {}).find((id) =>
        !passport.done?.includes(id) && byURL.has('index.html#play/' + id));
      return unfinished ? byURL.get('index.html#play/' + unfinished) : null;
    } catch { return null; }
  }
  function resumeText(game) {
    if (game.url === 'attention.html') {
      const step = Number(localStorage.getItem('miko.lamp.position.v1'));
      if (Number.isInteger(step) && step >= 1 && step <= 13) return '继续灯塔 · 第 ' + step + ' 站';
    }
    const level = /^index[.]html#play[/]q(\d+)$/.exec(game.url);
    return level ? '继续第 ' + Number(level[1]) + ' 关' : '继续上次的旅程';
  }
  function recent() {
    try {
      return JSON.parse(localStorage.getItem(storeKey) || '[]').filter((u) => byURL.has(u));
    } catch {
      return [];
    }
  }
  const clean = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const head = (title, sub) =>
    '<div class="kicker">' + sub + '</div><h1 id="heading" tabindex="-1">' + title + '</h1>';
  function launch(game, title, sub, style = 'depart') {
    const link = '#play/' + encodeURIComponent(game.url);
    return (
      '<a class="' +
      style +
      '" data-game="' +
      game.url +
      '" href="' +
      link +
      '"><span><b>' +
      clean(title) +
      '</b><small>' +
      clean(sub) +
      '</small></span>' +
      arrow +
      '</a>'
    );
  }
  const list = (games) =>
    games
      .map((game) =>
        launch(game, (game.done() ? '✓ ' : '') + game.title, ranks[game.level] + ' · ' + game.topic, 'row'),
      )
      .join('');
  const meter = (games) =>
    '<progress aria-label="通关进度" max="' + games.length + '" value="' + count(games) + '"></progress>';
  function islandPage(land) {
    const intro =
      '<div class="banner" style="--crop:' + land.crop + '">' + head(land.name, land.topic) + '</div>';
    const flow = land.flow
      .map((step) => {
        const [zh, en] = step.split('|');
        return '<span>' + zh + '<small>' + en + '</small></span>';
      })
      .join('→');
    const quiz =
      '<div class="mark">' +
      (stars.has(land.id) ? '★ 已获得航海星' : '登岛热身') +
      '</div><p>' +
      land.intro +
      '</p><div class="flow">' +
      flow +
      '</div>' +
      land.answers
        .map(
          (a, i) =>
            '<button class="answer" aria-pressed="false" data-answer="' +
            i +
            '">' +
            (i ? 'B' : 'A') +
            '　' +
            a +
            '</button>',
        )
        .join('') +
      '<div id="feedback" aria-live="polite"></div>';
    const nearby = routes
      .map((r, i) =>
        [r.a, r.b].includes(land)
          ? '<button class="row" data-open="cross-' +
            i +
            '">' +
            icon('route') +
            '<span><b>去' +
            (r.a === land ? r.b : r.a).name +
            '</b><small>' +
            r.title +
            '</small></span>' +
            arrow +
            '</button>'
          : '',
      )
      .join('');
    return (
      (academy ? academy.dock(land, land.games.length) : intro) +
      (land.id === 'serving' ? launch(byURL.get('attention.html'),
        (byURL.get('attention.html').done() ? '✓ 已通关 · ' : '') + '注意力灯塔 · Attention',
        '从位置与 Q、K、V 到多头注意力和 KV 缓存　·　12 站实验 + 终局',
        'depart lamp-entry') : '') +
      (academy ? '<h2 class="voy-extra">港口练习与相邻岛屿</h2>' : '') +
      '<div class="study"><section class="lesson">' +
      quiz +
      launch(byURL.get(land.lead), '进入关卡 · ' + land.title, byURL.get(land.lead).title) +
      '</section><aside><div class="section line"><h2>岛上关卡</h2><button class="link" data-open="list-' +
      land.id +
      '">查看全部 ' +
      land.games.length +
      ' 关 →</button></div>' +
      (preview
        ? '<small>进入关卡后，仍可随时返回主海图</small>'
        : meter(land.games) + '<small>已通关 ' + count(land.games) + ' 关</small>') +
      '<h2>相连的岛屿</h2>' +
      nearby +
      '</aside></div>'
    );
  }
  function crossPage(r) {
    const games = r.a.games.filter((g) => r.b.games.includes(g)),
      featured = byURL.get(r.url);
    return (
      head(pair(r), '跨岛航线 · CONNECTING ROUTE') +
      '<h2>' +
      r.title +
      '</h2><p>' +
      r.why +
      '</p>' +
      launch(featured, '开始跨岛练习 · ' + featured.title, featured.topic) +
      '<div class="line section">' +
      [r.a, r.b]
        .map((l) => '<button class="link" data-open="' + l.id + '">探索' + l.name + ' →</button>')
        .join('') +
      '</div><h2>两岛共有的关卡 · ' +
      games.length +
      '</h2>' +
      list(games)
    );
  }
  const courseIndex = JSON.parse($('#course-index')?.textContent || '{}');
  function directory(term = '', island) {
    if (preview) return '';
    const parts = islands.filter(land => !island || land.id === island).map(land => {
      const items = (courseIndex[land.id] || []).map(([zh, en, aliases], i) => {
        const terms = (land.name + ' ' + land.topic + ' ' + zh + ' ' + en + ' ' + (aliases || '')).toLowerCase();
        if (!term.split(/\s+/).every(t => terms.includes(t))) return '';
        const href = (entry === land.id ? '' : destinationURL(land.id)) + '#course/' + (i+1);
        return '<a href="' + clean(href) + '"><span>0' + (i+1) + '</span> ' + clean(zh) +
          '<small>' + clean(en) + '</small></a>';
      }).join('');
      return items ? '<section><h3>' + land.name + '</h3><div>' + items + '</div></section>' : '';
    }).join('');
    return parts ? '<div class="lesson-directory">' + parts + '</div>' : '';
  }
  function crewLead(art, alt, copy) {
    return '<div class="crew-lead"><img src="assets/' + art + '.webp" width="1536" height="1024" alt="' +
      alt + '"><div>' + copy + '</div></div>';
  }
  function memoryLinks(term = '') {
    if (preview || !/^(?:$|.*(?:记忆|夜间|梦|memory|dream|gemini|episodic|procedural|短期|长期|情景|语义|程序性).*)$/i.test(term)) return '';
    const base = entry === 'memory' ? '' : destinationURL('memory');
    return '<div class="crew-study"><b>记忆岛专题</b><a href="' + base + '#course/1/memory">记忆全景 ↗</a>' +
      '<a href="' + base + '#course/1/dream">Nightly Dreaming · 夜间整理 ↗</a></div>';
  }
  function routesPage() {
    return (
      (voyage ? '' : head('学习航线', '猫爪号 · VOYAGES')) +
      (voyage ? '<details class="v-all"><summary>按岛屿浏览全部 36 课</summary>' + directory() + '</details><h2>跨岛任务</h2>' : preview ? '' : crewLead(
        'paper-boat',
        'Michi 伸出白爪，和 Koko 一起看海图上发光的小纸船',
        '<h2>六岛主线 · 36 关</h2>' +
        '<p>小纸船亮了，渡船的钟却没响。跟 Michi 去查船期，帮 Koko 找出哪张回执拿错了。</p>' +
        '<p>每座岛分三层，先看懂原理，再动手推演，最后独立完成工程挑战。</p>' +
        '<a class="crew-start" href="' + destinationURL('start') + '">跟纸船去启航岛 ' + arrow + '</a>'
      ) + memoryLinks() + directory() + '<a class="link" href="https://github.com/michi-koko-ai/miko-learning-town/blob/main/COURSES.md">查看学习指南与各关原始资料 ↗</a><h2>跨岛任务</h2>') +
      '<p>跟着 Michi 和 Koko 环岛一周。每条航线都有一项需要两座岛知识的任务，也可以任选一段起航。</p>' +
      routes
        .map(
          (r, i) =>
            '<button class="row" data-open="cross-' +
            i +
            '"><span class="num">' +
            (byURL.get(r.url).done() ? '✓' : '0' + (i + 1)) +
            '</span><span><b>' +
            r.title +
            '</b><small>' +
            pair(r) +
            '</small></span>' +
            arrow +
            '</button>',
        )
        .join('') +
      '<a class="action" href="#curriculum">查看完整的 13 单元课程 →</a><div class="section line"><a class="link" href="#town">漫步原版学习小镇</a><a class="link" href="#library">课程与研究资料库</a></div>'
    );
  }
  function browser(land) {
    return (
      head(land ? land.name + '的关卡' : '搜索关卡', '关卡图鉴 · QUESTS') +
      '<div class="filters"><input type="search" aria-label="搜索关键词" placeholder="岛名、关卡或知识点"><select aria-label="难度"><option value="">全部难度</option>' +
      ranks.map((r, i) => '<option value="' + i + '">' + r + '</option>').join('') +
      '</select><select ' +
      (preview ? 'hidden' : '') +
      ' aria-label="进度"><option value="">全部</option><option value="0">未通关</option><option value="1">已通关</option></select></div>' +
      '<div id="course-matches"></div><div class="mark" id="total"  aria-live="polite"></div><section id="results"></section>'
    );
  }
  function filter() {
    const term = $('input').value.trim().toLowerCase(),
      [rank, status] = page.querySelectorAll('select');
    const source = islands.find((l) => 'list-' + l.id === current)?.games || catalog;
    const games = source.filter(
      (g) =>
        (rank.value === '' || +rank.value === g.level) &&
        (status.value === '' || !!g.done() === Boolean(+status.value)) &&
        term.split(/\s+/).every((t) => allText.get(g).includes(t)),
    );
    const matches = term && !rank.value && !status.value
      ? directory(term, current.startsWith('list-') ? current.slice(5) : '') : '';
    const extra = term && !rank.value && !status.value && voyage
      ? voyage.matches(term, current.startsWith('list-') ? current.slice(5) : '') : '';
    $('#course-matches').innerHTML = (matches ? '<h2>主线课程</h2>' + matches : '') + extra + memoryLinks(term);
    $('#total').textContent = (matches ? '拓展练习 · ' : '') + games.length + ' / ' + source.length + ' 关';
    $('#results').innerHTML = games.length
      ? list(games)
      : matches || extra ? '' : '<p>没有找到相关关卡。试试岛名、英文术语，或调整筛选条件。</p>';
  }
  function log() {
    const games = recent().map((u) => byURL.get(u));
    const last = lastGame();
    const summary =
      '<h2>航海星 · ' + stars.size + ' / 6</h2><p>每座岛的热身题答对一次，就能点亮一颗星。</p>';
    if (preview)
      return (
        head('航海日志', '我的护照 · PASSPORT') +
        summary +
        islands
          .map(
            (l) =>
              '<button class="row" data-open="' +
              l.id +
              '"><span class="num">' +
              (stars.has(l.id) ? '★' : '☆') +
              '</span><b>' +
              l.name +
              '</b><small>' +
              l.title +
              '</small>' +
              arrow +
              '</button>',
          )
          .join('') +
        '<p>航海星记录热身题的进度，正式关卡各自保存通关印章。</p>' +
        (games.length ? '<h2>最近出航</h2>' + list(games.slice(0, 3)) : '')
      );
    return (
      head('航海日志', '我的护照 · PASSPORT') +
      summary +
      (academy?.journal() || '') +
      '<b>已通关 ' +
      count(catalog) +
      ' / ' +
      catalog.length +
      '</b>' +
      meter(catalog) +
      (window.MikoPassport?.connected
        ? '<p>云端保存关卡与通关印章。离开前，请确认已显示「已保存到云端」。</p>'
        : '<p>体验模式不会写入本机。已存的旧进度会保留，新进度仅在当前页面有效。</p>') +
      (last ? launch(last, resumeText(last), last.title) : '') +
      (games.length
        ? '<h2>最近出航</h2>' + list(games.slice(0, 3))
        : '<button class="action" data-open="start">从启航岛开始第一次航行 →</button>') +
      '<h2>各岛进度</h2>' +
      islands
        .map(
          (l) =>
            '<button class="row" data-open="list-' +
            l.id +
            '"><i class="coin" style="--dye:' +
            l.color +
            '">' +
            icon(l.icon) +
            '</i><b>' +
            l.name +
            '</b><small>' +
            count(l.games) +
            ' / ' +
            l.games.length +
            '</small>' +
            arrow +
            '</button>',
        )
        .join('')
    );
  }
  function help() {
    return (
      head('航海指南', 'Michi &amp; Koko · GUIDE') +
      (preview ? '' : crewLead(
        'michi-koko',
        '白底三花 Michi 把爪子搭在指南针上，深棕虎斑 Koko 靠着她看向你',
        '<h2 class="navigator">Michi <span>领航员</span></h2>' +
        '<p>「出发前，先猜猜下一步会发生什么。猜错了也没事，我把航线画在这里啦！」</p>' +
        '<h2 class="watchkeeper">Koko <span>瞭望员</span></h2>' +
        '<p>「我来找线索。咦，这张票的时间对了，码头怎么不对？再看一眼回执吧。」</p>' +
        '<a class="crew-start" href="#routes">和我们一起选航线 ' + arrow + '</a>'
      )) +
      '<h2>选一座岛</h2><p>点海图上的地标或岛名，直接进入岛屿。每岛有六关，可以从第一关开始，也可以挑感兴趣的主题。</p>' +
      '<h2>沿航线学习</h2><p>点虚线或金色菱形，查看两座岛的共同任务。点海中央的猫爪号，能看到全部六条航线。</p>' +
      '<h2>回到海图</h2><p>点击「返回主海图」或按 Esc 返航。按 / 搜索关卡。新课程的印章只在当前岛屿页面有效，离岛或刷新后会重置。</p>' +
      '<a class="action" href="#town">去原版小镇散步 →</a>'
    );
  }
  const resources = {
    curriculum: ['13 单元课程', 'pocket-map.html'],
    town: ['原版学习小镇', 'walk.html'],
    library: ['课程与研究资料库', 'school.html#library'],
  };
  const gameKeys = new Map(catalog.map((g) => ['play/' + encodeURIComponent(g.url), g]));

  function loadActivity(title, url) {
    const frame = document.createElement('iframe');
    frame.setAttribute('allowfullscreen', '');
    frame.title = title;
    const offline = $('#core-quests');
    if (url === 'attention.html' && $('#attention-bundle')) {
      frame.srcdoc = JSON.parse($('#attention-bundle').textContent);
    } else if (offline && url.startsWith('index.html#play/')) {
      frame.srcdoc = JSON.parse(offline.textContent).replace('__INITIAL_QUEST__', url.split('#')[1]);
    } else {
      const source = url.replace('index.html#play/', 'index.html?atlas=1&v=5#play/');
      frame.src = preview ? new URL(source, preview).href : source;
    }
    activity.replaceChildren(frame);
  }
  function showPage(key, restore = false) {
    const course = academy?.parse(key);
    const study = voyage && voyage.parse(key);
    const land = islands.find((l) => l.id === (key === 'dock' ? entry : key));
    const cross = routes.find((_, i) => key === 'cross-' + i);
    const subset = islands.find((l) => 'list-' + l.id === key);
    const render = { routes: routesPage, log, help, search: () => browser() };
    const game = gameKeys.get(key);
    const resource = Object.hasOwn(resources, key) ? resources[key] : null;
    const playing = Boolean(game || resource);
    if (!study && !course && !land && !cross && !subset && !playing && !Object.hasOwn(render, key)) key = 'map';
    if (key === current && !restore) return;
    leaveVoyage();
    leaveVoyage = () => {};
    academy?.leave();
    page.classList.toggle('v-page', !!study);
    document.body.classList.toggle('v-studying', !!study);
    page.classList.toggle('voy-atlas', !!academy && !!land);
    page.classList.toggle('voy-play', !!course);
    current = key;
    const home = key === 'map';
    if (home && !atlas) {
      location.replace(destinationURL('map'));
      return;
    }
    if (atlas) atlas.hidden = !home;
    $('#destination').hidden = home;
    $('#destination').classList.toggle('playing', playing);
    document.body.classList.toggle('reading', !home);
    $('#home-label').textContent = home ? '群岛海图' : '返回主海图';
    document.querySelectorAll('header nav button, header nav a').forEach((b) => {
      const active = b.hasAttribute('data-home')
        ? home
        : b.dataset.open === (study ? study.nav : key) || (cross && b.dataset.open === 'routes');
      b.classList.toggle('current', Boolean(active));
      if (active) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    page.hidden = home || playing;
    activity.hidden = !playing;
    activity.replaceChildren();
    page.replaceChildren();
    refresh();
    if (home) {
      document.title = homeTitle;
      atlas.focus({ preventScroll: true });
    } else if (playing) {
      const [title, url] = game ? [game.title, game.url] : resource;
      document.title = title + ' · Miko 学习群岛';
      loadActivity(title, url);
    } else if (study) {
      leaveVoyage = voyage.render(page, study, routesPage);
      document.title = $('#heading').textContent + ' · Miko 学习群岛';
      $('#heading').focus({ preventScroll: true });
    } else if (course) {
      academy.render(page, course, navigate);
      document.title = $('#heading').textContent + ' · ' + homeTitle;
      $('#heading').focus({ preventScroll: true });
    } else {
      page.innerHTML = land
        ? islandPage(land)
        : cross
          ? crossPage(cross)
          : subset
            ? browser(subset)
            : render[key]();
      document.title = $('#heading').textContent + ' · Miko 学习群岛';
      if (page.querySelector('#results')) {
        const fields = page.querySelectorAll('input,select');
        const saved = history.state?.filters;
        if (restore && saved) fields.forEach((field, i) => (field.value = saved[i] || ''));
        filter();
        if (!restore) $('input').focus({ preventScroll: true });
      } else $('#heading').focus({ preventScroll: true });
    }
    window.scrollTo(0, restore ? history.state?.scroll || 0 : 0);
  }
  function navigate(key) {
    if (academy && key === entry) key = 'dock';
    if (documents && (isIsland(key) || (key === 'map' && entry !== 'map'))) {
      location.assign(destinationURL(key));
      return;
    }
    if (key !== current) {
      const filters = Array.from(page.querySelectorAll('.filters input,.filters select'), (el) => el.value);
      try {
        history.replaceState({ filters, scroll: window.scrollY }, '');
        history.pushState(null, '', '#' + key);
      } catch {
        location.hash = key;
      }
      showPage(key);
    } else window.scrollTo(0, 0);
  }
  function refresh() {
    $('#score').innerHTML = preview
      ? stars.size + '<small>/ 6</small>'
      : count(catalog) + '<small>/ ' + catalog.length + '</small>';
    if (academy) academy.counter();
    if (preview) $('#stamps').setAttribute('aria-label', '查看航海星');
    document
      .querySelectorAll('.port')
      .forEach((b, i) => b.classList.toggle('earned', stars.has(islands[i].id)));
    if (voyage && !academy) {
      $('#stamps').setAttribute('title', '拓展练习印章 · 查看航海日志');
      $('#stamps').setAttribute('aria-label', '练习 ' + count(catalog) + '，查看航海日志');
    }
    if (!$('#crew')) return;
    const game = lastGame();
    if (game) {
      $('#welcome').textContent = resumeText(game);
      $('#crew').dataset.open = 'play/' + encodeURIComponent(game.url);
      return;
    }
    const last = recent()[0];
    const next = islands.find((l) => !stars.has(l.id));
    $('#welcome').textContent = last
      ? '继续上次的旅程'
      : !next
        ? '航海星集齐啦！'
        : !stars.size
          ? '从启航岛出发吧！'
          : '下一站，' + next.name + '！';
    $('#crew').dataset.open = last || !next ? 'log' : next.id;
    if (voyage && !last && next && !stars.size) {
      $('#welcome').textContent = 'AI 智能体第一课';
      $('#crew').dataset.open = 'first';
    }
  }
  document.addEventListener('click', (e) => {
    const target = e.target.closest('button,a');
    if (!target || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const data = target.dataset;
    if ('saveStatus' in data && window.MikoPassport?.pending) {
      window.MikoPassport.flush();
      return;
    }
    const href = target.getAttribute('href');
    const homeLink = target.matches('.brand,[data-home]');
    if (documents && href && (isIsland(data.open) || (homeLink && entry !== 'map'))) return;
    const key = data.open || (homeLink ? 'map' : href?.startsWith('#') ? href.slice(1) : null);
    if (key) {
      e.preventDefault();
      navigate(key);
    }
    if (data.game && byURL.has(data.game)) {
      try {
        localStorage.setItem(resumeKey, data.game);
        localStorage.setItem(
          storeKey,
          JSON.stringify([data.game, ...recent().filter((u) => u !== data.game)].slice(0, 8)),
        );
      } catch {}
    }
    if ('answer' in data) {
      const land = islands.find((l) => l.id === (current === 'dock' ? entry : current));
      const right = +data.answer === land.correct;
      page.querySelectorAll('.answer').forEach((b) => b.setAttribute('aria-pressed', b === target));
      target.classList.toggle('right', right);
      $('#feedback').classList.toggle('good', right);
      $('#feedback').textContent = right ? '答对了！' + land.why : '再想想。' + land.why;
      if (right) {
        stars.add(land.id);
        try {
          localStorage.setItem(passportKey, JSON.stringify([...stars]));
        } catch {}
        refresh();
        $('.mark').textContent = '★ 已获得航海星';
        const routeIndex = islands.indexOf(land);
        $('#feedback').insertAdjacentHTML(
          'beforeend',
          '<div class="line"><button class="link" data-open="cross-' +
            routeIndex +
            '">沿航线去' +
            routes[routeIndex].b.name +
            ' →</button></div>',
        );
      }
    }
  });
  page.addEventListener('input', () => { if (page.querySelector('#results')) filter(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && current !== 'map' && !e.target.closest('input,select,textarea')) navigate('map');
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.target.closest('input,select,textarea')) {
      e.preventDefault();
      navigate('search');
    }
  });
  portrait.addEventListener('change', () => {
    draw();
    refresh();
  });
  window.addEventListener('pageshow', () => {
    readStars();
    refresh();
  });
  window.addEventListener('storage', () => {
    readStars();
    refresh();
    if (current === 'log') showPage('log', true);
  });
  window.addEventListener('message', (event) => {
    const frame = activity.querySelector('iframe');
    if (!frame || event.source !== frame.contentWindow) return;
    if (event.data === 'miko:return-to-chart') navigate('map');
    if (event.data === 'miko:return-to-serving') navigate('serving');
  });
  function restorePage() {
    const key = location.hash.slice(1) || entry;
    if (documents && isIsland(key) && key !== entry) {
      location.replace(destinationURL(key));
      return;
    }
    if (key !== current) showPage(key, true);
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('popstate', restorePage);
  window.addEventListener('hashchange', restorePage);
  draw();
  restorePage();
})();
