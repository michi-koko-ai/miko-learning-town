# The lantern that missed the crane

Michi has one lantern at the gate above the flower market. Koko needs ticket K17 with a crane seal. The route model offers three first steps. Market gets 55%, pier 30%, rooftops 15%. One lantern lights the market. What has Koko lost by keeping only that first choice? [Walk into Kagaribi Lantern Steps](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/kagaribi.html%23steps).

## Carry the whole route score

The printed percentages describe the model’s proposed moves given each particular prefix. On this three-step tree they form a normalized distribution at each junction. They do not measure the chance that a parcel belongs to Koko. A route’s model probability multiplies the conditional probabilities along its edges. Implementations usually add their logs to keep very small products numerically tractable.

1. Greedy search keeps the market at 55%. Under the market it chooses the red awning at 45%. Their joint score is 24.75%. The apple crate then has 40% of that branch, leaving 9.9% for the complete route.
2. A beam of two keeps the market and pier. Their children compete in one pool. The red awning scores 24.75%, while the boat landing scores 30% × 78% = 23.4%. The plum stall has 32% on its own parent but only 17.6% overall. It falls outside this beam.
3. At the boat landing, the ferry locker gets 90%. Its complete route scores 21.06%. That beats the apple crate. Inspect the tag. It has a crane seal, but the ticket says K71.

A beam counts retained hypotheses. The game counts one expansion each time a parent produces its children. Those counts help compare search strategies within this tree. A real model server can batch hypotheses, so this measure does not predict wall time or an API bill. [Stanford CS224N lecture slides](https://web.stanford.edu/class/archive/cs/cs224n/cs224n.1204/slides/cs224n-2020-lecture08-nmt.pdf) · [Stanford’s recorded lecture](https://www.youtube.com/watch?v=XXtpJxZBa2c) · [Hugging Face decoding walkthrough](https://huggingface.co/blog/how-to-generate).

## Spend the lantern oil on the actual order

The attic window begins on the rooftops at 15%. Its next edge has 99%, so that prefix scores 14.85%. A beam of three keeps the red awning, boat landing and plum stall on landing two. The attic window disappears before its parcel can be inspected. A beam of four keeps it. The complete attic chest route scores 15% × 99% × 98% = 14.553%. Open the chest. This is the one parcel with both K17 and the crane seal.

Koko can also supply an observation. She remembers the courier climbing toward the rooftops. Reserve one slot for the highest-scoring remaining rooftop continuation and fill the rest by route probability. This guided width-two search expands five parents and retains the matching chest. Ordinary width four expands eight. In the route book, change the model’s first-step allocation to market 20%, pier 30%, rooftops 50%. The attic route now scores 50% × 99% × 98% = 48.51%. This changes which plans survive while Koko’s required tag and the single delivery receipt stay fixed. A wrong district hint can lose the parcel. Try the pier hint in the route book. A verifier can reject a wrong candidate that survived search. It cannot recover a candidate that the search already discarded.

The harness inspects candidate tags without delivering anything. Dispatch checks the selected observation against Koko’s order and records one receipt. Press dispatch again to recover the same receipt. In a real booking harness, search can evaluate possible itineraries first, while the effectful booking operation has its own authorization, verification and retry handling. The local receipt exercise handles one fixed order in one browser climb. [Agent workflow patterns](https://www.anthropic.com/engineering/building-effective-agents).

## When can the spirit ring the bell?

Start a new search from the gate with every unfinished route eligible. Expand the highest-scoring unfinished prefix each time. The five openings are the gate, market, pier, red awning and boat landing. After opening the awning, the best complete locker scores 9.9%, while the unopened boat landing still has 23.4%. Keep looking. After opening the boat landing, the ferry locker has 21.06% and the best remaining unfinished prefix has 17.6%.

Every future edge probability is at most one. Therefore no descendant of any unfinished prefix can exceed its current raw probability. The ferry locker is a global maximum under this scoring rule. You can establish that even though the attic parcel remains unopened in this watch. The lantern game uses an unpruned best-first frontier for this proof. Meister, Vieira and Cotterell analyze best-first beam search and the role of score monotonicity. [Best-First Beam Search](https://aclanthology.org/2020.tacl-1.51/).

The moon mirror changes the rule and allows unequal lengths. A one-step exit scores 60%. A detour starts at 40% and then crosses four 99% tiles. Its product is about 38.42%. Its geometric mean across five steps is about 82.59%, so it beats the short exit under that objective. The 40% unfinished score could certify a loss under raw products, but it supplied no such upper bound for this new mean. Decide which objective the agent optimizes before choosing a stopping test.

## How agent harnesses use search

A language model can extend a token prefix. A planning harness can instead extend a larger candidate step, such as an inspection plan, and give it a value based on evidence. Tree of Thoughts describes proposing and evaluating intermediate thoughts with search, including breadth-first and depth-first variants. The authors supply prompts, trajectories and code. LATS integrates model reasoning and actions with environmental feedback in a Monte Carlo tree search framework. The game’s reserved rooftop slot is a small, explicit hint policy. Its fixed numeric tree lets you reproduce every pruning decision and compare it to exhaustive search. [Tree of Thoughts paper](https://arxiv.org/abs/2305.10601) · [Authors’ implementation](https://github.com/princeton-nlp/tree-of-thought-llm) · [Author’s X thread linked from the implementation](https://twitter.com/ShunyuYao12/status/1659357547474681857) · [LATS paper](https://proceedings.mlr.press/v235/zhou24r.html).

## Give the policy to a courier

In the open route book, run the current policy as a short agent program. The planner supplies terminal candidates in score order. The harness calls the tag-reading tool, checks both required fields, and dispatches once on the first accepted observation. If the list runs out, the next action is a clarifying question. The narrow run reads the ferry and apple tags, then asks which district the courier visited. The guided run reads the attic tag and can deliver immediately. Changing the classroom model or search width gives a different tool trace for the same user goal.

Download the worked JavaScript module and run it with Node 22 or later. Use `node kagaribi.mjs --courier narrow` or `node kagaribi.mjs --courier guided` to reproduce those two agent runs with fresh ledgers. Its report gives each beam’s winner, the retained matching tag, the number of expanded parents, the guided route, and the best-first stopping certificate. [Download the search lab](https://michi-koko-ai.github.io/miko-learning-town/examples/kagaribi.mjs).
