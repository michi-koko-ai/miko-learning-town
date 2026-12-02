# Who signed for six bells?

Koko orders two buns at three bells apiece. The bakery till displays five. A model can suggest changing the total to six, and the next bun slip will look perfect. Michi brings a second order to the counter: three teas at four bells each. Now a fixed price of six is the bug. Repair the little JavaScript till, test both orders and check that a gift basket containing zero items costs zero. [Repair the clockwork till](https://michi-koko-ai.github.io/miko-learning-town/school.html#harness-window).

## What makes this an agent job?

“Write a cheerful sign” can end with a single model response. A request to fix an incorrect price needs observations from the workspace. The old program adds unit price and quantity. The corrected program multiplies them. A coding agent can read the file, propose a patch, apply it, run a test and use the result to choose another action. The player makes the model’s choices in this simulation. A repair stamp requires test outputs produced by the browser’s actual arithmetic functions.

## One repair, three readings

Pi’s author describes how the harness defines tools and validates model-supplied arguments. Try sending the quoted string “2” to this shop’s test tool. Its schema expects an integer. The harness rejects that call before the arithmetic runs. Sending the number 2 selects the tea fixture and creates a real result for the player to attach. This number schema belongs to the town example. [Pi engineering account](https://mariozechner.at/posts/2025-11-30-pi-coding-agent/).

Anthropic describes Claude Code as a loop that gathers context, takes action and checks the result. Read the original till file, apply the constant-six patch, then test the tea order. The tool reports six where the independent order slip expects twelve. This observation can change which edit the agent proposes next. [How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works).

OpenAI’s walkthrough follows a Codex tool request into execution and the returned output into the next model input. At this counter, two test requests may both involve tea. The runtime uses the particular call ID to return each output to the right request. A previous ID leaves the newest result waiting. The illustrated interface is the town’s teaching model of this concept. [Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/).

## Build the small version yourself

1. Define a goal the program can check. For this repair, three fixed order slips specify independent expected totals of 6, 12 and 0.
2. Separate a proposed edit from an applied edit. Drafting multiplication leaves the working function and its revision unchanged.
3. Run one narrowly defined tool. The test function receives a numeric fixture ID and returns its expected total, the observed total, the file revision and a call ID.
4. Feed that observation back. Attach the receipt for the matching call. Compare what the tool found with what the order slip required.
5. Decide whether to finish. An earlier passing test still describes the earlier revision. Run all three checks on the new file before signing it. Download the receipt and replay those same actions in Node. [Runnable harness](https://michi-koko-ai.github.io/miko-learning-town/examples/till-repair.mjs).

## Continue by level

Beginner. Draw goal → model proposal → checked tool call → observation → next decision for Koko’s first bun order. [Hugging Face agent loop course](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure).

Intermediate. Replace the stand-in model with another proposal source on paper. Identify the tool contract, message history and stopping rule that the harness must still supply. [Framework course](https://huggingface.co/learn/agents-course/en/unit2/introduction) · [Town harness engineering unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-04).

Advanced. Put an interruption between running the tea test and attaching its output. Explain which fields let a worker resume the same pending test after a reload. [Town durable execution unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-10).

Expert. Devise a fresh defect that these three cases would miss. Decide which new order you would hold back for an independent release check and explain which behavior it tests. [Berkeley advanced agent course and lectures](https://rdi.berkeley.edu/adv-llm-agents/sp25) · [Town coding-agent verification unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-12).
