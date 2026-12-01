# The wish that got two stars

“No, thank you,” said Koko. The ink imp bowed. Behind him, two wet stars hung from the bamboo. Michi opened the paper shop’s ledger. The first stamp had already dried before Koko raised her paddle. [Play the Tanabata Wish Workshop](https://michi-koko-ai.github.io/miko-learning-town/tanabata.html#tree).

## Where did the second stamp come from?

The apprentice put a shop write before a LangGraph interrupt. Its first worker wrote S-1 and paused. Another process reopened the saved thread with Koko’s decline. The node began again, wrote S-2, and then received the decline. Putting the write after the interrupt and inside the approved branch changed the ledger to zero stamps on decline and one on approval. Code before an interrupt can execute again. A payment or booking system needs to account for that behavior. [LangGraph interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts) · [LangChain Academy, Module 3](https://academy.langchain.com/courses/intro-to-langgraph) · [Watch the LangChain team’s demonstration](https://www.youtube.com/watch?v=6t7YJcEFUIY).

## What was inside the purple envelope?

The OpenAI Agents SDK clerk called stamp_star for Koko. Marking the tool as requiring approval produced a pending item for call-7. The shop ledger was empty. Michi serialized the run state. A fresh process reopened it and applied a decision to that specific item. Approval invoked the tool and produced S-1. Rejection returned the guest’s decline and left the shop empty. A local scripted model makes both cases repeatable. [OpenAI Agents SDK approval guide](https://openai.github.io/openai-agents-python/human_in_the_loop/).

## What if the fox kept a copy?

The fox deliberately reopened the original pending state twice and granted approval both times. The plain shop made S-1 and S-2. With a stable key for the same wish, both workers reached the tool but both received S-1. The shop checks the guest and reuses the first committed receipt inside a database transaction. A different logical wish needs its own key. In a ticket service, carry the booking identity across retries, and refuse a reused key whose booking details changed. [Amazon Builders’ Library on idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).

## The midnight ferry

After the fox, take the idea to the ferry ticket desk. The shop starts with one paid seat. Retry Michi’s lost reply with the original key to recover F-1. When she deliberately buys another seat, issue a new key even though the passenger and destination match. If a redelivered envelope changes both the guest and destination under the old key, the shop refuses it. These three booking exercises run in a real browser-local IndexedDB transaction for each attempt. Earn a Moon Ferry Pass by handling all three.

## Try it at your own counter

The browser replays eight measured cases. The Python download opens separate worker processes, writes actual shop rows to SQLite and queries the ledger independently after every phase. It prints the complete record so you can compare it with the town’s copy. [Download the Python workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/tanabata_workshop.py) · [Read the recorded receipts](https://michi-koko-ai.github.io/miko-learning-town/examples/tanabata-receipts.json) · [Continue the runtime course](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-10).
