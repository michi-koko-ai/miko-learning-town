# Michi 和 Koko 的航海课堂

旧票写着 18:00，码头牌写着 17:00。今天的东线末班船究竟几点开？从[第一课](dist/islands.html#first)出发，先自己判断，再让两只猫去查证。你可以一路追踪同一个请求，直到能评审一套助手该不该上线。

[主海图](dist/islands.html) · [四题定位](dist/islands.html#placement) · [系统全景](dist/islands.html#system/3) · [技术年表](dist/islands.html#history) · [按术语找课](dist/islands.html#glossary) · [复习](dist/islands.html#recall) · [练习册](dist/voyage/workbook.html#contents)

点击课名就能在 GitHub Pages 上直接学习。在本机运行的方法见 [README](README.md)。网站用同一标签页跳转。收藏一个关卡地址，回来能从这一页继续。答题内容、印章和复习队列只在当前页面临时保留。

## 跟一门公开课学

[斯坦福岛](dist/island-cs329z.html)按 Stanford 2026 秋季 CS 329Z 的授课顺序，列出 19 讲的视频与公开讲义。第一讲[《什么是智能体系统？ What Are Agentic Systems?》](dist/cs329z/01.html)分七节。用一张旧请柬追踪[智能体怎样换一种查法](dist/cs329z/01.html#loop)，然后对照[原论文结果](dist/cs329z/01.html#scores)，试试[丢掉确认要求后的两种后果](dist/cs329z/01.html#permission)。

第二讲[《给开发者的语言模型 LLMs for Builders》](dist/cs329z/02.html)接着写这封通知。先[对调两只猫，试试多头注意力](dist/cs329z/02.html#lenses)。再[单步回放预填充与解码](dist/cs329z/02.html#prefill)，看看为什么四格输入接四格输出，只要存七格。给[推测解码](dist/cs329z/02.html#speculative)换一份草稿，再[选三张纸条](dist/cs329z/02.html#pack)交给 Koko。

[中英术语表（Glossary）](dist/cs329z/glossary.html)里可以搜中文、英文或缩写。例如，先查[鲁棒性（Robustness）](dist/cs329z/glossary.html#robustness)，再看[同一张票的三种测试](dist/cs329z/01.html#checks)。原样重跑和换个说法，分别在检验什么？

| 复习 | 自测 | 五分钟投屏 | 带走 | 回到原课 |
| --- | --- | --- | --- | --- |
| 第一讲 | [七道题](dist/cs329z/01.html#review) | [谁改了计划？](dist/cs329z/01-talk.html) | [讲稿](dist/cs329z/01-talk.pdf) · [明信片](dist/cs329z/01-card.jpg) | [资料](dist/cs329z/01.html#sources) |
| 第二讲 | [十道题](dist/cs329z/02.html#review) | [谁拿到了蓝票？](dist/cs329z/02-talk.html) | [讲稿](dist/cs329z/02-talk.pdf) · [明信片](dist/cs329z/02-card.jpg) | [资料](dist/cs329z/02.html#sources) |

[阅读地图与设计依据](docs/islands/cs329z.md)附两讲的视频时间点、讲义页码与论文选读。

## 从一个问题开始

1. **原理图**　先做一个预测。点图里的组件，找出谁能行动、要传入什么、拿回什么。在两种条件下单步播放，标出处置首次分叉的地方。
2. **案例推演**　核对当时有哪些证据。只改一个条件，再看系统的下一步会不会跟着改变。
3. **动手实践**　从真实做法回到眼前的例子。排顺序、选伪代码，尝试写自己的解法。想运行代码时去各岛的代码工坊。
4. **闯关**　完成情境题和测验。错了就回到刚刚那条箭头，找出少检查了哪个条件。
5. **深读**　看推导、失效条件和配套公开课。先合上原文，用一个新例子解释，再翻参考思路。

## 把一句话学成自己的判断

今天试着回答「它是怎么知道的」。隔天拿白纸重画。下周换一个行业，找一个必须停下来的例外。间隔可以调整。读者可用[在线题卡](dist/islands.html#recall/zero/draw)或下载[独立的练习册](dist/voyage/workbook.html)。练习册第 5 至 52 页是题目，第 53 至 100 页是参考思路。

如果你在带课，先请学生独立写下预测。小组讨论时只改变一个变量。最后互换角色，让同伴尝试用一个反例推翻刚才的规则。可按四项分别给反馈，检查能否说清问题、画出机制、拿出证据、说明边界。

## 三次值得放慢的地方

- [智能体记忆](dist/island-memory.html#course/1/memory)一共八站。先经历失忆，再看[全景图](dist/island-memory.html#course/1/architecture)、[记忆类型](dist/island-memory.html#course/1/types)和[读写实验](dist/island-memory.html#course/1/retrieve)。接着检查[夜间整理](dist/island-memory.html#course/1/dream)会不会复活已撤回的信息。最后做[策略回放](dist/island-memory.html#course/1/evolve)、[研究对照](dist/island-memory.html#course/1/research)和[场景迁移](dist/island-memory.html#course/1/challenge)。
- [注意力灯塔](dist/island-serving.html#play/attention.html)把抽象公式变成能逐个检查的数值。先手算一行权重，再问[缓存节省了什么](dist/island-serving.html#course/4)，以及[并发量会被什么限制](dist/islands.html#lab/capacity)。
- [500 道公开评测题](dist/islands.html#benchmark)里，先看两份同分的清单，接着按题号复算，再换分母和权重。最后到[毕业项目](dist/islands.html#project)写下你是否愿意交班、最担心哪处故障，以及还需要什么证据。
