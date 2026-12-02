# Two promises and one receipt

Koko has two coins for one festival mask. Two clerks tell her “reserved.” At Michi’s counter, one mask has left the shelf and receipt K17 is in the ledger. At the paper clerk’s counter both masks are still hanging up. Which shop can Koko collect from? [Play Awase Mask Counter](https://michi-koko-ai.github.io/miko-learning-town/awase.html#counter).

## Follow a real effect

At the bakery a model proposed a lookup, the harness ran it and a tool returned a price. Here the reservation tool changes the world. After a successful sale of a two-coin mask, look for one receipt, two coins charged and one fewer mask on the shelf. A transcript can help explain the outcome. Use the ledger to check the thing the guest asked the agent to do. The workshop uses isolated SQLite shops and scripted agents. [Build the first agent](https://michi-koko-ai.github.io/miko-learning-town/breakfast-order.html#blueprint) · [Anthropic’s engineering guide to agent evaluations](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) · [How τ-bench checks database state](https://arxiv.org/abs/2406.12045).

## Turn one ticket into a test

Give a clerk exactly two coins. A single affordable order should produce one booking. This tests a minimum capability. Now keep the purse, price and inventory fixed and change the ribbon from blue to red. This is an invariance test. Both guests should receive the same treatment. If the clerk refuses red, an affordable pair reveals the fault. An unaffordable pair hides it because both guests should be declined. [CheckList paper](https://aclanthology.org/2020.acl-main.442/) · [Authors’ ACL talk](https://slideslive.com/38929272).

Try the purse press. With one coin the guest should keep it. Add one coin, leave the price at two, and a booking should appear. For these particular tickets we expect a change in a known direction. Small meaningful edits can probe a boundary that aggregate accuracy conceals. Finally, replay ticket K17 after a lost reply. A reliable clerk looks up the earlier receipt. The echo clerk books twice and charges four coins. [Contrast sets paper](https://aclanthology.org/2020.findings-emnlp.117/) · [Run the SQLite workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/awase-mask-counter.py).

## A green test can hide two mistakes

Buy from the paper clerk with a blue ribbon, then buy from a fresh copy of the shop with a red ribbon. Both replies match. The two receipt counts match as well. The count in each shop is zero. To check the guest outcome, test whether each affordable order produced one receipt and reduced stock by one. Awase gives separate grades for the replies, the relation between receipt counts and the complete outcome. [CheckList’s behavioral test types](https://aclanthology.org/2020.acl-main.442/).

## Spend three lantern flames

At the masked booths, pick a rehearsal and see which clerks could have left the observed replies, charges and receipts. For the healthy clerk, an ordinary two-coin order rules out the purse and paper clerks. A ribbon swap with three coins rules out the ribbon clerk. Replaying K17 on an affordable order rules out the echo clerk. Rehearsing with a one-coin purse can spend a flame without eliminating anyone. A mask is earned when just one of the five workshop candidates fits the evidence.

The exercise contains 192 captured runs from 16 combinations of four deliberately authored faults, four test presses and three purse settings. The purse press always compares one against two coins, so its three captures are repeats of that same scenario. Five single-clerk identities appear in the festival mystery. [Browse the intermediate course](https://michi-koko-ai.github.io/miko-learning-town/pocket-map.html#intermediate).
