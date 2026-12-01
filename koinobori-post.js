/* Decode stored IDs using the sending vocabulary before changing tokenizers. */
(() => {
  const fixture = KoinoboriBook.rules,
    desk = document.querySelector('#post-desk');
  const parcels = [0, 3],
    labels = ['Cat sign · 猫', 'Carp sign · 鯉のぼり'];
  const saveKey = 'miko-koinobori-v1/post';
  let prior;
  try {
    prior = JSON.parse(localStorage.getItem(saveKey));
  } catch {}
  const marks = new Set(Array.isArray(prior) ? prior.filter((n) => parcels.includes(n)) : []);
  let current = marks.has(0) ? 3 : 0,
    opened = false,
    outcome = null;
  function receive(retokenize) {
    const line = 'sign:' + current;
    const sender = CarpLoom.measure(fixture, 'o200k_base', line);
    const recovered = new TextDecoder('utf-8', { fatal: true }).decode(
      CarpLoom.bytes(sender.tokens.map((t) => t.hex).join('')),
    );
    const target = CarpLoom.measure(fixture, 'cl100k_base', line);
    if (target.text !== recovered) throw new Error('Recovered sign differs from measured line');
    const packet = (retokenize ? target : sender).tokens.map((t) => t.id);
    const unknown = packet.find((id) => fixture.receiving[id] == null);
    if (unknown !== undefined)
      return { packet, display: 'Unknown indigo ID ' + unknown, correct: false };
    const bytes = CarpLoom.bytes(packet.map((id) => fixture.receiving[id]).join(''));
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { packet, display: text, correct: text === sender.text };
  }
  function paint() {
    desk.innerHTML =
      '<div class="actions">' +
      parcels
        .map(
          (p, i) =>
            '<button data-parcel="' +
            p +
            '" aria-pressed="' +
            (current === p) +
            '">' +
            (marks.has(p) ? '★ ' : '') +
            labels[i] +
            '</button>',
        )
        .join('') +
      '</div>' +
      '<p><b>Gold sender’s IDs</b> <code id="sender-ids"></code></p><div class="actions"><button data-post="copy">Deliver the stored IDs</button>' +
      '<button data-post="weave" ' +
      (opened ? '' : 'disabled') +
      '>Read gold bytes and weave indigo IDs</button></div>' +
      '<div role="status" id="delivery" tabindex="-1"></div><p class="route">' +
      marks.size +
      ' / 2 signs repaired' +
      (marks.size === 2 ? ' · Reversible Ribbon earned' : '') +
      '</p>';
    desk.querySelector('#sender-ids').textContent = CarpLoom.measure(
      fixture,
      'o200k_base',
      'sign:' + current,
    )
      .tokens.map((t) => t.id)
      .join(' · ');
    if (outcome) {
      const response = document.createElement('p'),
        ids = document.createElement('p');
      response.textContent = 'The indigo clerk reads: ' + outcome.display;
      ids.textContent = 'Delivered IDs · ' + outcome.packet.join(' · ');
      desk.querySelector('#delivery').append(ids, response);
    }
  }
  desk.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-parcel')) {
      current = Number(b.dataset.parcel);
      opened = false;
      outcome = null;
    } else {
      const convert = b.dataset.post === 'weave';
      if (convert && !opened) return;
      outcome = receive(convert);
      opened = true;
      if (convert && outcome.correct) {
        marks.add(current);
        try {
          localStorage.setItem(saveKey, JSON.stringify([...marks]));
        } catch {}
      }
    }
    paint();
    if (outcome) desk.querySelector('#delivery').focus({ preventScroll: true });
    else desk.querySelector('[data-parcel="' + current + '"]').focus({ preventScroll: true });
  });
  paint();
})();
