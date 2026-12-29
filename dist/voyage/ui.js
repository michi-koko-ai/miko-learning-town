// Routes live in the existing same-tab chart. Course locations are URLs, never progress records.
(() => {
  'use strict';
  const B = window.MikoBook;
  const {paths, notes, labs, ports, sources, special} = B;
  const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const num = n => String(n).padStart(2,'0');
  const island = document.body.dataset.island;
  const routeKey = p => p === paths[0] ? '#routes' : '#routes/' + p.id;
  const syllabus = paths.map(p => p.legs.flatMap(leg => leg.slice(1)));
  const allSteps = syllabus.flat();
  const workbookKeys = allSteps.filter(k=>notes[k]||labs[k]);
  const pathFor = key => syllabus.findIndex(sequence => sequence.includes(key));
  const heading = text => `<h1 tabindex="-1" id="heading">${esc(text)}</h1>`;
  const nextMark = '<span aria-hidden="true">→</span>';
  const names = {
    'memory.1.architecture':'记忆全景图', 'memory.1.research':'记忆研究档案',
    'memory.1.types':'记忆类型', 'memory.1.evolve':'自我改进', 'memory.1.dream':'夜间整理', 'memory.1.memory':'失忆实验', attention:'注意力灯塔'
  };
  const pathTo = key => {
    const parts = key.split('.');
    if (parts.length >= 2 && ports[parts[0]]) {
      return (parts[0] === island ? '' : 'island-' + parts[0] + '.html') + '#course/' + parts.slice(1).join('/');
    }
    if (key === 'attention') return 'island-serving.html#play/attention.html';
    if (labs[key]) return '#lab/' + key;
    return '#' + key;
  };
  const title = key => notes[key]?.title || labs[key]?.title || special[key]?.[0] || names[key];
  const question = key => notes[key]?.question || labs[key]?.question || special[key]?.[1];
  const portOf = key => notes[key] ? key.split('.')[0] : labs[key]?.port;
  const islandURL = key => key === island ? '#dock' : 'island-' + key + '.html';
  const source = (key, text) => {
    const [label, url] = sources[key];
    return `<a class="v-source" rel="noreferrer" href="${esc(url)}"><span class="v-cite">${esc(text || label)}</span> <span aria-hidden="true">↗</span></a>`;
  };
  const to = (key, label, style='v-link') =>
    `<a class="${style}" href="${pathTo(key)}">${esc(label || title(key))} ${nextMark}</a>`;
  const picture = (key, alt='') =>
    `<div class="v-plate v-${key}" ${alt ? `role="img" aria-label="${esc(alt)}"` : 'aria-hidden="true"'}><div></div></div>`;
  const tag = text => `<div class="v-tag">${esc(text)}</div>`;
  const stamp = n => `<span class="v-stamp" aria-hidden="true">${num(n)}</span>`;
  const crumb = key => {
    const level = pathFor(key), path = paths[level];
    if (!path) return '';
    const index = syllabus[level].indexOf(key);
    return `<div class="v-crumb"><a href="${routeKey(path)}">‹　${path.name}航线</a>
      <span>第 ${num(index+1)} / ${num(syllabus[level].length)} 站</span>
      ${portOf(key) ? `<a href="${islandURL(portOf(key))}">${ports[portOf(key)][0]}</a>` : ''}</div>`;
  };
  function onward(key) {
    const index = allSteps.indexOf(key);
    const next = allSteps[index+1];
    const p = paths[pathFor(key)];
    const remaining = next && pathFor(next) === pathFor(key);
    return `<div class="v-onward">
      <div>${tag(next ? (remaining ? '沿' + p.name + '航线继续' : '下一阶段 · ' + paths[pathFor(next)].name) : '完成设计后')}
      ${next ? `<b>${esc(question(next))}</b>` : '<b>合上讲义，试着教给另一个人。</b>'}</div>
      ${next ? to(next, title(next), 'v-primary') : to('recall/expert','开始回想','v-primary')}</div>`;
  }
  const allSources = keys => keys.map(k=>source(k)).join('');
  const disclosure = (label, body, className='') => `<details class="v-fold ${className}"><summary>${esc(label)}</summary><div>${body}</div></details>`;
  const campusLink = '<a class="v-course-link" href="island-cs329z.html"><img src="cs329z/campus.webp" alt="" width="78" height="78"><span><small>STANFORD CS 329Z</small><strong>斯坦福岛 · AI 智能体工程 <span lang="en">Engineering AI Agents</span></strong></span><i aria-hidden="true">→</i></a>';
  let icon;
  function decorate(svg) {
    icon = svg;
    document.body.classList.add('v-enabled');
    const nav = document.querySelector('header nav');
    nav.querySelector('[data-open="log"]').insertAdjacentHTML('beforebegin',
      '<button data-open="system"><i data-icon="layers"></i>系统全景</button><button data-open="seminar"><i data-icon="shelf"></i>研究书架</button>');
    const atlas = document.getElementById('atlas');
    if (!atlas) return;
    atlas.querySelector('.v-sea').insertAdjacentHTML('beforeend', `<a class="v-campus" href="island-cs329z.html">
      <img src="cs329z/campus.webp" alt="" width="520" height="520">
      <span><strong>斯坦福岛</strong><small>CS 329Z</small></span>
    </a>`);
    atlas.insertAdjacentHTML('afterbegin', `<section class="v-welcome" aria-label="从这里开始">
      <div class="v-cover"><img src="assets/paper-boat.webp" alt="Michi 和 Koko 围着海图上的纸船" width="1536" height="1024"></div>
      <div class="v-welcome-copy">
        ${tag('MIKO　/　双猫航海课堂')}
        <h1>和双猫学 <span>AI 智能体</span></h1>
        <p>旧票写着 18:00，码头牌写着 17:00。<br>让 AI 查船期，你会信哪一条？</p>
        ${to('first','开始第一课','v-primary v-start')}
        <div class="v-quick"><b>选一条航线</b><a class="v-find" href="#placement">试 4 题找起点 ›</a>
          <div class="v-level-list">${paths.map((p,i)=>`<a href="${routeKey(p)}"><span>${num(i+1)}</span><strong>${p.name}</strong><small>${p.verb}</small><i>›</i></a>`).join('')}</div>
        </div>
        <div class="v-mini-links"><a href="#history">${icon('route')} 技术年表</a><a href="#recall">${icon('book')} 课后回想</a></div>
      </div>
    </section>`);
  }

  // A single ordering is shared by the landing page, island, lesson, and post-quiz links.
  function routeList(idx) {
    return paths[idx].legs.map(([label,...keys])=>`<section class="v-leg"><h3>${label}</h3>
      ${keys.map(key=>{
        const port = portOf(key);
        return `<a class="v-stop" href="${pathTo(key)}">
          ${stamp(syllabus[idx].indexOf(key)+1)}
          <div><b>${esc(question(key))}</b><small>${esc(title(key))}${notes[key] ? '　·　'+esc(notes[key].en) : labs[key] ? '　·　专题实验' : ''}</small></div>
          <span class="v-isle v-${port || 'start'}">${port ? ports[port][0] : '跨岛'}</span>
          <i aria-hidden="true">›</i></a>`;
      }).join('')}</section>`).join('');
  }
  function pathTabs(index, recall=false, mode=0) {
    return `<div class="v-tabs" aria-label="选择学习起点">${paths.map((p,i)=>`<a href="${recall ? recallURL(p.id,mode) : routeKey(p)}" ${i===index?'aria-current="page"':''}>
      <small>${num(i+1)}</small><b>${p.name}</b><span>${p.verb}</span></a>`).join('')}</div>`;
  }
  function featureNav(active='') {
    const links = [['history','技术年表','route'],['seminar','名课导读','shelf'],['research','对读实验','layers'],['workshop','代码工坊','gear'],['glossary','术语索引','search'],['recall','课后回想','book']];
    return `<div class="v-feature" aria-label="学习资料">${links.map(([id,label,glyph])=>`<a href="#${id}" ${active===id?'aria-current="page"':''}>${icon(glyph)}${label}</a>`).join('')}</div>`;
  }
  const bookHead = (active, title, intro) => `${featureNav(active)}<div class="v-head">${tag('MIKO  /  研究书架') }${heading(title)}<p>${esc(intro)}</p></div>`;
  function routes(index, existing) {
    const p = paths[index], first = syllabus[index][0];
    return `<div class="v-way">
      <div class="v-topline">${heading('学习航线')}<span class="v-route-count">6 座主题岛 · 36 节主课 · 1 座课程岛</span><a class="v-find" href="#placement">试 4 题找起点 ›</a></div>
      ${pathTabs(index)}
      <section class="v-hero v-${['start','memory','tools','eval'][index]}">
        <div>${tag(p.label)}<h2>${p.title}</h2><p>${p.intro}</p>
        <div class="v-line">${to(first, (index?'从「'+title(first)+'」开始':'开始第一课'),'v-primary')}<a class="v-link" href="#system">看全景图 →</a></div></div>
        ${index === 0 ? '<img src="assets/paper-boat.webp" alt="双猫的第一艘纸船" width="1536" height="1024">' : picture(['start','memory','tools','eval'][index], 'Michi 和 Koko 的'+p.name+'航程')}
      </section>
      <div class="v-way-grid"><div>
        <h2>这一程的 ${syllabus[index].length} 站</h2><p class="v-muted">建议按顺序走，也可以直接跳到感兴趣的问题。</p>
        ${routeList(index)}
        ${disclosure('走完这一程，试答一道新题', `<p><b>${p.check}</b></p>${disclosure('对照思路',`<p>${p.rubric}</p>`)}${to('recall/'+p.id,'再做一轮回想')}`)}
        <div class="v-line">${index < 3 ? `<a href="${routeKey(paths[index+1])}" class="v-primary">下一程 · ${paths[index+1].name} →</a>` : to('project','进入毕业项目','v-primary')}</div>
      </div>
      <aside class="v-side">
        <div class="v-tip">${tag('学完能做什么')}<h3>${p.outcome}</h3>${disclosure('我可以跳过这一程吗？',`<p>${p.check}</p>${disclosure('对照要求',`<p>${p.rubric}</p>`)}`)}</div>
        ${campusLink}<h3>按问题找课</h3>${Object.entries(ports).map(([key,[label,topic,,symbol]])=>`<a class="v-door v-${key}" href="${islandURL(key)}">${icon(symbol)}<div><b>${label}</b><small>${topic}</small></div></a>`).join('')}
        <div class="v-line">${index===3?to('benchmark','复算 500 道公开评测题'):''}${to('project','直接做毕业项目')}${to('workshop','代码工坊 · 6 份可运行作业')}</div>
      </aside></div>
      <div class="v-directory"><h2>自由探索</h2>${featureNav()}<div class="v-line">${to('memory.1.memory','记忆专题 · 8 站') }${to('attention','注意力灯塔 · 13 站')}</div>
      ${existing()}</div>
    </div>`;
  }
  function matches(term, port) {
    const contains = text => term.trim().toLowerCase().split(/\s+/).every(word=>text.toLowerCase().includes(word));
    const found = Object.entries(labs).filter(([,l])=>(!port || l.port===port) &&
      contains([l.title,l.en,l.aliases,l.question,ports[l.port][0]].join(' '))).map(([id])=>id);
    if (!port) for (const [id,words] of Object.entries(special)) if (contains(words.join(' '))) found.push(id);
    const code = Object.entries(B.workshops).filter(([key,w])=>
      (!port||port===key)&&contains(['代码 Python Jupyter 练习本 作业 Notebook',w.title,w.short,ports[key][0]].join(' ')));
    const examples = code.map(([key,w])=>to('workshop/'+key,'代码工坊 · '+w.title)).join('');
    const concepts = definitions.filter(row=>termMatch(row,term,port)).slice(0,5);
    const words = concepts.length?`<div class="v-matches"><h2>术语释义</h2>${concepts.map(({term,def,key})=>
      `<a href="${pathTo(key)}" class="v-dict-hit"><b>${esc(term)} →</b><span>${esc(def)}</span></a>`).join('')}
      ${to('glossary'+(port?'/'+port:''),'查全部术语')}</div>`:'';
    const paired=(!port||port==='eval')&&contains('SWE-bench Verified SWEbench 评测 真实数据 成对比较 逐题复算 智能体 OpenHands 代码 开源 基准 实验')?to('benchmark','公开数据 · 总分一样，做对的题也一样吗？'):'';
    const activities = found.length||code.length||paired ? `<div class="v-matches"><h2>专题与实验</h2>${found.map(k=>to(k,title(k)+' · '+question(k))).join('')}${paired}${examples}</div>` : '';
    const campus = !port && contains('斯坦福岛 Stanford CS 329Z CS329Z Engineering AI Agents Agentic Systems 智能体系统 架构 公开课 课程 第一讲 ReAct') ? campusLink : '';
    const builders = !port && term.trim() && contains('斯坦福岛 Stanford CS 329Z CS329Z 02 第二讲 第二课 Lecture 2 给开发者的语言模型 LLMs for Builders 大语言模型 注意力 多头注意力 Attention Multi-head Position 位置编码 模型推断 Inference 预填充 Prefill KV Cache 解码 Decode Decoding 推测解码 Speculative Decoding 上下文工程 Context Engineering') ?
      '<a class="v-course-link" href="cs329z/02.html"><img src="cs329z/ticket.webp" alt="" width="78" height="52"><span><small>CS 329Z　第二讲</small><strong>给开发者的语言模型 <span lang="en">LLMs for Builders</span></strong></span><i aria-hidden="true">→</i></a>' : '';
    const terms = !port ? courseWords(term) : [];
    return campus+builders+activities+words+(terms.length?courseWordLinks(terms,4):'');
  }

  function dock(key) {
    const selected = Object.values(labs).filter(l=>l.port===key).sort((a,b)=>a.tier-b.tier);
    return `<div class="v-dock v-${key}"><div class="v-topline"><h2>上手做实验</h2><a class="v-link" href="#system">放回系统全景 →</a></div>
      <div class="v-pair">${selected.map(lab=>`<a href="${pathTo(lab.id)}">
        ${tag(paths[lab.tier].name+'　/　'+lab.title)}<b>${lab.question}</b><small>${lab.en} →</small></a>`).join('')}</div>
      <div class="v-line">${to('workshop/'+key,'代码工坊 · '+B.workshops[key].title)}${to('recall/'+key+'.1','从本岛第一课开始回想')}</div></div>`;
  }
  function opening(key,lesson,picked) {
    const n = notes[key];
    const feedback = n.options[picked]?.[1];
    return `<section class="v-predict v-${portOf(key)}">
      <div class="v-prompt">${picture(portOf(key))}<div>${tag('先猜一猜　/　可以改选')}<h2>${esc(n.question)}</h2></div></div>
      <p>${esc(lesson.mission)}</p>
      <div class="v-twins">${n.options.map(([label],j)=>`<button data-va="predict" data-n="${j}" aria-pressed="${j===picked}"><b>${'AB'[j]}</b>${esc(label)}</button>`).join('')}</div>
      <div aria-live="polite">${feedback?`<p class="v-feedback ${picked===n.correct?'v-good':''}"><b>${picked===n.correct?'抓住了关键。':'再看一步。'}</b>${esc(feedback)}</p>`:''}</div>
    </section>
    ${miniGlossary(key)}
    <div class="v-explain"><h2>为什么需要这一步？</h2><p>${esc(lesson.why)}</p>
      <p>${esc(lesson.tech.definition)}</p>
      <div class="v-transfer"><b>带着这个问题读图</b>${esc(n.transfer)}</div>
    </div>`;
  }
  function classLink(key){
    const [tier,question,by,ref,other,ask,apply]=B.seminars.find(row=>row.slice(3,5).includes(B.classroom[key]));
    return disclosure('配套课程 · '+by,`${tag(tier+'　/　选读')}<h3>${esc(question)}</h3><p>${esc(ask)}</p>
      <div class="v-refs">${source(ref)}${source(other)}</div><b>带回课堂</b><p>${esc(apply)}</p>
      ${to('seminar','看全部名课导读')}`,'v-lecture');
  }
  function deeper(key) {
    const n = notes[key];

    return `<section class="v-essay v-${portOf(key)}">
      ${tag('进一步想　/　推导与取舍')}<h2>${n.claim}</h2><p>${n.analysis}</p>
      <div class="v-reading"><h3>什么时候不能照搬？</h3><p>${n.limit}</p></div>
      <h2>带着问题读原文</h2><p>${n.guide}</p>
      <div class="v-refs">${source(n.source)}${allSources(n.more||[])}</div>
      ${B.guides[key]?disclosure('继续对照原文',B.guides[key].map(([ref,comment])=>
        `<div class="v-bib">${source(ref)}<p>${esc(comment)}</p></div>`).join('')):''}
      ${classLink(key)}
      ${['eval.2','eval.6','start.3'].includes(key)?to('benchmark','核对真实提交 · SWE-bench 的 500 道题'):''}
      ${key==='eval.6'?window.MikoEvidence.bound({allSources}):''}
      <h2>合上原文，换个场景</h2><p>${n.prompt}</p>
      ${disclosure('想好再看参考思路', `<p>${n.answer}</p>`,'v-model-answer')}
      <div class="v-line">${to(n.studio,'动手验证 · '+title(n.studio),'v-primary')}${to('recall/'+key,'开始课后回想')}${to('workshop/'+portOf(key),'本岛代码工坊')}</div>
      ${onward(key)}
    </section>`;
  }
  const ideaLink = key => `<a class="v-idea" href="${pathTo(key+'.insight')}">${tag('课后深读 · 推导、原文与思考题')}<b>${notes[key].claim} →</b></a>`;
  const locationBar = key => {
    const idx=pathFor(key), p=paths[idx], list=syllabus[idx];
    return `<a href="${routeKey(p)}" class="v-path-label">${p.name}航线　${num(list.indexOf(key)+1)} / ${num(list.length)}　›</a>`;
  };
  const portSummary = key => `<strong class="v-port-promise">${ports[key][1]}</strong><span>${ports[key][2]}</span>`;

  const strands={all:'全部',model:'模型',act:'行动',memory:'记忆',plan:'规划',eval:'验证'};
  const eraList=filter=>B.history.map((_,i)=>i).filter(i=>filter==='all'||B.history[i][7]===strands[filter]);
  const eraLink=(i,filter='all')=>'history/'+(filter==='all'?'':filter+'-')+(i+1);
  function timeline(index,filter){
    const [year,q,name,step,gap,ref,target,category,...extra]=B.history[index];
    const list=eraList(filter),place=list.indexOf(index),last=place===list.length-1,next=last?list[0]:list[place+1];
    const port=portOf(target)||target.split('.')[0];
    return `${bookHead('history','一个问题，怎样引出下一项技术？','沿时间往前走，或只看一条线索。读完每张卡片，先猜它留下了什么难题，再去实验里找答案。')}
    <div class="v-filter v-tracks" aria-label="选择历史线索">${Object.entries(strands).map(([f,label])=>{
      const options=eraList(f);
      return `<a href="#${eraLink(options.includes(index)?index:options[0],f)}" ${filter===f?'aria-current="page"':''}>${label}<small>${options.length}</small></a>`;
    }).join('')}</div>
    <div class="v-years">
      <div class="v-years-list" aria-label="选择历史节点">
        ${list.map(i=>`<a href="#${eraLink(i,filter)}" ${i===index?'aria-current="step"':''}><small>${B.history[i][0]}</small>${B.history[i][2]}</a>`).join('')}
      </div>
      <div class="v-era">
        <label class="v-year-picker">跳到年份<select data-v-select aria-label="选择历史节点">${list.map(i=>`<option value="${eraLink(i,filter)}" ${i===index?'selected':''}>${B.history[i][0]} · ${B.history[i][2]}</option>`).join('')}</select></label>
        <div class="v-almanac">
          <div>${tag(category+'　/　'+num(place+1)+' OF '+list.length)}<strong class="${year.length>7?'v-daterange':''}">${year}</strong></div>
          ${picture(port)}
        </div>
        <div class="v-era-text"><h2>${q}</h2><b>${name}</b>
          <p>${step}</p><div class="v-transfer"><b>留下的问题</b>${gap}</div>
          <div class="v-refs">${source(ref)}${allSources(extra)}</div>
          <div class="v-line">${to(target,'走进课堂 · '+title(target))}</div>
          <div class="v-index">${place?to(eraLink(list[place-1],filter),'上一页','v-back'):'<span>序章</span>'}
          ${to(eraLink(next,filter),last?'回到开头':B.history[next][0]+' · 下一页','v-primary')}</div></div>
        ${disclosure('这些年份代表什么？','<p>论文优先按首次公开版本，产品和规范按所列发布说明，项目可跨多年。早期研究也会附后来的作者回顾。图中问题是课程的组织方式。同一项技术可以有多条起源，这里没有给发明排先后。</p>')}
      </div>
    </div>`;
  }

  function seminars(active) {
    const filters=['全部',...paths.map(p=>p.name)];
    return `${bookHead('seminar','研究书架','从一堂公开课、一张原图或一组实验出发。先选想弄懂的问题，再看演示和原文，最后用自己的例子复述。')}
    ${active===0 ? campusLink : ''}
    <div class="v-filter" aria-label="选择阅读难度">${filters.map((f,i)=>`<a href="#seminar/${i}" ${active===i?'aria-current="page"':''}>${f}</a>`).join('')}</div>
    <div class="v-study-grid">${B.seminars.map(([tier,q,by,ref,other,ask,apply,target],i)=>{
      if(active && filters[active]!==tier) return '';
      const port = portOf(target)||(target==='attention'?'serving':target==='system'?'plan':target.split('.')[0]);
      return `<section class="v-book v-${port}"><div class="v-book-top">
        ${picture(port)}<div>${tag(tier+'　/　'+by)}<h2>${q}</h2></div></div>
        <p>${ask}</p><div class="v-refs">${source(ref)}${source(other)}
        ${other==='cs336video'?source('lecture','打开第 10 讲源码讲义')+source('latest','新学期课程与录像入口'):''}
        ${other==='cs224video'?source('cs224n','核对 CS224N 课程与讲义'):''}</div>
        <div class="v-assignment"><b>看完试试</b><p>${apply}</p>${to(target,'回到「'+title(target)+'」')}</div></section>`;
    }).join('')}</div><p class="v-muted">视频链接来自讲者或课程页面。课程可能要求登录，部分练习需付费。群岛内的练习可独立完成。</p>`;
  }

  const comparisons = B.comparisons;
  function research(index) {
    const [port, q, short, observation, boundary, proposal, refs, target] = comparisons[index];
    return `${bookHead('research','把两篇文章放在一起读','把实验结果、适用范围和课程提出的复现实验分开。判断是否采用一项设计之前，先看对照组是否真的回答了你的问题。')}
    <div class="v-filter">${comparisons.map(([p],i)=>`<a href="#research/${i+1}" ${i===index?'aria-current="page"':''}>${ports[p][0]}</a>`).join('')}</div>
    <a class="vb-door" href="#benchmark"><strong>公开数据实作</strong><span>总分一样，做对的题也一样吗？试着对齐 SWE-bench 的 500 道题。</span><b>去复算 →</b></a>
    <div class="v-compare v-${port}"><section class="v-paper">${tag('对读 '+num(index+1)+'　/　'+short)}
      <h2>${q}</h2><h3>原文观察</h3><p>${observation}</p>
      <h3>另一份证据改变了什么？</h3><p>${boundary}</p>
      <section class="vr-box" data-v-figure="${port}"></section>
      ${port==='eval'?window.MikoEvidence.bound({allSources}):''}
      <div class="v-transfer"><b>我们的判断与验证办法</b>${proposal}</div>
      <div class="v-line">${to(target,'动手检验','v-primary') }${to('workshop/'+port,'看本岛代码')}${to('research/'+((index+1)%6+1),'下一组对读')}</div>
      </section><aside>${picture(port)}<h3>回到原始材料</h3><div class="v-refs">${allSources(refs)}</div></aside>
    </div>`;
  }
  const definitions=Object.entries(B.glossary).flatMap(([course,rows])=>
    rows.map(([term,def,key=course])=>({term,def,key,port:portOf(course)})));
  const termMatch=(entry,phrase,port,full=false)=>{
    const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\s.·_-]/g,'');
    const base=clean(entry.term+(full?' '+entry.def:''));
    return (!port||entry.port===port) && phrase.trim().split(/\s+/).every(q=>base.includes(clean(q)));
  };
  // Only prebuilt entry IDs become links, never the text in the search box.
  const compactWord = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const courseIndex = (B.cs329zTerms || []).map(([id,zh,en,abbr,...aliases]) => ({
    id, zh, en, abbr, code:compactWord(abbr),
    names:[zh,en,zh+en+abbr,zh+abbr,en+zh,en+abbr+zh,abbr+zh,en+abbr,...aliases].map(compactWord)
  }));
  function courseWords(phrase){
    const query = compactWord(phrase);
    if (!query) return [];
    const exact = courseIndex.filter(row => row.code===query);
    if (exact.length) return exact;
    return courseIndex.filter(row => row.names.some(name=>name.includes(query)))
      .sort((a,b)=>Number(b.names.includes(query))-Number(a.names.includes(query)));
  }
  function courseWordLinks(rows, limit=rows.length){
    const page='cs329z/glossary.html';
    const title='<a class="v-link" href="'+page+'">斯坦福岛 · 中英术语表 <span lang="en">Glossary</span> →</a>';
    return '<div class="v-campus-terms">'+title+rows.slice(0,limit).map(({id,zh,en,abbr})=>
      '<a href="'+page+'#'+id+'"><b>'+esc(zh)+'</b> <span lang="en">'+esc(en+(abbr?' · '+abbr:''))+'</span></a>'
    ).join('')+'</div>';
  }
  function miniGlossary(key){
    const rows=B.glossary[key];
    if(!rows?.length)return '';
    const group=portOf(key);
    return disclosure('这节课的 '+rows.length+' 个术语',`<dl>${rows.map(([term,def])=>
      `<dt>${esc(term)}</dt><dd>${esc(def)}</dd>`).join('')}</dl>
      ${to('glossary/'+group,'查'+ports[group][0]+'的其他术语')}`,'v-quick-ref');
  }
  function mountGlossary(page,group){
    const groups=[['','全部'],...Object.entries(ports).map(([key,[name]])=>[key,name])];
    let active=group||'';
    page.innerHTML=`${bookHead('glossary','术语索引','按主题找，或用中英文搜索。点开词条，就能在图和实验里看它怎样工作。')}
      <div class="v-lookup">
        <label>${icon('search')}<input type="search" aria-label="查术语和释义" placeholder="例如　幂等、GQA、情景记忆" autocomplete="off" maxlength="100"></label>
        <button class="v-neutral" data-v-clear>重置</button>
      </div>
      <div class="v-topics" role="group" aria-label="按岛屿筛选">${groups.map(([key,name])=>`<button data-v-topic="${key}">${name}</button>`).join('')}</div>
      <p class="v-muted" role="status" data-v-count></p>
      <div data-v-cs329z></div>
      <div data-v-words></div>`;
    const input=page.querySelector('.v-lookup input'),list=page.querySelector('[data-v-words]');
    function display(){
      const found=definitions.filter(row=>termMatch(row,input.value,active,true));
      page.querySelectorAll('[data-v-topic]').forEach(button=>button.setAttribute('aria-pressed',button.dataset.vTopic===active));
      const related=active ? [] : courseWords(input.value);
      const summary=found.length?'主题岛找到 '+found.length+' 个术语，共 '+definitions.length+' 个。':'';
      page.querySelector('[data-v-count]').textContent=(summary+(related.length?'斯坦福岛找到 '+related.length+' 个。':'')) ||
        '这个范围里没有找到。换一个关键词，或重置筛选再试。';
      page.querySelector('[data-v-cs329z]').innerHTML=!active && (related.length || !input.value.trim()) ?
        courseWordLinks(related) : '';
      list.innerHTML=groups.slice(1).map(([k,name])=>{
        const hits=found.filter(d=>d.port===k);
        if(!hits.length)return '';
        return `<section class="v-lexicon v-${k}"><h2>${icon(ports[k][3])}${name}</h2><div class="v-terms">${hits.map(({term,def,key})=>
          `<a href="${pathTo(key)}"><b>${esc(term)}</b><span>${esc(def)}</span><i aria-hidden="true">→</i></a>`).join('')}</div></section>`;
      }).join('');
    }
    page.querySelector('[data-v-clear]').addEventListener('click',()=>{
      active=''; input.value='';display();input.focus({preventScroll:true});
    });
    page.querySelector('.v-topics').addEventListener('click',e=>{
      const btn=e.target.closest('button');
      if(btn){active=btn.dataset.vTopic;display();}
    });
    input.addEventListener('input',display);
    display();
  }

  // The recall queue and free-text answer disappear when this view is left.
  const rounds=[
    ['now','今天 · 复述','回到课堂最后的问题，尝试用自己的话说出判断和依据。'],
    ['draw','隔天 · 重画','先别打开原图。拿一张纸，把关键步骤、数字或判断依据从记忆里画出来。'],
    ['apply','下周 · 迁移','遇到一个全新的委托。先找出它跟课上哪一个问题相似，再说明哪些条件已经不同。']
  ];
  const recallURL=(key,mode)=>'#recall/'+key+(mode?'/'+rounds[mode][0]:'');
  function recallPage(idx,begin,mode) {
    return `${bookHead('recall','合上讲义，换一道题','选一条航线和一轮练习。每节课有三道不同的题。觉得生疏的题会回到本轮队尾。')}
    ${pathTabs(idx,true,mode)}
    <div class="v-filter v-rounds" aria-label="选择复习方式">${rounds.map(([,name],i)=>`<a href="${recallURL(begin||paths[idx].id,i)}" ${mode===i?'aria-current="page"':''}>${name}</a>`).join('')}</div>
    <div class="v-recall-grid"><div data-v-deck></div>
      <aside class="v-tip">${tag('试一次间隔练习')}<h3>${rounds[mode][1]}</h3>
        <p>${rounds[mode][2]}</p>
        <p>间隔可以自行调整。收藏这一轮的网址，回来继续练。页面不会保存答案、发送提醒或自动同步进度。</p>
        <div class="v-line"><a class="v-link" href="voyage/workbook.html#contents">查看练习册目录 →</a>
          <a class="v-link" href="voyage/workbook.html" download="Miko-Agent-Workbook.html">下载离线练习册 ↓</a></div>
        <div class="v-refs">${allSources(['practice','space'])}</div>
      </aside>
    </div>`;
  }
  function mountRecall(el,idx,begin,mode) {
    const pool=syllabus[idx].filter(k=>notes[k]||labs[k]);
    const itemURL=k=>recallURL(k,mode);
    const nextRound=mode<2?`<a class="v-link" href="${recallURL(paths[idx].id,mode+1)}">下一轮　${rounds[mode+1][1]} →</a>`:'';
    let deck, done, value, shown, tries;
    function reset() {
      deck = begin && pool.includes(begin) ? [begin,...pool.filter(k=>k!==begin)] : [...pool];
      done = tries = 0;
      value = '';
      shown = false;
    }
    function paint(focus=false) {
      const key=deck[0];
      if (!key) {
        el.innerHTML = `<div class="v-card v-clear">${tag('本轮自评 · '+done+' / '+pool.length)}
          <h2 tabindex="-1">做完了，再教给别人。</h2><p>你一共回想了 ${tries} 次。试着用一张纸画出最难的一题，把证据从哪来、什么情况会出错一起讲清。</p>
          <div class="v-line"><button class="v-primary" data-review="reset">再走一遍</button>${nextRound}${to('project','做一次综合设计')}</div></div>`;
      } else {
        const item=notes[key] || labs[key];
        const sheet=workbookKeys.indexOf(key)+1;
        const [prompt,answer]=mode?B.practice[key][mode-1]:[item.prompt,item.answer];
        el.innerHTML=`<section class="v-card v-${portOf(key)}">
        <div class="v-topline">${tag('已掌握 '+done+' / '+pool.length+'　·　自评')}<small>待回想 ${deck.length}</small></div>
        <h2 tabindex="-1">${esc(prompt)}</h2>
        <label>先说出你的判断和理由
        <textarea rows="3" autocomplete="off" spellcheck="false" maxlength="1500" placeholder="可以在心里回答，也可以写在这里。离开即清空。">${esc(value)}</textarea></label>
        ${shown?`<div class="v-transfer" tabindex="-1"><b>参考思路 · ${item.title}</b>${esc(answer)}</div>
          <div class="v-line"><button class="v-primary" data-review="got">我能解释了</button>
          <button class="v-neutral" data-review="again">${deck.length>1?'稍后再试':'再试这题'}</button>${to(key,'重读这一课')}</div>`:
          '<button class="v-primary" data-review="show">看看参考思路 →</button>'}
        <div class="v-line"><a class="v-link" href="voyage/workbook.html#q${sheet}">翻到练习册第 ${sheet+4} 页 →</a></div>
        <details class="v-fold v-picker"><summary>指定一道起始题</summary><div>
          ${pool.map((id,i)=>`<a href="${itemURL(id)}">${num(i+1)} · ${title(id)}</a>`).join('')}
        </div></details></section>`;
      }
      if (focus) {
        const h=el.querySelector(shown?'.v-transfer':'h2');
        h.focus({preventScroll:true});
        h.scrollIntoView({block:'nearest'});
      }
    }
    reset();
    paint();
    el.addEventListener('click', e=>{
      const key=e.target.closest('[data-review]')?.dataset.review;
      if (!key) return;
      if (key==='show') {
        value=el.querySelector('textarea').value;
        shown=true;
      } else if (key==='reset') reset();
      else {
        const last=deck.shift();
        if(key==='got') done++;
        else deck.push(last);
        tries++; value=''; shown=false;
      }
      paint(true);
    });
  }

  function guide(){
    return `<div class="v-help">
      <div class="v-topline">${heading('航海指南')}<span>领航员 Michi　·　瞭望员 Koko</span></div>
      <section class="v-hero v-start">
        <div>${tag('双猫第一课　/　零基础')}<h2>第一次学 AI 智能体？</h2>
        <p>从第一课开始，跟着零基础航线学，全程不用写代码。</p>
        <p>现在是 16:20。小猫 Michi 要赶东线末班船。旧票写着 18:00，码头牌却写着 17:00。第一课里，你和搭档 Koko 一起指挥 AI 助手查证今天的船期。</p>
        ${to('first','和双猫查船期','v-primary')}</div>
        <img src="assets/michi-koko.webp" alt="白底三花 Michi 和深色虎斑 Koko 站在海图旁"></section>
      <div class="v-guide-steps">
        <section><h2>已有基础？</h2><p>可以自己选课，或依次试做四道题。做完四题后，系统按第一道答错或选「没把握」的题推荐起点。全对就推荐毕业项目。</p>
        <div class="v-line">${to('placement','试 4 题找起点') }${to('routes','自己选课')}</div></section>
        <section><h2>一节课怎样学？</h2><p>学主课时，先猜助手会怎么做，再点图里的组件，按「下一步」看流程。最后试试「深读」里的新题。代码工坊可选。</p>
        <div class="v-line">${to('system','查看系统全景') }${to('workshop','试试代码工坊')}</div></section>
        <section><h2>海图上的标记是什么？</h2><p>点岛名或地标，进入这座岛的六节主课。金色菱形通往两岛合做的任务。点猫爪号查看学习航线，按 / 搜索课程，按 Esc 返回主海图。</p>
        <div class="v-line">${to('search','搜索课程与练习') }${to('glossary','查术语')}</div></section>
        <section><h2>下次怎样接着学？</h2><p>想重看某节课，进入那节课后收藏网址。这里不存档，刷新网页会清空作答和实验设置。隔一天再答一次回想题，试着不看原图讲清原理。</p>
        <div class="v-line">${to('recall','做回想题') }${to('town','去原版小镇散步')}</div></section>
      </div>${featureNav()}</div>`;
  }


  function mountPlacement(page) {
    const replies=[];
    let selected=null;
    page.innerHTML=`<div class="v-topline">${heading('从哪里开始学？')}${to('routes','自己选航线')}</div>
      <p class="v-muted">四道选课题，无需写代码。每题也可以选「没把握」。按第一道答错或选「没把握」的题推荐起点，你仍可自由选课。</p>
      <div data-placement></div>`;
    const node=page.querySelector('[data-placement]');
    function paint(focus=false) {
      const i=replies.length;
      if(i===B.placement.length) {
        const gap=replies.findIndex((r,j)=>r!==B.placement[j].answer);
        const idx=gap===-1?3:gap, path=paths[idx], lesson=gap===-1?'project':syllabus[idx][0];
        node.innerHTML=`<section class="v-hero v-${B.placement[idx].topic}">
          <div>${tag('选课建议　/　'+path.name+'航线')}
          <h2 tabindex="-1">${gap<0?'试着做一次完整的设计评审。':path.title}</h2>
          <p>${gap<0?'四道题的判断都成立。试着把它们放到同一个系统里，看看有没有一项优化会让另一项变糟。':B.placement[gap].hint}</p>
          <div class="v-line">${to(lesson,gap<0?'挑战毕业项目':'开始'+path.name+'航线','v-primary')}
          <a class="v-link" href="${routeKey(path)}">看本程目录 →</a></div></div>
          ${picture(B.placement[idx].topic)}</section>
          <div class="v-placement-end"><h2>回看四次判断</h2>
          <p class="v-muted">这四题用于选课，不能用来认定能力等级。下面每一项都能单独补学。</p>
          ${B.placement.map((q,j)=>`<div>${stamp(j+1)}<div>
            <b>${q.skill}　·　${replies[j]===q.answer?'判断成立':replies[j]===3?'没把握':'建议重看'}</b>
            <p>${q.choices[q.answer][1]}</p>${to(q.lesson,'回到课堂 · '+title(q.lesson))}</div></div>`).join('')}
          <button class="v-neutral" data-place="retry">重新试一次</button></div>`;
      } else {
        const q=B.placement[i], success=selected===q.answer;
        node.innerHTML=`<section class="v-card v-place v-${q.topic}">
          <div><div class="v-topline">${tag('选课题　/　'+num(i+1)+' OF 04')}<small>${q.skill}</small></div>
          <h2 tabindex="-1">${q.prompt}</h2>
          <div class="v-picks">${q.choices.map(([label],j)=>`<button data-place="${j}" aria-pressed="${j===selected}"><b>${'ABC'[j]}</b>${label}</button>`).join('')}
          <button data-place="3" aria-pressed="${selected===3}"><b>?</b>没把握</button></div>
          <div aria-live="polite">${selected==null?'':`<p class="v-feedback ${success?'v-good':''}"><b>${success?'判断成立。':selected===3?'这部分可以从这里补。':'再核对一步。'}</b>${q.choices[selected]?.[1]||q.hint}</p>
          <button class="v-primary" data-place="advance">${i===3?'看选课建议':'下一题'} <span>→</span></button>`}</div></div>
          <aside>${picture(q.topic)}<p class="v-muted">按第一次选择推荐，想重做可以在最后重新开始。答题不影响你进入任意一课。</p></aside></section>`;
      }
      if(focus) {
        node.querySelector('h2').focus({preventScroll:true});
        node.scrollIntoView({block:'start'});
      }
    }
    node.addEventListener('click',e=>{
      const action=e.target.closest('[data-place]')?.dataset.place;
      if(action==null)return;
      if(action==='advance'||action==='retry'){
        if(action==='advance')replies.push(selected);
        else replies.length=0;
        selected=null;paint(true);
      } else if(selected==null){
        selected=Number(action);
        paint();
        node.querySelectorAll('.v-picks button').forEach(button=>button.disabled=true);
        const next=node.querySelector('[data-place=advance]');
        next.focus({preventScroll:true});
        node.querySelector('[aria-live]').scrollIntoView({block:'nearest'});
      }
    });
    paint();
  }


  function firstPage(){
    return `${crumb('first')}
      <div class="v-intro">
        <div>${tag('第一课　/　不用写代码') }${heading('最后一班船，到底几点开？')}
        <p>现在是 16:20。Michi 要赶今天的东线末班船。你和 Koko 找到两条线索，一起指挥 AI 助手查证。</p>
        <p class="v-muted">你们最多能查询两次，只查不买。船期是教学数据。</p></div>
        ${picture('start','Michi 和 Koko 在港口敲钟')}
      </div><section data-v-first></section>
      <div class="v-tail"><a class="v-link" href="#routes">‹　回到零基础航线</a>${to('glossary','扫清陌生词')}</div>`;
  }
  function mountFirst(node) {
    let state=0, choice=null;
    const situations=[
      ['旧票和站牌，哪份能证明今天的东线船期？',
       [['旧船票','18:00','东线 · 日期被海水泡花了'],['码头牌','17:00','今天 · 看不清航向']],
       [['照旧票回答','方向对，但没有日期。还不能把这张旧票当成今天的船期。'],
        ['选早的，保险','提前出门或许稳妥，依然不知道站牌是不是东线。用户要查时间。'],
        ['请助手查今天的东线','两张纸各缺一个条件。让助手向能查到当天记录的服务提问。',1]]],
      ['服务回了 17:00。可以敲钟了吗？',
       [['发出的请求','东线','今天 · 只读查询 #1'],['港口回执 #1','17:00','今天 · 西线 W']],
       [['还差方向，再查东线','收到回执只是多了一条观察。它写的是西线，因此最后一次机会要指定东线编号。',1],
        ['回执写得清楚，可以报时','把第二张小票翻过来，它写着西线。即使数字碰巧一致，也没有证明东线是 17:00。']]],
      ['这次该继续查、回答，还是帮忙买票？',
       [['发出的请求','E-17','东线编号 · 今天 · 查询 #2'],['港口回执 #2','17:00','今天 · 东线 E-17']],
       [['顺便买两张','查询和购买是两件事。用户还没有批准购买，也没有给出乘客信息。'],
        ['报出今天东线 17:00 和出处','方向、日期和问题终于对上了。回答有依据，也没有超出委托。',1],
        ['继续查到所有来源一致','新回执已经足够，预算也只够查两次。再查需要说明还缺哪项证据。']]]
    ];
    function render(focus=false) {
      if(state===3) {
        node.innerHTML=`<div class="v-card v-finish">${tag('已查证　/　两次查询，零次购买')}
          <h2 tabindex="-1">同样是 17:00，现在才有依据。</h2>
          <p>第一次回执写的是西线。你发现它不合用，改用东线编号再查。第二次拿到了今天东线的回执，你就停下了。</p>
          <div class="v-sequence"><b>读目标</b><span>→</span><b>提议查询</b><span>→</span><b>获得回执</b><span>→</span><b>继续或停止</b></div>
          <p>会读文字、提出下一步的是<strong>模型</strong>。查船期的程序是<strong>工具</strong>。根据结果决定要不要再行动的整套系统，就是你刚刚指挥的 <strong>AI 智能体（Agent）</strong>。</p>
          <div class="v-transfer"><b>如果第二次也查不到呢？</b>就说「还不能确认」，交给柜台核实。工具没回答，不能推断今天停航。</div>
          ${onward('first')}
          <button class="v-link" data-first="restart">从头再试</button></div>`;
      }else{
        const [q,tickets,options]=situations[state];
        const right=options[choice]?.[2];
        node.innerHTML=`<div class="v-first-task">
          <div class="v-ticket-row">${tickets.map(([label,time,scope],i)=>`<div class="v-ticket ${i?'v-blue':''}">
            <small>${label}</small><strong>${time}</strong><div>${scope}</div>
          </div>`).join('')}</div>
          <div class="v-first-options">${tag('第 '+(state+1)+' 次判断　/　共 3 次')}<h2 tabindex="-1">${q}</h2>
          <div class="v-picks">${options.map(([label],j)=>`<button data-first="${j}" aria-pressed="${j===choice}"><b>${'ABC'[j]}</b>${label}</button>`).join('')}</div>
          <div aria-live="polite">${choice===null?'':`<p class="v-feedback ${right?'v-good':''}">${options[choice][1]}</p>
          ${right?`<button class="v-primary" data-first="go">${['看看港口回了什么','用东线编号再查一次','看懂刚才的过程'][state]} →</button>`:'<small>再试一个决定。</small>'}`}</div>
        </div></div>`;
      }
      if(focus){
        const h=node.querySelector('h2');
        h.focus({preventScroll:true});
        node.scrollIntoView({block:'nearest'});
      }
    }
    node.addEventListener('click',e=>{
      const key=e.target.closest('[data-first]')?.dataset.first;
      if(key==null) return;
      if(key==='restart'||key==='go'){
        state=key==='restart'?0:state+1;
        choice=null;render(true);
      } else {
        choice=Number(key);render();
        node.querySelector(`[data-first="${choice}"]`).focus({preventScroll:true});
        node.querySelector('[aria-live]').scrollIntoView({block:'nearest'});
      }
    });
    render();
  }

  function studio(lab) {
    return `${crumb(lab.id)}
    <div class="v-lab-head v-${lab.port}"><div>
       ${tag(lab.title+'　/　'+lab.en)}${heading(lab.question)}
       <p>${lab.story}</p></div>${picture(lab.port,'Michi 与 Koko 的'+lab.title+'实验')}</div>
    <div class="v-lab-layout v-${lab.port}">
      <div><section class="v-lab-box">${tag('动手实验　/　教学模拟')}<h2>${lab.goal}</h2>
        <div data-v-lab></div></section>
        <div class="v-steps"><h2>背后的工作原理</h2>${lab.steps.map(([name,detail],i)=>`<div>${stamp(i+1)}<div><h3>${name}</h3><p>${detail}</p></div></div>`).join('')}</div>
        <div class="v-transfer"><b>实验的边界</b>${lab.limit}</div>
        <div class="v-reflect"><h2>换个场景，你会怎么做？</h2><p>${lab.prompt}</p>${disclosure('对照你的答案',`<p>${lab.answer}</p>`)}
          <div class="v-line">${to('recall/'+lab.id,'做一轮回想') }${to(lab.after,'延伸 · '+title(lab.after))}</div></div>
      </div>
      <aside class="v-side">
        ${to(lab.prereq,'先修 · '+title(lab.prereq))}
        ${miniGlossary(lab.id)}
        <h2>对照原文</h2>${lab.sources.map(([ref,detail])=>`<div class="v-bib">${source(ref)}<p>${detail}</p></div>`).join('')}
        ${classLink(lab.id)}
        <div class="v-line">${to('research/'+(comparisons.findIndex(row=>row[0]===lab.port)+1),'本岛研究对读')}${to('workshop/'+lab.port,'本岛代码工坊')}</div>
      </aside>
    </div>${onward(lab.id)}`;
  }

  function parse(key) {
    const [kind,arg,extra] = key.split('/');
    if (extra!==undefined && (kind!=='recall'||key.split('/').length>3)) return null;
    const view={kind,nav:'seminar',arg};
    if(kind==='routes') {
      const idx=paths.findIndex(p=>p.id===(arg||'zero'));
      return idx<0?null:{...view,nav:'routes',idx};
    }
    if(kind==='lab'&&Object.hasOwn(labs,arg)) return {...view,nav:'routes'};
    if(kind==='system' && /^[1-9]$/.test(arg) && Number(arg)<=B.system.routes.length) return {...view,nav:'system',idx:Number(arg)-1};
    if (['system','project','first'].includes(kind) && !arg)
      return {...view,nav:kind==='system'?'system':'routes'};
    if(kind==='glossary'&&(!arg||Object.hasOwn(ports,arg))) return view;
    if(kind==='placement'&&!arg)return {...view,nav:'routes'};
    if(kind==='benchmark'&&!arg)return view;
    if(kind==='help'&&!arg)return {...view,nav:'help'};
    if(kind==='workshop'&&Object.hasOwn(B.workshops,arg||'start'))return {...view,arg:arg||'start'};
    if(kind==='recall'){
      const mode=rounds.findIndex(([code])=>code===(extra||'now'));
      if(mode<0)return null;
      const idx = paths.findIndex(p=>p.id===(arg||'zero'));
      if(idx>=0) return {...view,idx,mode};
      if(Object.hasOwn(labs,arg)||Object.hasOwn(notes,arg))return {...view,idx:pathFor(arg),mode};
    }
    if(kind==='history') {
      const parsed=/^(?:([a-z]+)-)?([1-9][0-9]*)$/.exec(arg||'1');
      if(!parsed)return null;
      const filter=parsed[1]||'all',idx=Number(parsed[2])-1;
      if(Object.hasOwn(strands,filter)&&eraList(filter).includes(idx))return {...view,arg:filter,idx};
    }
    if(['research','seminar'].includes(kind)) {
      const max={research:comparisons.length,seminar:5}[kind];
      const idx=arg===undefined ? 0 : Number(arg)-(kind==='seminar'?0:1);
      if(Number.isInteger(idx)&&idx>=0&&idx<max)return {...view,idx};
    }
    return null;
  }
  const helpers={esc,tag,num,stamp,featureNav,icon: key=>icon(key),to,source,crumb,heading,disclosure,onward,picture,allSources};
  function render(page,{kind,arg,idx,mode},existing) {
    let finish=()=>{};
    switch(kind){
      case 'routes': page.innerHTML=routes(idx,existing); break;
      case 'history': {
        page.innerHTML=timeline(idx,arg);
        const strip=page.querySelector('.v-years-list'),active=strip.querySelector('[aria-current]');
        strip.scrollTop=Math.max(0,active.offsetTop-(strip.clientHeight-active.offsetHeight)/2);
        const select=page.querySelector('[data-v-select]');
        select.addEventListener('change',()=>{location.hash=select.value;});
        break;
      }
      case 'seminar': page.innerHTML=seminars(idx);break;
      case 'glossary': mountGlossary(page,arg);break;
      case 'workshop': finish=window.MikoWorkshop.render(page,arg,helpers);break;
      case 'benchmark': window.MikoPaired.render(page,helpers);break;
      case 'research':
        page.innerHTML=research(idx);
        window.MikoEvidence.measure(page);
        window.MikoEvidence.mount(page.querySelector('[data-v-figure]'),comparisons[idx][0]);
        break;
      case 'placement': mountPlacement(page);break;
      case 'help': page.innerHTML=guide();break;
      case 'first':
        page.innerHTML=firstPage();
        mountFirst(page.querySelector('[data-v-first]'));
        break;
      case 'recall':
        page.innerHTML=recallPage(idx,arg,mode);
        mountRecall(page.querySelector('[data-v-deck]'),idx,arg,mode);
        break;
      case 'lab':
        page.innerHTML=studio(labs[arg]);
        finish=window.VoyageLabs.mount(page.querySelector('[data-v-lab]'),arg,helpers);
        break;
      case 'system': case 'project': finish=window.VoyageLabs[kind](page,helpers,idx);break;
    }
    return finish || (()=>{});
  }
  window.MikoVoyage={decorate,parse,render,matches,dock,opening,deeper,onward,locationBar,portSummary,ideaLink};
})();
