// Share only public lesson destinations. Never copy the current origin, query
// string, quiz answers, or free-form fragments into a link.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const base = $('link[rel=canonical]').href;
  const picker = $('#send-start'), address = $('#share-address');
  const note = $('#copy-notice'), manual = $('#manual-copy');
  const native = $('#send-native'), preview = $('#share-preview');
  const builders = $('#lenses');
  const title = builders ? '给开发者的语言模型 LLMs for Builders｜斯坦福岛 · CS 329Z' : '什么是智能体系统？ What Are Agentic Systems?｜斯坦福岛 · CS 329Z';
  const questions = builders ? {
    intro:'同一张电影票，调高温度（Temperature），接下来的词会怎么变？',
    attention:'把两只猫的名字对调。注意力（Attention）读到的线索会改变吗？',
    position:'为什么有了因果遮罩（Causal Mask），还需要位置（Position）？',
    multihead:'把蓝票换成红票，两个注意力头（Attention Heads）读出的数都变了吗？',
    length:'能放进 128K 个词元（Tokens），就一定找得到那条通知吗？',
    training:'正确的下一格只分到了 1.24% 的概率，模型怎么从这次失误中学？',
    inference:'读完一整行，立刻写出第一个词。再写下一个词要重读几格？',
    draft:'小模型草稿的第二格错了，第三格看着没错，能留下吗？',
    prefill:'四格输入，四格输出。打开键值缓存（KV Cache）后，为什么只新算了七格？',
    speculative:'大模型第一格就改了小模型的草稿。推测解码（Speculative Decoding）这次还省时间吗？',
    'ticket-draw':'用十张签来试一试推测采样（Speculative Sampling）。八张海边签，要退掉几张？',
    pack:'六张纸条只能带走三张。你会交给 Koko 哪些，才能写对今晚的放映地点？',
    evidence:'同一对模型换个任务，推测解码（Speculative Decoding）的收益有多大？',
    format:'格式正确的通知也能把朋友带错地方。该在哪一步拦住？',
    context:'三张纸条决定今晚去哪儿。你会带上旧请柬，还是最新场次表？',
    talk:'五分钟，八幕放映。猜一猜，蓝票到底到了谁手里？',
    glossary:'一起查中英术语，从预填充（Prefill）读到推测解码（Speculative Decoding）。',
    review:'十道情境题，试着用一张蓝票讲清语言模型（Language Model）。',
    sources:'从斯坦福第二讲回到注意力（Attention）和推测解码（Speculative Decoding）的原始论文。',
    '':'Michi 把蓝票递给 Koko。一起来看语言模型（Language Model）怎样读这句话，写出下一格。'
  } : {
    talk:'用五分钟走进斯坦福岛。八幕放映、五次提问，一起猜猜智能体的下一步。',
    intro:'让助手帮忙查放映场地。你会怎样判断它真的学会了核对信息？',
    history:'强化学习（Reinforcement Learning）和语言模型（Language Model）都能用到反馈。大模型到底改变了什么？',
    loop:'同一封旧请柬，三种控制方式。对照智能体（Agent）和工作流（Workflow）。新公告来了，谁决定再查一次？',
    reason:'如果第一步就猜错了，怎样让外部证据纠正模型的推理（Reasoning）？',
    remote:'除了苹果遥控器（Apple Remote），还能用什么控制它最初配套的软件？试着查三次。',
    scores:'把思维链（Chain-of-Thought，CoT）换成推理与行动交替（Reasoning and Acting，ReAct），两种任务都能答得更准吗？',
    memory:'情景记忆（Episodic Memory）、语义记忆（Semantic Memory）和程序记忆（Procedural Memory），分别适合记住什么？',
    permission:'如果上下文压缩（Context Compression）漏掉了「先问过我」，谁还能检查授权（Authorization），拦住这封信？',
    systems:'同样是多次调用模型，工作流（Workflow）和智能体（Agent）的分界在哪里？',
    rag:'资料库有正确答案，检索增强生成（Retrieval-Augmented Generation，RAG）为什么还会答错？',
    call:'工具调用（Tool Call）通过了参数校验（Argument Validation），就能放心执行这次读取吗？',
    safety:'如果地点写对了，通知却擅自发了出去，这次任务算几分？',
    reliability:'单步成功率（Success Rate）达到 95%。连续做完 20 步，还有一半把握吗？',
    checks:'把「19:00」换成「晚上七点」，系统还能找到同一场电影吗？一起区分一致性（Consistency）、鲁棒性（Robustness）和可预期的失败模式（Predictable Failure Modes）。',
    glossary:'中英术语表 Glossary · 输入中文、英文或缩写，查定义、看例子，再回到对应实验。',
    review:'来做七道情境题。你会把哪些决定交给模型，哪些留给执行程序？',
    sources:'从斯坦福大学（Stanford University）的讲义和论文出发，一起看懂智能体架构（Agent Architecture）。'
  };
  function update() {
    const destination = picker.value;
    const run = destination === 'run';
    const hash = run ? (builders || $('#campus')).dataset.run : destination;
    const page = destination === 'talk' ? (builders ? '02-talk.html' : '01-talk.html') : destination === 'glossary' ? 'glossary.html' : '';
    address.value = page ? new URL(page, base).href : base + (hash ? '#' + hash : '');
    const label = id => $(id).selectedOptions[0].textContent;
    const scenario = builders ? builders.dataset.description : label('#policy') + ' · ' + label('#world') + ' · 第 ' + $('#step-id').textContent.split(' ')[0] + ' 步';
    preview.textContent = run ? (builders ? scenario : '一起来看「' + scenario + '」。这一步拿到了什么证据，接下来应该做什么？') :
      questions[destination] || '一张旧请柬，两处放映厅。和 Michi、Koko 跑一次智能体（Agent），看看新证据怎样改变下一步。';
    manual.hidden = true;
    manual.value = '';
    note.textContent = '';
  }
  picker.addEventListener('change', update);
  for (const link of document.querySelectorAll('a[href="#share"]')) {
    link.addEventListener('click', () => {
      picker.value = link.dataset.start || '';
      update();
    });
  }
  address.addEventListener('click', () => address.select());
  window.addEventListener('hashchange', () => {if (location.hash === '#share') update();});
  // Keep a previously selected step current when the reader scrolls back to the map.
  new MutationObserver(() => {
    if (picker.value === 'run') update();
  }).observe(builders || $('#campus'), {attributes:true,attributeFilter:['data-run']});
  async function copy(withText) {
    const text = (withText ? title + '\n' + preview.textContent + '\n' : '') + address.value;
    manual.hidden = true;
    try {
      await navigator.clipboard.writeText(text);
      note.textContent = withText ? '文案和链接已复制。' : '链接已复制。';
    } catch {
      manual.value = text;
      manual.hidden = false;
      manual.focus();
      manual.select();
      note.textContent = '浏览器不能自动复制。已选中下方内容，请手动复制。';
    }
  }
  $('#copy-url').addEventListener('click', () => copy(false));
  $('#copy-message').addEventListener('click', () => copy(true));
  if (typeof navigator.share === 'function') {
    native.hidden = false;
    native.addEventListener('click', async () => {
      try {await navigator.share({title, text:preview.textContent, url:address.value});}
      catch (error) {
        if (error.name !== 'AbortError') note.textContent = '无法打开系统分享，请用复制链接。';
      }
    });
  }
  update();
})();
