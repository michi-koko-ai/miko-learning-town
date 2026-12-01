# The clue Koko kept

Koko needs her lunchbox back before the picnic. Yesterday she left it on the bakery shelf. A model can turn that sentence into a convincing answer. To find the box today, Michi needs permission to read the bakery register and a way to act on what she finds. [Build the lunchbox agent on Bakery Lane](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=workbench).

## What is an agent?

In this town, an AI agent uses a model to choose actions toward a goal. A language model generates a reply or a proposed action from its input. The harness is the code that prepares that input, checks the proposal, invokes an allowed tool and returns the result. A tool is a callable function such as reading the bakery register. The runtime executes the turns and manages the state of the job. Developers can implement several of these roles in the same program. [Hugging Face introductory course](https://huggingface.co/learn/agents-course/en/unit1/what-are-agents) · [Full Stack LLM Bootcamp lecture on augmented language models](https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/augmented-language-models/).

## Build one missing-box helper

1. Choose a goal you can check. Koko wants the box with her name and tag. A matching return receipt closes the case.
2. Give the model the ticket and available tools. It can propose reading Koko’s slip. That proposal alone gives you no new evidence.
3. Have the harness check the guest and tool permission, then run the lookup. Today’s plum ticket names the bookshop. Tomorrow’s moon ticket names the ferry.
4. Give the result to the next model turn. Add a checkpoint so Koko can reopen this case after a shift change. Visit the keeper named on the slip. If the field is blank, ask the baker.
5. Check the outcome. Close a matched return or hand off an unresolved search. Record which happened. In parcel support, the same distinction separates a confirmed delivery from a request for a carrier investigation.

A sign using supplied facts takes one model call. Packing one bun per guest follows a fixed recipe. An agent is worth trying when the next useful action depends on a result you cannot know at the start. The ReAct authors studied interleaving model decisions with actions that gather information. Anthropic describes choosing an architecture according to the job. [ReAct paper and authors’ examples](https://react-lm.github.io/) · [Building effective agents](https://www.anthropic.com/research/building-effective-agents) · [Play the three picnic jobs](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=first-shift).

## Study from your first tool to an expert release

Beginner. Start with Hugging Face Unit 1. Trace one permission-checked call and finish a second case whose clue has changed. Then build the café helper and check a fresh menu question. [Hugging Face action and observation lesson](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [First study unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-01).

Intermediate. Work through memory and agent quality in Google and Kaggle’s five-day course. Keep the current case across a restart. Separately decide which guest preferences a future case should retrieve. In a real implementation, a thread checkpoint and a cross-thread store serve different needs. [Google course overview](https://blog.google/innovation-and-ai/technology/developers-tools/ai-agents-intensive/) · [Kaggle codelabs](https://www.kaggle.com/learn-guide/5-day-agents) · [LangGraph persistence guide](https://docs.langchain.com/oss/python/langgraph/persistence).

Advanced. Use Berkeley’s evaluation and multi-agent lectures to design a fair comparison. Give one runner and a crew the same orchard orders. Count completed deliveries and duplicate work. Explain when a handoff was worth its cost. [Berkeley Agentic AI syllabus](https://rdi.berkeley.edu/agentic-ai/f25) · [Noam Brown’s course recording](https://www.youtube.com/watch?v=SrLcGdVOb9w) · [Swarm Orchard Relay](https://michi-koko-ai.github.io/miko-learning-town/relay.html#race).

Expert. Stanford CS329S connects deployment with monitoring and failure diagnosis. At Moonseal Vault, pin the coding agent’s revision and run a fresh case. Use the observed failure and execution cost in your release decision. [Stanford syllabus](https://stanford-cs329s.github.io/syllabus.html) · [AI Agents That Matter](https://arxiv.org/abs/2407.01502) · [Berkeley Advanced LLM Agents](https://rdi.berkeley.edu/adv-llm-agents/sp25) · [All thirteen town units and their projects](https://michi-koko-ai.github.io/miko-learning-town/school.html#roadmap).

## Hear a clue and save it

At Shigure Drum Parade, Michi sends four musical cues and a closing seal. Break the first ribbon inside the character 雨. Pull again to complete the JSON, then once more for the blank line that dispatches the event. Strike the matching instrument. In the next rehearsal, the wire has dispatched cue 2 but only cue 1 reached the saved score. Resume after 2 and the taiko goes missing. Resume after 1 and cue 2 comes back. [Play Shigure Drum Parade](https://michi-koko-ai.github.io/miko-learning-town/shigure.html#stage) · [HTML standard for server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html).

OpenAI’s background streaming example reopens the original response with a stored-event sequence number. The example excludes keepalive connection counters when choosing that position. Vercel’s chat example uses a stored active stream ID to find an ongoing generation again. In both designs the application still needs evidence of which updates it has applied. [OpenAI background mode](https://developers.openai.com/api/docs/guides/background) · [Vercel AI SDK stream resumption](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-resume-streams).

## A second drumbeat

Make the score write and its checkpoint separate commits. A crash between them leaves the beat on paper and the saved position behind it. Replaying and appending records the beat twice. Commit the two changes together, or recognize a repeated cue using its run and cue ID. Pat Helland describes the application’s responsibility when delivery can repeat. SQLite can commit both local changes atomically. A microphone or an external booking tool has its own effects to reconcile. [Helland’s CIDR paper on repeated messages](https://www.cidrdb.org/cidr2007/papers/cidr07p15.pdf) · [SQLite transaction guarantees](https://www.sqlite.org/transactional.html).

In the expert rehearsal, predict eight storms. The default rule produces six exact scores and two with a missing cue. Change only to the saved cursor and two scores now contain duplicates. Add a single score-and-position transaction with full history and all eight finish exactly. Shorten the archive, use the saved cursor, atomic writes, unique cues and handoffs, and two finish exactly while six reach the keeper. The downloadable Python program tests your settings with SQLite. Run it with `--serve` to interrupt a real browser event stream on your own machine. [Download the Python experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/shigure_score.py).
