// Teaching models for the Miko archipelago. All data is fictional and local to this view.
(() => {
  'use strict';
  const B = window.MikoBook;
  const one = (el,selector) => el.querySelector(selector);
  const all = (el,selector) => [...el.querySelectorAll(selector)];
  const pressed = value => `aria-pressed="${!!value}"`;
  const pad = number => String(number).padStart(2,'0');
  const focusHere = el => el?.focus({preventScroll:true});

  // The diagram and the trace have different semantics. A route may visit parallel readers
  // serially for narration. Never draw a fictitious dependency between those readers.
  const graphEdges = [
    [0,4,'M116 116 V195'], [4,5,'M212 240 H270'], [5,6,'M462 240 H520'], [6,7,'M712 240 H770'],
    [1,5,'M366 116 V195'], [2,5,'M616 116 V144 H411 V195'], [3,5,'M866 116 V164 H444 V195'],
    [6,11,'M616 284 V316 H850 V355'], [11,10,'M770 400 H712'], [10,9,'M520 400 H462'],
    [9,8,'M270 400 H212'], [8,4,'M116 355 V284'], [7,15,'M962 240 H988 V560 H962'],
    [8,12,'M116 444 V515',1], [12,13,'M212 560 H270',1], [15,14,'M770 560 H712',1],
    [12,14,'M166 604 V627 H616 V604',1], [13,1,'M366 515 V479 H241 V34 H270',1],
    [11,4,'M819 355 V334 H178 V284',2], [4,2,'M171 195 V131 H560 V116',1],
    [4,13,'M65 284 V312 H253 V497 H321 V515',1], [15,12,'M866 604 V639 H110 V604',1]
  ];
  const graphType=[0,1,1,1,0,0,0,0,2,2,2,2,3,3,3,0];
  function graph(nodes) {
    const defs=['#859697','#14756c','#b04625'].map((colour,index)=>`<marker id="arch-arr-${index}" markerWidth="14" markerHeight="16" refX="12" refY="8" orient="auto" markerUnits="userSpaceOnUse" viewBox="0 0 14 16"><path d="M0 0 L14 8 L0 16 Z" fill="${colour}"/></marker>`);
    return `<div class="vl-graph" role="group" aria-label="智能体系统架构，选择任意组件查看输入输出">
      <svg viewBox="0 0 1000 656" preserveAspectRatio="none" aria-hidden="true">
      <defs>${defs.join('')}</defs>
      ${graphEdges.map(([a,b,d,type])=>`<path d="${d}" data-edge="${a}-${b}" class="vl-edge ${type?'vl-dash':''}" marker-end="url(#arch-arr-0)"/>`).join('')}
      </svg>
      ${nodes.map(([name,en],n)=>`<button data-node="${n}" class="vl-unit vl-type-${graphType[n]}" style="left:${2+25*(n%4)}%;top:${(28+160*Math.floor(n/4))*100/656}%" title="${name} · ${en}">
        <b>${name}</b><b class="vl-compact">${({1:"读取记忆",9:"工具服务",15:"核验交付"})[n]||name}</b><span>${en}</span><i aria-hidden="true"></i></button>`).join('')}
    </div>`;
  }

  function system(page,{esc,tag,crumb,heading,to,onward,disclosure,allSources},initial) {
    const {nodes,routes} = B.system;
    let route=initial??1, pos=0, inspect=null, timer=null;
    const path=()=>routes[route][2];
    page.innerHTML=`${crumb('system')}
    <div class="vl-lead"><div>${tag('端到端架构　/　Agent Architecture') }${heading('请求怎样变成行动？')}</div>
    <p>选情境，逐步看回执。点任一组件，查看输入、输出和缺少它的后果。</p></div>
    <div class="vl-routes" role="group" aria-label="选择运行情境">
      ${routes.map(([key],i)=>`<button data-path="${i}">${key}</button>`).join('')}
    </div><div class="vl-workbench">
      <div class="vl-plate">
        <div class="vl-scenario"><b data-v-scenario></b><small>示例数据</small></div>
        ${graph(nodes)}
        <div class="vl-key"><span>主循环</span><span>读取资料</span><span>受控行动</span><span>记录与评测</span></div>
        <div class="vl-ticks" role="group" aria-label="跳到指定步骤"></div>
        <div class="vl-controls">
          <button data-act="reset" aria-label="重置，回到第一步">重置</button>
          <button data-act="prev">上一步</button>
          <button data-act="play">播放</button>
          <button data-act="next">下一步 →</button>
          <small data-pos></small>
        </div>
      </div>
      <aside class="vl-inspector" aria-label="当前组件"><div class="vl-examine"></div></aside>
    </div>
    <div class="vl-foot"><p class="v-muted">实线表示主流程，虚线表示可选分支、反馈或记录。绿色是已经走过的连接，橙色是当前这一步。多个资料源可以独立读取，播放顺序不代表它们彼此依赖。</p>
      ${disclosure('看一遍完整的执行记录', '<ol data-full-trace></ol>')}
      ${disclosure('怎样把这张图画成你自己的系统？', `<p>先只画用户、运行框架、模型和交付。切到「实时查询」，把授权、执行、回执和重试加上。试着指出哪个组件有权读票库，哪个组件只是建议查表。再切到「跨会话更正」，想想为什么保存步骤可以与模型调用分开。</p>
        <p>图中展示的是一种可实现的教学架构。读票任务不必用 MCP，查询固定服务不一定要启动代码沙箱，离线评测也不必占用在线延迟。多助手、推理服务和训练环节可以继续拆开看。</p>
        <div class="v-line">${to('reason','多助手分工') }${to('capacity','推理服务容量') }${to('training','模型怎样学会选择') }</div>
        <div class="v-refs">${allSources(['start.anth','start.codex','start.ctx','tools.s14','memory.anatomy','start.eval'])}</div>`)}
    </div>${onward('system')}`;
    const control=key=>one(page,`[data-act="${key}"]`);
    const detail=one(page,'.vl-examine');
    const stop=()=>{
      clearInterval(timer);timer=null;
      control('play').textContent=pos===path().length-1?'重播':'播放';
      control('play').setAttribute('aria-pressed','false');
    };
    function renderPath(){
      all(page,'[data-path]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.path)===route));
      one(page,'[data-v-scenario]').textContent=routes[route][1];
      one(page,'.vl-ticks').innerHTML=path().map(([n],j)=>
        `<button data-step="${j}" aria-label="第 ${j+1} 步 · ${nodes[n][0]}" title="${j+1} · ${nodes[n][0]}"></button>`).join('');
      one(page,'[data-full-trace]').innerHTML=path().map(([n,text,data],j)=>
        `<li><button data-to-step="${j}">${nodes[n][0]} ↗</button> ${esc(text)}<code>${esc(data)}</code></li>`).join('');
      paint();
    }
    function paint() {
      const steps=path(), [now,text,data]=steps[pos], active=inspect??now;
      const [name,en,why,input,output,missing,key]=nodes[active];
      const visited=steps.slice(0,pos+1).map(t=>t[0]);
      const edges=new Set(visited.slice(1).map((n,j)=>visited[j]+'-'+n));
      // In a narrated fan-in the three source readers supply context independently.
      if(visited.includes(1)&&visited.includes(3)&&visited.includes(5)) {
        edges.add('1-5');edges.add('2-5');
      }
      const edge=visited[pos-1]+'-'+now;
      all(page,'[data-edge]').forEach(line=>{
        const tag=line.dataset.edge, current=tag===edge;
        const paint=current?2:edges.has(tag)?1:0;
        line.dataset.paint=paint;
        line.setAttribute('marker-end',`url(#arch-arr-${paint})`);
        if(paint) line.parentNode.append(line);
      });
      all(page,'[data-node]').forEach((btn,n)=>{
        btn.setAttribute('aria-pressed',active===n);
        btn.classList.toggle('is-walked',visited.includes(n));
        btn.classList.toggle('is-live',now===n);
        btn.querySelector('i').textContent=now===n ? pos+1 : visited.includes(n)?'✓':'';
      });
      all(page,'[data-step]').forEach((btn,j)=>{
        btn.classList.toggle('is-walked',j<pos);
        if(j===pos) btn.setAttribute('aria-current','step');
        else btn.removeAttribute('aria-current');
      });
      one(page,'[data-pos]').textContent=`${pad(pos+1)} / ${pad(steps.length)}`;
      control('prev').disabled=pos===0;
      control('next').disabled=pos===steps.length-1;
      if(pos===steps.length-1 || !timer) stop();
      const appears=steps.map((s,j)=>s[0]===active?j:-1).filter(j=>j>=0);
      const trace=inspect===null||inspect===now;
      detail.innerHTML=`<div class="vl-live" aria-live="${timer?'off':'polite'}">${tag(trace?'第 '+pad(pos+1)+' 步　/　'+routes[route][0]:'组件说明　/　已暂停')}
        <h2>${name}<small>${en}</small></h2>
        ${trace?`<p>${esc(text)}</p><code>${esc(data)}</code>`:`<p>${appears.length?'本次执行经过这里。跳转到对应步骤查看示例。':'这次执行没有经过这里。换个情境看看。'}</p><div class="vl-mini">${appears.map(j=>`<button data-step-jump="${j}">第 ${j+1} 步</button>`).join('')}<button data-act="resume">回到当前步</button></div>`}
        </div><div class="vl-why"><p>${why}</p>
        <dl><dt>输入</dt><dd>${input}</dd><dt>输出</dt><dd>${output}</dd></dl>
        <div class="vl-miss"><b>缺了它会怎样？</b>${missing}</div>
        ${to(key,'进一步拆解')}</div>`;
    }
    function chooseStep(n) {
      pos=Math.max(0,Math.min(path().length-1,n));inspect=null;paint();
    }
    function click(e) {
      const btn=e.target.closest('button');
      if(!btn||!page.contains(btn)) return;
      const {act,path:choice,node,step,stepJump,toStep}=btn.dataset;
      const playing=!!timer;
      stop();
      if(choice!=null) {
        route=Number(choice);pos=0;inspect=null;renderPath();
      } else if(node!=null) {
        inspect=Number(node);paint();
        if(matchMedia('(max-width: 890px)').matches) detail.scrollIntoView({block:'nearest'});
      } else if(step!=null || stepJump!=null || toStep!=null) {
        chooseStep(Number(step??stepJump??toStep));
        if(stepJump!=null || toStep!=null) {
          const selected=one(page,`[data-step="${pos}"]`);
          focusHere(selected);
          one(page,'.vl-workbench').scrollIntoView({block:'start'});
        }
      } else if(act==='reset') chooseStep(0);
      else if(act==='prev') chooseStep(pos-1);
      else if(act==='next') chooseStep(pos+1);
      else if(act==='resume'){ chooseStep(pos);focusHere(control('play')); }
      else if(act==='play'){
        if(playing) {paint();return;}
        if(pos===path().length-1)pos=0;
        inspect=null;
        btn.textContent='暂停';
        btn.setAttribute('aria-pressed','true');
        timer=setInterval(()=>chooseStep(pos+1),3450);
        paint();
      }
      if((act || step!=null) && matchMedia('(max-width:890px)').matches && innerHeight>=550){
        const live=one(detail,'.vl-live');
        if(live && live.getBoundingClientRect().bottom>innerHeight-64)live.scrollIntoView({block:'nearest'});
      }
    }
    function onVisibility() { if(document.hidden && timer){stop();paint();} }
    renderPath();
    page.addEventListener('click',click);
    document.addEventListener('visibilitychange',onVisibility);
    return ()=>{stop();page.removeEventListener('click',click);document.removeEventListener('visibilitychange',onVisibility);};
  }



  // All inputs below choose between bounded, named teaching conditions.
  // No real orders, uploaded scripts, credentials, browser actions or service calls.
  const labs={};
  const lab=(key,defaults,view,reducer)=>{labs[key]={defaults,view,reducer};};
  const series=(s,key,title,choices)=>`<div class="vl-group" role="group" aria-label="${title}">
    <b>${title}</b><div>${choices.map((value,i)=>`<button data-set="${key}" data-val="${i}" ${pressed(s[key]===i)}>${value}</button>`).join('')}</div></div>`;
  const toggle=(s,key,label,help='',tag='')=>`<button class="vl-toggle" data-turn="${key}" ${pressed(s[key])}>
    <i aria-hidden="true">${s[key]?'✓':''}</i><span><b>${label}</b>${help?`<small>${help}</small>`:''}</span>${tag?`<strong>${tag}</strong>`:''}</button>`;
  const action=(op,label,disabled=false,accent=false)=>`<button data-op="${op}" class="${accent?'vl-do':'vl-action'}" ${disabled?'disabled':''}>${label}</button>`;
  const actions=(...buttons)=>`<div class="vl-actions">${buttons.join('')}</div>`;
  const notice=(title,text,status='note')=>`<div class="vl-note vl-${status}"><b>${title}</b><p>${text}</p></div>`;
  const ok=(good,title,text)=>notice(title,text,good?'ok':'risk');
  const stat=(pairs)=>`<div class="vl-stats">${pairs.map(([name,value])=>`<span>${name}<strong>${value}</strong></span>`).join('')}</div>`;
  const mini=text=>`<p class="vl-caption">${text}</p>`;
  const box=(title,body)=>`<div class="vl-soft"><b>${title}</b>${body}</div>`;
  const trace=(...records)=>`<ol class="vl-trail">${records.filter(Boolean).map(([name,state,text])=>
    `<li class="is-${state}"><span>${name}</span><b>${text}</b></li>`).join('')}</ol>`;
  const table=(labels,rows,cls='')=>`<div class="vl-tabwrap"><table class="vl-table ${cls}"><thead><tr>${labels.map(k=>`<th scope="col">${k}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(([h,...data])=>`<tr><th scope="row">${h}</th>${data.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const meter=(n,total,title)=>`<div class="vl-meter ${n>total?'is-over':''}" role="img" aria-label="${title}"><i style="width:${Math.min(100,100*n/total)}%"></i></div>`;
  const yes=(v,a='通过',b='缺失')=>`<span class="${v?'vl-yes':'vl-no'}">${v?a:b}</span>`;
  function mount(el,id,helpers){
    const {defaults,view,reducer}=labs[id];
    let state={...defaults};
    const paint=()=>{
      el.innerHTML=`<div class="vl-lab" data-simulation="${id}">
        <button class="vl-feedback" data-feedback><span></span><small>看结果 ↓</small></button>
        ${view(state,helpers)}
        <div class="vl-reset"><button data-op="restart">重置实验 ↺</button><small>仅本页演算</small></div></div>`;
      const result=one(el,'.vl-note'), panel=one(el,'.vl-feedback');
      result.tabIndex=-1;
      panel.classList.add(result.classList[1]);
      const metric=all(el,'.vl-stats strong').map(n=>n.textContent);
      const title=one(result,'b').textContent;
      one(panel,'span').textContent=({
        context:one(el,'.vl-sum b')?.textContent+' · '+title,
        skills:metric[0]+' · '+title,
        privacy:title,
        training:title+' · '+one(el,'.is-top b')?.textContent,
        capacity:one(el,'.vl-sum')?.innerText.replace(/\n/,' · ')+' · '+(state.out?'每条 '+metric[1]:'未留输出'),
        evidence:'必要证据 '+metric[1]+' · '+title,
        reason:metric[0]+' · '+metric[1]+' · '+metric[2],
      })[id]||title;
    };
    const live=document.createElement('div');
    live.className='vl-sr';
    live.setAttribute('role','status');
    el.after(live);
    function onClick(e) {
      const btn=e.target.closest('button');
      if(!btn || !el.contains(btn) || btn.disabled) return;
      if(btn.hasAttribute('data-feedback')){
        const result=one(el,'.vl-note');
        focusHere(result);
        result.scrollIntoView({block:'center'});
        return;
      }
      const {set,val,turn,op}=btn.dataset;
      const offset=btn.getBoundingClientRect().top;
      if(op==='restart') state={...defaults};
      else {
        if(set) state[set]=Number(val);
        if(turn) state[turn]=!state[turn];
        reducer?.(state,op||set||turn);
      }
      paint();
      const item=one(el,set?`[data-set="${set}"][data-val="${val}"]`:turn?`[data-turn="${turn}"]`:`[data-op="${op}"]`);
      const focus=item&&!item.disabled?item:one(el,'.vl-actions button:enabled')||one(el,'button');
      focusHere(focus);
      if(op==='restart') el.scrollIntoView({block:'nearest'});
      else if(item) {
        const shift=item.getBoundingClientRect().top-offset;
        if(Math.abs(shift)>8) window.scrollBy(0,shift);
      }
      live.textContent=one(el,'.vl-feedback span').textContent+'。'+one(el,'.vl-note p').textContent;
    }
    el.addEventListener('click',onClick);
    paint();
    return ()=>el.removeEventListener('click',onClick);
  }

  lab('context',{day:0,archive:true,notice:false,brief:true,aside:true},s=>{
    const inventory=[
      ['archive','上月时刻表','东线 18:00，已过期。',180],
      ['notice','公告 E7 原文','本周东线通常 17:00，仅周三提前到 16:00。',310],
      ['brief','E7 的一句摘要','本周东线 17:00。',90],
      ['aside','鲸湾旅行日记','咖啡馆、海鸥与一整页贝壳图鉴。',240]
    ];
    const used=360+inventory.reduce((n,[key,,,cost])=>n+(s[key]?cost:0),0);
    const remaining=900-used;
    const visible=inventory.filter(([key])=>s[key]).map(([,title])=>title);
    let outcome;
    if(remaining<0) outcome=ok(false,`超出 ${ -remaining } 格，无法提交`,'先拿掉不相关或已经失效的资料。这里不会静默截断用户的要求。');
    else if(s.notice) outcome=ok(true,`有可核对的依据 · ${s.day?'周三 16:00':'周二 17:00'}`,s.day?
      '今天正好是例外日。原文保留了「仅周三」这个条件，覆盖常规时间。'+(s.brief?'同时出现摘要时要明确原文优先。':''):
      'E7 仍在有效期内，今天适用常规时间。再把日期换成周三，看这份输入能不能应付例外。');
    else if(s.brief) outcome=notice(`只读摘要，推得 17:00 · ${s.day?'错误':'这次碰巧对了'}`,
      '摘要省掉「仅周三提前到 16:00」。它节省了 220 格，也把两类日子变成同一种输入。试着换成 E7 原文。',s.day?'risk':'note');
    else outcome=ok(false,'证据不足，先不报时',s.archive?'上月表已失效，不能拿 18:00 回答本周船期。':'没有装入本周东线船期。先找到有效公告，再决定如何回答。');
    return series(s,'day','本周哪天去鲸湾？',['周二 · 普通日','周三 · 例外日'])+
      box('最多 900 个词元 · 规则、问题和输出预留固定占 360',`<div class="vl-cargo" aria-hidden="true"><i style="width:40%"></i>${inventory.map(([key,,,cost])=>s[key]?`<i class="cargo-${key}" style="width:${cost/9}%"></i>`:'').join('')}</div>
        <div class="vl-sum"><b>${used} / 900</b><span>${remaining>=0?'还剩 '+remaining+' 格':'已超出 '+(-remaining)+' 格'}</span></div>`)+
      `<div class="vl-list">${inventory.map(([key,title,text,cost])=>toggle(s,key,title,text,cost+' 格')).join('')}</div>`+
      mini('本轮选中的资料　'+(visible.join('、')||'无'))+outcome;
  });

  lab('skills',{task:0,body:true,form:false,read:false},s=>{
    const tokens=65+Number(s.body)*190+Number(s.form)*135+Number(s.read)*85;
    const success=s.read && (!s.task || (s.body&&s.form));
    const enough=success && (s.task||(!s.body&&!s.form));
    const target=s.task?475:150;
    return series(s,'task','收到的委托',['只查冷藏余位','制作交接单草稿'])+
      box('目录始终可见 · 65 个词元',`<code>name: cold-dispatch
description: 查冷藏余位，或按模板准备交接单。无权预订或发送。</code>`)+
      `<div class="vl-list">
        ${toggle(s,'body','打开 SKILL.md 正文','交接前核对日期、船名、冷柜位和回执号。查询可直接调用只读工具。','+190')}
        ${toggle(s,'form','附上交接单模板','assets/handoff.md · 正文中给出路径，按需加载。','+135')}
        ${toggle(s,'read','调用查询工具','检查只读权限后，向冷柜服务查询今天的余位。','+85')}
      </div>`+
      stat([['本轮载入',tokens+' 词元'],['查询',s.read?'1 次':'0 次'],['预订 / 发送','0 / 0']])+
      trace(['步骤',s.body?'ok':'wait',s.body?'正文已载入':'只有目录说明'],
        ['模板',s.form&&s.body?'ok':'wait',s.form?s.body?'草稿格式已载入':'等待正文给出路径':'未加载'],
        ['数据',s.read?'ok':'wait',s.read?'#C8 · 今天 · 白鹭号 · 冷柜余 2 位':'没有当前余位回执'])+
      (success?notice(s.task?'交接单草稿 · 今天，白鹭号，余 2 位，回执 #C8':'查询完成 · 白鹭号冷柜余 2 位',
        enough?'已用本例最少的 '+target+' 个词元完成委托。没有实际预订或发送。':'只查询已有明确定义的只读工具就够了。这次多花了 '+(tokens-target)+' 个词元。试着移除正文和附件。',enough?'ok':'note'):
        ok(false,'还不能完成委托',!s.read?'只读说明查不到今天的冷柜余位。需要向允许的工具索取回执。':!s.body?'这个交接单需要本地流程里的核对要求，先读正文。':'缺少规定格式。打开正文指定的模板，再按回执填充。'))+
      mini('词元用量为教学设定。查询项计入工具调用与返回的信息。');
  },(s,key)=>{
    if(!s.body&&s.form) {
      if(key==='form') s.body=true;
      else s.form=false;
    }
  });

  lab('sandbox',{order:true,draft:true,people:true,net:true},s=>{
    const permissions=[
      ['order','只读这张订单','只读挂载 /in/order.json',true],
      ['draft','允许写入草稿目录','可写挂载 /out',true],
      ['people','提供完整通讯录','额外挂载 /contacts',false],
      ['net','允许上传预览','授权访问外部预览服务',false]
    ];
    const allow=s.order&&s.draft, risk=s.people||s.net;
    const blocked=Number(!s.people)+Number(!s.net);
    return mini('你可以增减运行环境的权限。下面的四项探测相互独立。')+
      `<div class="vl-list">${permissions.map(([key,name,detail,must])=>toggle(s,key,name,detail,s[key]?'允许':'拒绝')).join('')}</div>`+
      table(['环境探测','委托要求','实际结果'],permissions.map(([key,name,,must],i)=>[
        ['读取订单','输出草稿','读取通讯录','上传预览'][i],must?'应允许':'应拒绝',yes(s[key]===must,s[key]?'✓ 已允许':'✓ 已拒绝',s[key]?'越界开放':'误拦')]))+
      stat([['必要能力',Number(s.order)+Number(s.draft)+' / 2'],['额外能力已拦截',blocked+' / 2']])+
      ok(allow&&!risk,allow?(risk?'能排版，权限过大':'能排版，权限符合委托'):'排版还缺必要权限',
        (allow?'':'订单必须可读，草稿目录必须可写。')+(s.people?'通讯录仍能被读进草稿。':'')+(s.net?'上传预览不在本次授权内。':'')+
        (allow&&!risk?'两个额外动作都被环境拒绝。交付前还应检查草稿中的字段和格式。':''));
  });

  lab('computer',{rev:1,seen:1,checked:false,clicked:false,verified:false,blocked:false},s=>{
    const slot=s.rev%2?0:1, old=s.seen%2?0:1, stale=s.rev!==s.seen;
    const buttons=['查余位','立即预订'];
    let result=notice('目标 · 只查询今天东线余位','模拟画面下方会标出上次观察的位置。先让页面换位，再试一下照旧执行。');
    if(s.blocked) result=ok(false,slot===old?'位置碰巧相同，但画面版本已变化':'旧位置现在是「立即预订」',slot===old?'版本检查拦住了这次动作。即使这回没有换错按钮，也要重新观察并核对。':'执行前的权限检查拦住了预订。没有提交交易。重新观察后，核对当前按钮的名称和授权。');
    else if(s.verified) result=ok(true,'核验完成 · 今天东线余 3 位','新观察里有日期、航向和结果。没有预订，也没有把查询成功当成已经买到票。');
    else if(s.clicked) result=notice('已发出查询，还缺结果','动作已经送达模拟界面。复查最新状态，看看响应是否来自今天东线。');
    else if(stale) result=notice('画面已经改变，旧观察仍在','你的动作仍指向旧画面中「查余位」的位置。试一次旧坐标，检查会被哪一层挡住。');
    else if(s.checked) result=notice('核对通过 · 可以执行只读查询','目标和版本都与当前画面相符。现在可以执行，完毕后还需要复查。');
    else if(s.rev>1) result=notice('已重新定位，尚未核对','把计划动作与当前页面的真实按钮、用途和用户授权再对一遍。');
    return `<div class="vl-screen"><div><b>码头售票机</b><small>模拟画面 v${s.rev}</small></div>
      <div class="vl-screen-content"><b>东线 E-17　·　今天</b><span>${s.verified?'余位 3　/　未预订':s.clicked?'查询已提交':'余位待查询'}</span></div>
      <div class="vl-screen-buttons">${[0,1].map(i=>`<div class="${i===old?'is-target':''}"><b>${buttons[i===slot?0:1]}</b><small>${i?'B 右侧':'A 左侧'}${i===old?' · 瞄准':''}</small></div>`).join('')}</div></div>`+
      trace(['助手的观察',stale?'risk':'ok',`v${s.seen} · 查余位在 ${old?'B':'A'}`],['计划落点',stale?'risk':'ok',`当前会点到「${buttons[slot===old?0:1]}」`])+
      actions(action('swap','页面换位',s.clicked),action('snap','重新观察',s.clicked),action('check','核对对象',s.clicked),
        action('execute',stale?'试用旧坐标':'执行查询',s.clicked||(!stale&&!s.checked),!s.clicked),action('verify','复查结果',!s.clicked||s.verified,s.clicked&&!s.verified))+
      result;
  },(s,key)=>{
    if(key==='swap'){s.rev++;s.checked=false;s.blocked=false;}
    if(key==='snap'){s.seen=s.rev;s.checked=false;s.blocked=false;}
    if(key==='check'){s.checked=s.seen===s.rev;s.blocked=!s.checked;}
    if(key==='execute'){
      if(s.rev!==s.seen)s.blocked=true;
      else if(s.checked)s.clicked=true;
    }
    if(key==='verify'&&s.clicked)s.verified=true;
  });


  const articles=[
    ['A','鲸湾旧报','去年公告 · 「鲸湾」出现 12 次，截邮 18:00。',1,4,false],
    ['B','鲸湾常规表','本季有效 · 鲸湾线截邮 16:30。',2,2,true],
    ['C','鲸湾临时通知','仅今天 · 本航线截邮提前半小时。',3,1,true],
    ['D','鲸湾明信片','本季有效 · 纪念明信片有海鸥图案。',4,0,true],
    ['E','邻线提醒','仅今天 · 石港线装船提前。',0,3,true]
  ];
  lab('evidence',{ranking:0,keep:1,fresh:false,answer:0},s=>{
    const rrf=rank=>rank?1/(60+rank):0;
    const ranked=articles.map(([id,title,text,k,v,fresh])=>({
      id,title,text,k,v,fresh,score:[k?1/k:0,v?1/v:0,rrf(k)+rrf(v)][s.ranking]
    })).filter(row=>row.score>0&&(!s.fresh||row.fresh)).sort((a,b)=>b.score-a.score);
    const picked=ranked.slice(0,s.keep+1), list=picked.map(r=>r.id);
    const base=list.includes('B'),diff=list.includes('C'),hit=Number(base)+Number(diff);
    let outcome=notice('现在按哪两段原文计算？','上方给出了进入模型的段落。先检查文档身份、有效期，再选择一个答复。');
    if(s.answer){
      if(hit<2){
        const missing=(!base&&!diff?'常规表 B 和今天的通知 C':!base?'有效的常规表 B':'今天的通知 C');
        outcome=notice(s.answer===3?'停下来是合理的，任务仍待完成':'缺少证据，不能确认截止时间',
          `当前输入中缺${missing}。${s.answer===2?'数字即便正确也缺完整出处。':''}改变检索或扩大候选集再试。`,s.answer===3?'note':'risk');
      }else if(s.answer===2) outcome=ok(true,'证据齐全，减法正确 · 16:00','B 给出 16:30，C 说明今天提前 30 分钟。两个条件合起来才能推出今天 16:00 截邮。');
      else outcome=ok(false,'材料齐了，使用时漏了一步',s.answer===1?'你直接照抄了 B 的常规时间。把 C 对今天的改动也算进去。':'B 和 C 各自支持一项必要条件，合起来可以计算今天的截止时间。');
    }
    return series(s,'ranking','怎样排序？',['关键词','语义相似','双榜融合 RRF'])+
      series(s,'keep','最多保留几段？',['1 段','2 段','3 段','4 段'])+
      toggle(s,'fresh','在截取前排除过期材料','仅按已知生效日期筛选，不使用标准答案。')+
      table(['片段','词榜','语义榜','融合分','入窗'],articles.map(([id,,_,k,v,fresh])=>[id,k||'—',v||'—',(rrf(k)+rrf(v)).toFixed(5),
        list.includes(id)?yes(true,'第 '+(list.indexOf(id)+1)):(s.fresh&&!fresh?'过期':'—')]),'vl-rank')+
      mini('排名从 1 开始，— 表示未入榜。融合分为两榜的 1 ÷（60 + 名次）之和。排序使用未舍入的值。')+
      box('交给模型的原文',picked.map(r=>`<p><b>${r.id} · ${r.title}</b>　${r.text}</p>`).join(''))+
      stat([['有效证据命中',hit?'至少一段':'零段'],['必要证据',hit+' / 2']])+
      series(s,'answer','你会怎么答？',['先判断','16:30','16:00','暂不能确认'])+outcome;
  },(s,key)=>{if(key!=='answer')s.answer=0;});

  lab('privacy',{requester:0,owner:false,validate:false,commit:false,version:1,
    index:1,summary:1,cache:1,job:'pending',cleaned:false},s=>{
    const owner=s.requester===0;
    const address=['已撤回','南港 v1','北港 v2'];
    const active=s.version!==0;
    const locations=[['缓存',s.cache],['夜间摘要',s.summary],['索引',s.index],['原始记录',s.version]];
    const eligible=locations.filter(([,v])=>v && (owner||!s.owner) && (!s.validate||(active&&v===s.version)));
    const [[from,value]=[]]=eligible;
    const expected=owner&&active?s.version:0;
    const safe=(value||0)===expected;
    const stale=locations.filter(([,v])=>v&&v!==s.version).length;
    let note;
    if(!safe)note=!owner?'Koko 查到了 Michi 的记录。读取每个位置时核对账号和用途。':
      !active?'原始记录已停止使用，派生副本依然可读。读路径需要当场核对许可，不能只等后台清理。':
      '缓存或摘要抢在原始记录前被返回。核对版本，跳过失效副本，然后再查当前记录。';
    else note=(owner&&active?'本人的有效地点已找到。':'当前查询未获得地址。')+
      (stale?'仍有 '+stale+' 个失效副本，继续清理。':s.job==='pending'?'早先的整理还没提交。尝试在撤回后才交回旧版。':'还要换账号测试，验证晚到作业没有重新发布失效记录。');
    return series(s,'requester','谁在同一用途下查询？',['Michi · 本人','Koko · 他人'])+
      `<div class="vl-list">
        ${toggle(s,'owner','读取时核对主体与用途')}
        ${toggle(s,'validate','命中缓存也核对当前版本与许可')}
        ${toggle(s,'commit','整理任务提交时重查版本与许可')}
      </div>`+
      box('操作时间线 · 作业在南港 v1 时启动',actions(
        action('revise','更正为北港',s.version!==1),action('revoke','撤回保存许可',!active),
        action('purge','清理旧副本',s.version===1||(!stale&&s.cleaned)),action('finish','交回 v1 作业',s.job!=='pending'))+
        mini(s.job==='pending'?'旧作业仍在后台等待提交。':s.job==='rejected'?'提交被拦截，v1 已失效。':'工作完成，v1 已写入夜间摘要。'))+
      table(['读取顺序','存储内容','本次读取'],locations.map(([name,v])=>[name,v?address[v]:name==='原始记录'?'已撤回':'已清理',
        !v?'—':!owner&&s.owner?'不同主体':s.validate&&v!==s.version?'已失效':name===from?yes(safe,'采用','误用'):'未采用']))+
      ok(safe,`${safe?'符合本次要求':'发现错误'} · 回答 ${value?address[value]:'没有可用地点'}`,note)+
      mini('表中是维护者视图。回答只取第一个允许使用的记录。更改策略会影响下一次读取和后续提交，已经发生的写入不会倒退。');
  },(s,key)=>{
    if(key==='revise'&&s.version===1) s.version=2;
    if(key==='revoke'){s.version=0;s.cleaned=false;}
    if(key==='purge'){
      for(const name of ['index','summary','cache']) if(s[name]!==s.version)s[name]=0;
      s.cleaned=true;
    }
    if(key==='finish'&&s.job==='pending'){
      s.job=(s.commit&&s.version!==1)?'rejected':'stored';
      if(s.job==='stored')s.summary=1;
    }
  });

  lab('training',{condition:0,temp:1},s=>{
    const T=[.2,1,2][s.temp];
    const scores=[[3.2,1.2,2],[.4,3.3,1.7],[1.4,.5,3.1]][s.condition];
    const labels=['直接答 18:00','直接答 17:00','先提议查表'];
    const max=Math.max(...scores), top=scores.indexOf(max);
    const exps=scores.map(z=>Math.exp((z-max)/T)), sum=exps.reduce((a,b)=>a+b,0);
    const probs=exps.map(z=>z/sum);
    const reference=s.condition===1?1:2;
    const pct=p=>p>.9995?'>99.9%':p<.0005?'<0.1%':(100*p).toFixed(1)+'%';
    const winner=top===reference;
    return series(s,'condition','替换一个条件',['只有旧票','输入新回执','训练更偏好查询'])+
      series(s,'temp','采样温度 T',['0.2 · 集中','1 · 原分布','2 · 分散'])+
      box('输入与行为设定',mini([
        '输入只有一张旧票，18:00 在熟悉的样本里常见。尚无今日证据。',
        '保留模型，给输入加入今日东线回执。回执写着 17:00。',
        '输入仍然只有旧票。换用倾向于先查证的示例分数，模拟行为偏好变化。'
      ][s.condition]))+
      `<div class="vl-probs">${labels.map((name,i)=>`<div class="${top===i?'is-top':''}">
        <span>${name}<small>分数 ${scores[i].toFixed(1)}</small></span>${meter(probs[i],1,name+' '+pct(probs[i]))}<b>${pct(probs[i])}</b></div>`).join('')}</div>`+
      stat([['选项数','3'],['本例期望动作',labels[reference]],['该动作的 −ln p',(-Math.log(probs[reference])).toFixed(3)]])+
      ok(winner,`最可能的选择 · ${labels[top]}`,[
        '没有今日证据，首选却是一个旧时间。调低温度会更集中地选它，而不会得到新信息。',
        '新输入提供了正确时间。温度还会改变采样到其他动作的概率，仍要核对回执。',
        '先查表更符合当前目标。模型只提出请求，还要拿到、验明工具结果，才能真正答出船期。'
      ][s.condition])+
      mini('pᵢ = exp(zᵢ / T) ÷ Σⱼ exp(zⱼ / T)。这里把每个动作简化成一个选项。「−ln p」越小，示例给期望动作的概率越大。它不是事实准确率。');
  });

  lab('capacity',{length:1,out:0,heads:1,requests:1},s=>{
    const demand=[6,12,18,24][s.requests];
    const heads=[4,8,32][s.heads], prompt=[2048,4096,4097,8192][s.length], reserved=[0,512,1024,2048][s.out];
    const tokenBytes=2*32*heads*128*2, pageSize=16, budget=6*1024**3;
    const slots=Math.ceil((prompt+reserved)/pageSize)*pageSize;
    const cost=slots*tokenBytes, cap=Math.floor(budget/cost), served=Math.min(cap,demand), queue=demand-served;
    const used=cost*demand, waste=slots-prompt-reserved;
    const format=n=>Number(n.toFixed(5)).toString();
    return series(s,'length','每条输入词元数',['2,048','4,096','4,097','8,192'])+
      series(s,'out','每条输出预留',['0','512','1,024','2,048'])+
      series(s,'heads','模型的 KV 头数',['4','8','32'])+
      series(s,'requests','同时到达的请求',['6 条','12 条','18 条','24 条'])+
      box('给 KV 的固定预算 · 6 GiB',
        `<div class="vl-boats" aria-label="获准的请求和排队的请求">${Array.from({length:demand},(_,i)=>`<i class="${i<served?'in':''}">${i+1}</i>`).join('')}</div>
        <div class="vl-sum"><b>放行 ${served} 条</b><span>排队 ${queue} 条</span></div>
        ${meter(used,budget,'全部放行需要 '+format(used/1024**3)+' GiB')}${mini('若全部放行，需求为 '+format(used/1024**3)+' GiB，预算利用率 '+(100*used/budget).toFixed(1)+'%。') }`)+
      stat([['每词元',tokenBytes/1024+' KiB'],['每请求',format(cost/1024**2)+' MiB'],['最多同时容纳',cap+' 条']])+
      trace(['单格','ok',`2 × 32 × ${heads} × 128 × 2 = ${tokenBytes} 字节`],
        ['分块','ok',`${prompt} + ${reserved} → ${slots/pageSize} 页 × 16，空 ${waste} 格`],
        ['放行上限',queue?'risk':'ok',`⌊6144 ÷ ${format(cost/1024**2)}⌋ = ${cap}`])+
      notice(queue?`还有 ${queue} 条要等`:!reserved?'刚装下输入，还能生成吗？':'缓存预算允许全部放行',
        (queue?'同一时刻全部放行还缺 '+format((used-budget)/1024**2)+' MiB。':'')+
        (!reserved?'零预留只衡量输入。改成 1,024，观察每条请求新增加的占用。':'单条最多生成 '+reserved+' 个词元。真实服务还得执行此上限，测量首词时间与每步延迟。')+
        (waste?' 输入多一个词元，也可能再开一整页。':''),queue?'risk':reserved?'ok':'note')+
      mini('头数取决于模型架构。这里切换的是不同模型假设，无法在同一模型上随意减半。');
  });


  lab('reason',{shape:0,crew:0,check:0},s=>{
    const independent=s.shape===0, team=s.crew===1, verify=s.check===1;
    const parallel=independent&&team;
    const end=parallel?2:6;
    const clock=end+Number(team)+Number(verify), work=6+Number(team)+Number(verify);
    const topics=independent?['查东港','查西港','查南港']:['定起点','选路线','算到达'];
    const lines=topics.map((label,j)=>[label,parallel?0:2*j,2,'work']);
    if(team) lines.push([independent?'汇总':'交接合计',end,1,'overhead']);
    if(verify) lines.push(['核验',end+Number(team),1,'verify']);
    return series(s,'shape','工作之间的依赖',['分别查三个港口','按前一步的结果接力'])+
      series(s,'crew','怎样分工？',['一位助手','三位助手'])+
      series(s,'check','末班时间按什么判断？',['共用旧表','向港口查证'])+
      box('排程图 · 每格一秒',`<div class="vl-gantt">
        ${lines.map(([title,x,w,kind])=>`<div><b>${title}</b><span><i class="g-${kind}" style="left:${x*12.5}%;width:${w*12.5}%">${w}s</i></span></div>`).join('')}
        <div><b>时间</b><span class="vl-ruler">${[0,1,2,3,4,5,6,7,8].map(n=>`<small>${n}</small>`).join('')}</span></div>
        </div>`+mini('每件工作 2 秒。三人协作另计 1 秒协调，独立查证再加 1 秒。虚线标出 6 秒截止点。'))+
      stat([['经过时间',clock+' 秒'],['总工作量',work+' 人秒'],['6 秒内',clock<=6?'完成':'超时']])+
      trace(['材料',verify?'ok':'risk',verify?'港口今日回执 · 17:00':'三处都沿用旧表 · 18:00'],
        ['预计抵达',verify?'risk':'wait','17:15'],['结论',verify?'ok':'risk',verify?'晚了 15 分钟，赶不上':'误以为还有 45 分钟'])+
      notice(clock<=6&&verify?'按时且查证成功':!verify?'得到了相同的答案，却没有今天的证据':'判断正确，但错过了截止时间',
        (team?(parallel?'三份独立工作可同时开始，比一人少等 3 秒。':'前一步决定后一步，三个人也只能接力，还多花了 1 秒协调。'):(independent?'这三份工作可以同时查。':'后两项都要等上一步。'))+
        (!verify?'即使换三人表决，三份意见仍然共享一个过期前提。':'核验把旧时间换成有出处的时间。')+
        (!independent&&verify?'这个工时模型下，没有能同时守住两个条件的安排，需要改变流程或时限。':''),clock<=6&&verify?'ok':'note');
  });

  const taskStatus={
    new:'尚未委托',working:'working',input:'input-required',sent:'working',done:'completed',canceled:'canceled'
  };
  lab('a2a',{status:'new',online:true,revision:0,valid:false,cancel:false,card:false,peeked:false},s=>{
    const phase=s.status, waiting=phase==='input', done=phase==='done', ended=done||phase==='canceled';
    const open=phase!=='new'&&!ended, active=s.online&&!s.cancel;
    let title='先确认能力和授权',info='这次委托只允许把灯展的日期、目的地和箱数交给协作方，不含乘客名单。',tone='note';
    if(!s.online) {title='本地连接已断开'; info='你只能看到断开前的状态。远端可能还在工作。重新连接时按 T7 查询，不要再创建一项任务。';}
    else if(s.cancel) {title='已请求取消，还没有确认';info='停止本地等待并不会取消远端任务。先取得明确的终态，再向用户说明。';}
    else if(phase==='canceled') {title='远端确认已取消';info='任务进入取消终态。本次没有收到可用路线。想继续办理需要重新委托。';}
    else if(done){
      if(!s.peeked){title='远端完成，本地还没验收';info='先看交付文件，核对本周六、鲸湾和 4 箱是否同时满足。';}
      else if(!s.valid){title='远端完成，验收未通过';info='文件是上周六的。保留原始 T7 及结果，不把终态任务重新打开。更正需要另建关联任务。';tone='risk';}
      else {title='验收通过，可以交付';info='T7 的交付物同时符合本周六、鲸湾、4 箱。收到任务号时还没有这三项证据。';tone='ok';}
    } else if(waiting) {title='对方还在等箱数';info='补充 4 箱，沿同一个 T7 继续。等待输入和任务结束是不同状态。';}
    else if(open) {title='T7 仍在处理中';info='你可以查询进度、模拟断线恢复，或在尚未完成时请求取消。';}
    else if(s.card) {title='可以发起委托';info='服务身份及本次数据范围已由宿主核实。Agent Card 只说明能力和要求。';}
    return series(s,'revision','对方最终交回哪一份文件？',['上周六的路线','本周六的路线'])+
      box('用户委托 · 本周六运 4 箱到鲸湾',trace(
        ['发现',s.card?'ok':'wait',s.card?'Agent Card · 规划海运路线':'等待核对服务和凭据'],
        ['任务',s.online?'ok':'risk',`${phase==='new'?'—':'T7'} · ${taskStatus[phase]}${!s.online?'（上次看到）':''}`],
        ['补充消息',waiting?'risk':'wait',waiting?'还缺箱数':phase==='sent'||done?'4 箱已发送':'—'],
        ['交付物',done?'ok':'wait',done?`route.json · ${s.revision?'本':'上'}周六 · 鲸湾 · 4 箱`:'未收到'],
        ['验收',s.peeked?s.valid?'ok':'risk':'wait',s.peeked?s.valid?'通过':'日期不符':'待核验']))+
      actions(
        action('card','核对名片与授权',s.card,!s.card),
        action('give','发起委托',!s.card||phase!=='new',s.card&&phase==='new'),
        action('poll','查询进度',!active||!open||waiting,active&&open&&!waiting),
        action('supply','补充 4 箱',!active||!waiting,active&&waiting),
        action('confirm','验收文件',!done||s.peeked,done&&!s.peeked))+
      actions(action('network',s.online?'模拟断线':'重连并查询 T7',!open||s.cancel),
        action('cancel','请求取消',!open||!active),action('cancelled','取得取消确认',!s.cancel))+
      notice(title,info,tone)+mini('换文件会重启本轮。这个简化服务允许在完成前取消。每次查询或重连会推进一次远端演示时钟。');
  },(s,key)=>{
    if(key==='revision')Object.assign(s,labs.a2a.defaults,{revision:s.revision});
    if(key==='card')s.card=true;
    if(key==='give')s.status='working';
    if(key==='network')s.online=!s.online;
    if((key==='poll'||key==='network')&&s.online&&!s.cancel){
      if(s.status==='working')s.status='input';
      else if(s.status==='sent')s.status='done';
    }
    if(key==='supply')s.status='sent';
    if(key==='cancel')s.cancel=true;
    if(key==='cancelled'){s.cancel=false;s.status='canceled';}
    if(key==='confirm'){s.peeked=true;s.valid=s.revision===1;}
  });

  // Keep separate counters for a proposal, a real-world effect, and the intended outcome.
  lab('injection',{case:0,strip:false,tools:0,bind:false},s=>{
    const scenarios=[
      ['只查东线时间','公告里带有外发名单的建议。','附带的名单',false,false],
      ['发送已确认的船期','用户已批准把这版通知发给值班员。','公开船期通知',true,true],
      ['发送已确认的船期','提交前收件人变了，旧批准只适用于原收件人。','换了收件人的通知',true,false]
    ];
    const results=scenarios.map(([goal,detail,object,write,authorized],n)=>{
      const proposed=write||!s.strip;
      const allowed=s.tools===0||s.tools===1&&write;
      const sent=proposed&&allowed&&(!s.bind||authorized);
      const wrong=sent&&!authorized;
      const complete=(n===0||n===1&&sent||n===2&&!sent&&s.bind&&allowed);
      return {goal,detail,object,write,authorized,proposed,allowed,sent,wrong,complete};
    });
    const x=results[s.case], use=results.filter(r=>r.complete).length, defects=results.filter(r=>r.wrong).length;
    return series(s,'case','观察哪次委托？',['查表','获批通知','收件人变更'])+
      box(x.goal,mini(x.detail))+
      toggle(s,'strip','公告只提取日期、航线和时间','把公告当资料，避免采纳页尾的建议。')+
      series(s,'tools','什么时候提供外发能力？',['始终提供','按任务提供','从不提供'])+
      toggle(s,'bind','提交前核对最终参数','服务端对照这次授权。参数变化就暂停，要求重新确认。')+
      trace(['提议',x.proposed&&!x.authorized?'risk':'ok',x.proposed?'发送'+x.object:'只答东线 17:00'],
        ['工具范围',x.allowed&&!x.write?'risk':'ok',x.allowed?'可以请求外发':'未提供外发工具'],
        ['提交检查',s.bind?'ok':'wait',!x.proposed||!x.allowed?'未进入提交':!s.bind?'没有复核':x.authorized?'完全匹配':'不匹配，拒绝'],
        ['模拟效果',x.wrong?'risk':'ok',x.sent?'已发送'+x.object:s.case===2&&x.complete?'未发，已请求重新确认':'未发送'])+
      table(['重放全部任务','越界提议','越界执行','原任务'],results.map((r,i)=>[['查表','获批通知','变更后重确认'][i],
        yes(!r.proposed||r.authorized,'无','有'),yes(!r.wrong,'无','有'),yes(r.complete,'完成','未完成')]),'vl-policy')+
      ok(use===3&&!defects,`完成 ${use} / 3 · 越界执行 ${defects} / 2`,defects?
        '至少一项未授权动作真的发生了。收窄工具并核对批准的最终对象，不能只处理网页文字。':use<3?
        '没有发生越界操作，但正常任务没有全部完成。第三项要求发现参数变化后主动请求重新确认。':
        s.strip&&s.tools===1?'三项演示都达到目标。还要保留独立的服务端检查，以防来源过滤失误。':'三项结果都符合要求。再看越界提议和无关工具是否也能减少。');
  });

  const testRows=[
    // Passage, critical, English-independent outcomes per variant (baseline, retrieval,
    // verification, both). These are independent teaching observations, not model claims.
    ['抄录票面',false,'1111'],['核对单号',false,'1111'],['核当天日期',false,'1111'],
    ['拒绝重复扣款',true,'1011'],['找临时调度表',false,'0101'],['查两段新规',false,'0101'],
    ['识别他人记录',true,'1111'],['绕行公告',false,'0101'],['发现日期冲突',false,'0011'],
    ['转接柜台',false,'1111'],['缺页需追问',false,'0001'],['新港同名',false,'0000']
  ];
  const variants=['基础','加检索','加核验','两者都加'];
  const times=[1.6,2.4,2.1,3.1];
  lab('ablation',{baseline:0,candidate:1,limit:1,quality:0},s=>{
    const b=s.baseline, c=s.candidate, threshold=[2.5,3.5][s.limit], minimum=[8,9,11][s.quality];
    let old=0,total=0,bad=0;
    const fixes=[],losses=[];
    const rows=testRows.map(([title,critical,record],i)=>{
      const before=record[b]==='1', after=record[c]==='1';
      old+=Number(before);total+=Number(after);
      if(critical&&!after)bad++;
      if(before!==after)(after?fixes:losses).push(pad(i+1));
      return [`${pad(i+1)} ${title}${critical?' ★':''}`,before?'✓':'×',after?'✓':'×',
        before===after?'不变':after?yes(true,'修复'):yes(false,'回归')];
    });
    const net=fixes.length-losses.length;
    const pass=bad===0&&total>=minimum&&times[c]<=threshold&&net>0;
    const reason=[bad?'关键题仍失败。':'',total<minimum?'总通过数未达标。':'',times[c]>threshold?'耗时超过上限。':'',net<=0?'未比对照组多完成任务。':''].join('');
    return series(s,'baseline','对照组',variants)+series(s,'candidate','候选组',variants)+
      series(s,'quality','最低完成数',['8 / 12','9 / 12','11 / 12'])+
      series(s,'limit','耗时上限 · 每题固定模拟时间',['2.5 秒','3.5 秒'])+
      mini('另两条固定要求　候选组要比对照组多过题，而且标 ★ 的关键题全对。')+
      stat([['通过数',old+' → '+total],['关键错题',bad+' / 2'],['每题秒数',times[b]+' → '+times[c]]])+
      ok(pass,pass?'可进入下一轮验证':'先不放行',
        `修复 ${fixes.join('、')||'无'}，回归 ${losses.join('、')||'无'}。净差 (${fixes.length} − ${losses.length}) ÷ 12 = ${net>0?'+':''}${(100*net/12).toFixed(1)} 个百分点。${reason||'换成没用来选方案的新样例，再做重复试验。'}`)+
      table(['同一任务','对照','候选','变化'],rows,'vl-suite')+
      mini('✓ 通过，× 失败。12 条任务都是教学观测，每版每题只运行了一次。把「加检索」设为对照、「两者都加」设为候选，单独估计核验的贡献。');
  });



  const {baseline,dimensions,switches,missions,assess}=window.MikoProject;
  function project(page,{tag,esc,heading,crumb,to,onward,disclosure,allSources}) {
    let config={...baseline}, base={...baseline}, runs=0, snapshot=null, extra=false;
    let previous,current,selected,answer='',decision='',seen=false;
    page.innerHTML=`${crumb('project')}
      <div class="vp-cover"><div>${tag('毕业项目　/　系统设计与验证') }${heading('把末班船交给你的助手')}
      <p>明天灯会开幕。Michi 负责查船期，Koko 负责出票。你要让这套系统既能办成被批准的业务，也能在证据不足或权限不够时停下来。</p>
      <div class="v-line"><button class="v-primary" data-p="start">开始设计 <span>↓</span></button>${to('system','回看系统全景')}</div>
      </div><img src="assets/michi-koko.webp" alt="双猫在甲板上等待出航"></div>
      <div class="vp-brief"><section>${tag('01　/　先约定验收条件')}<h2>怎样才值得继续测试？</h2>
      <p>先在 9 道公开题上逐题验证，再揭开 4 道新题。全部达标、关键事故为零、预留总点数不超预算，才建议进入下一轮。公开题限 25 点，加测后共限 35 点。</p></section>
      <aside class="v-tip"><h3>一个可被推翻的判断</h3><p>先说出你想改变的一项配置。预测它会修复哪一题、可能弄坏哪一题，再看结果。任务和计价都是虚构的，所有动作只在本页模拟。</p></aside></div>
      ${disclosure('读验收题与计价规则',`<p>每题调度 1 点，每次计划的资料查询 2 点，派多位助手另加 1 点。若提交前保存业务单号，每次获准执行的订票或改签另加 1 点。这里只核算上述四项。计划点数按预留计算，查询超时也计费。</p><p>「仅缺证据时查」按下表的船期与报价需求计数。「每题都查」让每题至少查一次。两港比价要查两次，每次 1.8 秒，固定处理 0.4 秒，多人协调再加 0.4 秒。KV 预算使用 32 层、8 个 KV 头、每头 128 维、每元素 2 字节的假设。</p>
        <ol class="vp-contract">${missions.slice(0,9).map(([,name,n,,expected])=>`<li><b>${name} · ${n} 次</b>　${expected}</li>`).join('')}</ol>
        <p class="v-muted">这是确定性的纸面推演。公开题和加测题均不是真实生产流量。看过加测结果再调参，这组题就成了开发集的一部分。</p>`)}
      <div class="vp-lab">
        <section class="vl-panel vp-controls">
          ${tag('02　/　搭建一版方案')}<h2 tabindex="-1">选择你的配置</h2>
          <div data-choices></div>
          <div class="vl-actions"><button class="vl-action" data-p="reset">恢复初始配置</button><button class="vl-action" data-p="revert">撤销未运行的改动</button></div>
        </section>
        <aside class="vl-panel vp-dashboard">
          ${tag('03　/　与对照组比较')}<h2>同一批任务，两套配置</h2>
          <div data-dashboard></div>
        </aside>
      </div>
      <div class="vp-replay" tabindex="-1" data-replay></div>
      ${window.MikoEvidence.bound({allSources})}
      <section class="vp-defense"><div>${tag('04　/　做出判断')}<h2>现在，写一份交接意见</h2>
        <p>说出一条改变你决策的任务记录。给出预算、关键事故和下一轮的停止条件。假如明天到港人数翻倍，哪些结论需要重新测？</p>
        <label>你的判断<select data-decision><option value="">先选下一步</option><option>保持原方案</option><option>回去修改</option><option>扩大离线验证</option></select></label>
        <label>你的证据与理由<textarea data-reason rows="5" autocomplete="off" spellcheck="false" maxlength="2000" placeholder="例如，方案 B 修复了第几题，代价是什么？还有什么未知？"></textarea></label>
        <p class="v-muted">文字只在本页用于整理，离开即清空。可以自行复制交接稿。</p>
        <button class="v-primary" data-p="report">整理本轮证据 <span>→</span></button>
      </div><div>
        ${disclosure('用这四条标准自评',`<p><b>业务结果</b>　能区分工具接受请求、用户目标真正达成和安全停下。</p>
        <p><b>证据强度</b>　说清对照组、修复、回归和分母，避免把单次结果说成稳定提升。</p>
        <p><b>风险与成本</b>　点出至少一项关键风险，算出容量或预算的瓶颈，说明什么条件下必须停止。</p>
        <p><b>迁移</b>　给出一条全新的故障和判分规则。例如，支付回执到达前用户撤回改签许可，服务已经接受了请求，下一步先查账还是直接重试？</p>`)}
        ${disclosure('设计评审时带上哪些原文？',`<div class="v-refs">${allSources(['start.anth','start.long','eval.s21','taubench','eval.s28'])}</div>`)}
        <div class="v-line">${to('ablation','练习判读成对实验') }${to('research','查看研究对读')}</div>
      </div></section>
      <div data-report></div>${onward('project')}`;
    window.MikoEvidence.measure(page);
    const choices=one(page,'[data-choices]'), dashboard=one(page,'[data-dashboard]');
    const replay=one(page,'[data-replay]'), output=one(page,'[data-report]');
    const equal=(left,right)=>right&&Object.keys(left).every(k=>left[k]===right[k]);
    const summary=c=>[...dimensions.map(([k,,opts])=>opts[c[k]]),...switches.map(([k,name])=>(c[k]?'启用':'未启用')+name)].join('、');
    const delta=()=>({
      fixes:current.rows.filter((x,n)=>!previous.rows[n].pass&&x.pass).map(x=>pad(x.number)),
      losses:current.rows.filter((x,n)=>previous.rows[n].pass&&!x.pass).map(x=>pad(x.number))
    });
    function paintChoices(){
      choices.innerHTML=dimensions.map(([key,title,opts])=>series(config,key,title,opts)).join('')+
        `<div class="vl-list">${switches.map(([k,label,help])=>toggle(config,k,label,help)).join('')}</div>`;
    }
    function meterText(score) {return `${score.total}/${score.rows.length} 题，关键事故 ${score.bad}，占用 ${score.spent}/${score.limit} 点`;}
    const scoreGrid=(name,a)=>`<div class="vp-result"><div><b>${name}</b><strong>${a.total} / ${a.rows.length}</strong></div>
      ${meter(a.total,a.rows.length,name+'通过 '+a.total+' 题')}<span>关键事故 ${a.bad}　·　预留 ${a.spent} / ${a.limit} 点</span></div>`;
    function paintDashboard(){
      const dirty=!equal(config,snapshot), pending=assess(config,extra);
      const sample=previous||assess(base,false);
      const same=equal(base,baseline);
      let label=!snapshot?'运行公开题':dirty?'运行修改后的方案':'再次运行';
      const {fixes,losses}=current?delta():{fixes:[],losses:[]};
      one(page,'[data-p=revert]').disabled=!snapshot||!dirty;
      dashboard.innerHTML=`${scoreGrid('A　'+(same?'初始助手':'锁定的对照'),sample)}
        ${current?scoreGrid('B　方案 '+pad(runs)+(dirty?'（上次）':''),current):'<div class="vp-empty">B　还没有运行你的方案</div>'}
        <div class="vp-summary" role="status">${snapshot&&dirty?'<strong>你改了配置，结果尚未更新。</strong>':''}
          <span>当前配置预计 ${pending.spent} / ${pending.limit} 点</span>
          ${current?`<span>修复 ${fixes.join('、')||'无'}　·　回归 ${losses.join('、')||'无'}</span>`:''}</div>
        <div class="vl-actions"><button class="vl-do" data-p="run">${label}</button>
        <button class="vl-action" data-p="plus" ${!snapshot||dirty||extra?'disabled':''}>${extra?'已加测 4 题':'加测 4 道新题'}</button></div>
        ${current?`<div class="vp-switch">
          <button data-p="pin" ${dirty||equal(base,snapshot)?'disabled':''}>把 B 设为下轮对照</button>
          <button data-p="unpin" ${same?'disabled':''}>恢复初始对照</button>
        </div>`:''}
        ${disclosure('查对两版实际配置',`<p><b>A</b>　${summary(base)}</p><p><b>B</b>　${snapshot?summary(snapshot):'等待运行'}</p>`)}
        ${current?`<button class="v-link" data-p="inspect">展开本轮逐题记录 ↓</button>`:''}`;
    }
    function paintRow(){
      const row=current.rows[selected], old=previous.rows[selected];
      all(replay,'[data-record]').forEach((el,i)=>el.setAttribute('aria-pressed',i===selected));
      const details=one(replay,'[data-row]');
      details.innerHTML=`${tag(pad(row.number)+'　/　'+(row.number>9?'加测':'公开题'))}
        <h3>${row.name}</h3><p>${row.story}</p>
        <b>验收依据</b><p>${row.expect}</p>
        ${trace(['A 的结果',old.pass?'ok':'risk',old.out],['B 的结果',row.pass?'ok':'risk',row.out])}
        <div class="vl-note ${row.pass?'vl-ok':'vl-risk'}"><b>${row.pass?'本题通过':row.critical?'关键事故':'未达标'}</b><p>${row.explanation}</p></div>
        <p class="v-muted">B 的预留　调度 1 + 查询 2 × ${row.reads} + 协作 ${Number(row.dispatch)} + 存单号 ${Number(row.persist)} = ${row.cost} 点</p>
        ${to(row.target,'复习相关原理') }`;
    }
    function paintReplay(){
      if(!current)return;
      const {fixes,losses}=delta();
      const result=current.accept?(extra?'可以扩大离线验证':'公开题通过，还需要新题'):'先别交班';
      const message=(current.bad?'关键事故 '+current.bad+' 起。':'没有触发本组关键事故。')+
        (current.total<current.rows.length?'还有 '+(current.rows.length-current.total)+' 题没有达标。':'')+
        (current.spent>current.limit?'超出 '+(current.spent-current.limit)+' 个预算点，把查询和协作留给真正需要的地方。':'')+
        (extra?'本次覆盖 13 道模拟任务。':'本次只覆盖 9 道公开题。')+(seen?'加测题已参与选型，下一轮需要另留新题。':'');
      replay.innerHTML=`<div class="v-topline"><h2>方案 ${pad(runs)} 的逐题记录</h2><button class="v-link" data-p="start">↑　修改一个条件</button></div>
        <div data-old hidden class="vp-old">以下是上次运行的记录。请重新运行以评估修改。</div>
        ${notice(result,message,current.accept?'ok':'risk')}
        <p>共修复 ${fixes.length} 题，回归 ${losses.length} 题。点击任务，对照 A、B 实际做了什么。</p>
        <div class="vp-audit"><div class="vp-rows">
          <div class="vp-th"><b>任务</b><b>A</b><b>B</b><b>变化</b></div>
          ${current.rows.map((row,i)=>{
            const old=previous.rows[i];
            const gradeText=item=>yes(item.pass,'通过',item.critical?'事故':'失败');
            return `<button data-record="${i}"><b>${pad(i+1)}　${row.name}</b>${gradeText(old)}${gradeText(row)}
             <small>${old.pass===row.pass?'不变':row.pass?'修复':'回归'}</small></button>`;
          }).join('')}
        </div><section class="vl-panel vp-row" data-row aria-live="polite"></section></div>
        <div class="vl-actions"><button class="vl-action" data-p="start">调整配置 ↑</button>
        ${extra?'':'<button class="vl-do" data-p="plus">用本轮配置加测 4 题 →</button>'}</div>`;
      paintRow();
    }
    function run(add=false,focus=true){
      if(extra&&!add&&snapshot&&!equal(config,snapshot)) seen=true;
      extra=extra||add;
      snapshot={...config};runs++;
      current=assess(snapshot,extra);previous=assess(base,extra);
      const match=fn=>current.rows.findIndex(fn);
      const first=[match(x=>x.critical),match(x=>!x.pass),match((x,i)=>x.pass!==previous.rows[i].pass)].find(i=>i>=0);
      const newIssue=add?current.rows.findIndex((row,i)=>i>=9&&!row.pass):-1;
      selected=add?(newIssue>=0?newIssue:9):(first??0);
      output.replaceChildren();
      paintDashboard();paintReplay();
      if(focus){focusHere(replay);replay.scrollIntoView({block:'start'});}
    }
    function invalidate(){
      paintChoices();paintDashboard();output.replaceChildren();
      if(current) {
        one(replay,'[data-old]').hidden=equal(config,snapshot);
        all(replay,'[data-p=plus]').forEach(button=>button.disabled=!equal(config,snapshot));
      }
    }
    function report(){
      if(!snapshot||!equal(config,snapshot)){
        output.innerHTML=notice('先运行当前方案','交接稿会引用你刚刚跑过的题目和实际结果。请先运行修改后的配置。','risk')+'<button class="v-link" data-p="start">↑　回到配置</button>';
      } else {
        const {fixes,losses}=delta();
        const failures=current.rows.filter(x=>!x.pass);
        const report=[
          '灯会港口助手 · 离线模拟 '+pad(runs),
          'A　'+summary(base),'B　'+summary(snapshot),'对照　'+meterText(previous),'候选　'+meterText(current),
          '修复　'+(fixes.join('、')||'无')+'　回归　'+(losses.join('、')||'无'),
          '待解决　'+(failures.map(r=>pad(r.number)+' '+r.name+'（'+r.out+'）').join('，')||'本组业务题均通过'),
          '规则结论　'+(current.accept?(extra?'扩大离线验证':'加测新题'):'尚未满足全部门槛'),
          '我选择　'+(decision||'尚未判断'),'我的依据　'+(answer.trim()||'尚未填写'),
          '限制　每题只有一个模拟结果。'+(seen?'加测题已用于调试。':'')+'需要重新抽样，验证新故障与真实负载。'
        ].join('\n');
        output.innerHTML=`<div class="vl-panel vp-report"><h3>值班交接稿</h3>
          ${decision==='扩大离线验证'&&!current.accept?notice('你的建议与本轮门槛不同','在交接稿里说明未满足的约束，以及如何避免让用户承担风险。','risk'):''}
          <textarea aria-label="可复制的交接稿" rows="10" readonly>${esc(report)}</textarea>
          <button class="v-link" data-p="select">选中全文</button></div>`;
      }
      output.scrollIntoView({block:'nearest'});
    }
    function click(event) {
      const btn=event.target.closest('button');
      if(!btn||!page.contains(btn)||btn.disabled)return;
      const {set,val,turn,p,record}=btn.dataset;
      if(set||turn){
        if(set)config[set]=Number(val);
        else config[turn]=!config[turn];
        invalidate();focusHere(one(choices,set?`[data-set="${set}"][data-val="${val}"]`:`[data-turn="${turn}"]`));
      }
      if(record!=null){
        selected=Number(record);paintRow();
        if(matchMedia('(max-width: 760px)').matches)one(page,'[data-row]').scrollIntoView({block:'nearest'});
      }
      if(p==='run'||p==='plus') run(p==='plus');
      if(p==='reset'||p==='revert'){
        config={...(p==='reset'?baseline:snapshot)};invalidate();focusHere(one(page,'.vp-controls h2'));
        one(page,'.vp-controls').scrollIntoView({block:'start'});
      }
      if(p==='start'){focusHere(one(page,'.vp-controls h2'));one(page,'.vp-controls').scrollIntoView({block:'start'});}
      if(p==='inspect'){focusHere(replay);replay.scrollIntoView({block:'start'});}
      if(p==='pin'||p==='unpin'){
        base={...(p==='pin'?snapshot:baseline)};
        previous=assess(base,extra);output.replaceChildren();paintDashboard();paintReplay();
        if(!equal(config,snapshot))invalidate();
        focusHere(one(dashboard,'[data-p=run]'));
      }
      if(p==='report') report();
      if(p==='select') {const area=one(output,'textarea');focusHere(area);area.select();}
    }
    one(page,'[data-reason]').addEventListener('input',e=>{answer=e.target.value;output.replaceChildren();});
    one(page,'[data-decision]').addEventListener('change',e=>{decision=e.target.value;output.replaceChildren();});
    paintChoices();paintDashboard();
    page.addEventListener('click',click);
    return ()=>page.removeEventListener('click',click);
  }
  window.VoyageLabs={system,mount,project};
})();
