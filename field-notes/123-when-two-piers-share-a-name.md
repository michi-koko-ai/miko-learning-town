# When two piers share a name

Mari taps the timetable window. “When does the outbound ferry leave Sakura Pier?” Michi finds two wooden signs. Both say Sakura Pier. Both are painted coral. One sits beside the bakery, the other beside the lily pond. Today you build the search tool that helps Koko give Mari a departure she can actually use. [Walk to Nafuda Pier Studio](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/nafuda.html%23booth).

## Cut a plate for two readers

The passenger recognizes a landmark. The timetable expects a stable pier ID. Try a plate with just the ID. Koko can make a call, but a passenger asking for the bakery still cannot choose between SK-14 and SK-41. Now try the landmark alone. Mari can point at the bakery, but the timetable cannot look up that row. Stamp both fields and test the two destinations in both listing orders. Paint adds nothing in this case because both docks are coral. Anthropic’s guidance on tool responses asks designers to consider which identifiers and context the next step really uses. The town’s paired fields are one application of that principle. [Anthropic’s engineering guide](https://www.anthropic.com/research/writing-tools-for-agents).

## Work one shift with Mari

The register pairs bakery with SK-14 and lily pond with SK-41. Read SK-14 and you get an outbound time of 16:20. That receipt proves something about SK-14. Mari still has to tell you which dock she means. Ask her. She says “beside the bakery.” You can now use the receipt you already have. The next passenger names the pond up front. Read their request before spending a turn on a question they already answered. [Hugging Face’s lesson on tool inputs and outputs](https://huggingface.co/learn/agents-course/en/unit1/tools).

## Find the break in the chain

Remove the ID and the harness rejects the request before the timetable runs. Use the display name as the ID and the string passes validation. The timetable then reports an unknown pier. On the final shift Nana gives the right landmark, but its service is suspended. Reporting the other dock’s real departure would send her to the wrong place. These three failures need three different responses. The local simulator lets you inspect the arguments and returned result after every read. [Download the runnable JavaScript](https://michi-koko-ai.github.io/miko-learning-town/examples/nafuda-piers.mjs).

## Take the idea into a real support queue

Two tickets can share the title “Missing parcel.” Show a distinguishing order detail the customer is allowed to see, resolve their choice to a ticket ID, then open the ticket. Before releasing that helper, replay a missing order detail, two swapped search rows and a closed ticket. Inspect which ticket was opened as well as what the assistant said. Berkeley’s function-calling evaluation studies multi-turn execution and includes tasks where the user must supply missing information. Our three passenger cases are hand-authored practice with fixed outcomes. [ICML paper](https://proceedings.mlr.press/v267/patil25a.html) · [Berkeley’s multi-turn benchmark walkthrough](https://gorilla.cs.berkeley.edu/blogs/13_bfcl_v3_multi_turn.html).

The research team also archived its release announcement with the implementation. Use the multi-turn blog above for the task definitions. [Project release history](https://github.com/ShishirPatil/gorilla#latest-updates) · [Shishir Patil’s announcement on X](https://x.com/shishirpatil_/status/1837205152132153803).

## Follow the same question through the curriculum

**Beginner.** Follow one request from a model proposal to a tool result. Show where you would check the arguments before the tool runs. The bootcamp video’s tool-use chapter makes a good companion to the timetable window. [Hugging Face Unit 1](https://huggingface.co/learn/agents-course/en/unit1/introduction) · [Full Stack Deep Learning lecture](https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/augmented-language-models/).

**Intermediate.** Reopen a passenger conversation after a shift change. Decide which facts belong to this single run and which facts must be looked up again, such as tomorrow’s timetable. [LangChain Academy’s state and memory modules](https://academy.langchain.com/courses/intro-to-langgraph).

**Advanced.** Give a dispatcher and two scouts the same request. Compare the number of reads and whether each design selects the intended pier. A second scout can check another source, but only Mari can tell either scout which dock she meant. [Berkeley’s agentic AI lectures](https://rdi.berkeley.edu/agentic-ai/f25).

**Expert.** Turn the three passenger cases into a release check. Keep separate counts for malformed calls, lookup failures and believable answers for the wrong entity. Monitor those counts after deployment. [Stanford’s production ML syllabus](https://stanford-cs329s.github.io/syllabus.html) · [Michi’s full study path](https://michi-koko-ai.github.io/miko-learning-town/school.html#roadmap).
