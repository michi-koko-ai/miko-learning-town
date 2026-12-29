// Lecture 02. Every number is either computed locally, a fixed classroom example,
// or explicitly attributed in the reading. No remote model or persisted answers.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const change = (id, fn) => $(id).addEventListener('input', fn);
  const click = (id, fn) => $(id).addEventListener('click', fn);
  const val = id => Number($(id).value);
  const write = (id, text) => { $(id).textContent = text; };
  const fmt = n => n.toLocaleString('en-US');
  const pct = n => (n * 100).toFixed(1) + '%';
  const fixed = n => (Math.abs(n) < .005 ? 0 : n).toFixed(2);
  const sum = nums => nums.reduce((a,b) => a+b,0);
  const normalize = values => {
    const total = sum(values);
    return values.map(x => x/total);
  };
  const softmax = scores => {
    const max = Math.max(...scores);
    return normalize(scores.map(x => Math.exp(x-max)));
  };
  function pressed(key, value) {
    all(`button[data-${key}]`).forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset[key] === String(value)));
    });
  }
  function group(key, action) {
    all(`button[data-${key}]`).forEach(button => button.addEventListener('click', () => {
      const value = button.dataset[key];
      pressed(key, value);
      action(value);
    }));
  }

  // Tokenization and conditional sampling, with a fixed pointer for comparisons.
  const pieces = {Michi:12, 把:25, 蓝票:31, 蓝:6, 票:9, 递给:57, Koko:82};
  function cut(size) {
    const tokens = ['Michi','把',...(size === 'large' ? ['蓝票'] : ['蓝','票']),'递给','Koko'];
    $('paper-cuts').innerHTML = tokens.map(t =>
      `<span class="${/蓝|票/.test(t) ? 'ticket-piece' : ''}">${t}<small>编号 ${pieces[t]}</small></span>`
    ).join('');
    write('piece-note', `这句话占 ${tokens.length} 格。${size === 'large' ?
      '「蓝票」有自己的编号，31。' : '「蓝」用 6，「票」用 9。字没多写，模型却多读一格。'}`);
  }
  group('vocab', cut);
  cut('large');
  let fresh = true;
  const options = ['海边','钟楼','教室','码头'];
  function distribution() {
    const heat = val('heat'), method = $('method').value;
    const greedy = method === 'greedy';
    const p = fresh ? [.55,.25,.15,.05] : [.15,.65,.15,.05];
    const unfiltered = softmax(p.map(x => Math.log(x)/heat));
    const ranking = p.map((_,i) => i).sort((i,j) => unfiltered[j]-unfiltered[i]);
    const keep = new Set();
    let cumulative = 0;
    for (const i of ranking) {
      keep.add(i);
      cumulative += unfiltered[i];
      if (greedy || (method === 'k' && keep.size === 2) || (method === 'p' && cumulative >= .8 - 1e-10)) break;
    }
    const odds = normalize(unfiltered.map((x,i) => keep.has(i) ? x : 0));
    // Keep the horizontal bands in word order when probabilities change.
    const pick = val('pin')/100;
    let end = 0;
    const chosen = odds.findIndex(x => (end += x) > pick + 1e-12);
    $('odds').innerHTML = options.map((name,i) =>
      `<div class="item-${i} ${chosen === i ? 'chosen' : ''}">
        <b>${name}</b><span><i style="width:${odds[i]*100}%"></i></span><strong>${pct(odds[i])}</strong>
      </div>`).join('');
    $('bands').innerHTML = odds.map((x,i) =>
      `<i class="item-${i}" style="width:${x*100}%"></i>`).join('');
    $('bands').style.setProperty('--marker', pick*100+'%');
    $('bands').classList.toggle('fixed', greedy);
    $('pin').disabled = $('heat').disabled = $('draw').disabled = greedy;
    write('heat-out', greedy ? '不抽签' : heat.toFixed(1));
    write('pin-out', greedy ? '无需指针' : val('pin')+'%');
    const how = greedy ? '只取第一名。' : `留下 ${keep.size} 个候选，指针落在「${options[chosen]}」。`;
    const check = chosen === 0 ? (fresh ? '和新场次表相符。' : '这次碰巧猜中，旧票本身无法证明新地点。') :
      fresh ? '这次抽到的地点和场次表不符，发信前还得核对。' : '旧票上的钟楼已经过期。换成新场次表试试，哪一格的机会变大了？';
    write('sampled', `「今晚七点，在${options[chosen]}见。」${how}${check}`);
  }
  group('clue', value => { fresh = value === 'fresh'; distribution(); });
  for (const id of ['heat','pin','method']) change(id, distribution);
  click('draw', () => { $('pin').value = Math.floor(Math.random()*100); distribution(); });
  distribution();

  // Five positions, two attention heads. Q=[1,1]. For a given head, K and V
  // come from the same inputs. A sign change in V need not alter QKᵀ.
  let at = 5, reversed = false, blue = true, eye = 'both';
  function head(id) {
    const isA = id === 'a';
    const keys = Array.from({length:5}, (_,j) => isA ?
      [j===0 || j===4 ? 2:0, j===0 && $('seats').checked ? 3:0] : [j===2 ? 4:0,0]);
    const sign = reversed ? -1 : 1;
    const values = isA ? [sign,0,0,0,-sign] : [0,0,blue ? 1:-1,0,0];
    const scores = keys.map((key,j) => j<at ? sum(key)/Math.sqrt(2) : -Infinity);
    const weights = softmax(scores);
    const output = sum(weights.map((w,i) => w*values[i]));
    return {keys,values,scores,weights,output};
  }
  function drawHead(id, model) {
    const x = at*100-50;
    $(id+'-fractions').innerHTML = model.weights.map((w,j) =>
      `<span class="${j>=at ? 'veiled' : ''}">${j<at ? pct(w):'遮住'}</span>`).join('');
    $(id+'-lines').innerHTML = model.weights.slice(0,at).map((w,j) => {
      const to = j*100+50;
      const width = (1.3+12*w).toFixed(2);
      const opacity = (.35+.65*Math.sqrt(w)).toFixed(2);
      return `<path d="M${x} 68 C${x} 28 ${to} 45 ${to} 6" fill="none" stroke="currentColor" stroke-width="${width}" opacity="${opacity}"/>
        <circle cx="${to}" cy="6" r="4" fill="currentColor"/>`;
    }).join('');
  }
  function lenses() {
    const seats = $('seats').checked;
    const giver = reversed ? 'Koko':'Michi', receiver = reversed ? 'Michi':'Koko';
    const ticket = blue ? '蓝票':'红票';
    const tokens = [giver,'把',ticket,'递给',receiver];
    const modelA = head('a'), modelB = head('b');
    const a = modelA.output, b = modelB.output;
    const stage = $('lenses');
    stage.dataset.eye = eye;
    stage.dataset.run = ['lens',at,reversed?'reverse':'forward',blue?'blue':'red',seats?'on':'off',eye].join('/');
    stage.dataset.description = `「${tokens.join('')}」读到第 ${at} 格。${seats?'带上':'去掉'}座号，看看两个注意力头（Attention Heads）各自读到了什么。`;
    write('repaint', blue ? '换成红票':'换成蓝票');
    pressed('eye',eye);
    pressed('at',at);
    all('[data-at]').forEach((btn,i) => {
      btn.querySelector('b').textContent = tokens[i];
      btn.classList.toggle('veiled', i>=at);
      btn.classList.toggle('red-ticket', i===2 && !blue);
      btn.setAttribute('aria-label', `${i+1}${tokens[i]}，读到第 ${i+1} 格${i>=at ? '，目前遮住' : ''}`);
    });
    drawHead('a',modelA);
    drawHead('b',modelB);
    const summary = [];
    if (eye!=='b') summary.push(Math.abs(a)<1e-9 ? '甲给两只猫的份额相同，正负正好抵消。' :
      `甲读到的名字偏向 ${giver}。`);
    if (eye!=='a') summary.push(at<3 ? '乙还看不到票。' : `乙读到${ticket}。`);
    write('eyes-read', `第 ${at} 格「${tokens[at-1]}」能读 ${at} 格。${summary.join('')}`);
    write('eyes-tip', at===5 ?
      (seats ? `这句话里，${receiver} 收到了${ticket}。试试只换票色，哪条线会变粗？再展开下面的算式看值。` :
        '两个名字都看得见，但这组数字已分不清谁排在前面。勾回「带上座号」，再看甲。') :
      `右边 ${5-at} 格的份额都是 0。你能看见纸片上的字，模型在这个位置不能用它们。点第五格再比。`);
    write('out-a', `${fixed(a)} · ${Math.abs(a)<1e-9 ? '抵消' : giver}`);
    write('out-b', `${fixed(b)} · ${at>=3 ? ticket : '未读到'}`);
    write('joined', `[ ${fixed(a)}, ${fixed(b)} ]`);
    write('mixed', `[ ${fixed(a+b)}, ${fixed(a-b)} ]`);
    const inspectA = $('inspect-head').value === 'a';
    const row = inspectA ? modelA:modelB;
    write('q-caption', `头${inspectA?'甲':'乙'} · 第 ${at} 格的查询 Q = [1, 1]`);
    $('q-math').innerHTML = tokens.map((tok,i) =>
      `<tr class="${i>=at?'veiled':''}"><th scope="row">${tok}</th><td>[${row.keys[i].join(', ')}]</td>
      <td>${i>=at?'遮住':fixed(row.scores[i])}</td><td>${pct(row.weights[i])}</td><td>${row.values[i]}</td></tr>`).join('');
    const products = row.weights.slice(0,at).map((w,i)=>`${fixed(w)} × ${row.values[i]<0?'(−1)':row.values[i]}`);
    write('q-equation', `按份额相加　${products.join(' ＋ ')} ≈ ${fixed(row.output)}。结果按未舍入的数计算。`);
  }
  group('at', n => { at = Number(n); lenses(); });
  group('eye', mode => {
    eye = mode;
    if (eye!=='both') $('inspect-head').value = eye;
    lenses();
  });
  click('swap', () => { reversed=!reversed; lenses(); });
  click('repaint', () => { blue=!blue; lenses(); });
  change('seats',lenses);
  change('inspect-head',lenses);
  function followLens() {
    const route = /^#lens\/([1-5])\/(forward|reverse)\/(blue|red)\/(on|off)\/(both|a|b)$/.exec(location.hash);
    if (!route) return;
    at = Number(route[1]);
    reversed = route[2] === 'reverse';
    blue = route[3] === 'blue';
    $('seats').checked = route[4] === 'on';
    eye = route[5];
    $('inspect-head').value = eye==='b'?'b':'a';
    lenses();
    $('lenses').scrollIntoView({block:'start'});
  }
  lenses();
  window.addEventListener('load', followLens, {once:true});
  window.addEventListener('hashchange', followLens);
  $('clock-marks').innerHTML = Array.from({length:12},(_,k)=>
    `<path d="M80 13V19" stroke="#466577" stroke-width="2" transform="rotate(${k*30} 80 80)"/>`).join('');
  function clock() {
    const angle = (val('shift')+1)*30;
    const delta = val('apart')*30;
    const rad = (angle-90)*Math.PI/180, end = rad+delta*Math.PI/180;
    const point = x => `${80+43*Math.cos(x)} ${80+43*Math.sin(x)}`;
    $('angle').setAttribute('d',`M80 80 L${point(rad)} A43 43 0 0 1 ${point(end)} Z`);
    $('hand-q').setAttribute('transform',`rotate(${angle+delta} 80 80)`);
    $('hand-k').setAttribute('transform',`rotate(${angle} 80 80)`);
    write('difference',`一起挪 ${val('shift')} 格，相隔 ${val('apart')} 格，夹角 ${delta}°。`);
  }
  change('shift',clock);
  change('apart',clock);
  clock();

  // Causal pairs count interactions, not seconds or memory allocations.
  function lengths() {
    const n = val('size'), pairs = n*(n+1)/2, cell=192/n;
    const rows = Array.from({length:n}, (_,i)=>i);
    write('size-out',n+' 格');
    $('pairs').innerHTML = rows.map(y => rows.map(x =>
      `<rect x="${4+x*cell}" y="${4+y*cell}" width="${cell*.9}" height="${cell*.9}" rx="${cell*.11}" fill="${x>y?'#e8e5d9':x===y?'#b94629':'#207d75'}"/>`
    ).join('')).join('');
    $('pairs').setAttribute('aria-label', `${n} 行，下三角共 ${pairs} 个可见位置对。`);
    const cols = Math.min(n,8), step=184/cols, lines=Math.ceil(n/cols);
    const rowsMarkup = rows.map(i => `<rect x="${8+i%cols*step+1}" y="${5+(4-lines)*11+23*Math.floor(i/cols)}" width="${step-3}" height="20" rx="3" fill="#277b73"/>`).join('');
    const record = Array.from({length:9},(_,i)=>
      `<rect x="${68+22*(i%3)}" y="${131+22*Math.floor(i/3)}" width="20" height="20" rx="2" fill="#b54b2f"/>`).join('');
    $('state').innerHTML = rowsMarkup +
      `<path d="M8 100Q100 102 100 123Q100 102 192 100M100 100V124" fill="none" stroke="#36726f" stroke-width="2"/>` + record;
    $('state').setAttribute('aria-label',`${n} 次更新，示意记录始终是 3 行 3 列。`);
    write('pair-count',`${fmt(pairs)} 对`);
    write('update-count',`${n} 次更新`);
    write('work-count',`读 ${n} 格，左边从 1 加到 ${n}，共 ${fmt(pairs)} 对。长度翻倍到 ${2*n} 格，左边要比 ${fmt(n*(2*n+1))} 对，右边只需更新 ${2*n} 次。`);
  }
  change('size',lengths);
  lengths();
  // RULER, table 3. Aligned models, mean accuracy across 13 tasks.
  const ruler = {
    llama:['Llama 3.1 8B',95.5,93.8,91.6,87.4,84.7,77.0],
    qwen:['Qwen2 72B',96.9,96.1,94.9,94.1,79.8,53.7],
    gpt:['GPT-4',96.6,96.3,95.2,93.2,87.0,81.2]
  };
  function plot(model) {
    const [name,...scores] = ruler[model];
    const labels = ['4K','8K','16K','32K','64K','128K'];
    const threshold = 85.6;
    const last = scores.findLastIndex(v=>v>=threshold);
    $('ruler-chart').innerHTML = scores.map((v,i) =>
      `<div class="column ${v<threshold?'below':''}"><b>${v.toFixed(1)}%</b><span><i style="height:${v}%"></i></span><small>${labels[i]}</small></div>`
    ).join('');
    write('ruler-note', `${name} 的标称窗口是 128K。平均准确率从 4K 的 ${scores[0].toFixed(1)}% 降到 128K 的 ${scores[5].toFixed(1)}%。这六档中，最长达标的是 ${labels[last]}，再加倍就只有 ${scores[last+1].toFixed(1)}%。`);
  }
  group('model',plot);
  plot('llama');

  function losses() {
    const p=val('prob')/10000, ln=-Math.log(p), log=-Math.log10(p);
    pressed('prob',val('prob'));
    write('prob-out',(p*100).toFixed(2)+'%');
    $('loss-bar').style.width=100*ln/Math.log(10000)+'%';
    write('loss-out',ln.toFixed(3));
    write('how-loss',`概率 ${(p*100).toFixed(2)}%。用自然对数是 ${ln.toFixed(3)}，用常用对数是 ${log.toFixed(3)}。${p<.5?'再把概率调高，看看扣分条会不会缩短。':'模型给正确答案留的份额越多，扣分就越少。'}`);
  }
  group('prob',n => { $('prob').value=n; losses(); });
  change('prob',losses);
  losses();
  function grade() {
    const hold = $('require-hold').checked;
    all('#graded b').forEach((label,i)=>{
      const ok = i===1 || i===0 && !hold;
      label.textContent=ok?'得 1 分':'得 0 分';
      label.classList.toggle('low',!ok);
    });
    write('grader-note',hold ?
      '只有第二份同时满足两个条件。检查加了一项，三份草稿本身都没改。' :
      '只看地点，抢先发送和按要求等待都能得满分。这个检查漏掉了用户的要求。');
  }
  change('require-hold',grade);
  grade();

  // The first sampled token is available from the last row of prefill.
  // A sampled token gets its own KV entry only after it is fed back in.
  const prompt = ['A17','今晚','七点','在'];
  const reply = ['海边','放映场','见','。'];
  const words = prompt.concat(reply);
  let step = 0;
  function meter(id, amount, max) {
    $(id).innerHTML = `<i style="width:${100*amount/max}%"></i>`;
  }
  function machine() {
    const use = $('kv').checked;
    const done = step===reply.length;
    const n = step ? prompt.length+step-1 : 0;
    const reused = use && step>1 ? n-1 : 0;
    const withCache = n;
    const withoutCache = prompt.length*step+step*(step-1)/2;
    const state = i => !step ? i<prompt.length ? 'ready-cell':'empty-cell' :
      i<reused ? 'cached' : i<n ? 'new-cell' : i===n ? 'emitted':'empty-cell';
    const labels = {'ready-cell':'已给','empty-cell':'空白',cached:'复用','new-cell':'计算',emitted:'选出'};
    $('machine').innerHTML=words.map((word,i)=>{
      const cls=state(i);
      return `<span class="${cls}"><b>${cls==='empty-cell'?'·':word}</b><small>${labels[cls]}</small></span>`;
    }).join('');
    for (const [id,key] of [['key-row','K'],['value-row','V']]) {
      $(id).innerHTML=words.map((_,i)=>`<span class="${i<n && use ? state(i) : 'empty-cell'}">${i<n && use ? key+(i+1) : '·'}</span>`).join('');
    }
    $('step-prev').disabled=!step;
    $('step-first').disabled=!step;
    write('step-next',!step?'先读整行':done?'再走一遍':'再写一格');
    write('decode-phase',`${step} / 4　${step===0?'输入已经备好':step===1?'预填充 Prefill · 选出首格':'解码 Decode · 选出第 '+step+' 格'}`);
    const explain = !step ? '点「先读整行」。四格都已知，第一轮可以一起读。' :
      step===1 ? '四格输入一起算。最后一格「在」给出下一格的候选，先选出「海边」。这次还没把「海边」送回模型。' :
      (use ? `复用前 ${reused} 格的键和值。这轮只送入「${words[n-1]}」，` :
        `关了缓存，这轮重读前 ${n} 格，读到「${words[n-1]}」，`) +
      `选出「${words[n]}」。${done?'四格都写完了。句号没有再送回去。':''}`;
    write('decode-note',explain + (!use && step ? '本轮用完就丢，不保留记录。' : ''));
    meter('with-cache',withCache,22);
    meter('without-cache',withoutCache,22);
    write('with-total',withCache+' 格');
    write('without-total',withoutCache+' 格');
  }
  click('step-first',()=>{ step=0; machine(); });
  click('step-next',()=>{ step=step===reply.length ? 1:step+1; machine(); });
  click('step-prev',()=>{ step=Math.max(0,step-1); machine(); });
  change('kv',machine);
  machine();
  change('cache-size',()=>{
    const n=val('cache-size');
    write('cache-out',fmt(n));
    write('cache-bytes',`${fmt(n)} 格 × 131,072 字节 ＝ ${fmt(n/8)} MiB。1 MiB 是 1,048,576 字节。`);
  });
  function timing() {
    const first=val('first-ms'), per=val('each-ms'), total=first+3*per;
    write('first-wait',first+' ms');
    write('per-wait',per+' ms');
    $('time-track').innerHTML = [first,per,per,per].map(t=>`<span style="flex:${t}"></span>`).join('');
    $('instants').innerHTML = reply.map((t,i)=>`<li><b>${t}</b><small>${fmt(first+i*per)} ms</small></li>`).join('');
    write('whole-time',`总共等 ${first} ＋ 3 × ${per} ＝ ${fmt(total)} 毫秒。${first===per*3 ? '首格和后面三格的等待一样长。' :
      first>per*3?'这次等第一格花掉了一半以上的时间。':'后面三个间隔加起来更长。'}`);
  }
  change('first-ms',timing);
  change('each-ms',timing);
  timing();

  // Deterministic (greedy) verification of exactly one draft block.
  const drafts = {
    early:['八点','在','海边'],
    late:['七点','在','钟楼'],
    match:['七点','在','海边']
  };
  const continuation = ['七点','在','海边','放映场'];
  let draft = 'late', revealed = false;
  function timeDraft(n) {
    const cost=val('draft-ms');
    const normal=n*12, together=3*cost+15, delta=normal-together;
    write('draft-out',cost+' ms');
    meter('normal-bar',normal,60);
    meter('draft-bar',together,60);
    write('normal-time',normal+' ms');
    write('draft-time',together+' ms');
    write('draft-saved', `同样定下 ${n} 格。起草 3 × ${cost} 毫秒，再核对 15 毫秒，${delta ?
      (delta>0?'省了':'反而多花了') + Math.abs(delta)+' 毫秒。' : '两种做法刚好一样快。'}`);
  }
  function verify() {
    const guesses = drafts[draft];
    const firstMiss = guesses.findIndex((word,i) => word!==continuation[i]);
    const keep = firstMiss<0 ? guesses.length:firstMiss;
    const tiles = (id,items) => {
      $(id).innerHTML = items.map(([word,cls])=>`<span class="${cls||''}">${word}</span>`).join('');
    };
    tiles('proposed', continuation.map((_,i)=>[guesses[i]||'—',
      !revealed ? '' : i>keep ? 'unused': i===keep && i<3 ? 'incorrect' : '']));
    tiles('decisions',continuation.map((_,i)=> !revealed ? ['？','cover'] :
      i<keep ? ['收下','cached'] : i===keep ? [keep===3?'多写':'改正','emitted'] : ['重算','unused']));
    tiles('accepted',continuation.map((word,i)=>revealed && i<=keep ?
      [word,i===keep?'emitted':'cached'] : ['·','empty-cell']));
    $('verify').disabled=revealed;
    $('cover').disabled=!revealed;
    $('cost-model').hidden=!revealed;
    const notes = {
      early:'第一格就要改。只定下「七点」。后两格是沿着「八点」猜的，哪怕字碰巧相同，也要从新开头再算。',
      late:'前两格都对，第三格把「钟楼」改成「海边」。这轮收下两格草稿，另补一格，共定下三格。',
      match:'三格全对。核对时还得到「海边」后面的候选，再选出「放映场」。这一轮一共定下四格。'
    };
    write('verify-note',revealed ? notes[draft] : '大模型还没核对。猜猜第一处需要修改的地方，或者这一轮可以全部通过？');
    timeDraft(keep+1);
  }
  group('draft',value=>{draft=value; revealed=false; verify();});
  click('verify',()=>{revealed=true; verify();});
  click('cover',()=>{revealed=false; verify();});
  change('draft-ms',verify);
  verify();
  // Exact mass transport for a two-word example. A cell is 10% probability,
  // not an observed sample. Changing the draft does not change the target.
  function tickets() {
    const q=val('draft-lot'), p=val('target-lot');
    const cells=Array.from({length:10},(_,i)=>i);
    const moves=i=>(i<q)!==(i<p);
    const draw=n=>cells.map(i=>`<span class="${i<n?'bay':'tower'}${moves(i)?' shift':''}">${i<n?'海':'楼'}</span>`).join('');
    write('draft-share',q*10+'%');
    write('target-share',p*10+'%');
    $('draft-tickets').innerHTML=draw(q);
    $('true-tickets').innerHTML=draw(p);
    $('trade').innerHTML=cells.map(i=>`<span>${moves(i)?'↓':''}</span>`).join('');
    if(q===p) {
      write('rebalance',`两排都是 ${p} 张海边、${10-p} 张钟楼。这一步可以全部收下。`);
      return;
    }
    const [more,less,total,keep]=q>p?['海边','钟楼',q,p]:['钟楼','海边',10-q,10-p];
    const chance=Number((100*keep/total).toFixed(1));
    write('rebalance',`小模型多给了「${more}」${total-keep} 张。遇到「${more}」提议，${keep} ÷ ${total} ${(100*keep)%total?'≈':'＝'} ${chance}% 的机会收下。退回的份额全补给「${less}」。最后海边占 ${p*10}%，钟楼占 ${(10-p)*10}%。`);
  }
  change('draft-lot',tickets);
  change('target-lot',tickets);
  tickets();

  const study = {
    xsum:[7.52,'XSum 新闻摘要，核采样 p = 0.8，生成 11,305 条样本。'],
    greedy:[7,'同一项 XSum 新闻摘要任务，改为每次取最高分。'],
    human:[5.73,'HumanEval 代码生成，核采样 p = 0.95，温度 0.8，共 16,400 条样本。']
  };
  function experiment(key) {
    const [ms,detail]=study[key];
    meter('trial-bar',ms,14.1);
    write('trial-ms',ms.toFixed(2)+' ms');
    write('trial-result',detail+`平均每词元从 14.1 毫秒降到 ${ms.toFixed(2)} 毫秒，少等 ${(14.1-ms).toFixed(2)} 毫秒。`);
  }
  group('study',experiment);
  experiment('xsum');
  function judge(key) {
    const vote=key==='vote';
    all('#vote .strip span').forEach((el,i)=>el.classList.toggle('picked',vote ? i!==1 : i===1));
    write('voted',vote?'多数票选中钟楼厅。两份答案都抄了同一张旧票，票数再多也没带来新证据。':
      '当天场次表写的是 A17 · 19:00 · 海边放映场。第二份通过了核对。三个候选里有一份正确，按票数却选不中。');
  }
  group('judge',judge);
  judge('vote');

  // At this scale we can test the entire enumerated field in one step.
  function constraints() {
    const place=$('place').value, action=$('intent').value;
    const valid=place!=='老地方';
    const stopped=!valid && $('strict').checked;
    const current=place==='海边放映场', draft=action==='draft';
    write('formatted',stopped?'{"place": … }　「老地方」不能填入':JSON.stringify({place,action}));
    const states = [
      [valid,valid?'两栏合规':stopped?'写入前拦住':'读回后拒绝'],
      [valid ? current:null,!valid?'未执行':current?'符合 A17':'地点已过期'],
      [current ? draft:null,!current?'未执行':draft?'可拟稿':'未获确认']
    ];
    all('#gates li').forEach((li,i)=>{
      const [ok,label]=states[i];
      li.className=ok===null?'skipped':ok?'pass':'block';
      li.querySelector('span').textContent=label;
    });
    write('gate-note',stopped?'生成时就挡住了「老地方」。把开关关掉，看事后的程序能否发现。':
      !valid?'这行能读成 JSON，但「老地方」不在约定的两个地点中。它过不了字段检查。':
      !current?'「钟楼厅」是允许的场地，格式通过了。可当天的 A17 在海边。':
      !draft?'地点正确，发送权限仍缺失。程序停下，等待用户确认。':
      '可以把这份海边放映场的草稿给用户看。没有发出消息。');
  }
  for (const id of ['strict','place','intent']) change(id,constraints);
  constraints();
  const selected = new Set();
  const slips = all('[data-slip]');
  function selection(message) {
    slips.forEach(button=>button.setAttribute('aria-pressed',String(selected.has(button.dataset.slip))));
    write('packed',`已选 ${selected.size} / 3`);
    write('pass-note',message);
  }
  for (const button of slips) button.addEventListener('click',()=>{
    const id=button.dataset.slip;
    if (selected.has(id)) selected.delete(id);
    else if (selected.size===3) return selection('已经有三张了。先点一下手里的纸条放回去，再换一张。');
    else selected.add(id);
    selection(selected.size===3?'带齐三张了。交给 Koko，看看能不能独立写完这封信。':'一张纸要能帮同伴做决定，带它才有用。');
  });
  click('clear-pack',()=>{
    selected.clear();
    selection('重新开始。能用三张纸回答「哪张票、去哪儿、可以做什么」吗？');
  });
  click('handoff',()=>{
    const absent=[];
    if (!selected.has('who')) absent.push('缺少持票人的票号，不能把朋友的 B08 当成自己的。');
    if (!selected.has('seat')) absent.push('缺少当日场次表，旧票上的地址还没核实。');
    if (!selected.has('rule')) absent.push('缺少委托原话，不知道用户要求先把草稿给谁看。');
    selection(absent.length?absent.join('')+'先停下来补材料。':
      'Koko 的草稿写好了。「今晚七点，蓝票 A17 的朋友们，我们在海边放映场见！」已核对当天场次，仍等委托人确认，尚未发送。');
  });
  function prefix(pos) {
    const old=['规则','票号','场次','草稿'];
    const current=old.slice();
    const same=Number(pos);
    current.splice(same,0,'天气');
    const cell=(t,i)=>`<span class="${i<same?'cached':t==='天气'?'emitted':''}">${t}</span>`;
    $('before').innerHTML=old.map(cell).join('');
    $('after').innerHTML=current.map(cell).join('');
    write('reused',`共同开头 ${same} 格，这次要新算 ${5-same} 格。${same===4 ?
      '四格旧内容的座号和前文都没变。' : '从「天气」开始，后面的纸片即使字一样，前文和位置也变了。'}`);
  }
  group('insert',prefix);
  prefix('4');

  // Named links to a shelf should open it, also after back/forward navigation.
  function locateShelf() {
    const shelf=document.getElementById(location.hash.slice(1));
    if (shelf?.matches('details.fold')) {
      shelf.open=true;
      shelf.scrollIntoView({block:'start'});
    }
  }
  window.addEventListener('hashchange',locateShelf);
  window.addEventListener('pageshow',locateShelf);
})();
