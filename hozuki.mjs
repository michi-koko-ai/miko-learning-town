const byId = (id) => document.getElementById(id);
const prefix = 'miko-hozuki-v1/';
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(prefix + key));
  } catch {
    return null;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
  } catch {}
}
const orders = [
  { stall: 'plum', watch: 'dusk', need: 3, title: 'Three friends at Plum' },
  { stall: 'reed', watch: 'dusk', need: 3, title: 'The reed flute parade' },
  { stall: 'moon', watch: 'dusk', need: 1, title: 'One firefly at Moon' },
  { stall: 'reed', watch: 'moonrise', need: 2, title: 'A late party at Reed' },
];
const floors = [
  'Choose a tool for the crossing',
  'Build a call the keeper understands',
  'Light the path with evidence',
];
const goals = [
  byId('goal').textContent,
  'Learn how a harness calls a tool. Build a request, send it and read the returned observation. A rejected input tells you what to fix.',
  'Learn to use a tool result. Match its stall and watch to the party, then hang one available lantern for each traveler you can light.',
];
const captions = [
  'Michi unrolls the keeper’s list. Which tool can answer a question about stock?',
  'Koko stamps the call slip. Only the keeper’s reply can supply a count.',
  'The moth checks each party at the bridge. Decorative lights stay on the stall.',
];
const chain = [
  'Model proposes',
  'Harness sends',
  'Tool returns',
  'Agent decides',
];
const panels = ['sign-floor', 'workshop-floor', 'bridge-floor'];
const proper = (name) => name[0].toUpperCase() + name.slice(1);
function note(message) {
  byId('feedback').textContent = message;
}
let data;
try {
  const result = await fetch('hozuki-runs.json');
  if (!result.ok) throw new Error('Lantern ledger unavailable');
  data = await result.json();
} catch (error) {
  note('The keeper’s records could not load. Reload to reopen the cavern.');
  byId('list').disabled = true;
  byId('list').textContent = 'Keeper’s ledger unavailable';
  throw error;
}
const stock = data.tools.read_stock;
function count(key, max) {
  const value = read(key);
  return Number.isInteger(value) ? Math.max(0, Math.min(max, value)) : 0;
}
let unlocked = count('floor', 2);
let completed = count('crossings', orders.length);
let floor = unlocked;
let slip = null,
  lit = 0,
  settled = false;
const awarded = () => completed === orders.length;
const order = () => orders[Math.min(completed, orders.length - 1)];
function showFlow(index) {
  byId('flow').innerHTML = chain
    .map(
      (label, i) =>
        '<li' +
        (i === index ? ' aria-current="step"' : '') +
        '><span>' +
        label +
        '</span></li>',
    )
    .join('');
}
function enter(next, focus = true) {
  if (next > unlocked) return;
  floor = next;
  panels.forEach((id, i) => {
    byId(id).hidden = i !== floor;
  });
  document.querySelectorAll('[data-floor], [data-map]').forEach((b) => {
    const i = Number(b.dataset.floor ?? b.dataset.map);
    b.disabled = i > unlocked;
    if (b.hasAttribute('data-floor'))
      b.setAttribute('aria-pressed', String(i === floor));
    else if (i === floor) b.setAttribute('aria-current', 'location');
    else b.removeAttribute('aria-current');
  });
  byId('floor-title').textContent = floors[floor];
  byId('goal').textContent = goals[floor];
  byId('caption').textContent = captions[floor];
  byId('travelers').hidden = floor !== 2;
  showFlow([0, 1, 3][floor]);
  note('');
  if (floor === 2) drawBridge();
  if (focus) byId('floor-title').focus();
}
function unlock(next) {
  unlocked = Math.max(next, unlocked);
  save('floor', unlocked);
  enter(next);
}
document.querySelectorAll('[data-floor], [data-map]').forEach((b) => {
  b.onclick = () => enter(Number(b.dataset.floor ?? b.dataset.map));
});
byId('list').onclick = () => {
  byId('manifest').hidden = false;
  note(
    'Listing tools reveals their names and descriptions. Which one can read the ledger?',
  );
};
for (const tool of [data.tools.describe_lantern, stock]) {
  const button = document.createElement('button');
  button.dataset.tool = tool.name;
  const name = document.createElement('b');
  name.textContent = tool.name;
  const description = document.createElement('small');
  description.textContent = tool.description;
  button.append(name, description);
  byId('tool-cards').append(button);
  button.onclick = () => {
    const lore = tool.name === 'describe_lantern';
    byId('lore-answer').hidden = false;
    byId('lore-answer').textContent = lore
      ? data.lore.content[0].text
      : 'Stock tool selected. It needs the stall and watch before it can return a count.';
    byId('to-workshop').hidden = lore;
    showFlow(lore ? 2 : 0);
    note(
      lore
        ? 'The description answers a color question. What tool would tell the moth how many lights can leave the stall?'
        : 'Michi has a proposal. Next the harness must send a valid call.',
    );
  };
}
byId('to-workshop').onclick = () => unlock(1);
const schema = stock.inputSchema;
byId('input-hint').textContent =
  'Required fields · ' +
  schema.required.join(' and ') +
  '. Allowed watches · ' +
  schema.properties.watch.enum.join(' or ') +
  '.';
function proposal() {
  byId('proposal').textContent =
    'read_stock(' +
    JSON.stringify({
      [byId('field').value]: 'plum',
      watch: byId('first-watch').value,
    }) +
    ')';
  byId('first-response').hidden = byId('to-bridge').hidden = true;
  note('');
  showFlow(1);
}
byId('field').onchange = byId('first-watch').onchange = proposal;
function receipt(container, result) {
  const card = document.createElement('div');
  card.className = 'slip';
  const name = document.createElement('strong');
  const summary = document.createElement('p');
  if (result.isError) {
    name.textContent = 'Tool error · no stock slip';
    summary.textContent =
      'Repair the call using the required field names and the accepted watch values.';
  } else {
    const r = result.structuredContent;
    name.textContent = proper(r.stall) + ' · ' + proper(r.watch);
    summary.textContent =
      r.ready + ' ready to borrow · ' + r.display + ' on display';
  }
  const details = document.createElement('details');
  const label = document.createElement('summary');
  label.textContent = 'Inspect the MCP result';
  const code = document.createElement('pre');
  code.textContent = JSON.stringify(result, null, 2);
  details.append(label, code);
  card.append(name, summary, details);
  container.replaceChildren(card);
  container.hidden = false;
}
byId('send').onclick = () => {
  const errors = [];
  if (byId('field').value !== 'stall') errors.push('shop');
  if (byId('first-watch').value !== 'dusk') errors.push('anytime');
  const result = errors.length
    ? data.errors[errors.join('-')]
    : data.receipts['plum/dusk'];
  receipt(byId('first-response'), result);
  byId('to-bridge').hidden = result.isError;
  showFlow(2);
  note(
    result.isError
      ? 'The recorded call failed input validation. Open its result to see which fields the server rejected.'
      : 'Two lanterns are available at Plum. Six are decorations. The stock lookup succeeded.',
  );
};
byId('to-bridge').onclick = () => unlock(2);
for (const field of ['stall', 'watch']) {
  const select = byId(field);
  for (const value of schema.properties[field].enum)
    select.add(new Option(proper(value), value));
  select.onchange = () => {
    note(
      'The selector prepares the next request. Read stock to get a slip for that choice.',
    );
  };
}
function resetRack() {
  slip = null;
  lit = 0;
  settled = false;
  byId('travelers').classList.remove('crossed');
  byId('caption').textContent = captions[2];
  byId('active-slip').replaceChildren();
}
function drawBridge() {
  const current = order();
  const done = awarded();
  byId('night-count').textContent = done
    ? 'Four parties helped'
    : 'Party ' + (completed + 1) + ' of ' + orders.length;
  byId('order-title').textContent = done
    ? 'The keeper opens the bridge'
    : current.title;
  byId('order-text').textContent = done
    ? 'Each party received a decision based on its own stock slip.'
    : proper(current.stall) +
      ' stall · ' +
      proper(current.watch) +
      ' · ' +
      current.need +
      (current.need === 1
        ? ' traveler needs one light.'
        : ' travelers need one light each.');
  byId('reward').hidden = !done;
  byId('bridge-tools').hidden = done;
  if (done)
    byId('caption').textContent =
      'Michi rings the keeper’s glow bell. The moth stamps four tiny lanterns into Koko’s crossing book.';
  byId('next-party').hidden = !settled || done;
  for (const id of [
    'stall',
    'watch',
    'lookup',
    'hang',
    'unhang',
    'cross',
    'wait',
  ])
    byId(id).disabled = settled || done;
  const lights = byId('lights');
  lights.replaceChildren();
  for (let i = 0; i < current.need; i++) {
    const light = document.createElement('span');
    light.className = 'lantern' + (i < lit ? ' on' : '');
    lights.append(light);
  }
  lights.setAttribute(
    'aria-label',
    lit + ' of ' + current.need + ' bridge lights lit',
  );
}
function matching() {
  if (!slip) {
    note(
      'Read the stock tool before deciding. The keeper needs evidence for this party.',
    );
    return false;
  }
  if (slip.stall !== order().stall || slip.watch !== order().watch) {
    note(
      'This slip belongs to ' +
        proper(slip.stall) +
        ' at ' +
        slip.watch +
        '. Read the stall and watch on this party’s ticket.',
    );
    return false;
  }
  return true;
}
byId('lookup').onclick = () => {
  const result = data.receipts[byId('stall').value + '/' + byId('watch').value];
  slip = result.structuredContent;
  lit = 0;
  receipt(byId('active-slip'), result);
  showFlow(2);
  drawBridge();
  note(
    slip.ready === 0
      ? 'The tool succeeded and returned zero available lights. Its display lanterns stay here.'
      : 'Match this slip to the ticket, then hang the lights the travelers can borrow.',
  );
};
byId('hang').onclick = () => {
  if (!matching()) return;
  if (lit >= Math.min(slip.ready, order().need)) {
    note(
      lit === order().need
        ? 'Each traveler already has a lantern.'
        : 'Every borrowable lantern is on a hook. The display lanterns stay with the keeper.',
    );
    return;
  }
  lit++;
  drawBridge();
  showFlow(3);
  note(lit + ' of ' + order().need + ' travelers have a light.');
};
byId('unhang').onclick = () => {
  lit = Math.max(0, lit - 1);
  drawBridge();
  note(lit + ' lights on the bridge.');
};
function decide(cross) {
  if (!matching()) return;
  if (lit < Math.min(slip.ready, order().need)) {
    note('Hang the ready lanterns first to see how many travelers have light.');
    return;
  }
  if (cross !== (lit === order().need)) {
    note(
      cross
        ? 'A traveler would enter the dark. Wait for enough borrowable lanterns.'
        : 'Every traveler has a light. Guide this party across.',
    );
    return;
  }
  settled = true;
  byId('travelers').classList.toggle('crossed', cross);
  byId('caption').textContent = cross
    ? 'The parade pads across the bridge with one warm light for every traveler.'
    : 'The travelers tuck in beside Michi’s stall while the moth keeps the shelter lit.';
  save('crossings', completed + 1);
  if (completed + 1 === orders.length) {
    completed++;
    save('stamp/cavern', true);
  }
  showFlow(3);
  drawBridge();
  note(
    cross
      ? 'The moth waves the party across. Every traveler carries a verified light.'
      : 'The moth opens the shelter. Waiting is the right answer for this stock slip.',
  );
}
byId('cross').onclick = () => decide(true);
byId('wait').onclick = () => decide(false);
byId('next-party').onclick = () => {
  completed++;
  save('crossings', completed);
  resetRack();
  drawBridge();
  note('A new party brings a new ticket. Ask the keeper for its record.');
};
byId('replay').onclick = () => {
  completed = 0;
  save('crossings', completed);
  resetRack();
  drawBridge();
  note(
    'The bridge reopens for four more crossings. Your Glow Bell stays in the town passport.',
  );
};
byId('server-code').textContent = data.serverCode;
byId('client-code').textContent = data.clientCode;
for (const party of orders) {
  const { ready } =
    data.receipts[party.stall + '/' + party.watch].structuredContent;
  const row = document.createElement('li');
  row.textContent =
    proper(party.stall) +
    ' at ' +
    party.watch +
    ' · ' +
    ready +
    ' ready for ' +
    party.need +
    (party.need === 1 ? ' traveler' : ' travelers') +
    (ready >= party.need ? ' → cross' : ' → shelter');
  byId('crossing-book').append(row);
}
proposal();
enter(floor, false);
byId('list').textContent = 'Unroll the keeper’s tool list';
byId('list').disabled = false;
