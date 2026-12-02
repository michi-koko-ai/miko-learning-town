# The lanterns that met in the middle

Michi starts under the amber lantern at A. Koko starts under the plum lantern at C. Each cat needs the other gate. Both can draw a two-step route through B. Ring the first bell and both routes ask for the same plank. Which cat should change its plan, and for how long? [Enter Yomichi Lantern Cavern](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/yomichi.html%23cavern).

## Read the bridge as a graph

A joins B and B joins C. A side bay D also joins B. One bell lets a cat traverse one edge or wait. A tile holds one cat, and a plank cannot carry two cats in opposite directions on the same bell. A cat may follow into a tile the other just vacated. A cat that checks in stays at its goal. These are choices about the world. A different movement rule can change the answer even on the same drawing. Stern and colleagues distinguish these variants and the objectives used to compare solutions. [Multi-Agent Pathfinding definitions and benchmarks](https://arxiv.org/abs/1906.08291).

## Two different mistakes

From A and C, ask both cats to move to B. The tile conflict occurs at bell one. Instead move Michi to B while Koko waits at C. Now try sending Michi from B to C while Koko goes from C to B. They would finish on different tiles but meet head-on along the connecting plank. The runtime checks the pair before moving either sprite. An unsuccessful bell leaves both positions intact.

## The passing bay earns its lantern

One valid timetable lists Michi first in every pair. Start at A and C. On bell one move to B and C. On bell two move to D and B. On bell three move to B and A. On bell four move to C and A. Koko arrives at bell three and Michi at bell four. The completion time of the group is four. The sum of the individual arrival times is seven. Following into the tile another cat leaves is essential to this example.

## Two approaches to the same job

Prioritized planning fixes the first cat’s route and reserves its future tiles and directed moves for the other cat to avoid. On the lookout floor, giving Michi priority works. Giving Koko her shortest path first leaves her parked on the bridge. On the mirror floor, either shortest route fixed first prevents the other cat from crossing. A jointly feasible plan still exists. Silver’s Cooperative A* searches through space and time with a reservation table. The cavern uses unit-cost breadth-first search on the same kind of time-indexed board. [David Silver’s Cooperative Pathfinding paper](https://ocs.aaai.org/Papers/AIIDE/2005/AIIDE05-020.pdf).

Conflict-based search begins with individual routes. When both cats occupy B at bell one, one child forbids Michi from occupying B at that bell. Its sibling forbids Koko instead. Each child replans only the newly constrained cat. A swap requires two different directed-edge constraints. Among waiting candidates, search expands the schedule with the smallest sum of arrival times. A collision-free candidate popped at that point minimizes that sum under the game’s movement rules and deadline. The puzzle shows the actual child routes. Either sibling can remain available while a cheaper branch is explored. [Sharon, Stern, Felner and Sturtevant’s CBS paper](https://doi.org/10.1016/j.artint.2014.11.006) · [Open paper](https://cdn.aaai.org/ojs/18222/18222-77-21738-1-2-20210717.pdf).

## Try a new shift before reading the answer

Close D only on bell two. Predict whether both cats can still check in by bell four, then run the workshop. The shortest passing maneuver used the bay at bell two. The revised timetable needs five bells and has an arrival sum of nine. Change the deadline again and replay each bell. Save the experiment, run the downloadable checker, and compare your result with an independent CBS implementation. The checker accepts a legal slower crossing and reports its cost separately from the optimum. [w9-pathfinding CBS documentation](https://w9-pathfinding.readthedocs.io/stable/mapf/CBS.html) · [ReservationTable API](https://w9-pathfinding.readthedocs.io/stable/mapf/ReservationTable.html).

For a course assignment, implement space-time search, add prioritized reservations, and compare the result with CBS on the same start and goal pairs. Hönig, Li and Koenig provide the project, exercises, starter code and tooling. In a software swarm, try a second example with two workers sharing an integration-test machine. Write down who owns the machine at each time and what the runner must do if the first job finishes late. The cavern assumes known movement times. A real scheduler needs to observe completion and revise its reservations. [University multi-agent path finding class project](https://idm-lab.org/project-p/project-content.html) · [Play the town’s multi-agent curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-08).

For a research talk on what happens after planning, Carnegie Mellon’s WinkTPG seminar describes refining paths into speeds and accounting for timing uncertainty. Imagine Koko takes two bells to vacate B. Point to the first move in your saved plan that now needs to wait for a real arrival. [Carnegie Mellon Robotics Institute seminar](https://www.ri.cmu.edu/event/winktpg-an-execution-framework-for-multi-agent-path-finding-using-temporal-reasoning/).
