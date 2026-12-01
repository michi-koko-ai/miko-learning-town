# One message, two trays

Koko read the words “Hold for a larger tray” and turned toward the stove. Three dumplings were already wobbling on two places. At the next stall she read the same words beside an empty tray. Both assistants had asked for three. Where did the bell ring? [Walk to Maneki Yatai](https://michi-koko-ai.github.io/miko-learning-town/yatai.html#cart).

## Watch the kitchen as well as the slip

In our Pi and OpenAI Agents SDK captures, the post-tool handler replaced the oversized order’s message after the kitchen plated three pieces. The next model input said to hold the order. At the other stall a pre-tool check held the same order before the kitchen ran. A legal two-piece order passed either check. Open the kitchen ledger beside the slip and follow both into the trace. [Pi extension lifecycle](https://docs.pi.dev/latest/extensions) · [OpenAI Agents SDK tool guardrails](https://openai.github.io/openai-agents-python/guardrails/).

The model in each lab is a local script. The SDK really invokes the tool and its callbacks. Claude Code and Codex also document before- and after-tool events. Read their contracts when porting a recipe. The runnable captures here cover Pi and the OpenAI Agents SDK. [Claude Code hooks](https://code.claude.com/docs/en/hooks) · [Codex hooks](https://developers.openai.com/codex/hooks).

## Fold the ticket before counting pieces

Each basket contains two pieces. At the binder, a Pi handler converts the units in the tool argument. If the capacity handler reads “two” first, it accepts the ticket. The converter then passes four pieces to the kitchen. Swap the handlers and the check sees four against three places. One basket and two loose pieces still pass. [Download the native labs and all recorded cases](https://michi-koko-ai.github.io/miko-learning-town/examples/yatai-lab.zip).

## Two guests see the same three places

Michi checks for two pieces. Koko checks for two before Michi serves. Both see three free. With only the window check each plates two, leaving four on the tray. At the repaired stall the kitchen checks and claims space together. One order receives two pieces and the other waits. Either guest can finish first. Both native labs use a barrier to produce the overlap. On the town board, you decide the schedule. [CMU database course](https://15445.courses.cs.cmu.edu/fall2024/schedule.html) · [Recorded concurrency lecture](https://www.youtube.com/watch?v=4y656idl8ZU).

In the local lab one event loop owns the tray. No task yields between its capacity check and its ledger append. For a multi-process reservation service, put that same rule in a shared atomic operation. A ticket-site worker could conditionally decrement two seats only when at least two remain. The operation’s result tells the worker whether to print a ticket. [Herlihy and Wing’s paper on linearizability](https://www.cs.columbia.edu/~wing/publications/HerlihyWing90.pdf).
