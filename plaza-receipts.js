/* A review is attached to a finished shift. Experiments use a copy of its endpoint. */
window.PlazaReceipts = (() => {
  'use strict';
  const desk = document.getElementById('receipt-desk');
  const sheet = document.getElementById('receipt-sheet');
  const cache = new Map();
  const memoryOnly = new Set();
  const key = room => 'miko-plaza-receipt-v1/' + room;
  const names = ['Moon', 'Sun'];
  function newLog() {
    return {sequence: 0, witness: {}, recent: []};
  }
  function record(log, kind, text) {
    const event = {step: ++log.sequence, kind, text};
    log.witness[kind] = event;
    log.recent.push(event);
    if (log.recent.length > 24) log.recent.shift();
  }
  function read(room) {
    if (memoryOnly.has(room)) return cache.get(room);
    try {
      const raw = localStorage.getItem(key(room));
      if (raw) {
        const value = JSON.parse(raw);
        const r = window.Playhouse.rooms[room]?.rounds[value.shift];
        if (value.version === 1 && value.room === room && r && typeof value.id === 'string' &&
            value.end && Array.isArray(value.events) && Array.isArray(value.solved) &&
            accepts(room,r,value.end) && caseFor(value).choices.every(kind =>
              value.events.some(e => e.kind === kind && Number.isInteger(e.step) && typeof e.text === 'string')) &&
            value.events.at(-1)?.kind === 'accepted') return value;
      }
    } catch {}
    return cache.get(room);
  }
  function save(value) {
    cache.set(value.room, value);
    try {
      localStorage.setItem(key(value.room), JSON.stringify(value)); memoryOnly.delete(value.room);
    } catch { memoryOnly.add(value.room); }
  }
  function complete(room, session, message) {
    const log = session.log;
    record(log, 'accepted', message);
    const all = [...Object.values(log.witness), ...log.recent];
    const events = [...new Map(all.map(e => [e.step, e])).values()].sort((a,b) => a.step - b.step);
    let end;
    if (room === 'bakery') end = {ticket: session.observed, filling: session.baked};
    if (room === 'tea') end = {request: session.observed, cards: [...session.packed]};
    if (room === 'post') end = {receipts: names.filter((_,i) => session.routes[i] === 0), beat: session.clock};
    save({version: 1, id: crypto.randomUUID?.() || String(Date.now()) + Math.random(), room,
      shift: session.index, totalEvents: log.sequence, events, end, solved: []});
    show(room, true);
  }
  function accepts(room, round, end) {
    if (room === 'bakery') return end.ticket && end.filling === round.bun;
    if (room === 'tea') {
      const used = end.cards.reduce((n, i) => n + round.cards[i][1], 0);
      return end.request && used < round.capacity && round.need.every(i => end.cards.includes(i));
    }
    return end.beat <= round.deadline && names.every(n => end.receipts.includes(n));
  }
  function caseFor(value) {
    const r = window.Playhouse.rooms[value.room].rounds[value.shift], end = value.end;
    if (value.room === 'bakery') {
      const other = r.bun === 'Plum' ? 'Honey' : 'Plum';
      return {takeaway: 'You matched a golden '+r.bun.toLowerCase()+' bun to '+r.guest+'’s live ticket. The guest’s signature told you when to stop.',
        outside: 'A parcel agent can close a delivery when the carrier returns a matching delivery scan.',
        question: 'Which entry proves that ' + r.guest + ' actually received the bun?',
        choices: ['ticket','accepted','baked'], target: 'accepted',
        hint: 'Reading an order and lifting a bun both happen before the guest decides.',
        tests: [
          ['Bake ' + other.toLowerCase() + ' for the same guest', {...end, filling: other}, r.guest + ' ordered ' + r.bun.toLowerCase() + '. The filling would no longer match.'],
          ['Read the same ticket a second time', {...end, ticket: true}, 'The ticket still asks for ' + r.bun.toLowerCase() + ' and the delivered filling still matches.']
        ]};
    }
    if (value.room === 'tea') {
      const menu = r.need.at(-1);
      return {takeaway: 'You kept the guest’s constraints and the current menu, then reserved room for the reply.',
        outside: 'A support agent can pack the user’s question and current return policy into its context and reserve tokens for the answer.',
        question: 'Which packed card supplied the current evidence for ' + r.guest + '’s answer?',
        choices: ['request','pack-'+r.need[0],'pack-'+menu], target: 'pack-'+menu,
        hint: 'The request tells you what to answer. Find the card with the current menu or prices.',
        tests: [
          ['Reverse the order of the same cards', {...end, cards:[...end.cards].reverse()}, 'All required cards still fit. In this tray game their order has no effect on the rule.'],
          ['Return the current menu to the shelf', {...end, cards:end.cards.filter(i => i !== menu)}, 'The tray loses the current evidence for the answer.']
        ]};
    }
    return {takeaway: 'You dispatched two workers and waited for one receipt from each route before stamping their shared job.',
      outside: 'A research coordinator can wait for the inventory lookup and the price lookup before publishing a quote.',
      question: 'Which entry proves the Sun worker finished its assignment?',
      choices: ['dispatch-1','arrival-1','arrival-0'], target: 'arrival-1',
      hint: 'Dispatch starts a job. Check the route name on the returned receipt.',
      tests: [
        ['Give the desk two Moon receipts', {...end, receipts:['Moon','Moon']}, 'Counting two slips loses the route identity. The desk still needs Sun.'],
        ['Hand the same receipts to the desk in reverse order', {...end, receipts:[...end.receipts].reverse()}, 'Both route names are still present at beat '+end.beat+'. The workers keep their original dispatch times.']
      ]};
  }
  function element(tag, text, className) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  }
  function button(parent, label, act, id) {
    const b = element('button', label);
    b.type = 'button'; b.dataset.receipt = id; b.onclick = act; parent.append(b); return b;
  }
  function show(room, open = false) {
    const value = room && read(room);
    desk.hidden = !value;
    desk.open = !!value && open;
    sheet.replaceChildren();
    if (!value) return;
    desk.querySelector('summary').textContent = open ? 'Michi’s receipt detective' : 'Reopen your last shift · Michi’s receipt detective';
    const c = caseFor(value), r = window.Playhouse.rooms[room].rounds[value.shift];
    const title = element('h3', 'What did your shift prove?');
    const caseLabel = element('p', window.Playhouse.rooms[room].title + ' · ' + (r.guest || r.title), 'case-label');
    const timeline = element('ol', undefined, 'receipt-timeline');
    const choices = c.choices.map(kind => value.events.findLast(e => e.kind === kind)).sort((a,b) => a.step - b.step);
    const flow = element('ol', undefined, 'receipt-flow');
    flow.setAttribute('aria-label','Milestones from this shift, in the order they happened');
    const kinds = room === 'bakery' ? ['ticket','baked','accepted'] :
      room === 'tea' ? ['request','pack-'+r.need.at(-1),'accepted'] : ['arrival-0','arrival-1','accepted'];
    const labels = {ticket:'Ticket read', baked:'Bun lifted', request:'Note read', accepted:'Accepted',
      'arrival-0':'Moon returned', 'arrival-1':'Sun returned'};
    const milestones = kinds.map(k => value.events.findLast(e => e.kind === k)).sort((a,b) => a.step - b.step);
    for (const e of milestones) flow.append(element('li','#'+e.step+' '+(labels[e.kind] || 'Menu packed')));
    const history = element('details'), summary = element('summary', 'Read the shift log ('+value.events.length+' of '+value.totalEvents+' events)');
    for (const e of value.events) {
      const li = element('li', e.text); li.value = e.step; timeline.append(li);
    }
    history.append(summary, element('p','You made the decisions in this browser simulation. The log keeps the latest 24 events and the last entry of each action type.'), timeline);
    const question = element('fieldset'), legend = element('legend', c.question);
    const status = element('p'); status.setAttribute('role','status');
    question.append(legend);
    const lab = element('div', undefined, 'receipt-lab');
    const badge = element('p', undefined, 'receipt-badge');
    const link = element('a','Read Koko’s field letter'); link.href = 'field-note-120.html';
    function remember(id) {
      const latest = read(room);
      if (!latest || latest.id !== value.id) {
        show(room,true); return false;
      }
      value.solved = [...new Set([...latest.solved, id])];
      save(value); return true;
    }
    function update() {
      lab.hidden = !value.solved.includes('clue');
      const finished = value.solved.includes('change0') && value.solved.includes('change1');
      badge.textContent = finished ? '✦ Detective paw earned · You traced the outcome and tested both changes.' : '';
      badge.hidden = !finished;
      for (const b of question.querySelectorAll('button')) b.disabled = value.solved.includes('clue');
      for (const row of lab.querySelectorAll('fieldset')) {
        const i = Number(row.dataset.test);
        if (!value.solved.includes('change'+i)) continue;
        const predicted = accepts(room,r,c.tests[i][1]);
        row.querySelector('output').textContent = (predicted ? 'Accepted. ' : 'Stays open. ') + c.tests[i][2];
        for (const b of row.querySelectorAll('button')) b.disabled = true;
      }
      if (value.solved.includes('clue')) status.textContent = 'Clue found · ' + choices.find(e => e.kind === c.target).text;
    }
    for (const e of choices) {
      button(question,'#'+e.step+' · '+e.text, () => {
        if (e.kind !== c.target) { status.textContent = c.hint; return; }
        if (remember('clue')) { update(); lab.querySelector('button:not(:disabled)')?.focus(); }
      },e.kind);
    }
    lab.append(element('h4','Change one fact'), element('p','Predict what the room would do. Your original stamp stays in your passport.'));
    c.tests.forEach(([label, changed], i) => {
      const row = element('fieldset'); row.dataset.test = i;
      const result = element('output'); result.setAttribute('aria-live','polite');
      row.append(element('legend',label));
      for (const yes of [true,false]) {
        button(row,yes?'Accept the job':'Keep it open', () => {
          if (yes !== accepts(room, r, changed)) { result.textContent = 'Try again. '+c.tests[i][2]; return; }
          if (remember('change'+i)) {
            update();
            const next = lab.querySelector('button:not(:disabled)') || exportButton;
            next.focus({preventScroll:true});
          }
        },(yes?'accept':'open')+i);
      }
      row.append(result); lab.append(row);
    });
    const exportButton = button(sheet, 'Save this receipt as JSON', () => {
      const a = element('a');
      const url = URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
      a.href = url; a.download = 'miko-'+room+'-receipt.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(url),1000);
    }, 'export');
    const bridge = element('p','Outside town · '+c.outside);
    sheet.replaceChildren(caseLabel,title,element('p',c.takeaway),flow,bridge,history,question,status,lab,badge,exportButton,link);
    update();
  }
  return {newLog, record, complete, show};
})();
