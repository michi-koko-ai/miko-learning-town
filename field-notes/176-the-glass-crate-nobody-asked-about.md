# The glass crate nobody asked about

Michi is teaching the dispatcher that sends crates either to an ordinary crew or to a specialist with a padded table. The harbor master has time for three new labels. Asking about the next three crates in line gives Michi three answers, but all five of her clock rules already agreed about those crates. At the sorting house, you get to spend the same stamps differently. [Enter Komon Sorting House](https://michi-koko-ai.github.io/miko-learning-town/komon.html#house).

## Start with one decision

Plum is an ordinary crate with two minutes left. Try sending it to the regular crew. The packing check fails and the runtime records an exception. Try the specialist and collect the delivery receipt. Now send Pear, an ordinary fourteen-minute crate, to the specialist. It arrives, but it used a scarce table unnecessarily. An agent can complete a task while making a poor routing decision. The shift report counts both.

## Spend a stamp on disagreement

Consider five candidate cutoffs. A rule of 8 means “send an ordinary crate to the specialist if fewer than eight minutes remain.” The values considered are 4, 6, 8, 10 and 12. For Aki’s eight-minute ordinary crate, the first three vote regular and the last two vote specialist. The master labels it specialist. That leaves 10 and 12. Ask about Momo at ten minutes. The answer is regular, so the remaining cutoff is 10.

This is pool-based active learning. The learner chooses which available examples a teacher should label. The original query-by-committee paper studies choosing queries where candidate learners disagree. The game enumerates its small rule family exactly. It ranks a split by the smaller vote count and resolves equally good choices in rack order. [Query by committee](https://collaborate.princeton.edu/en/publications/query-by-committee/) · [Burr Settles’ active-learning survey](https://burrsettles.com/pub/settles.activelearning.pdf) · [CMU lecture and slides, April 19](https://www.cs.cmu.edu/~tom/10701_sp11/lectures.shtml).

## Listen when every candidate is wrong

Ori has fourteen minutes and carries glass. All five clock rules would send Ori to regular packing. The master says specialist. With Aki, Momo and Ori on the shelf, the clock-only candidate set is empty. The harness sends unresolved shipments for review. Turn on the glass feature and refit from the very same three purchased labels. One rule survives. Call the specialist below ten minutes or whenever the crate carries glass.

A support team might face the same problem when all its routing candidates read ticket urgency but overlook the customer’s request for a specialist. A unanimous vote is useful evidence about agreement within the candidate set. Which details the model is allowed to inspect still matters.

## Test the next shift

The exam contains an ordinary and a glass crate at each whole minute from 3 through 14. The labels on training tickets stay separate from the 24 exam orders. With the clock-only view, three arrival-order stamps get 15 of the 24 routes right. Asking only where cutoffs disagree gets 19. The glass-aware book made from Aki, Momo and Ori gets all 24. Some exam features recur in practice. These are new orders in this authored world, with a controlled mix of cargo. A different port could have different rules and a different mix.

Open an individual receipt to see the votes, harness dispatch, packing result and saved outcome. Comparing receipts reveals unnecessary specialist calls and cases held for a person. Kossen and colleagues study using label budgets for evaluation and account for how the choice of test cases affects an estimate. The town instead scores every order in its fixed exam. For an industry example of selecting data to label, United Airlines and the Amazon ML Solutions Lab describe a document recognition workflow. [Active Testing](https://proceedings.mlr.press/v139/kossen21a.html) · [United Airlines and AWS engineering account](https://aws.amazon.com/blogs/machine-learning/how-united-airlines-built-a-cost-efficient-optical-character-recognition-active-learning-pipeline/).

## Predict a change in traffic

Keep the plain ten-minute rule from Aki and Momo. On an ordinary-heavy morning, each departure time has one glass crate and three ordinary ones. On lantern night their proportions reverse. In both markets there are 48 crates and the same departure times. At each of the five times from 10 through 14, the clock-only router incorrectly sends every glass crate to the regular crew. The morning loses five correct routes and scores 43. The night loses fifteen and scores 33. The trained router stayed fixed while its workload changed. The 24-ticket practice shift can be replayed, so its revealed answers are available to a learner planning another training run.

## Face the Copper Heron

The heron works in a separate rule-identification game. For every question it keeps an answer consistent with previous replies that makes the remaining puzzle hardest. If both answers are equally hard, it prefers the larger remaining group. The seven printed crates split ten possible rules into eight distinct answer patterns. A cutoff of 4 and a cutoff of 6 produce the same answers on this rack when both share the same glass setting.

Make a four-minute **ordinary** crate. Under cutoff 4 the regular crew takes it. Under cutoff 6 the specialist takes it. The augmented rack distinguishes all ten rules. Three yes-or-no replies have only eight possible answer sequences. Four questions are necessary in the worst case, and the town’s finite search finds a four-question adaptive strategy. Ask Michi for a hint to see the next choice for the group that is still standing. Name the surviving rule to win a copper feather. Open the ten-mask audit to follow the questions for each fixed rule. The printed boundary ticket makes a four-question guarantee possible even on paths where you never have to ask about that ticket.

Download your receipt and router. Running `node komon-dispatch.mjs komon-shift.json` fits the recorded labels and recomputes all 24 dispatches, including tool outcomes. [Download the standalone router](https://michi-koko-ai.github.io/miko-learning-town/examples/komon-dispatch.mjs).
