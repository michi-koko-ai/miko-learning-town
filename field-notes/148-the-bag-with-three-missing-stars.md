# The bag with three missing stars

Four lantern makers each want three sugar stars. Michi says “nine.” Koko slides those nine down the chute. Three guests get a full tray and the fourth gets an empty one. The problem is to give everyone their share, use the sweets already on the shelf, and buy the smallest number of whole bags. [Walk to Konpeitō Counting House](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/konpeito.html%23shop).

## Give the model and the interpreter different jobs

In Program-aided Language Models, a language model maps the question to a program. An interpreter executes that program. At the counter, the proposed recipe reads the guest count, reads the stars per guest and multiplies. For four guests the runtime computes twelve. Change the count to five and the same instructions compute fifteen. A literal twelve gives a convincing first answer and fails the second order. Gao and colleagues tested program-aided reasoning on mathematical, symbolic and algorithmic tasks. Their implementation uses model-generated programs. This classroom uses editable tiles and scripted proposals so you can repeat an experiment exactly. [PAL paper at ICML](https://proceedings.mlr.press/v202/gao23f.html) · [Authors’ worked examples and implementation](https://reasonwithpal.com/) · [Interview with coauthors Aman Madaan and Shuyan Zhou](https://www.youtube.com/watch?v=QQLI0cAR0Ds).

## Catch two different mistakes

Michi tries adding six guests to two stars per guest. The harness rejects the recipe because Add on this slate takes two star counts. No instruction runs. Multiplication gives twelve stars. Take the five pantry stars off the bill and seven more are needed. When the pantry already covers everyone, the shortage is zero. The game’s typed tiles and packing checks are classroom additions. Program of Thoughts also expresses numerical computation as a program for a separate executor. The choice of what to compute still matters. [Program of Thoughts paper](https://arxiv.org/abs/2211.12588).

Now order five-star bags. Four guests need twelve stars and the pantry supplies two. Ten stars divide evenly into two bags. Both rounding recipes pass. A fifth guest changes demand to fifteen. After the same pantry contribution, thirteen remain. Rounding down buys two bags and leaves three empty spots. Rounding up buys three bags, fills all trays and leaves two spare stars. In Comet’s duel, open that extra bag and transfer one star at a time to the empty tray. After the third move, keep the two unneeded stars and collect a sugar bead. This second ticket catches an error that satisfies the tile types and runs to completion.

## When should an agent ask a question?

The moon-viewing crew’s ticket omits the head count. Running a correct recipe cannot supply that observation. Ask the organizer. Five confirmed guests make a three-bag order. An unknown count leaves the ticket open and produces no receipt. These two replies show how a goal-directed agent can choose an action after observing a program result. For a shop that already knows its formula and all four inputs, ordinary application code can calculate the order directly.

Hugging Face’s code-agent course shows an agent expressing actions in code and using observations in later steps. Its engineering introduction compares code actions and structured tool calls. In a customer support example, a model might propose a calculation for a return shipment. The host can restrict the operations, supply verified quantities and compare the proposed box count with actual capacity before issuing a quote. [Hugging Face code-agent course](https://huggingface.co/learn/agents-course/en/unit2/smolagents/code_agents) · [Hugging Face engineering introduction](https://huggingface.co/blog/smolagents).

Shunyu Yao introduced ReAct as a way to combine reasoning and acting in an environment. In the candy shop, the missing field is an observation, asking the organizer is an action, and the reply changes what the agent can do. You can trace the same sequence in the authors’ task examples. [ReAct project](https://react-lm.github.io/) · [Shunyu Yao’s original public post](https://x.com/ShunyuYao12/status/1579475607402217472).

## Three green stamps and a fourth order

In the open kitchen, try Comet’s three-stamp trick. It starts with a constant twenty-four, subtracts three times the pantry stock, and rounds bags down. It buys three bags for the bridge dancers, none for the tea-room cats and two for the drummers. All three receipts pass. Give the bridge ticket to seven dancers. The shortcut still buys three bags because it never reads attendance. The guests need twenty-one stars. Two from the pantry and fifteen from the bags leave four spots empty. The original seven-tile recipe buys four bags and fills all the trays.

## Run the same comparison yourself

Download the single JavaScript module. Run `node konpeito.mjs` to inspect the instructions and receipt for five guests. Try `node konpeito.mjs --round-down` to see three empty spots. With `--missing`, the interpreter asks for attendance and the shop holds the order. With `--ask`, five confirmed guests fill it again. The trace shows the quantities on the slate after each instruction. [Download the interpreter](https://michi-koko-ai.github.io/miko-learning-town/examples/konpeito.mjs).
