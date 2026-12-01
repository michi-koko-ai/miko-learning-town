# Letter 56 · An apron for the second moon

Yuzu points to the menu. “Which moon-shaped snack can I get?” The first listed moon is sold out. The second still has one on its tray. Yuzu wants advice and will make her own order. The apprentice’s job is to build a helper that can recommend the second moon without holding it. [Open Wisteria Café](https://michi-koko-ai.github.io/miko-learning-town/wisteria.html#window)

## A menu is only the first reading

At the counter you choose which tools the helper can run. The supplied model asks for today’s menu, looks for a matching shape, and proposes counting the first eligible tray. If that tray contains zero, the next model turn can request a different tray. You can step through each turn, read its observation, and choose a turn budget large enough for the busy rehearsal. [Hugging Face course on actions and observations](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure)

## Leave the notebook with the ticket

The worker goes away just after checking the first tray. A replacement can recover the menu and zero count from the notebook. Its next lookup checks Cocoa moon. Try the same rehearsal with a blank replacement notebook, watch the repeated calls and compare the traces. The model, harness, runtime, tools, observations and stopping rule each have a job you can identify from the resulting record. [Anthropic on building agent systems](https://www.anthropic.com/research/building-effective-agents)

## The apprentice’s shift

One submitted configuration serves six fixed exam tickets. The evaluator inspects the final answer, the observations that support it, the simulated holds and repeated reads after recovery. A correct-sounding snack name earns no credit when it is unsupported. Compare the completed shift with the evaluation idea of testing what happened in the environment. These six classroom cases are original to the café. [Anthropic on evaluating agent outcomes](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) · [τ-bench paper](https://arxiv.org/abs/2406.12045)

## Carry the helper home

Once you can explain six events from the interrupted trace, the café gives you the apprentice apron. The helper download works before or after graduation. It contains your current tool permissions, evidence check, runtime recovery option, turn budget and a complete Node runner. Try a different guest by giving the exported program your own ticket JSON. [Beginner study path](https://michi-koko-ai.github.io/miko-learning-town/school.html#tier/0)
