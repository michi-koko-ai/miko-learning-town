# Letter 202 · The blue light Koko couldn’t find

Koko held a blue paper boat under the dock lantern. “One amber light and three blue ones, please.” Michi tilted the jars. Four amber lights tumbled out. Both jars had been refilled with amber while the cats were at lunch. [Walk to Suimon Firefly Locks](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/suimon.html%23locks).

## What can an agent learn from the clues it already has?

At the first bakery counter, the model can read that yesterday’s plum bun cost two coins. Koko wants to buy breakfast today. The harness can accept the model’s request for a tray lookup, the tool returns today’s price, and the runtime carries the receipt to the next turn. Which price should Michi use if the new receipt says three coins? [Play the first bakery lesson](https://michi-koko-ai.github.io/miko-learning-town/breakfast-order.html#first-model-clue) · [Hugging Face’s lesson on observations](https://huggingface.co/learn/agents-course/en/unit1/observations).

The lantern game zooms into one operation inside the model. A query matches keys and produces weights. The weights determine how to mix the value vectors. At the dock the values are (4 amber, 0 blue) and (0 amber, 4 blue). A query giving the jars 25% and 75% yields one amber light and three blue ones. Replace the second jar with amber and predict the result. Calling the keeper for a fresh value gives the next turn something new to work with. The jars represent one attention operation. A full model also has learned parameters and many other operations. [Transformer course](https://huggingface.co/learn/llm-course/en/chapter1/6).

## How many wheels do four heads need?

At the second terrace, connect four query heads to four, two, and finally one key/value store. With two stores, heads 1 and 2 share A, while 3 and 4 share B. Each query can still score its shared keys differently. The research behind the game asks about inference cost and quality as the number of KV heads changes. Match the connections in the paper to the wheels you built. [Shazeer’s multi-query paper](https://arxiv.org/abs/1911.02150) · [Ainslie and colleagues’ grouped-query paper](https://aclanthology.org/2023.emnlp-main.298/) · [Stanford CS336 inference lecture](https://www.youtube.com/watch?v=fcgPYo3OtV0).

In our FunctionGemma experiment one real layer had four query heads and one KV head. Eleven stored tokens at width 256 and two bytes per value used 11,264 active bytes for K and V. Repeating those very same keys and values four times used 45,056 bytes and gave the same attention output in all three measured examples. Separately trained architectures can differ in quality. To study speed, a serving team would also need timing measurements under its workload. [Open the model observatory](https://michi-koko-ai.github.io/miko-learning-town/suimon.html#observatory) · [Stanford’s lecture notes](https://cs336.stanford.edu/lectures/?trace=lecture_10).

## Which gates can the new tokens see?

Suppose the first three tokens are cached. Two new tokens arrive together. The first new query belongs to position 4, so it can read positions 1 through 4. The next belongs to position 5 and can read all five. The moon moth tries to hang the two-row gate at the beginning of the five-position history. That would hide clues both tokens should be able to read. Try the two arrangements on the upper terrace. [FlashAttention’s rectangular-mask example](https://github.com/Dao-AILab/flash-attention#21-change-behavior-of-causal-flag).

The observatory lets you inspect the actual token splits, per-head mixing weights and native output samples from three prompts. In the first recording, the wrong suffix alignment changed one bfloat16 output component by as much as 30.6875. Measurements use a pinned public checkpoint on Apple silicon and a separate NumPy reference. The downloaded kit includes the prompts, commands, measurement code and recorded numbers. [Workshop ZIP](https://michi-koko-ai.github.io/miko-learning-town/examples/suimon-workshop.zip) · [Model revision](https://huggingface.co/mlx-community/functiongemma-270m-it-4bit/tree/95c30bf2f45a0145d555808900312ac92a061a2f).
