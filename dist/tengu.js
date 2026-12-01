import {
  floors,
  routes,
  configFor,
  run,
  receipt,
  assess,
  checkReport,
  sealCards,
} from './examples/tengu-market.mjs';
import { dispatch, fold } from './examples/tengu-dispatch.mjs';
const $ = (id) => document.getElementById(id),
  key = 'miko-tengu-v1/expeditions',
  stampKey = 'miko-tengu-v1/stamp/gate';
const stories = [
  'The Paper Tanuki has one map and four drawers. The map tells you which stalls to visit. Once it returns, each ledger can open independently.',
  'An ink moth guards the canal. It weighs every tool result the clerk sees. A program may read the same four ledgers, keep the rows nearby and return a smaller report.',
  'The Crow Tengu wants cat fans tonight. Moon shuts its shelf on the first read. A short, confident answer can leave a whole stall out.',
];
const lessons = [
  'Learn when parallel tool calls share a model decision.',
  'Learn how a program controls which tool results enter the next model input.',
  'Learn to retry a missing read, preserve completed work and audit the final answer.',
];
const routeHelp = {
  sequence: 'Ask the clerk between stalls.',
  batch: 'Ask once for four independent reads.',
  program: 'Run the reads and reduction inside one program.',
};
const names = ['Drawers', 'Ink bridge', 'Tengu shrine'];
const summaries = { none: 'no retry', all: 'retry all', missing: 'retry missing' };
const providers = {
  openai: {
    name: 'OpenAI · Responses API',
    body: 'A program item holds generated JavaScript. Tool calls have their own call IDs. A program-initiated function call points to its parent through caller.caller_id. A program_output item reports the program’s outcome.',
    example:
      'Town example: a ledger result answers its own function call. The folded four-stall report belongs to the parent program.',
    link: 'https://developers.openai.com/api/docs/guides/tools-programmatic-tool-calling',
  },
  claude: {
    name: 'Anthropic · Claude API',
    body: 'Eligible tools can be called by Python in a code execution container. A tool_use block identifies the calling code tool in caller.tool_id. The client returns tool_result with the child tool_use_id. The program can filter the intermediate data before it prints a result.',
    example:
      'Town example: Koko can await four read tools and print the matching slips. A failed Moon read still needs a response or error at the right child call.',
    link: 'https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling',
  },
  cloudflare: {
    name: 'Cloudflare · Code Mode',
    body: 'Cloudflare describes exposing MCP tools as JavaScript APIs in an isolate. Calls travel by RPC to the agent runtime. The implementation in the original article passes logged output back to the agent.',
    example:
      'Town example: the counting function gets ledger rows through a tool interface. The clerk only sees what the function sends back.',
    link: 'https://blog.cloudflare.com/code-mode/',
  },
};
const empty = () => ({
  floor: 0,
  stamps: [],
  history: [[], [], []],
  picks: [null, null, null],
  last: null,
});
let save = empty(),
  actual = null,
  step = 0,
  busy = false;
try {
  const s = JSON.parse(localStorage.getItem(key));
  if (
    s &&
    Array.isArray(s.stamps) &&
    s.stamps.length <= 3 &&
    s.stamps.every((r, i) => r.config.floor === i && assess(r).pass) &&
    Array.isArray(s.history) &&
    s.history.length === 3 &&
    s.history.every(
      (a) =>
        Array.isArray(a) &&
        a.every(
          (r) =>
            floors[r.config.floor] &&
            Object.hasOwn(routes, r.config.route) &&
            Array.isArray(r.report.missing),
        ),
    ) &&
    Array.isArray(s.picks) &&
    Number.isInteger(s.floor) &&
    s.floor >= 0 &&
    s.floor < 3 &&
    s.floor <= s.stamps.length
  )
    save = s;
} catch {}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(save));
    if (save.stamps.length === 3) localStorage.setItem(stampKey, 'true');
  } catch {}
}
function el(tag, text) {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
}
function setBusy(b) {
  busy = b;
  $('send').disabled = b;
  $('routes').disabled = b;
  $('evidence').disabled = b;
  $('retry').disabled = b;
  map();
}
function map() {
  $('map').replaceChildren(
    ...floors.map((f, i) => {
      const button = el('button', (save.stamps[i] ? '✦ ' : '') + (i + 1) + ' · ' + names[i]);
      button.dataset.floor = i;
      button.disabled = busy || i > save.stamps.length;
      if (i === save.floor) button.setAttribute('aria-current', 'step');
      return button;
    }),
  );
}
function floorView() {
  const i = save.floor,
    f = floors[i];
  map();
  $('floor-no').textContent =
    'Floor ' + (i + 1) + ' of 3 · ' + (i === 2 ? 'Advanced' : 'Intermediate');
  $('title').textContent = f.name;
  $('story').textContent = stories[i];
  $('goal').textContent = f.goal;
  $('lesson').textContent = lessons[i];
  $('mural').style.backgroundPositionX = i * 50 + '%';
  $('mural').setAttribute('aria-label', f.monster + ' and the cat explorers in ' + f.name);
  $('reward').textContent = save.stamps[i]
    ? '✦ ' + f.reward
    : save.stamps.length + ' / 3 dungeon seals';
  const config =
    save.picks[i] ||
    configFor(i, i === 0 ? 'sequence' : i === 1 ? 'batch' : 'program', 'slips', 'none');
  const chosen = configFor(i, config.route, config.evidence, config.retry);
  $('routes').replaceChildren(
    el('legend', 'Who calls the tools?'),
    ...Object.entries(routes)
      .filter(([id]) => i > 0 || id !== 'program')
      .map(([id, label]) => {
        const row = el('label', ''),
          radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'route';
        radio.value = id;
        radio.checked = id === chosen.route;
        row.append(radio, ' ', el('b', label), el('small', routeHelp[id]));
        return row;
      }),
  );
  $('evidence').value = chosen.evidence;
  $('retry').value = chosen.retry;
  $('fold-setting').hidden = i === 0;
  $('retry-setting').hidden = i !== 2;
  $('status').textContent = 'Choose a kit, then send the cats to the stalls.';
  $('judgment').textContent = '';
  $('results').hidden = $('trace').hidden = true;
  actual = null;
  historyView();
}
function picks() {
  return configFor(
    save.floor,
    document.querySelector('[name=route]:checked').value,
    $('evidence').value,
    $('retry').value,
  );
}
function changed() {
  save.picks[save.floor] = picks();
  save.last = null;
  persist();
  actual = null;
  $('results').hidden = $('trace').hidden = true;
  $('status').textContent = 'Kit changed. Send the cats to measure this route.';
}
function kit(c) {
  return (
    routes[c.route] +
    ' · ' +
    (c.evidence === 'slips' ? 'slips' : 'total only') +
    (c.floor === 2 ? ' · ' + summaries[c.retry] : '')
  );
}
function historyView() {
  const list = save.history[save.floor];
  $('comparison').hidden = !list.length;
  $('attempts').replaceChildren(
    ...list.map((r) => {
      const tr = document.createElement('tr');
      for (const value of [
        kit(r.config),
        r.turns,
        r.calls,
        r.visibleBytes,
        checkReport(save.floor, r.report).proven + '/4',
      ])
        tr.append(el('td', value));
      return tr;
    }),
  );
}
function viewRun(r) {
  $('seal-game').hidden = true;
  actual = r;
  step = 0;
  $('results').hidden = $('trace').hidden = false;
  $('result-title').textContent =
    r.report.status === 'partial' ? 'A ledger is missing' : 'The cats returned';
  $('result-route').textContent = routes[r.config.route];
  $('stats').replaceChildren(
    ...[
      [r.turns, 'Clerk decisions'],
      [r.calls, 'Tool calls'],
      [r.visibleBytes.toLocaleString('en-US'), 'Result bytes to clerk'],
      [r.peak, 'Peak simultaneous reads'],
    ].map(([v, label]) => {
      const n = el('div', '');
      n.append(el('strong', v), label);
      return n;
    }),
  );
  $('tally').textContent =
    (r.report.status === 'partial' ? 'Known subtotal: ' : 'Festival total: ') +
    r.report.total +
    ' ' +
    r.config.design +
    ' fans. ' +
    r.toolBytes.toLocaleString('en-US') +
    ' bytes returned from the tools.';
  $('hall-results').replaceChildren(
    ...(r.report.halls || []).map((h) =>
      el('p', h.stall + ' · ' + h.units + ' fans · ' + h.slips.join(', ')),
    ),
  );
  if (!r.report.halls)
    $('hall-results').append(el('p', 'Only a total came back. The keeper has no stall slips.'));
  if (r.report.missing.length)
    $('hall-results').append(el('p', 'Missing: ' + r.report.missing.join(', ')));
  $('offer').hidden = false;
  $('next').hidden = true;
  $('judgment').textContent = '';
  $('events').replaceChildren(
    ...r.trace.map((e, i) => {
      const o = el('option', i + 1 + ' · ' + eventLabel(e));
      o.value = i;
      return o;
    }),
  );
  eventView();
  historyView();
}
function eventLabel(e) {
  return (
    {
      turn: 'Clerk · ',
      call: 'Call #' + e.id + ' · ',
      reply: 'Reply #' + e.id + ' · ',
      fold: 'Program · ',
    }[e.type] + e.label
  );
}
function eventView() {
  const r = actual,
    e = r.trace[step];
  $('events').value = step;
  $('step-count').textContent = step + 1 + ' / ' + r.trace.length;
  const who =
    e.type === 'turn'
      ? ['model']
      : e.type === 'call'
        ? [r.config.route === 'program' ? 'program' : 'model', 'tool']
        : e.type === 'reply'
          ? ['tool', e.to]
          : ['program', 'model'];
  for (const node of document.querySelectorAll('[data-node]')) {
    node.classList.toggle('active', who.includes(node.dataset.node));
    node.classList.toggle(
      'bypass',
      node.dataset.node === 'program' && r.config.route !== 'program',
    );
  }
  const detail =
    e.type === 'reply'
      ? ' · ' + (e.ok ? 'OK' : 'temporary failure') + ' · ' + e.bytes + ' bytes to the ' + e.to
      : e.type === 'fold'
        ? ' · ' + e.bytes + ' bytes to the clerk'
        : '';
  $('event').textContent = eventLabel(e) + detail;
  const contents = e.type === 'reply' ? r.responses[e.id] : e.type === 'fold' ? r.report : e;
  $('payload').textContent = JSON.stringify(contents, null, 2);
  $('prev-msg').disabled = step === 0;
  $('next-msg').disabled = step === r.trace.length - 1;
}
async function send(c, restore = false) {
  if (busy) return;
  setBusy(true);
  $('offer').hidden = true;
  $('results').hidden = $('trace').hidden = true;
  $('status').textContent = 'Michi is opening the stall map…';
  try {
    const result = await run(c, (e) => {
      $('status').textContent = eventLabel(e);
    });
    const record = receipt(result);
    if (!restore) {
      const history = save.history[c.floor],
        same = history.findIndex((old) => kit(old.config) === kit(c));
      if (same >= 0) history.splice(same, 1);
      history.push(record);
    }
    save.picks[c.floor] = c;
    save.last = record;
    persist();
    viewRun(result);
    if (!restore) {
      $('result-title').tabIndex = -1;
      $('result-title').focus();
    }
    $('status').textContent = 'The cats returned. Inspect the evidence and offer their tally.';
  } catch {
    actual = null;
    $('status').textContent = 'The worker could not finish this expedition. Send the kit again.';
  } finally {
    setBusy(false);
  }
}
function offer() {
  if (!actual || busy) return;
  const verdict = assess(actual);
  $('judgment').textContent = verdict.reason;
  $('offer').hidden = true;
  if (!verdict.pass) return;
  const prompts = [
    'Stamp the message that first named all four stalls.',
    'Stamp the packet the moth can carry that proves every stall’s subtotal.',
    'Stamp the reply that recovered the missing Moon ledger.',
  ];
  $('judgment').textContent =
    'The tally meets the floor’s rules. The keeper unfolds three messages from this run.';
  $('seal-prompt').textContent = prompts[save.floor];
  $('seal-game').hidden = false;
  $('seal-hint').textContent = '';
  $('seal-cards').replaceChildren(
    ...sealCards(actual).map((c, i) => {
      const msg = c.event,
        b = el('button', '');
      b.dataset.seal = c.key;
      b.append(
        el('span', ['❖', '❀', '✧'][i]),
        el('b', eventLabel(msg)),
        el(
          'small',
          msg.type === 'call'
            ? 'Waiting for a result'
            : msg.type === 'fold'
              ? msg.bytes + ' bytes · to clerk'
              : (msg.ok ? 'Read succeeded' : 'Read failed') + ' · ' + msg.bytes + ' bytes',
        ),
      );
      return b;
    }),
  );
  $('seal-prompt').focus();
}
$('seal-cards').onclick = (e) => {
  const b = e.target.closest('[data-seal]');
  if (!b || !actual || $('seal-game').hidden) return;
  const card = sealCards(actual).find((c) => c.key === b.dataset.seal);
  if (!card) return;
  step = actual.trace.indexOf(card.event);
  eventView();
  if (!card.correct) {
    const why =
      save.floor === 0
        ? card.event.type === 'call'
          ? 'A request has no stall names yet.'
          : 'This ledger arrived after the map had already named the stalls.'
        : save.floor === 1
          ? card.event.label === 'Stall map'
            ? 'The map names stalls but gives no counts.'
            : 'One raw ledger covers only one stall. Follow the folded output.'
          : card.event.ok
            ? 'This stall already answered on the first visit.'
            : 'The failed reply explains the gap. Find the later successful reply from Moon.';
    $('seal-hint').textContent = why;
    return;
  }
  if (save.floor === save.stamps.length) save.stamps.push({ ...receipt(actual), seal: card.key });
  persist();
  map();
  $('seal-game').hidden = true;
  $('reward').textContent = '✦ ' + floors[save.floor].reward;
  $('judgment').textContent =
    assess(actual).reason +
    (save.floor === 2 ? ' All three dungeon seals are in your notebook.' : '');
  $('judgment').tabIndex = -1;
  $('judgment').focus();
  $('next').hidden = save.floor === 2;
};
function enter(i) {
  if (busy || !Number.isInteger(i) || i < 0 || i >= 3 || i > save.stamps.length) return;
  save.floor = i;
  save.last = null;
  persist();
  floorView();
  $('title').tabIndex = -1;
  $('title').focus();
}
$('map').onclick = (e) => {
  const b = e.target.closest('[data-floor]');
  if (b) enter(+b.dataset.floor);
};
$('routes').onchange = changed;
$('retry').onchange = changed;
$('evidence').onchange = changed;
$('send').onclick = () => send(picks());
$('next').onclick = () => enter(save.floor + 1);
$('offer').onclick = offer;
$('adjust').onclick = () => document.querySelector('[name=route]:checked').focus();
$('inspect').onclick = () => $('events').focus();
$('events').onchange = () => {
  step = +$('events').value;
  eventView();
};
$('prev-msg').onclick = () => {
  step--;
  eventView();
};
$('next-msg').onclick = () => {
  step++;
  eventView();
};
function provider(id) {
  const p = providers[id];
  const a = el('a', 'Read the original documentation ↗');
  a.href = p.link;
  $('provider-note').replaceChildren(el('h3', p.name), el('p', p.body), el('p', p.example), a);
  document
    .querySelectorAll('[data-provider]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.provider === id));
}
$('providers').onclick = (e) => {
  const b = e.target.closest('[data-provider]');
  if (b) provider(b.dataset.provider);
};
$('code').textContent = dispatch.toString() + '\n\n' + fold.toString();
$('download').onclick = () => {
  const body = JSON.stringify(
    { lab: 'Tengu Ledger Dungeon', stamps: save.stamps, last: save.last },
    null,
    2,
  );
  const url = URL.createObjectURL(new Blob([body], { type: 'application/json' })),
    link = document.createElement('a');
  link.href = url;
  link.download = 'tengu-notebook.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};
const flow = document.createElement('town-flow');
flow.model = TenguFlow;
$('flow').append(flow);
provider('openai');
floorView();
setBusy(false);
if (save.last?.config.floor === save.floor) await send(save.last.config, true);
