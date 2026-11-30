/* Keep the return ticket within reach, including inside a modal quest. */
(() => {
  const course = new URLSearchParams(location.search).get('course');
  if (!['harness', 'memory', 'swarm', 'serving'].includes(course)) return;
  const bar = document.querySelector('header nav, .mast nav, footer');
  if (!bar) return;
  const back = document.createElement('a');
  back.href = 'journey.html#course-' + course;
  back.textContent = 'My course';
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
