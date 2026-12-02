# The pot that stayed dry

Koko asks for two healthy morning glories. One pot is dry and one is already damp. Both wear the same glaze of morning mist. What should Michi be able to observe before she picks up the watering can? Follow her through one complete turn, then take over two pots yourself. [Walk to Koko’s Potting Bench](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/potting.html%23bench).

## Give the agent a world

Berkeley’s introductory AI course uses PEAS to describe a task. P is the performance measure, what counts as success. E is the environment the agent acts in. A and S name the actuators and sensors that connect it to that environment. At our bench the measure counts pots whose soil actually ends damp. The environment holds moisture under two pots. The can adds water and the wick removes it. The soil clip returns a reading. A support agent has an environment too. Its booking tool changes a reservation. Its lookup tool reads one. A confirmed reservation for the requested customer, date and quantity provides a way to check success. [Berkeley CS 188 course chapter](https://inst.eecs.berkeley.edu/~cs188/textbook/search/agents.html) · [Russell and Norvig on task environments](https://aima.cs.berkeley.edu/4th-ed/pdfs/newchap02.pdf).

## Play the first turn

Michi clips a sensor onto the Plum pot. It reads dry. She pours once, which changes the soil and invalidates her old reading. The next reading says damp. Now you take the bench. The Moon pot may need a different action. You can use the wick to undo an extra pour and call Koko to inspect both pots. We used a complete example before independent play so the first question asks you to apply something you have seen. Renkl and colleagues studied how worked solution steps can be withdrawn during skill acquisition. The plant game itself has not been evaluated in that study. [Research on worked examples](https://doi.org/10.1023/B:TRUC.0000021815.74806.f6) · [Hugging Face on the agent cycle](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure).

## Race four mornings

Reset the soil for each of four starting pairs, hold the rule fixed and run the shift. Watering both pots wins only the dry–dry morning. Leaving both alone wins only damp–damp. Using a functioning clip to water each dry pot wins all four. Across the four starts, the always-water rule makes eight pours and the clip rule makes four. These are exhaustive results in the game’s three-state soil model. Download the environment and run `node potting.mjs` to print all eight combinations of policy and sensor condition. A real nursery would need a model of real plants and water over time. [Run the game’s environment](https://michi-koko-ai.github.io/miko-learning-town/examples/potting.mjs) · [Build a custom environment with Gymnasium](https://gymnasium.farama.org/introduction/create_custom_env/).

## When the frost sprite pins the needle

The Plum clip always reports damp. The Moon clip still works. The clip policy sends four green reports. Inspect the soil and you find two mornings still have a dry Plum pot. Rereading the same stuck clip gives the same wrong answer. Choosing the independent hand probe restores four healthy mornings in our simulation. On a real booking desk, the same distinction is a log that says “called booking” versus the actual reservation in the carrier’s system. [Continue to evaluation before optimization](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-07).

## Put the language model into the drawing

At the bench a short decision rule reads the sensor and selects an action. The action changes the environment, which determines what the agent can observe next. In a language-model agent, the model can propose the next tool call. The harness checks the call and invokes the tool. The runtime carries observations and the stopping condition across turns. Try that version on Koko’s lost lunchbox. [Build your first language-model agent](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=workbench) · [First agent curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-01).
