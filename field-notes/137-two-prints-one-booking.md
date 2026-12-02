# Two prints, one booking

Michi holds a gold rehearsal ticket against an indigo festival print. She sees the same number on both, PL-11. Koko’s clerk remembered that Plum used the bell seal to reserve a seat. What does getting the indigo ticket right tell us about the next customer? Lift a ticket to the lantern, race three clerks and decide which bookings belong in an exam. [Enter Suriban Print Shop](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/suriban.html%23shop).

## A print has more than one identity

The ink, the booking and the shop identify three different things. PL-11 was printed twice. PL-21 is a different booking at the same shop. FU-31 is a new booking at Fuji, a shop missing from rehearsal. The distinction matters whenever two records came from the same event. A customer’s email and its forwarded copy can leak one support case across the training and test sets even when their text differs. Lee and colleagues measured train–test overlap in language-model corpora. The town uses known booking identities to make one source of overlap visible. [Read the ACL paper](https://aclanthology.org/2022.acl-long.577/) · [Watch the conference presentation](https://underline.io/lecture/49714-deduplicating-training-data-makes-language-models-better).

## Three clerks, the same four tickets

Before ringing the bell, predict how many of the four tickets the named clerk can finish. The ticket file memorizes the seal for each demonstrated booking. It finishes all four copied tickets and none of the fresh ones. The shop handbook learns where each known shop keeps its lookup and reservation seals. It finishes all four fresh Plum and Kiri tickets, then defers on all four Ume and Fuji tickets. The sign reader inspects the current controls. It finishes all four new-shop tickets while their labels match its request vocabulary. Cover those labels after earning the seal, and it defers four times. These clerks are small executable policies. The outcomes are measurements from this simulated counter.

For example, the Fuji guest asks for a reservation and the live control names the moon seal. Pressing it changes the booking count from zero to one. Each clerk gets a fresh ledger for each order. Reading a seat count or deferring leaves the reservation undone. Open that ticket under the scoreboard and work it yourself. The fish seal records a lookup and leaves the reservation undone. Try the moon seal on a fresh ledger to book the seat. [Download the policies and ledger](https://michi-koko-ai.github.io/miko-learning-town/examples/suriban.mjs).

## What counts as new in production?

Mind2Web’s authors distinguish tasks on familiar websites, websites absent in training, and domains absent in training. A merchant’s new order and a completely new merchant answer different deployment questions. Both can be fair examinations. At the print shop, first pack four new bookings from the two rehearsed counters. Then build an exam covering two entirely unseen shops. All festival slips are original teaching examples. The game models two shops transferring within the same business domain. [Mind2Web research project](https://osu-nlp-group.github.io/Mind2Web/) · [Authors’ split definitions](https://github.com/OSU-NLP-Group/Mind2Web).

## Rotate the exam trays

Four shops issue four bookings apiece, each in two impressions. There are 16 underlying bookings and 32 printed rows. Each of the four folds fits new clerks on 24 rows, then tests them on its eight remaining rows. Every print takes exactly one turn in the test tray.

1. Split the prints individually. Every test row has its twin in training. The ticket file finishes 32 of 32.
2. Keep both impressions of an order together. The ticket file finishes zero. The shop handbook still finishes 32 because the same shops and request types appear on other training bookings.
3. Keep each shop together. The shop handbook finishes zero. The sign reader finishes 32 while the action labels are readable.

The denominators count printed rows. Two impressions of one booking do not supply two independent customers. The 32 rows illustrate how grouping changes the experiment at the same training-set size. They do not estimate performance on real merchants. In the Inria course, follow where fitting happens within each fold. Then download the shop’s JavaScript and run `node suriban.mjs --folds` to inspect every fold. [Inria course on cross-validation](https://inria.github.io/scikit-learn-mooc/python_scripts/02_numerical_pipeline_cross_validation.html) · [scikit-learn grouped cross-validation guide](https://scikit-learn.org/stable/modules/cross_validation.html#cross-validation-iterators-for-grouped-data) · [Town evaluation curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-07).
