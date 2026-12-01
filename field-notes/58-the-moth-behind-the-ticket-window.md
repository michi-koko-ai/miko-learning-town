# Letter 58 · The moth behind the ticket window

Koko signed for one cushion at the Firefly show. The helper sends her request, then the Echo Moth lands on the bell. No reply comes back. Michi lifts the ledger flap. On one night a slip is already there. On the other the page is blank. [Play Starlit Ticket Theatre](https://michi-koko-ai.github.io/miko-learning-town/starlit.html#booth)

## Read the signature

A second cushion appears on a model proposal. The guest’s name still matches her signature. Her signed quantity is one. At the builder’s bench you decide which arguments the harness checks before it calls the booking tool. Try the guest-only seal and inspect the resulting seats. The OpenAI Agents SDK shows how an application can pause a tool call, examine its details, and supply an approval or rejection. The theatre implements its own small approval gate. [OpenAI Agents SDK approval guide](https://openai.github.io/openai-agents-python/human_in_the_loop/)

## Carry the same request across the curtain

A distinct booking receives a distinct request ID, even if Koko asks for an identical seat later. A repeat delivery of the original booking carries the original ID. The shop stores that key with the guest, show and quantity. When all agree, the shop can return its earlier slip. When the same key arrives with different arguments, the shop reports a conflict. [AWS on idempotent APIs and changed intent](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)

## Count what the booth booked

The seat row serves as the receipt. SQLite checks the existing key and the remaining capacity inside a write transaction. The theatre runs seven fixed shifts and compares their final seat rows, replies, and supporting receipts to separate expectations. A confident confirmation from an empty hand fails the evidence check. This exercise takes its outcome-based scoring idea from τ-bench. Its festival cases are original. [SQLite transaction documentation](https://www.sqlite.org/lang_transaction.html) · [τ-bench paper](https://arxiv.org/abs/2406.12045)

## Take a night shift home

Download your fitted helper and run it with Node 24 or newer. Give it a database file and take one step per process. You can close the first worker after the lost reply and open the same file in a fresh process. Its final row shows what happened to Koko’s cushion. [Intermediate curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#tier/1)
