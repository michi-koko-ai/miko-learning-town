# Two shuttles for a crane

Koko’s parcel ticket has the same ink on market day and festival day. The keeper changes from the west pier to the tea stall. Michi wants her agent to learn when a lookup is useful. The current keeper belongs in the shop register. Play both days, train the habit and take the diagonal crane commission at the loom. [Walk into Kasuri Loom House](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/kasuri.html%23loom).

## Who knows where the parcel is?

The model proposes an action. A harness checks whether Koko can read K17 and calls the register. The register supplies the day’s keeper. The runtime can record that observation for the next turn. An adapter is a small set of learned weights attached to a model. It changes the model’s action scores when the input changes. If the agent needs a new fact, it can ask a tool. If it needs to improve a repeated behavior across many requests, examples can help train an adapter. [Play Koko’s first agent turn](https://michi-koko-ai.github.io/miko-learning-town/first-turn.html#register) · [Hugging Face LoRA course](https://huggingface.co/learn/llm-course/en/chapter11/4).

## A lookup that changes its score

In our toy layer, an input counts known clues, missing clues and explicit requests to look something up. The base weight matrix has rows [1, 1, 0] and [0, 0, 1]. Its two outputs score a direct reply and a lookup. A fresh swatch contains the order number but lacks the keeper and pickup counter. Its input [1, 2, 0] therefore receives base scores [3, 0].

During training, A compresses the input into one number, B spreads that number into two output corrections, and the loom adds them to the base scores. The base stays frozen. With unit scaling the equation is y = Wx + B(Ax). We initialize A to [0, 0.5, 0] and B to [0, 0]. This starts with zero change. The first training pass can update B. The gradient for A at that instant is zero because it passes through B. Try setting both A and B to zero. Now neither factor can give the other its first gradient. Restore the seeded adapter to start learning again.

Train on two examples. The known-clue ticket targets [1, 0]. The missing-clue ticket targets [0, 1]. At 16 passes, the fresh swatch scores about [1.356, 1.644]. Lookup wins. At 80 passes its scores approach [1, 2]. In the open studio you can change each input count and compare the separate adapter with the merged matrix W + BA. The two computations agree up to floating-point rounding. Turn the gain to zero to restore the base response, or halve it to weaken the lookup correction on the same ticket. The studio changes inference strength while keeping the trained factors fixed. The original LoRA implementation also supports merging weights for inference. [Hu and colleagues’ LoRA paper](https://arxiv.org/abs/2106.09685) · [Microsoft’s reference implementation](https://github.com/microsoft/LoRA).

This is a two-output linear exercise with hand-designed features, full-batch gradient descent and squared error. You can inspect the validation swatch repeatedly to see when the decision flips. An independent estimate of deployment quality would need a separate evaluation set. [Download the executable classroom model](https://michi-koko-ai.github.io/miko-learning-town/examples/kasuri.mjs).

## Why the second shuttle helps

A shuttle with A = [1, 0] and B = [1, 0] dyes only the top-left square. Change B to [1, 1] and it dyes the entire first column. With one shuttle the columns of BA are both multiples of the same vector B. The diagonal target has independent columns [1, 0] and [0, 1]. Its determinant is one. Every single outer product on this two-by-two frame has determinant zero.

Keep the top-left shuttle and add A = [0, 1], B = [0, 1] for the bottom-right square. The sum matches the order. For a single 4096 × 4096 layer, full weights occupy 16,777,216 scalar slots. Rank eight uses 8 × (4096 + 4096) = 65,536 factor weights. This count excludes the resident base, optimizer state, activations and other layers. [Hugging Face course exercise](https://huggingface.co/learn/llm-course/en/chapter11/4).

## Finish the seam

Michi has two update matrices, B₁A₁ and B₂A₂. To keep both corrections at unit weight, add their products. If the spool moth ties both pairs of factors and multiplies the sums, the result also contains B₁A₂ and B₂A₁. On this cloth, those cross terms dye the two off-diagonal squares. Higher-rank concatenation is one way to represent an exact sum. Other compression and combination methods make different trade-offs. The PEFT authors compare these methods in code. Their announcement also links their earlier code-copilot thread on X. [PEFT engineering article](https://huggingface.co/blog/peft_merging) · [Author’s public post](https://huggingface.co/posts/smangrul/850816632583824) · [Code-copilot thread linked by the author](https://x.com/sourab_m/status/1718008115726283004).

## Serve two shops on one loom

There are six teaching pages beside the shared base. The bakery’s adapter takes two pages. Its bun and plum tickets need two and one temporary KV pages respectively, so serving both uses five pages. The ferry needs three adapter pages plus two KV pages. A live ticket pins its adapter. When a ticket finishes, its KV pages are free and its adapter can stay for another ticket. To admit the ferry after the two bakery tickets, lift the idle bakery adapter.

The tiny rack has 27 legal schedules that end at the third delivery. Some use three adapter loads. A player who groups the bakery tickets can deliver all three orders with two loads and two concurrent requests. Each result uses its request’s shop adapter. In the game the bakery can reply to a known notice while the ferry shop proposes a timetable check. A real application that requires a check should enforce that rule in its harness as well.

S-LoRA describes a unified memory pool for adapter weights and KV cache pages. Its GPU work includes kernels and scheduling choices beyond the rack game. The Toppings conference presentation explores how adapter loading can interact with ongoing inference, including a CPU-assisted approach. Use the vLLM guide to see how a serving client selects an adapter for a request. [S-LoRA paper](https://proceedings.mlsys.org/paper_files/paper/2024/hash/906419cd502575b617cc489a1a696a67-Abstract-Conference.html) · [Authors’ engineering walkthrough](https://www.lmsys.org/blog/2023-11-15-slora/) · [USENIX presentation and paper](https://www.usenix.org/conference/atc25/presentation/li-suyi-toppings) · [vLLM adapter serving guide](https://docs.vllm.ai/en/stable/features/lora/).
