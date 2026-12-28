(function academy(){
'use strict';
const packet = document.getElementById('course-data');
if (!packet) return;
const {id, levels, sources, tagline, atlas}=JSON.parse(packet.textContent);
const islands=['start','memory','tools','serving','eval','plan'];
const islandNames=['启航岛','记忆岛','工具岛','推理岛','评测岛','协作岛'];
const order=islands.indexOf(id), name=islandNames[order];
const tiers=['认识原理','动手拆解','工程挑战'];
const medals=['领航钟','回忆卷轴','黄铜齿轮','冰晶灯','星图仪','枫叶船'];
const voyage=window.MikoVoyage;
const noteId=i=>id+'.'+(i+1);
const tabs=['原理图','案例推演','动手实践','闯关',...(voyage?['深读']:[])];
const paths=['learn','flow','practice','check','memory','dream','insight'];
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
const levelsState=levels.map(()=>({options:[],night:{}, at:0, age:0, source:0, lab:-1, snippet:-1, tests:[-1,-1], done:false, sort:[], mistake:false, stage:0}));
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
 <h1 tabindex="-1" id="heading">${name}</h1><div class="va-en">${esc(land.en)}</div><p>${voyage?voyage.portSummary(id):esc(tagline)}</p>
 <div class="va-buttons">${jump(n<0?0:n,0,n<0?'重温第 1 关':`${score()?'继续':'进入'}第 ${n+1} 关`)}
 ${id==='serving'?`<a href="#play/attention.html" class="va-inline">注意力灯塔 · 13 站</a>`:`<button data-open="list-${id}" class="va-inline">${legacyCount} 个拓展练习</button>`}</div>
 </div></div>
 ${id==='start' && voyage?'<div class="v-dock-intro"><a class="v-link" href="#first">第一次来？先和双猫查船期 →</a><a class="v-link" href="#system">看一条请求的完整架构 →</a></div>':''}
 ${id==='memory'?memNav(0,-1):''}
 <div class="va-headline"><h2>主线航程</h2>${progress()}<small>本页进度，刷新或离岛后重置</small></div>
 ${chain(n)}
 ${voyage?voyage.dock(id):''}
 ${n<0?`<div class="va-pass">✓ ${name}全关通过，已获得「${medals[order]}」</div>`:''}
 <div class="va-footnote">可以从任意一关出发。通过情境挑战和两道测验，点亮一个航标。第 6 关还要独立完成一张交班表。</div>`;
}

const linkSet=(tech,steps)=>tech.edges||[...new Set(steps.slice(1).map(([v],j)=>steps[j][0]+'-'+v))].map(k=>k.split('-').map(Number));
function netSvg(t,small,selected,lit,paths) {
 const w=small?360:720,h=small?338:244,bw=small?132:166,bh=small?70:72;
 const x=small?[86,274]:[108,360,612], y=small?[53,169,285]:[57,187];
 const xy=small?[[0,0],[1,0],[1,1],[1,2],[0,2],[0,1]]:[[0,0],[1,0],[2,0],[2,1],[1,1],[0,1]];
 const coords=xy.map(([a,b])=>[x[a],y[b]]);
 const suffix=small?'s':'l';
 const colors=['#aaa69c','#bf4c29','#147263'];
 const markers=colors.map((c,i)=>`<marker id="tip${i}${suffix}" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0 1L8 5L0 9" fill="none" stroke="${c}" stroke-width="1.7"/></marker>`).join('');
 function line([a,b]){
   const [x1,y1]=coords[a],[x2,y2]=coords[b];
   const dx=x2-x1,dy=y2-y1,sx=Math.sign(dx),sy=Math.sign(dy);
   const rev=paths.some(([p,q])=>p===b&&q===a);
   const ofs=rev?8:0;
   const key=a+'-'+b;
   const active=lit===key, direction=lit==null&&a===selected;
   let d,mx=(x1+x2)/2,my=(y1+y2)/2;
   if(!dy && Math.abs(dx)>300) {
     const dir=y1<h/2?-1:1;
     const ay=y1+dir*(bh/2+2),cy=dir<0?6:h-6;
     d=`M${x1} ${ay} Q${x1} ${cy} ${x1+sx*15} ${cy} H${x2-sx*15} Q${x2} ${cy} ${x2} ${ay-dir*3}`;
   } else if(!dx && Math.abs(dy)>185) {
     const dir=x1<w/2?-1:1;
     const ax=x1+dir*(bw/2+2),cx=dir<0?5:w-5;
     d=`M${ax} ${y1} Q${cx} ${y1} ${cx} ${y1+sy*14} V${y2-sy*14} Q${cx} ${y2} ${ax-dir*3} ${y2}`;
   } else if(!dy) {
     my+=sx*ofs;d=`M${x1+sx*(bw/2+2)} ${my} H${x2-sx*(bw/2+5)}`;
   } else if(!dx) {
     mx-=sy*ofs;d=`M${mx} ${y1+sy*(bh/2+2)} V${y2-sy*(bh/2+5)}`;
   } else if(small&&Math.abs(dy)>185) {
     d=`M${x1+sx*(bw/2+2)} ${y1} Q${mx} ${y1} ${mx} ${y1+sy*20} V${y2-sy*20} Q${mx} ${y2} ${x2-sx*(bw/2+5)} ${y2}`;
   } else {
     const spread=(small?32:49)*sx;
     const top=y1+sy*(bh/2+2),bottom=y2-sy*(bh/2+5);
     const offset=rev?sy*7:0;
     d=`M${x1+spread+offset} ${top} C${x1+spread+offset} ${my+offset},${x2-spread+offset} ${my+offset},${x2-spread+offset} ${bottom}`;
   }
   const z=active?1:direction?2:0;
   const label=!small&&t.labels?.[key];
   const caption=label?`<text x="${mx+(dx?0:20)}" y="${my+(dy&&dx?4:dx?-8:4)}" fill="${z?colors[z]:'#67665d'}" font-size="14" paint-order="stroke" stroke="#fbfaf6" stroke-width="5" text-anchor="middle">${esc(label)}</text>`:'';
   return `<path d="${d}" fill="none" stroke="${colors[z]}" stroke-width="${z?2.6:1.55}" marker-end="url(#tip${z}${suffix})" ${z?'class="tx-active"':''}/>${caption}`;
 }
 const ordered=paths.slice().sort(([a,b],[c,d])=>+(a+'-'+b===lit)-+(c+'-'+d===lit));
 return `<svg class="tx-${suffix}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs>${markers}</defs>${ordered.map(line).join('')}</svg>`;
}
function graph(t,s){
 const idx=s.route||0, [label,steps]=t.runs[idx],pos=s.step||0;
 const [from,story,value]=steps[pos], inspect=s.inspect!=null;
 const a=inspect?s.inspect:from;
 const pairs=linkSet(t,steps);
 const allEdges=t.edges||[...new Set(t.runs.flatMap(([,r])=>linkSet(t,r).map(p=>p.join('-'))))].map(k=>k.split('-').map(Number));
 const to=steps[pos+1]?.[0];
 const lit=inspect||to==null?null:from+'-'+to;
 const [zh,en,detail,input,output]=t.nodes[a];
 const buttons=t.nodes.map(([cn,eng],j)=>{
   const kind=t.roles?.[j]||(/出口|暂停|结束|验收|结论|答案|终止|交付|提交|输出|答复/.test(cn)?'end':j===0?'in':/工具|存储|服务|外部|执行|环境|索引|日志/.test(cn)?'tool':'core');
   return `<button data-va="part" data-n="${j}" class="tx-${kind} tx-n${j}${!inspect&&to===j?' tx-next':''}" aria-pressed="${j===a}" aria-controls="tx-info"><b>${esc(cn)}</b><small lang="en">${esc(eng)}</small></button>`;
 }).join('');
 const choices=t.runs.map(([name],j)=>`<button data-va="route" data-n="${j}" aria-pressed="${idx===j&&!inspect}">${esc(name)}</button>`).join('');
 const out=allEdges.filter(e=>e[0]===a).map(([,b])=>`<button class="tx-follow" data-va="follow" data-n="${b}">→ ${esc(t.nodes[b][0])}</button>`).join(' ');
 const end=pos===steps.length-1;
 const now=`${no(pos+1)} / ${no(steps.length)}`;
 const player=`<div class="tx-player">
 <button data-va="previous" ${!pos?'disabled':''} aria-label="上一步">‹</button>
 <button data-va="play">${s.auto?'Ⅱ 暂停':end?'↺ 重播':'▶ 播放'}</button>
 <button data-va="next" aria-label="${end?'重新开始':'下一步'}">${end?'↺':'下一步 ›'}</button></div>`;
 const hasDirect=pairs.some(([u,v])=>u===from&&v===to);
 const movement=to==null?'本次结束':hasDirect?'→ '+t.nodes[to][0]:'接着观察 '+t.nodes[to][0];
 return `<div class="tx-panel">
 <div class="tx-bar"><div class="tx-options" aria-label="切换技术场景">${choices}</div>${player}</div>
 <div class="va-net">${netSvg(t,false,a,lit,inspect?allEdges:pairs)}${netSvg(t,true,a,lit,inspect?allEdges:pairs)}${buttons}</div>
 <div id="tx-info" class="va-event tx-info" aria-live="polite" aria-atomic="true">
 ${inspect?`<div class="tx-row"><b>${esc(zh)} · ${esc(en)}</b><button data-va="resume">返回推演 ↩</button></div>
 <p>${esc(detail)}</p><dl><dt>输入</dt><dd>${esc(input)}</dd><dt>输出</dt><dd>${esc(output)}</dd></dl>
 ${out?`<div class="tx-links">下一站 ${out}</div>`:''}`:
 `<div class="tx-row"><b><em>${now}</em>　${esc(zh)} <span>${esc(movement)}</span></b><button data-va="detail">拆解组件</button></div>
 <p>${esc(story)}</p><code>${esc(value)}</code>`}</div>
 <div class="tx-ticks" aria-label="逐步查看${esc(label)}">${steps.map(([k],n)=>`<button data-va="seek" data-n="${n}" aria-label="第 ${n+1} 步 ${esc(t.nodes[k][0])}" aria-current="${n===pos?'step':'false'}" class="${n<pos?'past':''}"><i></i></button>`).join('')}</div></div>`;
}
function sketch(t,s){
 return `<section class="va-sketch"><h2>${esc(t.question)}</h2>
 <p class="tx-guide">点图中任一组件，查看它的职责、输入和输出。切换场景，再按播放看信息怎样流动。</p>
 <div class="tx-mount">${graph(t,s)}</div></section>`;
}
function intro(l,s,i){
 const t=l.tech,[date,detail,key]=l.history[s.age];
 return `<section class="va-section tx-learn">
 ${voyage?voyage.opening(noteId(i),l,s.guess):`<p class="tx-def">${esc(t.definition)}</p>`}
 ${sketch(t,s)}
 <div class="tx-why"><b>读图要点</b><p>${esc(t.boundary)}</p></div>
 ${conceptExtra(l,s,i)}
 <div class="tx-cites">图解依据 ${t.refs.map(k=>ref(k,true)).join(' ')}</div>
 <div class="va-title"><h2>沿时间线看变化</h2><span>选择年份切换</span></div>
 <div class="va-years">${l.history.map(([d],j)=>`<button data-va="age" data-n="${j}" aria-pressed="${j===s.age}"><span>${esc(d)}</span><i></i></button>`).join('')}</div>
 <div class="va-event" aria-live="polite"><p>${esc(detail)}</p>${ref(key,true)}</div>
 ${voyage?voyage.ideaLink(noteId(i)):''}</section>`;
}


function refLine(keys){
 return `<div class="tx-cites">${keys.map(k=>ref(k,true)).join(' ')}</div>`;
}
function conceptExtra(l,s,i){
 const dest=(island,n,title)=>`<a class="tx-jump" href="${island===id?'':'island-'+island+'.html'}#course/${n}">${esc(title)} ↗</a>`;
 if(id==='memory')return `<div class="tx-jumps"><a class="tx-jump" href="${window.MikoMemory?'#course/'+(i+1)+'/types':link(i,4)}">记忆类型与层级图 →</a><a class="tx-jump" href="${link(i,5)}">Nightly Dreaming 实验 →</a></div>`;
 if(id==='tools'&&(i===0||i===2)||id==='start'&&i===0){
   return `<section class="tx-connect"><h2>这三个概念怎样配合？</h2>
     <p>智能体循环负责决定是否还要继续。模型发出函数调用，说明需要什么动作和参数。工具既可以是应用里的本地函数，也可以由客户端通过 MCP 找到远端服务。</p>
     <div class="tx-jumps">${[['start',1,'Agent Loop · 控制循环'],['tools',1,'Tools · 调用工具'],['tools',3,'MCP · 连接服务']].filter(([is,n])=>is!==id||n!==i+1).map(row=>dest(...row)).join('')}</div></section>`;
 }
 return '';
}
function memNav(i,tab){
 if(window.MikoMemory)return window.MikoMemory.entry(i,tab===-1);
 return `<div class="tx-jumps tx-mapnav">${[[4,'记忆全景'],[5,'夜间整理与厂商对照']].map(([n,title])=>`<a href="${link(i,n)}" class="tx-jump"${tab===n?' aria-current="page"':''}>${title} ${tab===n?'●':'↗'}</a>`).join('')}</div>`;
}
function options(items,action,current){
 return `<div class="tx-options">${items.map(([k],j)=>`<button data-va="${action}" data-n="${j}" aria-pressed="${j===current}">${esc(k)}</button>`).join('')}</div>`;
}
function memoryMap(l,s,i){
 const k=s.kind||0,place=s.layer??0,[cn,en,question,info,write,read]=atlas.kinds[k],layer=atlas.layers[place];
 return `<section class="tx-learn tx-memory">
 <p class="tx-def">同一条记录可以是长期保存的情景记忆，也可以临时进入当前上下文。沿着两个问题分开看，就不会把会话、记忆和上下文混在一起。</p>
 <h2>这条信息能用多久，记的又是什么？</h2>
 <div class="tx-types"><b>可见范围与保留时间</b>${options(atlas.kinds.slice(0,4),'kind',k)}
 <b>记忆的内容</b>${options(atlas.kinds.slice(4),'knowledge',k-4)}</div>
 <div class="tx-choice" aria-live="polite"><b>${esc(cn)} · ${esc(en)}</b><h3>${esc(question)}</h3><p>${esc(info)}</p>
 <dl><dt>写入</dt><dd>${esc(write)}</dd><dt>使用</dt><dd>${esc(read)}</dd></dl></div>
 ${refLine(['memKinds','anctx'])}
 <h2>一条更正怎样穿过两次会话？</h2>
 <p>用户说平时用中文，这一周要给来宾写英文。点最下方的原始事件，一层一层向上读。这里按 Anthropic 的分层示意，展示一种可选的组织方式。</p>
 <div class="tx-stack">${atlas.layers.map(([zh,en],j)=>`<button data-va="layer" data-n="${j}" aria-pressed="${j===place}" style="--tier:${j}"><strong>${no(j+1)}　${esc(zh)}</strong><small>${esc(en)}</small></button>`).reverse().join('')}</div>
 <div class="tx-choice" aria-live="polite"><b>${esc(layer[0])}</b><p>${esc(layer[2])}</p><code>${esc(layer[3])}</code>
 <button class="tx-follow" data-va="advance">${place===4?'回到原始记录':'向上一层 ↑'}</button></div>
 <p>原始事件可供回查，笔记记录有用线索，索引帮助定位，预载只占少量上下文。下一次直接查原文也可行，系统无需为每条记录都建立完整层级。</p>
 ${refLine(['anatomy','auto'])}
 ${quickQuiz(s,[0,1])}
 <div class="va-end">${jump(i,5,'观察一夜之间的变化')}</div></section>`;
}
function quickQuiz(s,which){
 return `<div class="tx-quiz"><h2>检查理解</h2>${which.map(j=>{
   const [prompt,answers,key,note]=atlas.quiz[j],answer=s['mq'+j];
   return `<div><strong>${esc(prompt)}</strong>${options(answers.map(a=>[a]),'mq'+j,answer)}<p aria-live="polite">${answer==null?'':answer===key?'✓ '+esc(note):'再想一想。'+esc(note)}</p></div>`;
 }).join('')}</div>`;
}
function dreaming(l,s,i){
 const n=s.system||0,[brand,product,source,compute,out,body,limit,...refs]=atlas.systems[n];
 return `<section class="tx-learn"><p class="tx-def">${esc(atlas.dream.definition)}</p>
 ${sketch(atlas.dream,s.night)}${refLine(atlas.dream.refs)}
 <div class="tx-why"><b>为什么要留到后台？</b><p>${esc(atlas.dream.boundary)}</p></div>
 <h2>不同系统到底改了什么？</h2><p>点选一个实现，对照它读取什么、怎样整理、把结果写到哪里。</p>
 ${options(atlas.systems,'system',n)}
 <div class="tx-choice" aria-live="polite"><b>${esc(product)}</b><div class="tx-phases">${[source,compute,out].map(x=>`<span>${esc(x)}</span>`).join('<i>→</i>')}</div>
 <p>${esc(body)}</p><p>${esc(limit)}</p>${refLine(refs)}</div>
 <h2>整理更多资料就一定更好吗？</h2>
 <p>Anthropic 在 Stainless 约 35 万份文件上，评估了 25 个问题。把构建 Wiki 的后台会话从 2 次增加到 128 次，满足的评分标准比例从 13% 升到 48%。这里统计的是满足的评分条目，并非答对了多少道题。</p>
 <div class="tx-study">${[[2,13],[128,48]].map(([count,rate])=>`<div><span>${count} 次会话</span><div><i style="width:${rate}%"></i></div><b>${rate}%</b></div>`).join('')}</div>
 <p>在另一项主要靠单份文件即可查到答案的 LAB 任务上，Wiki 没有显示出明确优势。判断投入是否值得，要同时测跨文档问题的表现、资料过期后的误用率和额外整理成本。</p>
 ${refLine(['anatomy','idle'])}
 ${quickQuiz(s,[2])}
 <div class="va-end"><a class="va-inline" href="${link(i,4)}">记忆全景</a>${jump(i,0,'回到本关技术图')}</div></section>`;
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
 <div class="va-title"><h2>${esc(l.story)}</h2><span>${s.at+1} / ${l.flow.length}　教学示例</span></div>
 <div class="va-machine"><div class="va-nodes">${l.flow.map(([title],j)=>`<button data-va="node" data-n="${j}" class="${j<s.at?'va-past':''}" aria-pressed="${j===s.at}"><i>${j<s.at?'✓':j+1}</i><b>${esc(title)}</b></button>`).join('')}</div>
 <div class="va-readout" aria-live="polite"><b>${no(s.at+1)}　${esc(label)}</b><p>${esc(detail)}</p><code>${esc(trace)}</code></div>
 <div class="va-controls"><button data-va="node" data-n="${s.at-1}" ${s.at===0?'disabled':''}>上一步</button><button data-va="run">${last?'从头播放':'自动播放'}</button><button data-va="node" data-n="${last?0:s.at+1}">${last?'重置':'下一步'}</button></div></div>
 <h2>把它和原理连起来</h2><p>${esc(l.why)}</p><p>${esc(l.example)}</p><a class="tx-jump" href="${link(i)}">回看${esc(l.zh)}技术图 →</a>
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
  <div class="va-buttons"><button class="va-inline" data-va="replay">再挑战一次</button><a class="va-inline" href="#dock">回到${name}</a></div><small>本次航程有效，刷新或离岛后重置</small></section>
  ${voyage?voyage.ideaLink(noteId(i))+voyage.onward(noteId(i)):''}`;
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
 const keys=[...new Set([...l.history.map(h=>h[2]),...l.cases.map(c=>c[2]),...l.refs,...l.tech.refs])];
 return `<details class="va-details va-refs"><summary>一手资料与拓展阅读 · ${keys.length}</summary><ol>${keys.map(k=>`<li>${ref(k,true)}</li>`).join('')}</ol></details>`;
}
function counter(){
 const badge=document.getElementById('score');
 if(!badge)return;
 badge.innerHTML=score()+'<small>/ 6</small>';
 badge.parentElement.setAttribute('aria-label',score()+' / 6，'+name+'主线进度，查看航海日志');
 badge.parentElement.title=name+'主线进度 · 查看航海日志';
}
function render(page,course,navigate){
 if(course[1]==='lab'){cleanup=window.MikoMemory.render(page,course);return;}
 const [i,tab]=course,l=levels[i],s=levelsState[i];
 const deep=tab===4||tab===5;
 const tech=tab===5?atlas.dream:l.tech, state=tab===5?s.night:s;
 let timer;
 page.innerHTML=`<div class="va-shell">
 <aside class="va-toc"><a href="#dock" class="va-back">‹　${name} · 主线航程</a>${picture('va-mini')}${progress()}${chain(i,true)}<div class="va-footnote">仅记录本页进度</div></aside>
 <div class="va-main"><div class="va-meta">${voyage?voyage.locationBar(noteId(i)):''}<a href="#dock">${name}</a>　 /　${tiers[Math.floor(i/2)]}　 /　第 ${no(i+1)} 关</div>
 <h1 tabindex="-1" id="heading">${tab===4?'记忆分层与召回':tab===5?'个人 Wiki 夜间同步':esc(l.zh)}</h1><div class="va-sub">${tab===4?'Agent Memory':tab===5?'Nightly Dreaming':esc(l.en)}</div>
 ${tab===1?`<div class="va-speech"><span role="img" aria-label="Michi 和 Koko"></span><p>${esc(l.mission)}</p></div>`:''}
 ${id==='memory'&&tab!==1?memNav(i,tab):''}
 <div class="va-tabs">${tabs.map((title,n)=>`<a href="${link(i,n===4?6:n)}" ${tab===(n===4?6:n)?'aria-current="page"':''}><span>${no(n+1)}</span> ${n===3&&s.done?'✓ ':''}${title}</a>`).join('')}</div>
 <div class="va-content"></div>
 ${tab>=3?'':`<div class="va-end">${tab?`<a class="va-inline" href="${link(i,tab-1)}">上一步</a>`:'<a class="va-inline" href="#dock">查看航程</a>'}${jump(i,tab+1,['跟双猫走一遍案例','动手实战','开始闯关'][tab])}</div>`}
 ${deep?'':sourcesFor(l)}
 ${tab===2||tab===3&&s.done?routeTo(l):''}
 ${tab===0&&voyage?voyage.onward(noteId(i)):''}
 <div class="va-travel"><a href="#dock">返回${name}</a><a href="islands.html">返回主海图</a></div>
 </div></div>`;
 const stage=page.querySelector('.va-content');
 function paint(target){
   const oldSim=stage.querySelector('.va-simulator');
   const expanded=oldSim?.parentElement.tagName==='DETAILS'&&oldSim.parentElement.open;
   const dy=target?.getBoundingClientRect().top;
   stage.innerHTML=tab===6?voyage.deeper(noteId(i)):[intro,diagram,practice,check,memoryMap,dreaming][tab](l,s,i);
   if(tab===6 && window.MikoEvidence)window.MikoEvidence.measure(stage);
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
 function stop(){ clearInterval(timer);timer=null;state.auto=false; }

 function redrawGraph(target){
   const panel=stage.querySelector('.tx-mount');
   if(!panel)return;
   const oldButton=target&&panel.contains(target);
   const key=oldButton&&target.dataset.va, idx=oldButton&&target.dataset.n;
   const focused=panel.contains(document.activeElement)?document.activeElement:null;
   const replacing=key||focused?.dataset.va;
   panel.innerHTML=graph(tech,state);
   if(replacing){
     let which=idx===false?focused?.dataset.n:idx;
     let name=replacing;
     if(name==='follow'){name='part';which=state.inspect}
     if(name==='detail')name='resume';
     if(name==='resume')name='detail';
     const next=panel.querySelector(`[data-va="${name}"]`+(which==null?'':`[data-n="${which}"]`));
     (next&&!next.disabled?next:panel.querySelector('[data-va="play"]'))?.focus({preventScroll:true});
   }
 }
 function moveGraph(va,k,button,running){
   const path=tech.runs[state.route||0][1],end=path.length-1;
   const pos=state.step||0;
   state.inspect=null;
   switch(va){
     case 'detail':state.inspect=path[pos][0];break;
     case 'part':case 'follow':state.inspect=k;break;
     case 'route':state.route=k;state.step=0;break;
     case 'previous':state.step=Math.max(0,pos-1);break;
     case 'next':state.step=pos===end?0:pos+1;break;
     case 'seek':state.step=k;break;
     case 'play':
       if(!running){
         state.auto=true;
         state.step=pos===end?0:pos;
         timer=setInterval(()=>{
           state.step=Math.min(state.step+1,end);
           if(state.step===end)stop();
           redrawGraph();
         },3800);
       }
       break;
   }
   redrawGraph(button);
 }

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
    case 'part':case 'follow':case 'detail':case 'route':case 'resume':
    case 'previous':case 'next':case 'seek':case 'play':
      moveGraph(va,k,button,running);return;
    case 'knowledge':s.kind=k+4;break;
    case 'kind':case 'layer':case 'system':case 'mq0':case 'mq1':case 'mq2':s[va]=k;break;
    case 'predict':s.guess=k;break;
    case 'advance':s.layer=((s.layer||0)+1)%5;break;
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
   if(va==='predict')stage.querySelector('.v-feedback')?.scrollIntoView({block:'nearest'});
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
 parse:key=>{
   const study=window.MikoMemory?.parse(key);
   if(study)return study;
   const parts=/^course\/([1-6])(?:\/(learn|flow|practice|check|memory|dream|insight))?$/.exec(key);
   if(!parts)return null;
   const view=paths.indexOf(parts[2]||'learn');
   return ((view===4||view===5)&&!atlas)||(view===6&&!voyage)?null:[Number(parts[1])-1,view];
 }
};
})();
