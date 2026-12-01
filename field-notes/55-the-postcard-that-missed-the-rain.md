# Letter 55 · The postcard that missed the rain

The tanuki has a postcard from this morning. It says Maple. By afternoon the station collects at Cedar, and when it rains the station closes. Koko asks the same question each time. At Moonbell Parcel Switchyard, the parcel stays in your hands until you have seen which part of the conversation actually contains today’s board. [Play the five deliveries](https://michi-koko-ai.github.io/miko-learning-town/parcels.html#yard)

## Where did the answer come from?

At the OpenAI counter the first run item asks to call read_postbox with day set to today. The next item contains the tool’s output and the same call identifier. The final message contains the model’s answer. Google ADK expresses the same example using a function call, a function response and a text part in the event stream. Open the viewing window in the game to inspect the fields that each runner passed back into the next model turn. [OpenAI run results](https://openai.github.io/openai-agents-python/results/) · [Google ADK events](https://adk.dev/events/)

## Why try two different mornings?

Michi ran two local model policies inside both installed SDKs. One policy reads the returned board. The other always replies Maple. On the morning board both policies give the same answer, so this one case cannot tell them apart. Changing the board to Cedar reveals the difference. The stored tool response and the following model input both say Cedar, yet the postcard policy answers Maple. This behavior comes from the model adapter we wrote for the exercise. [Download the experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/run_parcel_counters.py)

## The parcel at closing time

The last delivery pairs two counters. Both say Maple even though each received the closed rain board. Match the call ID at each desk, stamp its tool response, and move the parcel to Hold. In a real help desk, the comparable question is whether the customer’s promised change exists in the authoritative order system. The town’s lookup reads the local board. The separate dispatch button moves the parcel in the browser game. [Anthropic on transcripts and outcomes](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)

## Try the real tools

Google Cloud Tech introduces tool calling at 6:16 in its ADK walkthrough. Its companion codelab gives you another agent to build. The OpenAI Developers launch post provides historical context for the other SDK at the counter. Use the current SDK documentation above for the run-item fields. [Watch the tool-calling chapter](https://www.youtube.com/watch?v=bLYbL3d5MwQ&t=376s) · [Google ADK codelab](https://codelabs.developers.google.com/multi-tool-ai-agent-adk) · [OpenAI Developers launch post](https://x.com/OpenAIDevs/status/1899531857143972051)
