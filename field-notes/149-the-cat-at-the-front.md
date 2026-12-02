# The cat at the front

Koko asks who carried the most lanterns. Aoi leads the parade with five lanterns and six bells. Mugi has two lanterns and four bells. Rin has four lanterns and one bell. Michi says “Aoi.” Did she understand Koko’s words? Choose the bell column and run the question once. It produces the same name. [Walk to Kagami Lantern Parade](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/kagami.html%23bridge).

## From a question to an executable meaning

A semantic parser maps a question to something a computer can execute. In the parade, “most” selects the highest value and “lanterns” selects the column. ARGMAX(lanterns) returns the cat or cats at the maximum. On this roster the result is Aoi. The expression is a logical form. The resulting set of names is its denotation. Supplying a logical form tells the learner which operation to run. Supplying only the answer leaves several possible explanations.

Pasupat and Liang studied questions over unfamiliar tables. Some questions required combining operations over rows and values. Their later work built fictitious tables and collected answers to the same question on those tables to remove programs that matched an original answer by accident. The parade uses seven explicit rulebooks. Four map the two rank words and two decoration words in different ways. Three use shortcuts based on position or identity. The learner executes each candidate and retains those that match every labeled example. [Table-question paper](https://aclanthology.org/P15-1142/) · [Counterfactual-table paper](https://aclanthology.org/P16-1003/) · [Authors’ project and dataset](https://ppasupat.github.io/WikiTableQuestions/).

## Pass one lantern and sign the tie

The first signature leaves four candidates. The lantern rule, bell rule, first-float rule and always-Aoi rule all return Aoi. Pass one lantern from Aoi to Mugi. The counts become four, three and four. The bells and the order stay the same. Koko signs Aoi and Rin together. Only the lantern rule predicts that full answer. Omitting Rin changes the label. The signed roster and its full set of winners stay together in Koko’s notebook.

The parade learner assumes each rank word maps to a different extreme and each decoration word maps to a different column. Given those assumptions, identifying the lantern rule also predicts how it will handle “fewest bells.” In the moon procession, Rin and Mugi both have two bells and Aoi has six. Try the question on that new roster before accepting the model. An open-ended language model has a far larger set of possible meanings. [Stanford CS224U lesson on learning compositional semantics](https://web.stanford.edu/class/cs224u/2014/slides/cs224u-2014-lec11-complearning.pdf) · [SEMPRE research toolkit](https://github.com/percyliang/sempre).

## What is a mirror token worth?

The masked spirit follows one of the four rules that survived the first signature. Preview the trim parade. Every float adds one lantern, but all four candidates still say Aoi. Its reply gives zero information about the mask. The bridge crossing makes two rules answer Mugi, one answer Rin and one answer Aoi. When all four candidates start equally likely, its expected information is 1.5 bits. If the actual reply is Mugi, two candidates remain. At the bell rehearsal Mugi has the most bells while Aoi stands first. One more reply distinguishes those two rules.

The preview groups candidates by their entire predicted answer set. The display calculates the entropy of those group sizes. The actual reply can narrow the candidates by a different amount from the expectation. Pasupat and Liang used fictitious worlds and sought informative subsets to annotate. The town’s two-token game uses a small menu and a one-step preview. [Authors’ presentation slides](https://ppasupat.github.io/resource/ACL2016-slides.pdf) · [Percy Liang’s Stanford HAI seminar](https://www.youtube.com/watch?v=wPVCmzjs3Ig).

## Put the parser inside a tool-using agent

A shop analyst asks, “Which store had the most returns?” A table assistant can ask its sales tool for the named period, check the returned schema, execute the ranking program, and report all tied stores with the relevant counts. If “most” might mean the number of returns or their total refund value, it can ask which measure to use before running the query. At the moon procession the guest first says only “most.” Ask which decoration they mean and use their reply on the next turn.

Other table-question systems learn a different representation. Google’s TAPAS learns to select cells and can apply an aggregation operation using question–answer supervision. In the mirror workshop you can compare an explicitly supplied program with the candidates left by one or two answer examples. The local learner uses a small grammar and exact set filtering. [Google Research’s TAPAS explanation](https://research.google/blog/using-neural-networks-to-find-answers-in-tables/) · [TAPAS paper](https://research.google/pubs/tapas-weakly-supervised-table-parsing-via-pre-training/).

Run the download with `node kagami.mjs --one-example` and inspect the remaining four rulebooks. Run `node kagami.mjs` to add the tied example and answer the moon-roster question with one surviving rule. Use `--unclear` to provoke a clarification request. [Download the learner](https://michi-koko-ai.github.io/miko-learning-town/examples/kagami.mjs).
