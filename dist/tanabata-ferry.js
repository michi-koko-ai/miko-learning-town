/* Transfer the workshop's operation-key lesson to a live, browser-local ticket desk. */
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
  let dbPromise;
  function openShop() {
    if (!dbPromise) {
      dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open('miko-tanabata-training-ferry', 1);
        request.onupgradeneeded = () =>
          request.result.createObjectStore('tickets', { keyPath: ['job', 'key'] });
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }).catch((err) => {
        dbPromise = undefined;
        throw err;
      });
    }
    return dbPromise;
  }
  async function tryBooking(job, key) {
    const db = await openShop(),
      visitor = jobs[job];
    return new Promise((resolve, reject) => {
      const tx = db.transaction('tickets', 'readwrite'),
        shop = tx.objectStore('tickets');
      // Each attempt starts with the same one-sale fixture. The transaction also isolates tabs.
      shop.delete([job, 'booking-8']);
      shop.put({ job, key: 'booking-7', guest: 'Michi', route: 'East', receipt: 'F-1' });
      const lookup = shop.get([job, key]);
      let outcome, rows;
      lookup.onsuccess = () => {
        const prior = lookup.result;
        if (!prior) {
          shop.add({ job, key, guest: visitor.guest, route: visitor.route, receipt: 'F-2' });
          outcome = 'new';
        } else {
          outcome =
            prior.guest === visitor.guest && prior.route === visitor.route
              ? 'existing'
              : 'conflict';
        }
        const query = shop.getAll(IDBKeyRange.bound([job, 'booking-7'], [job, 'booking-8']));
        query.onsuccess = () => {
          rows = query.result;
        };
      };
      tx.oncomplete = () => resolve({ outcome, rows });
      tx.onabort = () => reject(tx.error || new Error('Ticket transaction was interrupted'));
    });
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
                'The local ticket database could not open or commit. Reopen this game in a browser with site storage enabled and retry the ticket.',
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
        '<p class="kicker">Apply the idea · Live browser database</p><h2>Midnight ferry ticket desk</h2>' +
        '<p>You control the key on a booking request. Each attempt starts with one paid ticket. The desk writes and reads an IndexedDB ledger in this browser.</p>' +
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
