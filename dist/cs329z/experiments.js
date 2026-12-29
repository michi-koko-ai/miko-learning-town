// Local, deterministic classroom exercises. There are no remote tools here.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  function select(buttons, active) {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b === active));
  }

  // A failed lookup is an observation, too (lecture slides 35–36).
  const hunt = [
    {
      goal: '先确认哪一条事实？',
      choices: [
        ['查 Apple TV 能用什么遥控', '这是个合理的联想。不过它默认了最初的程序就是 Apple TV。请先找能验证这个前提的材料。'],
        ['查 Apple Remote 最初的用途', '资料写着，它原本用来操作 Front Row 媒体中心。', 'Apple Remote → Front Row 媒体中心'],
        ['查今天的 Mac 有哪些快捷键', '你在查现在的操作方式。题目要先锁定当年与遥控器配套的程序。']
      ]
    },
    {
      goal: '知道了程序名，下一条查询选什么？',
      choices: [
        ['查 Front Row', '没有唯一匹配。候选里有 Front Row Motorsports 和 Front Row (software)。', 'Front Row → 有重名，需要消歧'],
        ['提交 Front Row', '找到了程序，题目还在问另一个控制设备。需要再走一跳。'],
        ['改查同年的 iPod', '同一年上市不能证明能控制同一个程序。沿刚查到的专有名词继续。']
      ]
    },
    {
      goal: '检索返回了一组候选项。哪个和上一条记录相符？',
      choices: [
        ['Front Row Motorsports', '名称相似，类型不符。上一步找的是媒体中心软件。'],
        ['再次原样搜 Front Row', '同一个索引和同一个词，仍会返回同一组候选。加上类型试试。'],
        ['Front Row (software)', '软件条目列了两种控制方式，Apple Remote 和键盘功能键。', 'Front Row (software) → 遥控器或键盘功能键']
      ]
    },
    {
      goal: '手里的证据足够回答原问题了吗？',
      choices: [
        ['提交「键盘上的功能键」', '两个事实接上了。起初的程序是 Front Row，而它也能用键盘功能键控制。', '结束查询 · 键盘功能键'],
        ['提交「Apple Remote」', '它确实能控制这个程序。别漏读题目里的「除了」。'],
        ['继续查所有苹果设备', '问题只需要另一种有证据的控制方式。已有充分依据时可以停下来。']
      ]
    }
  ];
  const options = $('#search-options');
  const log = $('#search-log');
  const result = $('#search-result');
  let step = 0;
  function ask() {
    $('#question-step').textContent = step === 4 ? '证据齐了' : '第 ' + (step + 1) + ' 步 / 4';
    $('#question-clue').textContent = hunt[step]?.goal || '任务完成。重名条目改变了查法。';
    options.replaceChildren();
    if (!hunt[step]) return;
    for (const [label, message, evidence] of hunt[step].choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        result.classList.toggle('caution', !evidence);
        result.textContent = message;
        if (!evidence) return;
        const record = document.createElement('li');
        record.textContent = evidence;
        log.append(record);
        ++step;
        ask();
        // Keep the user's place when the previous set of choices disappears.
        const target = options.firstElementChild || $('#search-again');
        target.focus({preventScroll:true});
      });
      options.append(button);
    }
  }
  $('#search-again').addEventListener('click', () => {
    step = 0;
    result.textContent = '';
    log.replaceChildren();
    ask();
    options.firstElementChild.focus();
  });
  ask();
  $('.word-lab').hidden = false;

  // Table 1 of Yao et al. Each bar uses a zero baseline and the same 0–100 scale.
  const switches = all('[data-bench]');
  const bars = all('.score');
  const baseline = $('#baseline');
  const results = Object.fromEntries(bars.map(el => [el.dataset.id, el.dataset.scores.split(',').map(Number)]));
  const explanations = {
    standard: '直接回答的基线既没有显式推理，也没有检索。',
    cot: '保持对比方法不变，换一项任务，看看两者的顺序会不会对调。',
    act: '两种方法都能行动。加上显式推理后，两个任务上的分数都上升了。',
    sc: '自洽投票采样了多条路径，比较时也要记下模型调用的成本。',
    screact: '先投票，在票数分散时才改用外部证据。',
    reactsc: '先检索，在步数用完仍没有回答时再投票。'
  };
  let task = 0;
  function draw() {
    select(switches, switches[task]);
    const rival = baseline.value;
    $('#plot-title').textContent = task ? 'FEVER · 事实核验准确率' : 'HotpotQA · 多跳问答精确匹配率';
    for (const bar of bars) {
      const id = bar.dataset.id, value = results[id][task];
      bar.style.setProperty('--value', value + '%');
      bar.querySelector('b').textContent = value.toFixed(1) + '%';
      bar.classList.toggle('compared', rival === id);
    }
    const diff = results.react[task] - results[rival][task];
    const phrase = diff > 0 ? ' 高 ' : ' 低 ';
    $('#score-note').textContent = 'ReAct 比 ' + baseline.selectedOptions[0].textContent + phrase
      + Math.abs(diff).toFixed(1) + ' 个百分点。' + explanations[rival];
  }
  for (const [i, button] of switches.entries()) {
    button.addEventListener('click', () => {task = i; draw();});
  }
  baseline.addEventListener('change', draw);
  draw();
  $('.scores-lab').hidden = false;
})();
