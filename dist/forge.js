(() => {
  const byId = (id) => document.getElementById(id);
  const key = 'miko-forge-v1/';
  function read(name) {
    try {
      return JSON.parse(localStorage.getItem(key + name));
    } catch {
      return null;
    }
  }
  function save(name, value) {
    try {
      localStorage.setItem(key + name, JSON.stringify(value));
    } catch {}
  }
  let state = Forge.replay(read('actions'));
  const label = (v) => (v ? 'admit' : 'refuse');
  function receipt(x) {
    return (
      '<li>' +
      (x.ok ? '✓' : '✗') +
      ' ' +
      x.name +
      ' (' +
      [x.c, x.o, x.r].join(', ') +
      ') · expected ' +
      label(x.want) +
      ', got ' +
      label(x.actual) +
      '</li>'
    );
  }
  function button(type, text, index, disabled = false) {
    return (
      '<button type="button" data-job="' +
      type +
      '" ' +
      (index == null ? '' : 'data-index="' + index + '" ') +
      (disabled ? 'disabled' : '') +
      '>' +
      text +
      '</button>'
    );
  }
  function evidence(candidate, type, title) {
    const rows = candidate[type];
    if (!rows) return '';
    return (
      '<details><summary>' +
      title +
      ' · ' +
      rows.filter((r) => r.ok).length +
      '/' +
      rows.length +
      '</summary><ul>' +
      rows.map(receipt).join('') +
      '</ul></details>'
    );
  }
  function card(candidate) {
    const i = candidate.index,
      patch = Forge.patches[i];
    return (
      '<article class="smith"><span class="eyebrow">Draw ' +
      (i + 1) +
      '</span><h3>' +
      patch.name +
      '</h3><code>' +
      patch.code.replaceAll('<', '&lt;') +
      '</code>' +
      evidence(candidate, 'issue', 'Issue checks') +
      evidence(candidate, 'guard', 'Regression checks') +
      (state.final
        ? ''
        : button('issue', 'Check the issue · 1', i, !!candidate.issue || state.remaining < 1) +
          button('guard', 'Check old rules · 2', i, !!candidate.guard || state.remaining < 2)) +
      '</article>'
    );
  }
  function verdict() {
    const r = state.final,
      ok = r.passed === 4,
      previous = Forge.replay(read('previous')).final;
    return (
      '<section class="verdict"><img class="tanuki" src="assets/patch-tanuki.webp" alt="The tanuki smith with a tiny hammer"><span class="eyebrow">Moon gate verdict</span><h3>' +
      (ok ? 'Moon-Seal badge earned' : 'The gate needs another repair') +
      '</h3><p><b>' +
      Forge.patches[r.index].name +
      ' · ' +
      r.passed +
      '/4 final checks · ' +
      r.spent +
      '/12 lanterns spent.</b></p><ul>' +
      r.rows.map(receipt).join('') +
      '</ul><p>' +
      (ok
        ? 'This patch admits exact fits and preserves both guards on the four final cases. The result describes the cases you ran.'
        : r.index === 0
          ? 'The patch admitted exact fits, but it also admitted a negative request and a negative occupancy. Run the old-rule checks on another visit to expose these failures before sealing.'
          : 'This patch preserved the old guards, but it still turns away an exact fit. Compare another candidate against the reported issue.') +
      '</p>' +
      (previous
        ? '<p class="comparison"><b>Previous visit</b> ' +
          Forge.patches[previous.index].name +
          ' passed ' +
          previous.passed +
          '/4 for ' +
          previous.spent +
          ' lanterns. This visit scored ' +
          r.passed +
          '/4 for ' +
          r.spent +
          '.</p>'
        : '') +
      button('again', 'Try a different lantern budget split') +
      ' <a href="school.html#unit/route-12">Return to my study unit →</a></section>'
    );
  }
  function render() {
    byId('fuel').textContent = state.remaining + ' / 12 lanterns left';
    if (!state.reproduced) {
      byId('bench').innerHTML =
        '<h3>Floor 1 · Reproduce the failure</h3><p>Koko reports that the moon gate rejects a group that fits exactly. The gate holds 8 cats. Choose a ticket that should be admitted but fails on the old code.</p><div class="forge-choices">' +
        Forge.probes
          .map(([name, c, o, r], i) => button('probe', o + ' inside · ' + r + ' arriving', i))
          .join('') +
        '</div>';
      return;
    }
    byId('bench').innerHTML =
      '<h3>Floor ' +
      (state.final ? '3 · Open the sealed gate' : '2 · Spend the lanterns') +
      '</h3><p>The gate must allow exact fits, refuse overfill and reject empty or negative requests and invalid occupancy. In each patch, <b>c</b> is capacity, <b>o</b> is occupancy and <b>r</b> is the request.</p>' +
      '<p><b>Selection rule</b> The smith submits the patch with the most passed visible checks. An earlier draw wins a tie. Test the reported issue on every drawn patch before sealing.</p>' +
      '<div class="forge-cards">' +
      state.candidates.map(card).join('') +
      '</div>' +
      (state.final
        ? verdict()
        : '<div class="forge-choices">' +
          button(
            'draw',
            'Draw a patch · 3',
            null,
            state.candidates.length >= 3 || state.remaining < 3,
          ) +
          button(
            'seal',
            'Seal one patch and reveal the final checks',
            null,
            !state.candidates.length || state.candidates.some((c) => !c.issue),
          ) +
          '</div>' +
          (state.remaining < state.candidates.filter((c) => !c.issue).length
            ? '<p>Your remaining lanterns cannot cover the required issue checks. Leave a lantern for each patch you draw.</p>' +
              button('again', 'Restock and try again')
            : '') +
          '<details class="forge-notes"><summary>Ask Michi for a strategy</summary><p>Try three draws and one issue suite per draw. Then replay using two draws and both types of test on each. Both plans cost twelve. Compare which patch each plan submits.</p></details>');
  }
  byId('enter').onclick = () => {
    byId('room').scrollIntoView({ block: 'start' });
    (byId('bench').querySelector('button:not(:disabled)') || byId('bench-title')).focus({
      preventScroll: true,
    });
  };
  byId('room').addEventListener('click', (e) => {
    const b = e.target.closest('[data-job]');
    if (!b) return;
    const type = b.dataset.job,
      index = b.hasAttribute('data-index') ? Number(b.dataset.index) : undefined;
    let message = '';
    if (type === 'again') {
      if (state.final) save('previous', state.actions);
      state = Forge.start();
      message = 'A fresh forge run. Your earned badge stays in your passport.';
    } else {
      const result = type === 'probe' ? Forge.reproduce(index) : null;
      if (!Forge.play(state, { type, index })) {
        if (result)
          byId('message').textContent =
            'The old gate correctly chose to ' +
            label(result.actual) +
            ' that ticket. Try an exact fit to reproduce the bug.';
        return;
      }
      if (type === 'probe')
        message =
          'Bug reproduced. Five inside plus three arriving equals eight, yet the old gate refused them.';
      if (type === 'draw')
        message = 'The smith prepared ' + Forge.patches[state.candidates.at(-1).index].name + '.';
      if (type === 'issue' || type === 'guard') {
        const rows = state.candidates[index][type];
        message =
          Forge.patches[index].name +
          ' passed ' +
          rows.filter((r) => r.ok).length +
          ' of ' +
          rows.length +
          ' checks. Open the receipt to see the inputs and outputs.';
      }
      if (type === 'seal') {
        message = 'Selection locked. You can now inspect all four final outcomes.';
        if (state.final.passed === 4) save('stamp/gate', true);
      }
    }
    save('actions', state.actions);
    render();
    byId('message').textContent = message;
    const next =
      byId('bench').querySelector(
        '[data-job="' +
          type +
          '"][data-index="' +
          index +
          '"]:not(:disabled),[data-job="' +
          type +
          '"]:not([data-index]):not(:disabled)',
      ) || byId('bench').querySelector('button:not(:disabled)');
    next?.focus({ preventScroll: true });
  });
  byId('flow').innerHTML = MikoFlow.html({
    stages: [
      {
        label: 'Reproduce',
        detail: 'Five plus three fills eight spaces. The original function returns false.',
      },
      {
        label: 'Draw and test',
        detail:
          'Run candidate functions on the ticket and on old rules such as refusing zero guests.',
      },
      {
        label: 'Choose once',
        detail: 'Score only the evidence available at selection. Break ties by draw order.',
      },
      {
        label: 'Open gate',
        detail: 'Run the selected function on four held-back inputs and record each actual result.',
      },
    ],
    example: 'Follow a cat reservation from the issue to a frozen final test.',
  });
  render();
})();
