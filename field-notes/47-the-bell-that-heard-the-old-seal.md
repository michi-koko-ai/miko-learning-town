# Letter 47 · The bell that heard the old seal

Michi has one job: ring a plum chime for the matinee. She has already sent the command when the clock spirit delays her. Her queue lease expires. Koko claims the same job, carrying seal 2. What will the bell do when Michi’s command with seal 1 finally arrives? [Climb Plum Bell Clocktower](https://michi-koko-ai.github.io/miko-learning-town/clocktower.html#bell)

## Two clocks of knowledge

The queue knows that Koko has the current lease. The bell keeper remembers the highest seal it has received. If Koko registers seal 2 first, the keeper rejects Michi’s delayed request. If the old request arrives before the bell learns about seal 2, the keeper can still accept it. We rewind the same queue state and let you deliver the two messages in either order. The Chubby paper describes using sequencers to let services check lock ownership, including checking against the most recent sequencer the recipient has observed. [The Chubby lock service, section 2.4](https://research.google/pubs/the-chubby-lock-service-for-loosely-coupled-distributed-systems/) · [Kleppmann’s illustrated fencing example](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html)

## One request through both attempts

Both workers carry order ID matinee-bell and tone plum. The SQLite example commits the effect record and its receipt in one transaction. A retry with the same intent returns CHIME-1. Changing the tone to amber under the old order ID produces a conflict. A higher fencing number alone cannot recognize a repeated request from the same worker. [AWS on idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)

## Bring the evidence back to the queue

The bell can have rung while the queue job is still open. Our small runtime asks the current lease holder for a matching receipt before it acknowledges the job. The game clock advances on your moves. Its local queue and bell tables let you inspect each step. In a real deployment an external tool needs its own durable mechanism for recording or reconciling the effect. [Download the standalone runtime](https://michi-koko-ai.github.io/miko-learning-town/examples/clocktower_runtime.py) · [Amazon SQS visibility timeouts](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html)

## Try the failure in separate processes

The companion exercise starts two worker processes against the same SQLite database. One gets the job, the other observes it busy. Then it advances the clock, lets a worker take over, and checks each final receipt. [Read the executable exercise](https://github.com/michi-koko-ai/miko-learning-town/blob/main/proof/clocktower-runtime.py)
