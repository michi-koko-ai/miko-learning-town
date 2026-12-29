// Share only public lesson destinations. Never copy the current origin, query
// string, quiz answers, or free-form fragments into a link.
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const base = $('link[rel=canonical]').href;
  const picker = $('#send-start'), address = $('#share-address');
  const note = $('#copy-notice'), manual = $('#manual-copy');
  const native = $('#send-native'), preview = $('#share-preview');
  const title = '什么是智能体系统？｜Miko 斯坦福岛 · CS 329Z 第一讲';
  const questions = {
    talk:'用五分钟走进斯坦福岛。八幕放映、五次提问，一起猜猜智能体的下一步。',
    intro:'让助手帮忙查放映场地。你会怎样判断它真的学会了核对信息？',
    history:'强化学习和语言模型都能用到反馈。大模型到底改变了什么？',
    loop:'同一封旧请柬，三种不同的控制方式。新公告来了，谁决定再查一次？',
    reason:'如果第一步就猜错了，怎样让外部证据纠正模型的推断？',
    remote:'Apple Remote 原本配套的程序还能用什么控制？来试试三次检索。',
    scores:'先猜一下。能查外部资料的方法，在两种任务上都会更准吗？',
    memory:'一条经历、一条知识和一种技能，应该怎样分别记住？',
    permission:'如果摘要漏掉了「先问过我」，谁还能拦住一封不该发的信？',
    systems:'同样是多次调用模型，工作流和智能体的分界在哪里？',
    rag:'资料库有正确答案，检索增强的助手为什么还会答错？',
    call:'参数符合格式，就能放心执行这次读取吗？',
    safety:'如果地点写对了，通知却擅自发了出去，这次任务算几分？',
    reliability:'每一步都有 95% 的成功率。连续做完 20 步，还有一半把握吗？',
    review:'来做七道情境题。你会把哪些决定交给模型，哪些留给执行程序？',
    sources:'从 Stanford 原课、讲义和论文出发，一起看懂智能体架构。'
  };
  function update() {
    const destination = picker.value;
    const run = destination === 'run';
    const hash = run ? $('#campus').dataset.run : destination;
    address.value = destination === 'talk' ? new URL('01-talk.html', base).href : base + (hash ? '#' + hash : '');
    const label = id => $(id).selectedOptions[0].textContent;
    const scenario = label('#policy') + ' · ' + label('#world') + ' · 第 ' + $('#step-id').textContent.split(' ')[0] + ' 步';
    preview.textContent = run ? '一起来看「' + scenario + '」。这一步拿到了什么证据，接下来应该做什么？' :
      questions[destination] || '一张旧请柬，两处放映厅。和 Michi、Koko 跑一次智能体，看看新证据怎样改变下一步。';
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
  }).observe($('#campus'), {attributes:true,attributeFilter:['data-run']});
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
