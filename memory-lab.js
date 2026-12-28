(function memoryLab(){

'use strict';
const node=document.getElementById('course-data');
if(!node)return;
const {id,atlas,sources}=JSON.parse(node.textContent);
if(id!=='memory')return;
const chapters=[
 ['memory','失忆实验','Agent Memory','为什么它又问了一遍？','Michi 已经说过周报用什么语言。Koko 换了个会话接手，能接着写吗？'],
 ['architecture','全景架构','System architecture','一条记忆怎样穿过两次会话？','读图先看最上面的智能体循环。选一条路径走一遍，或点任何组件查看它接收什么、交付什么，以及缺了它会怎样。'],
 ['types','记忆类型','Memory taxonomy','同一件事，可以有几种记法？','“上周用过英文”“默认用中文”“先查当周例外”都跟周报有关。把它们交给同一条搜索结果排序，最像的那句话就可能赢错。'],
 ['retrieve','读写实验','Write & retrieve','最相似的记录，为什么不能用？','两条记录讲的是同一份周报。试着调换查询日期、观察时间和筛选条件，找出哪些记录该出现在模型眼前。'],
 ['dream','夜间整理','Nightly Dreaming','已经记住了，为什么还要整理？','写周报时来不及逐页核对历史。等到空闲，后台可以回看证据、合并重复项、重建索引。今晚，轮到你审核 Koko 的整理结果。'],
 ['evolve','策略改进','Learning from feedback','怎么让它下次少犯一次错？','上次选错语言，用户改回了中文。记下这次纠正仍然不够。试着把错误归因写成一条可测试的操作规则。'],
 ['research','研究档案','Research notebook','哪些设计经得起对照实验？','沿时间线找出每项设计要解决的难题，再切换实验设置，看看什么条件下收益会消失。'],
 ['challenge','独立挑战','Transfer test','换个任务，你能设计记忆吗？','这次没有周报。请帮 Michi 和 Koko 为跨岛送货助手设计一套记忆规则。每道题都要面对一个具体的失误。']
];
const initial=()=>({mode:0,route:1,step:0,inspect:-1,kind:4,axis:1,store:1,day:2,known:1,guard:1,top:1,write:0,phase:0,gap:0,merge:-1,system:0,policy:0,live:0,report:false,era:6,study:0,trial:0,item:0,answer:-1,passed:0});
const s=initial();
const n2=n=>String(n).padStart(2,'0');
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const url=(j,i=0)=>'#course/'+(i+1)+'/'+chapters[j][0];
const btn=(key,n,label,on,cls='',disabled=false)=>`<button type="button" data-ml="${key}" data-k="${n}" class="${cls}"${on==null?'':` aria-pressed="${on}"`}${disabled?' disabled':''}>${label}</button>`;
const choice=(key,items,label)=>`<div class="ml-choices" role="group" aria-label="${label}">${items.map((x,j)=>btn(key,j,x,j===s[key])).join('')}</div>`;
const source=(...keys)=>`<div class="ml-refs"><span>原始资料</span>${keys.map(k=>{const [title,link]=extra[k]||sources[k];return `<a href="${esc(link)}">${esc(title)} ↗</a>`}).join('')}</div>`;
const note=(title,body,cl='')=>`<div class="ml-note ${cl}"><strong>${title}</strong><p>${body}</p></div>`;
const onward=(j,label)=>`<a href="${url(j)}" class="ml-action">${label} <span>→</span></a>`;
const title=(a,b)=>`<h2>${a}</h2>${b?`<p>${b}</p>`:''}`;
const guide=(voice,words)=>`<div class="ml-guide"><div role="img" aria-label="Michi 和 Koko"></div><p><b>${voice}</b>　${words}</p></div>`;
const trail=items=>`<div class="ml-trail">${items.map(([h,b])=>`<div><strong>${h}</strong><span>${b}</span></div>`).join('')}</div>`;
const detail=(h,b)=>`<details class="ml-detail"><summary>${h}</summary>${b}</details>`;
function intro(){
 const [label,context,reply,why,tag]=[
 ['没有跨会话记忆','只有本次请求','“这份周报要用哪种语言？”','S3 没有带入 S1 和 S2。模型可以写周报，却没有证据知道偏好。这里让助手追问，直接猜中也无法证明它记住了。','缺少依据'],
 ['只存最后一次语言','最新记录　lang = en','“Here is the weekly update…”','存储时丢掉了“只限本周”。2 月 9 日召回的英文离现在最近，却把一次例外当成了默认值。','误用例外'],
 ['区分默认值和例外','A 项目　默认中文 · 英文已到期','“本周进展如下……”','先检查项目和日期。英文只在 2 月 2 日至 8 日有效，2 月 9 日沿用默认中文。若用户问上周为什么写英文，仍可回查那次来宾访问。','正确沿用']
 ][s.mode];
 return `<section class="ml-intro">
 <div class="ml-scenes">${[
 ['02.02','S1 · 周一','“A 项目的周报，今后默认用中文。”','确定偏好'],
 ['02.05','S2 · 周四','“这周有海外来宾，只限这周用英文。”','临时例外'],
 ['02.09','S3 · 下周一','“照惯例，起草 A 项目的周报。”','新会话']
 ].map(([date,sub,line,h],i)=>`<div><small>${date}　${sub}</small><b>${h}</b><p>${line}</p>${i<2?`<em>${['未带入','只留英文','保留范围'][i===0&&s.mode===1?0:s.mode]}</em>`:''}</div>`).join('')}</div>
 <div class="ml-paper"><div class="ml-between"><strong>同一句请求，换一种记法</strong><small>教学模拟 · 2026 年 2 月</small></div>
 ${choice('mode',['关闭记忆','只记最近','保留适用范围'],'记忆策略')}
 <div aria-live="polite">${trail([['① 交给模型',context],['② Koko 的回答',reply],['③ 核对结果',tag]])}
 ${note(label,why,s.mode===2?'good':'warn')}</div></div></section>
 ${guide('Michi','如果我问的是“上周为什么用英文”，你还会把那条过期的记录丢掉吗？')}
 ${title('从一次调用开始','Agent Memory（智能体记忆）是一套让过去的经历影响后续决策的机制。系统要决定留下什么、何时取回、交给模型多少，以及何时更正。')}
 <div class="ml-split">${note('同一会话 · 接着做','助手查了日历，还没写完周报。程序把工具结果和草稿装进下一轮请求，模型就能继续。消息太长时，系统还得挑选或压缩。')}${note('换个会话 · 带什么走','草稿进度留在原线程，项目的语言偏好可以另存。新线程按授权取回这条偏好，再放进本轮上下文。只把它写进库里，模型仍然看不见。')}</div>
 ${title('全景图 · 三层系统怎样接在一起？','绿色是当前任务，琥珀色是可跨会话使用的记录，紫色是可以延后执行的整理工作。图中是可组合的参考设计。')}
 ${architecture(true)}${lens()}${source('s5','s4','memKinds','anatomy')}`;
}


const payload=[
 ['session=S3 · project=A','messages=[request]','missing=report.language','ask("请确认周报语言")'],
 ['S3 · 02/09 · weekly_report','scope=(user, A)','candidates=[E39, E12]','use=E12 · expired=E39','context=[request, E12:zh]','call #7 → calendar.read','range=this_week · allowed','result #7 · guests=[]','append(result #7)','draft.lang=zh · guests=[]','status=ready_for_review','record(S3, draft_created)','write=skip · no_new_rule'],
 ['S2 · 02/05 · exception','scope=A · lang=en · this_week','intent=temporary_override','confirm("仅本周有效")','event=E39 · source=user','valid=[02/02, 02/09)','E12:zh + E39:en','index[A] ← [E12, E39]'],
 ['sources=[E12, E39, E40]','snapshot=v1 + delta','E40 → E39 · duplicate','v2 · E39.until=02/09','checks=[date, scope] · pass','active_version=v2','index[A] → v2'],
 ['S4 · 02/10 · lang=ja','project=A · from=02/10','intent=change_default','confirm("从今天起")','event=E51 · source=user','close(E12, 02/10)','E51:ja · from=02/10','default[A] → E51']
];

// The coordinates are shared by the SVG and native buttons. The compact view keeps
// the same topology, replacing secondary node captions with the detail panel.
const components=[
 ['用户请求','Request','这一轮要做什么？','把任务、会话标识与可信的登录身份交给运行程序。当前请求与历史证据分开，防止把过去的愿望误读成今天的命令。','S3 · 2 月 9 日','起草 A 周报','检索时会把其他任务也当成本次目标。'],
 ['上下文','Context','模型这一刻看见什么？','按预算组合指令、当前消息、获准使用的资料与工具回执。每次调用都重新组装。多余的旧记录会挤走新证据。','S3 + 相关记录','本轮模型输入','数据库里的内容无法自行进入模型。'],
 ['模型决策','LLM','还缺哪条证据？','根据输入判断直接回答、请求工具或向用户澄清。工具请求交给外层程序校验并执行。','指令与可见证据','调用请求或草稿','固定模板无法处理随任务变化的条件。'],
 ['答复核对','Verify','能据此交稿吗？','应用核对项目、语言、日期和来源。证据不足就保留草稿并追问。用户的更正可以成为下一条事件。','候选周报 + 依据','草稿或澄清问题','找对记录也可能用错语言。'],
 ['范围校验','Scope','允许查哪些记录？','程序用身份、项目成员关系和访问策略限定集合，再在集合内搜索。相似度高不等于有权限。','已验证的用户 + A','获准访问的范围','同名周报可能串到其他用户或项目。'],
 ['筛选重排','Rerank','哪一条现在有用？','区分执行当前请求和回顾历史。执行时过滤失效规则，按明确程度和相关性排序，带着来源选择预算内的片段。','候选、日期、意图','少量有效证据','最新的英文例外会压过默认中文。'],
 ['工具回执','Observation','外部世界刚才发生了什么？','核对调用编号、时间和实际状态，把可用结果交回下一轮。超时只能证明没拿到结果。','calendar #7','本周例会，无外宾','模型可能把打算查的事当成查过了。'],
 ['工具执行','Tool call','哪些信息必须现查？','运行程序校验输入和授权后读取当前日历。旧记忆不能替代会变化的实时业务数据。','获准的只读请求','日历查询回执','上周的来宾安排可能被当成本周事实。'],
 ['检索索引','Index','上千条记录怎样找到几条？','按项目和记录 ID 直接取值，或对经历做关键词、向量检索。命中索引后回查原文、版本和有效期。','范围 + 任务查询','候选记录 ID','每轮都要翻阅完整历史。小型偏好表可直接查键。'],
 ['记忆条目','Memory store','哪些东西能留到下次？','保留事实、经历和流程的不同字段。给每项标记来源、适用范围、版本和时间。可以共用一个库。','经检查的候选变更','默认值、例外与步骤','新会话缺少可直接复用的结构化依据。'],
 ['写入判断','Write gate','一句话值得长期保存吗？','检查是否允许记录、是否有复用价值、是否明确。与已有条目比对，选择追加、替换、保留例外或跳过。','“只限这周用英文”','新增有期限的例外','随口一说就可能覆盖长期约定。'],
 ['事件记录','Event log','这条结论从哪来？','只保留允许记录的消息、调用结果与反馈，附上事件编号。原始记录也有访问和保留期限。','会话与操作结果','E12、E39、反馈','一旦笔记写错，很难追溯当时的原话。'],
 ['整理快照','Snapshot','哪些变化还没处理？','依据上次成功处理的位置，读取授权范围内的新事件与旧版记录。对中途漏读的来源留下待补区间。','事件增量 + 旧版本','可重放的输入集','容易重复处理或漏掉一段变化。'],
 ['证据核对','Reconcile','重复还是更正？','对照时间、主体和来源区分独立证据与同一消息的转述。冲突无法消解时保留两项并请求确认。','旧条目 + E12、E39','保留默认，另记例外','重复转发可能被误算成多次独立确认。'],
 ['候选版本','Candidate','整理会改动什么？','生成可比较的新笔记、主题链接和索引草案。先展示新增、修改和撤下的差异，线上读取继续使用旧版本。','核对结果 + 来源','候选库 v2','直接覆写会让一次错误整理立刻影响回答。'],
 ['验证发布','Review','如何避免越改越差？','用未参与提炼的历史切片和新场景做回放。检查范围、时效和拒答。通过后切换读取版本并保留合规的回退方式。','v1、v2 与验证集','采用 v2 或维持 v1','只看写入成功，无法知道下次是否用对。']
];
const paths=[
 ['没有记忆',[[0,'新的 S3 只带来“照惯例写周报”。'],[1,'没有回填历史，输入里没有语言偏好。'],[2,'模型能生成两种语言，无法判断哪一种是惯例。'],[3,'先问用户。系统没有把不确定的猜测当成事实。']]],
 ['在线读写',[[0,'2 月 9 日，用户重新打开对话。'],[4,'锁定当前用户、A 项目和周报任务。'],[8,'按项目查语言偏好，找到默认和临时两条。'],[5,'E39 在 8 日结束，选择 E12 的默认中文。'],[1,'只把有效规则及来源加入当前上下文。'],[2,'已有偏好。还要查实时日程，决定是否附来宾名单。'],[7,'程序检查日历读取权限，执行查询 #7。'],[6,'#7 返回本周例会，无外宾。'],[1,'回执进入新一轮上下文，原有偏好仍在。'],[2,'根据有效偏好和日历结果，生成中文稿。'],[3,'验证语言与项目，交给用户预览。'],[11,'保留获准的事件和草稿结果。'],[10,'这次只是按惯例起草，没有新的持久偏好。跳过写入。']]],
 ['写入例外',[[0,'回到 2 月 5 日。用户说“只限这周用英文”。'],[1,'组装当次请求和当前项目。'],[2,'识别这是带时限的要求。'],[3,'向用户明确本周英文、以后沿用默认。'],[11,'记录 E39 的原文、日期和项目。'],[10,'提取适用期 2 月 2 日至 8 日，拒绝永久覆盖。'],[9,'保留 E12 默认中文，并追加 E39 例外。'],[8,'为 A 项目新增例外索引，关联 E39。']]],
 ['夜间整理',[[11,'收到两份转发的 E39 和一条旧偏好。'],[12,'取出上次处理之后的变化以及 v1。'],[13,'根据事件来源合并同一条转发，核对“只限本周”。'],[14,'生成 v2，修复失效日期，保留 E12。'],[15,'回放边界日期和另一个项目，验证后采用候选版本。'],[9,'新版本成为可读条目，保留可追溯的来源。'],[8,'更新当前索引。下次查询可取回正确版本。']]],
 ['用户纠正',[[0,'2 月 10 日，用户明确说“从今天起，A 项目默认改用日文”。'],[1,'当前请求含有生效日和项目。'],[2,'识别永久更正，区别于一次临时例外。'],[3,'确认从 10 日起生效。'],[11,'记录新来源 E51。'],[10,'结束旧默认的有效区间，保留可查询的历史。'],[9,'新条目日文从 10 日起生效。'],[8,'更新默认值指针。9 日的历史答案仍是中文。']]]
];
// Edges are directional messages. Shared evidence paths use the outer gutters.
const edges=[
 [0,1,'M171 92H219'],[0,4,'M100 125V166'],[1,2,'M361 92H409'],[2,3,'M551 92H599'],
 [4,8,'M100 232V320'],[8,5,'M171 353H192Q200 353 200 345V207Q200 199 208 199H219'],
 [5,1,'M290 166V125'],[2,7,'M480 125V138Q480 145 488 145H662Q670 145 670 153V166'],
 [7,6,'M599 199H551'],[6,1,'M409 199H393Q385 199 385 191V153Q385 145 377 145H298Q290 145 290 137V125'],
 [3,11,'M741 92H751Q757 92 757 99V346Q757 353 750 353H741'],
 [11,10,'M599 353H551'],[10,9,'M409 353H361'],[9,8,'M219 366H171'],
 [11,12,'M670 386V401Q670 408 662 408H108Q100 408 100 416V477'],
 [12,13,'M171 510H219'],[13,14,'M361 510H409'],[14,15,'M551 510H599'],
 [15,9,'M670 477V456Q670 449 662 449H298Q290 449 290 441V386']
];
const icons=[
 'M4 4h16v12H9l-5 4zM8 8h8M8 12h4','M4 5h16v14H4zM4 9h16M9 9v10','M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z','M4 4h16v16H4zM7 12l3 3 7-7',
 'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM9 11l2 2 4-4','M3 5h18M6 11h12M9 17h6','M4 5v10h15M14 10l5 5-5 5','M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18',
 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6','M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
 'M3 4h18l-7 9v6l-4 2v-8z','M5 2h10l4 4v16H5zM9 10h6M9 15h6','M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11z','M3 7h17l-4-4M21 17H4l4 4',
 'M12 3L2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5','M19 6a9 9 0 1 0 2 5M8 11l4 4 9-11'
];
function architecture(inline=false){
 const r=inline?1:s.route,[name,steps]=paths[r],step=inline?0:s.step;
 const [current,event]=steps[step],node=s.inspect<0?current:s.inspect;
 const [zh,en,q,desc,inp,out,miss]=components[node];
 const edge=([a,b,d])=>{
  const focus=s.inspect>=0?(a===node||b===node):step>0&&steps[step-1][0]===a&&b===current;
  const part=steps.some(([item],j)=>j&&steps[j-1][0]===a&&item===b);
  const color=focus?'#bd492a':part?'#346f68':'#b4b8b3';
  return `<path d="${d}" class="${focus?'ml-signal':''}" stroke="${color}" stroke-width="${focus?3:part?2:1.45}" marker-end="url(#ml-${focus?'fire':part?'on':'off'})"/>`;
 };
 return `${inline?'':choice('route',paths.map(x=>x[0]),'跟随一条执行路径')}
 <div class="ml-machine">
 <div class="ml-board"><div class="ml-map">
 ${[[0,44,'A　在线请求','Agent loop'],[45,25,'B　长期记忆','Durable memory'],[72,28,'C　后台整理','Consolidation']].map(([y,h,cn,en],i)=>`<div class="ml-zone z${i}" style="top:${y}%;height:${h}%"><span>${cn}　${en}</span></div>`).join('')}
 <svg class="ml-wires" viewBox="0 0 770 570" preserveAspectRatio="none" aria-hidden="true" fill="none"><defs>${[['fire','#bd492a'],['on','#346f68'],['off','#b4b8b3']].map(([key,c])=>`<marker id="ml-${key}" markerWidth="9" markerHeight="9" refX="8" refY="4.5" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L9 4.5 0 9Z" fill="${c}"/></marker>`).join('')}</defs>${edges.map(edge).join('')}</svg>
 ${components.map(([zh,en],i)=>`<button class="ml-node z${i<8?0:i<12?1:2} ${steps.some(([n])=>n===i)?'onpath':''}" data-ml="component" data-k="${i}" style="left:${(100+i%4*190)*100/770}%;top:${[92,199,353,510][i>>2]*100/570}%" aria-pressed="${node===i}" aria-label="${zh} ${en}"><b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[i]}"/></svg>${zh}</b><small>${en}</small></button>`).join('')}
 </div></div>
 <div class="ml-inspect">
 ${inline?onward(1,'逐步运行整张图'):`<div class="ml-controls">${btn('back',0,'上一步',null,'',!step&&s.inspect<0)}${btn('play',0,s.inspect>=0?'回到流程':s.auto?'暂停':'播放',null,'ml-dark')}${btn('next',0,step===steps.length-1?'重播':'下一步')}</div>`}
 <div aria-live="polite"><div class="ml-caption">${s.inspect>=0?'组件拆解':name+'　'+n2(step+1)+' / '+n2(steps.length)}</div>
 <h3>${zh} <small>${en}</small></h3>
 ${s.inspect>=0?`<p><b>${q}</b></p><p>${desc}</p>${trail([['示例输入',inp],['示例输出',out]])}${note('少了它',miss,'warn')}`:
 `<p class="ml-current">${event}</p><div class="ml-payload"><small>本步数据 · 教学样例</small><code>${esc(payload[r][step])}</code></div><p><b>${q}</b> ${desc}</p>${btn('component',node,'查看输入、输出与缺失后果 →',null,'ml-text')}`}</div></div></div>
 ${inline?'':`<div class="ml-ticks" aria-label="跳至某一步">${steps.map(([n],j)=>btn('seek',j,`${n2(j+1)} ${components[n][0]}`,step===j&&s.inspect<0)).join('')}</div>`}`;
}
function structure(){
 return architecture()+lens()+guide('Koko','先选“写入例外”，再选“在线读写”。一次写入能影响下次模型调用，靠的是读回和组装上下文这两步。')+
 title('这张图里有三个时钟')+
 trail([['毫秒至秒 · 在线循环','每次调用都要组装上下文，工具返回后可能再来一轮。'],['一次事件 · 写入','先记录获准的证据。写入可以同步完成，也可以排队，未完成时读取可能还是旧版。'],['空闲时段 · 整理','集中核对多条记录，适合费时工作。当场更正和撤销访问应即时生效。']])+
 note('怎么读箭头','箭头表示数据和控制的方向。绿色标出所选路径，橙色显示当前传递。组件模式显示相邻连线。图中省略了每一步都要执行的身份、权限与审计检查。演示使用合成数据，时长仅示意。')+
 detail('想把这张图实现成一个循环？',`<pre>scope = authorize(user, project)
state = resume(thread)
while budget.remaining():
    hits = recall(scope, intent, effective_at)
    ctx = pack(instructions, state, hits)
    action = model(ctx)
    if action.is_final:
        return verify_or_ask(action, hits)
    state.append(run_if_allowed(action))
    checkpoint(thread, state)
return ask_for_help()</pre><p>这是在线读取的教学伪代码。应用在获得授权后另行记录事件并处理写入，后台任务按需生成候选版本。循环必须有预算和退出条件。</p>`)+
 source('anatomy','coala','s4','s16','anctx','ggen');
}

function lens(){
 const [root,subs,text] = [
  ['短期工作状态　/　Working state',[['会话 S3','当前任务边界'],['检查点 #8','尚未校对的草稿'],['上下文','精选片段送入本轮']],'工作状态可以落到持久存储。它服务当前线程，恢复后只挑必要部分送给模型。'],
  ['长期条目　/　Long-term memory',[['语义 · Semantic','默认使用中文'],['情景 · Episodic','来宾访问时用了英文'],['程序 · Procedural','先查本周有无例外']],'三种记录可以共存。做决定时用事实和流程，追问原因时回看事件。'],
  ['后台任务　/　Dreaming',[['纠正笔记','核对“仅本周”'],['合并事件','转发只计作一份证据'],['调整预载','带入规则与来源指针']],'这些是给后续会话使用的候选变化。证据不充分就保留缺口，避免继续放大误会。']
 ][s.store];
 return `<div class="ml-lens">
 ${choice('store',['A · 在线状态','B · 记忆条目','C · 后台整理'],'展开一个子系统')}
 <div class="ml-fork"><b>${root}</b><div>${subs.map(([a,b])=>`<div><strong>${a}</strong><span>${b}</span></div>`).join('')}</div></div><p>${text}</p></div>`;
}


const cross=[
 ['模型能否读到？','请写本周周报','注入的 E12','本轮调用后重新组装','每次都塞入原始对话，长文档会挤走任务条件。'],
 ['任务归属哪个线程？','thread = S3','3 次工具往返','结束后可按策略恢复','靠会话编号只能找到这个线程，无法自动知道其他会话里的偏好。'],
 ['怎样接着做？','草稿完成 · 尚未校对','checkpoint #8','恢复 S3 时接续','若在 S4 也套用这份草稿，可能重复提交旧任务。'],
 ['怎样跨会话复用？','user + project A','授权、时间、来源','新会话按需读取','只存档不读取，下一次请求依然会失忆。'],
 ['这条事实现在有效吗？','A 默认中文','依据 E12','更正时写入新版本','把最近一次用英文写成永久偏好，会丢失例外条件。'],
 ['那次为什么不同？','2 月 5 日 · 来宾到访','E39 → 英文稿','过期后仍能回顾','如果只存“英文”两个字，就无法回答当时为什么用了英文。'],
 ['下次怎么判断？','先查当次要求','再验项目与有效期','最后用默认或追问','把任务结果记作通用操作步骤，换到别的项目就会错。']
];
function taxonomy(){
 const k=s.kind,[cn,en,question,info,write,read]=atlas.kinds[k].map(line=>line.replaceAll('S8','S2').replaceAll('S9','S3').replaceAll('上周二 A 项目收到英文邀请','上周四 A 项目收到英文邀请'));
 const [ask,a,b,c,err]=cross[k];
 return `<div class="ml-tax">
 <div class="ml-branches">${[['可见范围与生命周期','哪些材料能进入这一次请求？',[0,1,2,3]],['保存的内容','我需要事实、经历，还是做法？',[4,5,6]]].map(([name,question,ids])=>`<section><h3>${name}</h3><p>${question}</p>${ids.map(j=>btn('kind',j,`<b>${atlas.kinds[j][0]}</b><small>${atlas.kinds[j][1]}</small>`,j===k)).join('')}</section>`).join('')}</div>
 <div class="ml-paper" aria-live="polite"><div class="ml-caption">${en}</div><h2>${cn} · ${question}</h2><p>${info}</p>
 ${trail([['内容',a],['线索',b],['使用',c]])}
 <dl class="ml-dl"><dt>写入</dt><dd>${write}</dd><dt>使用</dt><dd>${read}</dd></dl>${note(ask,err,'warn')}</div></div>
 ${title('同一条情景，可以同时拥有多个标签','假设你授权保留 2 月 5 日的来宾记录。把它放到三个时刻，观察“在哪里”和“记了什么”如何各自变化。')}
 ${choice('axis',['写完当次草稿','打开新会话','追问上周原因'],'情景所处阶段')}
 <div class="ml-matrix" aria-live="polite">${[['记录身份','E39 · 来宾访问'],['内容类型','情景记忆'],['当前线程',['S2','S3','S3'][s.axis]],['长期存储','已归档'],['本轮上下文',['可见','未取回','再次可见'][s.axis]]].map(([a,b])=>`<div><small>${a}</small><strong>${b}</strong></div>`).join('')}</div>
 ${note('情景会过期吗？','已经发生的事仍然可以作为历史证据。到期的是“本周用英文”作为操作指令的效力。情景记忆、语义记忆和程序性记忆描述信息的作用，工程上可以共用一个存储。','good')}
 ${title('三种记法是怎样出现的？')}
 ${trail([['1972 · Tulving','区分亲历的事件与一般知识。回想那次来宾到访，和知道项目偏好，回答的是两种问题。'],['1980 · Cohen 与 Squire','镜像阅读实验说明学会一种技能与回想学习过程可以分离。后来常用“程序性”描述做事的方法。'],['2023 · CoALA','把这些区分带到语言智能体，讨论工作记忆、长期记忆以及检索、学习和行动如何连接。']])}
 <p>这里借用认知科学的分类帮助设计软件。模型的权重、程序代码、技能说明都可能影响操作步骤，本课只修改可审阅的外部记录。</p>
 <a class="ml-text" href="#course/1/records">继续拆解原始记录、笔记和预载上下文的五层关系 →</a>
 ${source('tulving','skill','coala','memKinds','s4')}`;
}
const writes=[
 ['默认偏好','“以后 A 项目周报默认中文。”','新增事实','E12 · default = zh · from 02/02','直接且明确的长期要求。先取得存储许可，限定用户和项目，保留原话的来源。'],
 ['临时例外','“只限这周，给海外来宾用英文。”','保留两条','E39 · override = en · [02/02, 02/09)','把“这周”按项目时区展开成左闭右开的日期区间。2 月 9 日零点起不再应用这条例外。'],
 ['日常闲聊','“嗯，这次还不错。”','跳过偏好写入','no change','夸奖这一次的结果，不足以证明用户想切换所有周报的语言。'],
 ['长期更正','“从 2 月 10 日起，A 项目改用日文。”','用新版本接续','E51 · default = ja · from 02/10','将旧默认值的终点设为 10 日，保留合规的历史版本。遇到同等权威且冲突的指示先追问。'],
 ['撤销与删除','“忘掉我对周报语言的偏好。”','撤出可用集合','revoke → delete → verify','先阻止继续使用，再沿来源检查笔记、索引、摘要、缓存和修订记录。确认删除范围、保留政策和再提取风险。过期的历史可回查，主动删除要另行处理。']
];
const records=[
 ['B09','B 项目 · 日文','始终','其他范围',0,0,0],
 ['E39','A · 来宾例外，英文','02.02 – 02.08','02.05',.97,5,8],
 ['E12','A · 默认中文','02.02 起','02.02',.81,2,Infinity]
];
function recall(){
 const day=[4,6,9][s.day],known=[4,9][s.known],budget=s.top+1;
 let chosen=[],outcome=[];
 for(const [id,text,range,created,score,start,end] of records){
  let cause;
  if(!start)cause='项目不符';
  else if(start>known)cause='当时未知';
  else if(s.guard&&day>end)cause='已过期';
  else if(chosen.length>=budget)cause='超出预算';
  else {chosen.push(id);cause='取回 '+chosen.length}
  outcome.push([id,text,range,created,score,cause]);
 }
 const english=chosen[0]==='E39',right=english===(known>=5&&day<=8);
 const [name,line,op,code,why]=writes[s.write];
 return `<div class="ml-paper">
 <h2>先做写入判断 · Write path</h2><p>切换用户说法，看它会生成什么样的记录。下方检索实验固定使用前两条，互不改写。</p>
 ${choice('write',writes.map(x=>x[0]),'写入事件')}
 ${trail([['证据',line],['操作',op],['变更',code]])}<p>${why}</p></div>
 ${title('再看读取 · 2 月 4 日该用哪种语言？','用户在 5 日才告诉助手，“这周”都用英文。要还原 4 日当时能做的判断，还是用今天掌握的材料回看 4 日？')}
 <div class="ml-paper">
 <div class="ml-row"><strong>① 任务发生日 <small>Valid time</small></strong>${choice('day',['02.04','02.06','02.09'],'任务发生日')}</div>
 <div class="ml-row"><strong>② 用哪天已知的证据 <small>As of</small></strong>${choice('known',['截至 02.04','截至 02.09'],'观察时间')}</div>
 <div class="ml-row"><strong>③ 选取策略 <small>Filter</small></strong>${choice('guard',['只按相似度','先查有效期'],'有效期策略')}</div>
 <div class="ml-row"><strong>④ 片段预算 <small>Top K</small></strong>${choice('top',['取 1 条','取 2 条'],'检索条数')}</div>
 <div class="ml-table" aria-live="polite">
 <div class="ml-rec"><b>范围与证据</b><b>适用日</b><b>获知日</b><b>相似度</b><b>处理</b></div>
 ${outcome.map(([key,txt,range,created,sim,why])=>`<div class="ml-rec ${chosen.includes(key)?'hit':''}"><span><b>${key}</b> ${txt}</span><span>${range}</span><span>${created}</span><span>${sim||'—'}</span><b>${why}</b></div>`).join('')}</div>
 ${note(`${chosen.join(' + ')} → ${english?'英文':'中文'}　${right?'✓ 有依据':'× 用错例外'}`,!right?'2 月 9 日已经不适用英文。多取一条虽然也能找到默认值，演示中的读取器仍照第一条执行。试试“先查有效期”。':known===4?'当时助手还没有收到 E39。即使目标日处于例外区间，用 4 日掌握的材料也只能按默认处理。':day===4?'5 日得知例外适用于整周。事后复盘时，4 日也在适用期内。换成“截至 02.04”再看。':day===6?'默认中文仍有效，本周例外更具体，执行英文。示例中它的匹配分也恰好更高。':'失效的例外不影响新周报。若问上周发生了什么，应按事件时间查历史。',right?'good':'warn')}
 <p class="ml-fine">教学数据。B 项目只显示为合成的拦截示意，实际检索在授权的 A 范围内进行。相似度为示意值，示例读取器采用排首的记录。生产系统还应显式处理本次指令、例外、默认值之间的优先关系。</p></div>
 ${guide('Michi','把任务日固定在 4 日，只切换“已知的证据”。同一条记录有两个时钟，一个是它什么时候生效，一个是你什么时候才知道。')}
 ${detail('工程细节 · 检索、过期与删除',`<p>Google Memory Bank 的 RetrieveMemories 要求查询范围与记录范围精确匹配。用户范围和“用户＋项目”范围不同。如果业务允许跨层查找，应用需分别授权并明确合并顺序。</p><p>双时间设计还可以记录旧版本何时被系统替换，这样才能还原某日助手当时掌握的版本。此处只演示首次得知和有效区间。</p><p>启用 Google Memory Bank 修订功能时，删除当前记忆后，历史修订可能仍按独立期限保留。删除动作需要逐项检查产品语义。</p>`)}
 ${source('ggen','scope','time','revisions','s26')}`;
}


const nightSteps=[
 ['增量读取','Read','本周的消息累计了很多条。逐条塞进下一次对话，既占预算，也会把重复转发当成新的证据。','依据上次成功读到的位置，取回本次允许读取的新事件。旧版本继续服务。','读取 E12、E39 和 E40。E40 是 E39 的转发。','无法取到 E39 的原文。记录来源缺口，E40 只能证明存在一条转发。'],
 ['核对来源','Ground','一份材料被转发两次，看起来像两次确认。','沿来源编号回查原文。比较对象、日期、说话者和优先级。没有权威原文时，不猜测原意。','E39 写明“只限这周”。E40 没有提供第二份独立依据。','E40 只说“英文版”，不知道是本次还是长期。撤下无证据的覆盖项。'],
 ['解决冲突','Reconcile','旧笔记把“上一次写了英文”误记为“偏好英文”。','保留默认与例外两条记录，显式标出时间。直接冲突且缺少证据时，请求用户核实。','从 E12 恢复中文默认。E39 的结束边界是 9 日零点。','E12 支持中文默认。英文的性质仍不确定，标为待核对，不能补写一个结束日。'],
 ['重建索引','Reindex','即使改对了笔记，旧的预载摘要仍可能在每次调用里偷偷带入英文。','从候选条目生成主题页和索引。将高频且已验证的规则放进小型预载区，保留回到来源的指针。','预载“先查当周要求”。索引可以同时找到 E12 和 E39。','索引保留 E12 和缺口标记。拒绝预载未经核实的英文偏好。'],
 ['回放检查','Replay','修复一个错误的同时，可能又把历史抹掉。','对照新旧版本问两道不同的问题。一次核对现在该怎么做，一次核对过去为什么这么做。','2 月 9 日按默认写中文。问上周为什么写英文时，可引用 E39。','无法回答上周切换的原因。标明缺少来源，建议补读或澄清。'],
 ['发布或暂缓','Review','若直接覆盖旧库，错误整理就会影响下一轮。','检查候选差异，决定采用、拒绝或只发布已验证的修改。保留必要的审计记录，下次避免跳过漏读区间。','证据齐全，可考虑启用 v2。下一轮读取版本指针。','候选中有未经核实的冲突，等待补充证据。暂停使用旧版存疑条目。']
];
function dream(){
 const p=s.phase,g=s.gap,[zh,en,problem,method,ok,blocked]=nightSteps[p];
 const [brand,product,input,compute,out,body,limit,...refs]=atlas.systems[s.system];
 const decisions=g?['覆盖为永久英文','凭转发补写日期','隔离存疑条目，补读原文']:['把英文升为默认','采用有限期的例外','删掉全部英文经历'];
 return `${note('先决定要不要运行','Dreaming 是利用当前对话之外的时间，重新查看历史并改善后续可用的记忆。简单偏好可以当场更新。反复出现冲突、来源分散或索引过时，才值得再花一次计算成本。夜间只是可选的调度时间。')}
 <div class="ml-night"><div class="ml-between"><strong>02.08　23:00　/　夜间值班</strong><small>参考设计 · 非实际服务</small></div>
 ${choice('gap',['原文完整','原文缺失'],'证据条件')}
 <div class="ml-nchain">${nightSteps.map(([cn,en],j)=>btn('phase',j,`<small>${n2(j+1)} · ${en}</small><b>${cn}</b>`,p===j,j<p?'past':'')).join('')}</div>
 <div class="ml-dream-split" aria-live="polite"><div>
 <div class="ml-caption">${n2(p+1)} / 06　${en}</div><h3>${zh}</h3><p>${problem}</p><p>${method}</p>
 <div class="ml-controls">${btn('phase',p-1,'上一步',null,'',p===0)}${btn('phase',p===5?0:p+1,p===5?'再走一遍':'下一步 →',null,'ml-dark')}</div></div>
 <div class="ml-diff"><small>v1　正在使用的旧笔记</small><div>“A 周报默认英文” <em>来源不足</em></div>
 <small>${p<2?'核对中':'v2　候选变化'} · 仅供审核</small>
 ${p<2?`<div>取证　E12 ✓　E39 ${g?'?':'✓'}　E40 ↩</div>`:`<div class="cut">− 英文永久有效</div><div class="add">+ 默认中文 ← E12</div><div class="${g?'hold':'add'}">${g?'? 例外待核实':'＋ 本周英文 ← E39'}</div>`}<p>${g?blocked:ok}</p></div></div></div>
 ${p<5?`<p class="ml-fine">点任一步可以跳转。到最后一步，亲自决定哪些修改能交给下次会话。</p>`:`<div class="ml-paper"><h3>你会批准哪种处理？</h3>${choice('merge',decisions,'审核决定')}${s.merge<0?'':s.merge===(g?2:1)?note('✓ 审核通过',g?'信息不完整时，把问题留在待核对清单里。即使有旧笔记，也不能继续把它当作可信证据。':'候选版本保留了过期事件，停用了过期指令。下次既能正确写新稿，也能回答历史问题。','good'):note('再查一次依据',g?'转发中缺少适用范围，凭它无法确定永久偏好或结束时间。':'核对 E12 和 E39。需要同时解释本周和下周的行为。','warn')}</div>`}
 ${title('同叫 Dreaming，谁在改什么？','切换标签，比较触发条件、读取内容和最终产物。上面的教学实验组合了几种设计。')}
 ${choice('system',['Anthropic','OpenAI','Gemini Wiki','Memory Bank','Google Research'],'真实实现')}
 <div class="ml-paper" aria-live="polite"><div class="ml-caption">${brand}</div><h3>${product}</h3>${trail([['输入',input],['处理',compute],['产物',out]])}<p>${body}</p>${note('适用边界',limit)}${source(...refs)}</div>
 <div class="ml-footer"><a href="#course/1/wiki">操作 Gemini 个人 Wiki 的会议与任务同步 →</a><a href="#course/1/research">对照 Wiki 与直接搜索的实测数据 →</a></div>`;
}
const cases=[
 ['A · 2 月 09 日','英文','中文',false,true,false],
 ['A · 2 月 06 日','英文','英文',true,true,false],
 ['B · 默认日文','日文','日文',false,true,false],
 ['C · 尚未约定','无','追问',false,false,false],
 ['A · 本次指定法文','中文','法文',false,true,true]
];
const policies=['照抄上次','一律中文','按条件判断'];
function decide(row,j){
 const [label,last,,exception,known,explicit]=row;
 if(j===0)return last==='无'?'追问':last;
 if(j===1)return '中文';
 if(explicit)return '法文';
 if(!known)return '追问';
 if(exception)return '英文';
 return label.startsWith('B')?'日文':'中文';
}
function evolve(){
 const policy=s.policy,results=cases.map(x=>decide(x,policy)),count=results.filter((v,i)=>v===cases[i][2]).length;
 return `${trail([['① 感知偏差','Koko 按最新一份英文稿写了本周周报，用户纠正为中文。'],['② 定位故障','核对检索日志。默认和例外都已取回，读取步骤忽略了时效。'],['③ 候选改法','把怎么选语言写成可复用的过程，换几种场景再测。']])}
 <div class="ml-paper">
 <div class="ml-between"><h2>选择候选规则</h2><strong class="ml-live">启用中　${policies[s.live]}</strong></div>
 ${choice('policy',policies,'候选策略')}
 <pre>${['return last_language or ASK','return "中文"','if 本次指定: return 本次要求\nif 有效且同项目的例外: return 例外\nreturn 当前项目默认值 or ASK'][policy]}</pre>
 <div class="ml-controls">${btn('test',0,'运行 5 个回放用例 →',null,'ml-dark')}${s.live!==0?btn('rollback',0,'回退到原始规则'):''}</div>
 <div aria-live="polite">${s.report?`<div class="ml-table"><div class="ml-score"><b>回放用例</b><b>期望</b><b>输出</b><b>结果</b></div>${cases.map(([task,last,truth],i)=>`<div class="ml-score ${truth===results[i]?'hit':'miss'}"><span>${task}<small>最近记录　${last}</small></span><span>${truth}</span><span>${results[i]}</span><b>${truth===results[i]?'✓':'×'}</b></div>`).join('')}</div>
 ${note(`通过 ${count} / 5　·　${count===5?'满足本轮条件':'暂缓发布'}`,count===5?'已通过给定样本。真实发布还要冻结候选，换一批未参与修改的任务验证，并监控新错误。':'一条纠正只能说明上次哪里错了。把它推广到所有项目，会破坏尚未出错的情况。',count===5?'good':'warn')}
 ${btn('adopt',0,s.live===policy?'已在使用':'在模拟中启用这条规则',null,'ml-dark',count!==5||s.live===policy)}`:'<p>1 道旧题加 4 道迁移题。切换规则后必须重新测试。</p>'}</div></div>
 ${note('学到了什么？','这里变的是程序性记忆。反馈先成为可追溯的情景，分析失败原因后形成候选规则，经验证才进入后续任务。模型参数保持不变。用户可以纠正事实、限定范围，也可以拒绝新规则。')}
 ${title('真实案例 · 四个助手共写一页，为什么丢了 16 项事实？','Anthropic 在一个合同材料任务中发现，多个助手共同更新一张表，摘要损失和互相覆盖同时发生。Claude 根据失败改写了整理指令。')}
 <div class="ml-split">${note('原流程　41 / 57','四名助手 → 一张共享表。后一次写入可能抹去另一名助手的内容。','warn')}${note('修改后　57 / 57','每份合同由一名助手单独维护一页，关键条款保留原文。再生成同一任务的简报。','good')}</div>
 <p>计数是这个案例里的评分事实。写入边界和摘要方式同时改变，不能从中分离单个改动的贡献，也无法断言新领域会有同样提升。</p>
 ${source('anatomy','reflexion','reason','s26')}`;
}


const extra={
 tulving:['Tulving · 1972 年分类及作者回顾','https://garfield.library.upenn.edu/classics1987/A1987K827400001.pdf'],
 skill:['Cohen & Squire · 镜像阅读实验','https://pubmed.ncbi.nlm.nih.gov/7414331/'],
 soar:['Laird 等 · Chunking in Soar','https://mlanthology.org/mlj/1986/laird1986mlj-chunking/'],
 react:['Yao 等 · ReAct','https://arxiv.org/abs/2210.03629'],
 reflexion:['Shinn 等 · Reflexion','https://arxiv.org/abs/2303.11366'],
 coala:['Sumers 等 · CoALA','https://arxiv.org/abs/2309.02427'],
 amem:['Xu 等 · A-MEM','https://arxiv.org/abs/2502.12110'],
 reason:['Ouyang 等 · ReasoningBank','https://arxiv.org/html/2509.25140v1'],
 time:['Zep · 双时间图，§2.2.3','https://arxiv.org/html/2501.13956v1'],
 scope:['Google · Retrieve memories','https://docs.cloud.google.com/gemini/platform/scale/memory-bank/fetch-memories'],
 revisions:['Google · Memory revisions','https://docs.cloud.google.com/gemini/platform/scale/memory-bank/revisions'],
 lme:['LongMemEval · 表 4','https://arxiv.org/html/2410.10813v2']
};
const timeline=[
 ['1972','Tulving','为什么记得某一次旅行，和知道一座城市在哪里，感觉不一样？','用情景与语义区分具体经历和一般知识。','个人经历能成为知识的来源，但一次经历可能只是例外。','tulving'],
 ['1980','技能与事实','学会一种技能，必须能回忆训练过程吗？','Cohen 和 Squire 的实验中，失忆受试者能学会镜像阅读并保持至少三个月。','研究对象是人。借用这组术语，不能推断软件里也有同样的生理机制。','skill'],
 ['1986','Soar','每遇到相似问题都要从头搜索吗？','从求解子目标的经验中归纳可复用的条件与结果，形成产生式规则。','条件过宽就会误用。这里的 Chunking 是学习规则，与检索中的文档切块含义不同。','soar'],
 ['2022.10','ReAct','工具返回后，怎样改变下一步？','在同一个任务中把行动和观察接回轨迹，下一轮据此选择行动。','跨会话复用需要另行保存和加载轨迹。','react'],
 ['2023.03','Reflexion','重试为什么还犯同一个错？','根据评价写出语言反馈，保存在情景缓冲区，下次尝试时读回来。','反思可能归因错误，需要可验证的反馈。','reflexion'],
 ['2023.04','Generative Agents','上百段经历里该想起哪一段？','用相关性、新近度和重要性检索记忆流。重要性积累后进行反思，提炼更高层的认识。','排序靠前的片段未必包含完整前提。','s15'],
 ['2023.09','CoALA','记忆与行动如何放进同一张图？','把工作记忆、长期记忆、检索、学习和外部行动放进一个决策循环。','这是分析架构的框架。事实、情景和流程无须部署成三个数据库。','coala'],
 ['2023.10','MemGPT','窗口装不下全部历史怎么办？','借鉴操作系统的存储层级，让助手按需在上下文和外部归档之间调入调出资料。','工具选择和换入内容仍可能出错，调用也需要成本。','s16'],
 ['2024.10','LongMemEval','只测能否背出旧事实够吗？','500 道题分别考查提取、跨会话推理、时间推理、知识更新和证据不足时拒答。','问答题无法单独证明助手能完成真实操作。','s26'],
 ['2025.02','A-MEM','新记忆来了，旧笔记怎样跟着更新？','为笔记补充情境和标签，与相似的旧笔记建立关联，并更新相关描述。','链接可能出错。设计时应保留原始依据和修改历史。','amem'],
 ['2025.09','ReasoningBank','失败经历也有用吗？','比较成功和失败轨迹，提炼后续任务可调用的推理经验。','直接重放失败轨迹可能引入噪声。下方实验可比较不同提炼方式。','reason'],
 ['2026.06','ChatGPT · Dreaming','很多次对话里的偏好随时间变化，怎样跟上？','OpenAI 描述了从显式保存，到后台跨对话综合、更新记忆并允许用户检查摘要的演进。','摘要只展示重点。过期地点还会不会干扰回答，必须单独测。','chatgpt'],
 ['2026.11','Anthropic · Memory','即时笔记错了，怎样不带着错误一直跑？','回查事件，修正笔记，重建关联页面，改变下次预载的内容。还可以根据评分结果修订整理指令。','要比较检索基线，计入后台开销。简单任务未必需要建 Wiki。','anatomy']
];
const studies=[
 ['Wiki 有用吗','Anthropic · Stainless，图 10','约 35 万份文件，25 道题。比较构建 Wiki 的两个阶段和同一搜索基线。','达标的评分项占比','%',['2 次后台会话','128 次后台会话'],[['只搜索',53,53],['只用 Wiki',13,48],['Wiki 与搜索',54,61]],'128 次会话后，Wiki 单用仍低于直接搜索。两者结合比只搜索高 8 个百分点。另一项主要查看单份材料的 LAB 任务没有显示明确收益。这里统计评分项，不能读成答对的题数。','anatomy'],
 ['有库就有效吗','Anthropic · CL-Bench 1.0，图 3、5','数据库问答。每道题都开新会话，做完题可利用标准答案形成反馈。','平均回报','',['无记忆','可读写记忆'],[['Opus 5',.564,.828],['Sonnet 4.6',.330,.364]],'相同的存储接口，对不同模型帮助不同。给 Sonnet 4.6 进一步说明怎样使用记忆后，该项回报达到 0.641。存得下、会不会用，需分别测。','anatomy'],
 ['时间过滤','LongMemEval M · 表 4','时间推理子集。按对话轮次索引，以原文和事实作为检索键。切换抽取查询时间条件的模型。','前五条的证据召回率 Recall@5','',['不扩展','GPT-4o','Llama 3.1 8B Instruct'],[['按轮检索',.489,.526,.481]],'时间范围提取准确时可以帮到检索，解析出错也会过滤掉正确证据。这个数值衡量检索环节，最终回答是否正确要另外测。','lme'],
 ['失败经验','ReasoningBank · 图 7','在 WebArena Shopping 子集上使用 Gemini 2.5 Flash，比较只用成功轨迹与加入失败轨迹。','任务成功率','%',['只用成功','加入失败'],[['ReasoningBank',46.5,49.7],['AWM',44.4,42.2]],'两种方法的变化方向相反。失败本身未必有帮助，关键看如何把它变成适用的经验。数值只对应这组模型与任务。','reason']
];
function research(){
 const [date,t,problem,how,limit,key]=timeline[s.era];
 const [,study,design,metric,unit,trials,series,take,paper]=studies[s.study];
 const k=s.trial;
 return `<div class="ml-paper">
 <div class="ml-between"><h2>原始实验 · 切换对照组</h2><small>论文报告值</small></div>
 ${choice('study',studies.map(x=>x[0]),'实验问题')}
 <div class="ml-split"><div><h3>${study}</h3><p>${design}</p>${choice('trial',trials,'实验条件')}<p class="ml-fine">${metric}　·　细线标记第一组数值</p></div>
 <div aria-live="polite">${series.map(([name,...vs])=>`<div class="ml-bar"><div class="ml-between"><b>${name}</b><strong>${unit?vs[k]+unit:vs[k].toFixed(3)}</strong></div><div><i style="width:${vs[k]*(unit?1:100)}%"></i><span style="left:${vs[0]*(unit?1:100)}%"></span></div></div>`).join('')}</div></div>
 ${note('怎样解读',take)}${source(paper)}</div>
 ${title('从认知科学到智能体 · 13 个节点','点选一个年代。每项工作处理一个不同的问题。日期按原始发表、预印本首版或对应研究文章标注。')}
 <div class="ml-timeline">${timeline.map(([d,v],j)=>btn('era',j,`<small>${d}</small>${v}`,s.era===j)).join('')}</div>
 <div class="ml-paper" aria-live="polite"><div class="ml-caption">${date}　/　${t}</div><h3>${problem}</h3><p>${how}</p>${note('还缺什么',limit)}${source(key)}
 <div class="ml-controls">${btn('era',s.era-1,'上一站',null,'',!s.era)}${btn('era',s.era+1,'下一站',null,'',s.era===timeline.length-1)}</div></div>
 ${detail('按主题查看研究来源和开源实现',[
 ['认知分类与智能体架构',['tulving','skill','soar','react','reflexion','s15','coala','s16','amem','reason']],
 ['存储、检索与生命周期',['s4','memKinds','s5','s18','s22','scope','revisions','ggen','time','anctx']],
 ['后台整理与真实产品',['anatomy','dreams','auto','chatgpt','wikiSetup','wikiRepo','wikiPass','gcloud','sleep','idle']],
 ['评估与复现',['s24','s27','s26','lme','s28']]
 ].map(([name,keys])=>`<h3>${name}</h3>${source(...keys)}`).join(''))}`;
}
const problems=[
 ['上一班助手填好了三箱货，页面重开后却又装了三箱。该恢复什么？',['全体用户的长期偏好','本次任务的检查点和实际装货回执','上次货物的摘要'],1,'先按任务恢复短期状态，并和真实回执核对。检查点告诉你做到哪，回执告诉你外部动作是否真的完成。'],
 ['港口说“今天维修，只走东门”。怎样写入？',['记录带日期的例外和通知来源','永久把东门设为默认','只保留“东门”这个词'],0,'先把“今天”解析为港口所在时区的有效期。原入口规则继续保留。'],
 ['用户问上周三为何绕路。今天维修已经结束，应该查什么？',['今天的航线','全年的默认入口','上周三的通知、路线与回执'],2,'要回答一次真实经历，请检索情景证据。过期不等于没有发生过。'],
 ['另一个船队的调度记录高度相似。这时先做什么？',['交给模型自己忽略','在检索前限定当前船队的授权范围','把两队资料一起放进摘要'],1,'访问范围先于相关性。未经授权的资料也不能先放进上下文再要求模型忽略。'],
 ['夜间拿到两份转发，但原通知无法读取。能把东门升级成默认入口吗？',['转发了两次就可以','只保留最近一次','核对来源，暂缓升级，标记缺口'],2,'多份转发可能来自同一条消息。整理器应保留不确定性和待补区间。'],
 ['助手又走错门。用户纠正后，什么才算学会了一种做法？',['提炼检查步骤，在新港口和无通知的案例中验证','把所有入口都改成东门','把旧对话完整复制到每次调用'],0,'程序性记忆要说明何时适用。和旧规则对照，验证例外、默认和证据不足三种条件，再决定是否采用。']
];
function challenge(){
 if(s.item===problems.length)return `<div class="ml-paper ml-win"><span>✦</span><h2>记忆领航员　6 / 6</h2><p>你让一条临时通知既能解释过去，又不会误导下一趟航行。</p>${guide('Michi','下次读一个记忆系统的设计，试着画出它写入、召回、修正和验证的四条路径。')}<div class="ml-controls">${btn('retry',0,'再玩一次')}<a class="ml-action" href="#course/1">挑战记忆岛主线 →</a></div></div>`;
 const [q,answers,key,why]=problems[s.item],right=s.answer===key;
 return `<div class="ml-paper"><div class="ml-between"><strong>港口调度　${n2(s.item+1)} / 06</strong><small>专题独立练习 · 只在本页计分</small></div>
 <div class="ml-meter">${problems.map((_,i)=>`<i class="${i<s.passed?'clear':''}"></i>`).join('')}</div><h2>${q}</h2>
 <div class="ml-answers">${answers.map((a,i)=>btn('answer',i,`<b>${'ABC'[i]}</b> ${a}`,s.answer===i,right&&key===i?'correct':'',right&&key!==i)).join('')}</div>
 <div aria-live="polite">${s.answer===-1?'':note(right?'✓ 判断正确':'再试一次',why,right?'good':'warn')}</div>
 ${right?btn('advance',0,s.item===5?'领取航标':'下一题 →',null,'ml-dark'):''}</div>`;
}


const views=[intro,structure,taxonomy,recall,dream,evolve,research,challenge];
const units=[1,1,4,3,5,6,6,1];
function parse(key){
 const m=/^course\/([1-6])\/([a-z]+)$/.exec(key);
 if(!m)return null;
 if(m[2]==='records'||m[2]==='wiki')return [+m[1]-1,m[2]==='records'?4:5];
 const j=chapters.findIndex(c=>c[0]===m[2]);
 return j<0?null:[+m[1]-1,'lab',j];
}
function render(page,course){
 const [i,,j]=course,[,label,en,question,lead]=chapters[j];
 s.inspect=-1;
 page.innerHTML=`<div class="ml-lab"><div class="ml-bread"><a href="#dock">‹ 记忆岛</a><b>Agent Memory　/　智能体记忆</b><a href="#course/${i+1}">主线第 ${i+1} 关 ↗</a></div>
 <div class="ml-nav" role="navigation" aria-label="记忆专题">${chapters.map(([,title],n)=>`<a href="${url(n,i)}"${n===j?' aria-current="page"':''}><small>${n2(n+1)}</small> ${title}${n===7&&s.item===6?' ✓':''}</a>`).join('')}</div>
 <div class="ml-heading"><div><div class="ml-caption">${n2(j+1)} / 08　 ${en}</div><h1 tabindex="-1" id="heading">${question}</h1><p>${lead}</p></div><div class="ml-friends" role="img" aria-label="Michi 与 Koko"></div></div>
 <section class="ml-body"></section>
 <div class="ml-footer"><a href="${j?url(j-1,i):'#dock'}">‹ ${j?chapters[j-1][1]:'记忆岛'}</a>
 <a href="#course/${units[j]}">相关主线 · 第 ${units[j]} 关</a>
 ${j<7?`<a href="${url(j+1,i)}" class="ml-action">下一站　${chapters[j+1][1]} →</a>`:'<a href="islands.html" class="ml-action">返回主海图 →</a>'}</div>
 <p class="ml-fine">专题练习使用示例数据，不读取个人记录。离岛或刷新后会重置。<a href="islands.html">返回主海图 ↗</a></p></div>`;
 const stage=page.querySelector('.ml-body');
 let timer;
 const stop=()=>{clearInterval(timer);s.auto=false};
 function paint(button){
  const y=button?.getBoundingClientRect().top;
  const opened=[...stage.querySelectorAll('details')].map(d=>d.open);
  stage.innerHTML=views[j]();
  stage.querySelectorAll('details').forEach((el,n)=>el.open=!!opened[n]);
  if(j===7){
   const badge=page.querySelector('.ml-nav a[aria-current="page"]');
   if(badge)badge.innerHTML='<small>08</small> 独立挑战'+(s.item===6?' ✓':'');
  }
  if(!button)return;
  const {ml,k}=button.dataset;
  let dest=stage.querySelector(`[data-ml="${ml}"][data-k="${k}"]`);
  if(ml==='advance'||ml==='retry')dest=stage.querySelector('.ml-answers button,.ml-win button');
  if(ml==='phase'&&button.closest('.ml-controls'))dest=stage.querySelector(`[data-ml="phase"][data-k="${k}"]`);
  if(dest){
   dest.focus({preventScroll:true});
   if(ml==='advance'||ml==='retry'){
    const heading=page.querySelector('#heading');heading.scrollIntoView({block:'start'});
   }else if(ml!=='phase'&&ml!=='component'&&Math.abs(dest.getBoundingClientRect().top-y)>8){
    window.scrollBy(0,dest.getBoundingClientRect().top-y);
   }
  }
 }
 function action(e){
  const b=e.target.closest('button[data-ml]');if(!b||b.disabled)return;
  const {ml,k}=b.dataset,n=Number(k),last=paths[s.route][1].length-1,playing=s.auto;
  stop();
  switch(ml){
   case 'route':s.route=n;s.step=0;s.inspect=-1;break;
   case 'seek':s.step=n;s.inspect=-1;break;
   case 'component':s.inspect=s.inspect===n?-1:n;break;
   case 'back':if(s.inspect<0)s.step=Math.max(0,s.step-1);s.inspect=-1;break;
   case 'next':s.step=s.step===last?0:s.step+1;s.inspect=-1;break;
   case 'play':
    if(s.inspect>=0){s.inspect=-1;break}
    if(playing)break;
    if(s.step===last)s.step=0;
    s.auto=true;
    timer=setInterval(()=>{
     s.step++;
     if(s.step>=last)stop();
     const target=stage.querySelector('[data-ml="play"]');
     paint(document.activeElement===target?target:null);
    },4200);
    break;
   case 'study':s.study=n;s.trial=0;break;
   case 'gap':s.gap=n;s.merge=-1;break;
   case 'policy':s.policy=n;s.report=false;break;
   case 'test':s.report=true;break;
   case 'adopt':if(s.report&&cases.every(row=>decide(row,s.policy)===row[2]))s.live=s.policy;break;
   case 'rollback':s.live=0;s.policy=0;s.report=false;break;
   case 'answer':s.answer=n;if(n===problems[s.item][2])s.passed=s.item+1;break;
   case 'advance':if(s.passed>s.item){s.item++;s.answer=-1}break;
   case 'retry':s.item=0;s.passed=0;s.answer=-1;break;
   default:if(!Object.hasOwn(s,ml))return;s[ml]=n;
  }
  paint(b);
  if(ml==='component'&&s.inspect>=0&&window.innerWidth<850){
   const panel=stage.querySelector('.ml-inspect');
   if(panel.getBoundingClientRect().top>window.innerHeight-235)panel.scrollIntoView({block:'center'});
  }
  if(ml==='phase'&&b.closest('.ml-controls')&&s.phase===5){
   stage.querySelector('[data-ml="merge"]')?.scrollIntoView({block:'nearest'});
  }
 }
 paint();
 stage.addEventListener('click',action);
 return ()=>{stop();stage.removeEventListener('click',action)};
}
function entry(i,dock){
 const rec=[0,1,3,2,4,5][i];
 return dock?`<div class="ml-port"><div><small>AGENT MEMORY　/　8 站互动专题</small><strong>刚说过的事，换个会话怎么就忘了？</strong></div><a href="${url(0)}" class="ml-action">开始失忆实验 →</a><a href="${url(1)}">全景架构 ↗</a><a href="${url(4)}">夜间整理 ↗</a></div>`:
 `<div class="tx-jumps tx-mapnav">${[...new Set([rec,0,1,4])].map(n=>`<a class="tx-jump" href="${url(n,i)}">${chapters[n][1]} ↗</a>`).join('')}</div>`;
}
window.MikoMemory={parse,render,entry};

})();
