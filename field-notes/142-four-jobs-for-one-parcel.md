# Four jobs for one parcel

Koko asks a support desk to find parcel K17. Yesterday’s sheet puts it at Pier 2. Today’s scanner might report Locker 7, an empty record, or Koko’s signed pickup. Tap a role on Bakery Lane, try its job and change the register slip to see what your answer depends on. [Play the four jobs](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=parcel-desk).

## Who should decide the next move?

Give the model a goal, a scan and possible moves. A locker scan supports visiting the locker. An empty scan calls for a question. A signature from Koko on the matching parcel lets the case close. The game scripts these proposals so beginners can replay the exact same situation. At the Token Teahouse you can also train a small word predictor on actual example tickets. [Hugging Face on language models](https://huggingface.co/learn/agents-course/en/unit1/what-are-llms) · [Train the teahouse model](https://michi-koko-ai.github.io/miko-learning-town/teahouse.html#counter).

## Who does the work?

The harness checks which lookup can run. Try K71. The harness refuses it and the scanner gets zero calls. Try K17 and one call returns today’s record. Playing the tool’s job reveals a different mistake. A lookup of yesterday’s sheet really returns Pier 2, even after the parcel moves. A valid ticket and the right data source answer different questions. Follow an actual tool result back into an agent’s loop in the course and research examples. [Hugging Face Agents Course](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [ReAct paper and examples](https://react-lm.github.io/) · [Anthropic on workflows and agents](https://www.anthropic.com/research/building-effective-agents).

## What does the next clerk need?

Save only K17 and hand over the file. The night clerk knows which case to open and has no scan to act on. Pack K17 with the observation and try the handover again. Each slip has its own practice file in this browser. Change the slip and the other shift’s case stays in its own drawer. Earn the four job stamps to run the whole desk and trace its next move. The simulator executes the checks, reads and saves locally. [LangGraph on thread checkpoints](https://docs.langchain.com/oss/python/langgraph/persistence) · [See the executable teaching policy](https://github.com/michi-koko-ai/miko-learning-town/blob/main/dist/examples/parcel-desk.mjs).

## Take the next shift

Start with the model and the three outcomes on Bakery Lane. Build a tool-using café helper in the beginner district. At intermediate level, investigate a failed lookup. At advanced level, recover an interrupted reservation. At expert level, inspect final bookings across repeated runs before shipping a fix. Each study unit names the problem, what to read, which games to play and what you should be able to demonstrate. [Open the study path](https://michi-koko-ai.github.io/miko-learning-town/school.html#roadmap).
