# Letter 50 · Three scouts and one borrowed lamp

Three orchard scouts borrow lanterns. Red finds the first festival notice and returns. Gold’s noticeboard is empty. Blue is halfway to the north gate. Michi sees an error in the conductor’s notebook. Is Blue’s lamp back in the cabinet? You need one more fact to answer. Which baton was Michi holding? [Direct the Orchard Lantern Trio](https://michi-koko-ai.github.io/miko-learning-town/trio.html#stage)

## Three batons

With Python’s TaskGroup, Gold’s ordinary exception requests cancellation of unfinished sibling tasks. Our Blue scout handles cancellation at an await, returns its lamp in a finally block, and propagates the cancellation. The coordinator surfaces a group error after the workers finish cleanup. With default gather, Michi receives the first exception and Blue can keep waiting. The director in our example keeps the event loop running so you can cue Blue later. With gather and return_exceptions enabled, the parent waits for Blue and receives a three-position list. Gold’s position contains an exception object. [Python task groups and gather](https://docs.python.org/3.11/library/asyncio-task.html) · [PEP 654](https://peps.python.org/pep-0654/)

## The early blue slip

Try the same all-required opening with a different cue order. Blue returns its slip before Gold fails. When the group reports an error, Red and Blue’s slips are already on the noticeboard. This game records observations in a shared in-memory list. Cancelling the other workers cannot retract an observation that was already recorded. [Nathaniel J. Smith on structured concurrency](https://vorpus.org/blog/notes-on-structured-concurrency-or-go-statement-considered-harmful/)

## Conduct the runtime yourself

The downloadable Python program uses three real coroutines and event gates. Change the policy or deliver Blue’s cue earlier. Inspect the parent, each worker, the borrowed lamps and the returned slips at every beat. A team that can publish partial research should label Gold’s missing evidence. A performance that requires all three slips has a different completion rule. [Download the runnable rehearsal](https://michi-koko-ai.github.io/miko-learning-town/examples/lantern_trio.py) · [Irit Katriel’s talk on exception groups](https://www.youtube.com/watch?v=uARIj9eAZcQ)
