import { act, newRun, orders, restore, runShift } from './delivery-engine.mjs';

const key = 'miko-taiyaki-v1';
const $ = (id) => document.getElementById(id);
let saved;
try {
  saved = JSON.parse(localStorage.getItem(key));
} catch {}
let run = restore(saved?.run);
const stamps = new Set(
  Array.isArray(saved?.stamps)
    ? saved.stamps.filter((k) => Object.hasOwn(orders, k))
    : [],
);
let persistOK = true;
let shift = 'morning';
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify({ run, stamps: [...stamps] }));
  } catch {
    persistOK = false;
  }
}
const parts = [
  'Goal',
  'Model',
  'Harness',
  'Tool',
  'Observation',
  'Decide or stop',
];
const pictures = {
  bakery: ['Taiyaki bakery', 'Basket at the bakery'],
  counter: ['Address counter', 'Waiting for a checked address'],
  bridge: ['Red Bridge', 'Reading the address slip'],
  post: ['Post Office', 'Reading the address slip'],
  held: ['Taiyaki bakery', 'Rain delay'],
  night: ['Shift change', 'Order saved between shifts'],
};
const choice = (id, label) =>
  '<button type="button" data-move="' + id + '">' + label + '</button>';
function lesson() {
  const order = run.world.order;
  const orderId = order.id;
  const observed = run.observation || run.checkpoint?.observation;
  const address = observed?.held ? 'Hold at bakery' : observed?.desk;
  const nextPlace = observed?.held
    ? 'held'
    : observed?.desk === 'Post Office'
      ? 'post'
      : 'bridge';
  switch (run.step) {
    case 0:
      return {
        part: 0,
        place: 'bakery',
        title: 'What is an AI agent?',
        goal: 'Build a helper that can check a changing address, choose a delivery action and show the result.',
        problem:
          'Koko ordered one taiyaki, a fish-shaped pastry. Yesterday’s envelope says Lantern Pier. Where does Koko want it today?',
        why: 'An agent is a system that uses a model to choose its next action for a goal. Here, today’s answer depends on something outside the model: the town register.',
        actions: choice('model', 'Try the model on its own'),
      };
    case 1:
      return {
        part: 1,
        place: 'bakery',
        title: 'What can a model do?',
        goal: 'Separate a generated suggestion from an observation.',
        problem:
          'A language model learns patterns and predicts pieces of text. It can write a note or propose an action. Michi uses a scripted stand-in so you can repeat this experiment.',
        why: 'The basket is still here. Give the helper a tool, a function that can look up this order in the register.',
        quote: run.draft,
        actions:
          choice('envelope', 'Try yesterday’s envelope') +
          choice('tool', 'Pack the address and delivery tools'),
      };
    case 2:
      return {
        part: 2,
        place: 'counter',
        title: 'Who checks the request?',
        goal: 'Use a harness to turn a proposal into a permitted tool call.',
        problem:
          'Koko gave permission to read order ' +
          orderId +
          '. Another guest’s ticket is on the counter too.',
        why: 'The harness is the code around the model. It checks the order number, runs the tool, and passes back what the register actually says.',
        quote:
          'Model proposes look_up(' +
          orderId +
          '). The register is still closed.',
        actions:
          choice('neighbor', 'Try the other guest’s ticket') +
          choice('approve', 'Check Koko’s ticket and open the register'),
      };
    case 3:
      return {
        part: 3,
        place: 'counter',
        title: 'What did the tool find?',
        goal: 'Use a tool’s returned observation as evidence for the next decision.',
        problem:
          'The address tool opened the current register. The morning shift is ending. The next runner needs this finding.',
        why: 'Save the order number and result together. That checkpoint gives the runtime a place to resume.',
        quote: orderId + ' · ' + address,
        actions:
          choice('number-only', 'Pack just the order number') +
          choice('save', 'Save the slip and change shifts'),
      };
    case 4:
      return {
        part: 4,
        place: 'night',
        title: 'What does the runtime keep?',
        goal: 'Resume the same order with its saved evidence.',
        problem:
          'Michi has gone home. Koko is starting the next shift with an empty worktable.',
        why: 'The runtime runs the agent and manages its state. Here it reopens a checkpoint containing the order and its last observation.',
        quote: persistOK
          ? 'Saved order ' + orderId + ' is waiting.'
          : 'Order ' +
            orderId +
            ' is on this worktable. Browser storage is unavailable.',
        actions: choice('resume', 'Reopen the saved order'),
      };
    case 5:
      return {
        part: 4,
        place: nextPlace,
        title: 'Where should the pastry go?',
        goal: 'Choose an action from the saved observation. A hold request ends the run at the bakery.',
        problem:
          'The runtime restored the slip. Choose what the helper should ask the delivery counter to do.',
        why: 'A successful delivery leaves a numbered receipt. A hold keeps the pastry in the basket.',
        quote: 'Saved slip · ' + orderId + ' · ' + address,
        actions:
          choice('post', 'Deliver to the Post Office') +
          choice('hold', 'Hold at the bakery') +
          choice('bridge', 'Deliver to Red Bridge'),
      };
    default:
      return {
        part: 5,
        place: nextPlace,
        title: 'You built a delivery agent',
        goal: 'Explain how a goal became a checked result.',
        problem:
          'Your model proposed a lookup. The harness checked it. A tool returned today’s instructions. The runtime saved them and the helper finished the order.',
        why: 'A real parcel helper can read depot scans and choose whether to reroute a package or ask the sender for help. A single model response can already rewrite a label. A fixed workflow can print it every morning.',
        quote: run.answer,
        actions: '',
      };
  }
}
function render(focus = false) {
  const s = lesson();
  const [sign, ledger] = pictures[s.place];
  const scene = $('scene');
  scene.dataset.place = s.place;
  scene.querySelector('.sign').textContent = sign;
  $('ledger').textContent = run.world.receipt
    ? run.world.receipt.number + ' · ' + run.world.receipt.desk
    : run.step === 6
      ? 'On hold · 0 deliveries'
      : ledger + ' · 0 deliveries';
  $('diagram').innerHTML = parts
    .map(
      (part, i) =>
        '<li' +
        (i === s.part ? ' aria-current="step"' : '') +
        '>' +
        part +
        '</li>',
    )
    .join('');
  document.querySelector('.runtime').classList.toggle('active', run.step === 4);
  $('compare').hidden = stamps.size === 0;
  const reward =
    run.step < 6
      ? ''
      : '<section class="reward"><h3>Fish-stamp pass · ' +
        stamps.size +
        '/3 orders</h3><p>Try the same helper on a different day. Which action will change?</p><button type="button" data-compare>Test three kinds of helper on a new order ↓</button><div class="actions">' +
        Object.entries(orders)
          .map(
            ([id, v]) =>
              '<button data-day="' +
              id +
              '">' +
              (stamps.has(id) ? '✓ ' : '') +
              v.name +
              '</button>',
          )
          .join('') +
        '</div><a class="forward" href="walk.html?lesson=bell">Next lesson · Follow a clue through town</a><p><b>What if the register has no answer?</b> At the rainy stand, Koko can tell you something the stock tool cannot. <a href="umbrella.html#stand">Ask Koko which umbrella fits →</a></p><p><a href="bentobook.html#workshop">Grow this idea into a four-chapter agent and download your recipe →</a></p></section>';
  $('lesson').innerHTML =
    '<p class="ticket">' +
    run.world.order.name +
    ' · ' +
    run.world.order.id +
    ' · ' +
    (run.step === 6 ? 'Order complete' : 'Step ' + (run.step + 1) + ' of 6') +
    '</p><h2 id="question" tabindex="-1">' +
    s.title +
    '</h2><p class="objective"><strong>Learning goal</strong> ' +
    s.goal +
    '</p><p><b>The problem</b> ' +
    s.problem +
    '</p><p><b>How it helps</b> ' +
    s.why +
    '</p>' +
    (s.quote ? '<blockquote>' + s.quote + '</blockquote>' : '') +
    '<div class="actions">' +
    s.actions +
    '</div><p role="status" id="feedback"></p>' +
    reward;
  if (focus) $('question').focus({ preventScroll: true });
}
$('lesson').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.hasAttribute('data-compare')) {
    document.querySelector('#compare h2').focus();
    return;
  }
  if (b.dataset.day) run = newRun(b.dataset.day);
  else {
    const result = act(run, b.dataset.move);
    if (result.error) {
      $('feedback').textContent = result.error;
      return;
    }
    if (run.step === 6) stamps.add(run.day);
  }
  persist();
  render(true);
});
render();

const styles = {
  model: 'One model reply',
  workflow: 'Fixed workflow',
  agent: 'Tool-using agent',
};
function compare() {
  const trial = $('trial');
  trial.innerHTML =
    '<h3>' +
    orders[shift].name +
    ' · ' +
    orders[shift].id +
    '</h3>' +
    Object.entries(styles)
      .map(([id, title]) => {
        const result = runShift(shift, id);
        return (
          '<details><summary><b>' +
          title +
          '</b> · ' +
          result.outcome +
          '</summary><p>' +
          result.turnCount +
          (result.turnCount === 1 ? ' model turn · ' : ' model turns · ') +
          (result.passed ? 'Order fulfilled' : 'Order unfinished') +
          '</p><ol>' +
          result.trace
            .map(([part, value]) => '<li>' + part + ' → ' + value + '</li>')
            .join('') +
          '</ol></details>'
        );
      })
      .join('') +
    '<p><b>Why did two helpers succeed?</b> All valid delivery instructions fit two known branches. A fixed rule can read the slip and deliver or hold. A model-guided loop is worth testing when new evidence can change which question to ask. Try that in Koko’s lost-bell case.</p>';
}
$('compare').addEventListener('click', (e) => {
  const button = e.target.closest('[data-shift]');
  if (!button) return;
  shift = button.dataset.shift;
  for (const b of $('compare').querySelectorAll('[data-shift]'))
    b.setAttribute('aria-pressed', String(b === button));
  compare();
});
