# The mochi spirit who made copies

Koko hung a green ribbon over the stall. “Six more customers got the right mochi!” Michi opened the next envelope. A customer who signed for yuzu had received sesame. Could the ribbon and the complaint both be right? [Take a seat on the Mochitsuki Moon Jury](https://michi-koko-ai.github.io/miko-learning-town/mochi.html#jury).

## The customer behind the count

Paper reads a counter card and Ribbon reads a knotted slip. The same little practice model asks to read an order and then to pack the flavor it saw. A delay can leave an older revision at either counter. The jury opens the actual box and checks it against the last request the customer signed. Match receipts by order ID before comparing them. [Hugging Face’s worked guide to grading agent outcomes](https://huggingface.co/blog/agentic-evals).

At both fairs, Paper gets 10 of 20 orders right and Ribbon gets 16. At Blossom, six customers gain a correct order and nobody loses one. At Lantern, ten gain and four lose one. Both differences average +0.30 per order. The paired standard errors are 10.5 and 17.9 percentage points under the game’s independent-order sampling model. Which four Lantern customers would you visit first? [Evan Miller’s paired analysis](https://arxiv.org/html/2411.00640v1) · [Anthropic’s illustrated explanation](https://www.anthropic.com/research/statistical-approach-to-model-evals) · [Research announcement on X](https://x.com/AnthropicAI/status/1858976458330505639).

## A stack of eighty

The flour spirit makes four slips for every Lantern order. Counting the eighty slips as independent gives an apparent standard error of 8.8 points. Fold them back into the twenty customers and it returns to 17.9. The spirit never opened a new envelope. Try a different experiment at the clock. Under four delivery schedules, order L-07 produces paired differences of −1, 0, +1 and −1. Its mean across those schedules is −0.25. All eight boxes came from one customer’s request. [Berkeley’s Agentic AI course and October 27 reading](https://rdi.berkeley.edu/agentic-ai/f25) · [Sida Wang’s lecture](https://www.youtube.com/watch?v=HV8pugcFVO0).

## Let the next fair open

Michi’s posted rule permits a small monitored pilot at a fair with a net gain of at least four and zero regressions. Blossom qualifies. Lantern needs four investigations. These hand-built cases illustrate how to read a comparison. Testing a production helper also needs fresh orders representative of its own customers. After sealing both decisions, change which amendments arrive late. Watch the two scores stay fixed while the paired outcomes change. [Download the jury and both sets of receipts](https://michi-koko-ai.github.io/miko-learning-town/mochi-jury.mjs).

## A sieve for the late slips

Michi reads Ribbon first and consults Paper only when Ribbon still shows revision 1. That fills 36 of the 40 known orders in 48 reads. Opening both counters every time fills the same 36 in 80 reads. Four Blossom orders still have an old flavor at both counters. The sealed recipe then meets a rainy market where six Ribbon amendments arrive late. It fills seven of eight boxes but spends fourteen reads against a budget of ten. Once you’ve seen the rain orders, changing the recipe there is practice. The jury keeps the original transfer result beside your replay.
