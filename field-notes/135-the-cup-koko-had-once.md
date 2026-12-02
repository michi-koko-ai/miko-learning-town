# The cup Koko had once

Koko drank plum tea during the rain. Her usual tea is barley. On this stay she has asked for plum again. Which record should Michi open when Koko asks what happened during that storm? Pull a drawer at the inn, read the source and hand over a cup. [Walk to Omoide Tea Inn](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/omoide.html%23inn).

## Four drawers in one agent turn

The room slate carries the current visit’s request into the next decision. The diary records a particular experience. The guest book holds a standing fact about Koko. The house scroll tells the clerk how to act. CoALA uses working, episodic, semantic and procedural memory to describe different roles in a language agent. A retrieved episode can become part of working memory when the model needs it. The labels describe how the records are used. One SQLite database can hold all four drawers. [Sumers et al., Cognitive Architectures for Language Agents](https://arxiv.org/abs/2309.02427) · [LangMem’s core concepts](https://langchain-ai.github.io/langmem/concepts/conceptual_guide/).

Sketch a turn as you listen to Ted Sumers describe internal and external actions. Opening the rain diary changes what Michi knows. Serving the cup changes what arrives at Koko’s table. Mark the point where the retrieved slip enters the model’s context. [Watch the author’s Sony CSL seminar](https://www.youtube.com/watch?v=_EiTxQI60kw) · [Trace a language agent with Shunyu Yao’s talk slides](https://ysymyth.github.io/papers/on_formulating_and_evaluating_language_agents.pdf).

## A correct cup can have the wrong source

The rain diary says Koko drank plum during visit K08. Her room tag says she wants plum for breakfast on K17. Reading the room tag would happen to yield the matching word for a question about K08. The inn asks for a source because the two records license different conclusions. At checkout the active slate for K17 goes empty. The original slip stays in the local record history. The rain diary and the standing preference remain available to the next clerk. A support agent faces the same choice between recalling an earlier refund and promising a future one. [DeepLearning.AI course on long-term agentic memory](https://www.deeplearning.ai/courses/long-term-agentic-memory-with-langgraph).

## Teach a procedure and make it earn its place

The old scroll reads the guest’s profile first. It can serve Koko barley when barley is on the shelf, but it misses her stay-only request for plum. The kettle spirit offers two lines to change. First select the current request, falling back to the guest profile. Then ask if the chosen tea is unavailable. Test the candidate against four practice breakfasts. Two further guests test a first-time request and an unavailable override. The registry adopts the recipe only after both groups pass. Voyager’s learned skill library provides a research example of reusing behavior after environment feedback. This inn runs a finite rule table with a separate expected-outcome table. [Voyager paper, videos and skill library](https://voyager.minedojo.org/).

## Reopen the guest book

On Sunday Koko drank barley. Her next letter says her usual is now sencha. Append the Sunday event and append a new version of the preference. A current-fact lookup now returns sencha. A question about K08 still retrieves plum and the Sunday receipt still retrieves barley. The test visits pin the fact revision that was available when the suite was created. When Koko returns and only barley and plum are on the shelf, her selected tea is sencha and the tested scroll asks what to do. [LangChain engineering account of long-term memory](https://www.langchain.com/blog/langmem-sdk-launch).

## How could I build the harness?

Carry the authenticated guest and visit into the read tool. Choose the query for the task, include the returned record and its source in the model’s context, and validate the proposed action against the current kettle. An SDK session can carry conversation history between runs. A client-side memory tool can expose files the model may read and edit. The application still chooses which guest can read a record and which kinds of statements update a profile. In the inn, SQLite views and a fixed planner make those choices observable on each turn. [OpenAI Agents SDK sessions](https://openai.github.io/openai-agents-python/sessions/) · [Anthropic’s memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool).

## Run the same desk on disk

Download the kit, unzip it and run `python3 omoide_lab.py` with Python 3. It creates a temporary SQLite database, tests the four recipes, adopts the passing one and closes the connection. A new connection reads the surviving episodes, the amended fact and the next breakfast. In the browser the database lives in memory and a locally saved move history rebuilds it on reload. [Download the SQLite desk](https://michi-koko-ai.github.io/miko-learning-town/examples/omoide-desk.zip) · [Memory curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-05).
