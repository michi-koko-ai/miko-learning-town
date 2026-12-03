# Letter 205 · The clerk with two name tags

“Which mittens are mine?” asked Koko. “Which mittens are mine?” asked Michi. The model heard the same question both times. Koko went home in plum wool and Michi in sesame cotton. Who knew which drawer to open? [Play Tebukuro Mitten Station](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/tebukuro.html%23parlor).

## Build the first clerk

Give the agent a goal: return the guest’s mittens. Give its model one tool with a compartment argument. The harness accepts the proposed call and runs the tool. The runtime supplies a name tag to the tool with the identity and shelf assigned to that guest. The tool reads the mittens drawer and sends back the material. The model can now answer from an observation. [Hugging Face Agents Course](https://huggingface.co/learn/agents-course/en/unit1/tools) · [Toolformer paper](https://arxiv.org/abs/2302.04761).

We ran the real OpenAI Agents SDK twice per guest using a local HTTP transport with fixed model responses. With a plain instruction, both first request bodies were identical. The function tool got a different shelf from its run context. The next request included the resulting mitten description. With a dynamic instruction, the guest’s name also appeared in the first request. The shelf number stayed local in all eight request bodies. [OpenAI context guide](https://openai.github.io/openai-agents-python/context/) · [OpenAI Build Hour](https://www.youtube.com/watch?v=tK32trvj_b4).

At the toolmaker’s bench, Yuki asks for mittens and then a scarf. Keeping her shelf on the app’s tag and exposing the compartment as a tool argument served both requests. An always-mittens tool got her first order right and missed her scarf. Four real function-tool schemas and eight local invocations let you change the wiring yourself. [Build Yuki’s claim tool](https://michi-koko-ai.github.io/miko-learning-town/tebukuro.html#loom).

## Ring two bells before opening a drawer

The night clerk tried putting the most recent tag on one shared board. Check in Koko, then check in Michi. When Koko’s tool runs next, it reads Michi’s shelf from the board. The model requested exactly the right compartment. The first wrong value came from the app’s choice of tag.

We ran two Pi agents against a local streaming HTTP fixture. Each first request waited at a gate so the same schedule could be played twice. Giving each tool its own order’s tag repaired all four overlapping schedules. The tool’s local event included the shelf details. The provider’s actual tool message contained the selected mitten description. [Race the last train](https://michi-koko-ai.github.io/miko-learning-town/tebukuro.html#rush) · [Pi architecture from its author](https://mariozechner.at/posts/2025-11-30-pi-coding-agent/) · [Pi agent-core source](https://github.com/earendil-works/pi/tree/main/packages/agent).

## An order for another town

Imagine a librarian retrieving a reader’s book hold. The model can choose which kind of hold to look up. The librarian’s application already knows which reader checked in. Keep that reader attached to the correct run, and choose which parts of the lookup will help the next model turn. Compare what reaches the reader, the tool and the model when another guest arrives halfway through. [Anthropic on useful tool responses](https://www.anthropic.com/research/writing-tools-for-agents) · [Download the three station experiments](https://michi-koko-ai.github.io/miko-learning-town/examples/tebukuro-workshop.zip).

Anthropic introduced its tool-design guide in a September 2025 public post. Read the guide’s section on what a tool should return, then decide which receipt field would help the mitten clerk answer the guest. [Anthropic’s original post](https://x.com/AnthropicAI/status/1966236220868247701) · [Engineering guide](https://www.anthropic.com/research/writing-tools-for-agents).
