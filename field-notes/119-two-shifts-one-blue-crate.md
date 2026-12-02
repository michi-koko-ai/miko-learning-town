# Two shifts, one blue crate

A paper sign, a crate sorter and a missing delivery all arrive at Michi’s summer soda stand. The first guest supplies the flavor and price. A model can turn those facts into a short sign. For the sorter, you can specify every route before the day begins. The missing delivery is different. Which source Koko should consult next depends on what she learns and which tools she can use. [Enter the Ramune Switchboard](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/ramune.html%23sign).

The first beginner quest now has two ways to practice. At its reward, visit the soda counter or follow the named next lesson to the ferry. After the ferry, the curriculum leads to the bakery, where you can run the loop yourself.

## A workflow can change direction

Wire blue to the icebox and red to the pantry. Pull the lever. This workflow reads three tickets. R12 sends it left and R27 sends it right. R41 carries a forwarding notice, so the shop’s default rule hands it to the innkeeper. The route table specifies all three branches. Anthropic describes routing as a workflow pattern and distinguishes predefined control flow from a model directing its tool use. Different systems use these names in different ways. This lesson uses that control-flow distinction. [Anthropic on workflows, routing and agents](https://www.anthropic.com/research/building-effective-agents).

An engineer could extend the table if festival forwarding became routine. A known process can include a model for classification or writing. Before adding an agent loop, consider what judgment the job actually needs and what reliable rules already cover. [OpenAI’s practical guide to building agents](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/).

## Where does the agent enter the picture?

Put on the scout apron. You now supply each model proposal. The harness checks that your action names an allowed shop tool. The tool reads the shop record, and the runtime keeps the receipt and remaining budget across turns. R41 leads to a witness by the ferry bell. The witness sends Koko to a melon cart. The cart produces the matching tag on the third read. On the rainy shift, the same cart carries R50 while Koko needs R58. The shared budget ends the search with an unresolved case. [Hugging Face Agents Course on actions and observations](https://huggingface.co/learn/agents-course/en/unit1/agent-steps-and-structure) · [ReAct research paper](https://arxiv.org/abs/2210.03629).

## Try to tell the two blue shifts apart

Make the scout read the same blue ticket and open the icebox. The reads and observations match the wired workflow exactly. Only when you inspect the source of each decision can you see that the shop table chose one shelf and the scout proposed the other shift’s shelf. One successful sequence gives incomplete evidence about how the controller will act on a new ticket. Try the forwarded ticket to expose the difference.

At work, consider a ticketing service with known status codes. A fixed program can use a live result to choose the next queue. An investigation into a missing shipment may call for a model to choose another permitted record after each observation. Both systems can use identical read tools and a common runtime.

## Teach the next apprentice

Take what you learned to a costume shop. It needs a new label, a fabric sorter and a missing-mask search. After choosing a design for each job, explain which part chose the icebox at the soda stand and what receipt would stop a parcel search. You can write in your own words, reveal Michi’s sample explanation and download both traces alongside your field card. The text stays on your device. The game checks the transfer choices. You review the wording yourself.

Chi and colleagues studied prompted self-explanation while students read about the human circulatory system. Their findings inspired the write-then-compare activity. Learning gains for this town exercise have yet to be measured. [Original self-explanation study](https://education.asu.edu/sites/g/files/litvpz656/files/lcl/chideleeuwchiulavancher_2.pdf).

The shop uses a deterministic browser simulation. Run the downloadable program with `node ramune-switchboard.mjs` to reproduce the wired receipts for all four tickets. Inspect the function that chooses a wired move, then compare it with the proposal passed to the scout controller. [Runnable switchboard](https://michi-koko-ai.github.io/miko-learning-town/examples/ramune-switchboard.mjs) · [Beginner study unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-01).
