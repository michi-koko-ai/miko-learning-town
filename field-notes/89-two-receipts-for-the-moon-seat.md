# Two receipts for the moon seat

Michi reads the moon train board. One seat is free. Koko reads it too. Both models have a good reason to propose a reservation. Wind the two ticket presses and watch the first passenger disappear from the board while both passengers keep their receipts. [Enter Paper Crane Clocktower](https://michi-koko-ai.github.io/miko-learning-town/cranegate.html#loft).

## Who can still change the answer?

At the bakery the model chooses a lookup, the harness checks the call and the tool returns a desk. The runtime carries that observation into the next turn. On the platform, a different agent can change the seat between those two turns. A trustworthy reading can become stale while the model is deciding. The service that owns the seat can compare a proposed change with the state it actually has. [Start with the bakery agent](https://michi-koko-ai.github.io/miko-learning-town/delivery.html#counter).

Suppose both clients receive entity tag “1” from a read. Koko’s booking includes that tag, succeeds and advances the seat version. Michi’s write using tag “1” now gets HTTP 412. In this experiment the server checks and updates under the same lock, so the failed request issues no receipt. The runtime can return the conflict, perform a fresh lookup and put Michi on the waitlist. A real HTTP entity tag is opaque. Echo the strong tag the service returned. Our numbers make the two versions easy to trace. [RFC 9110 on If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#name-if-match) · [RFC 6585 on requiring a precondition](https://www.rfc-editor.org/rfc/rfc6585.html#section-3).

Kung and Robinson studied systems that do work optimistically and validate before publishing changes. Comparing one resource version is a small, inspectable example of this idea. The paper develops transaction algorithms with broader read and write sets. AWS shows how conditional updates on a shared item can detect conflicts under load. [Original paper](https://www.cs.cmu.edu/~natassa/courses/15-721/papers/p213-kung.pdf) · [MIT course reading](https://ocw.mit.edu/courses/6-830-database-systems-fall-2010/pages/readings/lec11/) · [AWS engineering example](https://aws.amazon.com/blogs/database/handle-conditional-write-errors-in-high-concurrency-scenarios-with-amazon-dynamodb/).

The CMU database lecture walks two transactions through read, validation and write. Pause on the OCC example and predict which transaction can still use its private copy. Then wind the seat race in reverse order. [CMU lecture recording](https://www.youtube.com/watch?v=risHwKeWbBM) · [Worked lecture slides](https://15445.courses.cs.cmu.edu/fall2025/slides/19-timestampordering.pdf).

## Why do both lantern stamps pass?

Michi may dim the west lamp when the east lamp is lit. Koko has the opposite assignment. They both observe two lights. Michi’s write changes the west version. Koko’s east version is still current, so her east write also passes. The train now sees a dark bridge. This is a write-skew example. Each decision depended on a fact outside its own write target. [Berenson and colleagues on isolation phenomena](https://www.microsoft.com/en-us/research/publication/a-critique-of-ansi-sql-isolation-levels/).

In the repair, the service exposes both lamps as one versioned bridge. After Michi dims the west lamp, Koko’s stale bridge tag fails. If Koko reads again and reconsiders, she keeps the east lamp lit. If she copies the new tag and repeats the old decision, she dims the last lamp. The comparison protects the version it was given. The caller still needs a valid decision, and a production service can enforce its own bridge rule on every mutation. Serializable database transactions provide another way to protect decisions that span rows when the application handles transaction retries. [PostgreSQL transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html#XACT-SERIALIZABLE).

## Six cranes and five real counter experiments

Each cat reads and decides once. Choosing two of four positions for Michi gives six turn orders. With independent lamp stamps the two serial orders keep a light on. All four overlapping orders can go dark. With a shared stamp and a fresh decision, all six keep a light on. These six cases exhaust the clockwork model’s first four bells. Network loss, extra clients and repeated changes introduce additional cases in an actual railway system.

Run the Python example to replay five cases over real loopback HTTP. The trace includes a required precondition, a stale seat tag, independent lamp writes, a rejected bridge patch and a fresh-tag retry that still darkens the bridge. The two clients take prescribed turns so the race is repeatable. [Download the experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/crane_counter.py) · [Recorded requests and responses](https://michi-koko-ai.github.io/miko-learning-town/crane-http.json).
