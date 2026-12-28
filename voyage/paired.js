// Compare two historical submissions by instance id. All rows ship with the page.
(() => {
  'use strict';
  const groups=['两边都有','仅 A 列入','仅 B 列入','两边都没有'];
  const names=['A · SWE-agent','B · OpenHands'];
  const rows=window.MikoBook.bench.map(([id,a,b])=>({
    id, repo:id.slice(0,id.lastIndexOf('-')).replace('__','/'),
    bin:(a==='resolved'?0:2)+(b==='resolved'?0:1), missing:a==='no_logs'||b==='no_logs'
  }));
  const repositories=[...new Set(rows.map(row=>row.repo))];
  const round=n=>String(Number(n.toFixed(2)));
  const signed=n=>(n>0?'+':'')+round(n);
  const subset=(pool,repo)=>repo?pool.filter(row=>row.repo===repo):pool;
  const stats=pool=>{
    const cells=groups.map((_,i)=>pool.filter(row=>row.bin===i));
    const [common,onlyA,onlyB,neither]=cells.map(group=>group.length);
    const n=pool.length,a=common+onlyA,b=common+onlyB;
    return {cells,common,onlyA,onlyB,neither,n,a,b,diff:100*(b-a)/n,changed:onlyA+onlyB};
  };
  const marks=group=>`<span class="vb-dots" aria-hidden="true">${group.map(row=>
    `<i class="${row.missing?'vb-missing':''}"></i>`).join('')}</span>`;
  const selectOptions=(all,esc)=>repositories.map(k=>
    `<option value="${esc(k)}">${esc(k)} · ${subset(all,k).length} 题</option>`).join('');
  function render(page,{heading,tag,disclosure,allSources,to,featureNav,esc,picture}){
    page.innerHTML=`${featureNav('research')}
    <div class="vb-page v-eval">
      <div class="vb-top">
        <div>${tag('公开数据实作　/　SWE-bench Verified　·　2025 年 5 月')}
          ${heading('都解出 28 道，是同一批题吗？')}
          <p>两套智能体用同一版 Claude Sonnet 4 修复软件问题，每题各尝试一次。先挑出 Sphinx 的 44 道题，A 和 B 的解决清单里各有 28 道。</p>
        </div>${picture('eval','Michi 和 Koko 在评测岛核对记录')}
      </div>
      <section class="vb-bet">
        <h2>只看两个总分，最少有几道题肯定重合？</h2>
        <div class="vb-answers" role="group" aria-label="预测重合下限">${[0,12,28].map(n=>
          `<button type="button" class="v-neutral" aria-pressed="false" data-vb-bet="${n}">${n} 道</button>`).join('')}</div>
        <p data-vb-feedback aria-live="polite">先猜一猜，再用下面的清单核对。A 是 SWE-agent，B 是 OpenHands。</p>
      </section>

      <section class="vb-lab" aria-label="两份清单的逐题比较">
        <div class="vb-controls">
          <div>${tag('01　/　逐题匹配')}<h2>把题号对齐</h2></div>
          <label>选择任务范围<select data-vb-repo><option value="">全部 12 个仓库 · 500 题</option>${selectOptions(rows,esc)}</select></label>
          <button type="button" class="v-neutral" data-vb-all>看全部 500 题</button>
        </div>
        <div class="vb-choices" role="group" aria-label="缺失记录的处理">
          <button type="button" data-vb-policy="0" aria-pressed="true">保留所有题号</button>
          <button type="button" data-vb-policy="1" aria-pressed="false">两边同时去掉缺日志题</button>
        </div>
        <p class="v-muted">每个点代表一道题，按是否出现在两份 resolved 清单中分组。选一组查看题号。空心点标记缺少日志的记录。</p>
        <div data-vb-rates class="vb-rates" aria-live="polite"></div>
        <div class="vb-matrix">
          <div data-vb-cells class="vb-cells" role="group" aria-label="按解决清单分成四组"></div>
          <aside data-vb-info class="vb-info"></aside>
        </div>
        <div class="vb-findings" data-vb-summary aria-live="polite"></div>
      </section>

      <section class="vb-weigh">
        ${tag('02　/　改变权重')}<h2>一张票投给一道题，还是一个仓库？</h2>
        <p>重新看全部 12 个仓库。Django 有 231 道题，Flask 只有 1 道。第一种算法先把题合起来，第二种先算每个仓库的解决率，再平均这 12 个数。</p>
        <div class="vb-choices" role="group" aria-label="全部仓库的加权方式">
          <button type="button" data-vb-weight="0" aria-pressed="true">每道题等权</button>
          <button type="button" data-vb-weight="1" aria-pressed="false">每个仓库等权</button>
        </div>
        <div data-vb-weighted aria-live="polite"></div>
        <p class="v-muted">两种算法都沿用上面的缺失处理。真实业务若有自己的任务频率与错误代价，还要另算目标分布下的结果。</p>
      </section>

      <section class="vb-audit">
        ${tag('03　/　追查来源')}<h2>同一份提交，为什么有两个总数？</h2>
        <div class="vb-proof">
          <div><h3>提交说明写着 345</h3><p>打开 A 的说明，找到 “result” 那一行。它记载了 345 / 500。再数同一快照中逐题结果的唯一编号，只有 333 个。12 个仓库的汇总也加出 333。</p>
          <div class="v-refs">${allSources(['sweSummary','sweRun','sweTotals'])}</div></div>
          <div><h3>有一题缺了日志</h3><p>B 有 352 个解决编号。另有一道 psf__requests-1142 被标为 no_logs，A 列出了这题。分别保留与剔除它，比较两次差值。缺日志无法证明修复本身错了。</p>
          <div class="v-refs">${allSources(['openSummary','openRun','openTotals'])}</div></div>
        </div>
        <p><b>本课采用逐题清单。</b>它可以按编号对齐，也与分仓库汇总一致。仅凭这份快照无法确定 A 两个数字差异的原因。若要复核，应继续查同一运行的版本、原始日志与评分环境。</p>
        ${disclosure('数据怎样来的？我能复算吗？',`<p>题号取自 SWE-bench Verified 的 test 切分，数据版本 c104f840。提交快照取自 SWE-bench/experiments 的 40f164d5。两个提交均标注 Claude Sonnet 4 的 2025-05-14 版本，每题一次。表中只含题号与清单标签。</p>
          <p>把下面两个文件放在同一目录，运行 <code>python3 paired.py</code>。加 <code>--repo sphinx-doc/sphinx</code> 只看开场的题。加 <code>--complete</code> 看缺日志对结果的影响。用 Python 3.10 或以上版本，无需安装其他包。</p>
          <p>CSV 的 resolved 表示列入清单，no_logs 表示标注缺日志，not_listed 表示未列在前两项中。统计量四舍五入到最多两位小数，差值用未舍入数据计算。脚本还支持传入原始清单做逐题核对。</p>
          <div class="v-refs">${allSources(['sweData','eval.s8'])}</div>`)}
        <div class="v-line"><a class="v-primary" download="paired.csv" href="voyage/paired.csv">下载 500 行 CSV ↓</a>
          <a class="v-link" download="paired.py" href="voyage/paired.py">下载 Python 复算脚本 ↓</a></div>
      </section>

      <section class="vb-finish">
        ${tag('04　/　审稿人的最后一问')}<h2>可以据此给运行框架排名吗？</h2>
        <p>还缺少统一预算、工具配置和多轮重复。只知道这两次提交在哪些题上不同，很难把差异单独归给某个组件。两套清单的并集也不等于某个真实系统的能力，系统事前还不知道该选谁。</p>
        <p>2026 年 2 月，OpenAI 回查了 138 道 o3 未能稳定解决的题，报告其中至少 59.4% 存在测试或题目描述问题，并讨论训练数据污染。这个比例来自刻意筛选的难题，不能套给全部 500 道。</p>
        <div class="v-refs">${allSources(['sweReview'])}</div>
        ${disclosure('课后挑战 · 你会挑哪一批题做新实验？',`<p>先选一组只有一边解决的题，再选同仓库、难度相近、两边都通过的对照。人工审查标准后固定模型、预算、工具和运行环境，只改待测机制。跨多个独立任务重复，按题报告差异和成本，补一批未参与选型的新题。</p>
        <p>用旧题查原因，用独立新题估计收益。若只挑表现差异最大的题来宣称整体提升，就再次引入了选择偏差。</p>`)}
        <div class="v-line">${to('project','回到毕业项目','v-primary')}${to('research/6','对读评测研究')}${to('eval.2.insight','检查评分器')}</div>
      </section>
    </div>`;
    const root=page.querySelector('.vb-page');
    const find=s=>root.querySelector(s);
    const select=find('[data-vb-repo]');
    select.value='sphinx-doc/sphinx';
    let trim=0,macro=0,category=1;
    const choose=(key,n)=>root.querySelectorAll('[data-vb-'+key+']').forEach(b=>
      b.setAttribute('aria-pressed',String(Number(b.getAttribute('data-vb-'+key))===n)));
    function detail(stat){
      const list=stat.cells[category];
      const hasGap=list.some(r=>r.missing);
      find('[data-vb-info]').innerHTML=`<h3>${groups[category]} · ${list.length} 道</h3>
        <p>${['两份解决清单中都出现了相同的题号。','只在 SWE-agent 的解决清单里出现。','只在 OpenHands 的解决清单里出现。','在两份解决清单里都没找到这个编号。'][category]}</p>
        ${list.length?`<ul class="vb-list" aria-label="该组题号" tabindex="0">${list.map(r=>`<li>${esc(r.id)}${r.missing?'<b> B 缺日志</b>':''}</li>`).join('')}</ul>`:'<p>此范围内没有这一类题。</p>'}
        ${hasGap?'<p class="v-muted">有一题 B 缺日志。试试同时去掉这道题。</p>':''}`;
    }
    const pool=()=>trim?rows.filter(r=>!r.missing):rows;
    function weighted(){
      const all=pool(),whole=stats(all);
      const sets=macro?repositories.map(k=>stats(subset(all,k))):[whole];
      const mean=key=>100*sets.reduce((t,s)=>t+s[key]/s.n,0)/sets.length;
      const a=mean('a'),b=mean('b');
      find('[data-vb-weighted]').innerHTML=`<div class="vb-bars">${[a,b].map((v,i)=>`<div>
        <b>${names[i]}</b><span aria-hidden="true"><i style="width:${v}%"></i></span><strong>${round(v)}%</strong></div>`).join('')}</div>
        <p><b>B 减 A 为 ${signed(b-a)} 个百分点。</b>${macro?'每个仓库占 1 / 12。只含一道题的仓库现在跟含 231 道题的仓库权重相同。':
          `共 ${all.length} 道。Django 占 ${round(23100/all.length)}%，这里的表现会大幅改变总分。`}</p>`;
    }
    function redraw(){
      const k=select.value,stat=stats(subset(pool(),k));
      const {n,a,b,changed,onlyA,onlyB,common,diff,cells}=stat;
      find('[data-vb-rates]').innerHTML=[a,b].map((v,i)=>
        `<div><span>${names[i]}</span> <b>${v} / ${n}</b> <small>${round(100*v/n)}%</small></div>`).join('');
      find('[data-vb-cells]').innerHTML=cells.map((list,i)=>`<button type="button" data-vb-group="${i}" aria-pressed="${i===category}">
        <span class="vb-label"><b>${groups[i]}</b><strong>${list.length}</strong></span>${marks(list)}</button>`).join('');
      find('[data-vb-summary]').innerHTML=`<h3>共同解决 ${common} 道，有 ${changed} 道的记录不同。</h3>
        <p>净差是 ${onlyB} − ${onlyA} = ${b-a} 道，B 减 A 的解决率相差 ${signed(diff)} 个百分点。只看净差会漏掉相反方向的变化。把两份清单合并去重，有 ${a+b-common} 个编号。</p>
        <p class="v-muted">${k&&k!=='psf/requests'?'该仓库没有标记缺日志的题，切换处理方式不会改变这组记录。':trim?'两边同时排除了 psf__requests-1142。这个选择改变了问题的范围。':'psf__requests-1142 缺少 B 的日志。这里保留它，按未列入 B 的解决清单计。'}</p>`;
      detail(stat);
      weighted();
    }
    select.addEventListener('change',redraw);
    root.addEventListener('click',e=>{
      const btn=e.target.closest('button');
      if(!btn)return;
      const d=btn.dataset;
      if(d.vbBet!==undefined){
        choose('bet',Number(d.vbBet));
        find('[data-vb-feedback]').textContent=({
          0:'如果完全不重合，就需要 56 道不同的题。这里只装得下 44 道，至少要重合 12 道。',
          12:'对。28 + 28 − 44 = 12，这只是下限。两边可能完全重合，实际重合多少还得对题号。',
          28:'28 是可能的上限。让两份清单尽量错开，44 个位置仍要容纳 56 个记录，至少重合 12 道。'
        })[d.vbBet];
      }else if(d.vbAll!==undefined){
        select.value='';redraw();
      }else if(d.vbPolicy!==undefined){
        trim=Number(d.vbPolicy);choose('policy',trim);redraw();
      }else if(d.vbWeight!==undefined){
        macro=Number(d.vbWeight);choose('weight',macro);weighted();
      }else if(d.vbGroup!==undefined){
        category=Number(d.vbGroup);choose('group',category);detail(stats(subset(pool(),select.value)));
      }
    });
    redraw();
  }
  window.MikoPaired={render};
})();
