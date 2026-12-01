# One picnic, three jobs

“Can you help with our picnic?” Koko asks. That one request hides three different jobs. She needs a sign, a basket for the guests, and a lunchbox that has vanished from the bakery shelf. Start on Bakery Lane and choose Play my first shift. [Play the picnic shift](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=first-shift).

## Try the smallest helper that gets the job done

Koko already knows the picnic site and time. A language model can turn those facts into a short invitation. Read its draft and check the facts. In the game the model responses are scripted so you can repeat the experiment. The packing job has a different shape. Three guests need three rice balls. A fixed program can read the count and pack one per person. Try the second picnic with five guests and the same rule still works. The Hugging Face course introduces a model, its available actions and the observations it can receive. Anthropic’s engineering guide explains who chooses the next step in a workflow or an agent. [Hugging Face lesson](https://huggingface.co/learn/agents-course/en/unit1/what-are-agents) · [Anthropic engineering guide](https://www.anthropic.com/research/building-effective-agents).

## Whose clue changes the search?

Michi’s goal is to return Koko’s box. The model proposes reading the shelf log. The harness checks whose ticket the tool may read. The tool returns an empty shelf and a note naming a keeper. That observation changes the next lookup. At the first picnic it leads to the bookshop. At the second it leads to the ferry. The runtime runs the turns. This one saves a small browser checkpoint so a new shift can reopen the case. Both owner and tag must match before Koko closes it. A real agent also needs a way to stop when time runs out or a person must take over. The ReAct paper investigates how acting and using subsequent observations can support a task. OpenAI’s Codex article traces this pattern through a working coding harness. [ReAct paper](https://arxiv.org/abs/2210.03629) · [OpenAI’s account of the Codex loop](https://openai.com/index/unrolling-the-codex-agent-loop/).

Try the parcel at the end. A scan says that a package reached a local desk. Which fact would establish that it reached the customer? The handoff narrows the search. A desk pickup receipt would establish a different event. Both picnic routes could also be written down as fixed branches. Use the game to identify who chooses each branch and what evidence the choice consumes.

## Find the loop in three real harnesses

Take a correction to Ribbon Bell Post while a tool is already running. Follow where the message enters the turn, when the model can see it, and whether work is already in flight. Then compare that trace with a real implementation. Find the tool-result path in Pi’s agent-loop source, follow a Codex turn in OpenAI’s engineering article, and trace Claude Code’s gather-context, act and verify cycle. The game documents which revisions its examples represent. [Play Ribbon Bell Post](https://michi-koko-ai.github.io/miko-learning-town/ribbon.html#post) · [Pi source snapshot](https://github.com/earendil-works/pi/blob/e44181f237a1fbe641ce71055a79ff214530aba4/packages/agent/src/agent-loop.ts) · [Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) · [How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works).

## Take the idea through four stages

1. Beginner. Find the lunchbox, then build a delivery helper with a checked address tool. Explain which part can write a sentence and which part can return a current address. Watch the augmented language models lecture alongside the town workbench. [Full Stack Deep Learning lecture with chapter summaries](https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/augmented-language-models/).
2. Intermediate. A customer changes their order. Pick what to keep in the case, when to ask a person and how to measure the resulting behavior. LangChain Academy’s email-agent course pairs evaluation, human review, memory and deployment. [Ambient Agents course](https://academy.langchain.com/courses/ambient-agents/) · [Andrew Ng’s Agentic AI course](https://www.deeplearning.ai/courses/agentic-ai).
3. Advanced. Send two orchard scouts to independent destinations. Predict who will join the results and recover a repeated delivery. Compare the town relay with Google’s examples of sequential, parallel and delegated agents. [Google’s ADK engineering guide](https://developers.googleblog.com/en/developers-guide-to-multi-agent-patterns-in-adk/) · [Berkeley Agentic AI lectures](https://rdi.berkeley.edu/agentic-ai/f25).
4. Expert. A coding helper claims it repaired a run. Determine which revision ran, what it cost, and which test could falsify the claim. Then decide whether to spend more inference time on a second attempt. [Berkeley Advanced LLM Agents course and recorded lectures](https://rdi.berkeley.edu/adv-llm-agents/sp25).

Open any stage on the course map to see its units, the question each one answers, its prerequisites and its capstone. The stage project gives you a fresh problem to solve. [Town curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#roadmap).


Each of the 263 town doors now has a matching study unit. Open the example outside a house to see the problem in town, its real-world use, and the question its unit answers. The 13 units have 78 core practice placements. Another 140 games appear as optional practice with their own difficulty labels. For example, Pi’s steering exercise at the harbor links to Harness engineer, where you can return to the core route after the detour.
