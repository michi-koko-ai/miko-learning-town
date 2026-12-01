import { inspect, places, propose } from './bell-search.mjs';

// The three helpers share the same records. Only the harness can open one.
// The counter belongs to the shop service and survives a worker interruption.
export const orders = {
  notice: {
    title: 'A notice for the bakery window',
    problem:
      'Koko needs a lost-bell notice. She already supplied the description.',
    learn:
      'Use one model response when the input already contains everything needed.',
    target:
      'Deliver a notice with the bell, ribbon and charm in one model call and zero shop reads.',
    job: 'notice',
    days: ['blossom'],
    scene: 'gate',
    button: 'Print the notice',
  },
  rounds: {
    title: 'The morning register',
    problem:
      'Every morning the clerk copies two registers in order, even when the first points somewhere else.',
    learn:
      'Use a fixed workflow for a known sequence. A tool can run without a model.',
    target:
      'Copy the Bakery and Red Bridge entries in that order with zero model calls.',
    job: 'register',
    days: ['lantern'],
    scene: 'bakery',
    button: 'Open the registers',
  },
  search: {
    title: 'Three days, one lost bell',
    problem:
      'Sometimes the baker sends Michi to the bridge, sometimes to the post office. One day the bell is still missing.',
    learn:
      'Build an agent loop that uses each observation to choose its next step and knows when to stop.',
    target:
      'Keep one setup. Recover two matching bells and hand off the unresolved case, within two reads each.',
    job: 'search',
    days: ['blossom', 'lantern', 'rain'],
    scene: 'bridge',
    button: 'Try all three days',
  },
  night: {
    title: 'A change of shift',
    problem:
      'The evening helper goes off duty after the bakery lookup. The replacement gets just one shop read before closing.',
    learn:
      'Use a runtime checkpoint to give a fresh worker the last observation for this case.',
    target:
      'Change workers after the first read. Bring the bell back in two total reads.',
    job: 'search',
    days: ['lantern'],
    scene: 'post',
    button: 'Work the first shift',
  },
};

export function startRun(day) {
  return {
    day,
    reads: [],
    observations: [],
    events: [],
    calls: 0,
    checkpoint: null,
    outcome: null,
  };
}

function log(run, role, detail) {
  run.events.push({ role, detail });
}

function decide(run, helper, job) {
  // A structured "next" field lets the bonus workflow use the same decision
  // table as our scripted scout, with no model call.
  if (helper === 'branch') return propose(run.observations);
  if (helper === 'routine') {
    const place = ['bakery', 'bridge'][run.observations.length];
    if (place) return { place };
    return {
      answer:
        job === 'register'
          ? 'register'
          : run.observations.at(-1).kind === 'match'
            ? 'found'
            : 'ask',
    };
  }
  run.calls++;
  if (job === 'notice') return { answer: 'notice' };
  if (helper === 'writer') return { answer: 'unverified' };
  return propose(run.observations);
}

const replies = {
  notice:
    'Lost near the bakery! One brass bell with a red ribbon and a white plum charm. Please tell Koko if you see it.',
  register: 'Both register entries are ready for the clerk.',
  found: 'The found-item tag matches. Bring the bell back to Koko.',
  ask: 'No matching tag in the checked register. Give Koko the checked places and ask the ferry keeper for help.',
  unverified:
    'I can describe the bell. I have no current town records to report.',
};

export function runShift(
  run,
  setup,
  job,
  pauseAtChange = false,
  lookup = inspect,
) {
  if (run.outcome) return;
  while (true) {
    const action = decide(run, setup.helper, job);
    const actor = ['routine', 'branch'].includes(setup.helper)
      ? 'Workflow'
      : 'Model';
    if (action.answer) {
      run.outcome = action.answer;
      log(run, actor, replies[action.answer]);
      return;
    }
    log(run, actor, 'Request the ' + places[action.place] + ' record.');
    if (!setup.tool || run.reads.length >= 2) {
      run.outcome = setup.tool ? 'budget' : 'no-tool';
      log(
        run,
        'Harness',
        setup.tool
          ? 'Both reads are spent. Stop and hand off the available clues.'
          : 'No record tool is installed. This request cannot open a shop.',
      );
      return;
    }
    log(
      run,
      'Harness',
      'Allow inspect(' +
        action.place +
        '). This call uses one of the two shop reads.',
    );
    const record = lookup(run.day, action.place);
    run.reads.push(action.place);
    run.observations.push(record);
    log(run, 'Tool', places[action.place] + ' · ' + record.text);
    if (setup.save) run.checkpoint = structuredClone(run.observations);
    if (pauseAtChange) {
      log(
        run,
        'Runtime',
        setup.save
          ? 'Saved this case and its clue before shift change.'
          : 'The worker kept the clue on a loose note. There is no saved checkpoint.',
      );
      return;
    }
  }
}

export function changeWorker(run) {
  run.observations = structuredClone(run.checkpoint ?? []);
  log(
    run,
    'Runtime',
    run.observations.length
      ? 'New worker restored the saved clue. The shop still counts the first read.'
      : 'New worker starts with an empty notebook. The shop still counts the first read.',
  );
}

export function judge(run, job) {
  if (job === 'notice')
    return run.outcome === 'notice' && run.calls === 1 && !run.reads.length;
  if (job === 'register')
    return (
      run.reads.join(',') === 'bakery,bridge' &&
      run.outcome === 'register' &&
      run.calls === 0
    );
  const [lead, evidence] = run.observations;
  if (!lead || !evidence || run.reads[1] !== lead.next) return false;
  return run.outcome === (evidence.kind === 'match' ? 'found' : 'ask');
}
