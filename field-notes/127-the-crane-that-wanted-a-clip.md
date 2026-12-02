# The crane that wanted a clip

Koko asks for the current plum mochi recipe. Michi opens the ledger, finds two scoops, and clips a copy to the rail. The next guest gets an answer immediately. Then the kitchen bell rings. Edition 2 has arrived. The card on the rail still says two. Which answer should Michi carry back to the guest? [Walk into the Two-Clip Tea Rail](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/cafe.html%23shelf).

## Start with the authority

The model can propose a recipe lookup. The harness receives a trusted edition notice and checks the two clips. If the dish and edition match, it can use that saved tool result. Otherwise it reads the ledger. The new Plum entry calls for four scoops. Clear both clips and open the ledger again. Edition 2 is still there. The apprentice earns the morning pin by answering with four.

The town supplies its edition notice for free. A real service needs a way to obtain or validate that version, including a policy for delayed or missing updates. A cache hit can avoid work only when the returned result is acceptable for this request. The café’s other rooms reuse prefix computation inside model serving. These clips hold the output of an application tool. [Amazon Builders’ Library on caching](https://aws.amazon.com/builders-library/caching-challenges-and-strategies/) · [The café’s prefix exercise](https://michi-koko-ai.github.io/miko-learning-town/cafe.html#press).

## Feed a guest without keeping the card

The first six guests alternate Plum and Tea. They use two ledger reads and four cache hits. The crane arrives with Koi, Yuzu, Sesame and Melon. Every special needs a ledger read. Koko can put the recipe on a clip or hand the result to the guest and keep both old clips.

Plum, Tea, Plum and Tea are next. Clipping every special flushes the rail and makes the two regulars cost two extra reads when they return. The full 14-guest shift totals eight ledger reads. Pass the four specials along and the full shift costs six. Each of the six dishes had to be read at least once from the empty starting shelf. [CMU buffer pool course notes](https://15445.courses.cs.cmu.edu/fall2024/notes/06-bufferpool.pdf) · [Instructor’s recorded lecture](https://www.youtube.com/watch?v=aoewwZwVmv4).

## Let yesterday’s crowd fade

The evening register alternates Plum and Tea sixteen times in total, then Koi and Yuzu sixteen times. The lifetime tally has recorded eight requests for each former regular when the crowd changes. On a full shelf a newcomer must strictly beat the oldest resident’s count. Both new dishes reach eight by closing time. Neither wins that contest, and the shift needs eighteen ledger reads.

With a fading tally, the counter halves all counts after every fourth guest and rounds down. Before the switch, Plum and Tea now have one apiece. Koi ties at guest 17. At guest 19 Koi reaches two, beats Plum’s one, and earns a clip. Yuzu earns the other at guest 20. The shift needs six ledger reads. Always clipping fits this particular switch even faster and needs four. Pin the two guest 19 receipts side by side. Koi has two requests on both. Plum’s count is eight on the lifetime rail and one on the fading rail. [Play the rail comparison](https://michi-koko-ai.github.io/miko-learning-town/cafe.html#shelf).

TinyLFU studies a compact approximate frequency estimator over recent history for cache admission. Caffeine documents a recency window alongside frequency-based admission. Our teaching counter uses exact per-dish tallies, two slots and a published four-guest aging rule so every decision can be recomputed by hand. [TinyLFU paper](https://arxiv.org/abs/1512.00727) · [Caffeine’s implementation notes](https://github.com/ben-manes/caffeine/wiki/Efficiency).

## Build your own queue

Earn the brass clip to open the free counter. Queue the regulars, insert a run of novel dishes and bring the regulars back. A future-aware comparator tries serving without admission or keeping the incoming result and choosing a resident to evict. It takes the least costly continuation from each reachable shelf. It has the entire queue in advance. The three online rules see requests one at a time.

Try the same experiment outside town with a read-only support tool. Track answered requests, correct current answers and source reads separately. A policy that returns obsolete results cheaply fails a different test from a policy that returns current results but reloads its source too often. Download the JavaScript file and run `node recipe-shelf.mjs PTPTPTKYSMPTPT` to compare the three rules and the future-aware minimum on the parade. [Runnable shelf](https://michi-koko-ai.github.io/miko-learning-town/examples/recipe-shelf.mjs) · [Memory study unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-05).
