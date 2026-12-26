(() => {
'use strict';
const {dot,project,read,softmax,lamp,rotate,cacheMiB}=Lamp;
const $=s=>document.querySelector(s);
const f=n=>Number.isFinite(n)?(n!==0&&Math.abs(n)<.0005?n.toExponential(1):String(+n.toFixed(3))):'−∞';
const vec=x=>'['+x.map(f).join(', ')+']';
const pct=x=>(100*x).toFixed(1)+'%';
const video=(time,name)=>{
  const [m,s]=time.split(':').map(Number);
  return '<a target="_top" href="https://www.youtube.com/watch?v=eMlx5fFNoYc&t='+(m*60+s)+'s">▶ '+time+' '+name+'</a>';
};
const paper=(page,where)=>'<a target="_top" href="https://arxiv.org/pdf/1706.03762#page='+page+'">原论文 '+where+'</a>';
const source=(url,label)=>'<a target="_top" href="'+url+'">'+label+'</a>';
const ref=(id,label)=>source('https://arxiv.org/abs/'+id,label);
const cacheRef=source('https://huggingface.co/docs/transformers/en/cache_explanation','KV Cache 图解');
const ropeRef=ref('2104.09864','RoFormer · 2021');
const sheet=(title,html)=>'<section class="sheet">'+(title?'<h2>'+title+'</h2>':'')+html+'</section>';
const note=t=>'<div class="note">'+t+'</div>';
const small=t=>'<p class="small">'+t+'</p>';
const math=t=>'<div class="math">'+t+'</div>';
const more=(title,txt)=>'<details><summary>'+title+'</summary>'+txt+'</details>';
const node=(s)=>{let [a,b]=s.split('|');return '<div class="node">'+a+(b?'<small>'+b+'</small>':'')+'</div>'};
const flow=(...items)=>'<div class="flow">'+items.map(node).join('<i>→</i>')+'</div>';
const grid=(...items)=>'<div class="grid">'+items.map(x=>'<div>'+x+'</div>').join('')+'</div>';
const table=(heads,rows,hot=-1)=>'<table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr class="'+(i===hot?'hot':'')+'">'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const bars=(labels,x)=>x.map((v,i)=>'<div class="bar"><b>'+labels[i]+'</b><span><i style="width:'+pct(v)+'"></i></span><strong>'+pct(v)+'</strong></div>').join('');
const svg=(w,h,label,body)=>'<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+label+'">'+body+'</svg>';
const text=(x,y,t)=>'<text text-anchor="middle" x="'+x+'" y="'+y+'">'+t+'</text>';
const button=(i,label)=>'<button data-step="'+i+'">'+label+'</button>';
const state={red:0,word:3,reverse:0,pos:1,encoding:1,offset:0,freq:0,proj:0,query:2,key:2,scale:1,mask:1,row:1,pad:0,mix:2,gain:1,arch:1,model:0,heads:1,output:1,layer:0,tok:1,kv:1,len:2,flash:0,fix:0,guard:0,groups:0};
const choose=(key,labels,title='')=>'<div class="tools">'+(title?'<b>'+title+'</b>':'')+labels.map((s,i)=>'<button data-key="'+key+'" data-val="'+i+'" aria-pressed="'+(i===state[key])+'">'+s+'</button>').join('')+'</div>';
const slider=(key,title,min,max,step=1)=>'<label class="range">'+title+' <input aria-label="'+title+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[key]+'" data-slide="'+key+'"><code>'+state[key]+'</code></label>';
const color=()=>choose('red',['蓝灯','红灯'],'换一个词');
const s=state;
const demo=()=>lamp(s.red);
const focus=(D,i=3)=>read(D.Q[i],D.K,D.V,j=>j<=i);
const showTime=()=>video('01:39','上下文示例');
const intro=()=>'<div class="hero"><img src="assets/voyagers.webp" alt="Michi 和 Koko 带着望远镜航行"><div class="eyebrow">ATTENTION / 推理岛</div><h1>注意力灯塔</h1><p>「灯」怎么知道自己是蓝色的？</p><p>跟着 Michi 和 Koko，亲手算出一个词从上下文读到了什么。</p><div class="meta">'+video('00:00','3Blue1Brown 第 6 章')+paper(4,'§3.2')+'</div></div>';
function overview(){
  const D=demo(),a=focus(D),c=D.words[2],paint=s.red?'#ce593f':'#187bb9';
  const lines=D.words.map((t,j)=>{
    const x=51+j*99,w=a.weights[j];
    return '<path d="M'+x+' 65 C'+x+' 90 200 72 200 107" fill="none" stroke="'+(j===2?paint:'#91b2b5')+'" stroke-width="'+(1+10*w)+'"/><rect x="'+(x-43)+'" y="3" width="86" height="34" rx="10" fill="'+(j===2?(s.red?'#ffd9c9':'#c8eaff'):'#fff7e4')+'" stroke="#adc7c7"/>'+text(x,26,t)+text(x,59,pct(w));
  }).join('');
  const art=svg(400,155,'各位置的信息按权重流向灯，最粗的线来自'+c,lines+'<rect x="133" y="103" width="134" height="42" rx="18" fill="#fffcf3" stroke="'+paint+'" stroke-width="2"/><path d="M155 110v6m-7 0h14m-14 17h14m-7 0v5" stroke="#8b5b32" stroke-width="3"/><rect x="145" y="117" width="20" height="15" rx="6" fill="'+paint+'"/>'+text(212,130,'灯 + '+c+'色'));
  return sheet('一图看懂 Attention · 注意力',
    '<p>每个位置都能提出一个查询。它给可见的词元分配不同的权重，再按比例汇总它们传来的信息，更新自己的表示。</p>'+color()+
    '<div class="diagram">'+art+'</div>'+
    '<p>这里「灯」把 <b>'+pct(a.weights[2])+'</b> 的权重分给「'+c+'」。换个颜色，线的粗细没变，灯却变了。为什么？</p>'+
    '<div class="flow">'+[[3,'Q · K','匹配谁'],[4,'Softmax','分多少'],[6,'Σ αV','读到什么'],[9,'Wᴼ','写回哪里']].map(([i,a,b])=>button(i,a+'<small>'+b+' ↗</small>')).join('<i>→</i>')+'</div>'+
    math('Attention(Q,K,V) = softmax((QKᵀ / √dₖ) + M) V')+
    small('图中线条表示信息流向。全关采用可复算的教学权重，蓝和红有相同的键、不同的值。真实模型从数据学习，注意力权重本身不足以解释最终预测。'))+
    sheet('沿着一条信息走完一层',flow('Token|词元','Embedding|词嵌入','Attention|跨位置读写','FFN|逐位置处理','Logits|多层后打分')+
      '<p>先认识位置和向量，再算一行权重、读整张图。最后帮 Koko 修好灯塔，给长航程留出足够的缓存。</p>');
}
function embedding(){
  const D=demo(),i=s.word,x=D.X[i],a=focus(D,i);
  return sheet('从字串到数表',color()+choose('word',D.words,'点选词元')+
    flow(D.words[i]+'|Token 词元','ID '+x.indexOf(1)+'|词表编号',vec(x)+'|Embedding 词嵌入')+
    '<p><b>Tokenization（分词）</b>把文字拆成词元。Vocabulary（词表）给每个词元一个编号。编号只用于查表，编号相近并不代表意思相近。这里把 Michi 当作一个词元，真实分词器可能拆得更细。</p>'+
    table(['位置 p','词元','维度 0','1','2','3','4'],D.X.map((r,j)=>[j,D.words[j],...r]),i)+
    note('选中第 '+(i+1)+' 个词元。位置是 '+i+'，它的向量有 5 个分量。共 4 行 × 5 列，这就是输入矩阵 X。')+
    '<p><b>Vector（向量）</b>是一串有顺序的数。Dimension（维度）指坐标轴，向量的方向和长度都可能携带信息。这里用 One-hot（独热）向量方便查算。真实嵌入通常是学出来的稠密向量，单个坐标未必对应可命名的概念。</p>')+
    sheet('同一个词，读完上下文会怎样？',flow('输入 x|'+vec(x),'读取上下文|Attention','本头读出 z|'+vec(a.out))+
    '<p>选「灯」再切换蓝灯和红灯。输入中「灯」这一行不变，但这个头读出的两个颜色分量会交换。后续还要把它投影回原宽度，才能和原表示相加。</p>'+
    small('Hidden state（隐藏状态）是某层某个位置当前的向量。越往后，它越有机会融合其他位置的信息。'));
}
function position(){
  const words=s.reverse?['Koko','追','Michi']:['Michi','追','Koko'];
  const p=words.indexOf('Michi'),j=s.pos,pe=t=>[Math.sin(t),Math.cos(t),Math.sin(t/100),Math.cos(t/100)];
  const a=j+s.offset,b=p+s.offset;
  const wordVector={'Michi':[1,0,0,0],'Koko':[0,1,0,0],'追':[0,0,1,0]}[words[j]];
  const positioned=wordVector.map((v,d)=>v+pe(j)[d]);
  const unit=[1,0],q=rotate(unit,a),k=rotate(unit,b);
  const ray=(v,c,r)=>'<line x1="96" y1="75" x2="'+(96+v[0]*r)+'" y2="'+(75-v[1]*r)+'" stroke="'+c+'" stroke-width="5" stroke-linecap="round"/>';
  const circle=svg(330,150,'旋转后 Q 和 K 的夹角','<circle cx="96" cy="75" r="62" fill="none" stroke="#a6c6c7"/><path d="M25 75h142 M96 5v140" stroke="#b2ced0"/>'+ray(q,'#db7641',59)+ray(k,'#08756f',45)+text(245,43,'橙 Q · p = '+a)+text(245,76,'绿 K · p = '+b)+text(245,109,'点积 '+f(dot(q,k))));
  return sheet('Position 是词元在序列里的座位号',
    choose('reverse',['Michi 追 Koko','Koko 追 Michi'],'交换主客体')+choose('pos',words.map((w,i)=>i+' · '+w),'选择位置')+
    flow(...words.map((w,i)=>w+'|位置 '+i+(i===j?' ✓':'')))+
    '<p>从 0 开始编号。现在位置 '+j+' 是「'+words[j]+'」，Michi 在位置 '+p+'。两者的相对位移（Relative position）是 '+j+' − '+p+' = <b>'+(j-p)+'</b>。如果同一个词出现两次，词表编号相同，位置仍然不同。</p>'+
    note('换序后，追人的变成了 '+words[0]+'。若没有位置信息，也没有掩码，只把 K、V 成对换序，「追」对两只猫的加权和不会改变。')+
    choose('encoding',['无位置','正弦编码','旋转编码'],'给模型哪种线索？')+
    (s.encoding===0?math('0.6 × Michi + 0.4 × Koko = 0.4 × Koko + 0.6 × Michi')+'<p>对同一个查询，权重跟着词一起移动。这个求和例子展示了为什么全可见自注意力本身分不出谁在前面。</p>':
    s.encoding===1?table(['p','sin p','cos p','sin(p/100)','cos(p/100)'],[0,1,2].map(t=>[t,...pe(t).map(f)]),j)+
      math('xₚ = eₚ + PE(p)<br>e「'+words[j]+'」 = '+vec(wordVector)+'<br>+ PE('+j+') = '+vec(pe(j))+'<br><em>x['+j+'] = '+vec(positioned)+'</em>')+
      '<p>原论文的 Positional Encoding（位置编码）用不同频率给每个位置一串数，再加到词向量上。这里独立演示宽度 4，e 已计入原论文的嵌入缩放。另一种做法是训练一张按位置查找的向量表。</p>'+
      more('为什么第二对要除以 100？',math('θ = p / 10000^(2i / d_model)<br>PE[p,2i] = sin θ &nbsp; · &nbsp; PE[p,2i+1] = cos θ')+'<p>宽度为 4 时，两对维度的 i 分别是 0、1，分母就是 1、100。固定 p 横着读是一个位置的编码，固定列竖着读才是不同位置的变化。</p>'):
      slider('offset','同时平移两个位置',0,8)+'<div class="diagram compact">'+circle+'</div>'+
      math('R(p)q · R(t)k = q · R(t−p)k')+
      '<p>RoPE（旋转位置嵌入）在投影后按位置旋转 Q 和 K 的坐标对。这里两者原向量均为 [1, 0]，每步旋转 1 弧度。一起平移，夹角和点积不变。真实模型用多组频率。'+ropeRef+'</p>'))+
    note('Position 描述顺序。Mask（掩码）决定能看到谁。后面为方便手算，灯塔例子直接给定各位置的输入，不再叠加本页的位置编码。');
}
function projections(){
  const D=demo(),i=s.word,letter='QKV'[s.proj],W=D.W[letter];
  return sheet('每个位置都要生成三份向量',choose('word',D.words,'选一行 X')+
    math('x = '+vec(D.X[i]))+
    grid(...['Q','K','V'].map((l,k)=>'<h3>'+['Query · 查询','Key · 键','Value · 值'][k]+'</h3><code>'+l+' = x W'+l+' = '+vec(D[l][i])+'</code><p>'+['我在找什么？和每一个可见的 K 打分。','我能匹配什么？与对方的 Q 比较。','我能传递什么？乘上权重后送过去。'][k]+'</p>'))+
    '<p>这是 Linear projection（线性投影）。同一个注意力头在所有位置共用三张参数表。训练时模型调整这些表，推理时通常固定。换输入会改变 Q、K、V 的取值。</p>')+
    sheet('把一次矩阵乘法摊开看',choose('proj',['WQ','WK','WV'],'选择参数表')+
      table(['输入轴','x 分量','W 第 0 列','W 第 1 列'],W.map((r,j)=>[['Michi','举起','蓝','红','灯'][j],D.X[i][j],...r]),D.X[i].indexOf(1))+
      math(W[0].map((_,k)=>letter+'['+k+'] = '+W.map((r,j)=>D.X[i][j]+'×'+r[k]).join(' + ')+' = <em>'+D[letter][i][k]+'</em>').join('<br>'))+
      '<p>每个输出坐标都是输入行与参数表一列的点积。这里仅一项输入为 1，所以等于取出高亮行。全部位置一起做就是 <b>X[4×5] W[5×2] → [4×2]</b>。</p>'+
      small('Q 和 K 的宽度 dₖ 必须相同，V 的宽度 dᵥ 可以不同。图中都取 2。视频用列向量，本关按行排词元，矩阵的左右顺序相应调整。'));
}
function score(){
  const D=demo(),q=[s.query,0],keys=D.K.map((r,i)=>i===2?[s.key,0]:r);
  const a=read(q,keys,D.V,()=>true,s.scale);
  const arrows=svg(340,115,'查询与颜色键的方向','<path d="M16 56h308M170 10v94" stroke="#bdcccc"/>'+
    [[s.query,39,'#d67032','Q'],[s.key,75,'#08756f','K']].map(([n,y,c,t])=>'<path d="M170 '+y+'h'+n*30+'" stroke="'+c+'" stroke-width="5"/><circle cx="'+(170+n*30)+'" cy="'+y+'" r="5" fill="'+c+'"/>'+text(170+n*30,y+(y===39?-12:23),t+' '+n)).join(''));
  return sheet('Dot product · 点积衡量匹配程度',
    '<p>固定「灯」为查询。拖动橙色 Q 和绿色 K 的第一个坐标，试试同向、反向，或者让其中一个向量变成零向量。这里只改变这一行实验中的向量。</p>'+
    slider('query','灯的 Q₀',-4,4)+slider('key',D.words[2]+' 的 K₀',-4,4)+
    '<div class="diagram compact">'+arrows+'</div>'+
    math('q · k = '+s.query+' × '+s.key+' + 0 × 0 = '+a.raw[2])+
    '<p>点积把对应坐标的乘积加起来，大小还受长度影响。比如 [2, 0] 和 [0, 1] 相互垂直，点积为 0。这里其他三个键的分数也都是 0。</p>')+
    sheet('从分数到比例',choose('scale',['不缩放','除以 √2'],'Scaling · 缩放')+
      table(['键 K','点积','分数 S','exp(S)','权重 α'],D.words.map((w,i)=>[w,a.raw[i],f(a.scores[i]),f(Math.exp(a.scores[i])),pct(a.weights[i])]),2)+
      math('αⱼ = exp(Sⱼ) / Σ exp(Sₜ)<br>α'+D.words[2]+' = '+f(Math.exp(a.scores[2]))+' / ('+f(Math.exp(a.scores[2]))+' + 3) ≈ '+pct(a.weights[2]))+
      bars(D.words,a.weights)+
      '<p><b>Softmax（归一化指数函数）</b>先用指数把分数转成正数，再除以这一行的总和。分数相等就平分，负分也可能拿到权重。显示值有舍入。</p>'+
      note('试试让 Q₀ 为 0，再改回 2，切换缩放。分差越大，权重越集中。这些百分比只对应输入位置，生成下一个词的概率还要在词表上另算。')+
      more('为什么除以 √dₖ？','<p>假定 Q、K 各分量相互独立、均值为 0、方差为 1。dₖ 个乘积求和的方差为 dₖ，标准差为 √dₖ。缩放后典型幅度比较稳定，减少 Softmax 过早接近 0 或 1、梯度过小的情况。实际计算还可先从整行减去最大值，避免指数溢出。</p>'));
}
function heat(rows,cols,results,hot){
  return '<table><thead><tr><th>Q ↓ K →</th>'+cols.map(w=>'<th>'+w+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map((w,i)=>'<tr class="'+(hot===i?'hot':'')+'"><th>'+w+'</th>'+results[i].weights.map((a,j)=>results[i].scores[j]===-Infinity?'<td class="blocked" aria-label="不可见">×</td>':'<td class="tone" style="--v:'+pct(a)+';color:'+(a>.66?'white':'#133649')+'">'+pct(a)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function mask(){
  const D=demo(),i=s.row,K=s.pad?[...D.K,[3,0]]:D.K,V=s.pad?[...D.V,[0,0]]:D.V;
  const results=D.Q.map((q,r)=>read(q,K,V,j=>j<4&&(!s.mask||j<=r)));
  const cols=s.pad?[...D.words,'PAD']:D.words;
  return sheet('Self-attention · 自注意力',
    '<p>同一段输入产生全部 Q、K、V。Attention pattern（注意力模式）展示各位置从哪里读、读多少。把每个 Q 和每个 K 做点积，就得到一张方表。Kᵀ 表示 Transpose（转置），把 K 的行变成列，便于相乘。</p>'+
    flow('Q|4 × 2','乘 Kᵀ|2 × 4','分数表|4 × 4','逐行归一化|4 × 4')+
    choose('mask',['双向 Bidirectional','因果 Causal'],'可见范围')+choose('pad',['原长度','补齐到 5 列'],'键侧填充')+
    choose('row',D.words,'读哪一行？')+heat(D.words,cols,results,i)+
    small('行是查询位置，列是被读取的位置。颜色越深，权重越大。× 表示禁止读取。只展示有效查询行。')+
    math('S['+i+'] = '+vec(results[i].scores)+'<br>Σ α = 1 &nbsp; · &nbsp; z = '+vec(results[i].out))+
    '<p>「'+D.words[i]+'」可以读到 '+D.words.filter((_,j)=>!s.mask||j<=i).join('、')+'。'+(s.mask?'Causal mask（因果掩码）只保留自己和过去，训练时即便一次送入整句，模型也不能偷看答案。':'编码器可让左右两边的词互相提供线索。')+'</p>'+
    note('把查询设为「举起」再切换模式。掩码 M 在 Softmax 前给被挡住的位置加 −∞，指数便是 0。直接把分数写成 0 仍会分走权重，因为 exp(0) = 1。')+
    '<p>Padding mask（填充掩码）屏蔽为了批量对齐而补出的空位 PAD。Context window（上下文窗口）限制一次可以容纳的位置数，提示词和已生成的词都可能占用窗口。</p>'+
    small('视频把查询画在列上，沿列归一化。本页把查询画在行上，所以下三角可见。观察方向变了，计算相同。'));
}
function values(){
  const D=demo(),j=s.mix;
  const V=D.V.map((v,i)=>i===2?v.map(n=>n*s.gain):v);
  const a=read(D.Q[3],D.K,V);
  return sheet('Single-head attention · 单头注意力',
    '<p>一颗头用一套投影参数，给每个查询生成一行权重。现在固定「灯」的默认 Q、K，只改传来的内容。两个输出坐标分别代表蓝色和红色信号。</p>'+
    color()+slider('gain','颜色值强度',0,3,.5)+
    table(['来源','权重 α','值 V','贡献 αV'],D.words.map((w,i)=>[w,pct(a.weights[i]),vec(V[i]),vec(V[i].map(n=>n*a.weights[i]))]),j)+
    choose('mix',D.words,'检查一项')+
    math(pct(a.weights[j])+' × '+vec(V[j])+' ≈ '+vec(V[j].map(n=>n*a.weights[j]))+'<br>z灯 = Σ αⱼvⱼ = <em>'+vec(a.out)+'</em>')+
    '<div class="diagram">'+svg(320,88,'蓝和红两个输出分量',a.out.map((v,i)=>text(25,28+40*i,['蓝','红'][i])+'<rect x="45" y="'+(12+40*i)+'" width="200" height="20" rx="7" fill="#dae8e7"/><rect x="45" y="'+(12+40*i)+'" width="'+200*v/3+'" height="20" rx="7" fill="'+['#378cc0','#d55a42'][i]+'"/>'+text(282,28+40*i,f(v))).join(''))+'</div>'+
    note('把强度调到 0。即使权重很高，零向量仍然什么也传不过来。注意力会混合所有可见的值，权重最大的位置未必贡献最大。')+
    flow('A|4 × 4','乘 V|4 × 2','Z = AV|4 × 2')+
    '<p>这是 Weighted sum（加权和）。将四行结果叠起来，每个位置都获得一个二维读出。下一步需要输出投影，才能加回五维输入。其他页面的实验都从默认参数开始。</p>');
}
function params(){
  const [d,h,r,l]=[[512,8,64,6],[12288,96,128,96]][s.model],one=d*r;
  const n=x=>x.toLocaleString('en-US');
  return sheet('Counting parameters · 参数量怎么算？',
    choose('model',['Transformer Base 原论文','GPT-3 视频例子'])+
    grid('<b>模型宽度 d_model</b><div class="stat">'+n(d)+'</div>每个位置有多少个数','<b>头数 h</b><div class="stat">'+h+'</div>并行的注意力分支','<b>每头宽度 dₖ = dᵥ</b><div class="stat">'+r+'</div>此例等于模型宽度 ÷ 头数')+
    table(['每个头','矩阵形状','参数个数'],['WQ','WK','WV','Wᴼ 的一块'].map((w,i)=>[w,i===3?r+' × '+n(d):n(d)+' × '+r,n(one)]))+
    math('每头 4 × '+n(one)+' = '+n(4*one)+'<br>每个模块 × '+h+' = <em>'+n(4*one*h)+'</em><br>'+l+' 层 × 1 个自注意力模块 = '+n(4*one*h*l))+
    '<p>Parameter（参数）是训练得到的数。矩阵行数乘列数就是元素个数。上面只数'+(s.model?'解码器':'编码器')+'自注意力的投影权重，不含偏置、前馈层、词表或其他模块。序列变长会增大中间结果，参数表大小不变。</p>')+
    sheet('Value down / up · 值的降维与升维',flow('输入|'+n(d)+' 维','Wᵛ 降维|'+r+' 维','按权重混合|'+r+' 维','Wᴼ 的一块|'+n(d)+' 维')+
    '<p>把一个头的值投影和它对应的输出投影合起来看，通道变换的 Rank（秩，即能保留多少个独立方向）最多是 '+r+'。视频称之为 Low-rank map（低秩映射）。</p>'+
    math('直接方阵 '+n(d*d)+' → 两块共 '+n(2*one))+
    small('这里仅比较一个头的值路径。全部头合起来可以覆盖更多方向。常见实现把多个头的参数打包进大矩阵一次算完。'));
}
function cross(){
  const x=s.arch===1,D=demo(),rows=x?['〈开始〉','Michi','lifts']:D.words;
  const Q=x?[[0,3],[0,0],[2,0]]:D.Q;
  const a=Q.map((q,i)=>read(q,D.K,D.V,j=>x||j<=i));
  return sheet('看 Q 和 K、V 从哪里来',choose('arch',['自注意力 Self','交叉注意力 Cross'])+
    grid('<h3>Q · 查询来源</h3>'+rows.join('　')+'<p>'+(x?'目标语言已生成的前缀':'同一段中文输入')+'</p>',
      '<h3>K、V · 记忆来源</h3>'+D.words.join('　')+'<p>'+(x?'源语言经编码器处理后的表示':'同一段中文输入')+'</p>')+
    heat(rows,D.words,a,rows.length-1)+
    math('Q['+rows.length+'×2] Kᵀ[2×4] → A['+rows.length+'×4] → AV['+rows.length+'×2]')+
    (x?'<p>翻译时，解码器已经读到「Michi lifts」。最后一行用目标端的查询读取源句的颜色线索。源句已经完整可见，因此跨序列的表可以是长方形，也不必对源句施加目标端的因果三角遮罩。</p>':'<p>切回单序列，行列来自同一批位置。这里模拟自回归生成，每一行只能读取当前和过去。自注意力也可以是双向的。</p>')+
    small('本页用手设目标查询示意翻译对齐，未运行真实翻译器。每行权重是读取线索的比例。'))+
    sheet('原论文的三处注意力',
      flow('源句|Source','Encoder|双向自注意力','源表示|供给 K、V')+
      flow('已写的译文|Target prefix','Decoder|因果自注意力','交叉注意力|提供 Q 读取源句','预测下个词|Next token')+
      '<p>Encoder（编码器）理解源输入，Decoder（解码器）按顺序生成。常见 Decoder-only（仅解码器）语言模型把提示和回答放进同一条序列，仅靠因果自注意力也能生成文本。</p>');
}
function multi(){
  const D=demo(),a=focus(D),b=focus(lamp(s.red,true));
  const z=[...a.out,...(s.heads?b.out:[0,0])];
  const W=[[0,0,1,0,0],[0,0,0,1,0],[1,0,0,0,0],[0,1,0,0,0]];
  const delta=project(z,W),res=D.X[3].map((x,i)=>x+delta[i]);
  return sheet('Multi-head attention · 多头注意力',
    color()+choose('heads',['仅颜色头','两头并行'],'启用分支')+
    grid('<h3>Head 1 · 颜色</h3>'+bars(D.words,a.weights)+math('z₁ = '+vec(a.out)),
    '<h3>Head 2 · 举灯者</h3>'+(s.heads?bars(D.words,b.weights)+math('z₂ = '+vec(b.out)):'<p>这个分支暂时静音。颜色头仍有同样的读取比例，但少了一条独立传递人物信息的路径。</p>'))+
    '<p>两个头看同一份 X，各自计算自己的权重，再并行读出。在这个例子里，我们特意让一头偏向颜色，一头偏向 Michi。训练出来的头可能分工重叠，也可能难以命名。</p>')+
    sheet('Output projection · 怎么写回去？',
      choose('output',['逐头相加','拼接再投影'])+
      (s.output?flow('Concat 拼接|2 + 2 维','乘 Wᴼ|4 × 5','更新量 Δ|5 维')+math('Concat = '+vec(z)+'<br>Δ = Concat × Wᴼ = '+vec(delta)):
      math('z₁ Wᴼ₁ = '+vec(project(z.slice(0,2),W.slice(0,2)))+'<br>+ z₂ Wᴼ₂ = '+vec(project(z.slice(2),W.slice(2)))+'<br>Δ = '+vec(delta)))+
      table(['Wᴼ','人','动作','蓝','红','灯'],W.map((r,i)=>['头'+(i<2?1:2)+'·'+i%2,...r]))+
      math('x灯 + Δ = <em>'+vec(res)+'</em>')+
      '<p>Concat（拼接）保留每个头的读出。输出矩阵 Wᴼ 再把它们混合成原宽度。按行切开 Wᴼ，分别投影再求和，和先拼接再投影的结果相同。切换上方两种写法验证。</p>'+
      small('只开一头时，另一头按零向量处理，便于对照。这里展示残差相加后的向量，尚未归一化。'));
}
function deeper(){
  const boxes=['输入 X','多头注意力','Add & Norm','前馈网络','Add & Norm'];
  const descriptions=[
    '四个位置各有一个向量。最初来自词嵌入和位置信息，较深层则接收上一层的输出。',
    '沿可见的位置传递信息。蓝的信号可经权重传到灯，最后由输出矩阵变回原来的宽度。',
    'Residual connection（残差连接）把输入加回更新量。Layer normalization（层归一化）在每个位置内部，按特征维度调整数值尺度，再做可学习的缩放和平移。',
    'Feed-forward network（前馈网络，FFN，也称多层感知机 MLP）在每个位置单独应用同一组参数。原论文用两个线性层夹一个 ReLU（把负数置零），先扩到 2048 维再降回 512 维。',
    '再做一次残差相加和归一化，输出交给下一层。原论文是 Post-Norm（后归一化）。也有模型采用 Pre-Norm（前归一化），先规范输入再进入子层。'];
  return sheet('Transformer block · 在一层里旅行',
    '<p>以原论文的编码器层为例。点选下图各步，观察哪些位置会交换信息。</p>'+
    choose('layer',boxes.map((b,i)=>(i+1)+' '+b))+
    '<div class="diagram">'+svg(360,140,'跨位置读取与逐位置计算',demo().words.map((w,j)=>{
      const x=45+j*90;
      const links=demo().words.map((_,i)=>s.layer===1||i===j?'<path d="M'+x+' 35 L'+(45+i*90)+' 105" stroke="'+(i===j?'#177c73':'#7db5b0')+'" stroke-width="'+(s.layer===1?2:4)+'"/>':'').join('');
      return links+text(x,24,w)+text(x,126,'位置 '+j);
    }).join(''))+'</div>'+
    '<p><b>'+boxes[s.layer]+'</b>　'+descriptions[s.layer]+'</p>'+
    math(['X = Embedding + PE','Δ = Concat(head₁, …, headₕ) Wᴼ','Y = LayerNorm(X + Δ)','FFN(y) = ReLU(y W₁ + b₁) W₂ + b₂','Z = LayerNorm(Y + FFN(Y))'][s.layer]))+
    sheet('从读到信息，到生成下一个词',
    flow('多层解码器|最后位置','词表投影|Unembedding','Logits|每个词一个分数','Softmax|词表上的概率')+
    '<p>假设 Koko 在等下一句「灯　___」。最后位置的隐藏状态经过词表投影后，有三个候选。调节 Temperature（温度）查看概率变化。</p>'+
    slider('temp','温度 T',.5,2,.5)+bars(['亮了','落下','睡着'],softmax([3,1,0].map(v=>v/s.temp)))+
    math('P = softmax([3,1,0] / '+s.temp+')')+
    '<p>这里的 Sampling（采样）按词表概率选择下一个词元，再把它追加到序列。前面那次 Softmax 分配的是输入位置的读取比例。两次归一化面对的对象不同。</p>');
}
s.temp=1;
function caching(){
  const words=['Michi','举起',demo().words[2],'灯','，','照','亮','海面'];
  const t=s.tok,n=4+t;
  const block=words.slice(0,n).map((w,i)=>'<b class="'+(i>=n-1&&t>0?'new':'')+'">'+i+' · '+w+'</b>').join('');
  const cells=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>{
    const fill=j>i?'#e1e7e3':t===0?'#178e83':i===n-1?'#eea33c':'#aedcd5';
    return '<rect x="'+(j*24+36)+'" y="'+(i*24+4)+'" width="21" height="21" rx="4" fill="'+fill+'"/>';
  }).join('')+text(16,i*24+20,i)).join('');
  return sheet('Prefill / Decode · 走一次生成过程',
    choose('tok',['预填充','解码 1','解码 2','解码 3','解码 4'])+
    '<div class="tiny">'+block+'</div>'+
    grid('<div class="compact" style="max-width:235px">'+svg(36+n*24,n*24+6,'因果注意力中本次计算的分数',cells)+'</div>',
      '<h3>'+(t?'Decode · 解码':'Prefill · 预填充')+'</h3><div class="stat">'+(t?n:n*(n+1)/2)+' 个分数</div><p>'+(t?'橙色是新查询。浅绿是之前已计算过的区域，本步不用重做。':'绿色是四个提示词元的有效配对，可以并行计算。灰色代表未来位置。')+'</p>')+
    math(t?'Q[1×2] × Kᵀ[2×'+n+'] → [1×'+n+']':'Q[4×2] × Kᵀ[2×4] → [4×4]')+
    '<p>'+(t?'把上一步选出的「'+words[n-1]+'」送入模型，为它生成新的 Q、K、V。每层把新 K、V 追加到缓存，新 Q 读取前缀和自己。':'处理完整个提示，保留每一层的键和值。最后位置的输出就能预测第一个新词元「，」。')+'</p>'+
    note('为什么不存旧 Q？因果模型追加新词时，旧位置看不到未来，旧 K、V 可以复用。当前输出只需要最新的 Q。图里的旧分数仅用于回顾，KV Cache（键值缓存）并不保存这张分数表。')+
    small('按单头、单层、单条序列计有效配对。稠密预填充随长度 n 约按 n² 增长，使用缓存后每步解码约按 n 增长。实现可能执行额外的被遮挡计算。'));
}
const modes=['MHA · 多头','GQA · 分组查询','MQA · 多查询'];
function sharing(mode){
  const h=[8,2,1][mode];
  return svg(352,108,'八个查询头连接到 '+h+' 个键值头',Array.from({length:8},(_,i)=>{
    const x=22+44*i,y=352*(Math.floor(i*h/8)+.5)/h;
    return '<path d="M'+x+' 32 L'+y+' 75" stroke="#268c89" stroke-width="2"/>'+text(x,23,'Q'+i);
  }).join('')+Array.from({length:h},(_,i)=>{
    const x=352*(i+.5)/h;
    return '<rect x="'+(x-21)+'" y="73" width="42" height="31" rx="8" fill="#ffdb96"/>'+text(x,94,'KV'+i);
  }).join(''));
}
function memory(){
  const h=[8,2,1][s.kv],n=1024*2**s.len;
  return sheet('固定 8 个查询头，减少 K、V 的份数',small("Multi-Head Attention（多头注意力） · Grouped-Query Attention（分组查询注意力） · Multi-Query Attention（多查询注意力）")+choose('kv',modes)+
    '<div class="diagram">'+sharing(s.kv)+'</div>'+
    '<p>'+['MHA 每个查询头有自己的一组键和值。','GQA 让每 4 个查询头共用一组键和值。各自的 Q 仍然可产生不同权重。','MQA 让全部查询头共用同一组键和值。'][s.kv]+' 这是模型架构选择，不能直接把任意已训练的模型无损切换。</p>'+
    choose('len',['1K','2K','4K','8K','16K','32K'],'已缓存词元')+
    math('2 × 32 × '+n+' × '+h+' × 128 × 2 B<br>= <em>'+cacheMiB(n,h)+' MiB</em>')+
    [8,2,1].map((v,i)=>'<div class="bar"><b>'+modes[i].slice(0,3)+'</b><span><i style="width:'+pct(v/8)+'"></i></span><strong>'+cacheMiB(n,v)+'</strong></div>').join('')+
    small('从左到右是 K 和 V 两份、32 层、序列长度、KV 头数、每头 128 维、每个数占 2 字节。单条序列，1 MiB = 2²⁰ 字节。条形图单位为 MiB。不计权重、分页空隙和临时张量。'))+
    sheet('FlashAttention · 分块计算',choose('flash',['完整中间表','分块读写'])+
      (s.flash?flow('载入小块|Q、K、V','片上更新|最大值、分母、加权和','合并并归一化|写回结果'):
      flow('Q × Kᵀ|全表分数','Softmax|全表权重','乘 V|读回再相乘'))+
      '<p>以 4096 个词元为例，每头一张完整的 4096² 半精度分数表就要 32 MiB。FlashAttention 在片上分块维持归一化所需的统计量，减少对高带宽显存的读写。它保留稠密注意力的数学结果，浮点舍入可能不同，配对数量仍是平方级。</p>'+
      note('KV 缓存复用过去的键和值。GQA 减少存几份。FlashAttention 改变计算时怎样搬运数据。三者可以一起用。'));
}

function missionSolved(){return missionState().rules.every(Boolean);}
function missionState(){
  const k=[0,2,4][s.fix],prob=softmax([0,0,2*k/Math.SQRT2,0]);
  const h=[8,2,1][s.groups];
  const rules=[prob[2]>.75&&prob[2]<.9,s.guard===2,cacheMiB(8192,h)<=300&&h>=2];
  return {prob,h,rules};
}
function mission(){
  const {prob,h,rules}=missionState();
  const pass=rules.every(Boolean);
  const label=i=>rules[i]?'✓ 已达标':'○ 待调整';
  return sheet('01　看清灯的颜色　'+label(0),'<p>保持「灯」的查询 [2, 0] 不变。选择颜色键，让它的权重大于 75%，又小于 90%。其他三个分数为 0。</p>'+
    choose('fix',['[0, 0]','[2, 0]','[4, 0]'],'颜色键')+bars(demo().words,prob)+small('权重过于集中时，其他线索几乎进不来。这里的区间是任务设定。'))+
    sheet('02　别偷看下一步　'+label(1),'<p>自回归训练时，「举起」这一行只允许读取自己和之前的位置。怎样处理未来的两个分数？</p>'+
    choose('guard',['全部可见','改成 0','改成 −∞'])+
    heat(['举起'],demo().words,[read([0,2],demo().K.map((v,i)=>i>1&&s.guard===1?[0,0]:v),demo().V,i=>s.guard!==2||i<=1)],0))+
    sheet('03　装下整本航海日志　'+label(2),'<p>8K 词元，沿用上站的 32 层配置。预算只有 300 MiB，又要保留至少两组不同的 K、V。</p>'+
    choose('groups',modes)+'<div class="diagram">'+sharing(s.groups)+'</div>'+math(h+' 组 · '+cacheMiB(8192,h)+' MiB'))+
    (pass?'<div class="feedback good"><b>灯塔已点亮！</b> 三项任务全部完成。'+([...done].filter(i=>i<13).length===12?'':'集齐前 12 站的答题记录即可领取推理岛印章。')+'</div>':'<div class="note">三项同时达标即可完成终局。参数可以反复调整。</div>');
}
const lessons=[
  ['一图总览','',overview],
  ['词元与向量','同一盏灯，换个颜色',embedding,video('00:00','嵌入')+showTime(),'词元、词表编号和向量有什么区别？','输入有 4 个词元，每个向量有 5 个分量。X 有几行？',['5 行，按维度排','4 行，按位置排'],1,'每个位置占一行，每列对应一个特征坐标。'],
  ['位置与顺序','谁追谁，模型怎么分？',position,paper(6,'§3.5')+ropeRef,'换一下两个名字的位置，再比较三种处理顺序的方式。','「灯 又 亮 了」从 0 开始编号，「亮」的位置是多少？',['2','3','由嵌入宽度决定'],0,'位置 0 是灯，1 是又，2 是亮。维度表示向量有多宽。'],
  ['查询、键、值','一个词为什么需要 Q、K、V？',projections,video('04:29','注意力模式')+paper(4,'图 2'),'Koko 想知道灯的颜色。先看一个位置怎样同时提出问题、提供线索和传递内容。','同一头处理「蓝」和「灯」时，什么保持不变？',['查询向量 Q','投影参数 WQ','各自的读取权重'],1,'同一层同一头的投影参数跨位置共享，输入向量不同，得到的查询可以不同。'],
  ['点积与缩放','怎么算「蓝」和「灯」有多匹配？',score,video('04:29','注意力模式')+paper(4,'式 1'),'Scaled dot-product attention（缩放点积注意力）先把查询与键的匹配程度变成分数，再把分数变成一组比例。','四个可见位置的分数都为 0，颜色得到多少权重？',['0%','100%','25%'],2,'四个 exp(0) 都等于 1，归一化后每个位置各占四分之一。'],
  ['自注意力与掩码','整句话怎样一起读？',mask,video('11:08','掩码')+video('12:42','上下文长度')+paper(5,'§3.2.3'),'一行是一位读者，一列是一个信息来源。先看「举起」能否读到后面的颜色。','从 0 开始，因果模式的位置 2 能读哪些位置？',['0、1、2','只有 0、1','0 到 3'],0,'因果掩码遮住未来，保留自己。训练时预测目标相对输入右移一位。'],
  ['单头与加权和','权重最高，就传得最多吗？',values,video('13:10','值向量')+paper(4,'式 1'),'权重说明从哪里读。真正被加进结果的是权重乘以值向量。','只把一个 V 乘以 2，Q、K 和掩码不动，什么一定不变？',['这一项的贡献','整行注意力权重','头的输出'],1,'打分由查询和键决定。改变值只会直接影响读出的内容。'],
  ['参数与低秩','一颗头里有多少个可训练的数？',params,video('15:44','参数量')+paper(5,'§3.2.2'),'从纸上的小矩阵切换到论文和视频里的模型尺寸。','把同一模型的输入长度翻倍，WQ 的参数数量会怎样？',['变成两倍','变成四倍','不变'],2,'变化的是输入行数和中间张量。每个位置都乘同一张 WQ。'],
  ['交叉注意力','翻译时，英文怎样读到中文？',cross,video('18:21','交叉注意力')+paper(5,'§3.2.3'),'Cross-attention（交叉注意力）让一条序列的查询读取另一条序列提供的键和值。','目标有 3 个位置，源句有 4 个位置。注意力表形状是？',['3 × 4','4 × 3','3 × 3'],0,'本页按查询排成行，按源端的键排成列。'],
  ['多头与输出矩阵','同时读出颜色和举灯者',multi,video('19:19','多头')+video('22:16','输出矩阵')+paper(5,'§3.2.2'),'一组读取比例难以独立传送两种关系。增加一颗头，就能并行计算另一组比例。','8 颗头每颗读出 64 维，拼接后有多宽？',['64','512','4096'],1,'拼接沿特征轴排列，8 × 64 = 512。Wᴼ 可以再混合这些特征。'],
  ['层与预测','读出的信息最后去了哪里？',deeper,video('23:19','更深的层')+paper(3,'图 1'),'一层里有跨位置的读取，也有每个位置各自完成的计算。','注意力权重 80% 分给「蓝」，能推出什么？',['下个词有 80% 概率是蓝','模型有 80% 把握','本头给蓝的值分配了 0.8 的系数'],2,'词表概率需要从最终隐藏状态投影得到，还要在整个词表上归一化。'],
  ['预填充与解码','每生成一个词，都要重读整句吗？',caching,cacheRef,'沿用灯塔例子。现在把时间拉长，在同一请求里连续追加词元。','缓存中有 4 个旧位置，新送入 1 个词元。本层需要几行新查询？',['1 行','4 行','5 行'],0,'一行新查询读 5 个键，其中 4 个来自缓存，还有自己。'],
  ['缓存与显存','上下文越长，为什么越占显存？',memory,ref('1911.02150','MQA')+ref('2305.13245','GQA')+ref('2205.14135','FlashAttention'),'推理扩展 · 保持查询数量不变，试试让不同的查询共享键和值。','从 8 个 KV 头改为 2 个，其他参数不变，理论缓存变为原来的多少？',['一半','四分之一','八分之一'],1,'缓存随 KV 头数线性增长。这里 2 ÷ 8 = 1/4。'],
  ['终局 · 点亮灯塔','把蓝灯送到海面上',mission,'FINAL MISSION','完成三项调试，帮助 Michi 和 Koko 安全返航。']
];


const root=document.querySelector("main");
let step=0,selected=-1;
const key='miko.lamp.attention.v1',done=new Set();
const positionKey='miko.lamp.position.v1';
function remember(n) {
 try {
  localStorage.setItem(positionKey, String(n));
  localStorage.setItem('miko.islands.resume.v1','attention.html');
 } catch {}
}
try{
 const saved=JSON.parse(localStorage.getItem(key)||'[]');
 for(const n of saved) if(Number.isInteger(n)&&n>0&&n<=13)done.add(n);
}catch{}
if(done.has(13))Object.assign(s,{fix:1,guard:2,groups:1});
const num=i=>String(i).padStart(2,'0');
const missing=()=>lessons.findIndex((_,i)=>i&&!done.has(i));
function save(i){
 if(done.has(i))return;
 done.add(i);

 try{localStorage.setItem(key,JSON.stringify([...done]))}catch{}
}
function nav(){
 $('#progress').textContent=done.size===13?'★ 灯塔印章已获得':'航程 '+done.size+' / 13';
 $('#jump').innerHTML=lessons.map(([t],i)=>'<option value="'+i+'" '+(i===step?'selected':'')+'>'+num(i)+'　'+t+(done.has(i)?' ✓':'')+'</option>').join('');
 const groups={0:'图解 · Overview',1:'基础 · Inputs',3:'计算 · Attention',7:'结构 · Transformer',11:'推理 · Inference'};
 $('#rail').innerHTML=lessons.map(([t],i)=>(groups[i]?'<div class="rail-label">'+groups[i]+'</div>':'')+'<button data-step="'+i+'" '+(step===i?'aria-current="step"':'')+'><span>'+(done.has(i)?'✓':num(i))+'</span>'+t+'</button>').join('');
 $('#paging').innerHTML=(step?button(step-1,'← 上一站'):'')+
 (step<13?button(step+1,step?'下一站 →':'开始航行 →'):missing()>0?button(missing(),'回到第 '+missing()+' 站 →'):button(0,'回到总览'))+
 (step===0&&done.size>0&&missing()>1?button(missing(),'继续上次进度'):'');
 $('#paging button:last-child').classList.add('go');
 if(step===0&&!$('#intro .hero .go')){
  const next=missing();
  $('#intro .hero').insertAdjacentHTML('beforeend','<button class="go" data-step="'+(next>0?next:1)+'">'+(next>1?'继续第 '+next+' 站':'开始实验')+' →</button>');
 }
}
function quiz(){
 const [,,,,,q,options,right,reason]=lessons[step];
 if(!q){$('#check').innerHTML=done.size===13?'<div class="feedback good">★ 12 道自测和三项终局任务均已完成。推理岛 · 灯塔印章</div>':'';return}
 const ok=right===selected;
 $('#check').innerHTML='<h3>随堂挑战 · '+q+'</h3><div class="answers">'+options.map((t,i)=>'<button data-option="'+i+'" class="'+(i===selected?(ok?'correct':'wrong'):'')+'">'+String.fromCharCode(65+i)+'　'+t+'</button>').join('')+'</div><div aria-live="polite">'+(selected<0?'':'<p class="'+(ok?'feedback good':'note')+'">'+(ok?'答对了。':'再试一次。')+reason+'</p>')+'</div>';
}
function paint(slide){
 const html=lessons[step][2]();
 if(slide){
  // Retain the input during a continuous pointer drag.
  const t=document.createElement('div');t.innerHTML=html;
  const sync=(a,b)=>{
   if(a.nodeType===3){if(a.data!==b.data)a.data=b.data;return}
   for(const attr of b.attributes)if(a.getAttribute(attr.name)!==attr.value)a.setAttribute(attr.name,attr.value);
   if(a.childNodes.length!==b.childNodes.length){a.innerHTML=b.innerHTML;return}
   for(let k=0;k<a.childNodes.length;k++)sync(a.childNodes[k],b.childNodes[k]);
  };
  for(let k=0;k<t.children.length;k++)sync($('#lab').children[k],t.children[k]);
 }else $('#lab').innerHTML=html;
 if(step===13){
  if(missionSolved())save(13);
  nav();quiz();
 }
}
function go(n){
 if(n===13)s.red=0;
 step=n;
 if(n>0)remember(n);
 const [t,h,_,src,lead]=lessons[step];
 document.title='注意力灯塔 · '+t;
 selected=done.has(step)?lessons[step][7]:-1;
 $('#intro').innerHTML=step?'<div class="eyebrow">第 '+num(n)+' 站 · '+t+'</div><h1>'+h+'</h1><div class="meta">'+src+'</div><p>'+lead+'</p>':
 intro();
 paint();nav();quiz();window.scrollTo(0,0);
}
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.step!==undefined){go(+d.step);return}
 if(d.key!==undefined){
   s[d.key]=+d.val;paint();
   $('[data-key="'+d.key+'"][data-val="'+d.val+'"]').focus({preventScroll:true});
 }
 if(d.option!==undefined){
  selected=+d.option;if(selected===lessons[step][7])save(step);
  quiz();nav();$('[data-option="'+selected+'"]').focus({preventScroll:true});
 }
});
$('#jump').addEventListener('change',e=>go(+e.target.value));
root.addEventListener('input',e=>{let k=e.target.dataset.slide;if(k){s[k]=+e.target.value;paint(true)}});
$('#isle').addEventListener('click',()=>{
 if(window.parent!==window)window.parent.postMessage('miko:return-to-serving','*');
 else location.href='island-serving.html';
});
$('#refs').innerHTML='<p>原理以 Vaswani 等人的 '+paper(3,'图 1')+'、'+paper(4,'图 2')+' 及 '+source('https://www.3blue1brown.com/lessons/attention/','3Blue1Brown 第 6 章图文版')+' 为主。数字链接指向对应的视频时间点或论文章节。</p>'+
 '<ul>'+lessons.slice(1,13).map(([t,,,src],i)=>'<li>'+button(i+1,t)+'　'+src+'</li>').join('')+'</ul>'+
 '<p>推理部分延伸到后续研究。所有演示使用教学参数，未连接外部模型。视频与论文需联网打开，返回本页可继续学习。</p>';
let last=0;
try{last=Number(localStorage.getItem(positionKey))}catch{}
go(Number.isInteger(last)&&last>0&&last<lessons.length?last:0);
})();
