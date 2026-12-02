# The flower that remembered the wrong awning

Michi plants Koko’s day-zero pickup note beside a morning glory. A courier asks about the order the next day. Recalling the note for him changes its future in the nursery. A later signed amendment changes where the flower should go. [Walk to Asagao Memory Nursery](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/asagao.html%23nursery).

## Why did the flower survive?

MemoryBank assigns a stored item a strength and an age. Its paper starts new items at strength one. A recall raises strength by one and sets elapsed time back to zero. At a retention check the paper uses `exp(−age / strength)`. In our nursery a day-one recall gives the note strength two. On day three its age is two, so its keep probability is about 0.368. The fixed frost ticket of 0.30 keeps it. Skip the recall and its age is three with strength one. A probability of about 0.050 loses the same ticket. [MemoryBank paper, section 2.3](https://arxiv.org/pdf/2305.10250).

The surviving slip names the west awning. Koko’s day-three amendment for the same order names the east awning. Michi delivers east. An agent that retrieves an old pickup instruction still has to check what the customer most recently authorized. Try mapping the stored note, retrieved context and order tool to the components in [Letta’s memory guide](https://www.letta.com/blog/agent-memory/) and [LangGraph Academy’s long-term memory module](https://academy.langchain.com/courses/intro-to-langgraph).

## A test that distinguishes two rules

The published Python function at commit `3869efc` evaluates its exponent as `(−age / 5) × strength`. At a fixed positive age a larger strength lowers its probability. The paper places strength in the denominator. The workshop runs both expressions. A community member also traced this discrepancy in the project’s issue tracker. [Pinned function and loader](https://github.com/zhongwanjun/MemoryBank-SiliconFriend/blob/3869efcc2c5847e78353b4c53056903f5d1730a6/memory_bank/memory_retrieval/forget_memory.py) · [Public issue 23](https://github.com/zhongwanjun/MemoryBank-SiliconFriend/issues/23).

Give both beds two notes, aged two days, with strengths one and three. Use 0.40 as the draw for all four pots. The paper gives 0.135 and 0.513, so only the stronger note blooms. The pinned expression gives 0.670 and 0.301, so only the weaker note blooms. In the source loader each dialogue has its own random draw. Sharing a ticket in the game holds the weather constant for the comparison. Try age zero to see why a single test where all four bloom would miss the difference.

## Three visits from the frost moth

The last flight uses the paper equation and a strength-one note. Every night the first keeper tests the note again if it is still present. The other keeper checks only on day three. Tickets 0.30, 0.20 and 0.04 leave the first bed empty on day two and the second bed in bloom on day three. The final gentle frost cannot restore an entry that the loader already removed. With independent uniform draws and no recalls, three successive checks on days one, two and three have overall survival probability `exp(−1) × exp(−2) × exp(−3)`. One check at day three gives `exp(−3)`.

## Run the experiment

The downloadable Python example verifies the source file’s SHA-256 and runs just the pinned retention function. It compares 21 age–strength inputs, enumerates the 700 combinations of age and weather available in the mirror beds and records the frost moth’s flight. Exactly 100 of those combinations yield the two opposite blooms. This measures the policy expressions on nursery inputs. Evaluating a deployed assistant would also require its retrieval behavior, check schedule and actual user tasks. For a different approach to memory management, watch the authors’ MemGPT webinar. [Run the Python comparison](https://michi-koko-ai.github.io/miko-learning-town/examples/asagao.py) · [Read the recorded results](https://michi-koko-ai.github.io/miko-learning-town/asagao-runs.json) · [Self-editing memory with MemGPT](https://www.youtube.com/watch?v=DwwBNjI1xBQ).
