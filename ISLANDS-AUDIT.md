# 让学生知道下一步该查什么

**Miko 学习群岛 · 课程与产品审计**　2026 年 12 月 28 日　[进入群岛](https://michi-koko-ai.github.io/miko-learning-town/islands.html)

**这次最重要的改动是给同一个问题安排了四种难度。** 第一天，学生要判断两张纸能否证明今天的船期。学到最后，他要为一套助手设计权限、记忆、恢复机制和验收条件，还要解释为什么 13 道测试全过仍然可能不够。

[逐课导读与参考资料](COURSES.md) · [本机运行](README.md) · [按题号复算的原始表](src/voyage/paired.csv) · [100 页练习册](https://michi-koko-ai.github.io/miko-learning-town/voyage/workbook.html)

![新版桌面海图。左侧从第一次查船期到四种学习起点，右侧保留原绘六岛和自由探索。](docs/islands/chart.png)

## 1　为什么保留六座岛，另做四条航线

审核基线为 `michi-koko-ai/miko-learning-town` 的 `faf6436c0c0f30a1db88fb73cb6f81265c9b57dc`。核对了继承的学习目标、桌面和手机海图、逐岛课程、记忆和注意力专题、交互脚本与阅读链接。现有 36 节主课、两只猫的角色设定、六岛原画和扩展游戏都值得保留。真正需要改变的是学生遇见这些材料的次序。

| 进入课程时遇到的问题 | 调整 | 怎样检查 |
|---|---|---|
| 旧海图推荐从启航岛出发，但醒目的 0 / 387 很容易被理解成必修量，第一次要学的动作不够清楚。 | 桌面首屏直接问两条线索信哪一条。手机保留竖版海图和零基础入口。扩展练习单独计数。 | 首次进入只用一次点击就能开始做判断。读者无需给专业词汇下定义。 |
| 依次读完一座岛的六节课，学生可能先遇到故障恢复，后来才了解工具回执。 | 六岛按系统职责分类，四条航线按知识依赖跨岛串联。四题定位可跳过，结果附逐项建议。 | 阅览每一站，能指出自己所在的航线、当前要解决的问题和下一站。 |
| 旧课已有能播放的技术图。不同岛之间如何交换状态、何时必须停下，还需要学生自己拼接。 | 用一张 16 组件的全景图贯穿六种运行条件，再连回每个组件对应的课。 | 同一回执编号的内容方向错了，能指出哪一步拦截、后续输入如何改变。 |
| 记忆已有八站深度专题，其他主课的推导、适用范围、论文读法和迁移练习不够一致。 | 36 节均增加两种预测的具体反馈、推导、限制、原文读法与陌生场景题。12 个专题补足跨岛问题。 | 每一道题都能追到自己的案例、原始资料和参考判断。 |
| 做完一道排序题不能说明隔天还能重画流程，也很难反映工程取舍。 | 每个主题三轮回想，外加可运行作业、真实数据分析和一次有成本约束的评审。 | 复习有新题。毕业项目要求逐题检查、比较版本并写下还缺什么证据。 |

这里的判断来自课程结构和界面审阅。未把设计预期写成学习效果，尚无真实学生的延迟测验或长期留存数据。

## 2　用一班船串起入门和工程决策

![第一课。旧票和码头牌各自缺少一个关键信息。](docs/islands/first.png)

| 起点 | 建议任务 | 学生应能留下的成果 |
|---|---|---|
| [零基础 · 6 站](https://michi-koko-ai.github.io/miko-learning-town/islands.html#routes) | 判断今天 17:00 的西线回执能否回答东线问题。只允许查两次。 | 一张「提出动作 → 程序执行 → 结果回到输入」的小图，以及证据不足时怎样回答。 |
| [入门 · 10 站](https://michi-koko-ai.github.io/miko-learning-town/islands.html#routes/begin) | 分清模型怎样生成候选词，运行框架提供什么，哪些步骤适合固定程序。 | 一份最小系统设计，写清输入、执行者、权限和最终验收标准。 |
| [进阶 · 19 站](https://michi-koko-ai.github.io/miko-learning-town/islands.html#routes/build) | 临时改收件人、检索出过期通知、交接后重复提交、缓存挤满，分别在哪一步暴露？ | 保留输入和版本的失败轨迹，加一个只改一项条件的对照试验。 |
| [专家 · 16 站](https://michi-koko-ai.github.io/miko-learning-town/islands.html#routes/expert) | 是否加入后台整理、并行助手和额外核验？同样预算下是否值得？ | 一份能被复核的评审意见，含比较基线、修复与回归、关键事故、代价和下一次独立验证。 |

51 个停靠点包含 36 节主课、12 个专题实验、第一课、系统全景、毕业项目。记忆八站、注意力灯塔、研究对读、公开课、代码实作和 387 个旧练习可以按需进入。四题定位只推荐起点，不授予资格或锁课。

**给带课者的建议**　先让学生独立答，再让同伴只改变一个事实。例如把「方向错误」改成「请求超时」。一个好解释应同时交代现有证据、未满足的条件、允许的下一步和停止规则。背出 Agent Loop 这个词只能说明记得名称。

## 3　这套架构图要教会什么

![重走第一课。系统全景按类着色，可单步检查委托、观察、执行和验收。](docs/islands/system.png)

先试[重走第一课](https://michi-koko-ai.github.io/miko-learning-town/islands.html#system/3)。到第一次观察回填时暂停。编号正确，方向错误。此时下一轮模型需要看到哪条信息？再切到[缺少证据](https://michi-koko-ai.github.io/miko-learning-town/islands.html#system/4)和[审批拦截](https://michi-koko-ai.github.io/miko-learning-town/islands.html#system/5)，检查何时要补查，何时只能停止。

- **整体**　六条路径合计 83 步。全景图表示一种可用组合。检索、记忆、技能和离线评测按任务选择，播放顺序不能用来推断独立读取之间存在依赖。
- **局部**　36 张主课技术图合计 216 个可选节点和 74 条示例路径。节点给出职责、输入和输出。图上的数字、状态与日志都是课内可观察值，不展示或猜测模型的私有思考过程。
- **动手**　每岛两个新实验。学完以后应能说出自己改了哪一个变量，结果在哪里变化，以及什么证据会改变自己的选择。

| 岛屿 | 第一个难题 | 再加一个条件 |
|---|---|---|
| 启航岛 | [上下文装箱](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/context)要给输出留多少空间？ | [技能](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/skills)给出步骤后，实时数据从哪来？ |
| 工具岛 | [沙箱](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/sandbox)准许接触哪些资源？ | [看屏幕操作](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/computer)时，旧截图还能证明当前状态吗？ |
| 记忆岛 | [证据拼接](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/evidence)怎样把生效日期带进答案？ | [更正与撤回](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/privacy)之后，迟到的摘要会让旧数据复活吗？ |
| 推理岛 | [训练](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/training)能改变哪些倾向，哪些事实必须另查？ | [容量预算](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/capacity)里多留输出位置会牺牲多少并发？ |
| 协作岛 | [并行](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/reason)能不能缩短关键路径？ | [A2A](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/a2a)交给另一套系统后，谁负责跟踪和取消？ |
| 评测岛 | [指令边界](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/injection)如何兼顾漏拦与误拦？ | [消融](https://michi-koko-ai.github.io/miko-learning-town/islands.html#lab/ablation)时，多一个组件的收益能否抵消代价？ |

## 4　研究怎样改变课堂里的选择

[技术年表](https://michi-koko-ai.github.io/miko-learning-town/islands.html#history)从 1950 年的模仿游戏讲到 2026 年的协议变化。42 个节点沿模型、行动、记忆、规划和验证五条线索组织。每个节点都问一件事，上一种做法在什么条件下仍会失效？学生可以直接从某个问题倒查，不必先记住全部年份。

### 记忆系统什么时候值得变复杂

在 [Anthropic 的记忆研究](https://www.anthropic.com/research/components-of-agent-memory)图 10 中，约 35 万份文件对应 25 个研究问题。建设 Wiki 的轮数从 2 增到 128，仅靠 Wiki 的评分项达标比例从 13% 增到 48%。单用搜索达到 53%，联合使用达到 61%。如果已有搜索，设计决策应先看 61% 和 53% 之间的 **8 个百分点**，再算维护费。这些都是评分项比例。

[记忆岛对读](https://michi-koko-ai.github.io/miko-learning-town/islands.html#research/1)让学生自己切换基线。再到[夜间整理](https://michi-koko-ai.github.io/miko-learning-town/island-memory.html#course/1/dream)，对照 [OpenAI 的记忆整理说明](https://openai.com/index/chatgpt-memory-dreaming/)、[Claude Managed Agents 的 Dreams 文档](https://platform.claude.com/docs/en/managed-agents/dreams)和 [Google Cloud 的自维护 Wiki 示例](https://github.com/GoogleCloudPlatform/devrel-demos/blob/main/agents/self-maintaining-wiki/README.md)。后者是一份可配置的公开示例。课程不会据此推断所有 Gemini 用户都有相同的后台作业。最后让[迟到的写入](https://michi-koko-ai.github.io/miko-learning-town/islands.html#workshop/memory)撞上用户撤回，检查衍生记录是否仍有效。

### 为什么模型、工具、协议、技能要分开学

[Meta AI 等的 Toolformer](https://arxiv.org/pdf/2302.04761)研究如何学会选择 API 调用。[MCP 的工具消息](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)规定应用怎样同服务交换信息。[Agent Skills 规范](https://agentskills.io/specification)说明怎样组织步骤和材料。打开一份操作说明并不授予执行权。把这三层分别定位，才知道「工具用错了」应该查模型选择、接口契约还是步骤触发。

课堂把 [2025-11-25 的握手流程](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle)和 [2026-07-28 的变化](https://modelcontextprotocol.io/specification/2026-07-28/changelog)分开。对照 [OpenAI 的工程环境](https://openai.com/index/harness-engineering/)、[Anthropic 的长任务框架](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)与[沙箱实践](https://www.anthropic.com/engineering/claude-code-sandboxing)，再考虑哪些提示可以删，哪些权限和验收检查需要保留。

### 多加一位助手，究竟换来了什么

[Anthropic 的研究系统](https://www.anthropic.com/research/multi-agent-research-system)报告，内部评测相对单个 Opus 4 提高 90.2%。同一篇文章中约 15 倍的 token 消耗以普通对话为比较对象。两个数字的基线不同。[Google Research 的 180 组配置](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/)里，集中协作在 Finance-Agent 上有 80.9% 的相对提升，强顺序的 PlanCraft 出现 39% 至 70% 的下降。

[协作岛对读](https://michi-koko-ai.github.io/miko-learning-town/islands.html#research/2)让学生先区分任务结构和比较对象，再在[调度工坊](https://michi-koko-ai.github.io/miko-learning-town/islands.html#workshop/plan)固定依赖图、只改并发能力。带回真实业务时，应在相同模型、预算、工具和任务集上先测单助手。题目不可并行时，分工可能只增加交接与等待。

### 公开课怎样用进一节课

[名课导读](https://michi-koko-ai.github.io/miko-learning-town/islands.html#seminar)有 23 组配对，48 个主题各有对应入口。每组指定观察点和看完要交回来的问题。以下是选择依据。

| 学生的卡点 | 借鉴的教学材料 | 回到群岛做什么 |
|---|---|---|
| 能看到矩阵，却不知道值往哪走 | [3Blue1Brown 的注意力图解](https://www.3blue1brown.com/lessons/attention) | 先遮住未来位置，预测权重变化，再去灯塔验算。 |
| 会说 token，不清楚计数单位 | [Karpathy 的从头实现系列](https://karpathy.ai/zero-to-hero.html) | 用标点稍有不同的两句话，核对字节、词元和模板开销。 |
| 只看吞吐量，不看单次等待 | [Stanford CS336 课程表](https://cs336.stanford.edu/spring2025/)与[第 10 讲源码讲义](https://raw.githubusercontent.com/stanford-cs336/spring2025-lectures/main/lecture_10.py) | 区分首词等待与后续间隔，按层数、头数和数据类型算缓存。 |
| 记住了工具名，却不会选择结构 | [Berkeley 大语言模型智能体课程](https://llmagents-learning.org/f24)和 [DeepLearning.AI 的 Agentic AI 课程](https://www.deeplearning.ai/courses/agentic-ai/) | 给同一委托分别设计一次调用、固定流程与受限循环，写出各自失效的条件。 |

复习节奏参考[主动回忆](https://www.learningscientists.org/blog/2016/6/23-1)和[间隔练习](https://www.learningscientists.org/blog/2016/7/21-1)。今天复述、隔天重画、下周迁移是可调整的练习建议。人如何巩固知识与智能体如何整理记录分别讲解，没有用生物学类比证明工程设计有效。

## 5　把一篇论文读成一次可以复核的实验

![两份提交的共同题号、各自独有题号和未列入题号。学生可以检查原始清单。](docs/islands/benchmark.png)

[逐题复算](https://michi-koko-ai.github.io/miko-learning-town/islands.html#benchmark)采用同一版 Claude Sonnet 4 的两次历史提交。每道题在各自提交中尝试一次。固定 SWE-bench/experiments 的提交 `40f164d5b8f1d249bf95a6df8b74b577fd8e519d` 和 [Verified 数据集](https://huggingface.co/datasets/princeton-nlp/SWE-bench_Verified)的 `c104f840cc67f8b6eec6f759ebc8b2693d585d4a` 版本。仅保留任务 ID 与两份清单中的状态。没有收录题目文本、补丁、模型推理和测试代码。

| 比较范围 | 两者都有 | 只有 A | 只有 B | 两者都未列入 | B 减 A |
|---|---:|---:|---:|---:|---:|
| Sphinx 的 44 道 | 24 | 4 | 4 | 12 | 0 个百分点 |
| 全部 500 道 | 306 | 27 | 46 | 121 | +3.80 个百分点 |
| 同时移除一题缺日志记录，剩 499 道 | 306 | 26 | 46 | 121 | +4.01 个百分点 |

A 为 [SWE-agent 的逐题清单](https://raw.githubusercontent.com/SWE-bench/experiments/40f164d5b8f1d249bf95a6df8b74b577fd8e519d/evaluation/verified/20250522_sweagent_claude-4-sonnet-20250514/results/results.json)。B 为 [OpenHands 的逐题清单](https://raw.githubusercontent.com/SWE-bench/experiments/40f164d5b8f1d249bf95a6df8b74b577fd8e519d/evaluation/verified/20250524_openhands_claude_4_sonnet/results/results.json)。这里的「有」表示列入该次提交的 `resolved`。两次结果相差 19 道，实际上有 73 个题号的记录不同。若将 12 个仓库等权平均，差值为约 1.98 个百分点。

**两处值得停下来检查的差异**

1. [A 的提交说明](https://raw.githubusercontent.com/SWE-bench/experiments/40f164d5b8f1d249bf95a6df8b74b577fd8e519d/evaluation/verified/20250522_sweagent_claude-4-sonnet-20250514/README.md)写着 345 / 500，逐题清单和[分仓库统计](https://raw.githubusercontent.com/SWE-bench/experiments/40f164d5b8f1d249bf95a6df8b74b577fd8e519d/evaluation/verified/20250522_sweagent_claude-4-sonnet-20250514/results/resolved_by_repo.json)都得到 333。课程采用能逐题核对的 333。无法从快照确定差异成因。
2. B 的 `psf__requests-1142` 标为 `no_logs`。保留该题只说明它没被列入 B 的解决清单。因缺日志把它定性为代码修复失败会超出证据。学生可以换分母做敏感性分析。

这些差值描述两次历史提交。预算、工具和重复运行未受控，不能据此单独断定框架优劣。还要读 [OpenAI 2026 年复审](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)。其至少 59.4% 的问题比例针对刻意选出的 138 道困难题，这个分母会改变解释。

**复现方法**　运行 `python3 examples/voyage/paired.py`。传入 `--complete` 可同时剔除缺日志的题。若已保存两份公开结果，在同一父目录按原始提交目录名分别存放 `results.json`、`resolved_by_repo.json`，运行 `python3 examples/voyage/paired.py --verify 父目录路径`。脚本用全部题号核对清单和按仓库汇总。下载地址与目录名见[源码中的说明](examples/voyage/paired.py)和[逐课导读](COURSES.md)。

## 6　怎样判断专家线真的有难度

在[毕业项目](https://michi-koko-ai.github.io/miko-learning-town/islands.html#project)里，读者选择查询、记忆、授权、调度和缓存配置，再决定如何记录订单、隔离文件、恢复业务和保留证据。先跑 9 道公开题，锁定一个方案，再跑 4 道加测题。每个版本同时显示按题的修复与回归、关键事故和实际预留点数。

**发现并修复的一处教学缺陷**　早期规则把进程内去重和重启后恢复合在一起。通过公开题的配置也必然通过加测题，无法教会学生怎样反驳自己的设计。现版本增加了独立的「提交前保存可恢复的业务单号」决策和明确成本。

第 4 题发生在原进程仍然存活时。第 13 题发生在远端已经完成、本地还没收到回执、进程却重启时。掌握业务号就能对账，但在回复抵达后才记日志，不能保证重启时拿得出这个号。没有单号时应停止盲目重试，交给人工核实。避免重复操作和完成业务是两项不同的评判。

[穷举检查](tests/project.cjs)遍历 3,888 种配置。两种满足全部公开题与预算限制，只有一种也满足这四道新题。改变一项前置记录策略，即可复现从 12 / 13 到 13 / 13、从 30 到 32 个预算点的变化。这个唯一性来自教学设定，真实工程可以有其他可行设计。

**满分之后还有一道问题。** 同一组加测题看过再调参，就已进入开发过程。即使暂时假设每次都是独立同分布的伯努利试验，13 次零失败的单侧 95% 失败率上限也约为 20.58%。这是由 `1 − 0.05^(1/13)` 得到的教学算例。13 道刻意编排的题并不满足这种抽样假设。可用[可调计算器](https://michi-koko-ai.github.io/miko-learning-town/islands.html#research/6)核对，再读[精确二项区间说明](https://stat.ethz.ch/R-manual/R-devel/library/stats/html/binom.test.html)。

### 建议的四项评审标准

| 观察点 | 能复述 | 能独立作出判断 |
|---|---|---|
| 任务与证据 | 说出当前委托 | 指明哪张回执支持结论，哪项仍未知 |
| 机制与边界 | 描出一个正常流程 | 改变一个条件，指出首次分叉，并解释谁有权执行 |
| 成本与风险 | 读出通过数 | 同时解释基线、分母、成本和关键事故 |
| 迁移与反驳 | 重做原例题 | 自拟一个全新失败案例和验收规则，说清什么证据会改变决定 |

正式试教时，可让新手在一周后脱离原图讲解一个陌生行业的例子，让有经验的读者提交一份可复核的设计评审。分别记录解释的正确性、独立定位故障的比例和延迟迁移表现。课程完成量只能当作参与度指标。

## 7　资料、验证和边界

- **资料范围**　`src/voyage/readings.json` 的 108 条索引与六份主课原始来源合计 292 个键，按原始网址去重为 277 个地址。数字涵盖论文、文档、课程、提交清单等。记忆专题另行内嵌的旧资料和旧游戏外链不参与这个统计。
- **链接检查**　264 个地址返回成功响应，包含部分只有摘要或书目记录的页面。12 条 YouTube 入口按讲者或大学课程页交叉核对，当前环境无法直接播放。撤下了无法从官方页面确认的旧版 Google Cloud 视频入口。[1959 年关键路径论文的 DOI](https://doi.org/10.1145/1460299.1460318)已核对作者、标题和年份，出版商页面返回 403。计算方法另附 [CMU 开放教材第 10.2 至 10.3 节](https://www.cmu.edu/cee/projects/PMbook/10_Fundamental_Scheduling_Procedures.html#10.2%20The%20Critical%20Path%20Method)。外站访问条件可能改变。
- **内容来源**　导读中的观察、推导建议与可操控示例分开标注。六组研究对读中的两幅图按原文数字计算，四幅用明确标注的教学数据推演。SWE-bench 另以公开清单独立复算，没有重跑模型。未将文献中的性能数字当成本课程的学习成效。
- **程序验证**　`npm run test:all` 覆盖课程、练习、真实清单核对、工作坊下载、模拟故障、图中组件、路径与浏览器前进后退。`tests/display.cjs` 在 20 种视口上检查 42 个页面状态，含 320 像素窄屏、横屏和平板。自动无障碍检查分别取手机和桌面两种宽度，不能代替真人读屏和完整的辅助技术评审。
- **代码和练习册**　六套练习本各有一个刻意留出的 TODO。检查程序先验证尚未补全时的提示，再填入参考行，实际执行断言和 23 个场景，核对 127 条回放。练习册的题、答案和页面来自同一份课程数据。PDF 输出检查了 100 页、144 组问答和 439 个内部及外部链接目标。
- **版式和隐私**　沿用 Michi 白底三花、Koko 深色虎斑和六岛日系插画。课程采用同页导航。当前版本不写入新的本地学习进度，不需要模型密钥，不发起真实预订。评审文字离开页面后清空。
