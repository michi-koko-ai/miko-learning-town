# The train that stayed at the mill

Michi has a basket big enough for one lunch. Koko wants two onigiri delivered to the café. The rice spirit draws a six-punch timetable. The train pulls away from the mill, crosses the arch, arrives at the café and then tries to load lunch from the mill. Where did the timetable go wrong? [Drive the Onigiri Lunch Line](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/onigiri.html%23platform).

## Start with one lunch

First deliver plum to Red Arch. Before loading, three facts must hold. Michi is at the mill, the plum box is on its counter, and the basket is empty. These are the action’s preconditions. Loading adds a fact, plum is in the basket. It removes two facts, plum is on the counter and the basket is empty. Riding changes Michi’s location and leaves the contents of the basket alone. Serving removes the carried box, frees the basket and marks the lunch delivered. A goal is a condition we want to make true. Here the goal is that plum was delivered. The guest’s stop determines where serving is allowed. [Poole and Mackworth’s worked delivery example](https://artint.info/3e/html/ArtInt3e.Ch6.S1.html) · [Edinburgh’s video introduction to planning](https://www.youtube.com/watch?v=yCZQ18SPP44).

## Punch the spirit’s timetable

The spirit uses delete relaxation. It keeps the useful effects of every action and ignores the facts the action should remove. After two rides it still believes Michi is at the mill as well as at the arch and the café. Its third move can load a box at the mill. The real harness reads the current location, finds the required fact missing and refuses to move the box. On the fourth punch the spirit can even load the other lunch because its basket still appears empty. Follow the two fact lists side by side. [Fikes and Nilsson’s STRIPS paper](https://ijcai.org/proceedings/1971/63) · [Basel course slides on finding relaxed plans](https://ai.dmi.unibas.ch/_files/teaching/hs24/po/slides/po-d03-handout.pdf).

## Deliver in ten punches

Both boxes are at the mill and both guests are at the café. Load one box, ride twice and serve it. Ride back twice, load the other box, ride twice and serve again. Six rides plus four handling actions make ten punches. There is no shorter real route on this track. Carrying one box at a time requires two outward journeys and one return. The spirit’s optimal relaxed length of six is a lower bound in this positive-precondition, unit-cost problem. It gives an optimistic estimate of the remaining work. Every executable plan still needs to pass the real preconditions. [Forward planning and search](https://artint.info/3e/html/ArtInt3e.Ch6.S2.html) · [Basel’s lecture on delete-relaxation heuristics](https://ai.dmi.unibas.ch/_files/teaching/fs24/ai/slides/ai-f04.pdf).

## Change the guest’s station

In the evening shift Michi has already loaded plum and reached Red Arch. Koko changes the plum guest’s pickup from Hillside Café to Red Arch. The old plan's next ride is still a legal move. Serving plum right here delivers it sooner. Keep the train’s position, its basket and the two executed punches. Search again from that state with the revised ticket, then pick up kelp at the arch and take it to the mill. This distinction matters for an assistant managing a pickup or appointment. A valid next action can become unnecessary after a customer changes their request.

## Put a planner inside the harness

A language model can translate a request into a proposed planning problem. The harness can check the station names, hand the problem to a planner and validate each proposed action against the latest facts. LLM+P studies this division of labor. A solver can find an optimal sequence for the encoded task even when the translation named the wrong guest. Compare Koko’s requested destination with the encoded goal and service rule before trusting a shortest plan. In this town the named requests are scripted, the action checker executes in the browser, and the local planner searches the actual rules. [Liu and colleagues’ LLM+P paper](https://arxiv.org/abs/2304.11477) · [Edinburgh’s open AI planning course](https://www.aiai.ed.ac.uk/project/plan/ooc/).

## Two six-move timetables

Try starting at the café with plum on its counter for the guest at the arch. Put kelp at the arch for the mill. Load plum, ride to the arch, serve, load kelp, ride to the mill and serve. Both shortest lengths now equal six. The spirit can still hand you a shortest timetable that rides twice before trying to load plum back at the café. In My Timetable, open the comparison beneath your receipt and find the exact failed punch. Then put both counters, both guests and Michi at the café. The four-step relaxed route shown by this planner also works under the real rules. A shortest length and an executable list of actions answer different questions.

## Take a trip home

In My Timetable, choose a starting station, two counters and two guests. Download the domain and problem below the game, then finish the route and download the trip receipt. Install `pyperplan==2.1` in a Python environment. Run `python onigiri.py onigiri-domain.pddl lunch-order.pddl --trip onigiri-trip.json`. The reader recomputes each state from the PDDL rules and the moves in your receipt. It also finds a shortest plan, which may serve the other lunch first. Run the same command without a receipt and add `--relaxed` to see a shortest plan in the spirit’s world. [Pyperplan implementation and instructions](https://github.com/aibasel/pyperplan) · [Download the trip reader](https://michi-koko-ai.github.io/miko-learning-town/examples/onigiri.py).
