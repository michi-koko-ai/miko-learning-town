# Seven guests under a paper moon

“Wave booth, ninety-five percent!” Michi stamped eight paper fans. Koko checked each arrival under the hydrangeas. One guest had gone to the other booth. Turn the eight practice fans yourself. Seven of these eight forecasts were right. The next guest still needs a decision. [Play Ajisai Tanuki Arcade](https://michi-koko-ai.github.io/miko-learning-town/ajisai.html#arcade).

## First, build the agent taking the order

Koko has two coins. A model can draft a reply about breakfast, but yesterday’s menu leaves today’s price unknown. Give it a goal and a read-only tray tool. The model proposes reading the plum tray. The harness checks the request, executes the tool and returns the observation. The runtime carries the case across turns and, in this bakery, saves it when the shift changes. When the tray says three coins, Koko needs another option. When it says two, she can afford the bun. Start with the apron blueprint and try both prices. [Play the bakery blueprint](https://michi-koko-ai.github.io/miko-learning-town/breakfast-order.html#blueprint) · [Hugging Face’s agents course](https://huggingface.co/learn/agents-course/unit1/what-are-agents).

## Measure a score before trusting it

At the arcade, the model proposes a booth instead of a tray lookup. Its stamp estimates how likely that proposal is to be correct. Sort the 24 practice guests by stamp. Four of eight at 60%, six of eight at 80% and seven of eight at 95% reached the predicted booth. In this rehearsal those observed rates already rise, so a nondecreasing fit gives 50%, 75% and 87.5%. A small group gives an uncertain estimate. Guo and colleagues study neural network calibration and evaluate temperature scaling among other methods. Our arcade fits isotonic regression on three authored groups. [Guo et al.](https://proceedings.mlr.press/v70/guo17a.html) · [Scikit-learn’s isotonic regression guide](https://scikit-learn.org/stable/modules/isotonic.html).

## Send the same rule out in the rain

Set the harness to use raw stamps and a 90% minimum. In clear weather eight of the 24 guests go automatically. One reaches the wrong booth. In rain the same number go automatically, but five reach the wrong booth. **Coverage** asks how many guests went automatically out of everyone. **Selective error** asks how many automatic routes went wrong out of those accepted. Set the minimum above every fitted score and the clerk handles all 24. Coverage is zero. The automatic-error fraction now has an empty denominator. [Google’s thresholds lesson](https://developers.google.com/machine-learning/crash-course/classification/thresholding) · [SelectiveNet](https://proceedings.mlr.press/v97/geifman19a.html) · [Ovadia et al. on uncertainty under shift](https://papers.nips.cc/paper/2019/hash/8558cb408c1d76621371888657d2eb1d-Abstract.html).

## Repair the puppet’s score ladder

Choose the short rehearsal in the studio. Six of eight low-stamp guests reached their predicted booth. Only one of four middle-stamp guests did. A score map constrained to stay level or rise must pool the two racks. It has seven correct predictions among twelve guests, about 58.3%. At a 58% cutoff the middle puppet earns an escort. Change the cutoff to 60% and the clerk takes over. The eight high-stamp guests form their own rack with seven correct. Change individual success counts, make a prediction and download the entire shift for replay. The Python workshop fits your counts independently and checks every routed ticket. [Run the workshop with Python 3.12 and scikit-learn 1.9.1](https://michi-koko-ai.github.io/miko-learning-town/examples/ajisai.py).

## Transfer the game to a support queue

Suppose a support agent proposes a specialist for each request. A person can inspect referrals. Define what it means for that proposed specialist to be correct, obtain labeled rehearsal cases, choose a routing rule and evaluate it on separate requests. Record the people’s workload alongside the agent’s mistakes. A score for an entire proposed answer needs a defined meaning. A token probability alone describes a different event. The arcade assumes a perfect clerk and uses authored shifts. After tuning repeatedly on either shift, use fresh data for a real performance estimate. [Anthropic on evaluating a proposed answer](https://www.anthropic.com/research/language-models-mostly-know-what-they-know) · [Kamath et al. on selective answering](https://aclanthology.org/2020.acl-main.503/) · [ACL conference talk](https://slideslive.com/38929409).
