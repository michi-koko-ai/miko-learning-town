// Paper-reading exercises. Published observations and classroom data never share a series.
(() => {
  'use strict';
  const dec=n=>String(Number(n.toFixed(2)));
  const signed=n=>(n>0?'+':'')+dec(n);
  const button=(key,n,active,label)=>`<button type="button" data-vr-${key}="${n}" aria-pressed="${n===active}">${label}</button>`;
  const choices=(key,label,list,selected)=>`<div class="vr-choose" role="group" aria-label="${label}">${list.map((x,n)=>button(key,n,selected,x)).join('')}</div>`;
  const note=(topic,body)=>`<div class="vr-comment"><strong>${topic}</strong><p>${body}</p></div>`;
  const scale=(label,n,max,unit='',range=0)=>`<div class="vr-measure">
    <b>${label}</b><i aria-hidden="true"><i style="width:${100*n/max}%"></i>${range?`<em style="left:${100*n/max}%;width:${100*(range-n)/max}%"></em>`:''}</i>
    <strong>${dec(n)}${range?'–'+dec(range):''}${unit}</strong></div>`;

  const figures={
    memory:{
      type:'研究读图　·　原文数据',
      title:'给 61% 找对照组',
      hint:'选择你要回答的问题。两条横条表示同一研究中达到的评分标准占比，刻度从 0 到 100%。',
      options:['建更多 Wiki 值吗','已有搜索，是否加 Wiki','有搜索，再多整理','只用一种能力'],
      draw(i){
        const [a,x,b,y,text]=[
          ['仅 Wiki · 2 轮',13,'仅 Wiki · 128 轮',48,'保持只读 Wiki，改变整理轮数。提高了 35 个百分点，仍低于只用搜索的 53%。'],
          ['只用搜索',53,'搜索和 Wiki · 128 轮',61,'这个差值才直接对应「已经有搜索，额外维护 Wiki 怎样」。还要核算更新成本。'],
          ['联合 · 2 轮',54,'联合 · 128 轮',61,'有搜索可用时，增加整理轮数带来的总分差变成了 7 个百分点。两条曲线回答的问题不同。'],
          ['仅 Wiki · 128 轮',48,'只用搜索',53,'只允许保留一种能力时，这项评测里搜索得分更高。这里比较了两种完整方案。']
        ][i];
        return scale(a,x,100,'%')+scale(b,y,100,'%')+
          note(`${y} − ${x} = ${y-x} 个百分点`,text)+
          '<small>数据出自 Anthropic《The components of agent memory》图 10 及正文。按原文取整值计算，未插值。只有汇总值时，不能从这张图推断置信区间。</small>';
      }
    },
    plan:{
      type:'研究读图　·　原文相对变化',
      title:'如果每个实验的基线都写作 100',
      hint:'每次只看同一项评测内部。将它的单助手得分归一为 100，图的上限为 200。不同实验的 100 代表不同分数。',
      options:['金融分析','顺序规划','跨来源研究'],
      draw(i){
        const [name,val,upper,label,text]=[
          ['集中协作',180.9,0,'相对提高 80.9%','Google Research 的 Finance-Agent 结果。多个分支可以同时取不同的财务信息。换成依次依赖前一步输出的题，再看一次。'],
          ['多助手范围',30,61,'相对下降 39% 至 70%','Google Research 的 PlanCraft 结果。斜纹段是不同多助手方案的结果范围，不表示统计置信区间。顺序依赖限制了并行的收益。'],
          ['主助手与子助手',190.2,0,'相对提高 90.2%','Anthropic 在内部研究评测中对比了单个 Opus 4 与由 Opus 4 组织 Sonnet 4 的方案。文中提到的约 15 倍词元消耗以普通聊天为基准，不能直接拿它除以这里的得分。']
        ][i];
        return scale('本实验单助手',100,200)+scale(name,val,200,'',upper)+note(label,text)+
          '<small>图中计算的是相对指数。例如单助手原始分若为 30，提高 80.9% 后是 54.27。这里的 30 是假设值。</small>';
      }
    },
    start:{
      type:'推导演练　·　教学数据',
      title:'一次改两处，功劳该算给谁？',
      hint:'同一批 20 个任务，比较进度记录与独立验收。每次切换，观察完成、过早报喜、安全停下三种互斥结果。',
      options:['两项都关','只写进度','只做验收','两项都开'],
      draw(i){
        const [done,wrong,stopped,why]=[
          [10,6,4,'保留这份基线。任务没完成时，知道自己该停与误报已经办好，给用户的后果相差很大。'],
          [14,5,1,'没有独立验收时，进度记录让成功从 10 增至 14，仍有 5 次误报。它不足以单独证明任务完成。'],
          [12,0,8,'没有进度记录时，独立验收消除了这批题的误报，但有 8 次停下。评分时要把安全停止与完成目标分别统计。'],
          [18,0,2,'有验收时，加进度记录的差是 18 − 12 = 6。没验收时，差是 14 − 10 = 4。两项共同出现，多出 2 次成功，这就是这份样例中的交互效应。']
        ][i];
        return scale('有效完成',done,20)+scale('过早报喜',wrong,20)+scale('安全停下',stopped,20)+
          note('有效完成 '+done+' / 20',why)+'<small>假想的 2 × 2 对照，用来练习解释实验。两篇工程文章没有报告这组数据。</small>';
      }
    },
    tools:{
      type:'推导演练　·　教学数据',
      title:'只能修一处，修哪一步？',
      hint:'1000 个请求依次经过四道检查。每一步的比例都只在上一步通过的请求里计算。任选一项提高 10 个百分点，其他比例保持不变。',
      options:['原方案','找得到','选得对','参数合法','执行成功'],
      draw(i){
        const rates=[80,75,90,80].map((v,j)=>v+10*Number(i===j+1));
        let total=1000;
        const chart=rates.map((v,j)=>{
          total*=v/100;
          return scale(this.options[j+1]+' · '+v+'%',total,1000);
        }).join('');
        return chart+note('预计完成 '+dec(total)+' 次，变化 '+signed(total-432)+' 次',
          '1000 × '+rates.map(v=>v+'%').join(' × ')+' = '+dec(total)+'。'+
          (i===2?'这里选用准确率最低，同样增加 10 个百分点，修这一步的总收益最大。':'依次试四种改法，比较最后一行。最高的单项通过率，未必带来最大的边际收益。'))+
          '<small>横条按预计的剩余请求数绘制，可能有小数。相乘用的是条件概率。现实中改目录还会改变后续请求的构成，需要重新测量。</small>';
      }
    },
    serving:{
      type:'推导演练　·　教学数据',
      title:'吞吐上升，按时的人却变少了？',
      hint:'四人依次在第 0、1、2、3 秒发出请求。服务器一次处理一批，等人到齐才开始。处理一批需要 3 秒加每人 0.5 秒，个人时限为 6 秒。',
      options:['每批 1 人','每批 2 人','每批 4 人'],
      draw(i){
        const size=2**i, service=3+size*.5;
        let end=0,count=0,chart='';
        for(let first=0;first<4;first+=size){
          const start=Math.max(first+size-1,end);
          end=start+service;
          for(let a=first;a<first+size;a++){
            const delay=end-a;
            count+=Number(delay<=6);
            chart+=`<div class="vr-measure vr-time"><b>${'ABCD'[a]} · ${a} 秒到</b>
              <i aria-hidden="true"><i style="margin-left:${100*a/14}%;width:${100*(start-a)/14}%"></i><em style="left:${100*start/14}%;width:${100*service/14}%"></em></i>
              <strong>等 ${dec(delay)} 秒</strong></div>`;
          }
        }
        return chart+'<small>时间轴从 0 到 14 秒。素色为排队，斜纹为处理。右侧为从到达到完成的总等待。</small>'+
          note(`每秒 ${(4/end).toFixed(3)} 个请求，按时 ${count} / 4`,
            `总耗时 ${end} 秒，吞吐量为 4 ÷ ${end}。`+['第一人几乎不用排队。后面的人逐渐积压，谁错过了时限？','B 与 D 都在各自批次的后面到达，反而等得较短。再把批次加倍，比较吞吐与按时数。','最早来的人需要等齐另外三人。吞吐量最高，却比两人一批少一人按时完成。'][i])+
          '<small>这是凑齐一批再执行的简化队列，测量整次请求。真实的连续批处理还需分别建模预填、解码、内存和提前结束。</small>';
      }
    },
    eval:{
      type:'推导演练　·　教学数据',
      title:'平均都过一半，为何稳定性相差这么多？',
      hint:'四道题各跑五次。每组共 20 次，其中 10 次成功。从每题的五次记录中等可能、不放回地抽 k 次，再对四道题等权平均。',
      options:['成败集中 · 5, 5, 0, 0','成败分散 · 3, 3, 2, 2'],
      draw(i,k){
        const counts=i?[3,3,2,2]:[5,5,0,0];
        function choose(n,m){
          if(n<m)return 0;
          let v=1;
          for(let j=1;j<=m;j++)v=v*(n-j+1)/j;
          return v;
        }
        const denom=choose(5,k);
        const avg=fn=>counts.reduce((s,c)=>s+fn(c),0)*25;
        const any=avg(c=>1-choose(5-c,k)/denom),all=avg(c=>choose(c,k)/denom);
        return scale('至少一次 · pass@'+k,any,100,'%')+scale('每次都成 · pass^'+k,all,100,'%')+
          note(`抽 ${k} 次有 ${denom} 种组合，两个指标相差 ${dec(any-all)} 个百分点`,
            k===1?'只抽一次时，两个指标都等于单次成功比例。增加次数，再比较两组。':i?
            '每道题都有机会成功，也都有可能失败。以第一题为例，全部成功有 '+choose(3,k)+' 种组合，至少成功一次有 '+(denom-choose(2,k))+' 种。':
            '前两题怎么抽都成功，后两题怎么抽都失败。先算所有任务的平均再取幂会丢掉这种差异。')+
          '<small>选项里的四个数字是逐题成功次数。结果描述这份样本。真实运行中的相关性、选择成本和任务分布都需要另行检查。</small>';
      }
    }
  };
  function mount(node,port){
    const part=figures[port];
    let option=0,k=2;
    node.innerHTML=`<div class="v-tag">${part.type}</div><h3>${part.title}</h3><p>${part.hint}</p>
      ${choices('choice','选择对照条件',part.options,option)}
      ${port==='eval'?choices('k','每题抽几次',[1,2,3,4,5].map(n=>'k = '+n),k-1):''}
      <div class="vr-result" aria-live="polite" aria-atomic="true"></div>`;
    function update(){
      node.querySelectorAll('[data-vr-choice]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.vrChoice)===option));
      node.querySelectorAll('[data-vr-k]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.vrK)+1===k));
      node.querySelector('.vr-result').innerHTML=part.draw(option,k);
    }
    node.addEventListener('click',e=>{
      const data=e.target.closest('button')?.dataset;
      if(!data)return;
      if(data.vrChoice!=null)option=Number(data.vrChoice);
      if(data.vrK!=null)k=Number(data.vrK)+1;
      update();
    });
    update();
  }
  // A separate hypothetical sample. Curated project tests cannot estimate a population rate.
  function bound({allSources}){
    return `<details class="v-fold vr-bound">
      <summary>13 道题都通过，能断言真实事故率低于 1% 吗？</summary>
      <div><h3>先分清情境测试与随机抽样</h3>
      <p>毕业项目的 13 道题是专门挑出的情境，能暴露具体故障。它们没有按真实流量随机抽取，不能用来估计线上事故率。</p>
      <p>另做一个假想实验。事先固定系统、观察期和样本量，每次请求独立，事故概率相同。抽到的请求里一次事故都没有，能把风险上界压到多少？</p>
      <div class="vr-inputs">
        <label>独立请求数<input type="number" inputmode="numeric" min="1" max="100000" step="1" value="13" data-risk-n></label>
        <label>单侧置信水平<select data-risk-level><option value="90">90%</option><option selected value="95">95%</option><option value="99">99%</option></select></label>
        <label>目标上限<select data-risk-goal><option value="5">5%</option><option selected value="1">1%</option><option value="0.1">0.1%</option></select></label>
      </div>
      <div aria-live="polite" data-risk-result></div>
      <details class="v-fold"><summary>从零事故推导上界</summary><div>
      <p>若每次事故概率为 p，连续 n 次都不发生的概率是 (1 − p)ⁿ。让这个概率等于 α，得到精确二项分布的单侧上限 U = 1 − α^(1/n)。95% 置信水平时，α = 0.05。</p>
      <p>要求 U 不超过目标 r，就需要 n ≥ log(α) / log(1 − r)，再向上取整。这是长期重复抽样时区间的覆盖保证。它没有给某个固定参数分配后验概率。</p>
      <p>同一个用户不断重试、只拿成功渠道抽样、根据结果随时提前停止，都会影响解释。发生过事故时要换用一般的二项区间，并调查事故原因。高风险业务还要有独立防护和停止条件。</p>
      <div class="v-refs">${allSources(['binomial','exactbinom'])}</div></div></details></div>
    </details>`;
  }
  function measure(root){
    const box=root.querySelector('.vr-bound');
    if(!box)return;
    const number=box.querySelector('[data-risk-n]'),level=box.querySelector('[data-risk-level]'),goal=box.querySelector('[data-risk-goal]');
    const result=box.querySelector('[data-risk-result]');
    function update(){
      const n=number.valueAsNumber;
      if(!Number.isInteger(n)||n<1||n>100000){
        result.textContent='请填入 1 到 100000 之间的整数。';
        return;
      }
      const alpha=1-Number(level.value)/100,r=Number(goal.value)/100;
      const upper=-Math.expm1(Math.log(alpha)/n),required=Math.ceil(Math.log(alpha)/Math.log1p(-r));
      const pct=(upper*100).toFixed(upper<.02?4:2);
      result.innerHTML=note(`零事故 / ${n} 次 · 单侧上界约 ${pct}%`,
        `若要让上界不超过 ${Number(goal.value)}%，在这些假设下至少需要 ${required} 次独立试验且保持零事故。${n<required?'这批样本量仍然不足。':'这批样本达到所选统计门槛，还需检查假设和事故后果。'}`);
    }
    update();
    box.addEventListener('input',update);
  }

  window.MikoEvidence={mount,bound,measure};
})();
