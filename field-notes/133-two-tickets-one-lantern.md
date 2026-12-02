# Two tickets, one lantern

Michi brings a clue. Koko brings a second slip with the same order number and a signature. Would you send both cats to the ferry? Pick an action, stamp the number of cases still open, and compare the receipts. [Play Twin Postmarks](https://michi-koko-ai.github.io/miko-learning-town/journey.html#passport/register).

## Beginner · Who decides the next move?

Give an agent a goal, tools it can use, and a condition for stopping. At the bakery the goal is to return Koko’s missing lunchbox. A language model proposes checking ticket K17. The harness checks the ticket and calls the register tool. The runtime runs these steps and records the result. “Try the ferry” leaves one case open. Koko’s signature for the matching box closes it. Try the same loop on a customer asking where a parcel went. Which tool could give the model fresh evidence? [Hugging Face Agents Course, Unit 1](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [ReAct research project](https://react-lm.github.io/) · [UC Berkeley agent lectures](https://llmagents-learning.org/f24).

## Intermediate · Who should remember this?

Michi hears “Pier 2 for this order only.” A checkpoint in the order’s thread can carry that fact to the next turn. Now Koko says “Remember Pier 2 as my usual pier for all my orders.” The town keeps this preference under her user ID. Her other two orders consult that store and have no local override, so both pick up the new preference. The decision belongs to the application. A database will preserve either choice, including an overly broad one. [Play Michi’s two pockets](https://michi-koko-ai.github.io/miko-learning-town/journey.html#passport/pocket) · [LangChain’s guide to agent memory](https://docs.langchain.com/oss/python/concepts/memory).

## Advanced · What does a lost reply mean?

A booking service can reserve the lantern before its reply reaches the agent. In the town shop, sending the original parameters and key L7 again returns receipt lantern-1. The ledger still holds one reservation. Koko’s separately authorized second order needs its own key. That creates lantern-2. The browser runs a small keyed ledger so you can try a wrong stamp and see its consequence. In a real integration, check the provider’s supported operations, key lifetime and rules for changed parameters. [Play the lantern shift](https://michi-koko-ai.github.io/miko-learning-town/journey.html#passport/receipt) · [Stripe’s idempotency contract](https://docs.stripe.com/api/idempotent_requests).

## Expert · What should stay the same?

An invariance test changes an input while specifying a property that should stay the same. Our agent test changes a guest’s display name and checks how many bookings appear in each fresh ledger. The first candidate retries under a fresh key for Sora, creating two rows. The repair reuses her original key. The expected count is one per run. Testing a changed name is one narrow check. What would you expect to change if the guest authorized a second order instead? [Play the ink fox’s inspection](https://michi-koko-ai.github.io/miko-learning-town/journey.html#passport/ink) · [CheckList paper and authors’ ACL talk](https://aclanthology.org/2020.acl-main.442/) · [Anthropic on grading agent outcomes](https://www.anthropic.com/research/demystifying-evals-for-ai-agents).

## Can both ledgers agree and both be wrong?

Ring the test bell in the ink fox’s workshop after collecting its seal. Suppose both replies disappear and both retries use new keys. Yuki has two lanterns and Sora has two. The name-change check passes because 2 equals 2. The one-per-guest check fails because each guest asked for one. Reuse the original key and try it again. Both ledgers now contain one reservation. The downloadable experiment runs all eight combinations of reply loss and retry policy with a fresh ledger for each guest. Save the file and run `node twin-postmarks.js`. [Download the same JavaScript the game runs](https://michi-koko-ai.github.io/miko-learning-town/twin-postmarks.js).

## Why send a second ticket?

Andrew Butler tested whether recalling material helped people answer new questions later. That work informed our decision to ask players to make a fresh prediction when a fact changes. A pair awards an illustrated seal for completing the two tickets. Scheduled daily mail records first attempts and corrections separately. Players can practice a pair again without moving a daily due date. [Butler’s experiment](https://doi.org/10.1037/a0019902) · [Follow the town curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#roadmap).
