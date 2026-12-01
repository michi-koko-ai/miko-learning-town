# Letter 43 · Did the bakery actually reserve a bun?

Michi could write the word “reserved” before the bakery bell even rang. Koko wanted to know whether a bun would be waiting when she arrived. That difference is the first lesson in town. [Build your first agent](https://michi-koko-ai.github.io/miko-learning-town/school.html#first-agent)

## Follow the ticket

A model takes the request and its current context and proposes a next step. In the bakery it proposes reading the sesame tray. The harness checks the proposed tool and arguments, calls the tool, and feeds its observation back. The agent is the whole goal-seeking loop. A runtime keeps the work running over time and can preserve the state needed to resume. These responsibilities can share a process in a small program. [Hugging Face Agents Course](https://huggingface.co/learn/agents-course/en/unit1/introduction) · [Anthropic’s workflow and agent patterns](https://www.anthropic.com/research/building-effective-agents)

## Try both endings

With one bun, the reservation tool changes the bakery ledger and writes BUN-7. The worker disconnects before it delivers that observation to the model. Look up the original order and send its receipt back through the loop. With an empty tray the model can report sold out after the first stock observation. Both cases use the same tools and policy. Their different observations cause different actions. [Download the runnable Python bakery agent](https://michi-koko-ai.github.io/miko-learning-town/examples/bakery_agent.py)

## Choose the course for your next problem

For a helper that quotes old guidance, study retrieval, provenance and memory before giving it more tools. For a helper that double-books, study durable execution, reconciliation and evaluation. For a slow service that already answers correctly, study the serving queue and trace spans. Each unit names the problem, its prerequisites, an outside-town application and something you should be able to demonstrate. [Beginner-to-expert study path](https://michi-koko-ai.github.io/miko-learning-town/school.html#path)

Michi’s source shelf includes online courses from Hugging Face, Claude Academy, OpenAI Academy, Google and Kaggle, Berkeley and Stanford. It pairs them with research papers, author talks and engineering documentation. Play a focused case, inspect its evidence and use the source to understand where the classroom simplifications end. [Courses and original sources](https://michi-koko-ai.github.io/miko-learning-town/school.html#library)
