import { days, places, freshSearch, restoreSearch, takeTurn } from './bell-search.mjs';

const gate = document.querySelector('#bell-gate');
const stage = gate.querySelector('#bell-stage');
const launch = document.querySelector('#bell-launch');
const key = 'miko-welcome-bell-v1';
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
let run = restoreSearch(saved.run);
const stamped = new Set(
  Array.isArray(saved.stamped) ? saved.stamped.filter((day) => Object.hasOwn(days, day)) : [],
);
let intro = !run.moves.length;
let hint = '';
let stored = false;

const art = {
  gate: [
    'Koko shows Michi the empty bell loop on her scarf.',
    '“It’s brass, with a red ribbon and a white plum charm. I last wore it at the bakery!”',
  ],
  bakery: [
    'The baker passes a folded clue across the counter.',
    'Michi visits the bakery where Koko last remembers wearing her bell.',
  ],
  bridge: [
    'Michi and Koko look over the red bridge.',
    'The bridge keeper opens the lost-property book for this search.',
  ],
  post: [
    'A cat clerk checks the post office cubbies.',
    'The post cat checks the cubby and its found-item tags.',
  ],
  found: [
    'Koko and Michi hold the recovered bell and its white flower charm.',
    'The ribbon and the white plum charm both match. Koko can hear her bell again.',
  ],
  rain: [
    'Michi and Koko share a leaf umbrella over their notebook.',
    'Two places checked. Michi saves the clues so the ferry keeper can take over.',
  ],
};

function persist() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ run: { day: run.day, moves: run.moves }, stamped: [...stamped] }),
    );
    stored = true;
  } catch {
    stored = false;
  }
  label();
}
function label() {
  launch.textContent =
    run.moves.length === 6
      ? 'Revisit the bell hunt'
      : run.moves.length
        ? 'Continue the bell hunt'
        : 'Start here · Find Koko’s bell';
}
function choices(options) {
  return (
    '<div class="bell-choices">' +
    options
      .map(
        ([action, name]) =>
          '<button class="bell-choice" data-move="' + action + '">' + name + '</button>',
      )
      .join('') +
    '</div>'
  );
}
const diagram = [
  'Goal',
  'Model proposes',
  'Harness checks',
  'Tool observes',
  '↻ Model chooses',
  'Stop',
];
const roles =
  '<dl class="bell-pieces"><div><dt>Model</dt><dd>A learned predictor. Given Koko’s words, it can suggest a bakery visit.</dd></div><div><dt>Tool</dt><dd>A callable function. Here it reads a shop’s lost-property record.</dd></div><div><dt>Harness</dt><dd>The code around the model. It checks each request, calls the tool and returns the clue.</dd></div><div><dt>Runtime</dt><dd>The system running the search. Here it saves the day and moves so you can leave and resume.</dd></div></dl>';
function lesson() {
  const turn = run.moves.length;
  const records = run.events.filter((event) => event.role === 'Tool');
  const observations = records.map((event) => event.result);
  const lead = observations[0]?.next;
  const site = places[lead];
  const matched = observations[1]?.kind === 'match';
  if (intro)
    return {
      title: 'What is an AI agent?',
      goal: 'Follow one clue through a model, a harness and a tool. See how the result changes what happens next.',
      story:
        'An agent is a system that uses a model to choose actions for a goal. Koko wants her bell back. A model can write a lovely lost-bell poster. To find the bell, someone must check places in town.',
      art: 'gate',
      at: 0,
      extra: roles,
      buttons: '<button class="bell-button" data-start>Take the case</button>',
    };
  if (turn === 0)
    return {
      title: 'What should Michi ask the model for?',
      goal: 'Distinguish writing an answer from proposing an action.',
      story:
        'Koko last wore the bell at the bakery. Choose what the model should propose. The town’s records are still closed.',
      art: 'gate',
      at: 1,
      buttons: choices([
        ['poster', 'Write a missing-bell poster'],
        ['bakery', 'Suggest checking the bakery'],
        ['guess', 'Announce the bell is found'],
      ]),
    };
  if (turn === 1 || turn === 3) {
    const target = turn === 1 ? 'bakery' : lead;
    return {
      title: 'Who can open the ' + places[target] + ' record?',
      goal: 'See the boundary between a model’s request and the tool that reads the world.',
      story:
        'The model proposed inspect(' +
        places[target] +
        '). The harness accepts one known place per call and permits two reads in this case. You have used ' +
        records.length +
        ' of them.',
      art: target,
      at: 2,
      buttons: choices([
        ['pretend', 'Have the model invent a clue'],
        ['dispatch', 'Check the request and open the record'],
      ]),
    };
  }
  if (turn === 2)
    return {
      title: 'Where does the clue lead?',
      goal: 'Use an observation to choose the next action. The same goal can send an agent to a different house on another day.',
      story: observations[0].text + ' Which place should the model propose next?',
      art: 'bakery',
      at: 4,
      buttons: choices([
        ['post', 'Inspect the Post Office'],
        ['bridge', 'Inspect Red Bridge'],
        ['guess', 'Tell Koko it was found'],
      ]),
    };
  if (turn === 4)
    return {
      title: 'What can you tell Koko?',
      goal: 'Choose a stopping rule based on a matching record or a spent search budget.',
      story:
        site +
        ' reports: “' +
        observations[1].text +
        '” Both reads have been used. Decide what this evidence supports.',
      art: lead,
      at: 3,
      buttons: choices([
        ['ask', 'Report it missing and ask the ferry keeper'],
        ['found', 'Return the bell with its matching tag'],
        ['more', 'Keep searching every house'],
      ]),
    };
  if (turn === 5)
    return {
      title: 'Which real job works like this hunt?',
      goal: 'Recognize a problem where new evidence changes the next action.',
      story:
        run.events[4].text +
        ' Koko has three jobs for her helper. Choose the one where a changing clue can steer the investigation.',
      art: matched ? 'found' : 'rain',
      at: 5,
      buttons: choices([
        ['sign', 'Rewrite a sign in a friendly tone'],
        ['parcel', 'Trace a parcel through changing depot scans'],
        ['clock', 'Ring one bell every day at noon'],
      ]),
    };
  return {
    title: 'Your plum-bell stamp',
    goal: 'You followed a goal through a model proposal, checked tool call, observation and stop.',
    story: matched
      ? 'The bakery pointed to the ' +
        site +
        '. The matching tag settled the case. Change the day and watch the evidence redraw the route.'
      : 'The Post Office had no matching tag. Sharing the two checked records gave the keeper a useful place to start.',
    art: matched ? 'found' : 'rain',
    at: 5,
  };
}

function draw(focus = false) {
  const item = lesson();
  const [alt, caption] = art[item.art];
  const done = run.moves.length === 6;
  const dayButtons = Object.entries(days)
    .map(
      ([id, day]) => `
    <button data-day="${id}" aria-pressed="${run.day === id}">${stamped.has(id) ? '✓ ' : ''}${day.name}</button>`,
    )
    .join('');
  const reward = done
    ? `
    <p><b>${stamped.size} / 3 case stamps</b></p>
    <div class="bell-days" aria-label="Choose a case to replay">${dayButtons}</div>
    <div class="bell-next">
      <a href="bellwright.html#bench">Try the three helpers at the Bellwright’s Pocket Workshop</a>
      <a class="bell-button" href="walk.html?lesson=breakfast">Next · Reserve a bun</a>
      <a href="school.html#path">Follow the study path →</a>
    </div>`
    : '';
  const steps = diagram
    .map((text, i) => `<li${i === item.at ? ' aria-current="step"' : ''}>${text}</li>`)
    .join('');
  const trail = run.events.map((event) => `<li><b>${event.role}</b> · ${event.text}</li>`).join('');
  const casebook = trail
    ? `<details open><summary>Casebook · ${run.events.length} entries</summary><ol>${trail}</ol></details>`
    : '';
  const chapter = intro ? 'Meet the team' : done ? 'Case closed' : 'The bell hunt';
  stage.innerHTML = `
    <div class="bell-layout">
      <div class="bell-illustration">
        <div class="bell-picture" data-scene="${item.art}" role="img" aria-label="${alt}"></div>
        <p class="bell-caption">${caption}</p>
      </div>
      <div class="bell-dialogue">
        <span class="bell-morning">${days[run.day].name} · ${chapter}</span>
        <h2 id="bell-heading" tabindex="-1">${item.title}</h2>
        <p class="bell-goal"><strong>You’re learning</strong> ${item.goal}</p>
        <p>${item.story}</p>${item.extra || ''}${item.buttons || ''}${reward}
        <p class="bell-feedback" role="status"></p>
      </div>
    </div>
    <div class="bell-book">
      <b>The agent loop</b><ol class="bell-flow">${steps}</ol>${casebook}
      <small>${stored ? 'Saved in this browser. ' : ''}This practice model follows a script. The tool reads records in this game.
        <a href="bell-search.mjs" download>Download the JavaScript behind the case</a>
      </small>
    </div>`;
  stage.querySelector('.bell-feedback').textContent = hint;
  if (focus) stage.querySelector('h2').focus({ preventScroll: true });
}

const tips = {
  poster:
    'Michi drafts: “Lost! One little brass bell.” A poster is ready. The casebook still has zero observations.',
  guess:
    'Koko needs a matching found-item tag. A suggestion or a lead alone cannot establish where the bell is.',
  pretend:
    'The model can write a plausible sentence. Only the inspect tool can return this day’s record.',
  more: 'Both reads are spent. Decide what the last record supports.',
  sign: 'One language-model call can rewrite the words. Which job needs to check a changing outside record?',
  clock:
    'A scheduled workflow can ring the bell at noon. Which job needs to choose its next lookup from the evidence?',
  ask: 'Read the tag again. Its ribbon and plum charm match the description Koko gave you.',
  found:
    'This record reports no match. Koko needs an honest account of the places already checked.',
};
stage.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  hint = '';
  if (button.hasAttribute('data-start')) {
    intro = false;
  } else if (button.hasAttribute('data-day')) {
    run = freshSearch(button.dataset.day);
    intro = false;
    persist();
  } else if (button.hasAttribute('data-move')) {
    const action = button.dataset.move;
    if (!takeTurn(run, action)) {
      hint =
        tips[action] || 'Read the baker’s clue again. Which place did the baker actually name?';
      stage.querySelector('.bell-feedback').textContent = hint;
      return;
    }
    if (run.moves.length === 6) stamped.add(run.day);
    persist();
  } else return;
  draw(true);
});
function openGate() {
  draw();
  gate.showModal();
  gate.scrollTop = 0;
  stage.querySelector('h2').focus({ preventScroll: true });
}
launch.addEventListener('click', openGate);
gate.querySelector('[data-close]').addEventListener('click', () => gate.close());
gate.addEventListener('close', () => {
  const url = new URL(location.href);
  if (url.searchParams.get('lesson') === 'bell') {
    url.searchParams.delete('lesson');
    history.replaceState(null, '', url);
  }
  if (launch.offsetParent !== null) launch.focus({ preventScroll: true });
});
label();
if (new URLSearchParams(location.search).get('lesson') === 'bell') openGate();
