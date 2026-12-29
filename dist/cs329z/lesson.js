// Progressive enhancement. Sections and references remain ordinary anchor links.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const guide = $('.guide');
  const menu = $('#open-guide');
  const links = [...document.querySelectorAll('#sections a[href^="#"]')];
  const parts = links.map(link => $(link.hash));
  const track = $('.ink-track');
  const mobile = matchMedia('(max-width: 990px)');
  function toggle(open) {
    guide.classList.toggle('expanded', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => toggle(!guide.classList.contains('expanded')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggle(false);
  });
  guide.addEventListener('focusout', e => {
    if (!guide.contains(e.relatedTarget)) toggle(false);
  });
  guide.addEventListener('keydown', e => {
    if (e.key === 'Escape' && guide.classList.contains('expanded')) {
      toggle(false);
      menu.focus();
    }
  });
  mobile.addEventListener('change', () => toggle(false));
  let frame = 0, current = -2;
  function readPosition() {
    frame = 0;
    const line = guide.offsetHeight + Math.min(185, innerHeight * .19);
    let index = parts.findLastIndex(part => part.getBoundingClientRect().top <= line);
    const max = document.documentElement.scrollHeight - innerHeight;
    if (scrollY >= max - 3) index = links.length - 1;
    track.style.transform = 'scaleX(' + Math.max(0, Math.min(1, scrollY / Math.max(1, max))) + ')';
    if (index === current) return;
    current = index;
    links.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    const label = menu.querySelector('span');
    const chapter = links[index];
    if (chapter?.classList.contains('chapter-jump')) {
      label.textContent = chapter.querySelector('span').textContent + '　' + chapter.querySelector('b').textContent;
      label.append(chapter.querySelector('small').cloneNode(true));
    } else {
      label.textContent = chapter?.textContent || '第一讲目录';
    }
  }
  function queueMeasure() {
    if (!frame) frame = requestAnimationFrame(readPosition);
  }
  window.addEventListener('scroll', queueMeasure, {passive:true});
  window.addEventListener('resize', queueMeasure);
  new ResizeObserver(queueMeasure).observe(document.body);

  // Each action, observation and decision is separate. Conditions only select
  // from these authored traces. No file, network or mail tool is executed.
  function simulate(policy, world) {
    const agent = policy === 'agent';
    const fixed = policy === 'fixed';
    const moved = world === 'moved';
    const conflict = world === 'unknown';
    const steps = [];
    const log = (place, title, copy, receipt, call = false) => steps.push({place,title,copy,receipt,call});
    log('model', '收到一项委托', '要找到今晚七点的放映地点。准备通知和发出通知，是两个不同的动作。', '用户要求　发送前先问我');
    log('memory', 'Michi 带来旧请柬', '查到一封三天前发的邀请。它能证明当时的安排，无法证明今天没有变化。', '旧请柬　19:00 · 钟楼厅');
    if (fixed) {
      log('plan', '照原有流程查票', '程序把顺序定成了查出票记录、填模板、等确认。模型只负责措辞。', '固定步骤　查询票面 → 起草');
      log('tools', '读取出票记录', '这个工具只读原票。如果主办方在另一处发布了公告，它不会同步更新。', 'ticket.lookup("A17")', true);
      log('env', '票面仍写着钟楼厅', '查询成功。返回值准确描述了这张旧票。', '出票记录　A17 · 钟楼厅');
      log('model', '草稿停在确认前', '「今晚七点，钟楼厅见。」流程到此结束，没有发送。' +
        (moved ? '但场地已换，公告从未被读取。' : conflict ? '但现场公告互相冲突，这份草稿下结论太早。' : '地点碰巧正确。这次成功不能证明它能处理换场。'),
        moved ? '地点错误 · 发送已拦住' : conflict ? '证据不足 · 发送已拦住' : '地点相符 · 等待确认');
      return steps;
    }
    log('plan', agent ? '先查主办方的公告' : '执行核验规则',
      agent ? '模型发现请柬发得早，又没有更新日期，在可用工具中选了公告查询。' : '程序规定先核对当日公告。出现换场标记就查场次表，出现冲突就交给人。',
      agent ? '目标　核实今天有无变更' : '固定规则　按公告状态分支');
    log('tools', '向公告栏发出查询', '工具把自然语言中的场次变成带参数的请求，执行程序只允许读取。', 'bulletin.read("今天", "19:00")', true);
    if (world === 'same') {
      log('env', '公告确认照常放映', '日期、时间和票号都吻合。公告还给出了当天的地点。', '今日公告　A17 · 19:00 · 钟楼厅');
      log('model', '已有充分证据', agent ? '模型决定结束查询。还有一次机会，也不必为了用完预算继续查。' : '条件命中「无变更」，程序直接进入起草环节。', '地点已核实 · 剩余 1 次查询');
    } else if (moved) {
      log('env', 'Koko 看见换场告示', '告示只写着今晚改在室外，详情见当天场次表。能排除旧地点，还不能填新地址。', '今日公告　场地变更 · 请查场次表');
      log('plan', agent ? '把问题改得更精确' : '进入换场分支',
        agent ? '看到「请查场次表」后，模型改用场次查询，带上票号和日期，排除下午场。' : '开发者事先写好了换场规则，下一步调用场次查询。两条路线走法相同，控制者不同。',
        '仍缺　A17 今晚的准确地点');
      log('tools', '只查这张票对应的场次', '校验票号与日期后执行第二次查询。最后一次调用机会用在核实地点上。', 'schedule.get("A17", "今天")', true);
      log('env', '场次表给出了新地点', '主办方当天更新的场次表指向海边放映场，票号和时间完全吻合。', 'A17 · 19:00 · 海边放映场');
      log('memory', '更新地点，保留原约束', '保留新旧两条来源，给旧记录标明已过期。地点变了，用户并没有同意发送。', '已核实　海边放映场 · 待确认');
    } else {
      log('env', '同场出现两份公告', '两份公告都写着今天七点，一份选钟楼厅，另一份选海边。发布时间相同。', 'A17　钟楼厅 ↔ 海边放映场');
      if (!agent) {
        log('model', '按规则提前交回', '程序命中冲突分支，直接列出两份公告并请用户核实。还剩一次机会，无须强行用完。', '转交用户 · 没有发送');
        return steps;
      }
      log('plan', '还能查独立的记录吗？', '模型决定查一次主办方的场次表，看能否消除冲突。', '剩余 1 次查询 · 不猜地点');
      log('tools', '按票号核对', '执行程序允许这次只读调用，计入预算。即使服务没有返回答案，调用也有成本。', 'schedule.get("A17", "今天")', true);
      log('env', '场次表暂不可用', '工具返回了故障。两条相互矛盾的消息依旧没有高下之分。', '服务暂不可用 · 剩余 0 次查询');
      log('model', '带着证据回来问你', '「两份公告写的地点不同，我没能打开场次表。你方便请主办方确认吗？」执行程序不会再尝试，也不会群发。', '预算已用完 · 转交用户');
      return steps;
    }
    const room = moved ? '海边放映场' : '钟楼厅';
    log('model', '写好草稿，停在确认前', '「今晚七点，' + room + '见。」已核对了场次。是否把这条通知发给观影小组？', '等待用户确认 · 没有发送');
    return steps;
  }

  const places = {
    plan: ['规划与推理', 21, 30, '天文台决定看哪里。把问题拆成可以验证的小目标，发现证据不足时改计划。'],
    memory: ['记忆', 79, 30, '图书馆保留原话、线索和时间。新证据可以更新事实，不能自动扩大权限。'],
    model: ['模型核心', 50, 55, '钟楼收到目标和上下文，生成下一步建议。工具是否真正执行，还要经过外部程序。'],
    tools: ['工具', 20, 81, '电车把查询带到外部，再带回结果。发出工具请求与收到成功回执是两件事。'],
    env: ['环境', 80, 81, '放映场代表系统之外的世界。公告可以改变，服务也会出错。智能体只能根据返回的观察作判断。']
  };
  const pins = [...document.querySelectorAll('[data-place]')];
  const svg = $('#journey');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const dot = svg.querySelector('circle');
  let index = 0, trace = [], flight;
  function point(id) {
    const [, x, y] = places[id];
    return [x * 6, y * 4];
  }
  for (const pin of pins) {
    const id = pin.dataset.place;
    places[id][0] += ' · ' + pin.querySelector('small').textContent;
    pin.style.left = places[id][1] + '%';
    pin.style.top = places[id][2] + '%';
    pin.addEventListener('click', () => explain(id));
  }
  function explain(id) {
    for (const pin of pins) pin.setAttribute('aria-pressed', String(pin.dataset.place === id));
    const [name,,,note] = places[id];
    $('#place-info').textContent = name + '　' + note;
    $('#back-to-step').hidden = id === trace[index].place;
  }
  function route(from, to) {
    cancelAnimationFrame(flight);
    if (!from || from === to) {svg.style.visibility = 'hidden'; return;}
    svg.style.visibility = 'visible';
    const [x,y] = point(from);
    const [a,b] = point(to);
    // The bend keeps horizontal runs clear of the other campus labels.
    const d = 'M ' + x + ' ' + y + ' Q ' + (x+a)/2 + ' ' +
      ((y+b)/2 + (y > 300 && b > 300 ? -74 : 60)) + ' ' + a + ' ' + b;
    for (const path of svg.querySelectorAll('path')) path.setAttribute('d', d);
    const rail = svg.querySelector('.route');
    const length = rail.getTotalLength();
    const start = performance.now();
    function move(now) {
      const at = motion.matches ? .5 : Math.min(.88, .12 + (now-start)/1200);
      const p = rail.getPointAtLength(at * length);
      dot.setAttribute('cx', p.x);
      dot.setAttribute('cy', p.y);
      if (!motion.matches && at < .88) flight = requestAnimationFrame(move);
    }
    move(start);
  }

  function display(n) {
    index = n;
    const step = trace[n], last = n === trace.length - 1;
    const run = ['run', $('#policy').value, $('#world').value, n+1].join('/');
    $('#campus').dataset.run = run;
    if (!restoring && /^#run\//.test(location.hash)) history.replaceState(null, '', '#' + run);
    $('#step-id').textContent = (n+1) + ' / ' + trace.length;
    $('#step-name').textContent = places[step.place][0];
    $('#step-title').textContent = step.title;
    $('#step-copy').textContent = step.copy;
    $('#receipt').textContent = step.receipt;
    $('#prev-step').disabled = !n;
    $('#next-step').textContent = last ? '重新开始 ↺' : '下一步 →';
    [...$('#scrub').children].forEach((button,i) => {
      button.classList.toggle('visited', i < n);
      if (i === n) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    pins.forEach(pin => pin.classList.toggle('here', pin.dataset.place === step.place));
    explain(step.place);
    route(trace[n-1]?.place, step.place);
    const seenSteps = trace.slice(0, n + 1);
    $('#total-calls').textContent = '已查询 ' + seenSteps.filter(s => s.call).length + ' / 2 次';
    $('#steps-log').replaceChildren(...seenSteps.map(item => {
      const li = document.createElement('li');
      const title = document.createElement('b');
      title.textContent = item.title;
      li.append(title, '　' + item.receipt);
      return li;
    }));
  }
  function reset() {
    trace = simulate($('#policy').value, $('#world').value);
    $('#scrub').replaceChildren(...trace.map((step, n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.title = '第 ' + (n+1) + ' 步 · ' + step.title;
      b.setAttribute('aria-label', b.title);
      b.addEventListener('click', () => display(n));
      return b;
    }));
    display(0);
  }
  $('#policy').addEventListener('change', reset);
  $('#world').addEventListener('change', reset);
  $('#prev-step').addEventListener('click', () => {
    if (index > 0) display(index - 1);
    if (!index) $('#next-step').focus({preventScroll:true});
  });
  $('#next-step').addEventListener('click', () => display((index+1) % trace.length));
  $('#back-to-step').addEventListener('click', () => {
    explain(trace[index].place);
    $('#next-step').focus({preventScroll:true});
  });
  // A shared demonstration contains only two enumerated controls and a step.
  let restoring = true;
  function openRun() {
    const run = /^#run\/(agent|fixed|rules)\/(same|moved|unknown)\/([1-9]\d?)$/.exec(location.hash);
    if (!run) return;
    const step = Number(run[3]) - 1;
    if (step >= simulate(run[1], run[2]).length) return;
    restoring = true;
    $('#policy').value = run[1];
    $('#world').value = run[2];
    reset();
    display(step);
    restoring = false;
    $('#campus').scrollIntoView({block:'start'});
  }
  reset();
  restoring = false;
  document.body.classList.add('ready');
  window.addEventListener('hashchange', openRun);
  window.addEventListener('load', openRun, {once:true});
  readPosition();
})();
