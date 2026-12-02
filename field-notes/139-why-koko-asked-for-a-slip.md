# Why Koko asked for a slip

“Where is my lunchbox?” Koko asks. Yesterday Michi saw it at the bakery. One clerk repeats yesterday’s location. Another clerk opens the register and checks what has happened since. Take the register seat and choose how to handle Koko’s request. [Play one agent turn](https://michi-koko-ai.github.io/miko-learning-town/first-turn.html#register).

## What an agent is for

An agent can pursue a goal across several actions when the next useful move depends on what it discovers. Koko could ask a language model to turn a known place and time into a picnic invitation in one reply. A shop could also use a fixed workflow to print a label for each paid order. Searching for the missing box gives the program a different decision. A ferry address, a blank field and a signed return call for different next moves. A fixed program could implement these three classroom branches too. The exercise illustrates the decision a model can make in a larger agent. [Anthropic’s worked examples of workflows and agents](https://www.anthropic.com/engineering/building-effective-agents).

## One turn at the register

1. Give the agent a goal and a stopping condition. Koko wants her own plum box back. A matching tag and a confirmed return can close the case.
2. Ask a model to propose a next action. It can produce a request to read ticket K17.
3. Pass the proposal to a harness. Its code checks Koko’s ticket and calls the allowed register function. Try K71 to see the check reject another guest’s ticket.
4. Read the tool’s reply. The ferry keeper has the box, but there is no return signature.
5. Save the ticket and the observation in the runtime. Reload the page. The next turn can still use the same evidence.
6. Decide what to do next. Follow the ferry lead. When a later slip carries Koko’s signature for the matching tag, close the case. A blank keeper field leaves a question for the bakery clerk.

Here the runtime hosts the whole loop. Its highlighted save step shows when evidence becomes available to the next turn. Implementations often package the harness and runtime together. The game uses scripted model proposals, a local register function and browser storage. [Hugging Face lesson on the agent loop](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [Hugging Face course introduction and Q&A](https://www.youtube.com/watch?v=iLVyYDbdSmM) · [ReAct paper and examples](https://react-lm.github.io/).

## Take the same case through town

1. Beginner · A fresh clue. Assemble the model, harness, tool and runtime. Show that a different tool reply changes the next action. [Build the lunchbox agent](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=workbench).
2. Intermediate · A second shift. Koko returns after lunch. Decide which event belongs to this case and what the next clerk needs to resume. [Context and memory course](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-05) · [Google and Kaggle’s agents intensive](https://www.kaggle.com/learn-guide/5-day-agents).
3. Advanced · Two helpers. Michi checks the ferry and Koko checks the mill. Show why quiet desks can still have work between them. [Play Yoru Bell Quay](https://michi-koko-ai.github.io/miko-learning-town/yoru.html#quay) · [Microsoft Learn’s orchestration patterns](https://learn.microsoft.com/en-us/training/modules/agent-orchestration-patterns/).
4. Expert · A release decision. Try the proposed change on held-out requests. Examine how often it helps, where it fails and what the runs cost. [Expert course on search, optimization and learning](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-13).
