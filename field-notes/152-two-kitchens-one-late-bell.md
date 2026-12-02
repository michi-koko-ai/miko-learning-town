# Two kitchens, one late bell

Koko sends four errands to an agent. Each errand reaches a point where the harness needs another model response. Three kitchens can run identical copies of that model. Why do the guests wait while one cook stands idle? Take the tickets behind the curtains and change what the dispatcher can see. [Play Tenbin Bell Kitchens](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/tenbin.html%23kitchens).

## Before the kitchen

Start with yesterday’s lunchbox label. A language model can propose “check the register.” The harness checks that ticket K17 belongs to Koko and calls the register tool. Its reply names the ferry keeper. The runtime keeps the case so the next model turn can choose to visit the ferry. Change the reply to a signed return and the agent can stop. Try disconnecting the register, then change shifts with case saving switched off. Those two failures leave different evidence behind. [Play the first lookup](https://michi-koko-ai.github.io/miko-learning-town/first-turn.html#register) · [Hugging Face course on actions and observations](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [ReAct paper](https://arxiv.org/abs/2210.03629).

## Four requests, two finishes

The teaching burst fixes the candidate order to Mint then Apricot four times. Both showed zero requests at the last bell. A tie picks the first candidate. All four tickets go to Mint. They begin after 0, 1, 2 and 3 bells of waiting. The last one finishes at bell 4. Now let Michi add each dispatch to her notebook. The tickets alternate. Their waits become 0, 0, 1 and 1. The last one finishes at bell 2. The pairs, jobs and model stayed the same. [Mitzenmacher’s thesis on the power of two choices](https://www.eecs.harvard.edu/~michaelm/postscripts/mythesis.pdf) · [Envoy’s least-request policy](https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/load_balancing/load_balancers).

## Who wrote in the notebook?

Koko arrives with a second notebook. She cannot see Michi’s first dispatch when both score the same pair. In the five-ticket exercise the private notebooks finish at bell 3. Sharing dispatch entries finishes at bell 2. Keeping a truly shared count has coordination costs. In a distributed deployment, a report can arrive late or a request can finish before another dispatcher learns about it. The game models a single burst between reports, without any intervening completions. A fixed tie order makes this example reproducible. Random pair selection, tie breaking and service completions can produce different outcomes. [How Useful Is Old Information?](https://www.eecs.harvard.edu/~michaelm/NEWWORK/postscripts/oldinfo-jver-submit.pdf) · [Los and Sauerwald’s conference talk slides on batched allocations](https://www.cl.cam.ac.uk/~dl516/slides/spaa23_slides.pdf).

## One long ticket or two short ones?

Mint has one six-bell stew. Apricot has two one-bell buns. A new bun sent to Mint waits six bells. At Apricot it waits two. Beat the steam spirit twice by using the work estimates and watching the first pair change. In this model the estimates are exact. In actual language-model serving, output length is uncertain and schedulers may batch requests. The classical sequential balls-and-bins result concerns a different arrival process. The seeded workshop lets you change costs and candidate pairs and compare the same burst under four rules. [Stanford CS329S deployment and monitoring syllabus](https://stanford-cs329s.github.io/syllabus.html) · [PagedAttention serving paper](https://arxiv.org/abs/2309.06180).

## Take the counter home

Deal a festival, save your dispatch receipts, and download the simulator. Run `node tenbin.mjs --replay tenbin-festival.json` in the same directory. The reader recomputes every wait and finish from the recorded orders and choices. Run `node tenbin.mjs --compare` to print the three teaching bursts under all four rules. Try another workload where private and shared notebooks finish together. Explain which part of the traffic changed. [Download the simulator](https://michi-koko-ai.github.io/miko-learning-town/examples/tenbin.mjs).

## Where to study next

The pocket curriculum follows one question per unit. Begin with the model and a source of fresh facts. Add memory when a later shift needs an earlier observation. Add a second worker when the tasks can be separated. Measure correctness and waiting time before releasing the result. Each unit has a game, a transfer check and a reading. The projects cover a café helper, a ticket booth, an orchard crew and a coding-agent repair. [Open the pocket curriculum](https://michi-koko-ai.github.io/miko-learning-town/pocket-map.html) · [Berkeley LLM Agents course and lecture recordings](https://rdi.berkeley.edu/llm-agents/f24) · [Berkeley Advanced LLM Agents](https://rdi.berkeley.edu/adv-llm-agents/sp25).
