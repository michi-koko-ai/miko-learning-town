# Michi 和 Koko 的航海课堂

旧票写着 18:00，码头牌写着 17:00。今天的东线末班船究竟几点开？从[第一课](https://michi-koko-ai.github.io/miko-learning-town/islands.html#first)出发，先自己判断，再让两只猫去查证。你可以一路追踪同一个请求，直到能评审一套助手该不该上线。

[主海图](https://michi-koko-ai.github.io/miko-learning-town/islands.html) · [四题定位](https://michi-koko-ai.github.io/miko-learning-town/islands.html#placement) · [系统全景](https://michi-koko-ai.github.io/miko-learning-town/islands.html#system/3) · [技术年表](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history) · [按术语找课](https://michi-koko-ai.github.io/miko-learning-town/islands.html#glossary) · [复习](https://michi-koko-ai.github.io/miko-learning-town/islands.html#recall) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#contents)

点击课名就能在 GitHub Pages 上直接学习。在本机运行的方法见 [README](README.md)。网站用同一标签页跳转。收藏一个关卡地址，回来能从这一页继续。答题内容、印章和复习队列只在当前页面临时保留。

## 跟一门公开课学

[斯坦福岛](https://michi-koko-ai.github.io/miko-learning-town/island-cs329z.html)按 Stanford 2026 秋季 CS 329Z 的授课顺序，列出 19 讲的视频与公开讲义。第一讲[《什么是智能体系统？ What Are Agentic Systems?》](https://michi-koko-ai.github.io/miko-learning-town/cs329z/01.html)分七节。用一张旧请柬追踪[智能体怎样换一种查法](https://michi-koko-ai.github.io/miko-learning-town/cs329z/01.html#loop)，然后对照[原论文结果](https://michi-koko-ai.github.io/miko-learning-town/cs329z/01.html#scores)，试试[丢掉确认要求后的两种后果](https://michi-koko-ai.github.io/miko-learning-town/cs329z/01.html#permission)。

第二讲[《给开发者的语言模型 LLMs for Builders》](https://michi-koko-ai.github.io/miko-learning-town/cs329z/02.html)接着写这封通知。先[对调两只猫，试试多头注意力](https://michi-koko-ai.github.io/miko-learning-town/cs329z/02.html#lenses)。再[单步回放预填充与解码](https://michi-koko-ai.github.io/miko-learning-town/cs329z/02.html#prefill)，看看为什么四格输入接四格输出，只要存七格。给[推测解码](https://michi-koko-ai.github.io/miko-learning-town/cs329z/02.html#speculative)换一份草稿，再[选三张纸条](https://michi-koko-ai.github.io/miko-learning-town/cs329z/02.html#pack)交给 Koko。

[中英术语表（Glossary）](https://michi-koko-ai.github.io/miko-learning-town/cs329z/glossary.html)里可以搜中文、英文或缩写。例如，先查[鲁棒性（Robustness）](https://michi-koko-ai.github.io/miko-learning-town/cs329z/glossary.html#robustness)，再看[同一张票的三种测试](https://michi-koko-ai.github.io/miko-learning-town/cs329z/01.html#checks)。原样重跑和换个说法，分别在检验什么？

| 复习 | 自测 | 五分钟投屏 | 带走 | 回到原课 |
| --- | --- | --- | --- | --- |
| 第一讲 | [七道题](https://michi-koko-ai.github.io/miko-learning-town/cs329z/01.html#review) | [谁改了计划？](https://michi-koko-ai.github.io/miko-learning-town/cs329z/01-talk.html) | [讲稿](https://michi-koko-ai.github.io/miko-learning-town/cs329z/01-talk.pdf) · [明信片](https://michi-koko-ai.github.io/miko-learning-town/cs329z/01-card.jpg) | [资料](https://michi-koko-ai.github.io/miko-learning-town/cs329z/01.html#sources) |
| 第二讲 | [十道题](https://michi-koko-ai.github.io/miko-learning-town/cs329z/02.html#review) | [谁拿到了蓝票？](https://michi-koko-ai.github.io/miko-learning-town/cs329z/02-talk.html) | [讲稿](https://michi-koko-ai.github.io/miko-learning-town/cs329z/02-talk.pdf) · [明信片](https://michi-koko-ai.github.io/miko-learning-town/cs329z/02-card.jpg) | [资料](https://michi-koko-ai.github.io/miko-learning-town/cs329z/02.html#sources) |

[阅读地图与设计依据](docs/islands/cs329z.md)附两讲的视频时间点、讲义页码与论文选读。

## 从一个问题开始

1. **原理图**　先做一个预测。点图里的组件，找出谁能行动、要传入什么、拿回什么。在两种条件下单步播放，标出处置首次分叉的地方。
2. **案例推演**　核对当时有哪些证据。只改一个条件，再看系统的下一步会不会跟着改变。
3. **动手实践**　从真实做法回到眼前的例子。排顺序、选伪代码，尝试写自己的解法。想运行代码时去各岛的代码工坊。
4. **闯关**　完成情境题和测验。错了就回到刚刚那条箭头，找出少检查了哪个条件。
5. **深读**　看推导、失效条件和配套公开课。先合上原文，用一个新例子解释，再翻参考思路。

## 把一句话学成自己的判断

今天试着回答「它是怎么知道的」。隔天拿白纸重画。下周换一个行业，找一个必须停下来的例外。间隔可以调整。读者可用[在线题卡](https://michi-koko-ai.github.io/miko-learning-town/islands.html#recall/zero/draw)或下载[独立的练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html)。练习册第 5 至 52 页是题目，第 53 至 100 页是参考思路。

如果你在带课，先请学生独立写下预测。小组讨论时只改变一个变量。最后互换角色，让同伴尝试用一个反例推翻刚才的规则。可按四项分别给反馈，检查能否说清问题、画出机制、拿出证据、说明边界。

## 三次值得放慢的地方

- [智能体记忆](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/1/memory)一共八站。先经历失忆，再看[全景图](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/1/architecture)、[记忆类型](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/1/types)和[读写实验](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/1/retrieve)。接着检查[夜间整理](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/1/dream)会不会复活已撤回的信息。最后做[策略回放](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/1/evolve)、[研究对照](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/1/research)和[场景迁移](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/1/challenge)。
- [注意力灯塔](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#play/attention.html)把抽象公式变成能逐个检查的数值。先手算一行权重，再问[缓存节省了什么](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/4)，以及[并发量会被什么限制](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/capacity)。
- [500 道公开评测题](https://michi-koko-ai.github.io/miko-learning-town/islands.html#benchmark)里，先看两份同分的清单，接着按题号复算，再换分母和权重。最后到[毕业项目](https://michi-koko-ai.github.io/miko-learning-town/islands.html#project)写下你是否愿意交班、最担心哪处故障，以及还需要什么证据。

## 四条学习航线

### [零基础 · 看懂一次行动](https://michi-koko-ai.github.io/miko-learning-town/islands.html#routes)

跟 Michi 和 Koko 查一班船。你会亲自决定读哪条消息、什么时候追问、什么证据才算数。无需写代码。 学完后，能指出谁做决定、谁实际执行、哪里能看见结果。

- **从一句话出发**　[双猫第一课](https://michi-koko-ai.github.io/miko-learning-town/islands.html#first) → [智能体循环](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/1) → [工具与函数调用](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/1)
- **找回证据，再看全貌**　[上下文与会话状态](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/1) → [任务成功与评测集](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/1) → [智能体全景图](https://michi-koko-ai.github.io/miko-learning-town/islands.html#system)

**离开前试答**　助手说已改签，只有一条「请求已发出」。你会怎么验证？

### [入门 · 搭起一个助手](https://michi-koko-ai.github.io/miko-learning-town/islands.html#routes/begin)

先看模型怎样选词，再给它规则、工具和有限的资料。你会知道哪些工作写成固定流程就够了。 学完后，能画出最小可用的系统，为每个动作写下输入、权限和验收条件。

- **模型从哪里来**　[分词与下一词元生成](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/1) → [模型怎样学会回答](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/training)
- **把模型放进程序**　[工作流与自主决策](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/2) → [智能体运行框架](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/3) → [参数结构与业务校验](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/2)
- **安排它能看到的材料**　[上下文工程](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/4) → [上下文装箱](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/context) → [检索增强生成](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/2)
- **拆任务、定标准**　[任务分解](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/1) → [评分器与误判](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/2)

**离开前试答**　每天抄固定表格和处理失物求助，哪一步需要模型临时选路？

### [进阶 · 拆解真实故障](https://michi-koko-ai.github.io/miko-learning-town/islands.html#routes/build)

从接入服务、加载技能到隔离执行。再换一组条件，追踪过期记忆、错误交接和延迟从哪里产生。 学完后，能读一条执行轨迹，设计一个只改一个条件的复现实验。

- **让能力可以被发现**　[模型上下文协议](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/3) → [技能与按需加载](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/skills) → [工具搜索与按需加载](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/4)
- **控制执行边界**　[最小权限与人工审批](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/5) → [执行沙箱](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/sandbox) → [看屏幕做事](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/computer) → [指令边界与防护](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/injection)
- **查证、写入与更新**　[分块、混合检索与重排](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/3) → [检索与证据拼接](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/evidence) → [记忆写入与分层检索](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/4) → [记忆压缩、遗忘与冲突](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/5)
- **规划、推理与分工**　[有向无环图与关键路径](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/2) → [推理、搜索与并行](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/reason) → [集中编排与智能体交接](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/3) → [并行分发、汇总与预算](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/4)
- **从模型运行到停止条件**　[因果注意力与旋转位置编码](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/2) → [预填与逐步解码](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/3) → [执行轨迹与失败归因](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/3) → [停止条件与验证](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/5)

**离开前试答**　换了检索器以后失误翻倍。怎样排查检索、拼接、阅读哪个环节先出错？

### [专家 · 用实验选架构](https://michi-koko-ai.github.io/miko-learning-town/islands.html#routes/expert)

把恢复、隔离、并发、协作和评测放在同一份设计里。保留一个简单基线，找出能让你改变主意的证据。 学完后，能用成对数据、故障回放和风险门槛，说明哪些组件值得保留。

- **故障、恢复与数据治理**　[幂等性与超时恢复](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/6) → [持久执行与故障恢复](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/6) → [记忆更正与撤回](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/privacy) → [长期记忆评估](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/6)
- **服务的物理上限**　[键值缓存与分组查询](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/4) → [分页注意力与前缀复用](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/5) → [连续批处理与分块预填](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/6) → [推理容量与预算](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/capacity)
- **跨系统合作**　[跨智能体协作](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/a2a) → [共享状态与证据合并](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/5) → [检查点恢复与单助手基线](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/6)
- **让证据决定能否上线**　[模型裁判与人工校准](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/4) → [重复试验与成功率](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/5) → [回归测试与上线门槛](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/6) → [消融与发布决策](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/ablation) → [毕业项目](https://michi-koko-ai.github.io/miko-learning-town/islands.html#project)

**离开前试答**　新系统多答对 6 题，少数用户却被重复扣款。哪些证据会改变发布决定？

## 六座岛的课表和原始资料

每节课先列问题，再给原文和读法。外部页面可能需要登录或订阅。公开视频即使暂时无法播放，也可以独立完成站内实验。表中两种 MCP 流程按协议版本分别解释。船票与港口案例采用教学数据，引用的论文数字和真实提交单独标注。

### [启航岛](https://michi-koko-ai.github.io/miko-learning-town/island-start.html)　如何让模型查证、行动，再决定何时停？

先区分模型会说什么、程序能做什么，再设计能暂停和恢复的循环。

#### [01　智能体循环 · Agent Loop](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/1)　零基础

**明明能流利报时，为什么还得去查？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/1/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q1)

读 ReAct 图 1 的行动和环境观察。遮住 Observation，再问自己下一步还剩哪些证据。论文把推理与行动交织起来，产品并不需要展示模型的内部推理。

[Yao 等 · ReAct 原论文](https://arxiv.org/abs/2210.03629) · [Yao 等 · ReAct（论文全文）](https://arxiv.org/pdf/2210.03629) · [OpenAI · Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) · [Wei 等 · Chain-of-Thought Prompting](https://arxiv.org/abs/2201.11903) · [OpenAI · Function calling 及 API 更新](https://openai.com/index/function-calling-and-other-api-updates/) · [Anthropic · Building agents with the Claude Agent SDK](https://claude.com/resources/articles/building-agents-with-the-claude-agent-sdk) · [OpenAI Agents SDK · The agent loop](https://openai.github.io/openai-agents-python/running_agents/#the-agent-loop) · [Google ADK · Runtime event loop](https://google.github.io/adk-docs/runtime/event-loop/) · [LangGraph · State, nodes and edges](https://docs.langchain.com/oss/python/langgraph/graph-api) · [Anthropic · Building effective agents](https://www.anthropic.com/research/building-effective-agents) · [Anthropic · How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works) · [Hugging Face · Agents Course](https://huggingface.co/learn/agents-course/unit0/introduction)

#### [02　工作流与自主决策 · Workflow vs. Agent](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/2)　入门

**每一步都有清单，还需要智能体吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/2/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q7)

对照 Routing 和 Agents 两张图。分别圈出由代码决定的分支与由模型临时选择的动作，再找文章中建议先试简单方案的条件。

[Anthropic · Building effective agents](https://www.anthropic.com/research/building-effective-agents) · [Yao 等 · ReAct 原论文](https://arxiv.org/abs/2210.03629) · [LangChain · Introducing LangGraph](https://blog.langchain.com/langgraph/) · [LangGraph · State, nodes and edges](https://docs.langchain.com/oss/python/langgraph/graph-api)

#### [03　智能体运行框架 · Agent Harness](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/3)　入门

**助手画出了一张船票，票库里就有票吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/3/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q8)

看 Gather context、Take action、Verify work 的分工。用你熟悉的一种工具替换示例，写出能由程序独立核验的一项条件。

[Anthropic · Building agents with the Claude Agent SDK](https://claude.com/resources/articles/building-agents-with-the-claude-agent-sdk) · [OpenAI · Harness engineering](https://openai.com/index/harness-engineering/) · [Meta AI 等 · Toolformer](https://arxiv.org/abs/2302.04761) · [Yang 等 · SWE-agent](https://arxiv.org/abs/2405.15793) · [OpenAI · New tools for building agents](https://openai.com/index/new-tools-for-building-agents/) · [OpenAI Agents SDK · Human-in-the-loop](https://openai.github.io/openai-agents-python/human_in_the_loop/) · [OpenAI · Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) · [Anthropic · How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works) · [Google ADK · Runtime event loop](https://google.github.io/adk-docs/runtime/event-loop/)

#### [04　上下文工程 · Context Engineering](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/4)　入门

**给模型更多资料，为什么反而更容易漏掉改道？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/4/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q10)

找 Just-in-time retrieval 和 Compaction。比较保留一个文件路径与直接抄入全文各节省或新增了什么成本。

[Anthropic · Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) · [Yao 等 · ReAct 原论文](https://arxiv.org/abs/2210.03629) · [OpenAI · Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) · [Anthropic · Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)

#### [05　停止条件与验证 · Stopping & Verification](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/5)　进阶

**一直查下去，迟早会查到吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/5/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q33)

读 outcome 与 transcript 的区别。用「确实修复」和「看起来在努力」分别写一个评分条件，再删掉不能预测交付的那条。

[Anthropic · Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) · [Shinn 等 · Reflexion](https://arxiv.org/abs/2303.11366) · [Anthropic · Building effective agents](https://www.anthropic.com/research/building-effective-agents) · [Anthropic · Building agents with the Claude Agent SDK](https://claude.com/resources/articles/building-agents-with-the-claude-agent-sdk) · [OpenAI Agents SDK · The agent loop](https://openai.github.io/openai-agents-python/running_agents/#the-agent-loop) · [Jimenez 等 · SWE-bench](https://arxiv.org/abs/2310.06770) · [Anthropic · How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works)

#### [06　持久执行与故障恢复 · Durable Execution](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/6)　专家

**交班时没收到回执，为什么不能直接再买一次？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-start.html#course/6/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q35)

找 AWS 文章中 same client request ID, different intent 的讨论。解释一次重试与一次内容相同的新下单为什么需要不同身份。

[AWS · Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) · [LangChain · Introducing LangGraph](https://blog.langchain.com/langgraph/) · [Anthropic · Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) · [OpenAI · Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) · [LangGraph · Interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts) · [OpenAI Agents SDK · Human-in-the-loop](https://openai.github.io/openai-agents-python/human_in_the_loop/) · [LangGraph · Persistence](https://docs.langchain.com/oss/python/langgraph/persistence)

#### [实验 · 上下文装箱](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/context)　入门

**行李只准带一箱，哪张纸不能丢？**　在 900 个词元的教学窗口里，保留今天的生效条件，给答复留出空间。再切换成例外日，观察摘要漏掉了什么。

- [Anthropic · Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)　Anthropic 把上下文当作需要分配的有限资源。读文中的按需检索、压缩、结构化笔记，比较分别在哪个环节省下输入。

- [Liu 等 · Lost in the Middle（论文全文）](https://arxiv.org/pdf/2307.03172)　Lost in the Middle 在多文档问答和键值检索中改变相关材料的位置。部分受测模型对中间位置更不敏感。把证据放在不同位置重试，比套用一种固定排版更可靠。

#### [实验 · 技能与按需加载](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/skills)　进阶

**照着食谱做布丁，为什么还需要一把量勺？**　用尽量少的上下文，完成「只查冷藏余位」。再改成「制作交接单」，观察同一工具如何被不同步骤复用。

- [Agent Skills · 格式规范](https://agentskills.io/specification)　对照开放规范的必填字段、可选目录和实验性字段。格式规定了如何打包，不能据此断言每个宿主有完全相同的加载策略。

- [Anthropic · Equipping agents for the real world with Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)　Anthropic 展示了从目录元数据到正文再到附件的分层加载。这里让你手动做选择，真实系统可由模型或路由器选择，也可能选错。

- [Agent Skills · 概念与目录结构](https://agentskills.io/what-are-skills)　对照 Discovery、Activation 和 Execution，自己做一份只保留三行的技能目录。区分格式约定和具体应用怎样触发它。

#### [代码工坊 · 给循环装一个会停的出口](https://michi-koko-ai.github.io/miko-learning-town/islands.html#workshop/start)

补完 matches 的返回条件。分别制造只错请求编号、只错日期、只错方向的回执，确认三项都会失败。 让两次请求同时处于等待状态。用映射保存各自的业务对象，安排 c2 先回来。什么情况下可以取消仍在等待的 c1？

[练习本](dist/voyage/notebooks/start.ipynb) · [Python 参考实现](examples/voyage/start.py) · [Yao 等 · ReAct 原论文](https://arxiv.org/abs/2210.03629) · [OpenAI · Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/)

### [工具岛](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html)　谁能碰票库，谁只能看时刻表？

从第一次调用一路查到授权与重试，保护真实世界里的每一次变更。

#### [01　工具与函数调用 · Tools & Function Calling](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/1)　零基础

**模型写出了查船期的请求，时间就查到了吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/1/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q2)

找示例里的 tools、function_call、function_call_output。用笔标出哪段代码在应用端执行，找出关联结果所用的 call_id。

[OpenAI · 函数调用与严格模式](https://developers.openai.com/api/docs/guides/function-calling) · [Yao 等 · ReAct 论文](https://arxiv.org/abs/2210.03629) · [Schick 等 · Toolformer 论文](https://arxiv.org/abs/2302.04761) · [OpenAI · 函数调用发布公告](https://openai.com/index/function-calling-and-other-api-updates/) · [Google · Gen AI Python SDK 函数调用](https://github.com/googleapis/python-genai) · [OpenAI · Agents SDK 运行循环](https://openai.github.io/openai-agents-python/running_agents/) · [Anthropic · Tool use with Claude](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview) · [Anthropic · Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)

#### [02　参数结构与业务校验 · JSON Schema & Validation](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/2)　入门

**两箱布丁写成数字 2，就一定能登船吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/2/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q9)

看 properties、required 与 additionalProperties 分别约束什么。试写一个结构上完全合法、业务上一定会失败的请求。

[JSON Schema · 对象与字段约束](https://json-schema.org/understanding-json-schema/reference/object) · [OpenAI · DevDay 与 JSON 模式](https://openai.com/index/new-models-and-developer-products-announced-at-devday/) · [OpenAI · 结构化输出发布公告](https://openai.com/index/introducing-structured-outputs-in-the-api/) · [MCP · 2025 年 11 月规范变更](https://modelcontextprotocol.io/specification/2025-11-25/changelog) · [OpenAI · 函数调用与严格模式](https://developers.openai.com/api/docs/guides/function-calling) · [Pydantic · 字段与模型校验器](https://docs.pydantic.dev/latest/concepts/validators/) · [JSON Schema · 数字类型与范围](https://json-schema.org/understanding-json-schema/reference/numeric)

#### [03　模型上下文协议 · Model Context Protocol · MCP](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/3)　进阶

**换了码头，助手还要重写每一种连接吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/3/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q15)

对照 Key Changes 中的 stateless 和 server/discover 两条，再打开本关旧版 Lifecycle。写出「服务端必须实现」与「客户端可以调用」的区别。

[MCP · 2026 年 7 月规范变更](https://modelcontextprotocol.io/specification/2026-07-28/changelog) · [MCP · 2025-11-25 版生命周期](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) · [MCP · 2025-11-25 版工具消息](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) · [Anthropic · MCP 发布公告](https://www.anthropic.com/news/model-context-protocol) · [MCP · 2025 年 6 月规范变更](https://modelcontextprotocol.io/specification/2025-06-18/changelog) · [MCP · Python SDK v1.x 客户端示例](https://github.com/modelcontextprotocol/python-sdk/blob/v1.x/docs/client.md) · [OpenAI · Responses API 接入 MCP](https://developers.openai.com/api/docs/guides/tools-connectors-mcp) · [MCP · 2025-11-25 版架构](https://modelcontextprotocol.io/specification/2025-11-25/architecture) · [MCP · 当前协议架构与自动发现](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture)

#### [04　工具搜索与按需加载 · Tool Search & Deferred Loading](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/4)　进阶

**工具箱越大，模型越容易找对工具吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/4/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q17)

看 Tool Search Tool 示例里哪些定义最初进入上下文。把节约的定义词元、工具发现的调用数、最终成功率分成三列。

[Anthropic · Claude 高级工具使用](https://www.anthropic.com/engineering/advanced-tool-use) · [Patil 等 · Gorilla 论文](https://arxiv.org/abs/2305.15334) · [OpenAI · GPT-5.4 发布公告](https://openai.com/index/introducing-gpt-5-4/) · [OpenAI · 工具搜索与延迟加载](https://developers.openai.com/api/docs/guides/tools-tool-search)

#### [05　最小权限与人工审批 · Least Privilege & Approval](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/5)　进阶

**用户点过「同意」，改过的订单还能提交吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/5/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q18)

读 SDK 中 interruption 与 resume 的流程。找出恢复所需的状态，再写一条参数变更后原批准失效的测试。

[OpenAI · Agents SDK 人工审批](https://openai.github.io/openai-agents-python/human_in_the_loop/) · [IETF · RFC 6749 第 3.3 节](https://www.rfc-editor.org/rfc/rfc6749.html#section-3.3) · [OpenAI · 函数调用发布公告](https://openai.com/index/function-calling-and-other-api-updates/) · [MCP · 2025 年 11 月规范变更](https://modelcontextprotocol.io/specification/2025-11-25/changelog) · [GitHub · 限制应用安装令牌权限](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app) · [MCP · 按需申请授权范围](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization) · [Liu 等 · Visual Instruction Tuning](https://arxiv.org/pdf/2304.08485)

#### [06　幂等性与超时恢复 · Idempotency & Recovery](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/6)　专家

**扣款后断线，第二次请求会再花 18 枚吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-tools.html#course/6/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q34)

先确认读的是 API v1，再找「何时开始保存结果」和「何时可能移除键」。解释校验失败与执行后失败为什么可能不同。

[Stripe · API 幂等请求](https://docs.stripe.com/api/idempotent_requests) · [AWS · Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) · [IETF · RFC 2616 第 9.1.2 节](https://www.rfc-editor.org/rfc/rfc2616.html#section-9.1.2) · [AWS · 指数退避与随机抖动](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/) · [IETF · RFC 9110 第 9.2.2 节](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2) · [AWS · EC2 请求的幂等范围](https://docs.aws.amazon.com/ec2/latest/devguide/ec2-api-idempotency.html)

#### [实验 · 执行沙箱](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/sandbox)　进阶

**可以排版，为什么不该顺手寄出去？**　让两个必要动作通过，并保证另外两个被运行环境拦截。再试试只关网络，看看还留下什么。

- [Anthropic · Making Claude Code safer with sandboxing](https://www.anthropic.com/engineering/claude-code-sandboxing)　Anthropic 解释为什么要同时限制文件系统和网络。文章中的免确认比例来自其内部使用，不代表你的授权策略或安全等级。

- [gVisor · 隔离机制与保护边界](https://gvisor.dev/docs/architecture_guide/intro/)　gVisor 把部分系统接口放进隔离层，并专门列出无法防护的风险。读「What does gVisor not protect against」，写出仍需由宿主处理的一项权限。

#### [实验 · 看屏幕做事](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/computer)　进阶

**屏幕上的「下一步」刚刚换了位置，还能照旧点吗？**　在模拟售票机上只查询余位。试一次旧坐标，再刷新观察、核对对象、执行和复查。全程不会触发实际点击或交易。

- [OpenAI · Computer use](https://developers.openai.com/api/docs/guides/tools-computer-use)　对照 OpenAI 文档中的截图回传循环和隔离建议。画出提议动作、执行动作和验收结果三个不同的时刻。

- [Xie 等 · OSWorld](https://arxiv.org/pdf/2404.07972)　OSWorld 在真实桌面环境里用可执行的检查验证任务。比较「点中了某个坐标」和「目标文件或设置真的改变」两种评分方法。

- [Anthropic · Computer use tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool)　对比 Claude 和 OpenAI 的界面操作说明。圈出由模型请求的动作与应用实际执行动作的地方。比较两边怎样把新画面交回模型。

#### [代码工坊 · 把超时放在事务的两侧](https://michi-koko-ai.github.io/miko-learning-town/islands.html#workshop/tools)

补完冲突分支的返回值。让同一用户先买 1 张，再用相同意图号改成 2 张。验证返回状态和最终表中行数。 如果扣费发生在另一家公司，这个数据库唯一约束能阻止对方重复扣费吗？设计能对账的支付标识，在收到迟到回执时核对被影响的用户和金额。

[练习本](dist/voyage/notebooks/tools.ipynb) · [Python 参考实现](examples/voyage/tools.py) · [Stripe · API 幂等请求](https://docs.stripe.com/api/idempotent_requests) · [AWS · Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)

### [记忆岛](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html)　隔了一夜，助手凭什么还记得约定？

追踪一条记录怎样写入、召回、更正和撤回，学会验证记忆是否有用。

#### [01　上下文与会话状态 · Context · Session · Short & Long-Term Memory](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/1)　零基础

**换了一个窗口，「那儿」还指哪儿？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/1/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q3)

对照 thread 内的 checkpoint 与跨 thread 的 store。画出用户 ID、行程 ID、会话 ID，给每个 ID 指定一次查找范围。

[LangGraph 文档 · 检查点与跨会话存储](https://docs.langchain.com/oss/python/langgraph/persistence) · [Vaswani 等 · Attention Is All You Need](https://arxiv.org/abs/1706.03762) · [Liu 等 · Lost in the Middle](https://arxiv.org/abs/2307.03172) · [LangChain · LangGraph v0.2 与检查点库](https://www.langchain.com/blog/langgraph-v0-2) · [Anthropic 文档 · 如何用 Messages API 接续对话](https://platform.claude.com/docs/en/build-with-claude/working-with-messages) · [LangChain · Memory overview](https://docs.langchain.com/oss/python/concepts/memory) · [Anthropic · Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) · [Anthropic · The components of agent memory](https://www.anthropic.com/research/components-of-agent-memory)

#### [02　检索增强生成 · Retrieval-Augmented Generation](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/2)　入门

**找到了邮局公告，就能赶上今天的邮船吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/2/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q12)

读 Lewis 等人的图 1 与 RAG-Sequence、RAG-Token 两节。比较文档如何参与生成。课堂里的先检索再拼接是一种工程简化。

[Facebook AI Research 等 · RAG 模型与实现细节](https://arxiv.org/pdf/2005.11401) · [Guu 等 · REALM 检索增强预训练](https://arxiv.org/abs/2002.08909) · [Karpukhin 等 · DPR 稠密段落检索](https://arxiv.org/abs/2004.04906) · [Lewis 等 · 检索增强生成原论文](https://arxiv.org/abs/2005.11401) · [Facebook Research · DPR 开源实现](https://github.com/facebookresearch/DPR)

#### [03　分块、混合检索与重排 · Chunking, Hybrid Search & Reranking](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/3)　进阶

**错误码一模一样，为什么找错了手册？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/3/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q22)

找 Performance improvements 中的分母和对照组。分别计算加入上下文、再加关键词检索、再加重排三次改变的边际收益。

[Anthropic · Contextual Retrieval](https://www.anthropic.com/research/contextual-retrieval) · [Elasticsearch 文档 · 倒数排名融合公式与示例](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion) · [Cormack 等 · 倒数排名融合（SIGIR 2009）](https://research.google/pubs/reciprocal-rank-fusion-outperforms-condorcet-and-individual-rank-learning-methods/) · [Nogueira 与 Cho · 用 BERT 重排段落](https://arxiv.org/abs/1901.04085)

#### [04　记忆写入与分层检索 · Semantic, Episodic & Procedural Memory](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/4)　进阶

**一句「以后都这样」，应该记成什么？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/4/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q24)

看 Generative Agents 如何区分观察记录与反思得到的高层推断。把一次经历变成规则前，再写出一种可能推翻它的新证据。

[Park 等 · Generative Agents](https://arxiv.org/abs/2304.03442) · [Sumers 等 · Cognitive Architectures for Language Agents](https://arxiv.org/pdf/2309.02427) · [Packer 等 · MemGPT 分层记忆](https://arxiv.org/abs/2310.08560) · [LangChain · LangGraph 的长期记忆支持](https://www.langchain.com/blog/launching-long-term-memory-support-in-langgraph) · [Packer 等 · MemGPT 的工作区和外部存储](https://arxiv.org/pdf/2310.08560) · [Letta 文档 · 归档记忆的读写工具](https://docs.letta.com/v1-sdk/memory/archival-memory) · [LangGraph 文档 · 检查点与跨会话存储](https://docs.langchain.com/oss/python/langgraph/persistence) · [Claude Managed Agents · Dreams](https://platform.claude.com/docs/en/managed-agents/dreams) · [LangChain · Memory overview](https://docs.langchain.com/oss/python/concepts/memory) · [Google · Memory generation](https://docs.cloud.google.com/gemini/platform/scale/memory-bank/generate-memories) · [Ouyang 等 · ReasoningBank](https://arxiv.org/pdf/2509.25140)

#### [05　记忆压缩、遗忘与冲突 · Compaction, Forgetting & Conflicts](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/5)　进阶

**最后同步的记录，一定是最新事实吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/5/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q25)

在图 10 看清每一条曲线可用的工具，再看图 11 的单文档与多文档差异。设想哪些任务不值得维护 Wiki。

[Anthropic · The components of agent memory](https://www.anthropic.com/research/components-of-agent-memory) · [OpenAI · Dreaming for ChatGPT](https://openai.com/index/chatgpt-memory-dreaming/) · [Zhong 等 · MemoryBank 记忆更新机制](https://arxiv.org/abs/2305.10250) · [Wang 等 · 用递归摘要延续对话记忆](https://arxiv.org/abs/2308.15022) · [Rasmussen 等 · Zep 时序知识图谱](https://arxiv.org/abs/2501.13956) · [Zep 文档 · 事实的有效期与来源](https://help.getzep.com/facts) · [Google Cloud · wiki-dream 执行规则](https://github.com/GoogleCloudPlatform/devrel-demos/blob/main/agents/self-maintaining-wiki/skills/wiki-dream/SKILL.md) · [Google · Gemini platform Memory Bank](https://docs.cloud.google.com/gemini/platform/scale/memory-bank)

#### [06　长期记忆评估 · Long-Term Memory Evaluation](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/6)　专家

**答错了一百轮之前的约定，怎样定位故障？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/6/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q37)

读 LongMemEval 的五种能力与 indexing、retrieval、reading 三个阶段。为同一个问题写一个原文缺失版和一个证据位置改变版。

[Wu 等 · LongMemEval 长期交互记忆基准](https://arxiv.org/abs/2410.10813) · [Wu 等 · LongMemEval（论文全文）](https://arxiv.org/pdf/2410.10813) · [Maharana 等 · 长期对话记忆评估 LoCoMo](https://arxiv.org/abs/2402.17753) · [Hsieh 等 · RULER 长上下文评测](https://arxiv.org/abs/2404.06654) · [LongMemEval · 原版基准数据格式与评测代码](https://github.com/xiaowu0162/LongMemEval) · [Snap Research · LoCoMo 任务与评测设计](https://snap-research.github.io/locomo/)

#### [实验 · 检索与证据拼接](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/evidence)　进阶

**「鲸湾」出现了十二次，为什么答案仍然不对？**　改变候选排序和保留段数。区分「找到至少一条相关资料」「证据齐全」与「真正算对了时间」。

- [Facebook AI Research 等 · RAG 模型与实现细节](https://arxiv.org/pdf/2005.11401)　原始 RAG 论文把外部段落与生成模型结合。这里固定检索排序，用规则核对支持关系，便于独立观察召回过程。

- [Anthropic · Contextual Retrieval](https://www.anthropic.com/research/contextual-retrieval)　Anthropic 比较给分块补上下文、关键词检索与重排。分清前 20 段检索失败率和用户最后拿到正确答案的比例。

#### [实验 · 记忆更正与撤回](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/privacy)　专家

**明明删了原话，为什么摘要还在叫旧名字？**　一步步改变事实版本和授权。试出一种读写策略，既拦住其他用户的记录，又能在后台清理完成前挡住旧副本。

- [Google · Memory generation](https://docs.cloud.google.com/gemini/platform/scale/memory-bank/generate-memories)　Google Memory Bank 文档把抽取与整合分开，还提供显式记住或忘记指令等选项。读它如何决定新增、更新或删除候选。

- [OpenAI · Dreaming for ChatGPT](https://openai.com/index/chatgpt-memory-dreaming/)　OpenAI 讨论记忆综合中的新鲜度、相关性与规模。下方版本检查是本课提出的一种设计，不能据此推断产品内部的表结构。

#### [代码工坊 · 让旧摘要在撤回后失效](https://michi-koko-ai.github.io/miko-learning-town/islands.html#workshop/memory)

补完 current 的版本比对。构造一个同名不同账号的候选，再只替换用途字段，证明两种情况都会被拒绝。 模拟两个后台作业乱序完成。把校验和写回拆成两步，在中间插入用户撤回。你会把哪个条件放入数据库的原子更新语句？

[练习本](dist/voyage/notebooks/memory.ipynb) · [Python 参考实现](examples/voyage/memory.py) · [Google · Memory generation](https://docs.cloud.google.com/gemini/platform/scale/memory-bank/generate-memories) · [Google Cloud · wiki-dream 执行规则](https://github.com/GoogleCloudPlatform/devrel-demos/blob/main/agents/self-maintaining-wiki/skills/wiki-dream/SKILL.md) · [Anthropic · The components of agent memory](https://www.anthropic.com/research/components-of-agent-memory)

### [推理岛](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html)　从第一枚词元到整支船队，要等多久？

这里的推理指模型运行。沿一个请求算注意力、缓存、等待时间与并发容量。

#### [01　分词与下一词元生成 · Tokenization & Generation](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/1)　入门

**输入三个字，为什么模型收到了六个编号？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/1/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q5)

看 add_generation_prompt 与 special tokens 的示例。先手写模型应读到的角色顺序，再对照模板输出，尤其留意重复的起点。

[Hugging Face · Chat templates](https://huggingface.co/docs/transformers/en/chat_templating) · [爱丁堡大学 · Neural Machine Translation of Rare Words with Subword Units](https://aclanthology.org/P16-1162.pdf) · [Google · SentencePiece](https://aclanthology.org/D18-2012/) · [Meta · The Llama 3 Herd of Models](https://arxiv.org/pdf/2407.21783) · [OpenAI · tiktoken](https://github.com/openai/tiktoken) · [Hugging Face · Generation strategies](https://huggingface.co/docs/transformers/en/generation_strategies) · [Google 等 · Attention Is All You Need](https://arxiv.org/pdf/1706.03762)

#### [02　因果注意力与旋转位置编码 · Causal Attention & RoPE](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/2)　进阶

**「灯」能提前看见后面的问号吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/2/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q30)

看论文图 2 和第 3.2 节。沿 Q、K、V 各画一条路径，标出除以 √dₖ、遮挡和归一化。原论文的位置编码与后来的 RoPE 需分开读。

[Google 等 · Attention Is All You Need](https://arxiv.org/pdf/1706.03762) · [3Blue1Brown · 逐步看懂注意力](https://www.3blue1brown.com/lessons/attention) · [追一科技 · RoFormer](https://arxiv.org/pdf/2104.09864) · [斯坦福大学等 · FlashAttention](https://arxiv.org/abs/2205.14135) · [Meta · The Llama 3 Herd of Models](https://arxiv.org/pdf/2407.21783) · [Hugging Face · Caching](https://huggingface.co/docs/transformers/en/cache_explanation)

#### [03　预填与逐步解码 · Prefill & Decode](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/3)　进阶

**为什么第一字等很久，后面的字却接连出来？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/3/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q31)

看缓存怎样在自回归解码中追加。画三行表，区分每次送入的词元、选出的词元和缓存已有的词元。

[Hugging Face · Caching](https://huggingface.co/docs/transformers/en/cache_explanation) · [Google · BERT](https://arxiv.org/pdf/1810.04805) · [Google · Efficiently Scaling Transformer Inference](https://arxiv.org/pdf/2211.05102) · [北京大学等 · DistServe](https://arxiv.org/pdf/2401.09670) · [Google 等 · Attention Is All You Need](https://arxiv.org/pdf/1706.03762) · [Hugging Face · Generation strategies](https://huggingface.co/docs/transformers/en/generation_strategies)

#### [04　键值缓存与分组查询 · KV Cache · MHA, GQA & MLA](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/4)　专家

**同样 6 GiB 显存，能同时接几艘船？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/4/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q38)

读 GQA 论文的 MHA、GQA、MQA 对照图及 uptraining 条件。先比较组数，再问论文用什么训练补偿架构变化。

[Google Research · GQA](https://aclanthology.org/2023.emnlp-main.298/) · [Ainslie 等 · GQA](https://arxiv.org/pdf/2305.13245) · [Google · Fast Transformer Decoding: One Write-Head Is All You Need](https://arxiv.org/pdf/1911.02150) · [DeepSeek · DeepSeek-V2 技术报告](https://arxiv.org/pdf/2405.04434) · [Meta · The Llama 3 Herd of Models](https://arxiv.org/pdf/2407.21783) · [Hugging Face · Caching](https://huggingface.co/docs/transformers/en/cache_explanation)

#### [05　分页注意力与前缀复用 · PagedAttention & RadixAttention](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/5)　专家

**前五格都相同，为什么只省下四格？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/5/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q39)

找 vLLM 的块级匹配和缓存标识。解释为什么复用了模板后，生成很长的新答案仍可能没有明显提速。

[vLLM · Automatic Prefix Caching 设计](https://docs.vllm.ai/en/latest/design/prefix_caching/) · [加州大学伯克利分校等 · PagedAttention](https://arxiv.org/pdf/2309.06180) · [斯坦福大学等 · SGLang 与 RadixAttention](https://arxiv.org/pdf/2312.07104) · [vLLM · V1 架构发布说明](https://vllm.ai/blog/2025-01-27-v1-alpha-release)

#### [06　连续批处理与分块预填 · Continuous Batching · TTFT & TPOT](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/6)　专家

**让新请求早点开口，会让老请求卡住吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-serving.html#course/6/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q40)

读 Chunked Prefill 部分，标出每轮允许处理的词元预算如何影响首字与解码间隔。把版本默认值和你自己的目标区分开。

[vLLM · 分块预填与性能调优](https://docs.vllm.ai/en/latest/configuration/optimization/) · [Stanford CS336 · 第 10 讲 Inference 源码讲义](https://raw.githubusercontent.com/stanford-cs336/spring2025-lectures/main/lecture_10.py) · [首尔大学与 FriendliAI · Orca](https://www.usenix.org/conference/osdi22/presentation/yu) · [微软研究院等 · Sarathi-Serve](https://arxiv.org/pdf/2403.02310) · [vLLM · V1 架构发布说明](https://vllm.ai/blog/2025-01-27-v1-alpha-release) · [NVIDIA · LLM Benchmarking Metrics](https://docs.nvidia.com/nim/benchmarking/llm/metrics) · [北京大学等 · DistServe](https://arxiv.org/pdf/2401.09670)

#### [实验 · 模型怎样学会回答](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/training)　入门

**模型越有把握，船期就越可靠吗？**　比较只有旧票、加入新回执、鼓励先查询三种条件。分别指出哪些改变了输入，哪些改变了行为倾向，哪些只是改变采样。

- [Ouyang 等 · Training language models to follow instructions with human feedback](https://arxiv.org/pdf/2203.02155)　读 InstructGPT 图 2。分别找出示范数据、偏好数据和策略更新，想想它们能否替代一次实时查询。

- [Rafailov 等 · Direct Preference Optimization](https://arxiv.org/pdf/2305.18290)　比较 DPO 与显式奖励模型再做策略优化的流程。两者都依赖数据和偏好定义，不能把更受偏好直接等同于更准确。

- [Meta · The Llama 3 Herd of Models](https://arxiv.org/pdf/2407.21783)　读 Meta 的 Llama 3 报告中 Post-Training 一节，给监督微调、拒绝采样和 DPO 各画一个输入和输出。哪一步在选数据，哪一步在改参数？课堂滑块只改生成时的分布。

#### [实验 · 推理容量与预算](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/capacity)　专家

**十二艘船都能进港，为什么一生成就挤爆显存？**　调节输入、输出预留、KV 头数和请求数，算出最坏情况下的缓存占用。固定需求再比较不同架构假设。

- [Ainslie 等 · GQA](https://arxiv.org/pdf/2305.13245)　GQA 让多组查询头分别共享键值头。对照论文图 2，注意模型架构、训练与服务配置的差异。

- [Kwon 等 · PagedAttention](https://arxiv.org/pdf/2309.06180)　PagedAttention 用分块管理缓存，减轻连续大块预留造成的浪费。原论文吞吐量结果依赖具体硬件、模型、基线和请求分布。

#### [代码工坊 · 亲手验算一层 KV 缓存](https://michi-koko-ai.github.io/miko-learning-town/islands.html#workshop/serving)

补完 softmax 归一化。固定查询为零向量时，两个候选应该等权。再试一个很大的正数，解释指数前为什么可以先减去最大值。 增加一个注意力头，给两个头不同的线性映射。再让它们共享 K、V。哪些向量被共享？与原先两套独立投影相比，结果必然相同吗？

[练习本](dist/voyage/notebooks/serving.ipynb) · [Python 参考实现](examples/voyage/serving.py) · [Vaswani 等 · Attention Is All You Need](https://arxiv.org/pdf/1706.03762) · [Ainslie 等 · GQA](https://arxiv.org/pdf/2305.13245) · [Kwon 等 · PagedAttention](https://arxiv.org/pdf/2309.06180)

### [协作岛](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html)　多一位助手，什么时候反而更慢？

先画依赖，再分任务。核对交接时的证据、控制权与额外开销。

#### [01　任务分解 · Task Decomposition](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/1)　入门

**派了两位助手，怎么还是没人查潮汐？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/1/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q13)

对照 Parallelization 与 Orchestrator-workers。看看哪一种预先知道所有子任务，哪一种会在运行时才发现需要做什么。

[Anthropic · Building effective agents](https://www.anthropic.com/research/building-effective-agents) · [Zhou 等 · Least-to-Most Prompting](https://arxiv.org/abs/2205.10625) · [Shen 等 · HuggingGPT 任务规划与模型选择](https://arxiv.org/abs/2303.17580) · [Microsoft JARVIS · 两张图片如何拆成三项任务](https://github.com/microsoft/JARVIS) · [Anthropic · 多智能体研究系统的分工、成本与恢复](https://www.anthropic.com/research/multi-agent-research-system)

#### [02　有向无环图与关键路径 · DAG & Critical Path](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/2)　进阶

**快了一半的步骤，为什么没让总工期缩短？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/2/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q26)

在 Python TopologicalSorter 文档里找 get_ready 和 done。列出每次能开工的集合，再写一个只有一个执行位置的调度顺序。

[Python 标准库 · TopologicalSorter 用法](https://docs.python.org/3/library/graphlib.html) · [Kelley 与 Walker · Critical-Path Planning and Scheduling（1959，论文记录）](https://doi.org/10.1145/1460299.1460318) · [Python 3.9 · graphlib 与拓扑排序](https://docs.python.org/3/whatsnew/3.9.html) · [Kim 等 · LLMCompiler 并行函数调用](https://arxiv.org/abs/2312.04511) · [Apache Airflow · 任务依赖与触发规则](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dags.html) · [Carnegie Mellon · 关键路径法与计算示例，10.2–10.3 节](https://www.cmu.edu/cee/projects/PMbook/10_Fundamental_Scheduling_Procedures.html#10.2%20The%20Critical%20Path%20Method)

#### [03　集中编排与智能体交接 · Handoffs & Manager Orchestration](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/3)　进阶

**把问题交给专家，下一句该由谁来接？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/3/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q28)

对照 handoff 的输入类型与历史过滤器。列出「传给接收方的摘要」和「它实际能读到的会话历史」的差别。

[OpenAI Agents SDK · 交接参数与历史过滤](https://openai.github.io/openai-agents-python/handoffs/) · [OpenAI Cookbook · Routines and Handoffs](https://developers.openai.com/cookbook/examples/orchestrating_agents) · [OpenAI · Agents SDK 发布说明](https://openai.com/index/new-tools-for-building-agents/) · [Google · Agent Development Kit 发布说明](https://developers.googleblog.com/en/agent-development-kit-easy-to-build-multi-agent-applications/) · [OpenAI · 航空客服开源演示](https://github.com/openai/openai-cs-agents-demo) · [OpenAI Agents SDK · 多语翻译示例代码](https://github.com/openai/openai-agents-python/blob/main/examples/agent_patterns/agents_as_tools.py) · [OpenAI Agents SDK · 集中编排与交接](https://openai.github.io/openai-agents-python/multi_agent/)

#### [04　并行分发、汇总与预算 · Fan-out, Fan-in & Budgets](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/4)　进阶

**电台空出来了，为什么还是不能再派船？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/4/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q29)

找 Anthropic 对 token 开销的比较基线。文中约 15 倍比较的是多智能体系统和普通聊天，用它估算相对单智能体的倍数会弄错分母。

[Anthropic · 多智能体研究系统的分工、成本与恢复](https://www.anthropic.com/research/multi-agent-research-system) · [Dean 与 Ghemawat · Google MapReduce](https://research.google/pubs/mapreduce-simplified-data-processing-on-large-clusters/) · [Wang 等 · Self-Consistency 多次采样与答案聚合](https://arxiv.org/abs/2203.11171) · [Google ADK · ParallelAgent 并行调研示例](https://adk.dev/agents/workflow-agents/parallel-agents/) · [LangGraph · 用 Send 动态分派并行任务](https://docs.langchain.com/oss/python/langgraph/use-graph-api)

#### [05　共享状态与证据合并 · Evidence & Shared State](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/5)　专家

**两个助手都说三盏，为什么还要查原件？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/5/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q43)

在 etcd 的事务示例里找比较条件和成功、失败两个分支。给第 7 版写一条条件，再说明它无法核实内容真伪的原因。

[etcd · 事务中的原子比较与条件写入](https://etcd.io/docs/v3.5/learning/api/) · [Amazon Science · Dynamo 对象版本和冲突处理](https://www.amazon.science/publications/dynamo-amazons-highly-available-key-value-store) · [Meta AI · CICERO 如何核对计划与对话](https://ai.meta.com/blog/cicero-ai-negotiates-persuades-and-cooperates-with-people/) · [Du 等 · 多智能体辩论实验](https://arxiv.org/abs/2305.14325) · [LangGraph · 并发更新同一字段的错误与处理](https://docs.langchain.com/oss/python/langgraph/errors/INVALID_CONCURRENT_GRAPH_UPDATE)

#### [06　检查点恢复与单助手基线 · Recovery & Single-Agent Baselines](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/6)　专家

**三处已经回信，为什么要让所有人重来？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-plan.html#course/6/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q44)

对照论文中的任务结构与系统架构，再看本关深读里的 Google 解读。找一项你能独立并行的任务，再找一项必须共享最新状态的任务。

[Kim 等 · Towards a Science of Scaling Agent Systems](https://arxiv.org/abs/2512.08296) · [Google Research · 多智能体何时有效](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/) · [Anthropic · 多智能体研究系统的分工、成本与恢复](https://www.anthropic.com/research/multi-agent-research-system) · [LangChain · LangGraph v0.2 检查点库](https://www.langchain.com/blog/langgraph-v0-2) · [Cemri 等 · Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) · [LangGraph · 检查点与同一步内已完成节点的恢复](https://docs.langchain.com/oss/python/langgraph/checkpointers)

#### [实验 · 推理、搜索与并行](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/reason)　进阶

**给你六秒，应该多想几遍，还是去查一次？**　切换问题结构、工作人数和核验方式。读出总耗时与总工作量，找出多派助手反而更慢的一次。

- [Google Research · 多智能体何时有效](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/)　Google Research 对照 180 种配置。读 Finance-Agent 与 PlanCraft 的相反趋势，再想想任务结构如何影响通信开销。

- [Yao 等 · Tree of Thoughts](https://arxiv.org/pdf/2305.10601)　Tree of Thoughts 比较在多个候选之间探索、评估和回退。试着画出只有两层的路线树，给每条边标上查询费用和可行性条件。

- [OpenAI · Learning to reason with LLMs](https://openai.com/index/learning-to-reason-with-llms/)　OpenAI 在 o1 文章中分开讨论训练时计算与回答时计算。先看横轴，再想想额外思考能否补回一条从未提供的今日公告。

- [DeepSeek-AI · DeepSeek-R1](https://arxiv.org/pdf/2501.12948)　对照论文对 DeepSeek-R1-Zero 和 R1 的描述，标出冷启动样例与强化学习作用的阶段。训练配方、回答时的预算、助手数量是三个不同变量。

#### [实验 · 跨智能体协作](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/a2a)　专家

**把一件事交给另一家船社，收到编号就算完成吗？**　沿一项远端任务走到结束。试试中断、补充材料和取消，再区分哪个信号能证明用户拿到了正确的方案。

- [A2A · v1.0 协议规范](https://a2a-protocol.org/v1.0.0/specification/)　看 v1.0 规范中 Agent Card、Task、Message、Artifact 以及中断态。下方状态名是教学简写，并非完整线上报文。

- [MCP · 当前协议架构与自动发现](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture)　对照 MCP 的宿主、客户端与服务端。问「我要调用可描述的能力，还是委托一个能持续推进任务的远端系统？」两种协议可以组合。

#### [代码工坊 · 让同一张依赖图跑出三种工期](https://michi-koko-ai.github.io/miko-learning-town/islands.html#workshop/plan)

补完直接依赖的最早就绪时刻。把空依赖当作 0。再把 F 加成 A 的前置依赖，确保有环时不会没完没了地等。 构造一个先调度最长单项反而更慢的例子。提示，短任务可能解锁很长的后续链。比较单项耗时与剩余链长两种排序。

[练习本](dist/voyage/notebooks/plan.ipynb) · [Python 参考实现](examples/voyage/plan.py) · [Carnegie Mellon · 关键路径法与计算示例，10.2–10.3 节](https://www.cmu.edu/cee/projects/PMbook/10_Fundamental_Scheduling_Procedures.html#10.2%20The%20Critical%20Path%20Method) · [Python 标准库 · TopologicalSorter 用法](https://docs.python.org/3/library/graphlib.html) · [Google Research · 多智能体何时有效](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/)

### [评测岛](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html)　一句「办好了」，怎样变成可核验的结果？

从一张错票追到评分器、实验和发布门槛，区分运气和可靠性。

#### [01　任务成功与评测集 · Task Success & Eval Sets](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/1)　零基础

**助手说「票订好了」，谁来验收？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/1/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q4)

读 τ-bench 的目标数据库状态比较。挑一个能靠状态验证的任务，再写一条仅检查最终状态会漏掉的安全约束。

[Yao 等 · τ-bench 的目标状态与重复试验](https://arxiv.org/abs/2406.12045) · [OpenAI · GPT-4 发布时开源 Evals](https://openai.com/index/gpt-4-research/) · [Zhou 等 · WebArena 网页任务环境](https://arxiv.org/abs/2307.13854) · [Jimenez 等 · SWE-bench 原始评测集](https://arxiv.org/abs/2310.06770) · [OpenAI Evals · 开源评测框架与自定义任务](https://github.com/openai/evals) · [OpenAI 文档 · 建集、人工校准与持续评测](https://developers.openai.com/api/docs/guides/evaluation-best-practices) · [Zhou 等 · WebArena](https://arxiv.org/pdf/2307.13854) · [Koh 等 · VisualWebArena](https://arxiv.org/pdf/2401.13649)

#### [02　评分器与误判 · Graders & Measurement Error](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/2)　入门

**评分器亮绿灯，它自己考过试吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/2/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q14)

看 SWE-bench Verified 为什么要让人检查问题描述和单元测试。举出一个测试太窄、另一个测试太宽的例子。

[OpenAI · SWE-bench Verified 人工筛选与测试实例](https://openai.com/index/introducing-swe-bench-verified/) · [Liu 等 · EvalPlus 如何发现漏测的错误](https://arxiv.org/abs/2305.01210) · [Zhou 等 · IFEval 可验证指令](https://arxiv.org/abs/2311.07911) · [OpenAI Evals · 字符串、JSON 与模型评分模板](https://github.com/openai/evals/blob/main/docs/eval-templates.md) · [EvalPlus · HumanEval+ 开源测试集](https://github.com/evalplus/evalplus) · [OpenAI 文档 · 建集、人工校准与持续评测](https://developers.openai.com/api/docs/guides/evaluation-best-practices) · [OpenAI · 2026 年复审与基准局限](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)

#### [03　执行轨迹与失败归因 · Tracing & Failure Attribution](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/3)　进阶

**第一次出现异常的地方，就是根因吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/3/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q32)

看 Meta ARE 与 Gaia2 怎样把任务放进随时间变化的环境。再想想，同一条工具请求过五分钟重放，环境状态还一样吗？

[Meta · ARE 与动态评测 Gaia2](https://ai.meta.com/research/publications/are-scaling-up-agent-environments-and-evaluations/) · [OpenAI · Agents SDK 发布与轨迹可视化](https://openai.com/index/new-tools-for-building-agents/) · [Zhang 等 · Who&When 多智能体失败归因](https://arxiv.org/abs/2505.00212) · [Meta · ARE 开源项目与交互界面](https://github.com/facebookresearch/meta-agents-research-environments) · [OpenAI 文档 · 检查轨迹并复现失败](https://developers.openai.com/api/docs/guides/agent-evals) · [OpenTelemetry · Traces](https://opentelemetry.io/docs/concepts/signals/traces/) · [OpenAI Agents SDK · Tracing](https://openai.github.io/openai-agents-python/tracing/)

#### [04　模型裁判与人工校准 · LLM Judges & Human Calibration](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/4)　专家

**两次都选第一份，能证明裁判很稳定吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/4/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q45)

找 MT-Bench 论文的 position bias 与 verbosity bias。用同一段事实写出长短两版，设计一次只改变长度的对照。

[Zheng 等 · MT-Bench 与 Chatbot Arena 的模型裁判研究](https://arxiv.org/abs/2306.05685) · [Zheng 等 · MT-Bench 与模型裁判](https://arxiv.org/pdf/2306.05685) · [Dubois 等 · 控制长度偏差的 AlpacaEval](https://arxiv.org/abs/2404.04475) · [Wang 等 · Self-Taught Evaluators](https://arxiv.org/abs/2408.02666) · [LMSYS · FastChat 的 MT-Bench 评分实现](https://github.com/lm-sys/FastChat/blob/main/fastchat/llm_judge/README.md) · [Anthropic · 智能体评测、评分器与回归测试](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) · [OpenAI 文档 · 建集、人工校准与持续评测](https://developers.openai.com/api/docs/guides/evaluation-best-practices)

#### [05　重复试验与成功率 · pass@k, pass^k & Cost](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/5)　专家

**三次中有一次成功，能放心交给三位乘客吗？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/5/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q46)

打开 HumanEval 的 estimate_pass_at_k 实现。按 n=5、c=3、k=2 手算一次，再与 τ-bench 的一致性要求对照。

[OpenAI · HumanEval 的 pass@k 计算程序](https://github.com/openai/human-eval) · [Yao 等 · τ-bench（论文全文）](https://arxiv.org/pdf/2406.12045) · [Chen 等 · Codex 与 HumanEval 代码评测](https://arxiv.org/abs/2107.03374) · [Google DeepMind · AlphaCode 如何筛选候选程序](https://deepmind.google/blog/competitive-programming-with-alphacode/) · [Yao 等 · τ-bench 的目标状态与重复试验](https://arxiv.org/abs/2406.12045) · [Sierra · τ-bench 原版航空与零售实验表](https://github.com/sierra-research/tau-bench) · [Anthropic · 智能体评测、评分器与回归测试](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)

#### [06　回归测试与上线门槛 · Regression Tests & Release Gates](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/6)　专家

**多答对六题，为什么仍要暂缓上线？**　[深读](https://michi-koko-ai.github.io/miko-learning-town/island-eval.html#course/6/insight) · [练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html#q47)

阅读 Google SRE 的 Canarying Releases。列出对照组、观察窗口、放量条件和回退动作。为一个低流量产品重新估计观察期。

[Google SRE · 小流量发布与新旧版本对照](https://sre.google/workbook/canarying-releases/) · [Ribeiro 等 · CheckList 语言行为测试](https://arxiv.org/abs/2005.04118) · [OpenAI · GPT-4o 过度迎合与版本回退复盘](https://openai.com/index/expanding-on-sycophancy/) · [Anthropic · 智能体评测、评分器与回归测试](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) · [OpenAI 文档 · 建集、人工校准与持续评测](https://developers.openai.com/api/docs/guides/evaluation-best-practices)

#### [实验 · 指令边界与防护](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/injection)　进阶

**船期公告上的一句话，能替用户下命令吗？**　设置来源处理、工具权限和提交前检查。既要完成只读查询，也要挡住越界提议。再换成用户明确批准的正常任务，检查是否过度拦截。

- [OpenAI · Understanding prompt injections](https://openai.com/index/prompt-injections/)　OpenAI 讨论从不可信材料中读到意外指令的问题。观察来源识别和限制实际影响分别在哪一层发生。

- [Google ADK · Safety and Security for AI Agents](https://google.github.io/adk-docs/safety/)　Google ADK 列出身份与授权、工具内检查、回调、隔离和评测等多层措施。确定哪些由模型判断，哪些由服务端硬性执行。

- [Debenedetti 等 · AgentDojo](https://arxiv.org/pdf/2406.13352)　看图 1 中分开的任务效用与安全指标。若关掉全部工具能避免越界，还应测哪些正常任务没有完成？本实验只用预置的虚构请求。

#### [实验 · 消融与发布决策](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/ablation)　专家

**平均分涨了，哪一张旧票却被弄坏了？**　固定测试集，逐项打开改动。找出一次总分升高但关键题失败的版本，再检查收紧时间门槛会改变什么。

- [Anthropic · 智能体评测、评分器与回归测试](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)　Anthropic 区分 task、trial、grader、trajectory 和 outcome。找出每一项在本页表格中的位置，指出这份模拟还缺哪些重复观测。

- [Google SRE · 小流量发布与新旧版本对照](https://sre.google/workbook/canarying-releases/)　Google SRE 解释用小流量和对照组发现发布故障的做法。这里最多推荐进入下一轮验证，无法直接授权生产上线。

#### [代码工坊 · 从同一批样本算两种成功率](https://michi-koko-ai.github.io/miko-learning-town/islands.html#workshop/eval)

补出抽到的 k 次全部成功的组合数比例。通过 verify 中 30 组穷举对照，再找一个使两个指标差距最大的计数。 对每道任务保留多次运行，按任务做有放回抽样，计算两种方案差值的区间。如果按单次运行抽样会忽略哪一种相关性？

[练习本](dist/voyage/notebooks/eval.ipynb) · [Python 参考实现](examples/voyage/eval.py) · [Chen 等 · Evaluating Large Language Models Trained on Code](https://arxiv.org/pdf/2107.03374) · [Yao 等 · τ-bench（论文全文）](https://arxiv.org/pdf/2406.12045) · [Anthropic · 智能体评测、评分器与回归测试](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)

## 用不同证据检验同一个说法

### [多一份整理好的知识库，总是更好吗？](https://michi-koko-ai.github.io/miko-learning-town/islands.html#research/1)

保留同样的原文权限，把题分为单文件和跨文件，逐题比较只搜索、只用 Wiki、联合方案。额外记录更新成本、过期条目与删除传播时间。若单文件占绝大多数，优先测搜索。

[Anthropic · The components of agent memory](https://www.anthropic.com/research/components-of-agent-memory) · [OpenAI · Dreaming for ChatGPT](https://openai.com/index/chatgpt-memory-dreaming/) · [Claude Managed Agents · Dreams](https://platform.claude.com/docs/en/managed-agents/dreams) · [Google Cloud · wiki-dream 执行规则](https://github.com/GoogleCloudPlatform/devrel-demos/blob/main/agents/self-maintaining-wiki/skills/wiki-dream/SKILL.md)

### [一个人查得快，还是多个人查得全？](https://michi-koko-ai.github.io/miko-learning-town/islands.html#research/2)

先固定总预算、模型、工具与题集，对照单助手、独立并行、集中汇总。再放宽预算，查明收益来自分工还是额外计算。把失败分为漏项、冲突、过期与交接损耗。

[Anthropic · 多智能体研究系统的分工、成本与恢复](https://www.anthropic.com/research/multi-agent-research-system) · [Google Research · 多智能体何时有效](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/) · [Kim 等 · Towards a Science of Scaling Agent Systems](https://arxiv.org/pdf/2512.08296) · [Cemri 等 · Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/pdf/2503.13657)

### [模型更强以后，要把运行框架拆掉吗？](https://michi-koko-ai.github.io/miko-learning-town/islands.html#research/3)

选定模型和故障集。先去掉一条重试提示，再单独拿掉进度摘要。用隔离的模拟环境比较重复工作、错误完成声明和恢复时间。服务端授权、隔离和账本校验始终保持。

[OpenAI · Harness engineering](https://openai.com/index/harness-engineering/) · [Anthropic · Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) · [OpenAI · Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) · [Anthropic · Building effective agents](https://www.anthropic.com/research/building-effective-agents)

### [会使用工具，和会接入新工具有什么关系？](https://michi-koko-ai.github.io/miko-learning-town/islands.html#research/4)

对同一批任务，分别只改工具说明、候选目录与技能触发条件。按「是否检索出、是否选对、参数是否有效、实际是否完成」记录每级的转化率。

[Meta AI 等 · Toolformer](https://arxiv.org/pdf/2302.04761) · [MCP · 2026 年 7 月规范变更](https://modelcontextprotocol.io/specification/2026-07-28/changelog) · [Agent Skills · 格式规范](https://agentskills.io/specification) · [OpenAI · Skills 指南](https://developers.openai.com/api/docs/guides/tools-skills/) · [Google ADK · Skills for ADK agents](https://google.github.io/adk-docs/skills/)

### [吞吐量更高，等第一字的人就更少了吗？](https://michi-koko-ai.github.io/miko-learning-town/islands.html#research/5)

固定硬件和到达轨迹，分别测短输入长输出与长输入短输出。报告首词等待、最长停顿、整次耗时、峰值 KV 和满足时限的完成数，再调分块上限。

[Kwon 等 · PagedAttention](https://arxiv.org/pdf/2309.06180) · [微软研究院等 · Sarathi-Serve](https://arxiv.org/pdf/2403.02310) · [NVIDIA · LLM Benchmarking Metrics](https://docs.nvidia.com/nim/benchmarking/llm/metrics) · [Stanford CS336 · 第 10 讲 Inference 源码讲义](https://raw.githubusercontent.com/stanford-cs336/spring2025-lectures/main/lecture_10.py)

### [测出 90% 成功率，你还想问什么？](https://michi-koko-ai.github.io/miko-learning-town/islands.html#research/6)

拿出每题每次运行的记录，核对分母、事件时序、评分器和选择成本。按独立任务分组报告，单列越权、误扣与遗漏，任何平均分都无法替用户撤销损失。

[Chen 等 · Evaluating Large Language Models Trained on Code](https://arxiv.org/pdf/2107.03374) · [Yao 等 · τ-bench（论文全文）](https://arxiv.org/pdf/2406.12045) · [Meta · ARE 与动态评测 Gaia2](https://ai.meta.com/research/publications/are-scaling-up-agent-environments-and-evaluations/) · [Anthropic · 智能体评测、评分器与回归测试](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)

### [两份解决清单如何对齐](https://michi-koko-ai.github.io/miko-learning-town/islands.html#benchmark)

用题号对齐两份历史提交。先从 44 道 Sphinx 任务开始，再回到全部 500 道。困惑时重读提交说明、逐题记录和分仓库汇总，记下你最后采信的文件和理由。

[SWE-bench Verified · 500 道题的编号与仓库](https://huggingface.co/datasets/princeton-nlp/SWE-bench_Verified) · [OpenAI · SWE-bench Verified 人工筛选与测试实例](https://openai.com/index/introducing-swe-bench-verified/) · [SWE-agent · 提交说明](https://raw.githubusercontent.com/SWE-bench/experiments/40f164d5b8f1d249bf95a6df8b74b577fd8e519d/evaluation/verified/20250522_sweagent_claude-4-sonnet-20250514/README.md) · [SWE-agent · 逐题结果清单](https://raw.githubusercontent.com/SWE-bench/experiments/40f164d5b8f1d249bf95a6df8b74b577fd8e519d/evaluation/verified/20250522_sweagent_claude-4-sonnet-20250514/results/results.json) · [SWE-agent · 分仓库汇总](https://raw.githubusercontent.com/SWE-bench/experiments/40f164d5b8f1d249bf95a6df8b74b577fd8e519d/evaluation/verified/20250522_sweagent_claude-4-sonnet-20250514/results/resolved_by_repo.json) · [OpenHands · 提交说明](https://raw.githubusercontent.com/SWE-bench/experiments/40f164d5b8f1d249bf95a6df8b74b577fd8e519d/evaluation/verified/20250524_openhands_claude_4_sonnet/README.md) · [OpenHands · 逐题结果清单](https://raw.githubusercontent.com/SWE-bench/experiments/40f164d5b8f1d249bf95a6df8b74b577fd8e519d/evaluation/verified/20250524_openhands_claude_4_sonnet/results/results.json) · [OpenHands · 分仓库汇总](https://raw.githubusercontent.com/SWE-bench/experiments/40f164d5b8f1d249bf95a6df8b74b577fd8e519d/evaluation/verified/20250524_openhands_claude_4_sonnet/results/resolved_by_repo.json) · [OpenAI · 2026 年复审与基准局限](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)

## 按问题找公开课

### 零基础

**能说出下一个字，和知道今天的船期差多远？**　3Blue1Brown

先看概率柱，再看一段文字怎样变成向量。停在预测下一个词元之前，猜猜没有当天资料时模型会偏向哪一个答案。

[3Blue1Brown · 用几分钟看懂大语言模型](https://www.3blue1brown.com/lessons/mini-llm) · [3Blue1Brown · Transformer 与词嵌入](https://www.3blue1brown.com/lessons/gpt)

**智能体这个名字究竟指哪一层？**　UC Berkeley · Shunyu Yao

从 2024 秋季课 9 月 16 日的简史入手。对照 ReAct 里的环境观察，把一次实时查询分成意图、动作和观察。

[UC Berkeley · Large Language Model Agents](https://llmagents-learning.org/f24) · [UC Berkeley · 姚顺雨讲智能体简史](https://www.youtube.com/watch?v=RM6ZArd2nVc)

### 入门

**汉字、单词和词元，谁才是模型的计数单位？**　Andrej Karpathy

先挑两句意思相近但标点不同的话，预估长度，再看分词器怎样把字节合成常用片段。编程部分需要一点 Python。

[Andrej Karpathy · Neural Networks: Zero to Hero](https://karpathy.ai/zero-to-hero.html) · [Karpathy · 从头构建分词器](https://youtu.be/zduSFxRajkE)

**一句话里的「它」怎么找到指代对象？**　3Blue1Brown × Stanford CS224N

先跟图形看一遍查询、键和值，再到 Stanford 2024 系列查 Transformer 与 Self-Attention。试着遮掉右边的词，重画一次权重。

[3Blue1Brown · 逐步看懂注意力](https://www.3blue1brown.com/lessons/attention) · [Stanford · CS224N 2024 录像](https://www.youtube.com/playlist?list=PLoROMvodv4rOaMFbaqxPDoLWjDaRAdP9D)

**什么时候值得把单次请求升级为循环？**　DeepLearning.AI · Andrew Ng

对照课程里的反思、工具使用、规划、多智能体与 Anthropic 的固定工作流。找出一个只用代码就能验证的步骤。

[DeepLearning.AI · Andrew Ng 的 Agentic AI](https://www.deeplearning.ai/courses/agentic-ai/) · [Anthropic · Building effective agents](https://www.anthropic.com/research/building-effective-agents)

**问题来了，先查哪里，还是先读全文？**　DeepLearning.AI · Jerry Liu

对照课程中的提问与摘要路由，再看 RAG 论文中检索器和生成器各接收什么输入。路由、找到证据、用证据回答可以分别出错。

[DeepLearning.AI · Building Agentic RAG with LlamaIndex](https://www.deeplearning.ai/short-courses/building-agentic-rag-with-llamaindex/) · [Facebook AI Research 等 · RAG 模型与实现细节](https://arxiv.org/pdf/2005.11401)

**工具说明怎样变成一次可执行的请求？**　DeepLearning.AI · Harrison Chase

沿着函数定义、模型生成的参数和程序返回值画图。接口写法会变，先圈出应用真正接触外部系统的地方。

[DeepLearning.AI · Functions, Tools and Agents with LangChain](https://www.deeplearning.ai/short-courses/functions-tools-agents-langchain/) · [OpenAI · Function calling 及 API 更新](https://openai.com/index/function-calling-and-other-api-updates/)

### 进阶

**一张长期记忆究竟何时读、何时写？**　DeepLearning.AI · Harrison Chase

先沿 LangGraph 的实现看保存范围，再对读 Anthropic 的搜索、笔记和综合表示。区分演示程序的接口与研究比较的指标。

[DeepLearning.AI · Long-Term Agentic Memory](https://www.deeplearning.ai/short-courses/long-term-agentic-memory-with-langgraph/) · [Anthropic · The components of agent memory](https://www.anthropic.com/research/components-of-agent-memory)

**MCP 的消息里谁才是执行者？**　DeepLearning.AI × Anthropic

用课程定位宿主、客户端、服务端。再对照规范更新，辨认演示代码使用的版本。旧版握手并非每个版本都需要。

[DeepLearning.AI · MCP 与 Anthropic 实作课](https://www.deeplearning.ai/short-courses/mcp-build-rich-context-ai-apps-with-anthropic/) · [MCP · 2026 年 7 月规范变更](https://modelcontextprotocol.io/specification/2026-07-28/changelog)

**软件助手改完代码，怎样证明修改有效？**　UC Berkeley · Graham Neubig

2024 秋季课 10 月 14 日把软件开发当成可执行任务。留意助手读什么、改什么、用哪些工具证明完成。

[UC Berkeley · Large Language Model Agents](https://llmagents-learning.org/f24) · [UC Berkeley · 软件开发智能体](https://www.youtube.com/live/f9L9Fkq-8K4)

**注意力落到代码，先看哪一张矩阵？**　Karpathy × 3Blue1Brown

先看图上的权重流向，再看从头写 GPT 的训练示例。找到掩码是在归一化之前还是之后应用，区分训练和逐步生成。

[3Blue1Brown · 逐步看懂注意力](https://www.3blue1brown.com/lessons/attention) · [Karpathy · 从代码搭建 GPT](https://www.youtube.com/watch?v=kCc8FmEb1nY)

**暂停后重新开始，状态怎样找回来？**　DeepLearning.AI · Harrison Chase 与 Rotem Weiss

先看 LangGraph 中节点如何处理共享状态，再对照检查点文档。恢复图中的位置与确认外部动作是否生效，需要不同证据。

[DeepLearning.AI · AI Agents in LangGraph](https://www.deeplearning.ai/short-courses/ai-agents-in-langgraph/) · [LangGraph · Persistence](https://docs.langchain.com/oss/python/langgraph/persistence)

**检索到了正确句子，为何仍然可能答错？**　DeepLearning.AI · Jerry Liu 与 Anupam Datta

对照句子窗口、自合并检索与 Anthropic 的上下文化检索，区分写索引前补语境和检索后扩展阅读范围。

[DeepLearning.AI · Building and Evaluating Advanced RAG](https://www.deeplearning.ai/short-courses/building-evaluating-advanced-rag/) · [Anthropic · Contextual Retrieval](https://www.anthropic.com/research/contextual-retrieval)

**让两名助手用对话分工，谁决定何时停止？**　UC Berkeley · Chi Wang 与 Jerry Liu

从 2024 年 9 月 23 日的 Agentic AI Frameworks & AutoGen 开始。对照 AutoGen 实作中的角色划分，找出谁发起求助、谁提供证据、谁负责退出。

[UC Berkeley · Chi Wang 与 Jerry Liu 讲多助手与知识助手](https://www.youtube.com/live/OOdtmCMSOo4) · [DeepLearning.AI · Agentic Design Patterns with AutoGen](https://www.deeplearning.ai/short-courses/ai-agentic-design-patterns-with-autogen/)

**看懂一个按钮与完成一次操作差几步？**　UC Berkeley · Caiming Xiong

2025 年 3 月 17 日的 From Perception to Action 配合 OSWorld 阅读。沿感知、定位、动作和状态核验分开看失败。

[UC Berkeley · Caiming Xiong 讲从感知到行动](https://www.youtube.com/live/n__Tim8K2IY) · [Xie 等 · OSWorld](https://arxiv.org/pdf/2404.07972)

**总分变差，怎样定位第一个出错的环节？**　DeepLearning.AI · John Gilhuly 与 Aman Khan

看课程中的可观测性和分步评估，再把工具调用映射到 OpenTelemetry 的区段。调查请求耗时与调查答案正确性时，需要的字段不同。

[DeepLearning.AI · Evaluating AI Agents](https://www.deeplearning.ai/short-courses/evaluating-ai-agents/) · [OpenTelemetry · Traces](https://opentelemetry.io/docs/concepts/signals/traces/)

### 专家

**为什么大批次能省成本，却让人等得更久？**　Stanford CS336 · Percy Liang

以 2025 年第 10 讲 Inference 的源码讲义为准，配合课程官网链接的录像按标题查找。先分清首词等待、后续间隔和整体吞吐。不同学期的讲次可能变化。

[Stanford · CS336 2025 课程表](https://cs336.stanford.edu/spring2025/) · [Stanford Online · CS336 公开视频课](https://www.youtube.com/watch?v=JuoVZkPBiKk&list=PLoROMvodv4rMqXOcazWaTUHhq-yembLCV)

**服务优化该用什么负载检验？**　DeepLearning.AI · Travis Addair

对照服务实作与 Sarathi-Serve 对分块预填的研究。分别画出长输入正在进场和老请求等待续写的两条时间线。

[DeepLearning.AI · Efficiently Serving LLMs](https://www.deeplearning.ai/short-courses/efficiently-serving-llms/) · [微软研究院等 · Sarathi-Serve](https://arxiv.org/pdf/2403.02310)

**增加推理预算，要投给多条路线还是一次核验？**　UC Berkeley · Denny Zhou

将进阶课程对推理时计算的分类，与 2024 年 9 月 9 日的推理讲座对读。把缺少新事实与缺少计算步骤分开。

[UC Berkeley · Advanced Large Language Model Agents](https://llmagents-learning.org/sp25) · [UC Berkeley · Denny Zhou 讲大模型推理](https://www.youtube.com/live/QL-FS_Zcmyo)

**安全防护会不会把正常任务也挡住？**　UC Berkeley · Dawn Song

看 2024 秋季课 12 月 2 日的安全与可信系统讲座。先列出不可发生的动作，再给每一项设计合法的对照请求。

[UC Berkeley · Large Language Model Agents](https://llmagents-learning.org/f24) · [UC Berkeley · Dawn Song 讲可信智能体](https://www.youtube.com/live/QAgR4uQ15rc)

**规划错误可能是记忆错误吗？**　UC Berkeley · Yu Su

2025 年 2 月 10 日的讲座以推理、记忆与规划为题。用 CoALA 拆开当前工作状态、长期记录、决策和外部动作。

[UC Berkeley · Yu Su 讲推理、记忆与规划](https://www.youtube.com/live/zvI4UN2_i-w) · [Sumers 等 · Cognitive Architectures for Language Agents](https://arxiv.org/pdf/2309.02427)

**改了偏好训练，哪些改善能归因给算法？**　UC Berkeley · Hanna Hajishirzi

对照 2025 年 2 月 24 日公开训练方案和 Llama 3 报告的后训练环节。分栏记下数据、监督微调、偏好优化和评测条件。

[UC Berkeley · Hanna Hajishirzi 讲开放训练方案](https://www.youtube.com/live/cMiu3A7YBks) · [Meta · The Llama 3 Herd of Models](https://arxiv.org/pdf/2407.21783)

**在基准上获胜，能否推断用户满意？**　Stanford CS336 · Percy Liang

阅读 2025 年第 12 讲的 agent_benchmarks、realism 与 validity 段落。先写下欲测的能力，再看指标是否真的覆盖它。

[Stanford CS336 · 第 12 讲 Evaluation 源码讲义](https://raw.githubusercontent.com/stanford-cs336/spring2025-lectures/main/lecture_12.py) · [Stanford · CS336 2025 课程表](https://cs336.stanford.edu/spring2025/)

## 技术年表

选择一个问题，沿行动、模型、记忆、验证、规划任一主题向前或向后走。大致时期、论文预印本、发布公告和规范版本各有自己的时间含义。

- [1950 · 图灵的模仿游戏](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/1)　一句回答像人，能证明什么？　[Turing · Computing Machinery and Intelligence（1950）](https://courses.cs.umbc.edu/471/papers/turing.pdf)
- [1955–56 · 达特茅斯提案](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/2)　机器能学会解决问题吗？　[McCarthy 等 · 达特茅斯夏季研究计划书（1955）](https://www-formal.stanford.edu/jmc/history/dartmouth/dartmouth.html)
- [1966–72 · Shakey](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/3)　机器人怎么绕过挡路的箱子？　[SRI · Shakey the Robot](https://www.sri.com/hoi/shakey-the-robot/)
- [1972 · 情景与语义记忆](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/4)　记得一次航行，与知道航线有何不同？　[Tulving · 情景与语义记忆，作者 1987 年回顾](https://garfield.library.upenn.edu/classics1987/A1987K827400001.pdf)
- [1986 · Soar 的组块学习](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/5)　每次解出一个子问题，下次能省掉哪些步骤？　[Laird 等 · Chunking in Soar](https://mlanthology.org/mlj/1986/laird1986mlj-chunking/)
- [1986 · 误差反向传播](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/6)　只知道最后答错了，前几层该怎样改？　[Rumelhart 等 · Learning representations by back-propagating errors](https://www.cs.toronto.edu/~hinton/absps/naturebp.pdf)
- [1992 · Q-learning 的收敛条件](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/7)　走完才有奖励，沿途怎么学会选路？　[Watkins 与 Dayan · Q-learning](https://www.gatsby.ucl.ac.uk/~dayan/papers/cjch.pdf)
- [1995 · 软件智能体的早期定义](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/8)　什么样的软件算智能体？　[Wooldridge 与 Jennings · Intelligent Agents: Theory and Practice](https://www.cs.ox.ac.uk/people/michael.wooldridge/pubs/ker95.pdf)
- [1995–97 · 长短期记忆网络 LSTM](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/9)　隔了许多步，一条线索还能影响当前判断吗？　[Greff 等 · LSTM 结构沿革与对照研究（回顾 1997 年工作）](https://arxiv.org/pdf/1503.04069)
- [2009 · 倒数排名融合](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/10)　关键词榜和相似度榜，分数不能直接相加怎么办？　[Cormack 等 · 倒数排名融合（SIGIR 2009）](https://research.google/pubs/reciprocal-rank-fusion-outperforms-condorcet-and-individual-rank-learning-methods/)
- [2012 · AlexNet 与 ImageNet](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/11)　能让机器从图片里学会认物体吗？　[Krizhevsky 等 · ImageNet Classification with Deep Convolutional Neural Networks](https://papers.nips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf)
- [2014 · Seq2Seq 与注意力](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/12)　长句能只靠最后的一个表示传递吗？　[Bahdanau 等 · Neural Machine Translation by Jointly Learning to Align and Translate](https://arxiv.org/pdf/1409.0473) · [Sutskever 等 · Sequence to Sequence Learning](https://arxiv.org/pdf/1409.3215)
- [2017 · Transformer](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/13)　已知的一整段输入能一起处理吗？　[Vaswani 等 · Attention Is All You Need](https://arxiv.org/pdf/1706.03762)
- [2018.06 · 生成式预训练](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/14)　每项语言任务都要从头训练吗？　[Radford 等 · Improving Language Understanding by Generative Pre-Training](https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf) · [OpenAI · GPT 研究说明与任务设置](https://openai.com/index/language-unsupervised/)
- [2020 · GPT-3 与上下文学习](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/15)　能在提问时教它一种新格式吗？　[Brown 等 · Language Models are Few-Shot Learners](https://arxiv.org/pdf/2005.14165)
- [2020 · RAG](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/16)　知识更新能否先换资料库？　[Facebook AI Research 等 · RAG 模型与实现细节](https://arxiv.org/pdf/2005.11401)
- [2021.12 · WebGPT](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/17)　回答陌生问题时，模型能自己找出处吗？　[Nakano 等 · WebGPT](https://arxiv.org/pdf/2112.09332)
- [2022.01–03 · 分步示范与自洽性采样](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/18)　同一道题多算几遍，怎样挑出答案？　[Wei 等 · Chain-of-Thought Prompting](https://arxiv.org/abs/2201.11903) · [Wang 等 · Self-Consistency Improves Chain of Thought Reasoning](https://arxiv.org/pdf/2203.11171)
- [2022.03 · InstructGPT](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/19)　能续写，为什么不听指令？　[Ouyang 等 · Training language models to follow instructions with human feedback](https://arxiv.org/pdf/2203.02155)
- [2022.10 · ReAct](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/20)　能不能边做边改主意？　[Yao 等 · ReAct（论文全文）](https://arxiv.org/pdf/2210.03629)
- [2023.02–06 · Toolformer 与函数调用](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/21)　谁把模型的提议变成一次调用？　[Meta AI 等 · Toolformer](https://arxiv.org/pdf/2302.04761) · [OpenAI · Function calling 及 API 更新](https://openai.com/index/function-calling-and-other-api-updates/)
- [2023.03–04 · Reflexion 与生成式智能体](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/22)　经历一次失败，怎样让下一次少走弯路？　[Shinn 等 · Reflexion](https://arxiv.org/abs/2303.11366) · [Park 等 · Generative Agents](https://arxiv.org/abs/2304.03442)
- [2023.04 · LLaVA 的视觉指令微调](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/23)　模型怎样把图像和文字指令联系起来？　[Liu 等 · Visual Instruction Tuning](https://arxiv.org/pdf/2304.08485)
- [2023.08 · AutoGen](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/24)　多个助手怎样分工完成一件事？　[Wu 等 · AutoGen](https://arxiv.org/pdf/2308.08155)
- [2023.09 · PagedAttention](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/25)　模型放得下，为什么服务不了更多人？　[Kwon 等 · PagedAttention](https://arxiv.org/pdf/2309.06180)
- [2023.09–10 · CoALA 与 MemGPT](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/26)　过去的经验存在哪里？　[Sumers 等 · Cognitive Architectures for Language Agents](https://arxiv.org/pdf/2309.02427) · [Packer 等 · MemGPT 的工作区和外部存储](https://arxiv.org/pdf/2310.08560)
- [2023.10 · SWE-bench](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/27)　改动看上去合理，能解决仓库中的实际问题吗？　[Jimenez 等 · SWE-bench](https://arxiv.org/abs/2310.06770) · [OpenAI · SWE-bench Verified 人工筛选与测试实例](https://openai.com/index/introducing-swe-bench-verified/) · [OpenAI · 2026 年复审与基准局限](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)
- [2024.04 · OSWorld](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/28)　只有屏幕，没有接口，怎么办？　[Xie 等 · OSWorld](https://arxiv.org/pdf/2404.07972)
- [2024.06 · τ-bench](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/29)　一次成功能说明服务可靠吗？　[Yao 等 · τ-bench（论文全文）](https://arxiv.org/pdf/2406.12045)
- [2024.09 · OpenAI o1](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/30)　回答前多花一些计算，在哪些题上值得？　[OpenAI · Learning to reason with LLMs](https://openai.com/index/learning-to-reason-with-llms/)
- [2024.11 · MCP 发布](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/31)　换一个数据源就要重写连接吗？　[Anthropic · MCP 发布公告](https://www.anthropic.com/news/model-context-protocol)
- [2024.12 · 工作流与智能体](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/32)　什么时候值得把决定权交给模型？　[Anthropic · Building effective agents](https://www.anthropic.com/research/building-effective-agents)
- [2025.01 · DeepSeek-R1](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/33)　只有结果反馈，能训练出更强的求解策略吗？　[DeepSeek-AI · DeepSeek-R1](https://arxiv.org/pdf/2501.12948)
- [2025.04 · Agent2Agent](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/34)　如何让不同团队的助手协同完成长任务？　[Google · A2A 发布说明](https://developers.googleblog.com/en/a2a-a-new-era-of-agent-interoperability/)
- [2025.09 · 上下文工程](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/35)　上下文窗口大了，为什么还要挑材料？　[Anthropic · Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- [2025.09 · ReasoningBank](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/36)　怎样从成败经历里提炼可复用的策略？　[Ouyang 等 · ReasoningBank](https://arxiv.org/pdf/2509.25140)
- [2025.10 · Agent Skills](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/37)　每次都要重新教一遍工作步骤吗？　[Anthropic · Equipping agents for the real world with Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)
- [2025.11 · 长任务的运行框架](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/38)　一个会话做不完的任务，下一次从哪里继续？　[Anthropic · Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- [2026.01 · 多智能体扩展研究](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/39)　多一个助手究竟值不值？　[Google Research · 多智能体何时有效](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/)
- [2026.02 · Harness Engineering](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/40)　模型会写代码，为什么还要改工程环境？　[OpenAI · Harness engineering](https://openai.com/index/harness-engineering/)
- [2026.06 · Dreaming](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/41)　已经会保存，为什么还要整理？　[OpenAI · Dreaming for ChatGPT](https://openai.com/index/chatgpt-memory-dreaming/)
- [2026.07 · MCP 2026-07-28](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history/42)　为什么两份 MCP 时序图不一样？　[MCP · 2026 年 7 月规范变更](https://modelcontextprotocol.io/specification/2026-07-28/changelog) · [MCP · 2025-11-25 版生命周期](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle)

## 维护

本文件由 `python3 build.py` 生成。编辑 `src/voyage/guide.md`、`src/voyage/` 中的课程资料或 `src/courses/` 的主课后再构建。研究方法与使用限制见[课程审计](ISLANDS-AUDIT.md)。
