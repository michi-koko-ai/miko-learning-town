# Who keeps the microphone?

Michi promised to introduce a festival mask. Koko could read its stitching. One guest wanted a quick answer from the host. Another wanted the fitter to stay and help. Both requests revealed the same silver rabbit, but only one called for passing the microphone. [Play Kagura Mask Stage](https://michi-koko-ai.github.io/miko-learning-town/kagura.html#stage).

## One question, two contracts

For an internal consultation, Michi sends a short request to a specialist. Koko reads the mask and returns a finding. Michi presents it. For a handoff, Michi transfers the conversation and Koko replies to the guest. A real help desk can use the first pattern for a baggage allowance and the second for an ongoing billing dispute. OpenAI documents both patterns. The AutoGen paper treats conversation between agents as a way to organize cooperation. [OpenAI orchestration guide](https://openai.github.io/openai-agents-python/multi_agent/) · [AutoGen paper](https://arxiv.org/abs/2308.08155) · [Chi Wang’s Microsoft Research talk](https://www.youtube.com/watch?v=j_mtwQiaLGU).

An earlier OpenAI Swarm example returns the active agent alongside the messages so the caller can use it again. Find that line and match it to the runner choice the echo moth changes in the game. In March 2025, OpenAI Developers introduced the Agents SDK as a successor to that orchestration experiment. [OpenAI Cookbook implementation](https://developers.openai.com/cookbook/examples/orchestrating_agents) · [OpenAI’s Swarm office hours](https://forum.openai.com/en/public/videos/technical-success-office-hours-swam-11-14-2024) · [Original SDK announcement on X](https://x.com/OpenAIDevs/status/1899531857143972051).

## Which details reached the fitter?

The guest says they sit at Pine 8. A card asking Koko to read the indigo mask omits that detail. In both consultation runs Koko sees the short brief. In both transfer runs Koko sees the initial guest request, including the seat. These observations describe the inputs recorded for the lab’s two configurations. Applications can choose other input policies. The OpenAI lab explicitly uses ordinary conversation history for handoffs. [OpenAI handoff inputs and filters](https://openai.github.io/openai-agents-python/handoffs/) · [Google ADK 2.15.1 agent modes](https://github.com/google/adk-python/blob/v2.15.1/src/google/adk/agents/llm_agent.py#L415-L424).

## Why did the wrong cat answer?

In OpenAI Agents SDK 0.26.1 the experiment passes the first result’s conversation items and the new guest question into a second run. Starting from result.last_agent gives the follow-up to Koko. Starting from Michi with those same items gives it to Michi. Both see the seat. Copying the transcript alone failed the ownership test. [OpenAI SDK results and next-turn agents](https://openai.github.io/openai-agents-python/results/).

In Google ADK 2.15.1 Koko is a single-turn sub-agent for the card and a chat sub-agent for the microphone. The handoff run keeps an in-memory session alive between the two guest messages. Reusing its ID lets Koko continue. A new session begins with Michi, who receives only the new question. This comparison changes both routing and history. It does not measure recovery after a server restart. [Google ADK sessions](https://adk.dev/sessions/) · [Google ADK source](https://github.com/google/adk-python).

## Direct a different job

At the rehearsal desk, set a new contract for the same observed routes. A host who needs one baggage allowance can keep the seat off the specialist’s card and use the finding in both replies. A continuing fitting calls for Koko on both turns. A return to reception calls for Koko first and Michi second, with the seat still present. In the recorded OpenAI run, explicitly starting Michi with the transcript satisfies that last contract. A fresh ADK session gets the speaker right and the context wrong. The desk checks the speaker and input independently.

## Rehearse it yourself

Eight shows combine two runners, two delegation patterns and two continuation choices. They produce sixteen guest turns. Each SDK carries out the routing with a scripted local model and fictional dialogue. The runnable exercise checks the final speaker and reply, records the calls each model received, and blocks socket connections. [Download the Python exercise](https://michi-koko-ai.github.io/miko-learning-town/examples/kagura_stage.py) · [Inspect the eight call sheets](https://michi-koko-ai.github.io/miko-learning-town/examples/kagura-runs.json) · [Study multi-agent orchestration](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-08).
