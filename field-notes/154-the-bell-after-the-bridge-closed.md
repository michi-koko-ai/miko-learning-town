# The bell after the bridge closed

Michi has a basket of dumplings and an open bridge permit. Carrying the basket takes two bells. Before the second bell, Koko closes the bridge. Who reads the sign again? At Komorebi Crossing, place Koko at your predicted destination, ring the bell and follow the path the harness actually chose. [Walk to Komorebi Crossing](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/komorebi.html%23lodge).

## Build a controller around an action

The model proposes a delivery goal in our scripted example. The harness offers two tools that can move the order. The runtime ticks a behavior tree. A sequence tries its children in order until one is running or fails. A selector tries children in priority order until one is running or succeeds. In the bridge sequence the first child reads the permit. The second starts or finishes a delivery. The ferry is the selector’s fallback. Play one bell with the tree diagram open and point to the leaf that actually bought a ticket. [Colledanchise and Ögren’s introductory book](https://arxiv.org/abs/1709.00084) · [Ögren’s video lectures at KTH](https://www.kth.se/profile/petter/page/video-lectures-on-behavior-trees).

## Read a changing condition

Order D12 sees OPEN, then CLOSED. With a memoryless sequence, bell one reads OPEN and begins Carry. Bell two reads CLOSED, interrupts Carry and returns FAILURE. The order stays at the stall. With sequence memory enabled, bell two resumes Carry. Carry completes and the root reports SUCCESS even though Koko has closed the bridge. Our leaf deliberately leaves the permit check to its parent so you can see the difference. A real service with a strict validity requirement can also check the permit where it commits the delivery. A success status is only as informative as the condition the programmer checked. [py_trees sequence and selector documentation](https://py-trees.readthedocs.io/en/devel/composites.html).

## Switch routes and inspect the receipt

Order F23 sees CLOSED, OPEN, OPEN. Both selector settings initially start the ferry and pay once. A selector that remembers its running route stays on the ferry and finishes on bell two. A selector that reconsiders priority starts the newly available bridge route, interrupts the ferry, and finishes on bell three. In the latter trace, the ferry leaf becomes INVALID. The fare stays on Koko’s counter. Our tool issues its charge when boarding starts. It has no refund operation. The exercise separates a leaf’s lifecycle from the fate of an external effect. [py_trees behavior lifecycle](https://py-trees.readthedocs.io/en/devel/behaviours.html) · [Library demonstrations](https://py-trees.readthedocs.io/en/devel/demos.html).

## Five bells for the leaf spirit

The M41 relay sets a specific priority: use the bridge on every open bell and the ferry when closed. The signal strip reads CLOSED, OPEN, CLOSED, OPEN, OPEN. A fresh check at both composites catches both changes. When the ferry restarts on bell three, the counter reuses M41’s first ticket. The bridge finishes on bell five with one fare on the ledger. Charging each new boarding issues a second ticket. On the fresh M52 order the bridge closes after departure and stays closed. The ferry buys its own first ticket and completes that order. A bookmark can still be desirable when a started route should finish even after a faster option appears. Order F23 lets you see that choice.

## How would a model participate?

A behavior tree can be written by a developer, proposed by a model, or assembled from a constrained set of actions. LLM-BT studies using language models and behavior trees for adaptive tasks. Code-BT investigates generating tree programs from tasks. The crossing offers a fixed set of controls and known action leaves so the resulting policy can be inspected and executed exactly. A model-proposed tree would still need to be checked against available actions, observed conditions and task requirements. Try generating a candidate on paper, then test it on a held-out signal strip in the bell tower. [LLM-BT paper](https://arxiv.org/abs/2404.05134) · [Code-BT at IJCAI](https://www.ijcai.org/proceedings/2025/980).

## Replay your order in the library

Deal a custom signal strip in the bell tower. Download your route card and the Python runner. With py_trees 2.6.0 installed, run `python komorebi.py --replay komorebi-route.json`. The Python program builds actual library composites. The browser model also runs in Node with `node komorebi.mjs --replay komorebi-route.json`. Both read the order and switch settings and recompute the trace. The release comparison exercised both tree shapes, all eight switch combinations and every one-to-eight-bell signal strip, a total of 8,160 route cards. This compares the two classroom controllers on their supported inputs. Evaluating a model’s ability to generate trees requires a separate set of tasks and judgments. [Python runner](https://michi-koko-ai.github.io/miko-learning-town/examples/komorebi.py) · [Browser model for Node](https://michi-koko-ai.github.io/miko-learning-town/examples/komorebi.mjs) · [Pinned library release](https://pypi.org/project/py-trees/2.6.0/).
