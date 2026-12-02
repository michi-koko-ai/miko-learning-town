# What can I tell Koko?

At three in the afternoon Koko brings a parcel ticket to the school counter. Yesterday’s sticker says her parcel was on a van. She wants to know whether she can collect it now. What could a helper learn that would change its answer? [Play the customer support commission](https://michi-koko-ai.github.io/miko-learning-town/school.html#commission/support).

## Build one small agent

Give the helper a goal it can check. Koko needs a current pickup desk and an open collection window. A language model can propose reading her ticket. The harness is the program that checks the request, calls the permitted tool and returns its observation to the model. The runtime keeps this case open between turns. At the counter you play the model’s decisions. Local functions supply the records and this browser remembers the case. [Microsoft’s introductory course and video](https://microsoft.github.io/ai-agents-for-beginners/01-intro-to-ai-agents/) · [Hugging Face course on the action and observation cycle](https://huggingface.co/learn/agents-course/unit1/agent-steps-and-structure).

1. Choose Koko’s parcel. The harness lets this case read P17.
2. Read the scan. Willow Desk accepted it at 14:10 and closes at 18:00.
3. At 15:00 the record supports giving Koko the desk and the pickup window.
4. Draw P18. The van recorded a transfer but left the destination blank. Ask the carrier for the desk. Guessing Willow would send Koko on an unsupported trip.

A regular program can implement both rules for this little counter. An agent becomes useful when the next source or action depends on a changing situation, such as an unknown keeper, a customer correction or a new receipt. Rewriting a pickup notice from supplied facts may take one model call. Printing the same labels every morning can follow a fixed workflow. [Anthropic on choosing workflows and agents](https://www.anthropic.com/research/building-effective-agents).

## Try the same idea in two other jobs

The research desk has two notices that both say 18:00. One carries today’s harbor signature. The other is a draft. Cite the signed notice or ask the keeper, depending on the source. Later in the research route you inspect the text the model received and compare how scouts pool their reports. ReAct studied how a model’s actions could obtain observations that inform later steps. Anthropic’s research team describes its use of a lead agent and parallel search agents. [Play the research commission](https://michi-koko-ai.github.io/miko-learning-town/school.html#commission/research) · [ReAct paper and examples](https://react-lm.github.io/) · [Anthropic’s research system](https://www.anthropic.com/engineering/multi-agent-research-system).

The bell shop has two green test receipts. One belongs to the proposed revision m42. The other belongs to its predecessor m41. Send m42 for review with its matching receipt, or request the missing test run. SWE-bench constructs an environment for each issue and evaluates the change using tests. The small town exercise isolates one prerequisite for interpreting that result, identifying the code that actually ran. [Play the coding commission](https://michi-koko-ai.github.io/miko-learning-town/school.html#commission/coding) · [Original SWE-bench study](https://www.swebench.com/original.html).

Shunyu Yao links the original ReAct announcement and a longer lecture on language agents from his publication page. As you work through the research ticket, identify the action that brings a new fact into the second turn. [Author’s ReAct post](https://twitter.com/ShunyuYao12/status/1579475607402217472) · [Language Agents lecture](https://www.youtube.com/watch?v=zwfE6J2BIR4) · [Author’s publication and talk index](https://ysymyth.github.io/).

## Take your project through town

Each commission opens a four-stop route. A research learner starts by finding an original record, learns how the harness packs its text, compares a council of scouts and finally evaluates source coverage across matched questions with controlled document positions. Keep studying through the whole curriculum for memory, agent handoffs, durable execution, inference serving and coding harnesses. [Open the four-stage curriculum](https://michi-koko-ai.github.io/miko-learning-town/school.html#roadmap).
