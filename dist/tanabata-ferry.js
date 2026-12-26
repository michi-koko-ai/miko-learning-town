/* Transfer the workshop's operation-key lesson to a temporary ticket desk. */
(() => {
  const jobs = [
    {
      title: 'The lost reply',
      problem:
        'Michi already bought one eastbound seat. Her screen went dark before she saw the receipt. She asks again for that same seat.',
      guest: 'Michi',
      route: 'East',
      outcome: 'existing',
      hint: 'The first sale succeeded. Keep its booking key so the shop can return the original receipt.',
    },
    {
      title: 'A second seat',
      problem:
        'Michi has one eastbound seat and intentionally orders another eastbound seat for her basket. This is a second purchase with identical visible details.',
      guest: 'Michi',
      route: 'East',
      outcome: 'new',
      hint: 'Matching passenger and route can still describe a new purchase. Give the second order a fresh identity.',
    },
    {
      title: 'The crossed envelopes',
      problem:
        'A redelivery labelled booking-7 now names Koko for the west ferry. The original booking-7 named Michi for the east ferry. Nobody authorized a new purchase.',
      guest: 'Koko',
      route: 'West',
      outcome: 'conflict',
      hint: 'Preserve the envelope’s original key so the shop detects the changed details and sends the request to the keeper.',
    },
  ];
  const storage = 'miko-tanabata-ferry-v1';
  // A fresh in-memory ledger for every exercise. No durable ticket records.
  async function tryBooking(job, key) {
    const visitor = jobs[job];
    const paid = { job, key: 'booking-7', guest: 'Michi', route: 'East', receipt: 'F-1' };
    const ledger = new Map([[paid.key, paid]]);
    const prior = ledger.get(key);
    if (!prior) {
      ledger.set(key, { job, key, guest: visitor.guest, route: visitor.route, receipt: 'F-2' });
    }
    const outcome = !prior ? 'new'
      : prior.guest === visitor.guest && prior.route === visitor.route ? 'existing' : 'conflict';
    return { outcome, rows: [...ledger.values()] };
  }
  class WishFerry extends HTMLElement {
    connectedCallback() {
      if (this.ready) return;
      this.ready = true;
      let saved;
      try {
        saved = JSON.parse(localStorage.getItem(storage));
      } catch {}
      this.seals = new Set(
        Array.isArray(saved) ? saved.filter((n) => Number.isInteger(n) && jobs[n]) : [],
      );
      this.job = jobs.findIndex((_, i) => !this.seals.has(i));
      if (this.job < 0) this.job = 0;
      this.paint();
      this.addEventListener('click', async (event) => {
        const button = event.target.closest('button');
        if (!button || this.busy) return;
        if (button.hasAttribute('data-guest')) {
          this.job = Number(button.dataset.guest);
          this.result = null;
        } else if (button.hasAttribute('data-key')) {
          this.busy = true;
          for (const b of this.querySelectorAll('button')) b.disabled = true;
          try {
            this.result = await tryBooking(this.job, button.dataset.key);
            if (this.result.outcome === jobs[this.job].outcome) {
              this.seals.add(this.job);
              try {
                localStorage.setItem(storage, JSON.stringify([...this.seals]));
              } catch {}
            }
          } catch {
            this.result = {
              error:
                'The practice ledger could not process the ticket. Please retry.',
            };
          } finally {
            this.busy = false;
          }
        } else return;
        this.paint();
        this.querySelector(button.hasAttribute('data-key') ? '[role=status]' : 'h3').focus({
          preventScroll: true,
        });
      });
    }
    paint() {
      const visit = jobs[this.job],
        r = this.result;
      const resultNames = {
        existing: 'Returned F-1',
        new: 'Issued F-2',
        conflict: 'Refused the changed booking',
      };
      this.innerHTML =
        '<p class="kicker">Apply the idea · In-memory ledger</p><h2>Midnight ferry ticket desk</h2>' +
        '<p>You control the key on a booking request. Each attempt starts with one paid ticket. The practice ledger resets after each attempt.</p>' +
        '<div class="actions">' +
        jobs
          .map(
            (j, i) =>
              '<button data-guest="' +
              i +
              '" aria-pressed="' +
              (i === this.job) +
              '">' +
              (this.seals.has(i) ? '★ ' : '') +
              j.title +
              '</button>',
          )
          .join('') +
        '</div>' +
        '<h3 tabindex="-1">' +
        visit.title +
        '</h3><p>' +
        visit.problem +
        '</p><p class="ticket">Opening ledger · booking-7 · Michi · East · F-1</p>' +
        '<div class="actions"><button data-key="booking-7">Send with booking-7</button><button data-key="booking-8">Send with a fresh booking-8</button></div>' +
        '<div tabindex="-1" role="status">' +
        (r?.error
          ? r.error
          : r
            ? '<p><strong>' +
              resultNames[r.outcome] +
              '</strong> · ' +
              (r.outcome === visit.outcome ? 'Practice stamp earned. ' : 'Try the other key. ') +
              visit.hint +
              '</p><p class="ferry-rows">' +
              r.rows
                .map(
                  (row) =>
                    '<span class="paper">' +
                    row.receipt +
                    ' · ' +
                    row.guest +
                    ' · ' +
                    row.route +
                    '</span>',
                )
                .join(' ') +
              '</p>'
            : '') +
        '</div>' +
        '<b class="cue">' +
        this.seals.size +
        ' / 3 ticket stamps' +
        (this.seals.size === 3 ? ' · Moon Ferry Pass earned' : '') +
        '</b>';
    }
  }
  customElements.define('wish-ferry', WishFerry);
})();
