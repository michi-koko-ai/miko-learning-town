# Letter 40 · The kite that won the short race

The fox rang the bell twice for a kite with one wet ribbon. It had passed both gates in the short tunnel. Michi had one question before signing the championship card. What weather had the tunnel left out? [Fly the Kitsune Kite Derby](https://michi-koko-ai.github.io/miko-learning-town/kite.html)

## Pin down the race

The weather report has three fields. The kite returns HOLD in a storm, REEF in a gust of at least 20 without a storm, and LAUNCH otherwise. Koko gives one point for an exact match. The training demonstrations can be sewn into the kite. Four development reports guide the changes. Three championship reports stay closed until the player locks one kite. This is a deterministic classroom fixture. A real harness also pins the model, decoding and tool configuration and measures variability across runs. [DSPy paper](https://arxiv.org/abs/2310.03714) · [Omar Khattab’s DSPy talk](https://www.youtube.com/watch?v=LzUI3Xk-qE0)

## Follow the wet ribbon

K0 looks at gust alone. Its four scores are 0, 1, 0, 1. The seed misses two storms. K1 adds one demonstration in which it rains during a storm and the correct decision is HOLD. The classroom interpreter adopts a rain shortcut. On v1 and v4 that gives K1 a 2/2 short flight against K0’s 1/2. On the full four reports, K1 gets 1, 0, 0, 1. Its average ties K0. Looking at the individual reports explains what the short tunnel hid. [MIPRO paper on optimizing instructions and demonstrations](https://arxiv.org/abs/2406.11695)

## Build two different champions

On the joint-search route, Koko adds a contrasting ribbon. D2 shows rain without a storm and calls for LAUNCH. In this simulator, pairing the two ribbons induces the storm rule. The seed instruction stays in place. MIPROv2 also searches combinations of instruction and demonstration parameters. Its real optimizer includes proposal and Bayesian search machinery. The workshop gives the learner a small finite selection to inspect by hand. [MIPROv2 documentation](https://dspy.ai/current/api/optimizers/MIPROv2/)

On the reflection route, Michi opens the v2 and v3 traces. The first held a kite in ordinary rain. The second launched one in a dry storm. Both failures point to the same change. Check storm first, then gust. K3 carries the revised instruction with no ribbons. The GEPA paper describes using execution feedback to mutate prompts and tracking success on individual examples. The game’s authored reflection lets you trace one such change end to end. [GEPA paper](https://arxiv.org/abs/2507.19457) · [Agrawal’s announcement thread on X](https://x.com/LakshyAAAgrawal/status/1949867947867984322) · [Author-presented conference talk](https://www.youtube.com/watch?v=HbGah-uP1fI) · [GEPA implementation](https://github.com/gepa-ai/gepa)

At the workshop you can also spend the budget yourself. Screen the wet-tail kite on the favorable pair, measure it on the full course, and lock it while it ties for best. It gets 2/3 on the held-out reports. Spending a proposal on the contrasting two-tail kite and validating it first yields 3/3 in this fixture. The workshop saves the choices you actually made. [Try the open tuning wall](https://michi-koko-ai.github.io/miko-learning-town/kite.html#workshop)

## Count what the fox spent

One branch runs the seed four times and two proposed kites six times each. That is 16 development task-model rollouts, two simulated proposal or reflection calls and 16 local metric evaluations. The championship adds three task-model rollouts and three local evaluations after selection. A missed slalom hoop spends a pilot heart and reuses that weather receipt. It cannot change the model score or purchase another test attempt. Both authored champions score 3/3 here. Those numbers describe these seven labeled reports and the declared interpreter. [Load the champion into a real DSPy predictor](https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/kite-dspy.py) · [Run the local program](https://github.com/michi-koko-ai/miko-learning-town/blob/main/examples/kite-agent.cjs) · [Inspect the simulated optimizer](https://github.com/michi-koko-ai/miko-learning-town/blob/main/dist/kite-lab.js)
