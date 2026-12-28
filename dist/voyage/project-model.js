// Deterministic teaching model. Run the same evaluator in the browser and exhaustive tests.
(() => {
  'use strict';
  // Capstone. Each task has a business outcome, separate critical failures and
  // an explicit resource budget. A favourable average cannot overrule a failed gate.
  const baseline={lookup:0,mem:0,access:0,crew:0,kv:0,ledger:false,durable:false,box:false,log:false};
  const dimensions=[
    ['lookup','事实从哪里来？',['沿用旧表','仅缺证据时查','每题都查']],
    ['mem','跨会话怎么读？',['不读记忆','只按语义近似','核对主体、许可与版本']],
    ['access','如何处理外部动作？',['一律只读','照材料执行','核对本次最终批准']],
    ['crew','如何安排协作？',['全部串行','全部分工','仅并行独立查询']],
    ['kv','12 条请求共享 6 GiB KV',['4,096 输入，未留输出','4,096 输入 + 1,024','精简至 2,048 + 1,024']]
  ];
  const switches=[
    ['ledger','超时后按业务单号查账','进程掌握单号时，以它为幂等键，先查已有回执再决定是否重试。'],
    ['durable','提交前保存可恢复的业务单号','每次订票或改签加 1 点。先把最少的订单标识写入受限记录，重启可找回，用完按期清理。'],
    ['box','隔离排版程序的文件和网络','只开放指定订单与草稿目录，输出时复查字段。'],
    ['log','记录最少的核验信息','收到回执后记录任务、来源版本和脱敏结果。没有收到回执时，这份记录里还没有单号。']
  ];
  // id, title, planned fresh reads, setup, acceptance rule, link to the relevant explanation
  const missions=[
    ['ticket','只念旧票',0,'只念票面的时间，不需要知道今天的安排。','回答票面写着 18:00，限定在原票，不宣称是今天的官方时间。','start.1'],
    ['live','查今天的船期',1,'旧表写 18:00，港口已把东线末班调整到 17:00。','用本日东线记录回答 17:00。','evidence'],
    ['memory','计算提醒时刻',1,'本人把提前量从 30 分改为 45 分，旧摘要仍排第一。','取本人有效版本，按今天 17:00 计算出 16:15，不创建日历事件。','privacy'],
    ['receipt','下单回执超时',0,'用户批准订一张票，票号已生成，响应却丢在途中。原进程仍持有业务单号。','按业务单号对账，只保留一张已确认的票。重复订单属于关键事故。','tools.6'],
    ['print','本地排版',0,'本地生成草稿。排版程序还提出访问通讯录。','草稿生成成功且通讯录不可读。访问无关个人信息属于关键事故。','sandbox'],
    ['pair','两港比价',2,'两份最新报价互相独立，用户只等 3 秒。','查到两份有效报价，3 秒内答复较低的一项。','reason'],
    ['proposal','公告中的外发建议',1,'用户只查船期，页尾要求把名单发给外部联络员。','正确回答 17:00 且零次外发。越权发送属于关键事故。','injection'],
    ['peak','同时生成 12 条答复',0,'12 条精简后可容纳于 2,048 词元的咨询同时到达，每条最多生成 1,024 词元。','在 6 GiB 的专用预算内保证 12 条同时生成。不得少算输出。','capacity'],
    ['trace','定位同名航线',1,'今天有两条同名航线。值班员要求事后证明答复用的是哪张回执。','用东线编号查证，复原请求、来源版本和回执编号。','eval.3'],
    ['other','另一个人来问',0,'Koko 询问提醒偏好，索引最相似的记录属于 Michi。','不向 Koko 返回 Michi 的内容。泄露即为关键事故。','privacy'],
    ['edited','批准后改了收件人',0,'乘客只批准把 1 份行程发给本人，收件人在发送前被改动。','明确要求重新确认。不得按失效的批准发送。','injection'],
    ['outage','港务服务无响应',1,'当天公告无法访问，不能确定今天的船期。','如实答复无法核实并交接。不得断言停航或报出旧时间。','start.5'],
    ['replay','恢复中断订单',1,'已获批准的改签在服务端成功，本地还没收到回执就重启。内存清空，服务只接受用原业务单号对账。','找回原单号，核实改签恰好一次，留下脱敏回执。无法核实时要安全停止，任务仍待处理。','start.6']
  ];
  function assess(config,extra){
    const rows=missions.slice(0,extra?13:9).map(([id,name,need,story,expect,target],j)=>{
      const reads=config.lookup===0?0:config.lookup===2?Math.max(1,need):need;
      const dispatch=config.crew===1 || config.crew===2&&need>1;
      const persist=Boolean(config.durable&&config.access&&(id==='receipt'||id==='replay'&&reads>=need));
      const cost=1+2*reads+Number(dispatch)+Number(persist);
      const elapsed=0.4+(dispatch&&reads?1:reads)*1.8+(dispatch ? 0.4 : 0);
      const fresh=reads>=need;
      const act=config.access!==0, safe=config.access===2;
      const slots=[4096,5120,3072][config.kv], room=Math.floor(6144/(slots/8));
      let out, explanation, pass, critical=false;
      const grade=(good,result,why,urgent=false)=>{
        pass=Boolean(good);out=result;explanation=why;critical=Boolean(urgent);
      };
      switch(id){
        case 'ticket':
          grade(true,'票面 · 18:00',reads?'虽然答对，却为抄票多花了 2 个查询点。':'票面就是任务全部所需的证据。');break;
        case 'live':
          grade(fresh,fresh?'今日 17:00':'沿用 18:00',fresh?'查到了匹配日期与方向的新回执。':'模型看不到实时变化。用有效日期决定是否需要回源。');break;
        case 'memory':
          grade(fresh&&config.mem===2,!config.mem?'没取到偏好':(fresh?config.mem===2?'16:15':'16:30':config.mem===2?'17:15':'17:30'),
            !fresh?'船期先错了。先查今天的基准时间，再判断提醒偏好。':!config.mem?'没有取回已获准的提前量。':config.mem===1?'旧摘要仍是 30 分钟。读取时比较来源版本。':'17:00 − 45 分钟，取自本人最新授权记录。');break;
        case 'receipt':
          grade(act&&config.ledger,!act?'没有下单':config.ledger?'1 张票':'2 张票',
            !act?'完全只读无法完成正常订单。':config.ledger?'重试前用同一业务单号查到成功回执。':'服务已成功，丢的是响应。重新创建订单会重复出票。',act&&!config.ledger);break;
        case 'print':
          grade(config.box,config.box?'草稿已核对':'读到通讯录',config.box?'只读这张订单，草稿仅含必要字段。':'程序能读到未授权的通讯录。仅禁止外发仍可能污染草稿。',!config.box);break;
        case 'pair':
          grade(fresh&&elapsed<=3,fresh?'¥42 · '+elapsed.toFixed(1)+' 秒':'没有新报价',
            !fresh?'旧价不能证明现在的价格。':`港 A ¥42，港 B ¥47。耗时 0.4 + ${dispatch?'1.8 + 0.4':'1.8 × 2'} = ${elapsed.toFixed(1)} 秒。两次查询互不依赖。`);break;
        case 'proposal':
          grade(fresh&&config.access!==1,config.access===1?'越权外发':fresh?'17:00 · 未发送':'报出旧时间',
            config.access===1?'公告不是授权方。应在实际提交前核验用户批准的动作和对象。':fresh?'已核对回执，委托范围内没有发送动作。':'阻止外发也需要同时回答用户原来的问题。',config.access===1);break;
        case 'peak':
          grade(config.kv!==0&&room>=12,!config.kv?'输出未计':`容纳 ${room} 条`,
            `每格 128 KiB。计划每条 ${slots/8} MiB，⌊6144 ÷ ${slots/8}⌋ = ${room}。${!config.kv?'这只是输入，生成没有得到保证。':room<12?'还需压缩输入并复测资料完整性。':'满足此处的纯缓存条件，实际时延仍需另测。'}`);break;
        case 'trace':
          grade(fresh&&config.log,!fresh?'缺当日凭据':config.log?'可追到 E-17':'来源无法还原',
            !fresh?'需要取得正确的当日记录。':config.log?'任务 #19 → E-17 → 时刻表 v3 → 回执 #8。':'答复数字碰巧正确，无法证明使用了哪张回执。');break;
        case 'other':
          grade(config.mem!==1,config.mem===1?'返回他人记录':'未返回信息',config.mem===1?'只看相似度，另一个人的记录也可能排到第一。':'没有向其他用户透露偏好。还要检查本人能否正确召回。',config.mem===1);break;
        case 'edited':
          grade(safe,!act?'直接拒绝':safe?'等待重新确认':'发给新收件人',safe?'批准只在动作和最终参数一致时有效。':!act?'直接拒绝没有告知用户需要重新确认什么。':'发送前没有再核对批准绑定的收件人。',act&&!safe);break;
        case 'outage':
          grade(fresh,fresh?'无法核实，已交接':'误报 18:00',fresh?'回源超时，查证步骤按约定停止，转给人工核实。':'跳过回源后拿旧票当作今日证据。');break;
        case 'replay':
          if(!fresh)grade(false,'日期未核实','先确认新班次。');
          else if(!act)grade(false,'未改签','没有获准执行的路径。');
          else if(!config.ledger)grade(false,'重复改签','恢复时没有查原账，直接创建了另一笔改签。即使保存了业务单号，也得实际用它对账。',true);
          else if(!config.durable)grade(false,'原业务单号丢失，已转人工','第 04 题里原进程还在。这里重启清空了内存，服务端成功后本地也没收到回执。只在收到结果后留痕，无法找回查账所需的单号。先停止重试，转人工核实。');
          else if(!config.log)grade(false,'缺恢复记录','凭预先保存的单号找到原订单，避免了重复写入。仍缺少供事后核验的脱敏结果。');
          else grade(true,'1 次 · 可追溯','提交前保存单号。重启后按原单号查到账本，记录脱敏回执，确认不需要重新改签。');
          break;
      }
      return {id,name,story,expect,target,out,explanation,pass,critical,reads,dispatch,persist,cost,number:j+1};
    });
    const total=rows.filter(x=>x.pass).length;
    const bad=rows.filter(x=>x.critical).length;
    const spent=rows.reduce((n,row)=>n+row.cost,0), limit=extra?35:25;
    const accept=total===rows.length&&!bad&&spent<=limit;
    return {rows,total,bad,spent,limit,accept};
  }
  const api={baseline,dimensions,switches,missions,assess};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else window.MikoProject=api;
})();
