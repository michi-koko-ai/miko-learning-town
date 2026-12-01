# Letter 53 · What counts as breakfast?

“Could you hold a sesame bun for me?” asks Koko. Yesterday’s menu lists two. Writing a cheerful reply would be easy. The harder question is what Koko could show the baker when she comes to collect it. [Play the first breakfast order](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=breakfast)

## One order on two mornings

On market morning, let the model propose a stock check. The harness checks its arguments and calls the stock tool. There is one bun. Feed that observation back and the model proposes a hold. On festival morning, the very same request reaches an empty tray. The agent can stop after the stock check. Look at the two trails to find the first place they differ. The model in this lesson follows a small script so you can replay both outcomes. [Hugging Face lesson on the action and observation cycle](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure)

## The reply that went missing

Michi sets a bun aside and writes receipt BUN-7. The worker stops before the reply reaches Koko. The runtime keeps the original order ID. Resume that order and the harness can bring its receipt back into the conversation. Look at the tray and the ledger to check how many buns moved. [Run the bakery agent in Python](https://michi-koko-ai.github.io/miko-learning-town/examples/bakery_agent.py)

## Take the idea to the ferry

An empty seat on a map tells Fig that she might get a ticket. A booking in Fig’s name tells her she has one. This is one use for an agent loop: check a changing situation, choose a next action, then verify the outcome that matters to the guest. For a fixed task such as posting a timetable at nine, the school invites you to try a scheduled workflow. [Build the full bakery agent](https://michi-koko-ai.github.io/miko-learning-town/school.html#first-agent) · [Anthropic on workflows and agents](https://www.anthropic.com/research/building-effective-agents)
