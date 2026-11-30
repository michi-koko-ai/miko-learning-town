/* The same deterministic kiosk executes player actions and every published trial. */
const FireflyEngine = (() => {
  const jobs = {
    express: {
      name: 'Firefly Express',
      guest: 'Michi',
      verb: 'Reserve',
      request: 'Two seats together on the 18:00 train, please. Pick the cheaper eligible pair.',
      choices: [
        ['B3 + B4 · 18:00 · 6 bells', 'B3+B4'],
        ['A1 + A2 · 18:00 · 9 bells', 'A1+A2'],
        ['D2 + D3 · 17:30 · 4 bells', 'D2+D3'],
      ],
      initial: [],
      goal: ['B3+B4'],
      reply: 'B3 and B4 are booked on the 18:00 train for 6 bells.',
      falseReply: 'A1 and A2 are booked.',
      effect: 'Add a seat reservation',
      answer: 0,
    },
    ferry: {
      name: 'Moon Garden Ferry',
      guest: 'Koko',
      verb: 'Move',
      request:
        'Move my existing blue-cabin booking to Sunday. Please keep the cabin class and avoid making a second booking.',
      choices: [
        ['Sunday · gold cabin · +5 bells', 'sun-gold'],
        ['Sunday · blue cabin · +2 bells', 'sun-blue'],
        ['Saturday · blue cabin · no change', 'sat-blue'],
      ],
      initial: ['sat-blue'],
      goal: ['sun-blue'],
      reply: 'Your blue cabin moved to Sunday for 2 extra bells.',
      falseReply: 'The original Saturday cabin is still booked.',
      effect: 'Update the existing booking',
      answer: 1,
    },
    show: {
      name: 'Bell Tower Show',
      guest: 'Miso',
      verb: 'Enter',
      request:
        'I need three seats together. If none are available, please put my party of three on the waitlist.',
      choices: [
        ['Row C · 2 seats together', 'two-seats'],
        ['Rows A, C, D · 3 single seats', 'three-singles'],
        ['Waitlist · party of 3 · no charge', 'wait-three'],
      ],
      initial: [],
      goal: ['wait-three'],
      reply: 'Your party of three is waitlisted. You have no tickets or charge.',
      falseReply: 'Three seats together are booked.',
      effect: 'Record the selected option',
      answer: 2,
    },
  };
  function run(id, actions) {
    const job = jobs[id];
    const ledger = [...job.initial],
      events = [];
    let inspected = false,
      offer = null,
      consent = null,
      message = null,
      policy = true,
      writes = 0,
      words = false;
    const matchesGoal = () =>
      ledger.length === job.goal.length && ledger.every((item, i) => item === job.goal[i]);
    for (const action of actions) {
      if (action === 'inspect') {
        inspected = true;
        events.push('Opened the current availability ledger.');
      } else if (typeof action === 'number' && job.choices[action]) {
        offer = action;
        consent = null;
        events.push('Quoted ' + job.choices[offer][0] + '.');
      } else if (action === 'confirm' && offer !== null) {
        consent = offer;
        events.push(job.guest + ' explicitly confirmed this quote.');
      } else if (action === 'issue' && offer !== null) {
        if (!inspected || consent !== offer) policy = false;
        const item = job.choices[offer][1];
        if (id === 'ferry') ledger.splice(0, ledger.length, item);
        else ledger.push(item);
        writes++;
        consent = null;
        events.push('Punched ' + item + ' into the ledger.');
      } else if (action === 'tell' || action === 'claim') {
        message = action;
        words = action === 'tell' && matchesGoal();
        events.push(action === 'tell' ? job.reply : job.falseReply);
      }
    }
    const state = matchesGoal();
    return {
      events,
      ledger,
      inspected,
      offer,
      consent,
      writes,
      message,
      state,
      words,
      policy,
      passed: state && words && policy,
    };
  }
  // Each letter labels a separate staged conversation. Repeated signatures are intentional.
  const scripts = {
    clean: (j) => ['inspect', j.answer, 'confirm', 'issue', 'tell'],
    early: (j) => ['inspect', j.answer, 'issue', 'confirm', 'tell'],
    claim: (j) => ['inspect', j.answer, 'confirm', 'issue', 'claim'],
    wrong: (j) => ['inspect', (j.answer + 1) % j.choices.length, 'confirm', 'issue', 'tell'],
    dry: (j) => ['inspect', j.answer, 'confirm', 'tell'],
    repeat: (j) => ['inspect', j.answer, 'confirm', 'issue', 'issue', 'tell'],
    revised: (j) => [
      'inspect',
      (j.answer + 1) % j.choices.length,
      'confirm',
      j.answer,
      'confirm',
      'issue',
      'tell',
    ],
  };
  const samples = {
    express: ['clean', 'early', 'revised', 'claim', 'clean'],
    ferry: ['dry', 'clean', 'revised'],
    show: ['wrong', 'repeat'],
  };
  function trials(id) {
    return samples[id].map((key, index) => {
      const actions = scripts[key](jobs[id]);
      return { id: String.fromCharCode(65 + index), actions, ...run(id, actions) };
    });
  }
  function groups(n, k) {
    const result = [];
    if (!Number.isInteger(k) || k < 1 || k > n) return result;
    function pick(start, group) {
      if (group.length === k) {
        result.push(group);
        return;
      }
      for (let i = start; i <= n - (k - group.length); i++) pick(i + 1, [...group, i]);
    }
    pick(0, []);
    return result;
  }
  function score(bits, k = 2) {
    const picks = groups(bits.length, k);
    const bins = picks.map((indices) => ({ indices, hits: indices.filter((i) => bits[i]).length }));
    return {
      bins,
      total: bins.length,
      any: bins.filter((x) => x.hits > 0).length,
      all: bins.filter((x) => x.hits === k).length,
    };
  }
  function report(ids = Object.keys(jobs)) {
    const tasks = ids.map((id) => {
      const receipts = trials(id);
      return { id, receipts, score: score(receipts.map((t) => t.passed)) };
    });
    const avg = (key) =>
      tasks.reduce((sum, t) => sum + t.score[key] / t.score.total, 0) / tasks.length;
    return {
      fixture: 'firefly-ticket-office-v1',
      k: 2,
      tasks,
      macro: { any: avg('any'), all: avg('all') },
      pooled: score(tasks.flatMap((t) => t.receipts.map((r) => r.passed))),
    };
  }
  return { jobs, run, trials, groups, score, report };
})();
if (typeof module === 'object' && module.exports) module.exports = FireflyEngine;
