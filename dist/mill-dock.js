const MillDock = (function () {
  const E = MillEngine;
  function boat(phase) {
    return `<div class="towpath" aria-hidden="true"><span class="pier west">A</span><div class="skiff p${phase}"><span>⚑</span><i>◆ ◆</i></div><span class="pier east">B</span></div>`;
  }
  function start() {
    return { order: 0, onA: [0, 1], pick: null, seals: [], report: null };
  }
  function goal(d) {
    return E.orders[d.order].mixed ? 6 : 4;
  }
  function view(d, btn) {
    if (!d)
      return `<section class="harbor-master"><h2>Move the potters</h2><p>The town has three more orders. Keep every token’s chosen experts and try moving their benches between the two docks.</p>${btn('openDock', 'Play the dockmaster challenge')}</section>`;
    const f = E.placement(d.order, d.onA),
      o = E.orders[d.order],
      pair = (xs) => xs.map((i) => E.names[i]).join(' + ');
    return `<section class="harbor-master"><small>Dockmaster’s ledger · ${d.seals.length} / 3 orders</small><h2>${o.name}</h2><p>Dock A has ${o.mixed ? 'three' : 'four'} tokens for ${pair(o.a)}. Dock B has ${o.mixed ? 'three' : 'four'} for ${pair(o.b)}. ${o.mixed ? 'Each dock also has one token for the other pair. ' : ''}Finish in ${goal(d)} ticks. Each dock holds two pots.</p><p>Pick a pot on each shore to exchange their benches. Ring the bell to run the fixed routes.</p><div class="seats">${[0, 1].map((side) => `<div><b>Dock ${side ? 'B' : 'A'}</b>${E.names.map((n, i) => (d.onA.includes(i) === !side ? btn('seat', n, i, `aria-pressed="${d.pick === i}"`) : '')).join('')}</div>`).join('')}</div>${btn('testDock', 'Ring the dockmaster’s bell')} ${d.report !== null ? `<p class="port-report">Trip ${f.trip} + work ${f.compute} + home ${f.trip} = <b>${f.clock} ticks</b>. ${f.remote} remote assignments. Bench loads ${f.loads.join(', ')}. All 16 original expert choices kept.</p>` : ''}${d.seals.includes(d.order) ? `<p>❖ ${o.name} sealed.</p>${d.order < 2 ? btn('nextDock', 'Collect the next order') : '<strong>Three orders delivered. Koko hangs your dockmaster pennant!</strong>'}` : ''}</section>`;
  }
  function action(d, a, n) {
    if (a === 'seat') {
      d.report = null;
      if (d.pick === null || d.onA.includes(d.pick) === d.onA.includes(n)) {
        d.pick = d.pick === n ? null : n;
        return 'Choose a pot on the opposite shore.';
      }
      const home = d.onA.includes(n) ? n : d.pick,
        away = home === n ? d.pick : n;
      d.onA = d.onA.map((i) => (i === home ? away : i)).sort();
      d.pick = null;
      return 'Two potters changed benches. The token routes are still fixed.';
    }
    if (a === 'testDock') {
      d.report = E.placement(d.order, d.onA).clock;
      if (d.report <= goal(d)) {
        if (!d.seals.includes(d.order)) d.seals.push(d.order);
        return 'Order delivered. Every original expert still worked on its own tiles.';
      }
      return 'Too many tiles crossed. Look for the two experts that the home tokens use most.';
    }
    if (a === 'nextDock' && d.order < 2 && d.seals.includes(d.order)) {
      d.order++;
      d.pick = null;
      d.report = null;
      return 'A new order has arrived. Your potters kept their last seats.';
    }
    return '';
  }
  return { boat, start, view, action };
})();
