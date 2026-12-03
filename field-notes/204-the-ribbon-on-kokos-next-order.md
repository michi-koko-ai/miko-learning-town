# Letter 204 · The ribbon on Koko’s next order

“Plum again?” asked the morning baker. Koko nodded. Behind her, Michi ordered sesame. The new night clerk needs to remember a guest’s usual without writing it on the board every guest shares. Pick a peg and find out what comes back tomorrow. [Visit Azukari Ribbon Hall](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/azukari.html%23hall).

## The turn that filed the ribbon

A **model** can propose remembering a preference. The **harness** decides which operation it will allow. A tool or agent callback emits the state change. The **runtime** applies it as part of an event. In the workshop we supply the event ourselves, so you can change one condition at a time. A freshly loaded ADK session for Koko’s next order in the same bakery contained her plum preference and the shop’s closing hour. It contained no parcel. A fresh read for Michi contained only the hour. [Trace the four ADK scopes](https://adk.dev/sessions/state/).

A partial event did not commit any of the four ribbons in our experiment. A completed event left the temporary chalk mark on the active session object. Its stored event delta and the freshly read session omitted the mark. After reopening the SQLite service, Koko could still recover plum. A fresh in-memory service had no session to load. [Play the shift bell](https://michi-koko-ai.github.io/miko-learning-town/azukari.html#bell).

## What reached the next clerk

Filing → loading → selecting → model input. When we gave the ADK clerk a plain instruction, the recorded model request contained no plum. The same runner with a state placeholder placed the flavor into its instruction. A second guest with no saved flavor produced an empty optional slot. The adapter recorded the request before returning a fixed reply. [Inspect the model input](https://michi-koko-ai.github.io/miko-learning-town/azukari.html#memory).

Koko also said “Pack the silver thimble.” The test memory service found that sentence after we indexed her session. Filing a structured state change alone did not make “plum” searchable there. The other guest and other shop returned zero matches for the thimble query. Other memory services can choose different indexing and retrieval rules. [ADK memory service](https://adk.dev/sessions/memory/) · [CoALA research paper](https://arxiv.org/abs/2309.02427).

## One order through LangGraph

The morning clerk has a parcel in the thread checkpoint and a flavor stored under the bakery and guest namespace. Resuming that thread carried its old parcel into the next operation. Opening a fresh thread left the parcel behind. An explicit profile lookup supplied Koko’s plum to the new clerk. Try all three tickets and read the original output from six graph invocations. [Play the second desk](https://michi-koko-ai.github.io/miko-learning-town/azukari.html#graph) · [LangGraph persistence guide](https://docs.langchain.com/oss/python/langgraph/persistence).

For a first agent, build one model–action–observation loop. Then use the memory course to decide which information should cross a thread boundary. The workshop contains four Python recorders with their pinned SDK versions and JSON results. [Hugging Face Agents Course](https://huggingface.co/learn/agents-course/en/unit1/what-are-agents) · [DeepLearning.AI’s LangGraph memory course](https://www.deeplearning.ai/courses/long-term-agentic-memory-with-langgraph) · [Download the workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/azukari-workshop.zip).

To build the second desk yourself, start with the store and profile lessons in Module 5 of LangChain Academy. The team’s engineering post explains its choice of a cross-thread document store and links an end-to-end agent walkthrough. [LangChain Academy, Module 5](https://academy.langchain.com/courses/intro-to-langgraph) · [LangGraph engineering post](https://www.langchain.com/blog/launching-long-term-memory-support-in-langgraph) · [Long-Term Memory Agent Template video](https://www.youtube.com/watch?v=-xkduCeudgY).
