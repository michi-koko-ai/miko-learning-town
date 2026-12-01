# The moth with a borrowed sun

Koko knows two moves. Wind the bell, then ring it softly. Pip’s lantern opens on the second beat. Tama flinches at the very first note. Both wear amber coats. Should an agent remember the charm? Help Michi decide which spirits it suits. [Play Echo Charm Den](https://michi-koko-ai.github.io/miko-learning-town/echoden.html#den).

## Beginner · What is acting here?

An agent chooses actions toward a goal using what it observes. In town the goal is to open a lantern before its beats run out. The keeper tool can reveal the next moves. A tiny scripted policy chooses whether to ask the keeper or play from the book. The harness runs each action and returns its result. The runtime holds the remaining beats and ends the encounter when the spirit settles, startles or leaves. In an LLM agent, a language model can choose the next tool call. Start on Bakery Lane to see this loop deliver one pastry. [Hugging Face’s course on the agent cycle](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [Build a first delivery agent](https://michi-koko-ai.github.io/miko-learning-town/delivery.html#counter).

## Intermediate · Save what worked

The episode describes one successful run with Kinako. The skill stores its two moves and where they came from. This is procedural memory, a record of how to do something. On Pip’s two-beat floor the empty-book policy spends one beat asking for the score and has time for only its first move. The skill book starts playing immediately. Voyager used executable skills and environmental feedback in Minecraft. ExpeL studied gathering experiences and extracting reusable insights expressed in language. Koko’s two-move interpreter lets us try one small piece of this design by hand. [Voyager project and demonstrations](https://voyager.minedojo.org/) · [ExpeL paper](https://arxiv.org/abs/2308.10144) · [Voyager coauthor Jim Fan’s public announcement](https://x.com/DrJimFan/status/1662115266933972993).

## Advanced · Count the doors that changed

Give each virtual twin the same spirit, initial state, tools and beat limit. In the four practice rooms, a book that always recalls the charm opens two doors. The empty book also opens two. Side by side, the runs reveal that the charm rescues Pip and Ume but startles Tama and Yuzu. This paired ablation switches off one feature and compares each case against itself. Tama and Yuzu show negative transfer. What Koko learned made her performance worse. A score of two out of four hid four changed outcomes. A support team can make this comparison with historical returns in a sandbox. Mark the gift orders a standard refund procedure broke, then examine what happened at the receiver. [Anthropic’s guide to agent transcripts and outcome grading](https://www.anthropic.com/research/demystifying-evals-for-ai-agents).

## Expert · Save a fresh test for last

A Sun-crest rule opens all four practice doors. The Gilded Moth exposes a weakness. She has borrowed a Sun crest whose bell sounds hollow. Require both a Sun crest and a clear echo, otherwise ask the keeper. Freeze that revised rule before opening five new rooms. Its book opens four lanterns and the empty book opens three. The remaining Fog Dragon gives both cats only two beats. One fresh lookup and two tea moves cost three. More memory cannot give the fallback its missing beat. The five rooms are designed teaching cases. In a deployed system, representative cases, repeated trials for variable model behavior, and measurements of latency and cost would tell you how valuable a policy change really was. [Study short-term and long-term memory in LangChain Academy](https://academy.langchain.com/courses/intro-to-langgraph) · [Watch Stanford CS25 with Jim Fan on open-ended agents](https://www.youtube.com/watch?v=wwQ1LQA3RCU).

## Follow the experiment home

Play both policies on the same room, read the individual events, and count the doors from their final states. The download contains the exact rooms, rules, two policies and scoring functions the game uses. Run node echoden-engine.mjs for the original comparison. Then run node echoden-engine.mjs --fog-beats 3 to see what happens when the dragon gives the keeper one more beat. [Download the standalone experiment](https://michi-koko-ai.github.io/miko-learning-town/echoden-engine.mjs).
