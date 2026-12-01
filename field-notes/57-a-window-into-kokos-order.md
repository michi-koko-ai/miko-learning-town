# Letter 57 · A window into Koko’s order

Koko asks for one sesame bun. The old menu says two. Before the first move at the bakery, Michi gives the apprentice a question to carry through the game. Which part can suggest checking the tray, and which part can actually tell us what is on it? [Play the breakfast order](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=breakfast)

## Look through the counter

A model reads Koko’s goal and proposes checking stock. The harness validates the proposed tool and its arguments. The tool reads the tray. Its result joins the observations available to the model on the next turn. At each move the builder’s view opens the corresponding lines from the downloadable Python program. [Hugging Face lesson on the agent loop](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure)

## Try the other morning

On market morning the tray holds one bun. The helper requests a hold and the shop records BUN-7. On festival morning the tray is empty. With the same goal and a different observation, the helper can answer that the buns have sold out. The example uses a scripted policy so a learner can check each decision. When a task always follows known steps, a fixed workflow can be a simpler design. [Anthropic’s guide to workflows and agents](https://www.anthropic.com/research/building-effective-agents)

## Find the receipt again

On market morning the shop commits the hold just before the worker loses the reply. The runtime restores the order. The shop recognizes its original ID and returns BUN-7. A customer support assistant can use the same idea to recover a ticket booking after a dropped connection. In the Python download, try the available case with a database file and the pause option, then repeat it with the same file. [AWS Builders’ Library on retrying with a caller-provided identifier](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) · [Download the bakery helper](https://michi-koko-ai.github.io/miko-learning-town/examples/bakery_agent.py)
