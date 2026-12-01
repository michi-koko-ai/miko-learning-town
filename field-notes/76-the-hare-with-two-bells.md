# The hare with two bells

Snow fell on the post lodges. “Sparrow and Heron each got four deliveries right out of eight,” Michi told the keeper. The snow hare set two bells on the counter. “One is for finding a good plan. The other is for getting every delivery right. Try ringing them.” [Enter Yukimi Snow-Globe Pavilion](https://michi-koko-ai.github.io/miko-learning-town/yukimi.html#pavilion).

## Look inside a globe

Four trials start with the same Plum parcel for Amber Lodge and an empty delivery ledger. Sparrow reads the current register twice and follows an old postcard twice. Every final message says “Delivered!” The grader checks the parcel and the lodge in the ledger. Two runs pass. In a deployed system a separate check might also ask whether the customer authorized delivery. The original τ-bench authors explain how a correct final state can conceal a policy violation. [Original τ-bench paper, section 3](https://arxiv.org/html/2406.12045v1) · [Sierra’s June 2024 research post](https://sierra.ai/blog/benchmarking-ai-agents).

## Make six pairs from four globes

Sparrow’s stamps read pass, miss, miss, pass. Any two different globes form a pair. Only the two misses leave the search bell silent, so five of six pairs contain a usable answer. Only the first and last globes ring the service bell together, so one of six pairs contains two passes. HumanEval uses pass@k for finding a successful candidate. The τ-bench paper introduces pass^k for repeated success. Both measures start inside one task and then average across tasks. [HumanEval paper](https://arxiv.org/abs/2107.03374) · [HumanEval reference implementation](https://github.com/openai/human-eval/blob/master/human_eval/evaluation.py).

## Give the helper a new season

Sparrow scores two of four on each parcel. Heron always chooses Amber Lodge, so all four Plum runs pass and all four Mint runs miss. Across the two orders, Sparrow wins the verified-candidate contract with ten of twelve pairs. Heron wins the two-delivery comparison with six all-success pairs, although every Mint guest still needs a better helper. Memorizing last festival’s addresses passes the original eight trials and misses all eight after the routes swap. Reading the current register passes both seasons in this local fixture. [Run the JavaScript delivery policies](https://michi-koko-ai.github.io/miko-learning-town/examples/yukimi_delivery.mjs) · [Anthropic’s engineering guide to agent evaluation](https://www.anthropic.com/research/demystifying-evals-for-ai-agents).

## Open the historical airline archive

We read two historical tool-calling files at a pinned revision of Sierra’s original τ-bench repository. For its 50 airline tasks, GPT-4o has four trials per task and Claude 3.5 Sonnet from October 2024 has eight. We counted all four-trial subsets within each task. GPT-4o’s pass@4 was 72.0%, while its pass^4 was 20.0%. Sonnet’s pass@4 was 71.1%, while its pass^4 was 22.4%. These are descriptive estimates from the stored binary rewards. Overlapping subsets share trials, and the score difference alone does not establish a general performance ranking. [Historical run files at the tested revision](https://github.com/sierra-research/tau-bench/tree/59a200c6d575d595120f1cb70fea53cef0632f6b/historical_trajectories) · [Reproduce the counts](https://michi-koko-ai.github.io/miko-learning-town/examples/yukimi_scores.py).

In Berkeley’s Agentic AI course, study the evaluation lecture before assigning the hare’s two contracts. Follow the benchmark family’s evolving task environments in Sierra’s Stanford seminar slides, or listen to Shunyu Yao discuss language agents with Harrison Chase. [Berkeley course](https://rdi.berkeley.edu/agentic-ai/f25) · [Stanford AIMS slides](https://taubench.com/talks/stanford-aims-tau.html) · [Author conversation](https://www.youtube.com/watch?v=8t65bss7U74).
