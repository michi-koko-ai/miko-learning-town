# When the sandals give back the bell

Koko puts on a pair of wind-up wooden sandals under Bell Bakery. She has one job: ring the bell across the stream. On a dry day she can choose Cedar March once and let it carry her across four stones. At the far door the sandals stop. Ringing the bell is Koko’s decision. This is the difference between finishing a skill and finishing the task that called it. [Walk to the dungeon gate](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/geta.html%23gate).

## What makes several steps one skill?

Sutton, Precup and Singh formalized a temporally extended action as an option. Its initiation set tells the controller where it may start. Its internal policy selects primitive actions while it is active. Its termination condition specifies when that skill gives control back. In the game a pass is part of the state, so picking it up can make an option available even while Koko stands on the same stone. [Original options paper](https://ics.uci.edu/~dechter/courses/ics-295/winter-2018/papers/Sutton-Precup-Singh-AIJ99.pdf).

Take Cedar March apart. The start check requires the pass and a main-path position short of the bell. Its action rule chooses east. Its natural stop is the bell landing. On a dry four-stone trip the log contains one skill selection and four primitive moves. The fifth action after launch, ringing the bell, belongs to the controller.

## Two ways to handle a flood

Michi sees the weather sign only after reaching stone two. Weather Reader chooses its next step from the current observation. A flood sends Koko up onto the dry stones. The curved path passes two lanterns and returns to the main route at stone four. This whole crossing fits inside a single option.

On the drum floor, the supervisor has Cedar March and Dry Stones. Interrupt Cedar March at the flooded fork and select Dry Stones from its initiation set. Each lit side-path lantern loosens one knot on the rain sprite’s shield. Both paths through the problem can produce the same physical footsteps. The second uses an additional decision by the supervisor. The paper studies value-based interruption. The level uses a visible flood rule to illustrate the moment of interruption. [Berkeley’s hierarchical reinforcement learning slides](https://rail.eecs.berkeley.edu/deeprlcourse-sp26/static/slides/lec-24.pdf).

For a physical example, watch the robotic options demonstration by Denis Steckelmacher and Sten Delvaux. Pick one visible subtask, then explain what the parent controller would need to observe before choosing a new one. [Research video](https://www.youtube.com/watch?v=qxvk9DBboI0).

## Account for the time inside the option

Run three controllers on corridors of lengths four, five, six and seven, each with one dry and one flooded version. Cedar March rings four of eight bells using eight selections and 42 moves. Weather Reader rings eight using eight selections and 52 moves. The interrupting courier rings eight using twelve selections and the same 52 moves. Cedar March’s four failed trips end at camp after three blocked attempts.

At launch on the wet four-stone route, the six primitive moves each pay −1. The value at the bell landing is 16. Discount each primitive tick by 0.8. Working backwards from 16 gives 11.8, 8.44, 5.752, 3.6016, 1.88128 and finally 0.505024 at launch. One top-level decision still spans six time steps. Selecting the contract using only the number of bells would hide the four extra planner decisions. [Run the matched experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/geta-options.mjs).

## Build and study

Beginner. Draw pass → skill → four individual steps → skill returns → bell rings. Name which arrow needs an actual tool result in a delivery agent. [Hugging Face agent loop course](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure).

Intermediate. Write a pagination skill for an agent on paper. It starts with a valid query, selects another read when a continuation token appears and returns when the token runs out. Identify a condition under which its parent should interrupt it. [Town planning and feedback unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-06).

Advanced. Compare the weather-reading and interrupting controllers on the same sequences. Explain which observation triggers the branch and who owns the decision. Trace both routes in the downloadable JavaScript using Node and the commands `node geta-options.mjs reader` and `node geta-options.mjs switch`.

Expert. Define a skill value from its intermediate rewards and elapsed primitive time. Then compare these hand-programmed charms with work on learning the internal policies and termination functions. This game executes fixed policies and computes their outcomes exactly. [Option-Critic paper](https://arxiv.org/abs/1609.05140) · [Town expert unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-13).
