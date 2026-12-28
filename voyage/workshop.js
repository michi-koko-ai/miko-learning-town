// A browser replay of Python output collected at build time. No browser code execution.
(() => {
  'use strict';
  const {workshops, ports, comparisons} = window.MikoBook;
  const file = (key,ext,label)=>`<a class="v-link" href="voyage/notebooks/${key}.${ext}" download="miko-${key}.${ext}">${label} ↓</a>`;
  const vocabulary = {
    start: 'round 是第几次决策。action 只是提议，verified 表示回执已通过核对。',
    tools: 'orders 每行依次为票号、用户、意图号和票数。只有演示程序能看见故障发生在何处。',
    memory: 'published 表示旧作业是否写回。answer 是对用户的回答，stale_copy 表示仍有失效摘要。',
    serving: 'weights 是该位置的注意力权重。最后一行的两份输出越接近，max_abs_error 越小。显示时做了舍入。',
    plan: 'started 是此刻开工的任务，finish_at 是预计结束时刻，waiting 表示输入已齐却未分到执行位。',
    eval: 'any 是至少成功一次的比例，all 是全部成功的比例。最后的 pooled_power 只用于演示先混合再取幂的误差。'
  };
  // Highlight after splitting tokens, so all source text passes through the HTML escaper.
  function paintCode(lines,lo,hi,esc){
    const tokens=/"[^"\n]*"|'[^'\n]*'|#[^\n]*|\b(?:def|return|in|is|True|False|None|if|else|for|from|while|as|import|with|raise|try|except|finally|and|or|not|assert|class)\b/g;
    return lines.slice(lo-1,hi).map((line,n)=>{
      let end=0, html='';
      for(const match of line.matchAll(tokens)){
        html+=esc(line.slice(end,match.index));
        const word=match[0],style=word.startsWith('#')?'note':/^['"]/.test(word)?'string':'key';
        html+=`<span class="vw-${style}">${esc(word)}</span>`;
        end=match.index+word.length;
      }
      return `<span class="vw-line"><i aria-hidden="true">${lo+n}</i><span>${html+esc(line.slice(end))}</span></span>`;
    }).join('\n');
  }
  function render(page,key,h) {
    const {tag,heading,esc,num,disclosure,featureNav,to,allSources} = h;
    const entry=workshops[key], port=ports[key][0], options=Object.keys(entry.runs);
    let track=entry.focus, step=0;
    const selected=()=>entry.runs[options[track]];
    page.innerHTML=`${featureNav('workshop')}
      <div class="vw-intro">${tag('代码工坊　/　Python 3.10+　·　可选')}
      ${heading('看懂记录，改一行代码验证它')}
      <p>可以直接在这里看运行记录，也可以下载练习，在自己的 Python 环境里补一行代码、改一组输入。不需要密钥或第三方模型。</p></div>
      <div class="v-filter vw-selector" aria-label="选择岛屿实验">${Object.keys(workshops).map(k=>`<a href="#workshop/${k}" ${key===k?'aria-current="page"':''}>${ports[k][0]}</a>`).join('')}</div>
      <section class="vw-demo v-${key}"><div class="vw-title">${tag(port+'　/　'+entry.title)}
      <h2>${entry.question}</h2><p>${entry.premise}</p></div>
      <div class="vw-cases" role="group" aria-label="实验输入">
        ${options.map((opt,i)=>`<button data-vw-case="${i}">${esc(opt)}</button>`).join('')}
      </div>
      <div class="vw-steps"><div data-vw-list></div>
        <section class="vw-output"><div aria-live="polite" data-vw-output></div>
        <div class="vw-buttons"><button data-vw-nav="prev">← 上一步</button><button data-vw-nav="next">下一步 →</button></div>
        <p class="v-muted">${vocabulary[key]}</p></section>
      </div>
      <details class="vw-source"><summary>对照当前步骤的 Python 源码</summary><div data-vw-code></div></details>
      <p class="v-muted">以上记录由站点构建时运行配套的 Python 程序生成。切换情境会重放相应的结果，页面不会执行你输入的代码。</p></section>
      <div class="v-compare vw-assignment"><div>
        <h2>换个输入，结论还成立吗？</h2>
        <div class="v-transfer"><b>先写下不能破坏的条件</b>${entry.invariant}</div>
        <p>${entry.guide}</p>
        <h3>轮到你动手</h3><p>${entry.task}</p>
        ${disclosure('加一道能难住自己的题',`<p>${entry.stretch}</p>`)}
        <h3>这份代码没证明什么？</h3><p>${entry.limit}</p>
        <div class="v-line">${to(entry.lesson,'重看主课') }${to(entry.lab,'换成交互图试试') }</div></div>
        <aside><div class="v-tip">${tag('离线作业　/　'+key+'.py')}
          <h3>一个练习，一份参考实现</h3>
          <p>在 Jupyter 中打开练习本，找到 TODO，填好代码后依次执行所有单元。或者下载参考程序，在文件所在目录运行。</p>
          <code>python3 miko-${key}.py</code>
          <div class="vw-files">${file(key,'ipynb','练习本 .ipynb') }${file(key,'py','参考程序 .py') }</div>
        </div>
        <h3>原文与方法</h3><div class="v-refs">${allSources(entry.sources)}</div></aside>
      </div>
      <div class="v-tail">${to('research/'+(comparisons.findIndex(row=>row[0]===key)+1),'对照本岛研究') }${to('project','把方法用到毕业项目','v-primary')}</div>`;
    const part=sel=>page.querySelector(sel);
    function paintCase(){
      page.querySelectorAll('[data-vw-case]').forEach(el=>el.setAttribute('aria-pressed',Number(el.dataset.vwCase)===track));
      part('[data-vw-list]').innerHTML=selected().map(([fn,desc],n)=>`<button data-vw-step="${n}" aria-label="${num(n+1)} · ${esc(desc)}">
        <small>${num(n+1)}</small><span>${esc(desc)}</span><i aria-hidden="true">›</i></button>`).join('');
      paintStep();
    }
    function paintStep(){
      const events=selected();
      const [fn,label,data]=events[step], [a,b]=entry.functions[fn];
      part('[data-vw-output]').innerHTML=`${tag(num(step+1)+' / '+num(events.length)+'　·　'+fn+'()')}
        <h3>${esc(label)}</h3><pre><code>${esc(JSON.stringify(data,null,2))}</code></pre>`;
      part('[data-vw-code]').innerHTML=`<div class="vw-fileline">${key}.py　/　行 ${a}–${b}</div>
        <pre><code>${paintCode(entry.code,a,b,esc)}</code></pre>`;
      part('[data-vw-nav="prev"]').disabled=!step;
      part('[data-vw-nav="next"]').disabled=step===events.length-1;
      page.querySelectorAll('[data-vw-step]').forEach(btn=>{
        if(Number(btn.dataset.vwStep)===step)btn.setAttribute('aria-current','step');
        else btn.removeAttribute('aria-current');
      });
    }
    function act(e) {
      const button=e.target.closest('button');
      if(!button || !page.contains(button))return;
      const {vwCase:choice,vwStep:jump,vwNav:dir}=button.dataset;
      if(choice!=null){
        track=Number(choice);step=0;paintCase();
      }else if(jump!=null||dir) {
        step=jump!=null?Number(jump):step+(dir==='next'?1:-1);
        step=Math.max(0,Math.min(step,selected().length-1));paintStep();
        if(button.disabled)part('[data-vw-nav]:enabled')?.focus({preventScroll:true});
        if(matchMedia('(max-width:760px)').matches) part('.vw-output').scrollIntoView({block:'nearest'});
      }
    }
    paintCase();
    page.addEventListener('click',act);
    return ()=>page.removeEventListener('click',act);
  }
  window.MikoWorkshop={render};
})();
