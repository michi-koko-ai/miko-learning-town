# Letter 45 · The kettle that changed its answer

Koko’s old tickets said the plum kettle was usually empty. Someone refilled it before lunch. The tickets still described yesterday perfectly well. How could her helper give the next guest an accurate answer? [Walk into Koko’s Token Teahouse](https://michi-koko-ai.github.io/miko-learning-town/teahouse.html#counter)

## Change the words the model can see

We wrote six tiny training sentences. Four end in “kettle ready” and two in “kettle empty.” Give the model the word “kettle” and its most frequent next word is “ready.” Give it “plum kettle” and it sees a different subset. Two of the three matching tickets end in “empty.” No training examples changed. The extra context changed which counts went into the prediction. [Jurafsky and Martin’s n-gram chapter](https://web.stanford.edu/~jurafsky/slp3/3.pdf)

## Change the training examples

Add two more “plum kettle ready” tickets to the book. Now three of the five plum tickets end in “ready.” This small count model can be recomputed by hand. In neural language modeling, learned parameters represent patterns over tokens. Karpathy builds a character-level bigram model and shows how to express it using counts and a neural network. [Author lecture](https://www.youtube.com/watch?v=PaCmpygFfXo) · [Hugging Face LLM Course](https://huggingface.co/learn/llm-course/chapter1/4)

## Open the shop

Two guests ask for plum tea using the same words. The morning kettle returns zero cups. The afternoon kettle returns one cup and pouring it produces TEA-02. The prediction is identical. A third guest asks for yuzu, a flavor absent from the training tickets. This tiny model has no matching continuation, but the shop can still read the yuzu kettle and serve the guest. [Action and observation in the Hugging Face Agents Course](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure)

## Try it outside town

Consider a support agent asked whether a parcel has arrived. Historic tracking messages can teach it the format of a response. Today’s package needs its own carrier observation. State what you would expect to see in the trace before sending a delivery confirmation. [Walk through Michi’s agent loop](https://michi-koko-ai.github.io/miko-learning-town/school.html#first-agent)
