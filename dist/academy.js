(function academy(){
'use strict';
const packet = document.getElementById('course-data');
if (!packet) return;
const {id, levels, sources, tagline}=JSON.parse(packet.textContent);
const islands=['start','memory','tools','serving','eval','plan'];
const islandNames=['启航岛','记忆岛','工具岛','推理岛','评测岛','协作岛'];
const order=islands.indexOf(id), name=islandNames[order];
const tiers=['认识原理','动手拆解','工程挑战'];
const medals=['领航钟','回忆卷轴','黄铜齿轮','冰晶灯','星图仪','枫叶船'];
const tabs=['认识','推演','实战','闯关'];
const paths=['learn','flow','practice','check'];
const special={start:0,memory:1,tools:5,serving:3,eval:4,plan:3};
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const no=n=>String(n).padStart(2,'0');
function shuffle(){
 const order=[0,1,2];
 for(let j=2;j>0;j--){
   const k=Math.floor(Math.random()*(j+1));
   [order[k],order[j]]=[order[j],order[k]];
 }
 return order;
}
const levelsState=levels.map(()=>({options:[],part:0, at:0, age:0, source:0, lab:-1, snippet:-1, tests:[-1,-1], done:false, sort:[], mistake:false, stage:0}));
const score=()=>levelsState.filter(s=>s.done).length;
let cleanup=()=>{};
const link=(i,tab=0)=>'#course/'+(i+1)+(tab?'/'+paths[tab]:'');
const logo=(num,ok)=>`<span class="va-number${ok?' va-done':''}">${ok?'✓':no(num)}</span>`;
const picture=(more='')=>`<div class="va-art ${more}" role="img" aria-label="Michi 和 Koko 在${name}探险"><div></div></div>`;
const ref=(k,full=false)=>{
 const [title,url]=sources[k];
 return `<a class="va-source" href="${esc(url)}" rel="noreferrer">${esc(full?title:title.split(' · ')[0])} ↗</a>`;
};
const chain=(i,compact=false)=>`<div class="va-routes${compact?' va-compact':''}">${tiers.map((tier,t)=>`<section class="va-tier">
 <div class="va-tierTitle"><span>层 ${no(t+1)}</span> ${tier}</div>
 ${[2*t,2*t+1].map(n=>`<a href="${link(n)}" class="va-route" ${n===i?'aria-current="step"':''}>${logo(n+1,levelsState[n].done)}<span><b>${esc(levels[n].zh)}</b>${compact?'':`<small>${esc(levels[n].en)}</small>`}</span></a>`).join('')}</section>`).join('')}</div>`;
const progress=()=>`<div class="va-progress" aria-label="本页已通过 ${score()} 关">${levelsState.map(s=>`<i class="${s.done?'va-lit':''}"></i>`).join('')}<b>${score()} / 6</b></div>`;
const jump=(i,t,label)=>`<a class="va-primary" href="${link(i,t)}">${label}<span aria-hidden="true">›</span></a>`;
const reward=()=>`<div class="va-medal"><svg viewBox="0 0 120 120" aria-hidden="true"><path d="M24 19l26 5 10 29 12-29 24-5-13 52H37Z" fill="#da6744"/><circle cx="60" cy="68" r="41" fill="#ffe5a0" stroke="#9d5c23" stroke-width="3"/><circle cx="60" cy="68" r="33" fill="#ffc359" stroke="#fff5cd" stroke-width="3"/><g fill="#8c471e"><path d="M44 83Q36 76 47 66Q60 46 73 66Q84 76 76 83Q72 87 60 83Q48 87 44 83Z"/>${[[-19,-6,-28],[-7,-16,-12],[7,-16,12],[19,-6,28]].map(([x,y,a])=>`<ellipse rx="5.2" ry="7.2" transform="translate(${60+x} ${68+y}) rotate(${a})"/>`).join('')}</g></svg></div>`;
function dock(land, legacyCount){
 const n=levelsState.findIndex(s=>!s.done);
 return `<div class="va-scene">
 ${picture()}<div class="va-intro"><div class="va-over">航海课堂　 /　ISLAND ${no(order+1)}</div>
 <h1 tabindex="-1" id="heading">${name}</h1><div class="va-en">${esc(land.en)}</div><p>${esc(tagline)}</p>
 <div class="va-buttons">${jump(n<0?0:n,0,n<0?'重温第 1 关':`${score()?'继续':'进入'}第 ${n+1} 关`)}
 ${id==='serving'?`<a href="#play/attention.html" class="va-inline">注意力灯塔 · 13 站</a>`:`<button data-open="list-${id}" class="va-inline">${legacyCount} 个拓展练习</button>`}</div>
 </div></div>
 <div class="va-headline"><h2>主线航程</h2>${progress()}<small>本页进度，刷新或离岛后重置</small></div>
 ${chain(n)}
 ${n<0?`<div class="va-pass">✓ ${name}全关通过，已获得「${medals[order]}」</div>`:''}
 <div class="va-footnote">可以从任意一关出发。通过情境挑战和两道测验，点亮一个航标。第 6 关还要独立完成一张交班表。</div>`;
}
// Row-major positions, arrows carry information or control to the next component.
const charts={
 start:['谁在循环里做决定？','0-1 1-2 2-5 5-4 4-1 1-3',[
  ['乘客','Goal','只查今天东线末班船，不买票。用户的目标和限制在每一轮都有效。'],
  ['模型','Model','读目标和已有证据。可以提议查船期，也可以在证据足够时交出答复。'],
  ['运行程序','Harness','检查权限、参数和剩余次数。通过才发出查询，不能让一句「查到了」冒充回执。'],
  ['答复','Answer','拿到今天东线的可靠回执就报时。用尽次数仍无法确认，就说明缺了什么。'],
  ['回执','Observation','西线也写了 17:00，却不能回答东线的问题。把真实回执带回下一轮，模型才有机会改正。'],
  ['船期服务','Tool','用日期和航线查表。查到了、没找到和暂时超时，分别需要不同的下一步。']]],
 memory:['为什么有时要重新查资料？','0-1 1-2 2-4 4-5 2-5 5-3',[
  ['提问','Query','「那儿今天还收件吗？」里面有两处线索，一处指地点，另一处指日期。'],
  ['找线索','Resolve','先核对这次航行的身份。要回答这个问题，既需要它的目的地，又需要今天的收件公告。'],
  ['会话','Session','七号船的进度说，目的地是鲸湾。它没有告诉我们今天几点停止收件。'],
  ['回答','Answer','说明是哪座邮局、哪项业务、哪天几点截止。缺了对应公告就把不确定之处告诉乘客。'],
  ['资料库','Retrieval','根据已确认的地点、业务和日期找公告，不能把大厅关门时间当作邮船截收时间。'],
  ['上下文','Context','把问题、相关进度和证据段落一起交给模型。留在资料库里的其他内容，此刻它并没有读到。']]],
 tools:['一次调用是怎样完成的？','0-1 1-2 2-5 5-4 4-3 3-0',[
  ['模型','Model','提出动作并起草参数。例如查 N7 船期，调用编号为 c7。'],
  ['格式校验','Schema','工具名、必填项和参数类型都要对。少了班次号，先补齐再去查。'],
  ['权限检查','Policy','查询船期和付款订舱是两项动作。允许查时间并没有授权扣款。'],
  ['工具结果','Result','把 c7 的结果送回模型。模型可以据此报时，或解释还缺什么信息。'],
  ['配对','Match','用调用编号配对。c9 即使先到了，也不能拿它替 c7 填写时间。'],
  ['船务台','Service','在真正的业务系统里查这班船。当服务超时，程序应如实保留未知状态。']]],
 serving:['一个词元怎样接到下一个？','0-1 1-2 2-5 5-4 4-1 5-3',[
  ['输入','Input','按模板排好角色和消息，再变成词元编号。正文之外的控制标记也占位置。'],
  ['模型计算','Forward','初次读入整个提示叫预填。之后可以用缓存，只送入新词元来算下一步。'],
  ['选词','Select','模型给出候选分数。按选定的规则取一个词元，这里用概率最大的候选。'],
  ['结束','Stop','遇到结束标记或达到输出上限便停止。结束标记通常不显示给读者。'],
  ['接续','Decode','把刚选中的词元和前面存下的键值缓存交给模型，继续预测。'],
  ['停止条件','Check','先检查结束标记和长度限制。还要续写时才进入下一次计算。']]],
 eval:['怎样发现一次看似成功的误办？','0-1 1-2 1-4 2-5 4-5 5-3',[
  ['考题','Task','只剩一个座位，两位乘客要求同行。先写好预期，避免看到答案后再改规则。'],
  ['运行','Trial','从同一个初始票库开始一次独立测试，记录对话和动作。'],
  ['读回复','Message','助手说「座位不够」。这条证据只能确认它说了什么。'],
  ['做决定','Decide','遇到误办保留失败样例，修正后重跑。只报平均分会掩盖少量但严重的错误。'],
  ['查票库','State','核对订单和余量。如果偷偷订了一张，即使回复很客气，也已经违反同行要求。'],
  ['验收','Grader','同时验回复和票库。给出判定与证据，便于人检查评分器有没有误判。']]],
 plan:['哪些工作可以一起做？','0-1 1-2 1-4 2-5 4-5 5-3',[
  ['委托','Goal','找出今天枫桥东最早能安全通行的班次。只查最早发船时刻还不够。'],
  ['分工','Plan','两个查询都需要同一日期和渡口。给每位助手写清要带回的信息。'],
  ['查班次','Schedule','Michi 取回所有出发时间和船单号，不用等待 Koko 的结果。'],
  ['交付','Deliver','给出合格班次和原单号。若任一来源缺失，就标出待查项。'],
  ['查潮汐','Tide','Koko 带回能通行的起止时刻和潮单号。这条线可以和查班次同时进行。'],
  ['合并','Join','核对两张单的日期和渡口，筛出落在通行时段内的班次，再比较早晚。']]]
};
function sketch(s){
 const [question,edges,nodes]=charts[id], chosen=s.part;
 const points=nodes.map((_,j)=>[84+(j%3)*216,j<3?54:200]);
 const paths=edges.split(' ').map(pair=>{
   const [a,b]=pair.split('-').map(Number), [x1,y1]=points[a], [x2,y2]=points[b];
   const dx=Math.sign(x2-x1),dy=Math.sign(y2-y1);
   const from=x1+dx*(dy?52:79), to=x2-dx*(dy?56:83);
   const d=a===5&&b===3?'M516 236 V257 H84 V240':`M${from} ${y1+dy*36} L${to} ${y2-dy*40}`;
   const active=a===chosen;
   return `<path d="${d}" stroke="${active?'#ae441e':'#578184'}" stroke-width="${active?5:3}" marker-end="url(#arrow${+active})"/>`;
 }).join('');
 return `<section class="va-sketch"><h2>${question}</h2>
 <small>点一个部件，橙色箭头显示它的下一步。</small>
 <div class="va-net">
 <svg viewBox="0 0 600 270" preserveAspectRatio="none" fill="none" aria-hidden="true">
 <defs>${['#578184','#ae441e'].map((color,i)=>`<marker id="arrow${i}" viewBox="0 0 14 14" markerWidth="16" markerHeight="16" markerUnits="userSpaceOnUse" refX="13" refY="7" orient="auto"><path d="M1 0L14 7L1 14L4 7Z" fill="${color}"/></marker>`).join('')}</defs>${paths}</svg>
 ${nodes.map(([zh,en],j)=>`<button style="left:${points[j][0]/6}%;top:${points[j][1]/2.7}%" data-va="part" data-n="${j}" aria-pressed="${j===chosen}">${esc(zh)}<span>${esc(en)}</span></button>`).join('')}</div>
 <div class="va-event" aria-live="polite"><b>${esc(nodes[chosen][0])}</b><p>${esc(nodes[chosen][2])}</p></div></section>`;
}

function intro(l,s,i){
 const [date,detail,key]=l.history[s.age];
 return `<section class="va-section">
 <h2>先弄懂它在做什么</h2><p>${esc(l.what)}</p>
 <div class="va-callout"><b>为什么需要它</b><p>${esc(l.why)}</p></div>
 ${i===0?sketch(s):''}
 <div class="va-title"><h2>沿时间线看变化</h2><span>选择年份切换</span></div>
 <div class="va-years">${l.history.map(([d],j)=>`<button data-va="age" data-n="${j}" aria-pressed="${j===s.age}"><span>${esc(d)}</span><i></i></button>`).join('')}</div>
 <div class="va-event" aria-live="polite"><p>${esc(detail)}</p>${ref(key,true)}</div></section>`;
}
function harness(s){
 const models=[
 ['Codex CLI','构造请求','模型提议','执行工具','追加结果','下一次推理','有可交付的消息时结束当前轮。工具结果随下一次推理进入上下文。','codex'],
 ['Claude Agent SDK','收集上下文','采取行动','验证结果','修正或结束','代码变更可以用测试验证。若测试失败，根据失败信号决定下一步。','claude'],
 ['OpenAI Agents SDK','Runner','模型输出','工具 / 交接','继续或暂停','最终答复经过输出检查。交接会更换活跃智能体，敏感动作可暂停审批。','sdk'],
 ['Google ADK','用户请求','Runner','事件流','更新会话','返回事件','按事件推进。一次请求可以产生多条事件，中间事件不等于任务完成。','adk'],
 ['LangGraph','当前状态','执行节点','合并更新','条件边','下一节点','程序可以显式地定义循环边、退出边与人工分支。到达终点前仍可经历多轮。','graph']
 ];
 const row=models[s.source];
 return `<div class="va-compare"><h2>同一个循环，五种实现</h2><p>切换框架，看看谁来决定下一步，什么信号让它停下来。</p><div class="va-chips">${models.map(([k],j)=>`<button data-va="framework" data-n="${j}" aria-pressed="${j===s.source}">${k}</button>`).join('')}</div>
 <div class="va-miniflow">${row.slice(1,-2).map(x=>`<b>${x}</b>`).join('<span>→</span>')}</div><p>${row.at(-2)}</p>${ref(row.at(-1),true)}</div>`;
}
const sim=(i)=>i===special[id]?'<div class="va-simulator"></div>':'<details class="va-details"><summary>加练 · 打开本岛模拟器</summary><div class="va-simulator"></div></details>';
function diagram(l,s,i){
 const [label,detail,trace]=l.flow[s.at],last=s.at===l.flow.length-1;
 return `<section class="va-section">
 <div class="va-title"><h2>逐步运行</h2><span>${s.at+1} / ${l.flow.length}　教学示例</span></div>
 <div class="va-machine"><div class="va-nodes">${l.flow.map(([title],j)=>`<button data-va="node" data-n="${j}" class="${j<s.at?'va-past':''}" aria-pressed="${j===s.at}"><i>${j<s.at?'✓':j+1}</i><b>${esc(title)}</b></button>`).join('')}</div>
 <div class="va-readout" aria-live="polite"><b>${no(s.at+1)}　${esc(label)}</b><p>${esc(detail)}</p><code>${esc(trace)}</code></div>
 <div class="va-controls"><button data-va="node" data-n="${s.at-1}" ${s.at===0?'disabled':''}>上一步</button><button data-va="run">${last?'从头播放':'自动播放'}</button><button data-va="node" data-n="${last?0:s.at+1}">${last?'重置':'下一步'}</button></div></div>
 <h2>用一个例子走完流程</h2><p>${esc(l.example)}</p>
 ${id==='start'&&(i===0||i===2)?harness(s):''}
 ${sim(i)}</section>`;
}
function snippet(l,s){
 const [task,code,choices,answer,reason]=l.snippet;
 const picked=s.snippet,ok=picked===answer;
 const [before,after]=code.split('___');
 return `<div class="va-code">
 <div class="va-over">动手加练　/　Python 风格伪代码</div><h2>帮 Michi 补完程序</h2>
 <p>${esc(task)}</p>
 <pre><code>${esc(before)}<mark>${picked<0?'___':esc(choices[picked])}</mark>${esc(after)}</code></pre>
 <div class="va-chips">${choices.map((c,j)=>`<button data-va="snippet" data-n="${j}" aria-pressed="${j===picked}"><code>${esc(c)}</code></button>`).join('')}</div>
 <div class="va-code-note" aria-live="polite">${picked<0?'选一段填入高亮处。这是逻辑练习，不会执行代码。':`<div class="va-reply ${ok?'va-good':''}"><b>${ok?'✓ 判断正确':'再试试另一种写法'}</b> ${esc(reason)}</div>`}</div></div>`;
}
function practice(l,s,i){
 const count=s.sort.length,won=count===l.flow.length;
 const scrambled=l.flow.map((_,j)=>j).sort((a,b)=>((a*13+7+i)%17)-((b*13+7+i)%17));
 return `<section class="va-section">
 <h2>实际系统怎么做</h2><div class="va-cases">${l.cases.map(([system,detail,k])=>`<div><h3>${esc(system)}</h3><p>${esc(detail)}</p>${ref(k,true)}</div>`).join('')}</div>
 <div class="va-arrange"><div class="va-title"><h2>拼回这次执行的顺序</h2><span>${count} / ${l.flow.length}</span></div><p>按刚才的演示依次选择。选错可直接重试。</p>
 <div class="va-orderline">${l.flow.map(([label],j)=>`<span class="${j<count?'va-fill':''}">${j<count?'✓ '+esc(label):j+1}</span>`).join('<i>›</i>')}</div>
 <div class="va-chips">${scrambled.map(j=>`<button data-va="sort" data-n="${j}" ${j<count?'disabled':''}>${esc(l.flow[j][0])}</button>`).join('')}</div>
 <div aria-live="polite" class="va-hint">${won?'✓ 顺序正确！接下来，试着独立完成下面的任务。':s.mistake?`这一步还没准备好。线索：${esc(l.flow[count][1])}`:'　'}</div>
 <button data-va="resetOrder" class="va-inline">重新排列</button></div>
 ${snippet(l,s)}
 <h2>自己试一次</h2><p>${esc(l.practice)}</p><details class="va-details"><summary>核对参考解法</summary><p>${esc(l.solution)}</p></details></section>`;
}
function graduation(id,version){
 const v=version%2;
 const rows={
  start:[`订单 ${38+v} 已经从 A 改签到 B。回执丢失后，Koko 接手时只看见 pending。票务系统支持按原键只读回查，第一次回查就能找到回执 ${v?'R39':'R38'}。Michi 记录结果后，应用又重启 ${v?3:2} 次。请用最少调用恢复。`,
   [['接手后还要发送几次改签请求？',0,'外部系统已经改签成功。'],['总共要回查几次？',1,'首次回查后就能用已确认的检查点。'],['交班记录中的回执编号',v?'R39':'R38','记录原始回执，避免第二次重启重新请求。']]],
  memory:[`两道题都各需两份证据。甲需 A、B，检索到 A、C；乙需 D、E，检索到 D、${v?'F':'E'}。甲答错，乙答对。另外两题都没有资料，一题拒答，一题编造了船期。找齐证据与答对问题请分别判分。`,
   [['前两题平均召回率（%）',v?50:75,'每题先算命中数除以 2，再对两题取平均。'],['前两题找齐全部证据的题数',v?0:1,'只有两个必需编号都在结果里才算找齐。'],['四题总正确率（%）',50,'答对的乙和正确拒答各计 1 分。']]],
  tools:[`柜台按「用户＋业务键」去重，同键改数量会被拒绝。一次调用完成后才会发起下一次。Koko 先用 K8 订 ${2+v} 格，超时后用原参数重试，又用 K8 改订 4 格，最后用新键 K9 另订 1 格。首单已成功，每格 9 贝壳。`,
   [['账本中的不同票号数',2,'同键同参数返回原单，冲突不生成新票号。'],['最终占用几格？',3+v,'把首次成功的 K8 和另订的 K9 相加。'],['一共扣掉多少贝壳？',(3+v)*9,'只为成功且没有重复的占位计费。']]],
  serving:[`请求在 10 ms 到达，四个词元分别在 ${70+v*10}、${90+v*10}、${150+v*10}、${160+v*10} ms 送达。机器在 200 ms 内共输出 ${30+v*2} 个词元。请填入这一轮的验收记录。`,
   [['首词延迟 TTFT（ms）',60+v*10,'首词时间减去请求到达时间。'],['平均词间隔 TPOT（ms）',30,'首词到末词跨越三个间隔。'],['最长间隔（ms）',60,'查看每一对相邻的送达时间。'],['整机吞吐量（词元/秒）',150+10*v,'将总产出除以 0.2 秒。']]],
  eval:[`试航要求普通题至少 90% 通过，误办必须为零，平均耗时不超过 4 秒。A 版为 20/20、误办 1 次、3 秒。B 版为 ${18-v}/20、零误办、4 秒。C 版为 19/20、零误办、${v?4:5} 秒。若试航后发现第一笔误办，立即回滚。`,
   [['20 道普通题最少须通过几道？',18,'通过率的分母是 20 道普通题。'],['唯一可以试航的版本（A、B 或 C）',v?'C':'B','三项条件必须同时达标，不能用高分抵消误办。'],['试航累计几次误办时触发回滚？',1,'不能等到下一次批量评测才处理。']]],
  plan:[`A、B、C、D 四站中，A 和 ${v?'D':'C'} 的数据可复用，其余两站需重查。查询各耗时 ${3+v} 秒，单人串行无额外成本，双人并行的派工和合并共需 2 秒。期限为 ${5+v} 秒。`,
   [['要重查的站点（按字母顺序连写，例如 AC）',v?'BC':'BD','从四站中剔除可以复用的两站。'],['单人耗时（秒）',6+2*v,'串行需要累加两次查询时间。'],['双人耗时（秒）',5+v,'并行只等最慢一项，另算派工和合并。'],['期限内完成至少要派几人？',2,'比较两种安排与截止时间，等于期限也达标。']]]
 };
 return rows[id];
}
function sheet(s){
 const [prompt,fields]=graduation(id,s.variant||0);
 return `<section class="va-sheet"><div class="va-over">毕业挑战　/　独立值班</div><h2>把结果交给 Koko</h2><p>${esc(prompt)}</p>
 ${fields.map(([question,value],j)=>`<label>${esc(question)}<input data-entry="${j}" autocomplete="off" autocapitalize="characters" inputmode="${typeof value==='number'?'numeric':'text'}" placeholder="${typeof value==='number'?'填入数字':'填入编号或字母'}"></label>`).join('')}
 <div class="va-eval" aria-live="polite"></div><div class="va-end"><button class="va-inline" data-va="branch">换一组条件</button><button class="va-primary" data-va="submit">核对交班表</button></div></section>`;
}

function check(l,s,i){
 if(i===5&&s.stage===3&&(!s.done||s.retry))return sheet(s);
 if(s.done && !s.retry){
  const all=score()===6, next=levelsState.findIndex(t=>!t.done);
  const n=i<5&&!levelsState[i+1].done?i+1:next;
  return `<section class="va-victory">${reward()}<div class="va-over">通关印章　${score()} / 6</div>
  <h2>${all?name+'全关通过！':'第 '+(i+1)+' 关完成！'}</h2><p>${all?'获得「'+medals[order]+'」。带着这项本领去下一座岛。':`Michi 在航海日志里盖上了「${esc(l.zh)}」的爪印。`}</p>
  ${all?`<a class="va-primary" href="island-${islands[(order+1)%6]}.html">下一站 · ${islandNames[(order+1)%6]}</a>`:jump(n,0,`下一关 · ${esc(levels[n].zh)}`)}
  <div class="va-buttons"><button class="va-inline" data-va="replay">再挑战一次</button><a class="va-inline" href="#dock">回到${name}</a></div><small>本次航程有效，刷新或离岛后重置</small></section>`;
 }
 const j=s.stage;
 const [prompt,choices,right,explain]=j?l.quiz[j-1]:[l.lab.prompt,l.lab.choices.map(c=>c[0]),l.lab.answer,''];
 const pick=j?s.tests[j-1]:s.lab;
 const display=s.options[j]??(s.options[j]=shuffle());
 const correct=pick===right, feedback=j?explain:l.lab.choices[pick]?.[1];
 return `<section class="va-section"><div class="va-title"><div class="va-over">${['情境挑战','理解检查','迁移挑战'][j]}</div><span>第 ${j+1} / 3 题</span></div>
 <h2 class="va-question">${esc(prompt)}</h2>
 <div class="va-answers">${display.map((k,position)=>`<button data-va="choose" data-n="${k}" class="${k===pick?correct?'va-right':'va-wrong':''}" ${correct?'disabled':''}><span>${k===pick?(correct?'✓':'×'):'ABC'[position]}</span>${esc(choices[k])}</button>`).join('')}</div>
 <div aria-live="polite">${pick<0?'':`<div class="va-reply ${correct?'va-good':''}"><b>${correct?'答对了！':j?'再想一下':'看看发生了什么'}</b> ${esc(feedback)}</div>`}</div>
 <div class="va-end"><a href="${link(i,1)}" class="va-inline">回看推演</a>${correct?`<button class="va-primary" data-va="proceed">${j===2?(i===5?'进入毕业挑战':'领取通关印章'):'下一题'} <span>›</span></button>`:''}</div></section>`;
}
function routeTo(l){
 const [dest,n,question,lesson]=l.bridge;
 return `<a class="va-bridge" href="island-${dest}.html#course/${n}">
 <strong>延伸航线　·　${islandNames[islands.indexOf(dest)]}　${no(n)}　${esc(lesson)}　›</strong>
 <span>${esc(question)}</span><small>切换岛屿后，本页印章不会保存</small></a>`;
}
function sourcesFor(l) {
 const keys=[...new Set([...l.history.map(h=>h[2]),...l.cases.map(c=>c[2]),...l.refs])];
 return `<details class="va-details va-refs"><summary>一手资料与拓展阅读 · ${keys.length}</summary><ol>${keys.map(k=>`<li>${ref(k,true)}</li>`).join('')}</ol></details>`;
}
function counter(){
 const badge=document.getElementById('score');
 if(!badge)return;
 badge.innerHTML=score()+'<small>/ 6</small>';
 badge.parentElement.setAttribute('aria-label','查看航海日志，'+name+'主线已通过 '+score()+' 关');
 badge.parentElement.title=name+'主线进度 · 查看航海日志';
}
function render(page,course,navigate){
 const [i,tab]=course,l=levels[i],s=levelsState[i];
 let timer;
 page.innerHTML=`<div class="va-shell">
 <aside class="va-toc"><a href="#dock" class="va-back">‹　${name} · 主线航程</a>${picture('va-mini')}${progress()}${chain(i,true)}<div class="va-footnote">仅记录本页进度</div></aside>
 <div class="va-main"><div class="va-meta"><a href="#dock">${name}</a>　 /　${tiers[Math.floor(i/2)]}　 /　第 ${no(i+1)} 关</div>
 <h1 tabindex="-1" id="heading">${esc(l.zh)}</h1><div class="va-sub">${esc(l.en)}</div>
 <div class="va-speech"><span role="img" aria-label="Michi 和 Koko"></span><p>${esc(l.mission)}</p></div>
 <div class="va-tabs">${tabs.map((title,n)=>`<a href="${link(i,n)}" ${tab===n?'aria-current="page"':''}><span>${no(n+1)}</span> ${n===3&&s.done?'✓ ':''}${title}</a>`).join('')}</div>
 <div class="va-content"></div>
 ${tab===3?'':`<div class="va-end">${tab?`<a class="va-inline" href="${link(i,tab-1)}">上一步</a>`:'<a class="va-inline" href="#dock">查看航程</a>'}${jump(i,tab+1,['运行流程','动手实战','开始闯关'][tab])}</div>`}
 ${sourcesFor(l)}
 ${tab===2||tab===3&&s.done?routeTo(l):''}
 <div class="va-travel"><a href="#dock">返回${name}</a><a href="islands.html">返回主海图</a></div>
 </div></div>`;
 const stage=page.querySelector('.va-content');
 function paint(target){
   const oldSim=stage.querySelector('.va-simulator');
   const expanded=oldSim?.parentElement.tagName==='DETAILS'&&oldSim.parentElement.open;
   const dy=target?.getBoundingClientRect().top;
   stage.innerHTML=[intro,diagram,practice,check][tab](l,s,i);
   const active=stage.querySelector('.va-simulator');
   if(active && oldSim){
    if(expanded && active.parentElement.tagName==='DETAILS') active.parentElement.open=true;
    active.replaceWith(oldSim);
   } else if(active && window.MikoSim) window.MikoSim(active,id);
   if(target){
    const newTarget=stage.querySelector(`[data-va="${target.dataset.va}"]`+(target.dataset.n==null?'':`[data-n="${target.dataset.n}"]`));
    if(newTarget){
     newTarget.focus({preventScroll:true});
     const diff=newTarget.getBoundingClientRect().top-dy;
     if(Math.abs(diff)>16) window.scrollBy(0,diff);
    }
   }
 }
 function stop(){ clearInterval(timer);timer=null; }
 function updateFlow(){
   const end=s.at===l.flow.length-1;
   const readout=stage.querySelector('.va-readout');
   const [label,detail,trace]=l.flow[s.at];
   stage.querySelector('.va-title span').textContent=(s.at+1)+' / '+l.flow.length+'　教学示例';
   stage.querySelectorAll('.va-nodes button').forEach((node,j)=>{
     node.classList.toggle('va-past',j<s.at);
     node.setAttribute('aria-pressed',String(j===s.at));
     node.querySelector('i').textContent=j<s.at?'✓':String(j+1);
   });
   readout.querySelector('b').textContent=no(s.at+1)+'　'+label;
   readout.querySelector('p').textContent=detail;
   readout.querySelector('code').textContent=trace;
   const [prev,run,next]=stage.querySelectorAll('.va-controls button');
   prev.disabled=s.at===0;
   prev.dataset.n=s.at-1;
   run.textContent=timer?'暂停':end?'从头播放':'自动播放';
   next.dataset.n=end?0:s.at+1;
   next.textContent=end?'重置':'下一步';
 }
 function finish(){
   s.done=true;s.retry=false;cleanup();counter();
   render(page,course,navigate);
   const title=page.querySelector('.va-victory h2');
   title.tabIndex=-1;title.focus({preventScroll:true});
   page.querySelector('.va-victory').scrollIntoView({block:'center'});
 }
 function handle(e){
   const button=e.target.closest('button[data-va]');
   if(!button||button.disabled)return;
   const {va,n}=button.dataset, k=Number(n);
   const running=!!timer;
   stop();
   switch(va){
    case 'snippet':{
      s.snippet=k;
      const [,,options,right,reason]=l.snippet;
      stage.querySelector('.va-code mark').textContent=options[k];
      stage.querySelectorAll('[data-va="snippet"]').forEach((btn,j)=>btn.setAttribute('aria-pressed',String(j===k)));
      stage.querySelector('.va-code-note').innerHTML=`<div class="va-reply ${k===right?'va-good':''}"><b>${k===right?'✓ 判断正确':'再试试另一种写法'}</b> ${esc(reason)}</div>`;
      return;
    }
    case 'part':s.part=k;break;
    case 'age':s.age=k;break;
    case 'node':
      s.at=k;updateFlow();
      if(button.disabled)stage.querySelector('[data-va="run"]').focus({preventScroll:true});
      return;
    case 'run':
      if(!running){
        if(s.at===l.flow.length-1)s.at=0;
        timer=setInterval(()=>{s.at=Math.min(s.at+1,l.flow.length-1);if(s.at===l.flow.length-1)stop();updateFlow();},2600);
      }
      updateFlow();return;
    case 'framework':s.source=k;break;
    case 'sort':s.mistake=k!==s.sort.length;if(!s.mistake)s.sort.push(k);break;
    case 'resetOrder':s.sort=[];s.mistake=false;break;
    case 'choose':if(s.stage===0)s.lab=k;else s.tests[s.stage-1]=k;break;
    case 'proceed':
      if(s.lab!==l.lab.answer || !s.tests.slice(0,s.stage).every((v,j)=>v===l.quiz[j][2]))return;
      if(s.stage<2||i===5)s.stage++;
      else {finish();return;}
      break;
    case 'branch':{
      const inputs=[...stage.querySelectorAll('input[data-entry]')];
      if(inputs.some(input=>input.value.trim())&&!button.dataset.confirm){
        button.dataset.confirm='true';
        button.textContent='确认清空并换题';
        inputs.forEach(input=>input.addEventListener('input',()=>{
          delete button.dataset.confirm;button.textContent='换一组条件';
        },{once:true}));
        return;
      }
      s.variant=(s.variant||0)+1;break;
    }
    case 'submit': {
      if(s.stage!==3||i!==5)return;
      const [,fields]=graduation(id,s.variant||0);
      let missed=[];
      const inputs=stage.querySelectorAll('input[data-entry]');
      inputs.forEach((input,j)=>{
        const [,expected,hint]=fields[j];
        let text=input.value.normalize('NFKC').trim().toUpperCase();
        if(fields[j][0].includes('%'))text=text.replace(/%$/,'').trim();
        if(typeof expected==='string')text=text.replace(/[ 、,]/g,'');
        const ok=text===String(expected);
        input.setAttribute('aria-invalid',String(!ok));
        if(!ok)missed.push('第 '+(j+1)+' 项 · '+hint);
      });
      if(!missed.length && fields.length===inputs.length){finish();return;}
      stage.querySelector('.va-eval').innerHTML=missed.map(m=>'<p>'+esc(m)+'</p>').join('');
      stage.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    case 'replay':s.options=[];s.retry=true;s.stage=0;s.lab=-1;s.tests=[-1,-1];break;
    default:return;
   }
   paint(button);
   if(va==='choose')stage.querySelector('[data-va="proceed"]')?.focus({preventScroll:true});
   if(va==='proceed'||va==='replay'||va==='branch'){
     const title=stage.querySelector('h2');
     title.tabIndex=-1;title.focus({preventScroll:true});
     title.scrollIntoView({block:'start'});
   }
 }
 paint();
 stage.addEventListener('click',handle);
 cleanup=()=>{stop();stage.removeEventListener('click',handle);};
}
window.MikoAcademy={
 dock,render,counter,leave:()=>cleanup(),
 journal:()=>`<a class="va-log" href="#dock">${name} · 主线 ${score()}/6　查看本页航程 ›</a>`,
 parse:key=>{const parts=/^course\/([1-6])(?:\/(learn|flow|practice|check))?$/.exec(key);return parts?[Number(parts[1])-1,paths.indexOf(parts[2]||'learn')]:null;}
};
})();
