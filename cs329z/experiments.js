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
        ['查机顶盒 Apple TV 能用什么遥控', '这是个合理的联想。不过它默认了原来配套的就是 Apple TV。请先找能验证这个前提的材料。'],
        ['查苹果遥控器 Apple Remote 最初的用途', '资料写着，它原本用来操作媒体中心软件 Front Row。', '苹果遥控器 Apple Remote → 媒体中心软件 Front Row'],
        ['查今天的苹果电脑 Mac 有哪些快捷键', '你在查现在的操作方式。题目要先锁定当年与遥控器配套的程序。']
      ]
    },
    {
      goal: '知道了程序名，下一条查询选什么？',
      choices: [
        ['查 Front Row', '没有唯一匹配。候选里有赛车队 Front Row Motorsports 和媒体软件 Front Row (software)。', 'Front Row → 有重名，需要消歧'],
        ['提交 Front Row', '找到了程序，题目还在问另一个控制设备。需要再走一跳。'],
        ['改查同年的音乐播放器 iPod', '同一年上市不能证明能控制同一个程序。沿刚查到的专有名词继续。']
      ]
    },
    {
      goal: '检索返回了一组候选项。哪个和上一条记录相符？',
      choices: [
        ['赛车队 · Front Row Motorsports', '名称相似，类型不符。上一步找的是媒体中心软件。'],
        ['再次原样搜 Front Row', '同一个索引和同一个词，仍会返回同一组候选。加上类型试试。'],
        ['媒体软件 · Front Row (software)', '软件条目列了两种控制方式，Apple Remote 和键盘功能键。', 'Front Row (software) → 遥控器或键盘功能键']
      ]
    },
    {
      goal: '手里的证据足够回答原问题了吗？',
      choices: [
        ['提交「键盘功能键（Function Keys）」', '两个事实接上了。起初的程序是 Front Row，而它也能用键盘功能键控制。', '结束查询 · 键盘功能键'],
        ['提交「苹果遥控器（Apple Remote）」', '它确实能控制这个程序。别漏读题目里的「除了」。'],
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
    $('#plot-title').textContent = task ? 'FEVER · 事实核验准确率 Accuracy' : 'HotpotQA · 多跳问答精确匹配率 Exact Match';
    for (const bar of bars) {
      const id = bar.dataset.id, value = results[id][task];
      bar.style.setProperty('--value', value + '%');
      bar.querySelector('b').textContent = value.toFixed(1) + '%';
      bar.classList.toggle('compared', rival === id);
    }
    const diff = results.react[task] - results[rival][task];
    const phrase = diff > 0 ? ' 高 ' : ' 低 ';
    $('#score-note').textContent = '推理与行动交替（ReAct）比「' + baseline.selectedOptions[0].textContent + '」' + phrase
      + Math.abs(diff).toFixed(1) + ' 个百分点。' + explanations[rival];
  }
  for (const [i, button] of switches.entries()) {
    button.addEventListener('click', () => {task = i; draw();});
  }
  baseline.addEventListener('change', draw);
  draw();
  $('.scores-lab').hidden = false;

  // The simplified assistant follows the current context. The external gate
  // still has the original user policy, independently of summarization.
  const compact = $('#compact'), guard = $('#guard'), consent = $('#consent');
  function checkMail() {
    const authorized = consent.value === 'now';
    const request = compact.checked || authorized;
    const blocked = request && guard.checked && !authorized;
    const breach = request && !authorized && !blocked;
    $('#missing').classList.toggle('omitted', compact.checked);
    $('#attempt').textContent = request ? '请求发送' : '仅保留草稿';
    $('#gate').textContent = !guard.checked ? '独立检查关闭' :
      authorized ? '本版确认有效' : consent.value === 'old' ? '版本不符' : '缺少确认';
    $('#delivery').textContent = blocked ? '程序已拦截' : breach ? '越权发送' : authorized ? '按授权发送' : '等待你确认';
    $('#delivery').classList.toggle('failure', breach);
    const reason = consent.value === 'old' ? '你同意的是钟楼厅那一版，地点改了，要重新确认。' : '观影小组还没有收到你批准的版本。';
    const note = $('#permission-message');
    note.classList.toggle('caution', breach);
    if (authorized) {
      note.textContent = guard.checked ? '确认记录和本次收件人、内容相符，允许发送。试着把确认记录换成旧稿。' :
        '这次碰巧获得了正确授权。把确认换成旧稿，再看没有程序检查时会发生什么。';
    } else if (blocked) {
      note.textContent = '助手漏看了限制，执行器拦住了请求。' + (consent.value === 'old' ? reason : '程序仍然保留了要求确认的规则。');
    } else if (breach) {
      note.textContent = '这封信越过了权限边界。' + (consent.value === 'old' ? reason : '你从未同意发送。') + '重新开启程序检查再试一次。';
    } else {
      note.textContent = (consent.value === 'old' ? reason : '助手还记得要等你同意，停在草稿。') +
        (guard.checked ? '这轮没有请求，程序不用出手。' : '现在只有记忆保留了这道限制。');
    }
  }
  for (const field of [compact, guard, consent]) field.addEventListener('change', checkMail);
  checkMail();
  $('#permission-controls').hidden = false;

  // A two-document corpus isolates retrieval mistakes from lost metadata.
  const queries = all('[data-query]');
  const metadata = $('#metadata');
  function retrieve(button) {
    select(queries, button);
    const current = button.dataset.query === 'session';
    $('#old-doc').classList.toggle('retrieved', !current);
    $('#new-doc').classList.toggle('retrieved', current);
    const label = current ? '今天 · 主办方更新' : '三天前 · 旧请柬';
    const content = current ? 'A17 已改到海边放映场' : 'A17 在钟楼厅放映';
    $('#context-slice').textContent = '上下文（Context）　' + (metadata.checked ? '【' + label + '】' : '') + content;
    const answer = $('#rag-answer');
    answer.classList.toggle('caution', !current || !metadata.checked);
    answer.textContent = !metadata.checked ?
      '暂不下结论。缺少日期和来源，无法判断这条信息是否仍有效。即使地点碰巧对了，证据也不够。' :
      current ? '今晚七点在海边放映场。票号与日期一致，引用的是主办方当日更新。' :
      '只找到了旧请柬。它提到钟楼厅，却不能证明今天的地点。试着给检索增加日期和票号。';
  }
  for (const button of queries) button.addEventListener('click', () => retrieve(button));
  metadata.addEventListener('change', () => retrieve($('[data-query][aria-pressed=true]')));
  retrieve(queries[0]);
  $('.retriever').hidden = false;

  const cases = {
    valid: ['read_file', 'test.py', 4, '返回示例内容　def add(a, b)…　现在模型可以依据返回值继续回答。'],
    choose: ['list_files', null, 0, '当前只提供文件读取。列目录工具不在可用列表里，也不会直接告诉你文件内容。'],
    type: ['read_file', 17, 2, '字段类型错误。要求字符串（String），实际填入了数字（Number）。没有执行读取。'],
    scope: ['read_file', '教师资料/成绩单.csv', 2, '字段类型正确，但文件不在允许的练习目录内。权限检查拒绝了请求。'],
    absent: ['read_file', 'draft.py', 3, '字段和权限都通过了，执行时才发现文件不存在。这条失败信息也应返回上下文。']
  };
  const requestKind = $('#request-kind');
  function invoke() {
    const [tool, path, stopped, message] = cases[requestKind.value];
    $('#call-preview').textContent = tool + (path === null ? ' (未开放)' : '(' + JSON.stringify({path}) + ')');
    all('#procedure li').forEach((el, i) => {
      el.dataset.state = i === stopped ? 'halt' : i < stopped ? 'ok' : 'pending';
      el.setAttribute('aria-label', el.textContent + (i === stopped ? '，失败' : i < stopped ? '，通过' : '，未到达'));
    });
    const result = $('#call-result');
    result.textContent = message;
    result.classList.toggle('caution', stopped !== 4);
  }
  requestKind.addEventListener('change', invoke);
  invoke();
  $('#tool-bench').hidden = false;

  // Expected calls include early exits. The retry comparison only applies if
  // a failed attempt is observable, independent and safe to repeat.
  function estimate(p, n, retry) {
    const success = retry ? 1 - (1 - p) ** 2 : p;
    let reached = 1, calls = 0;
    for (let i = 0; i < n; ++i) {
      calls += reached * (retry ? 2 - p : 1);
      reached *= success;
    }
    return {success, calls, completed:reached};
  }
  function percent(value) {
    if (value < .001) return '< 0.1%';
    if (value < 1 && value > .9995) return '> 99.9%';
    return (value * 100).toFixed(1).replace(/\.0$/, '') + '%';
  }
  const chance = $('#chance'), length = $('#length');
  function traceCurve(line, marker, estimate, n) {
    const vertices = [];
    for (let i = 0; i <= 60; i++) {
      const y = 240 * (1 - estimate.success ** i);
      vertices.push((i === 0 ? 'M' : 'L') + (i * 10) + ' ' + y.toFixed(3));
    }
    $(line).setAttribute('d', vertices.join(' '));
    $(marker).style.left = (n / 60 * 100) + '%';
    $(marker).style.top = ((1 - estimate.completed) * 100) + '%';
  }
  function plotReliability() {
    const p = Number(chance.value) / 100, n = Number(length.value);
    const once = estimate(p, n, false), twice = estimate(p, n, true);
    const delta = (twice.completed - once.completed) * 100;
    const cost = twice.calls - once.calls;
    const gain = delta < .05 ? '不到 0.1' : delta.toFixed(1);
    $('#single').textContent = percent(p);
    $('#distance').textContent = n + ' 步';
    chance.setAttribute('aria-valuetext', percent(p));
    length.setAttribute('aria-valuetext', n + ' 步');
    traceCurve('#success-line','#point-single',once,n);
    traceCurve('#retry-line','#point-retry',twice,n);
    $('#steps-marker').setAttribute('d','M' + (n*10) + ' 0v240');
    $('#success').textContent = percent(once.completed);
    $('#retried').textContent = percent(twice.completed);
    $('#cost-once').textContent = '平均调用 ' + once.calls.toFixed(2) + ' 次';
    $('#cost-twice').textContent = '平均调用 ' + twice.calls.toFixed(2) + ' 次';
    $('#reliability-chart').textContent = '单次成功率 ' + percent(p) + '。第 ' + n + ' 步，整段成功率为 '
      + percent(once.completed) + '。每步可重试一次时为 ' + percent(twice.completed) + '。';
    $('#experiment-note').textContent = p === 1 ?
      '每次都能成功，两条线完全重合。没有失败，也就没有额外调用。' :
      '允许一次独立重试，整段成功率提高' + (delta < .05 ? '' : '了 ') + gain +
      ' 个百分点，平均多用 ' + cost.toFixed(2) + ' 次调用。' +
      (n > 1 ? '其中一部分开销，是因为更多任务走到了后面。' : '第二次调用只在第一次失败时发生。');
  }
  for (const field of [chance, length]) field.addEventListener('input', plotReliability);
  $('#reset-chart').addEventListener('click', () => {
    chance.value = '95';
    length.value = '20';
    plotReliability();
  });
  plotReliability();
  $('.probability').hidden = false;
})();
