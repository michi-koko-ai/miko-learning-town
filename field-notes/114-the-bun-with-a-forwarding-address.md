# The bun with a forwarding address

The baker hands Koko one bellflower bun. The slip says Taiyaki School. At the school, Michi learns that the keeper has moved to the Bell Archive. What should the courier do now? Walk to the archive, offer the bun and look for the keeper’s signature. A route drawn before the school visit can miss the most important part of the job. [Walk the Bellflower Bun Run](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=bun-run).

## What is the agent learning problem?

A fixed recipe works for packing one bun per order. Finding a keeper who can move calls for a decision after a tool reports what happened. A language model can propose that decision. The harness gives it available tools, validates its proposal and returns the observation. The runtime executes and records the turns. In our game you steer the cats, and a deterministic courier stands in for the model. You can compare the same conditions again without an API key. [Hugging Face agent loop lesson](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [Anthropic’s engineering guide](https://www.anthropic.com/research/building-effective-agents).

## How to build the courier

1. Give the courier a goal. One keeper must sign for B03. If the address cannot be verified, bring the bun to the baker and open an investigation.
2. Give the harness three tools. Collect reads a signed order at the bakery. Offer presents the bun to a desk and returns its reply. Ask opens a case at the bakery after a smudged forwarding slip.
3. Give the next decision only the observations the tools have returned. On B03, the model’s stand-in first sees school, then sees archive. It never sees tomorrow’s address in advance.
4. Save the order, the accepted calls and their replies between turns. Reload the game after receiving the revised slip and finish the order with the same ticket.
5. Stop on a signed receipt, an investigation number or an exhausted call budget. A real support team would report each outcome separately. Run the program locally with Node using the command below. [Download the courier and eight-case experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/bellflower-run.mjs).

`node bellflower-run.mjs feedback 3`

## What does a tool result change?

Huang and colleagues studied robotic planners that received language feedback about their surroundings and the success of earlier actions. Their demonstrations include tabletop rearrangement and mobile manipulation in a kitchen. The archive forwarding slip is our small, hand-authored analogy for that feedback. Its numbers come from running the town simulator. [Original paper](https://arxiv.org/abs/2207.05608) · [Research demonstrations](https://innermonologue.github.io/) · [Authors’ video](https://www.youtube.com/watch?v=0sJjdxn5kcI).

Eight practice orders use two initial desks. For each desk the keeper can stay, move to the other desk, move to the bridge, or leave an unreadable address. A printed school route earns one signature. Reading the first address earns two. With a two-call limit the feedback courier also earns two signatures. With a third call available it collects six signatures and two investigation numbers, spending 22 calls altogether. On each of the smudged orders, a bakery case number tells the player exactly what remains unresolved.

## Four courses to grow into

1. Beginner. Use Hugging Face Unit 1 to label the model, tool call and observation in B01. Change the destination in B02 and tell Koko which piece of evidence changed the plan. [Course lesson](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure).
2. Intermediate. Compare how a framework supplies tools and manages messages with this courier’s three functions. Draw the checkpoint you would need if Koko stopped between two desks. [Hugging Face framework unit](https://huggingface.co/learn/agents-course/en/unit2/introduction) · [Microsoft’s agent course](https://microsoft.github.io/ai-agents-for-beginners/).
3. Advanced. Use Berkeley’s lectures on agent infrastructure and evaluation. Design a test in which two couriers see the same orders, then count signed deliveries, human handoffs and calls. [Berkeley Large Language Model Agents](https://rdi.berkeley.edu/llm-agents/f24).
4. Expert. Compare planning policies under a fixed inference or tool budget. Keep task outcomes and cost in separate columns, then explain which failure an extra call can resolve. [Berkeley Advanced Large Language Model Agents](https://rdi.berkeley.edu/adv-llm-agents/sp25) · [Full Stack LLM Bootcamp lectures](https://fullstackdeeplearning.com/llm-bootcamp/).

For a real-world transfer, imagine a coding agent is asked to repair a failing test. A proposed edit is a plan. A test tool’s result is an observation. A failing result gives the agent a reason to investigate again. A passing result is evidence for the tested behavior. The curriculum’s harness and coding units let you follow comparable decisions across implementations. [Town curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#roadmap) · [OpenAI’s Codex loop walkthrough](https://openai.com/index/unrolling-the-codex-agent-loop/).
