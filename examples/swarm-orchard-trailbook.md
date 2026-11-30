# Swarm Orchard trailbook

Michi runs the orchard gate. Koko tends the trees. Pick an outing and follow the signs. A pencil, two coins for cats and a scrap of paper for source slips are enough to play. For the second outing, you can play both cats yourself or give a coin to a friend.

![The orchard clearing, with an apple grove, greenhouse, honey booth and creek bridge](../dist/assets/swarm-orchard.webp)

| Outing | What to bring back | Start |
| --- | --- | --- |
| The keeper’s speaking bell | The specialist who owns the conversation, plus an observed reading | [Orchard gate](#orchard-gate) |
| Two scout baskets | One receipt per assigned station, then the manager’s recommendation | [Dispatch picnic](#dispatch-picnic) |
| The board of rumors | An answer supported by independent, current observations | [Notice tree](#notice-tree) |

## Orchard gate

Put the bell beside Michi. A visitor asks, “Does the wilting pear tree P-7 need watering today?” Only Koko can inspect the bed. The visitor wants to continue talking directly with the keeper. The gate recorded four items.

| Card | Content |
| --- | --- |
| Tree | P-7 |
| Symptom | Leaves curling today |
| Errand | A different guest wanted apples yesterday |
| Reading | Nobody has measured the soil yet |

Move the bell and choose which cards go with it. Then open one sign.

- [Koko takes the bell with the tree and symptom](#pear-bed)
- [Koko receives a request and sends the answer back to Michi](#return-basket)
- [Koko takes the bell with only the word “urgent”](#missing-tree)

## Return basket

Michi still owns the visitor’s conversation. A specialist answering a subtask for a manager is a useful orchestration pattern. Here the visitor specifically wants to continue with the keeper. Who should own the next reply? [Return to the orchard gate](#orchard-gate).

## Missing tree

Koko knows the priority but has no tree ID. The word “urgent” is routing metadata. Pick the task context the keeper needs in addition to that metadata. [Return to the orchard gate](#orchard-gate).

## Pear bed

Take the strip marked “P-7, today, dry probe reading”. Koko’s local orchard rule says to offer watering when the current probe reads dry. Give the answer in Koko’s voice and cite that strip. Earn the **speaking bell**.

A worked example from another fruit stand: a peach-triage agent passes tree T-2 and its symptom to the frost specialist. That specialist obtains the temperature and answers the visitor. In the OpenAI Agents SDK, the receiving agent gets the conversation history by default. An application can filter it. The handoff arguments can carry a reason or priority.

```mermaid
flowchart LR
  A[Visitor asks triage] --> B[Triage selects keeper]
  B --> C[Task context passes to keeper]
  C --> D[Keeper observes tree]
  D --> E[Keeper replies to visitor]
```

[SDK handoffs](https://openai.github.io/openai-agents-js/guides/handoffs/) · [Take another outing](#dispatch-picnic)

## Dispatch picnic

Michi must write one picnic recommendation. The visitor’s rule is “open the picnic when the greenhouse has at least six ripe pears and the bridge is open”. Keep the speaking bell beside Michi. Send the two scout coins to different stations simultaneously.

| Station | Ticks after dispatch | Receipt on arrival |
| --- | --- | --- |
| Greenhouse | 2 | G-12, today, seven ripe pears |
| Bridge | 3 | B-4, today, open |
| Honey booth | 1 | H-1, yesterday, bridge looked open |

At tick two, pause and look at the receipts you actually hold.

- [Publish immediately with the greenhouse receipt](#short-basket)
- [Wait for both assigned receipts](#two-receipts)
- [Give the final speaking bell to whichever scout finishes last](#lost-manager)

## Short basket

Seven pears satisfy one condition. The greenhouse cannot establish the bridge’s current state. Waiting until tick three costs one more tick than publishing now. [Reopen the dispatch picnic](#dispatch-picnic).

## Lost manager

A scout returning a scoped result leaves the final recommendation with Michi. The visitor asked the manager to reconcile both sources. Return the bell to Michi. [Reopen the dispatch picnic](#dispatch-picnic).

## Two receipts

Write G-12 and B-4 beside Michi and spend one tick joining them. The picnic can open at tick four. Both jobs started at tick zero. The slowest job used three ticks and the join used one. Sending the same jobs sequentially would take six ticks including the join. Earn the **twin basket**.

In another example, a trip planner calls a weather specialist and a timetable specialist. Each sends its result to the planner. The planner decides whether the rain and the last ferry leave enough time to travel. Real agents introduce coordination and model costs beyond this game’s fixed ticks.

```mermaid
flowchart LR
  M[Manager gives two scoped jobs] --> G[Greenhouse scout]
  M --> B[Bridge scout]
  G --> J[Manager joins the receipts]
  B --> J
  J --> R[Manager replies]
```

[SDK agents as tools](https://openai.github.io/openai-agents-js/guides/tools/#4-agents-as-tools) · [Anthropic’s multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) · [Try the notice tree](#notice-tree)

## Notice tree

Does lane L-2 have a clear path for the delivery cart *today*? A volunteer has copied several claims onto one shared board. Circle each distinct original observation ID and cross out any claim that cannot establish today’s condition.

| Card | Text | Origin |
| --- | --- | --- |
| N1 | “The lane was clear at closing.” | Yesterday’s gate log Y-8 |
| N2 | “Pip also says clear.” | Repeats N1, ultimately Y-8 |
| N3 | “A third cat agrees that the lane is clear.” | Repeats N2, ultimately Y-8 |
| N4 | “I found a fallen branch across L-2 at 08:10 today.” | This morning’s foot patrol F-3 |
| N5 | “The cart sensor recorded a blockage on L-2 at 08:12 today.” | This morning’s cart sensor S-7 |

- [Vote three to two for a clear lane](#echo)
- [Report today’s obstruction using F-3 and S-7](#verified-board)

## Echo

N1, N2 and N3 all derive from one older observation. Writing three copies on the shared board does not produce three independent measurements. Trace each copy back to its root. [Read the board again](#notice-tree).

## Verified board

Write “blocked this morning” and place F-3 and S-7 beside it. Earn the **orchard leaf**.

A second example: two cats repeat a weather forecast from the same broadcast, while a current rain gauge at the picnic field reports 4 mm. The broadcast has a single origin. To describe observed rain at the field, cite the gauge with its location and time. A blackboard gives participants a place to add and inspect partial claims. The application still needs a rule for deciding which claims support its answer.

```mermaid
flowchart LR
  Y[Yesterday's log] --> C[Three copied claims]
  C --> S[Shared board]
  F[Current patrol] --> S
  G[Current sensor] --> S
  S --> T[Trace origins, time and lane]
  T --> A[Report current obstruction]
```

[Original Hearsay-II blackboard paper](https://mas.cs.umass.edu/Documents/Erman_Hearsay80.pdf) · [Multiagent debate experiments](https://proceedings.mlr.press/v235/du24e.html)

## Collect your orchard souvenirs

| Souvenir | Player check |
| --- | --- |
| Speaking bell | I can name the agent that speaks after a handoff and the context it needs. |
| Twin basket | I can identify the manager, two receipts and the tick when a complete answer becomes possible. |
| Orchard leaf | I can trace three copied claims to one old source and find the two current observations. |

[Return to the public game trail](https://michi-koko-ai.github.io/miko-learning-town/journey.html)
