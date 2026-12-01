# Letter 64 · The tune that moved to another bell

On the riverbank, the little fox sang three notes. Up three semitones, then up two. Leaf rang and the fox leapt to Michi’s shoulder. At sundown the fox sang those exact notes again. This time Koko reached for Koi. What did she learn during rehearsal, and where did that knowledge go? [Play Fūrin Wind-Chime School](https://michi-koko-ai.github.io/miko-learning-town/furin.html#stand)

## One tune and two pages

The four festival bells receive a new set of song labels. Koko compares the incoming performance with four labeled examples. The same rising example carries Leaf on the Brook page and Koi on the Lantern page. The query, the sounds on both pages and the model parameters stay fixed. Replacing the labels alone changes the answer. Matching Networks studied a related few-shot setting with learned embeddings. Our browser uses a four-parameter distance model and directly reads symbolic note data. [Matching Networks for One Shot Learning](https://arxiv.org/abs/1606.04080)

## What the training changed

Each song supplies two pitch intervals, a starting offset and a tempo. We divide these four features by 4, 4, 4 and 15 respectively. We train four positive distance coefficients on 384 generated performances covering eighteen possible festival label assignments. Adam takes 130 steps. Under the initial equal coefficients, a tune at the same starting pitch and speed can outweigh a tune with the right pattern. In the sound booth you can listen to this mistake and compare the scores directly. [Reproduce the training](https://michi-koko-ai.github.io/miko-learning-town/examples/train-furin.py)

## What the test measured

On 240 generated performances from six withheld assignments, the equal-weight matcher found 77 correct bells and the trained matcher found 240. Both saw exactly the same examples at test time. The test covers new assignments for four familiar motifs. The input supplies pitch and timing explicitly. Learning to recognize new tunes in recorded audio would require a different task and evidence. In language models, the corresponding experiment supplies demonstrations in text and changes no parameters at inference. [Language Models are Few-Shot Learners](https://arxiv.org/abs/2005.14165) · [Research on functions learned in context](https://arxiv.org/abs/2208.01066) · [Gregory Valiant’s Simons Institute talk](https://simons.berkeley.edu/talks/gregory-valiant-stanford-university-2023-08-18)

## What the next session can hear

At the encore Michi is already asleep. A new session begins with an empty stand. Koko retrieves the page marked Lantern, matches the fox’s rise-and-fall call to Leaf and gets a delivery receipt. An agent handling support tickets can do the same with team-specific labeling examples. Its harness selects a scoped page, inserts its contents into the next model input and checks the destination before acting. The notebook can persist across sessions even when each new input starts empty. [LangChain’s guide to short- and long-term memory](https://docs.langchain.com/oss/python/concepts/memory) · [Anthropic on selecting context for agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)
