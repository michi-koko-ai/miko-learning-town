/* Keep the return ticket within reach, including inside a modal quest. */
(() => {
  const query = new URLSearchParams(location.search);
  const course = query.get('course'),
    tram = query.get('tram');
  const fromCourse = ['harness', 'memory', 'swarm', 'serving', 'observer', 'cache', 'projection', 'smith', 'keeper', 'radio', 'gardener', 'keeperlight', 'puppeteer', 'miller', 'glazier', 'instructor', 'editor', 'archivist', 'aeronaut', 'keeperfox', 'switchkeeper', 'quiltkeeper', 'postmaster', 'skykeeper', 'bentochef', 'cartographer', 'kitepilot', 'kilnguard', 'mirrorpilot'].includes(course);
  const fromTram = ['library', 'works', 'fair', 'plaza'].includes(tram);
  const commission = query.get('commission');
  const fromCommission = ['support', 'research', 'coding'].includes(commission);
  const street=query.get('street');
  const fromStreet=typeof street==='string' && /^[a-z]+(?:-[a-z]+)*\.html#[a-z0-9/-]+$/i.test(street);
  const isle = query.get('isle');
  const fromIsle = /^(?:(?:list-)?(?:start|memory|tools|plan|eval|serving)|cross-[0-5]|log|search)$/.test(isle);
  if (!fromIsle && !fromCourse && !fromTram && !fromStreet && !fromCommission) return;
  const bar = document.querySelector('header nav, .mast nav, footer') || (fromIsle && document.querySelector('nav'));
  if (!bar) return;
  const back = document.createElement('a');
  back.href = fromIsle ? 'islands.html#map' : fromCourse ? 'journey.html#course-' + course : fromTram ? 'tram.html#ride/' + tram : fromStreet ? 'walk.html#at/' + encodeURIComponent(street) : 'school.html#commission/' + commission;
  back.textContent = fromIsle ? '返回主海图' : fromCourse ? 'My course' : fromTram ? 'Return to tram' : fromStreet ? 'Back to my street' : 'Back to my commission';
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
