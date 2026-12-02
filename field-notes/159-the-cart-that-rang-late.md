# The cart that rang late

The bridge timetable hangs in the signal box. Michi starts pulling her lantern cart into the bay at bell one. The cart catches on a plank. At bell four, Koko finishes reading her manifest. She rings to cross. Should the spirit lift her gate? [Take the signal box shift](https://michi-koko-ai.github.io/miko-learning-town/night-watch.html#shift).

## Which part of an agent owns this problem?

Imagine two coding agents sharing the team’s only integration-test machine. A model proposes running a test. A tool starts the job. The harness checks which tool the agent may call. The runtime tracks work in progress, receives completion events and decides what can run next. The second agent can read its ticket while the first is testing. It needs the machine’s release before starting its own test. In this game the cats already have a plan. You operate the runtime that executes it.

## Four bells to watch

At bell zero, Michi heads for the bridge and Koko starts reading. At bell one, Michi reaches the bridge and starts the cart toward the bay. At bell four, Koko has the manifest, but the cart still occupies the bridge. Opening on either “manifest read” or “cart started” would admit Koko too early. At bell seven the cart reaches the bay. Now Koko has both facts she needs. The return trip uses a second wire from Koko arriving at amber to Michi coming back. They finish at bell eleven.

## What the arrows mean

An arrow joins a finished action to a job that needs its result. Actions for one cat have an order. Two cats using the same bridge also need arrows between their actions. Hönig and colleagues call these within-robot and between-robot dependencies. Their executor can queue successive commands for one robot and awaits completion on cross-robot dependencies. Our smaller dispatcher waits for completion on every arrow. It retains the source tile and reserves the destination throughout each move. This changes the movement rules from the cavern’s original bell-by-bell planning puzzle. [Read section IV of the warehouse execution paper](https://whoenig.github.io/publications/2019_RA-L_Hoenig.pdf) · [Explore timing uncertainty in CMU’s WinkTPG research talk abstract](https://www.ri.cmu.edu/event/winktpg-an-execution-framework-for-multi-agent-path-finding-using-temporal-reasoning/).

## An extra wire has a cost

Add a group bell that waits for Michi’s first move and Koko’s reading before starting the cart. Michi now waits until bell four, and the shift finishes at fourteen. Shorten the reading to one bell. Both policies start the cart at one and finish together. Try eight bells of reading with a one-bell cart. Can a missing bridge-release wire escape detection in one test? Compare that result with the stuck-cart example before trusting the wiring.

## Run two real implementations of the idea

Download your dispatch log and the Python checker from the signal box. Its dispatcher calls the standard library’s `TopologicalSorter.get_ready()` to find jobs whose prerequisites have finished and `done()` when an arrival is observed. The checker separately tracks occupied tiles. Try changing a logged arrival time and checking it again. [Python graphlib documentation](https://docs.python.org/3/library/graphlib.html).

To study a different runtime, work through Simple Graph and Parallelization in LangChain Academy. Draw two independent branches and show where their results join. In a LangGraph Pregel step, selected actors run in parallel. Their writes become visible to other actors in the next step. Our extra group bell illustrates a synchronization boundary in one part of this itinerary. The game simulates this comparison locally. [LangChain Academy course and video lessons](https://academy.langchain.com/courses/intro-to-langgraph) · [Pregel runtime phases](https://docs.langchain.com/oss/python/langgraph/pregel) · [Nuno Campos on designing an agent runtime](https://www.langchain.com/blog/building-langgraph).

## Start at the bakery or take the next shift

If “agent” is new, first help Koko buy breakfast. Draw who proposes the stock lookup, who checks it, who performs it and who saves the resulting case. Then use the pocket curriculum to travel from one tool-using agent to teams, durable execution and expert experiments. [Play Koko’s first lesson](https://michi-koko-ai.github.io/miko-learning-town/breakfast-order.html?study=route-01#counter) · [Open the pocket curriculum](https://michi-koko-ai.github.io/miko-learning-town/pocket-map.html).
