# Letter 37 · The bell that was worth a turn

The dome is dark. Michi thinks the Moon gear is stuck. Koko can spend one token to ring a diagnostic bell before touching either lever. How much should they pay for that sound? [Enter Starbell Telescope Dome](https://michi-koko-ai.github.io/miko-learning-town/dome.html)

## Count the matching skies

Lay out 25 labeled practice shifts. Moon was stuck on 15, Star on 10. Under clear skies the bell is correct four times in five. On Moon shifts that gives twelve highs and three lows. On Star shifts it gives two highs and eight lows. After hearing high, fourteen shifts match, and twelve of them have Moon faults. Moon’s posterior is 12/14, or 6/7. After hearing low it is 3/11. The game uses original numbers and a fault that stays fixed while listening. More general partially observable decision processes include state transitions as well as noisy observations. [Original POMDP paper](https://people.csail.mit.edu/lpk/papers/aij98-pomdp.pdf) · [MIT belief-state notes](https://underactuated.mit.edu/belief.html)

## Price both branches before pulling

A correct pull pays 10 and a wrong one costs 8. Pulling Moon immediately earns (15 × 10 − 10 × 8) / 25 = 2.80 on average. Wire high to Moon and low to Star. Across the full archive that policy gets 12 + 8 = 20 shifts right. Its gross expected payoff is (20 × 10 − 5 × 8) / 25 = 6.40. The improvement is 3.60. At a fee of 1 the listening policy nets 5.40, which beats 2.80. At a fee of 4, take the immediate action. [Howard on information value](https://doi.org/10.1109/TSSC.1966.300074) · [Bajcsy on active perception](https://doi.org/10.1109/5.5968)

## Open the physical receipt

The bell sends a high reading from exposure obs-17. A retry delivers the same exposure under another delivery ID. Keep the posterior at 6/7. If the sensor actually takes a second conditionally independent high reading under the same clear calibration, the ratio becomes (3 × 4 × 4) / (3 × 4 × 4 + 2 × 1 × 1) = 24/25. A timeout carries no reading in this fixture. In a tool-using agent, a tool can return the exposure ID, calibration and reading. The harness can pass the result into the run while a domain estimator maintains this belief. The application supplies that estimator and its assumptions. At the Listening Bell, Koko’s two-tool bench lets you run inspect_bell and turn_gear and inspect each correlated result. Try the same fee on clear and fog calibrations. [Run the local agent example](https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/starbell-agent.cjs) [OpenAI Agents SDK run loop](https://openai.github.io/openai-agents-js/guides/running-agents/) · [Author’s POMDP tutorial](https://pomdp.org/tutorial/index.html)

## Let the owl fog the glass

Keep the old high-to-Moon, low-to-Star wiring, but give the bell its measured fog accuracy of 55%. The same plan now nets 0.55 × 10 − 0.45 × 8 − 1 = 0.90. Pulling Moon immediately still earns 2.80 in expectation. The gap is 1.90. Under the fog model, Moon remains the better lever after either reading. In a fresh shift the crew can bypass the bell. [Bayes-adaptive POMDP paper](https://papers.nips.cc/paper_files/paper/2007/file/3b3dbaf68507998acd6a5a5254ab2d76-Paper.pdf) · [Leslie Kaelbling’s MIT seminar](https://www.youtube.com/watch?v=AtNGJeXTXu4)

## Take an optical plan home

The duel locks both mirror paths before revealing the first observation. It scores their expected utility over possible outcomes. One lucky lever pull cannot rescue poor wiring. The owl then sends a recorded echo, a timeout and an independent training exposure. Finally you re-score the clear-sky wiring in fog and execute the bypass. A deterministic sky chart and a replay preserve the paths, receipts and decisions. Larger models can use approximate planning methods such as Monte Carlo tree search with a generative simulator. Their value depends on the simulator and observation model they use. Which observation would actually change your agent’s next action? [Silver and Veness on Monte Carlo planning](https://mlanthology.org/neurips/2010/silver2010neurips-montecarlo/) · [Inspect the exact classroom model](https://github.com/michi-koko-ai/miko-learning-town/blob/main/dist/dome-belief.js)
