/* Keep the return ticket within reach, including inside a modal quest. */
(() => {
  const query = new URLSearchParams(location.search);
  const course = query.get('course'),
    tram = query.get('tram');
  const fromCourse = ['harness', 'memory', 'swarm', 'serving', 'observer', 'cache', 'projection', 'smith', 'keeper', 'radio', 'gardener', 'keeperlight', 'puppeteer', 'miller', 'glazier', 'instructor', 'editor', 'archivist', 'aeronaut', 'keeperfox', 'switchkeeper', 'quiltkeeper', 'postmaster', 'skykeeper', 'bentochef', 'cartographer', 'kitepilot', 'kilnguard', 'mirrorpilot'].includes(course);
  const fromTram = ['library', 'works', 'fair', 'plaza'].includes(tram);
  const street=query.get('street');
  const fromStreet=typeof street==='string' && /^[a-z]+\.html#[a-z0-9/-]+$/i.test(street);
  if (!fromCourse && !fromTram && !fromStreet) return;
  const bar = document.querySelector('header nav, .mast nav, footer');
  if (!bar) return;
  const back = document.createElement('a');
  back.href = fromCourse ? 'journey.html#course-' + course : fromTram ? 'tram.html#ride/' + tram : 'walk.html#at/' + encodeURIComponent(street);
  back.textContent = fromCourse ? 'My course' : fromTram ? 'Return to tram' : 'Back to my street';
  function placeTicket() {
    const dialog = document.querySelector('dialog[open]');
    const target = dialog?.querySelector('.dialog-head') || dialog || bar;
    if (back.parentNode !== target) target.append(back);
  }
  placeTicket();
  for (const dialog of document.querySelectorAll('dialog')) {
    new MutationObserver(placeTicket).observe(dialog, {
      attributes: true,
      attributeFilter: ['open'],
    });
  }
})();
