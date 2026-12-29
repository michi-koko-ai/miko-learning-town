// Each explanation addresses a specific alternative. The last item marks
// the best answer. Only missed question indexes are kept in page memory.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const questions = $('#questions');
  const bank = questions ? JSON.parse(questions.textContent) : [
    {
      name:'课程设计 · Course Design', target:'intro', cat:3,
      prompt:'想知道助手真的会核对地点，哪组测试最有说服力？',
      choices:[
        ['选十个已经调试过的例子，看草稿是否流畅。','这会反复奖励系统已经见过的题，也没有检查地点和执行动作。'],
        ['留出换场和冲突两类新题，分别检查证据和权限。','这能区分能核实地点的系统、总是照抄旧票的系统，以及总是拒答的系统。',true],
        ['允许无限次尝试，记录每道题最好的结果。','只报告最好的一次会掩盖成本和失败频率。还要报告尝试条件。']
      ]
    },
    {
      name:'智能体简史 · Agent History', target:'history', cat:1,
      prompt:'给模型两次示范，它就能按新格式查课表。模型权重（Model Weights）没变，什么发生了变化？',
      choices:[
        ['它已经用示范完成了一轮微调（Fine-Tuning）。','微调会更新模型参数。题目明确说了权重没有变化。'],
        ['它把这个新技能永久写回了训练数据。','一次推理没有这样的保证。移走示例再试，表现就可能变化。'],
        ['示范改变了当前上下文（Context），影响了这一次生成。','这属于上下文学习（In-Context Learning）。反馈循环在大模型之前就已经存在。',true]
      ]
    },
    {
      name:'架构与反馈 · Architecture & Feedback', target:'loop', cat:2,
      prompt:'下面哪一条最能说明模型根据外界反馈重新选了行动？',
      choices:[
        ['读到「场地变更」，模型决定从查旧票改为查当天场次。','返回值改变了模型选择的工具和参数，这就是一个可检查的决策点。',true],
        ['程序看到空结果，按预设规则再调用同一接口。','这里发生了反馈，但重试由写好的分支决定。不能据此断定是模型重新规划。'],
        ['助手写出一段很详细的计划，没有查过公告。','计划更新了内部状态，还没有观察到外部结果。']
      ]
    },
    {
      name:'推理与行动 · Reasoning & Acting', target:'scores', cat:0,
      prompt:'论文里一组选中的失败轨迹，被标为幻觉（Hallucination）的比例为零。能推出什么？',
      choices:[
        ['只要有检索，模型就不可能虚构事实。','检索可能失败或返回无关材料。这个样本不能覆盖所有未来任务。'],
        ['这个样本未观察到这一类错误，仍可能有其他失败。','样本范围、错误定义和分母都要保留。推理错误和检索错误也会让任务失败。',true],
        ['这组方法在所有任务上都比纯推理更准。','样本中的错误类型和整个测试集的得分是两个指标。对比思维链（Chain-of-Thought，CoT）时，两个任务的方向也不同。']
      ]
    },
    {
      name:'记忆与授权 · Memory & Authorization', target:'permission', cat:4,
      prompt:'Koko 同意发旧稿，放映地点却换了。怎样兼顾记忆和权限？',
      choices:[
        ['把「Koko 同意过」保存为长期偏好。','针对一次操作的同意不能概括成永久偏好。'],
        ['保留整段聊天，直接把新地点发出去。','保留记录有助于回看，却不能替代对本次操作的明确同意。'],
        ['保留旧稿和变更依据，给新版重新请求确认。','事实可以更新，确认范围需要独立核对。旧版本的授权不自动延续。',true]
      ]
    },
    {
      name:'复合系统 · Compound AI Systems', target:'call', cat:1,
      prompt:'客户端（Client）通过模型上下文协议（Model Context Protocol，MCP）找到了读文件工具，传入的路径也是字符串。还缺什么？',
      choices:[
        ['核对读取权限，再看工具实际返回了什么。','发现能力、字段合法、获得许可、执行成功是不同的判断。',true],
        ['只要能发现工具，就说明所有文件都可读。','发现工具说明这个能力存在。资源和操作者的权限另行判断。'],
        ['把这次请求记为完成，文件内容从名字推测。','请求发出不能证明读取成功。只有实际观察才能支撑回答。']
      ]
    },
    {
      name:'可靠性 · Reliability', target:'reliability', cat:5,
      prompt:'两次检索都读同一份过期公告。能按独立重试（Independent Retry）的公式估算收益吗？',
      choices:[
        ['可以。只要分两次调用，事件就独立。','两次调用共享同一条错误来源，失败很可能相关。'],
        ['不能直接套。先换来源核对，检查错误能否被发现。','同源错误会反复出现。要先验证独立性、可检测性和重试的副作用。',true],
        ['可以。只要返回内容相同，就足够可靠。','同样的错答也非常一致。还需评测正确性（Correctness）和安全性（Safety）。']
      ]
    }
  ];
  const options = $('#options'), verdict = $('#verdict'), prompt = $('#prompt');
  const next = $('#quiz-next'), reset = $('#reset-quiz'), revisit = $('#revisit');
  const missedLinks = $('#repeat-links');
  const all = bank.map((_, i) => i);
  let items, missed, at, answered, ended, round;

  function refocus() {
    prompt.focus({preventScroll:true});
    $('#quiz').scrollIntoView({block:'start'});
  }
  function select(q, button, correct, why) {
    if (answered) return;
    answered = true;
    if (!correct) missed.push(items[at]);
    [...options.children].forEach((b, i) => {
      b.setAttribute('aria-disabled', 'true');
      if (q.choices[i][2]) b.classList.add('answer');
      else if (b === button) b.classList.add('miss');
      else b.tabIndex = -1;
    });
    const right = q.choices.find(c => c[2])[0];
    verdict.classList.toggle('caution', !correct);
    verdict.textContent = (correct ? '答对了。' : '再想一步。') + why + (correct ? '' : '　建议选「' + right + '」');
    next.textContent = at + 1 === items.length ? '查看结果 →' : '下一题 →';
    revisit.href = '#' + q.target;
    revisit.hidden = next.hidden = false;
    if (next.getBoundingClientRect().bottom > innerHeight - 12) next.scrollIntoView({block:'end'});
  }
  function question(moveFocus) {
    answered = false;
    const q = bank[items[at]];
    $('#reader').className = 'spot cat spot-' + q.cat;
    $('#round-info').textContent = (round > 1 ? '错题练习' : '课后自测') + '　' + (at+1) + ' / ' + items.length + ' · ' + q.name;
    prompt.textContent = q.prompt;
    verdict.textContent = '';
    revisit.hidden = next.hidden = reset.hidden = true;
    options.replaceChildren();
    missedLinks.replaceChildren();
    for (const [answer, why, correct] of q.choices) {
      const button = document.createElement('button');
      button.textContent = answer;
      button.type = 'button';
      button.addEventListener('click', () => select(q, button, correct, why));
      options.append(button);
    }
    if (moveFocus) refocus();
  }
  function start(subset, focus = true) {
    round = subset === all ? 1 : round + 1;
    items = subset;
    missed = [];
    at = 0;
    ended = false;
    question(focus);
  }
  function summary() {
    ended = true;
    options.replaceChildren();
    $('#reader').className = 'spot cat spot-' + (missed.length ? 3 : 5);
    $('#round-info').textContent = round > 1 ? '错题复盘' : '本轮结果';
    prompt.textContent = '本轮答对 ' + (items.length - missed.length) + ' / ' + items.length + ' 题';
    verdict.classList.remove('caution');
    verdict.textContent = missed.length ? '点开下面的章节补看证据，或只重做还没有答对的题。' :
      '这一轮全部答对。现在合上答案，试着用放映会的故事向朋友讲一遍。';
    for (const i of missed) {
      const link = document.createElement('a');
      link.href = '#' + bank[i].target;
      link.textContent = bank[i].name + ' ↑';
      missedLinks.append(link);
    }
    revisit.hidden = true;
    reset.hidden = false;
    next.textContent = missed.length ? '只练错题 →' : '去分享 ↓';
    refocus();
  }
  next.addEventListener('click', () => {
    if (ended) {
      if (missed.length) start(missed);
      else location.hash = 'share';
    } else if (answered) {
      if (++at < items.length) question(true);
      else summary();
    }
  });
  reset.addEventListener('click', () => start(all));
  start(all, false);
  $('#quiz').hidden = false;
})();
