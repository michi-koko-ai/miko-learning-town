;(() => {
  'use strict';

  // A panel owns its controls and state. Only the diagram changes during a drag.
  const icons = {
    start: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2M4 3 2 5m18-2 2 2"/>',
    memory: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 7 9 7 9-7M3 18l6-6m12 6-6-6"/>',
    tools: '<path d="M5 3h14v18l-3-2-4 2-4-2-3 2ZM9 8h6m-6 4h3m-3 4h6"/>',
    serving: '<path d="M3 14h18l-4 5H7ZM6 14V8h12v6M9 8V4h6v4M2 21h20M9 11h1m4 0h1"/>',
    eval: '<path d="M3 3v18h18M7 16l4-5 4 2 6-8M16 5h5v5"/>',
    plan: '<path d="M5 5h7m-3 7h10M5 19h14M2 3v4m4 3v4m-4 3v4"/>',
    reset: '<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>'
  };
  const icon = key => `<svg class="msl-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${icons[key]}</svg>`;
  const button = (name, text, style = '') =>
    `<button type="button" data-msl-do="${name}" class="msl-btn ${style}">${text}</button>`;
  const choose = (key, label, options) => `
    <div class="msl-field" role="group" aria-label="${label}">
      <span class="msl-label">${label}</span>
      <div class="msl-choice">${options.map((o, i) => `<button type="button" class="msl-btn" data-msl-key="${key}" data-msl-option="${i}">${o}</button>`).join('')}</div>
    </div>`;
  const range = (key, label, from, to, unit, step = 1) => `
    <label class="msl-field">
      <span class="msl-label">${label}<b data-msl-value="${key}"></b></span>
      <input type="range" min="${from}" max="${to}" step="${step}" aria-label="${label}" data-msl-key="${key}" data-msl-unit="${unit}">
    </label>`;
  const metric = (label, value, tone = '') =>
    `<div class="msl-metric ${tone}"><span>${label}</span><strong>${value}</strong></div>`;
  const metrics = (...rows) => `<div class="msl-metrics">${rows.join('')}</div>`;
  const row = (a, b, c, tone = '') =>
    `<div class="msl-row ${tone}"><b>${a}</b><span>${b}</span><strong>${c}</strong></div>`;

  const ports = Object.create(null);

  ports.start = {
    title: '码头值班钟',
    task: '查清今天东线的末班船。先试一次西线回执，再让港口回传东线时刻。',
    initial: () => ({ kind: 1, budget: 2, log: [] }),
    controls: choose('kind', '下一轮收到', ['东线', '西线', '超时']) +
      range('budget', '查询预算', 1, 4, ' 次') +
      button('step', '运行一轮', 'msl-primary'),
    draw(s, action, panel) {
      const calls = s.log;
      const finished = () => calls.includes(0) || calls.length >= s.budget;
      if (action === 'step' && !finished()) calls.push(s.kind);
      const ok = calls.includes(0);
      const stop = finished();
      panel.querySelector('[data-msl-key="budget"]').disabled = !!calls.length;
      panel.querySelectorAll('[data-msl-key="kind"]').forEach(b => b.disabled = stop);
      const step = panel.querySelector('[data-msl-do="step"]');
      step.textContent = stop ? (ok ? '已敲钟' : '已停查') : `运行第 ${calls.length+1} 轮`;
      step.disabled = stop;
      const remaining = s.budget - calls.length;
      const records = Array.from({length: s.budget}, (_, i) => {
        const kind = calls[i];
        if (kind == null) return row(`#${i+1}`, stop ? '留存预算' : i === calls.length ? '请求今日东线船期' : '等待上一轮', stop ? '未用' : '待查', 'msl-muted');
        return row(`#${i+1}`, ['E-17 · 今日东线 17:00', 'W-17 · 今日西线 17:00', '未收到港口回执'][kind],
          ['符合', '方向错', '超时'][kind], kind === 0 ? 'msl-good' : 'msl-warn');
      }).join('');
      const log = `<div class="msl-line"><b>查询记录</b><span>还可查 ${remaining} 次</span></div>${records}`;
      if (ok) return [log, '证据齐全，停止查询', `回执 E-17 已签发，今日东线末班船为 17:00。${remaining ? '提前结束，省下剩余次数。' : '最后一轮也要先核对回执，证据达标就算成功。'}`, true];
      if (stop) return [log, '次数用尽，暂不敲钟', '今天东线的末班时间仍待确认。把缺少的回执交给值班员核对，不再发起查询。'];
      if (!calls.length) return [log, '准备查询', '旧船票上的 18:00 没有日期。每运行一轮花一次查询机会，首轮后锁定预算。'];
      return [log, '还不能敲钟', calls[calls.length-1] === 1 ?
        '西线也写着 17:00，仍不能替东线报时。下一轮带上东线编号重查。' :
        '没收到回执，无法判断今天是否开船。还有预算，可以改查备用信号台。'];
    }
  };

  // All four notices have already passed the date and location filters.
  const notices = [
    ['W1', 0.91, '大厅 18:00 关闭'],
    ['W2', 0.84, '邮船 17:00 截收'],
    ['W4', 0.72, '包裹 16:00 停取'],
    ['W5', 0.61, '大厅 09:00 开门']
  ];
  ports.memory = {
    title: '鲸湾公告架',
    task: '6 月 8 日的邮船几点截收？让能回答问题的公告排在首位，尽量少带无关信息。',
    initial: () => ({ top: 1, sort: 0 }),
    controls: range('top', '按相似度召回', 1, notices.length, ' 条') + choose('sort', '候选顺序', ['保留原序', '按业务重排']),
    draw(s) {
      const candidates = notices.slice(0, s.top);
      const hit = n => n[0] === 'W2';
      if (s.sort) candidates.sort((a,b) => Number(hit(b)) - Number(hit(a)));
      const found = candidates.some(hit);
      const noise = candidates.length - Number(found);
      const list = candidates.concat(notices.slice(s.top)).map(([id, score, desc], i) => {
        const selected = i < s.top;
        const relevant = id === 'W2';
        return row(id, `<span class="msl-score">${score.toFixed(2)}</span>${desc}`,
          !selected ? '未召回' : relevant ? '证据' : '噪声', !selected ? 'msl-muted' : relevant ? 'msl-good' : 'msl-warn');
      }).join('');
      const board = `<div class="msl-line"><b>鲸湾 · 6 月 8 日</b><span>证据 ${Number(found)}　噪声 ${noise}</span></div>${list}
        <div class="msl-note">小数是相似度分数，不能当作答对的概率。这里只将首条候选送给助手。</div>`;
      if (!found) return [board, '没有截收依据', '只取回 W1，大厅关门时间无法回答邮船的问题。重排也看不到 W2，先增加召回条数。'];
      if (!hit(candidates[0])) return [board, '找到了，但没送到', 'W2 进了候选集，排在前面的却是 W1。试试按业务重排，把截收公告送给助手。'];
      return [board, 'W2 · 邮船 17:00 截收',
        noise > 1 ? `候选中还有 ${noise} 条噪声。把召回量减到 2 条，看看首条是否变化。` :
          '召回 2 条就能找到 W2。重排让它越过相似度更高的 W1，助手可以引用原文。', true];
    }
  };

  ports.tools = {
    title: '冷藏舱对账台',
    task: 'R7 订了两格冷藏舱。码头已扣款，回执却超时，查单也暂时失败。怎样只付 18 枚贝壳？',
    initial: () => ({ expired: 0, lost: 0, calls: [{ key: 'K7', ticket: 'T42', added: 18, lost: true }], paused: false }),
    controls: choose('expired', '防重记录', ['仍有效', '已过期']) + choose('lost', '下次回执', ['收到', '又超时']) +
      `<div class="msl-actions">${button('reuse', '沿用原键', 'msl-primary')}${button('new', '换新键')}${button('pause', '人工对账')}</div>`,
    draw(s, action, panel) {
      const calls = s.calls;
      const last = () => calls[calls.length-1];
      const stop = () => s.paused || calls.length >= 3 || !last().lost;
      if (!stop()) {
        if (action === 'pause') s.paused = true;
        if (action === 'reuse' || action === 'new') {
          const key = action === 'reuse' ? 'K7' : 'K' + (7 + calls.length);
          const previous = !s.expired && calls.findLast(c => c.key === key);
          const ticket = previous ? previous.ticket : 'T' + (42 + calls.filter(c => c.added).length);
          calls.push({key, ticket, added: previous ? 0 : 18, lost: !!s.lost});
        }
      }
      panel.querySelectorAll('[data-msl-key],.msl-actions button').forEach(b => b.disabled = stop());
      const total = calls.reduce((n, call) => n + call.added, 0);
      const ledger = metrics(metric('提交次数', calls.length + ' / 3'), metric('累计扣款', total + ' 贝壳', total > 18 ? 'msl-warn' : '')) +
        calls.map(c => row(c.key, `${c.ticket} · ${c.lost ? '回执超时' : '收到回执'}`, `+${c.added} 枚`, c.added ? (c.ticket === 'T42' ? '' : 'msl-warn') : 'msl-good')).join('') +
        '<div class="msl-note">教学账本只按有效业务键去重。每次都订 N7 两格，每格 9 枚，重试间隔和审批已简化。</div>';
      if (s.paused) return [ledger, '已暂停写入', `保留 R7 的提交记录，等查询恢复再人工核对 ${total / 18} 张票。暂停不会撤销已有扣款。`, total === 18];
      if (total > 18) return [ledger, `多扣了 ${total-18} 枚`,
        (calls.some(c => c.key !== 'K7' && c.added) ? '新键被当成另一笔预订。' : '同键的防重记录过期，服务又开了一张票。') +
        (stop() ? '停止提交，核对所有票号。' : '现在应暂停写入，转人工对账。')];
      if (!last().lost) return [ledger, '沿用 T42，未重复扣款', '仍在防重期内，参数也相同。码头返回了原票号。查询恢复后再按 R7 核对格数和金额。', true];
      if (stop()) return [ledger, '三次用完，等待对账', '票号始终是 T42，客户端却没收到回执。停止写入，保留 R7 转人工核对。'];
      return [ledger, '客户端仍不知道结果', s.expired ? '原防重记录已经失效，沿用 K7 也有重复扣款风险。先暂停，等查询恢复。' :
        '账本展示的是码头视角。这里服务承诺在有效期内去重，试试用相同参数和 K7 重试。'];
    }
  };

  const headCounts = [1, 4, 8, 16, 32];
  ports.serving = {
    title: '船队显存水位',
    task: '12 艘船各要缓存 5120 个词元。试选一种模型架构，让全部日志都装进 6 GiB。',
    initial: () => ({ length: 4096, arch: 2 }),
    controls: range('length', '每船上下文', 1024, 16384, ' 格', 1024) +
      choose('arch', '模型的 KV 头数', headCounts),
    draw(s) {
      const heads = headCounts[s.arch];
      const kib = 2 * heads * 128 * 2 * 32 / 1024;
      const perBoat = kib * s.length / 1024;
      const capacity = 6144;
      const need = perBoat * 12;
      const max = Math.floor(capacity / perBoat);
      const arch = heads === 1 ? 'MQA' : heads === 32 ? 'MHA' : 'GQA';
      const spare = capacity - need;
      const ratio = Math.min(1, need / capacity);
      const board = metrics(metric('每格占用', kib + ' KiB'), metric('每艘占用', perBoat + ' MiB'), metric('最多接待', max + ' 艘')) +
        `<div class="msl-line"><b>12 艘所需</b><span>${need} / ${capacity} MiB</span></div>
        <div class="msl-tank" aria-hidden="true"><span class="${spare < 0 ? 'msl-full' : ''}" style="width:${100 * ratio}%"></span></div>
        <div class="msl-line"><b>${arch} · ${32 / heads} 个查询头一组</b><span>${spare < 0 ? '超出' : '剩余'} ${Math.abs(spare)} MiB</span></div>
        <div class="msl-note">每格存 K、V 两份 × ${heads} 个头 × 128 维 × 2 字节 × 32 层。净预算只算缓存，无前缀共享和额外开销。头数由模型架构决定。</div>`;
      if (s.length < 5120) return [board, '先留出增长空间', '把每船上下文调到 5120 格，看看加上输出后还能接几艘船。'];
      if (spare < 0) return [board, '船队超出预算', `最多接 ${max} 艘，装下后还剩 ${capacity-max*perBoat} MiB，放不下下一艘。试选 KV 头更少的架构。`];
      return [board, '12 艘都能写满', `每船至少留了 5120 格。此配置每格占用是同规格 MHA 的 1/${32/heads}。实际速度还要测量。`, true];
    }
  };

  // Compute each probability directly to avoid calling a rounded near-certainty 100%.
  const percent = (x, exactOne) => {
    if (exactOne) return '100%';
    if (x === 0) return '0%';
    if (x < .0001) return '＜0.01%';
    if (x > .9999) return '＞99.99%';
    return +(100 * x).toFixed(2) + '%';
  };
  const ks = Array.from({length: 10}, (_, i) => i + 1);
  const xPos = k => 100 * (k - 1) / 9;
  const yPos = p => 100 * (1 - p);
  const line = (fn, cls) => `<polyline class="${cls}" points="${ks.map(k => `${xPos(k)},${yPos(fn(k))}`).join(' ')}" />`;
  ports.eval = {
    title: '观星台可靠性曲线',
    task: '单次成功率固定，把尝试次数从 1 调到 5。至少成功一次和次次成功，哪条曲线会下降？',
    initial: () => ({ p: 80, k: 3 }),
    controls: range('p', '单次成功率 p', 0, 100, '%') + range('k', '尝试次数 k', 1, 10, ' 次'),
    draw(s) {
      const {k} = s;
      const p = s.p / 100;
      const some = n => 1 - (1-p) ** n;
      const all = n => p ** n;
      const board = metrics(
        metric(`至少一次 · pass@${k}`, percent(some(k), p === 1), 'msl-good'),
        metric(`每次都成 · pass^${k}`, percent(all(k), p === 1), 'msl-warn')) +
        `<div class="msl-plot" aria-hidden="true">
          <span class="msl-y">100%</span><span class="msl-y" style="top:50%">50%</span><span class="msl-y" style="top:100%">0%</span>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
            <path d="M0 0H100M0 50H100M0 100H100" stroke="#c1d2d5" />
            <path d="M${xPos(k)} 0V100" stroke="currentColor" stroke-dasharray="2 3"/>
            ${line(some, 'msl-upper')}${line(all, 'msl-lower')}
          </svg>
          <span class="msl-dot" style="left:${xPos(k)}%;top:${yPos(some(k))}%"></span>
          <span class="msl-dot msl-square" style="left:${xPos(k)}%;top:${yPos(all(k))}%"></span>
          ${ks.map(i => `<span class="msl-x ${i === k ? 'msl-selected' : ''}" style="left:${xPos(i)}%">${i}</span>`).join('')}
        </div>
        <div class="msl-note">横轴为尝试次数 k。假设同一任务各次独立且成功率相同。实线为 1 − (1 − p)ᵏ，虚线为 pᵏ。</div>`;
      if (!p || p === 1) return [board, '两条曲线重合', '当单次结果完全确定时，改变尝试次数不会改变通过率。把 p 调到 80% 再试。'];
      if (k === 1) return [board, '只试一次，两者相等', '再多试一次，至少成功一次的机会增加，但要求两次都成功会更难。'];
      return [board, '重试提高了命中机会', `至少一次成功的概率是 ${percent(some(k),false)}。如果连续 ${k} 次都得正确出票，成功率降到 ${percent(all(k),false)}。`];
    }
  };

  const jobs = [['枫 A', 4], ['月 B', 3], ['鱼 C', 2], ['铃 D', 1]];
  const join = 1;
  const serial = jobs.reduce((n, job) => n + job[1], join);
  const critical = Math.max(...jobs.map(job => job[1])) + join;
  const schedule = (count, overhead) => {
    const setup = (count - 1) * overhead;
    const ready = Array(count).fill(setup);
    const rows = [['调度', 0, setup, 'msl-setup']];
    // Longest queries first. Each query takes the earliest available worker.
    jobs.forEach(([name, seconds]) => {
      const i = ready.indexOf(Math.min(...ready));
      rows.push([name, ready[i], seconds, '']);
      ready[i] += seconds;
    });
    const finish = Math.max(...ready);
    rows.push(['汇总', finish, join, 'msl-join']);
    return { rows, setup, total: finish + join };
  };
  ports.plan = {
    title: '枫桥电台调度表',
    task: '收齐四座码头的灯单再汇总。试着增加电台，再把调度开销调高，怎样排班最快？',
    initial: () => ({ workers: 1, cost: 0 }),
    controls: choose('workers', '并行电台', ['1 台','2 台','3 台','4 台']) +
      range('cost', '每增一台的调度开销', 0, 4, ' 秒'),
    draw(s) {
      const trials = [1,2,3,4].map(n => schedule(n, s.cost));
      const {rows, total, setup} = trials[s.workers];
      const best = Math.min(...trials.map(t => t.total));
      const scale = 20;
      const board = metrics(metric('串行', serial + ' 秒'), metric('本次', total + ' 秒'), metric('其中调度', setup + ' 秒')) +
        `<div class="msl-gantt">${rows.map(([name, start, seconds, cls]) => `
          <div class="msl-gantt-row"><span>${name}</span><div class="msl-track">
            <span class="${cls}" style="left:${100*start/scale}%;width:${100*seconds/scale}%"></span>
          </div><b>${start}–${start+seconds} 秒</b></div>`).join('')}
          <div class="msl-gantt-row" aria-hidden="true"><span></span><div class="msl-axis"><span>0</span><span>5</span><span>10</span><span>15</span><span>20</span></div></div>
        </div>
        <div class="msl-note">先统一调度，再按 A 到 D 依次派单，哪台空闲就接下一项。忽略调度时，关键路径是枫码头 4 秒＋汇总 1 秒，最快 ${critical} 秒。四次查询和汇总共花 5 枚币。</div>`;
      const delta = serial-total;
      const summary = delta ? `比串行${delta > 0 ? '快' : '慢'} ${Math.abs(delta)} 秒` : '与串行用时相同';
      const tip = (s.workers === 3 ? '三台电台就能在 4 秒内查齐灯单。第四台只增加调度时间。' :
          total - setup > critical ? '查询还在排队。多开一台能减少等待，但要留意额外的调度时间。' :
            '查询已经够快。试试少开一台电台，省下的调度时间能否抵消排队时间？');
      return [board, summary, `当前最短用时为 ${best} 秒。${total === best ? '试着改变调度开销，看看最省时的电台数会不会变。' : tip}`, total === best];
    }
  };

  window.MikoSim = (root, islandId) => {
    const port = ports[islandId];
    if (!root || !port) return;
    root.classList.add('msl-root');
    root.innerHTML = `<div class="msl-panel" role="group" aria-label="${port.title}">
      <div class="msl-heading">${icon(islandId)}<strong>${port.title}</strong>
        ${button('reset', icon('reset') + '重置', 'msl-reset')}
      </div>
      <div class="msl-task">${port.task}</div>
      <div class="msl-controls">${port.controls}</div>
      <div class="msl-board"></div>
      <div class="msl-result" role="status" aria-live="polite" aria-atomic="true"></div>
    </div>`;
    const panel = root.querySelector('.msl-panel');
    const controls = panel.querySelectorAll('[data-msl-key]');
    const result = panel.querySelector('.msl-result');
    let state;
    function update(action) {
      if (action === 'reset') {
        state = port.initial();
        controls.forEach(el => el.disabled = false);
      }
      controls.forEach(el => {
        const key = el.dataset.mslKey;
        const value = state[key];
        if (el.type === 'range') {
          el.value = String(value);
          const text = value + el.dataset.mslUnit;
          el.setAttribute('aria-valuetext', text);
          panel.querySelector(`[data-msl-value="${key}"]`).textContent = text;
        } else {
          el.setAttribute('aria-pressed', String(value === Number(el.dataset.mslOption)));
        }
      });
      const [board, title, message, success] = port.draw(state, action, panel);
      panel.querySelector('.msl-board').innerHTML = board;
      result.classList.toggle('msl-good', Boolean(success));
      result.innerHTML = `<strong>${title}</strong>${message}`;
    }
    panel.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn || !panel.contains(btn) || btn.disabled) return;
      if (btn.dataset.mslKey) state[btn.dataset.mslKey] = Number(btn.dataset.mslOption);
      update(btn.dataset.mslDo);
      if(btn.disabled)panel.querySelector('[data-msl-do="reset"]').focus({preventScroll:true});
    });
    panel.addEventListener('input', e => {
      const el = e.target;
      if (el.type !== 'range' || el.disabled) return;
      state[el.dataset.mslKey] = Number(el.value);
      update();
    });
    update('reset');
  };
})();
