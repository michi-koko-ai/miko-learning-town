# Four parts and a lost lunchbox

Yesterday the plum lunchbox was on the bakery shelf. Today the shelf is empty. Michi has one chance to read the register before the bakery closes. Koko takes the next shift. How can the two cats finish one search? [Play the parts bench on Bakery Lane](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=workbench&lab=parts).

## What makes this an agent?

A language model generates a response from its input. One possible response is a proposal to use a tool. In this game the model proposes reading Koko’s ticket. The harness is the surrounding code that checks the request, runs the permitted tool and returns its result. The tool reads today’s register. The runtime carries out the turns. This runtime saves a checkpoint so that a second worker can recover the case. These roles can live in the same program. [Hugging Face introductory course](https://huggingface.co/learn/agents-course/en/unit1/what-are-agents) · [Full Stack LLM Bootcamp lecture](https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/augmented-language-models/).

The game gives the model a goal and lets an observation change its next move. A Bookshop slip leads to a keeper who can match the tag. A blank keeper field leads to a human handoff. Both are legitimate stops. Only the first proves the box came back. The ReAct authors used interleaved actions and observations in tasks such as information lookup and interactive decision-making. Our little register uses hand-authored decisions so you can replay the exact same trial. [Run the three bakery cases](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=workbench) · [ReAct paper and demonstrations](https://react-lm.github.io/).

## Pull one part and predict the evidence

Unplug the harness and the model still writes a proposal. Nobody dispatches it. Put the harness back and unplug the register tool. The harness can approve the lookup, but there is no reader to return a clue. Those two traces stop at different lines. With the runtime checkpoint unplugged, Michi actually sees “Bookshop.” After the shift change Koko opens an empty case, and the closed register prevents another lookup. Fit it back and the restored clue gets her to the right keeper. In a deployed agent, saving or reloading a checkpoint depends on the runtime and storage you configure. [Try the four repairs](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=workbench&lab=parts) · [LangGraph persistence documentation](https://docs.langchain.com/oss/python/langgraph/persistence).

## Which jobs deserve an agent?

Write a plum-blossom invitation from two supplied words with one model call. Print three known shelf labels with a fixed workflow. An open-ended missing-parcel investigation can justify a tool-using agent when the next useful lead depends on the evidence so far. A small fixed set of branches can also be programmed as a workflow. The design choice is about who determines the next step and whether that flexibility earns its cost. Sign the three commissions at the bench to collect Koko’s mechanic bell. [Anthropic’s engineering guide](https://www.anthropic.com/engineering/building-effective-agents) · [Microsoft introductory course](https://microsoft.github.io/ai-agents-for-beginners/01-intro-to-ai-agents/).

## Find the same parts in a coding agent

Give a coding helper a concrete job such as “fix the misspelled bakery label and run its test.” In Codex, trace the model’s tool call, the harness executing it, and the result sent into a later model request. In Claude Code, follow how the tool loop gathers context, changes a file and checks the result. In Pi’s agent-core package, look for the tool definition, its execution function and the event that exposes the result. In all three, name the evidence that would justify saying the label was fixed. A proposed edit and a passing test are different events. [OpenAI’s annotated Codex loop](https://openai.com/index/unrolling-the-codex-agent-loop/) · [How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works) · [Pi agent-core source and examples](https://github.com/earendil-works/pi/tree/main/packages/agent) · [Compare the town’s harness benches](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#benches).

## Carry one search from beginner to expert

Beginner. Find the box twice with different clues. Point to the proposal, the first new evidence and the stopping condition. Then build the café helper and show the receipt for its answer. [Hugging Face action and observation lesson](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [Town foundations](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-01).

Intermediate. A new worker takes over after the first clue. Decide which facts the next turn needs and restore the case after a pause. Test the same tool call twice and count the actual reservations. [LangGraph state and memory course](https://academy.langchain.com/courses/intro-to-langgraph) · [Town context and memory](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-05).

Advanced. Give three scouts separate search areas. Compare their completed deliveries, handoffs and runtime with one scout working the same orders. A swarm adds coordination work even when the searches can run in parallel. [Berkeley Agentic AI lectures](https://rdi.berkeley.edu/agentic-ai/f25) · [Town swarm relay](https://michi-koko-ai.github.io/miko-learning-town/relay.html#race).

Expert. A faster version of the helper loses the blank-keeper case. Reproduce the failure, test the candidate revision, measure cost and latency, then decide whether to release it. [Stanford ML Systems Design syllabus](https://stanford-cs329s.github.io/syllabus.html) · [Town coding-agent repair lab](https://michi-koko-ai.github.io/miko-learning-town/moonvault.html#door).
